import { describe, expect, it } from "vitest";
import { evaluateRules, tagFigure, coingeckoSource } from "../src/compi-briefs/index.js";
import { DEFAULT_SCOUT_RULE_CONFIG } from "../src/scout/config.js";

const fetchedAt = "2026-12-02T12:00:00Z";

function baseFigures(overrides: Record<string, ReturnType<typeof tagFigure>>) {
  const defaults: Record<string, ReturnType<typeof tagFigure>> = {
    reserve_in_usd: tagFigure({
      key: "reserve_in_usd",
      value: 50_000,
      unit: "USD",
      source: coingeckoSource("/onchain/networks/solana/new_pools", "data[].attributes.reserve_in_usd", fetchedAt),
    }),
    pool_age_hours: tagFigure({
      key: "pool_age_hours",
      value: 24,
      unit: "hours",
      source: coingeckoSource("/onchain/networks/solana/new_pools", "data[].attributes.pool_created_at", fetchedAt),
    }),
    mint_authority: tagFigure({
      key: "mint_authority",
      value: "no",
      source: coingeckoSource("/onchain/networks/solana/tokens/x/info", "data.attributes.mint_authority", fetchedAt),
    }),
    freeze_authority: tagFigure({
      key: "freeze_authority",
      value: "no",
      source: coingeckoSource("/onchain/networks/solana/tokens/x/info", "data.attributes.freeze_authority", fetchedAt),
    }),
    top10_holder_pct: tagFigure({
      key: "top10_holder_pct",
      value: 45,
      unit: "percent",
      source: coingeckoSource("/onchain/networks/solana/tokens/x/top_holders", "data.attributes.holders[].percentage", fetchedAt),
    }),
  };
  return { ...defaults, ...overrides };
}

describe("evaluateRules", () => {
  it("passes a clean candidate", () => {
    const { verdict } = evaluateRules(baseFigures({}), DEFAULT_SCOUT_RULE_CONFIG);
    expect(verdict).toBe("pass");
  });

  it("drops low reserve", () => {
    const { verdict, decisions } = evaluateRules(
      baseFigures({
        reserve_in_usd: tagFigure({
          key: "reserve_in_usd",
          value: 100,
          unit: "USD",
          source: coingeckoSource("/x", "reserve_in_usd", fetchedAt),
        }),
      }),
      DEFAULT_SCOUT_RULE_CONFIG,
    );
    expect(verdict).toBe("drop");
    expect(decisions.find((d) => d.ruleId === "min_reserve_usd")?.outcome).toBe("drop");
  });

  it("drops when mint authority is live", () => {
    const { verdict } = evaluateRules(
      baseFigures({
        mint_authority: tagFigure({
          key: "mint_authority",
          value: "SomeAuth",
          source: coingeckoSource("/x", "mint_authority", fetchedAt),
        }),
      }),
      DEFAULT_SCOUT_RULE_CONFIG,
    );
    expect(verdict).toBe("drop");
  });
});