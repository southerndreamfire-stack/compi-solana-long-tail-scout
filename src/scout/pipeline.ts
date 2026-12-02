import { randomUUID } from "node:crypto";
import {
  evaluateRules,
  tagFigure,
  coingeckoSource,
  renderBriefMarkdown,
  type CandidateVerdict,
  type ScoutRunSummary,
  type TaggedFigure,
} from "../compi-briefs/index.js";
import {
  CoinGeckoClient,
  extractBaseTokenAddress,
  sumTop10HolderPct,
} from "../coingecko/client.js";
import type { JsonApiPoolItem } from "../coingecko/types.js";
import { loadScoutRuleConfig, type ScoutRuleConfig } from "./config.js";
import { signBriefMarkdown } from "../solana/brief-sign.js";

export type PipelineOptions = {
  client?: CoinGeckoClient;
  ruleConfig?: ScoutRuleConfig;
  now?: Date;
  maxCandidates?: number;
};

function poolAgeHours(poolCreatedAt: string, now: Date): number | null {
  const created = Date.parse(poolCreatedAt);
  if (Number.isNaN(created)) return null;
  return (now.getTime() - created) / (1000 * 60 * 60);
}

async function buildFiguresForPool(
  client: CoinGeckoClient,
  pool: JsonApiPoolItem,
  baseTokenAddress: string,
  fetchedAtUtc: string,
  now: Date,
): Promise<Record<string, TaggedFigure>> {
  const attrs = pool.attributes;
  const figures: Record<string, TaggedFigure> = {};

  const reserveEndpoint = `/onchain/networks/solana/new_pools`;
  figures.reserve_in_usd = tagFigure({
    key: "reserve_in_usd",
    value: attrs.reserve_in_usd ? Number(attrs.reserve_in_usd) : null,
    unit: "USD",
    source: coingeckoSource(reserveEndpoint, "data[].attributes.reserve_in_usd", fetchedAtUtc),
    nullReason: attrs.reserve_in_usd ? undefined : "reserve_in_usd absent",
  });

  figures.volume_usd_h24 = tagFigure({
    key: "volume_usd_h24",
    value: attrs.volume_usd?.h24 ? Number(attrs.volume_usd.h24) : null,
    unit: "USD",
    source: coingeckoSource(reserveEndpoint, "data[].attributes.volume_usd.h24", fetchedAtUtc),
    nullReason: attrs.volume_usd?.h24 ? undefined : "volume_usd.h24 absent",
  });

  figures.pool_name = tagFigure({
    key: "pool_name",
    value: attrs.name ?? null,
    source: coingeckoSource(reserveEndpoint, "data[].attributes.name", fetchedAtUtc),
    nullReason: attrs.name ? undefined : "name absent",
  });

  const age = attrs.pool_created_at ? poolAgeHours(attrs.pool_created_at, now) : null;
  figures.pool_age_hours = tagFigure({
    key: "pool_age_hours",
    value: age,
    unit: "hours",
    source: coingeckoSource(reserveEndpoint, "data[].attributes.pool_created_at", fetchedAtUtc),
    nullReason: attrs.pool_created_at ? undefined : "pool_created_at absent",
  });

  const infoEndpoint = `/onchain/networks/solana/tokens/${baseTokenAddress}/info`;
  let mintAuthority: string | null = null;
  let freezeAuthority: string | null = null;
  let tokenSymbol: string | null = null;
  try {
    const info = await client.getTokenInfo(baseTokenAddress);
    const a = info.data.attributes;
    mintAuthority = a.mint_authority ?? null;
    freezeAuthority = a.freeze_authority ?? null;
    tokenSymbol = a.symbol ?? null;
    figures.mint_authority = tagFigure({
      key: "mint_authority",
      value: mintAuthority,
      source: coingeckoSource(infoEndpoint, "data.attributes.mint_authority", fetchedAtUtc),
      nullReason: mintAuthority ? undefined : "mint_authority absent",
    });
    figures.freeze_authority = tagFigure({
      key: "freeze_authority",
      value: freezeAuthority,
      source: coingeckoSource(infoEndpoint, "data.attributes.freeze_authority", fetchedAtUtc),
      nullReason: freezeAuthority ? undefined : "freeze_authority absent",
    });
    figures.token_symbol = tagFigure({
      key: "token_symbol",
      value: tokenSymbol,
      source: coingeckoSource(infoEndpoint, "data.attributes.symbol", fetchedAtUtc),
      nullReason: tokenSymbol ? undefined : "symbol absent",
    });
  } catch {
    figures.mint_authority = tagFigure({
      key: "mint_authority",
      value: null,
      source: coingeckoSource(infoEndpoint, "data.attributes.mint_authority", fetchedAtUtc),
      nullReason: "token_info fetch failed",
    });
    figures.freeze_authority = tagFigure({
      key: "freeze_authority",
      value: null,
      source: coingeckoSource(infoEndpoint, "data.attributes.freeze_authority", fetchedAtUtc),
      nullReason: "token_info fetch failed",
    });
  }

  const holdersEndpoint = `/onchain/networks/solana/tokens/${baseTokenAddress}/top_holders`;
  try {
    const holders = await client.getTopHolders(baseTokenAddress);
    const sum = sumTop10HolderPct(holders.data.attributes.holders);
    figures.top10_holder_pct = tagFigure({
      key: "top10_holder_pct",
      value: sum,
      unit: "percent",
      source: coingeckoSource(holdersEndpoint, "data.attributes.holders[].percentage", fetchedAtUtc),
      nullReason: sum === null ? "all top 10 percentages null or missing" : undefined,
    });
  } catch {
    figures.top10_holder_pct = tagFigure({
      key: "top10_holder_pct",
      value: null,
      unit: "percent",
      source: coingeckoSource(holdersEndpoint, "data.attributes.holders[].percentage", fetchedAtUtc),
      nullReason: "top_holders fetch failed",
    });
  }

  const priceEndpoint = `/onchain/simple/networks/solana/token_price/${baseTokenAddress}`;
  try {
    const price = await client.getTokenPrice([baseTokenAddress]);
    const raw = price.data.attributes.token_prices[baseTokenAddress];
    figures.base_token_price_usd = tagFigure({
      key: "base_token_price_usd",
      value: raw ? Number(raw) : null,
      unit: "USD",
      source: coingeckoSource(
        priceEndpoint,
        `data.attributes.token_prices.${baseTokenAddress}`,
        fetchedAtUtc,
      ),
      nullReason: raw ? undefined : "token_prices entry missing",
    });
  } catch {
    figures.base_token_price_usd = tagFigure({
      key: "base_token_price_usd",
      value: null,
      unit: "USD",
      source: coingeckoSource(
        priceEndpoint,
        `data.attributes.token_prices.${baseTokenAddress}`,
        fetchedAtUtc,
      ),
      nullReason: "token_price fetch failed",
    });
  }

  return figures;
}

