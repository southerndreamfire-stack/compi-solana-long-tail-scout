import {
  numericFigure,
  stringFigure,
} from "./figures.js";
import type { MarketSnapshot, RuleDecision, RuleOutcome, ScreenRuleConfig } from "./types.js";

export type AuthorityState = "off" | "on" | "unknown";

export function authorityState(raw: string | null): AuthorityState {
  if (raw === null) return "unknown";
  if (raw.toLowerCase() === "no") return "off";
  return "on";
}

export const DEFAULT_RULE_IDS = [
  "venue",
  "min_liquidity_usd",
  "min_volume_h24_usd",
  "max_pool_age_hours",
  "mint_authority_off",
  "freeze_authority_off",
  "max_top10_holder_share",
] as const;

export function evaluateSnapshotRules(
  snapshot: MarketSnapshot,
  config: ScreenRuleConfig,
): { verdict: RuleOutcome; decisions: RuleDecision[] } {
  const decisions: RuleDecision[] = [];
  const figures = snapshot.figures;

  if (snapshot.venue !== config.venue) {
    decisions.push({
      ruleId: "venue",
      outcome: "drop",
      reason: `venue ${snapshot.venue} is not ${config.venue}`,
    });
  } else {
    decisions.push({
      ruleId: "venue",
      outcome: "pass",
      reason: `venue is ${config.venue}`,
    });
  }

  const liquidity = numericFigure(figures, "liquidityUsd");
  if (liquidity === null) {
    decisions.push({
      ruleId: "min_liquidity_usd",
      outcome: "drop",
      reason: "liquidityUsd missing",
    });
  } else if (liquidity < config.minLiquidityUsd) {
    decisions.push({
      ruleId: "min_liquidity_usd",
      outcome: "drop",
      reason: `liquidityUsd ${liquidity} below ${config.minLiquidityUsd}`,
    });
  } else {
    decisions.push({
      ruleId: "min_liquidity_usd",
      outcome: "pass",
      reason: `liquidityUsd ${liquidity} meets minimum`,
    });
  }

  const volume = numericFigure(figures, "volumeH24Usd");
  if (volume === null) {
    decisions.push({
      ruleId: "min_volume_h24_usd",
      outcome: "drop",
      reason: "volumeH24Usd missing",
    });
  } else if (volume < config.minVolumeH24Usd) {
    decisions.push({
      ruleId: "min_volume_h24_usd",
      outcome: "drop",
      reason: `volumeH24Usd ${volume} below ${config.minVolumeH24Usd}`,
    });
  } else {
    decisions.push({
      ruleId: "min_volume_h24_usd",
      outcome: "pass",
      reason: `volumeH24Usd ${volume} meets minimum`,
    });
  }

  const age = numericFigure(figures, "poolAgeHours");
  if (age === null) {
    decisions.push({
      ruleId: "max_pool_age_hours",
      outcome: "drop",
      reason: "poolAgeHours missing",
    });
  } else if (age > config.maxPoolAgeHours) {
    decisions.push({
      ruleId: "max_pool_age_hours",
      outcome: "drop",
      reason: `poolAgeHours ${age.toFixed(2)} above ${config.maxPoolAgeHours}`,
    });
  } else {
    decisions.push({
      ruleId: "max_pool_age_hours",
      outcome: "pass",
      reason: `poolAgeHours ${age.toFixed(2)} within maximum`,
    });
  }

  const mintRaw = stringFigure(figures, "mintAuthority");
  const mint = authorityState(mintRaw);
  if (mint === "unknown") {
    decisions.push({
      ruleId: "mint_authority_off",
      outcome: "drop",
      reason: "mintAuthority unknown (null upstream)",
    });
  } else if (mint === "on") {
    decisions.push({
      ruleId: "mint_authority_off",
      outcome: "drop",
      reason: "mint authority is not off",
    });
  } else {
    decisions.push({
      ruleId: "mint_authority_off",
      outcome: "pass",
      reason: 'mintAuthority is "no"',
    });
  }

  const freezeRaw = stringFigure(figures, "freezeAuthority");
  const freeze = authorityState(freezeRaw);
  if (freeze === "unknown") {
    decisions.push({
      ruleId: "freeze_authority_off",
      outcome: "drop",
      reason: "freezeAuthority unknown (null upstream)",
    });
  } else if (freeze === "on") {
    decisions.push({
      ruleId: "freeze_authority_off",
      outcome: "drop",
      reason: "freeze authority is not off",
    });
  } else {
    decisions.push({
      ruleId: "freeze_authority_off",
      outcome: "pass",
      reason: 'freezeAuthority is "no"',
    });
  }

  const top10 = numericFigure(figures, "top10HolderSharePct");
  if (top10 === null) {
    decisions.push({
      ruleId: "max_top10_holder_share",
      outcome: "pass",
      reason: "top10HolderSharePct not present; rule skipped",
    });
  } else if (top10 > config.maxTop10HolderPct) {
    decisions.push({
      ruleId: "max_top10_holder_share",
      outcome: "drop",
      reason: `top10HolderSharePct ${top10} above ${config.maxTop10HolderPct}`,
    });
  } else {
    decisions.push({
      ruleId: "max_top10_holder_share",
      outcome: "pass",
      reason: `top10HolderSharePct ${top10} within maximum`,
    });
  }

  const verdict: RuleOutcome = decisions.some((d) => d.outcome === "drop") ? "drop" : "pass";
  return { verdict, decisions };
}