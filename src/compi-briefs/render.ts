import type { CandidateVerdict, ScoutRunSummary, TaggedFigure } from "./types.js";

const ATTRIBUTION = "Data by CoinGecko API";

function formatFigure(f: TaggedFigure): string {
  if (f.value === null) {
    return `null (${f.nullReason ?? "unknown"})`;
  }
  const unit = f.unit ? ` ${f.unit}` : "";
  return `${f.value}${unit}`;
}

function cite(f: TaggedFigure): string {
  if (!f.source) return "source: unavailable";
  return `${f.source.endpoint} \`${f.source.fieldPath}\` @ ${f.source.fetchedAtUtc}`;
}

export function renderBriefMarkdown(summary: ScoutRunSummary, signature?: string): string {
  const lines: string[] = [];
  lines.push("# compi Solana new pool daily brief");
  lines.push("");
  lines.push(`Generated: ${summary.generatedAtUtc} UTC`);
  lines.push(`Run: ${summary.runId}`);
  lines.push(`Mode: ${summary.dataMode}`);
  lines.push("");
  lines.push(`Passed: ${summary.passed.length} | Dropped: ${summary.dropped.length}`);
  lines.push("");

  if (summary.passed.length === 0) {
    lines.push("_No pools passed screening in this run._");
    lines.push("");
  }

  for (const c of summary.passed) {
    lines.push(`## PASS — ${c.figures.pool_name?.value ?? c.poolAddress}`);
    lines.push("");
    lines.push(`Pool: \`${c.poolAddress}\``);
    lines.push(`Base token: \`${c.baseTokenAddress}\``);
    lines.push("");
    for (const key of Object.keys(c.figures).sort()) {
      const fig = c.figures[key]!;
      lines.push(`- **${key}**: ${formatFigure(fig)} (${cite(fig)})`);
    }
    lines.push("");
  }

  if (summary.dropped.length > 0) {
    lines.push("## Dropped (sample)");
    lines.push("");
    for (const c of summary.dropped.slice(0, 10)) {
      const failed = c.decisions.filter((d) => d.outcome === "drop");
      lines.push(
        `- \`${c.poolAddress}\`: ${failed.map((d) => d.message).join("; ")}`,
      );
    }
    lines.push("");
  }

  lines.push("---");
  lines.push(ATTRIBUTION);
  lines.push("");
  lines.push("Screening only. Not financial advice. No trades are placed.");
  if (signature) {
    lines.push("");
    lines.push(`Brief signature (Ed25519, off chain): \`${signature}\``);
  }
  return lines.join("\n");
}