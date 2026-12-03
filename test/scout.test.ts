import { describe, expect, it } from "vitest";
import { CoinGeckoClient } from "../src/coingecko/client.js";
import { compiSolanaNewPools } from "../src/solana/screen-pools.js";
import { compiSolanaScout } from "../src/solana/scout-token.js";

const asOf = new Date("2026-12-02T12:00:00Z");

describe("compi_solana_new_pools", () => {
  it("passes only pools that satisfy default rules", async () => {
    const client = new CoinGeckoClient({ mode: "fixture" });
    const result = await compiSolanaNewPools(client, undefined, asOf);
    expect(result.outcome).toBe("ok");
    expect(result.data!.brief.passed).toHaveLength(1);
    expect(result.data!.brief.passed[0]!.poolAddress).toBe(
      "PoolPass111111111111111111111111111111111111",
    );
  });

  it("drops mint authority and concentration failures", async () => {
    const client = new CoinGeckoClient({ mode: "fixture" });
    const result = await compiSolanaNewPools(client, undefined, asOf);
    const droppedIds = result.data!.brief.dropped.map((d) => d.poolAddress);
    expect(droppedIds).toContain("PoolMint4444444444444444444444444444444444");
    expect(droppedIds).toContain("PoolConc555555555555555555555555555555555");
  });
});

describe("compi_solana_scout", () => {
  it("returns sourced figures for a token address", async () => {
    const client = new CoinGeckoClient({ mode: "fixture" });
    const result = await compiSolanaScout(client, "TokenPass1111111111111111111111111111111111", asOf);
    expect(result.outcome).toBe("ok");
    const labels = result.data!.brief.figures.map((f) => f.label);
    expect(labels).toContain("priceUsd");
    expect(labels).toContain("mintAuthority");
    const price = result.data!.brief.figures.find((f) => f.label === "priceUsd");
    expect(price?.source?.field).toBe("data.attributes.price_usd");
  });

  it("returns ambiguous for colliding tickers", async () => {
    const client = new CoinGeckoClient({ mode: "fixture" });
    const result = await compiSolanaScout(client, "bonk", asOf);
    expect(result.outcome).toBe("ambiguous");
    expect(result.data).toHaveProperty("candidates");
  });
});