#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { ruleCatalog } from "./scout/config.js";
import { CoinGeckoClient } from "./coingecko/client.js";
import { compiSolanaScout } from "./solana/scout-token.js";
import { compiSolanaNewPools } from "./solana/screen-pools.js";
import type { ScreenRuleConfig } from "./compi-briefs/types.js";

const readOnlyMeta = { readOnlyHint: true };

function toolSchema() {
  return [
    {
      name: "compi_solana_scout",
      description:
        "Solana token brief with sourced figures (price, volume, liquidity, pool age, holder concentration, mint/freeze authority). Read only.",
      inputSchema: {
        type: "object",
        properties: {
          token: { type: "string", description: "Solana token address, name, or symbol" },
        },
        required: ["token"],
      },
      annotations: readOnlyMeta,
    },
    {
      name: "compi_solana_new_pools",
      description:
        "Screen new Solana pools via CoinGecko megafilter; pass/drop with reasons. Read only.",
      inputSchema: {
        type: "object",
        properties: {
          rules: {
            type: "object",
            properties: {
              minLiquidityUsd: { type: "number" },
              minVolumeH24Usd: { type: "number" },
              maxPoolAgeHours: { type: "number" },
              maxTop10HolderPct: { type: "number" },
            },
          },
        },
      },
      annotations: readOnlyMeta,
    },
    {
      name: "compi_scout",
      description: "Alias: compi_solana_scout when source is solana.",
      inputSchema: {
        type: "object",
        properties: {
          source: { type: "string", enum: ["solana"] },
          token: { type: "string" },
        },
        required: ["source", "token"],
      },
      annotations: readOnlyMeta,
    },
    {
      name: "compi_screen",
      description: "Alias: compi_solana_new_pools when source is solana.",
      inputSchema: {
        type: "object",
        properties: {
          source: { type: "string", enum: ["solana"] },
          rules: { type: "object" },
        },
        required: ["source"],
      },
      annotations: readOnlyMeta,
    },
  ];
}

async function handleScout(client: CoinGeckoClient, token: string) {
  const result = await compiSolanaScout(client, token);
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}

async function handleNewPools(
  client: CoinGeckoClient,
  rules?: Partial<ScreenRuleConfig>,
) {
  const result = await compiSolanaNewPools(client, rules);
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}

const server = new Server(
  { name: "compi-solana-scout", version: "0.2.0" },
  { capabilities: { tools: {} } },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: toolSchema(),
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const name = request.params.name;
  const args = (request.params.arguments ?? {}) as Record<string, unknown>;
  const client = CoinGeckoClient.fromEnv();

  try {
    if (name === "compi_solana_scout") {
      return handleScout(client, String(args.token ?? ""));
    }
    if (name === "compi_solana_new_pools") {
      return handleNewPools(client, args.rules as Partial<ScreenRuleConfig> | undefined);
    }
    if (name === "compi_scout") {
      if (args.source !== "solana") {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ outcome: "error", reason: "only source=solana is supported" }),
            },
          ],
          isError: true,
        };
      }
      return handleScout(client, String(args.token ?? ""));
    }
    if (name === "compi_screen") {
      if (args.source !== "solana") {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ outcome: "error", reason: "only source=solana is supported" }),
            },
          ],
          isError: true,
        };
      }
      return handleNewPools(client, args.rules as Partial<ScreenRuleConfig> | undefined);
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ outcome: "error", reason: `unknown tool ${name}`, catalog: ruleCatalog() }),
        },
      ],
      isError: true,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      content: [{ type: "text", text: JSON.stringify({ outcome: "error", reason: message }) }],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});