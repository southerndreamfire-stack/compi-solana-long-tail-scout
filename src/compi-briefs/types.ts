export type FigureSource = {
  provider: string;
  path: string;
  field: string;
};

export type SourcedFigure = {
  label: string;
  value: string | number | null;
  nullReason?: string;
  source: FigureSource | null;
};

export type RuleOutcome = "pass" | "drop";

export type RuleDecision = {
  ruleId: string;
  outcome: RuleOutcome;
  reason: string;
};

export type MarketSnapshot = {
  identity: string;
  venue: string;
  asOf: string;
  figures: SourcedFigure[];
};

export type ScreenRuleConfig = {
  venue: string;
  minLiquidityUsd: number;
  minVolumeH24Usd: number;
  maxPoolAgeHours: number;
  maxTop10HolderPct: number;
};

export type PoolScreenItem = {
  poolAddress: string;
  baseTokenAddress: string;
  poolName: string | null;
  verdict: RuleOutcome;
  decisions: RuleDecision[];
  snapshot: MarketSnapshot;
};

export type NewPoolsBrief = {
  asOf: string;
  rulesApplied: ScreenRuleConfig;
  passed: PoolScreenItem[];
  dropped: PoolScreenItem[];
};

export type TokenBrief = {
  asOf: string;
  tokenAddress: string;
  attribution: string[];
  figures: SourcedFigure[];
};

export type SearchCandidate = {
  tokenAddress: string;
  symbol: string | null;
  name: string | null;
  poolAddress: string | null;
  coingeckoCoinId: string | null;
};

export type ToolEnvelope<T> = {
  outcome: "ok" | "error" | "ambiguous" | "UPSTREAM_UNAVAILABLE";
  reason: string | null;
  asOf: string;
  data: T | null;
};