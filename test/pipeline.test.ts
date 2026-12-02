import { describe, expect, it } from "vitest";
import { CoinGeckoClient } from "../src/coingecko/client.js";
import { runScreen } from "../src/scout/pipeline.js";

describe("runScreen (fixture)", () => {
  it("marks exactly one pool as pass", async () => {
    const client = new CoinGeckoClient({ mode: "fixture" });
    const summary = await runScreen({
      client,
      now: new Date("2026-12-02T12:00:00Z"),
    });

    expect(summary.dataMode).toBe("fixture");
    expect(summary.passed).toHaveLength(1);
    expect(summary.passed[0]!.poolAddress).toBe(
      "PoolPass111111111111111111111111111111111111",
    );
    expect(summary.passed[0]!.figures.reserve_in_usd.value).toBe(52000.12);
    expect(summary.dropped.length).toBeGreaterThanOrEqual(4);
  });

  it("never fabricates missing holder percentages", async () => {
    const client = new CoinGeckoClient({ mode: "fixture" });
    const summary = await runScreen({
      client,
      now: new Date("2026-12-02T12:00:00Z"),
    });
    for (const c of summary.candidates) {
      const fig = c.figures.top10_holder_pct;
      if (fig.value === null) {
        expect(fig.nullReason).toBeTruthy();
      }
    }
  });
});