#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { listRulesPayload, loadScoutRuleConfig } from "./scout/config.js";
import {
  explainPool,
  renderBriefFromRun,
  runScreen,
} from "./scout/pipeline.js";

const server = new Server(
  {
    name: "compi-solana-scout",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "scout_list_rules",
      description:
        "List pass/drop rule catalog and active thresholds. Read only.",
      inputSchema: { type: "object", properties: {} },
    },
    {
      name: "scout_run_screen",
      description:
        "Discover Solana new pools via CoinGecko, enrich, evaluate rules. Read only.",
      inputSchema: {
        type: "object",
        properties: {
          maxCandidates: { type: "number", description: "Max pools to evaluate" },
        },
      },
    },
    {
      name: "scout_explain_pool",
      description:
        "Explain pass/drop decision and tagged figures for one pool address.",
      inputSchema: {
        type: "object",
        properties: {
          poolAddress: { type: "string" },
        },
        required: ["poolAddress"],
      },
    },
    {
      name: "scout_render_brief",
      description:
        "Run screen (fixture or live) and return markdown daily brief with CoinGecko attribution.",
      inputSchema: {
        type: "object",
        properties: {
          withSignature: { type: "boolean", default: true },
        },
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const name = request.params.name;
  const args = (request.params.arguments ?? {}) as Record<string, unknown>;

  try {
    if (name === "scout_list_rules") {
      const payload = listRulesPayload(loadScoutRuleConfig());
      return {
        content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      };
    }

    if (name === "scout_run_screen") {
      const maxCandidates =
        typeof args.maxCandidates === "number" ? args.maxCandidates : undefined;
      const summary = await runScreen({ maxCandidates });
      return {
        content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
      };
    }

    if (name === "scout_explain_pool") {
      const poolAddress = String(args.poolAddress ?? "");
      const verdict = await explainPool(poolAddress);
      if (!verdict) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: "pool_not_in_latest_new_pools", poolAddress }),
            },
          ],
        };
      }
      return {
        content: [{ type: "text", text: JSON.stringify(verdict, null, 2) }],
      };
    }

    if (name === "scout_render_brief") {
      const summary = await runScreen();
      const withSignature = args.withSignature !== false;
      const brief = await renderBriefFromRun(summary, withSignature);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                markdown: brief.markdown,
                signature: brief.signature ?? null,
                publicKeyBase64: brief.publicKeyBase64 ?? null,
                summary,
              },
              null,
              2,
            ),
          },
        ],
      };
    }

    throw new Error(`Unknown tool: ${name}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      content: [{ type: "text", text: JSON.stringify({ error: message }) }],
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