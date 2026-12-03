import { describe, expect, it } from "vitest";
import { evaluateSnapshotRules, sourcedFigure, coinGeckoSource } from "../src/compi-briefs/index.js";
import { DEFAULT_SCREEN_RULES } from "../src/scout/config.js";
import type { MarketSnapshot } from "../src/compi-briefs/types.js";
import nonSolana from "./fixtures/generic/hyperliquid_snapshot.json";

function solanaPassSnapshot(): MarketSnapshot {
  return {
    identity: "PoolPass",
    venue: "solana",
    asOf: "2026-12-02T12:00:00Z",
    figures: [
      sourcedFigure({ label: "liquidityUsd", value: 50_000, source: coinGeckoSource("/x", "liquidity") }),
      sourcedFigure({ label: "volumeH24Usd", value: 5_000, source: coinGeckoSource("/x", "volume") }),
      sourcedFigure({ label: "poolAgeHours", value: 24, source: coinGeckoSource("/x", "age") }),
      sourcedFigure({ label: "mintAuthority", value: "no", source: coinGeckoSource("/x", "mint") }),
      sourcedFigure({ label: "freezeAuthority", value: "no", source: coinGeckoSource("/x", "freeze") }),
      sourcedFigure({ label: "top10HolderSharePct", value: 30, source: coinGeckoSource("/x", "top10") }),
    ],
  };
}

describe("evaluateSnapshotRules", () => {
  it("passes a clean Solana snapshot", () => {
    const { verdict } = evaluateSnapshotRules(solanaPassSnapshot(), DEFAULT_SCREEN_RULES);
    expect(verdict).toBe("pass");
  });

  it("drops when mint authority is on", () => {
    const snap = solanaPassSnapshot();
    snap.figures.find((f) => f.label === "mintAuthority")!.value = "Auth111";
    const { verdict } = evaluateSnapshotRules(snap, DEFAULT_SCREEN_RULES);
    expect(verdict).toBe("drop");
  });

  it("evaluates a non-Solana fixture snapshot with the same predicates", () => {
    const { verdict, decisions } = evaluateSnapshotRules(nonSolana as MarketSnapshot, {
      ...DEFAULT_SCREEN_RULES,
      venue: "hyperliquid",
    });
    expect(verdict).toBe("drop");
    expect(decisions.some((d) => d.ruleId === "min_volume_h24_usd" && d.outcome === "drop")).toBe(true);
  });
});