export type FigureSource = {
  provider: string;
  endpoint: string;
  fieldPath: string;
  fetchedAtUtc: string;
};

export type TaggedFigure = {
  key: string;
  value: number | string | null;
  unit?: string;
  source: FigureSource | null;
  nullReason?: string;
};

export type RuleOutcome = "pass" | "drop";

export type RuleDecision = {
  ruleId: string;
  title: string;
  outcome: RuleOutcome;
  message: string;
  figureKeys: string[];
};

export type RuleDefinition = {
  id: string;
  title: string;
  description: string;
  figureKeys: string[];
};

export type CandidateVerdict = {
  poolAddress: string;
  baseTokenAddress: string;
  verdict: RuleOutcome;
  decisions: RuleDecision[];
  figures: Record<string, TaggedFigure>;
};

export type ScoutRunSummary = {
  runId: string;
  generatedAtUtc: string;
  dataMode: "fixture" | "live";
  candidates: CandidateVerdict[];
  passed: CandidateVerdict[];
  dropped: CandidateVerdict[];
};