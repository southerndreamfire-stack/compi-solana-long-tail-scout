#!/usr/bin/env node
import { listRulesPayload, loadScoutRuleConfig } from "./scout/config.js";
import { renderBriefFromRun, runScreen } from "./scout/pipeline.js";

const cmd = process.argv[2];

async function main() {
  if (cmd === "rules") {
    console.log(JSON.stringify(listRulesPayload(loadScoutRuleConfig()), null, 2));
    return;
  }

  if (cmd === "screen") {
    if (process.argv.includes("--live")) {
      process.env.COMPI_DATA_MODE = "live";
    }
    const summary = await runScreen();
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  if (cmd === "brief") {
    if (process.argv.includes("--live")) {
      process.env.COMPI_DATA_MODE = "live";
    }
    const summary = await runScreen();
    const brief = await renderBriefFromRun(summary, true);
    process.stdout.write(brief.markdown);
    return;
  }

  console.error(`Usage: compi-scout <rules|screen|brief> [--live]`);
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});