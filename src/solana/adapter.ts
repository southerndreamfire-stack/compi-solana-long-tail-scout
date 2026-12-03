import {
  coinGeckoSource,
  sourcedFigure,
  type MarketSnapshot,
  type SourcedFigure,
} from "../compi-briefs/index.js";
import {
  CoinGeckoClient,
  poolAgeHours,
  relationshipAddress,
  SOLANA_NETWORK,
} from "../coingecko/client.js";
import type { JsonApiItem, PoolAttributes, TokenInfoResponse, TokenResponse } from "../coingecko/types.js";

export function buildSnapshotFromToken(
  tokenAddress: string,
  token: TokenResponse,
  info: TokenInfoResponse | null,
  topPool: JsonApiItem<PoolAttributes> | null,
  asOf: Date,
): MarketSnapshot {
  const asOfIso = asOf.toISOString();
  const tokenPath = `/onchain/networks/${SOLANA_NETWORK}/tokens/${tokenAddress}`;
  const infoPath = `/onchain/networks/${SOLANA_NETWORK}/tokens/${tokenAddress}/info`;
  const poolPath = topPool
    ? `/onchain/networks/${SOLANA_NETWORK}/tokens/${tokenAddress}/pools`
    : null;

  const figures: SourcedFigure[] = [];

  const priceFromToken = token.data.attributes.price_usd;
  const priceFromPool = topPool?.attributes.base_token_price_usd;
  figures.push(
    sourcedFigure({
      label: "priceUsd",
      value: priceFromToken ?? priceFromPool ?? null,
      source: coinGeckoSource(
        tokenPath,
        priceFromToken ? "data.attributes.price_usd" : "data[].attributes.base_token_price_usd",
      ),
      nullReason: priceFromToken || priceFromPool ? undefined : "price missing",
    }),
  );

  figures.push(
    sourcedFigure({
      label: "volumeH24Usd",
      value: token.data.attributes.volume_usd?.h24 ?? topPool?.attributes.volume_usd?.h24 ?? null,
      source: coinGeckoSource(tokenPath, "data.attributes.volume_usd.h24"),
      nullReason: token.data.attributes.volume_usd?.h24 ? undefined : "volume_usd.h24 missing",
    }),
  );

  figures.push(
    sourcedFigure({
      label: "liquidityUsd",
      value: token.data.attributes.total_reserve_in_usd ?? topPool?.attributes.reserve_in_usd ?? null,
      source: coinGeckoSource(
        tokenPath,
        token.data.attributes.total_reserve_in_usd
          ? "data.attributes.total_reserve_in_usd"
          : "data[].attributes.reserve_in_usd",
      ),
      nullReason:
        token.data.attributes.total_reserve_in_usd || topPool?.attributes.reserve_in_usd
          ? undefined
          : "liquidity missing",
    }),
  );

  const age = topPool?.attributes.pool_created_at
    ? poolAgeHours(topPool.attributes.pool_created_at, asOf)
    : null;
  figures.push(
    sourcedFigure({
      label: "poolAgeHours",
      value: age,
      source: poolPath
        ? coinGeckoSource(poolPath, "data[].attributes.pool_created_at")
        : null,
      nullReason: age === null ? "pool_created_at missing" : undefined,
    }),
  );

  const top10 = info?.data.attributes.holders?.distribution_percentage?.top_10 ?? null;
  figures.push(
    sourcedFigure({
      label: "top10HolderSharePct",
      value: top10,
      source: info
        ? coinGeckoSource(infoPath, "data.attributes.holders.distribution_percentage.top_10")
        : null,
      nullReason: top10 === null ? "holders.distribution_percentage.top_10 missing" : undefined,
    }),
  );

  figures.push(
    sourcedFigure({
      label: "mintAuthority",
      value: info?.data.attributes.mint_authority ?? null,
      source: info ? coinGeckoSource(infoPath, "data.attributes.mint_authority") : null,
      nullReason: info ? undefined : "token info unavailable",
    }),
  );

  figures.push(
    sourcedFigure({
      label: "freezeAuthority",
      value: info?.data.attributes.freeze_authority ?? null,
      source: info ? coinGeckoSource(infoPath, "data.attributes.freeze_authority") : null,
      nullReason: info ? undefined : "token info unavailable",
    }),
  );

  return {
    identity: tokenAddress,
    venue: SOLANA_NETWORK,
    asOf: asOfIso,
    figures,
  };
}

export async function fetchTokenInfoSafe(
  client: CoinGeckoClient,
  tokenAddress: string,
): Promise<TokenInfoResponse | null> {
  try {
    return await client.getTokenInfo(tokenAddress);
  } catch {
    return null;
  }
}

export async function fetchTopPool(
  client: CoinGeckoClient,
  tokenAddress: string,
): Promise<JsonApiItem<PoolAttributes> | null> {
  try {
    const pools = await client.getTokenPools(tokenAddress);
    return pools.data[0] ?? null;
  } catch {
    return null;
  }
}

export function poolSnapshotFromMegafilterRow(
  pool: JsonApiItem<PoolAttributes>,
  info: TokenInfoResponse | null,
  tokenAddress: string,
  asOf: Date,
): MarketSnapshot {
  const asOfIso = asOf.toISOString();
  const infoPath = `/onchain/networks/${SOLANA_NETWORK}/tokens/${tokenAddress}/info`;
  const megaPath = "/onchain/pools/megafilter";

  const figures: SourcedFigure[] = [
    sourcedFigure({
      label: "priceUsd",
      value: pool.attributes.base_token_price_usd ?? null,
      source: coinGeckoSource(megaPath, "data[].attributes.base_token_price_usd"),
    }),
    sourcedFigure({
      label: "volumeH24Usd",
      value: pool.attributes.volume_usd?.h24 ?? null,
      source: coinGeckoSource(megaPath, "data[].attributes.volume_usd.h24"),
    }),
    sourcedFigure({
      label: "liquidityUsd",
      value: pool.attributes.reserve_in_usd ?? null,
      source: coinGeckoSource(megaPath, "data[].attributes.reserve_in_usd"),
    }),
    sourcedFigure({
      label: "poolAgeHours",
      value: poolAgeHours(pool.attributes.pool_created_at, asOf),
      source: coinGeckoSource(megaPath, "data[].attributes.pool_created_at"),
    }),
    sourcedFigure({
      label: "top10HolderSharePct",
      value: info?.data.attributes.holders?.distribution_percentage?.top_10 ?? null,
      source: coinGeckoSource(infoPath, "data.attributes.holders.distribution_percentage.top_10"),
      nullReason: info ? undefined : "token info unavailable",
    }),
    sourcedFigure({
      label: "mintAuthority",
      value: info?.data.attributes.mint_authority ?? null,
      source: coinGeckoSource(infoPath, "data.attributes.mint_authority"),
      nullReason: info ? undefined : "token info unavailable",
    }),
    sourcedFigure({
      label: "freezeAuthority",
      value: info?.data.attributes.freeze_authority ?? null,
      source: coinGeckoSource(infoPath, "data.attributes.freeze_authority"),
      nullReason: info ? undefined : "token info unavailable",
    }),
  ];

  return {
    identity: pool.attributes.address,
    venue: SOLANA_NETWORK,
    asOf: asOfIso,
    figures,
  };
}

export function extractBaseFromPool(pool: JsonApiItem<PoolAttributes>): string | null {
  return relationshipAddress(pool, "base_token");
}