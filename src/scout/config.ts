import { RULE_CATALOG } from "../compi-briefs/rules.js";

export type ScoutRuleConfig = {
  minReserveUsd: number;
  minPoolAgeHours: number;
  maxPoolAgeHours: number;
  maxTop10HolderPct: number;
};

export const DEFAULT_SCOUT_RULE_CONFIG: ScoutRuleConfig = {
  minReserveUsd: 10_000,
  minPoolAgeHours: 1,
  maxPoolAgeHours: 720,
  maxTop10HolderPct: 80,
};

function envNumber(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

export function loadScoutRuleConfig(): ScoutRuleConfig {
  return {
    minReserveUsd: envNumber("SCOUT_MIN_RESERVE_USD", DEFAULT_SCOUT_RULE_CONFIG.minReserveUsd),
    minPoolAgeHours: envNumber("SCOUT_MIN_POOL_AGE_HOURS", DEFAULT_SCOUT_RULE_CONFIG.minPoolAgeHours),
    maxPoolAgeHours: envNumber("SCOUT_MAX_POOL_AGE_HOURS", DEFAULT_SCOUT_RULE_CONFIG.maxPoolAgeHours),
    maxTop10HolderPct: envNumber("SCOUT_MAX_TOP10_HOLDER_PCT", DEFAULT_SCOUT_RULE_CONFIG.maxTop10HolderPct),
  };
}

export function listRulesPayload(config: ScoutRuleConfig) {
  return {
    catalog: RULE_CATALOG,
    activeThresholds: config,
    attribution: "Data by CoinGecko API",
  };
}