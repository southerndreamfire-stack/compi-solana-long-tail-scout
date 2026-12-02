import {
  ambiguousEnvelope,
  errorEnvelope,
  okEnvelope,
  renderTokenBriefMarkdown,
  type SearchCandidate,
  type TokenBrief,
  type ToolEnvelope,
  upstreamEnvelope,
} from "../compi-briefs/index.js";
import {
  CoinGeckoClient,
  isLikelySolanaAddress,
  relationshipAddress,
} from "../coingecko/client.js";
import {
  buildSnapshotFromToken,
  fetchTokenInfoSafe,
  fetchTopPool,
} from "./adapter.js";

export async function compiSolanaScout(
  client: CoinGeckoClient,
  input: string,
  asOf = new Date(),
): Promise<ToolEnvelope<{ brief: TokenBrief; markdown: string } | { candidates: SearchCandidate[] }>> {
  const asOfIso = asOf.toISOString();

  try {
    if (!isLikelySolanaAddress(input)) {
      const search = await client.searchPools(input);
      const candidates: SearchCandidate[] = [];
      const seen = new Set<string>();

      for (const pool of search.data) {
        const tokenAddress = relationshipAddress(pool, "base_token");
        if (!tokenAddress || seen.has(tokenAddress)) continue;
        seen.add(tokenAddress);

        const included = search.included?.find(
          (i) => i.id === pool.relationships?.base_token?.data?.id,
        );

        candidates.push({
          tokenAddress,
          symbol: included?.attributes.symbol ?? null,
          name: included?.attributes.name ?? null,
          poolAddress: pool.attributes.address ?? null,
          coingeckoCoinId: included?.attributes.coingecko_coin_id ?? null,
        });
      }

      if (candidates.length === 0) {
        return errorEnvelope(asOfIso, `no Solana matches for query: ${input}`);
      }
      if (candidates.length > 1) {
        return ambiguousEnvelope(asOfIso, { candidates });
      }
      return compiSolanaScout(client, candidates[0]!.tokenAddress, asOf);
    }

    const token = await client.getToken(input);
    const info = await fetchTokenInfoSafe(client, input);
    const topPool = await fetchTopPool(client, input);
    const snapshot = buildSnapshotFromToken(input, token, info, topPool, asOf);

    const brief: TokenBrief = {
      asOf: asOfIso,
      tokenAddress: input,
      attribution: ["On-chain data provided by GeckoTerminal", "Powered by Coingecko API"],
      figures: snapshot.figures,
    };

    const coinId = token.data.attributes.coingecko_coin_id;
    if (coinId) {
      try {
        const listed = await client.simplePrice(coinId);
        const usd = listed[coinId]?.usd;
        if (usd !== undefined) {
          brief.figures.push({
            label: "listedPriceUsd",
            value: usd,
            source: {
              provider: "CoinGecko",
              path: "/simple/price",
              field: `${coinId}.usd`,
            },
          });
          brief.attribution.push("Price data by Coingecko");
        }
      } catch {
        // optional reference price only
      }
    }

    return okEnvelope(asOfIso, {
      brief,
      markdown: renderTokenBriefMarkdown(brief),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.startsWith("UPSTREAM_UNAVAILABLE")) {
      return upstreamEnvelope(asOfIso, msg);
    }
    return errorEnvelope(asOfIso, msg);
  }
}