export async function runScreen(options: PipelineOptions = {}): Promise<ScoutRunSummary> {
  const client = options.client ?? CoinGeckoClient.fromEnv();
  const ruleConfig = options.ruleConfig ?? loadScoutRuleConfig();
  const now = options.now ?? new Date();
  const fetchedAtUtc = now.toISOString();
  const maxCandidates = options.maxCandidates ?? 20;

  const poolsRes = await client.getNewPools(1);
  const candidates: CandidateVerdict[] = [];

  for (const pool of poolsRes.data.slice(0, maxCandidates)) {
    const base = extractBaseTokenAddress(pool);
    if (!base) continue;
    const figures = await buildFiguresForPool(client, pool, base, fetchedAtUtc, now);
    const { verdict, decisions } = evaluateRules(figures, ruleConfig);
    candidates.push({
      poolAddress: pool.attributes.address,
      baseTokenAddress: base,
      verdict,
      decisions,
      figures,
    });
  }

  return {
    runId: randomUUID(),
    generatedAtUtc: fetchedAtUtc,
    dataMode: client.mode,
    candidates,
    passed: candidates.filter((c) => c.verdict === "pass"),
    dropped: candidates.filter((c) => c.verdict === "drop"),
  };
}

export async function explainPool(
  poolAddress: string,
  options: PipelineOptions = {},
): Promise<CandidateVerdict | null> {
  const summary = await runScreen(options);
  return summary.candidates.find((c) => c.poolAddress === poolAddress) ?? null;
}

export async function renderBriefFromRun(
  summary: ScoutRunSummary,
  withSignature = true,
): Promise<{ markdown: string; signature?: string; publicKeyBase64?: string }> {
  const markdown = renderBriefMarkdown(summary);
  if (!withSignature) return { markdown };
  const { signatureBase64, publicKeyBase64 } = signBriefMarkdown(markdown);
  return {
    markdown: renderBriefMarkdown(summary, signatureBase64),
    signature: signatureBase64,
    publicKeyBase64,
  };
}