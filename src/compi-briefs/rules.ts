import type { RuleDefinition, RuleDecision, TaggedFigure, RuleOutcome } from "./types.js";
import type { ScoutRuleConfig } from "../scout/config.js";

export const RULE_CATALOG: RuleDefinition[] = [
  {
    id: "min_reserve_usd",
    title: "Minimum pool reserve",
    description: "Drop when reserve_in_usd is below configured minimum.",
    figureKeys: ["reserve_in_usd"],
  },
  {
    id: "min_pool_age_hours",
    title: "Minimum pool age",
    description: "Drop when pool is younger than configured minimum hours.",
    figureKeys: ["pool_age_hours"],
  },
  {
    id: "max_pool_age_hours",
    title: "Maximum pool age",
    description: "Drop when pool is older than configured maximum hours.",
    figureKeys: ["pool_age_hours"],
  },
  {
    id: "mint_authority_renounced",
    title: "Mint authority renounced",
    description: 'Drop when mint_authority is not "no".',
    figureKeys: ["mint_authority"],
  },
  {
    id: "freeze_authority_renounced",
    title: "Freeze authority renounced",
    description: 'Drop when freeze_authority is not "no".',
    figureKeys: ["freeze_authority"],
  },
  {
    id: "max_top10_holder_pct",
    title: "Top 10 holder concentration",
    description: "Drop when top 10 holder percentage sum exceeds configured maximum.",
    figureKeys: ["top10_holder_pct"],
  },
];

function num(figures: Record<string, TaggedFigure>, key: string): number | null {
  const f = figures[key];
  if (!f || f.value === null) return null;
  if (typeof f.value === "number") return f.value;
  const parsed = Number(f.value);
  return Number.isFinite(parsed) ? parsed : null;
}

function str(figures: Record<string, TaggedFigure>, key: string): string | null {
  const f = figures[key];
  if (!f || f.value === null) return null;
  return String(f.value);
}

export function evaluateRules(
  figures: Record<string, TaggedFigure>,
  config: ScoutRuleConfig,
): { verdict: RuleOutcome; decisions: RuleDecision[] } {
  const decisions: RuleDecision[] = [];

  const reserve = num(figures, "reserve_in_usd");
  if (reserve === null) {
    decisions.push({
      ruleId: "min_reserve_usd",
      title: "Minimum pool reserve",
      outcome: "drop",
      message: "reserve_in_usd missing",
      figureKeys: ["reserve_in_usd"],
    });
  } else if (reserve < config.minReserveUsd) {
    decisions.push({
      ruleId: "min_reserve_usd",
      title: "Minimum pool reserve",
      outcome: "drop",
      message: `reserve_in_usd ${reserve} below minimum ${config.minReserveUsd}`,
      figureKeys: ["reserve_in_usd"],
    });
  } else {
    decisions.push({
      ruleId: "min_reserve_usd",
      title: "Minimum pool reserve",
      outcome: "pass",
      message: `reserve_in_usd ${reserve} meets minimum ${config.minReserveUsd}`,
      figureKeys: ["reserve_in_usd"],
    });
  }

  const age = num(figures, "pool_age_hours");
  if (age === null) {
    decisions.push({
      ruleId: "min_pool_age_hours",
      title: "Minimum pool age",
      outcome: "drop",
      message: "pool_age_hours missing",
      figureKeys: ["pool_age_hours"],
    });
    decisions.push({
      ruleId: "max_pool_age_hours",
      title: "Maximum pool age",
      outcome: "drop",
      message: "pool_age_hours missing",
      figureKeys: ["pool_age_hours"],
    });
  } else {
  if (age < config.minPoolAgeHours) {
      decisions.push({
        ruleId: "min_pool_age_hours",
        title: "Minimum pool age",
        outcome: "drop",
        message: `pool_age_hours ${age.toFixed(2)} below minimum ${config.minPoolAgeHours}`,
        figureKeys: ["pool_age_hours"],
      });
    } else {
      decisions.push({
        ruleId: "min_pool_age_hours",
        title: "Minimum pool age",
        outcome: "pass",
        message: `pool_age_hours ${age.toFixed(2)} meets minimum ${config.minPoolAgeHours}`,
        figureKeys: ["pool_age_hours"],
      });
    }
    if (age > config.maxPoolAgeHours) {
      decisions.push({
        ruleId: "max_pool_age_hours",
        title: "Maximum pool age",
        outcome: "drop",
        message: `pool_age_hours ${age.toFixed(2)} above maximum ${config.maxPoolAgeHours}`,
        figureKeys: ["pool_age_hours"],
      });
    } else {
      decisions.push({
        ruleId: "max_pool_age_hours",
        title: "Maximum pool age",
        outcome: "pass",
        message: `pool_age_hours ${age.toFixed(2)} within maximum ${config.maxPoolAgeHours}`,
        figureKeys: ["pool_age_hours"],
      });
    }
  }

  const mint = str(figures, "mint_authority");
  if (mint === null) {
    decisions.push({
      ruleId: "mint_authority_renounced",
      title: "Mint authority renounced",
      outcome: "drop",
      message: "mint_authority missing",
      figureKeys: ["mint_authority"],
    });
  } else if (mint.toLowerCase() !== "no") {
    decisions.push({
      ruleId: "mint_authority_renounced",
      title: "Mint authority renounced",
      outcome: "drop",
      message: `mint_authority is ${mint}`,
      figureKeys: ["mint_authority"],
    });
  } else {
    decisions.push({
      ruleId: "mint_authority_renounced",
      title: "Mint authority renounced",
      outcome: "pass",
      message: 'mint_authority is "no"',
      figureKeys: ["mint_authority"],
    });
  }

  const freeze = str(figures, "freeze_authority");
  if (freeze === null) {
    decisions.push({
      ruleId: "freeze_authority_renounced",
      title: "Freeze authority renounced",
      outcome: "drop",
      message: "freeze_authority missing",
      figureKeys: ["freeze_authority"],
    });
  } else if (freeze.toLowerCase() !== "no") {
    decisions.push({
      ruleId: "freeze_authority_renounced",
      title: "Freeze authority renounced",
      outcome: "drop",
      message: `freeze_authority is ${freeze}`,
      figureKeys: ["freeze_authority"],
    });
  } else {
    decisions.push({
      ruleId: "freeze_authority_renounced",
      title: "Freeze authority renounced",
      outcome: "pass",
      message: 'freeze_authority is "no"',
      figureKeys: ["freeze_authority"],
    });
  }

  const top10 = num(figures, "top10_holder_pct");
  if (top10 === null) {
    decisions.push({
      ruleId: "max_top10_holder_pct",
      title: "Top 10 holder concentration",
      outcome: "drop",
      message: "top10_holder_pct unavailable (null holder percentages)",
      figureKeys: ["top10_holder_pct"],
    });
  } else if (top10 > config.maxTop10HolderPct) {
    decisions.push({
      ruleId: "max_top10_holder_pct",
      title: "Top 10 holder concentration",
      outcome: "drop",
      message: `top10_holder_pct ${top10.toFixed(2)} above maximum ${config.maxTop10HolderPct}`,
      figureKeys: ["top10_holder_pct"],
    });
  } else {
    decisions.push({
      ruleId: "max_top10_holder_pct",
      title: "Top 10 holder concentration",
      outcome: "pass",
      message: `top10_holder_pct ${top10.toFixed(2)} within maximum ${config.maxTop10HolderPct}`,
      figureKeys: ["top10_holder_pct"],
    });
  }

  const verdict: RuleOutcome = decisions.some((d) => d.outcome === "drop") ? "drop" : "pass";
  return { verdict, decisions };
}