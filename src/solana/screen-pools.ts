import {
  evaluateSnapshotRules,
  okEnvelope,
  renderNewPoolsBriefMarkdown,
  type NewPoolsBrief,
  type PoolScreenItem,
  type ScreenRuleConfig,
  type ToolEnvelope,
  upstreamEnvelope,
  errorEnvelope,
} from "../compi-briefs/index.js";
import { CoinGeckoClient, SOLANA_NETWORK } from "../coingecko/client.js";
import { loadScreenRuleConfig } from "../scout/config.js";
import {
  extractBaseFromPool,
  fetchTokenInfoSafe,
  poolSnapshotFromMegafilterRow,
} from "./adapter.js";

export async function compiSolanaNewPools(
  client: CoinGeckoClient,
  rulesOverride?: Partial<ScreenRuleConfig>,
  asOf = new Date(),
): Promise<ToolEnvelope<{ brief: NewPoolsBrief; markdown: string }>> {
  const asOfIso = asOf.toISOString();
  const rules = loadScreenRuleConfig(rulesOverride);

  try {
    const megafilter = await client.megafilter({
      networks: SOLANA_NETWORK,
      include: "base_token,quote_token,dex,network",
      sort: "pool_created_at_desc",
      pool_created_hour_max: rules.maxPoolAgeHours,
      reserve_in_usd_min: rules.minLiquidityUsd,
      h24_volume_usd_min: rules.minVolumeH24Usd,
    });

    const passed: PoolScreenItem[] = [];
    const dropped: PoolScreenItem[] = [];

    for (const pool of megafilter.data) {
      const base = extractBaseFromPool(pool);
      if (!base) continue;
      const info = await fetchTokenInfoSafe(client, base);
      const snapshot = poolSnapshotFromMegafilterRow(pool, info, base, asOf);
      const { verdict, decisions } = evaluateSnapshotRules(snapshot, rules);
      const item: PoolScreenItem = {
        poolAddress: pool.attributes.address,
        baseTokenAddress: base,
        poolName: pool.attributes.name ?? null,
        verdict,
        decisions,
        snapshot,
      };
      if (verdict === "pass") passed.push(item);
      else dropped.push(item);
    }

    const brief: NewPoolsBrief = {
      asOf: asOfIso,
      rulesApplied: rules,
      passed,
      dropped,
    };

    return okEnvelope(asOfIso, {
      brief,
      markdown: renderNewPoolsBriefMarkdown(brief),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.startsWith("UPSTREAM_UNAVAILABLE")) {
      return upstreamEnvelope(asOfIso, msg);
    }
    return errorEnvelope(asOfIso, msg);
  }
}