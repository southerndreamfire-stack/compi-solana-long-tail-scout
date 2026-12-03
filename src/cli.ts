#!/usr/bin/env node
import { CoinGeckoClient } from "./coingecko/client.js";
import { compiSolanaScout } from "./solana/scout-token.js";
import { compiSolanaNewPools } from "./solana/screen-pools.js";
import { ruleCatalog } from "./scout/config.js";

const [cmd, ...rest] = process.argv.slice(2);

if (rest.includes("--live")) {
  process.env.COMPI_DATA_MODE = "live";
}

async function main() {
  const client = CoinGeckoClient.fromEnv();

  if (cmd === "rules") {
    console.log(JSON.stringify(ruleCatalog(), null, 2));
    return;
  }

  if (cmd === "scout") {
    const token = rest.filter((a) => !a.startsWith("--"))[0];
    if (!token) {
      console.error("Usage: compi-scout scout <address|query> [--live]");
      process.exit(1);
    }
    const result = await compiSolanaScout(client, token);
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  if (cmd === "new-pools") {
    const result = await compiSolanaNewPools(client);
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.error("Usage: compi-scout <rules|scout|new-pools> [--live]");
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});