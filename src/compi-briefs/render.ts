import type { NewPoolsBrief, SourcedFigure, TokenBrief } from "./types.js";

const ONCHAIN_ATTR = "On-chain data provided by GeckoTerminal";
const PRICE_ATTR = "Price data by Coingecko";

function formatFigure(f: SourcedFigure): string {
  if (f.value === null) {
    return `null (${f.nullReason ?? "unknown"})`;
  }
  return String(f.value);
}

function cite(f: SourcedFigure): string {
  if (!f.source) return "";
  return `${f.source.path} · ${f.source.field}`;
}

export function renderTokenBriefMarkdown(brief: TokenBrief): string {
  const lines: string[] = [];
  lines.push("# compi Solana token brief");
  lines.push("");
  lines.push(`Token: \`${brief.tokenAddress}\``);
  lines.push(`As of: ${brief.asOf}`);
  lines.push("");
  for (const f of brief.figures) {
    lines.push(`- **${f.label}**: ${formatFigure(f)}`);
    if (f.source) {
      lines.push(`  - source: ${cite(f)}`);
    }
  }
  lines.push("");
  lines.push("---");
  for (const a of brief.attribution) {
    lines.push(a);
  }
  lines.push(ONCHAIN_ATTR);
  if (brief.figures.some((f) => f.source?.path.includes("/simple/price"))) {
    lines.push(PRICE_ATTR);
  }
  lines.push("Powered by Coingecko API");
  lines.push("");
  lines.push("Research only. Not financial advice. No trades are placed.");
  return lines.join("\n");
}

export function renderNewPoolsBriefMarkdown(brief: NewPoolsBrief): string {
  const lines: string[] = [];
  lines.push("# compi Solana new pools brief");
  lines.push("");
  lines.push(`As of: ${brief.asOf}`);
  lines.push(`Passed: ${brief.passed.length} | Dropped: ${brief.dropped.length}`);
  lines.push("");
  for (const item of brief.passed) {
    lines.push(`## PASS ${item.poolName ?? item.poolAddress}`);
    lines.push(`Pool: \`${item.poolAddress}\` · Token: \`${item.baseTokenAddress}\``);
    for (const f of item.snapshot.figures) {
      lines.push(`- **${f.label}**: ${formatFigure(f)}`);
    }
    lines.push("");
  }
  if (brief.dropped.length > 0) {
    lines.push("## Dropped (sample)");
    for (const item of brief.dropped.slice(0, 10)) {
      const reasons = item.decisions.filter((d) => d.outcome === "drop").map((d) => d.reason);
      lines.push(`- \`${item.poolAddress}\`: ${reasons.join("; ")}`);
    }
    lines.push("");
  }
  lines.push("---");
  lines.push(ONCHAIN_ATTR);
  lines.push("Powered by Coingecko API");
  return lines.join("\n");
}