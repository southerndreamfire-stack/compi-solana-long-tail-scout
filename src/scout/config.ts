import { DEFAULT_RULE_IDS } from "../compi-briefs/rules.js";
import type { ScreenRuleConfig } from "../compi-briefs/types.js";

export const DEFAULT_SCREEN_RULES: ScreenRuleConfig = {
  venue: "solana",
  minLiquidityUsd: 10_000,
  minVolumeH24Usd: 1_000,
  maxPoolAgeHours: 72,
  maxTop10HolderPct: 40,
};

function envNumber(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

export function loadScreenRuleConfig(overrides?: Partial<ScreenRuleConfig>): ScreenRuleConfig {
  return {
    venue: overrides?.venue ?? DEFAULT_SCREEN_RULES.venue,
    minLiquidityUsd: overrides?.minLiquidityUsd ?? envNumber("SCOUT_MIN_RESERVE_USD", DEFAULT_SCREEN_RULES.minLiquidityUsd),
    minVolumeH24Usd: overrides?.minVolumeH24Usd ?? envNumber("SCOUT_MIN_VOLUME_H24_USD", DEFAULT_SCREEN_RULES.minVolumeH24Usd),
    maxPoolAgeHours: overrides?.maxPoolAgeHours ?? envNumber("SCOUT_MAX_POOL_AGE_HOURS", DEFAULT_SCREEN_RULES.maxPoolAgeHours),
    maxTop10HolderPct: overrides?.maxTop10HolderPct ?? envNumber("SCOUT_MAX_TOP10_HOLDER_PCT", DEFAULT_SCREEN_RULES.maxTop10HolderPct),
  };
}

export function ruleCatalog() {
  return {
    ruleIds: DEFAULT_RULE_IDS,
    defaults: DEFAULT_SCREEN_RULES,
    envOverrides: [
      "SCOUT_MIN_RESERVE_USD",
      "SCOUT_MIN_VOLUME_H24_USD",
      "SCOUT_MAX_POOL_AGE_HOURS",
      "SCOUT_MAX_TOP10_HOLDER_PCT",
    ],
  };
}