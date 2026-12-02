# compi Solana long tail scout

Hackathon entry for **CoinGecko API × Superteam Long Tail**, AI Agents track. Read only MCP tools and CLI that screen new Solana DEX pools using CoinGecko onchain data and the reusable **compi briefs** layer (source tagged figures plus a pass/drop rule engine).

> **Screenshot:** TODO add daily brief screenshot under `docs/screenshots/brief.png`  
> **Demo video:** TODO add link (3 minute walkthrough)

## What was built from 1 Dec 2026

Everything in this repository is new work for the hackathon (greenfield scout plus compi briefs library). It is separate from other compi projects.

| Area | Purpose |
| --- | --- |
| `src/compi-briefs/` | Reusable tagged figures, rule evaluation, markdown brief renderer |
| `src/coingecko/` | Solana scoped CoinGecko client (fixture or live) |
| `src/scout/` | New pool discovery pipeline |
| `src/mcp.ts` | MCP server (stdio) |
| `src/cli.ts` | `compi-scout` commands |

Build spec: [`uploads/ai-agents-solana-scout-spec.md`](uploads/ai-agents-solana-scout-spec.md)

## Setup

Requires **Node.js 20+**.

```bash
npm install
cp .env.example .env
# Add your Pro key only in the local .env file (never commit):
# COINGECKO_PRO_API_KEY=...
npm run build
npm test
```

### MCP (Cursor / other hosts)

```json
{
  "mcpServers": {
    "compi-solana-scout": {
      "command": "node",
      "args": ["/absolute/path/to/compi-solana-long-tail-scout/dist/mcp.js"],
      "env": {
        "COMPI_DATA_MODE": "fixture"
      }
    }
  }
}
```

Set `COMPI_DATA_MODE=live` and `COINGECKO_PRO_API_KEY` for live CoinGecko calls.

### CLI

```bash
npm run scout -- rules
npm run scout -- screen
npm run scout -- brief
npm run scout -- screen --live   # needs COINGECKO_PRO_API_KEY
```

## How CoinGecko API is used

Pro base URL: `https://pro-api.coingecko.com/api/v3`  
Auth: header `x-cg-pro-api-key` from `COINGECKO_PRO_API_KEY`.

| Endpoint | Role |
| --- | --- |
| `/onchain/networks/solana/new_pools` | Candidate pools (`reserve_in_usd`, `pool_created_at`, `volume_usd.h24`) |
| `/onchain/networks/solana/tokens/{token_address}/info` | `mint_authority`, `freeze_authority` |
| `/onchain/networks/solana/tokens/{token_address}/top_holders` | `holders[].percentage` |
| `/onchain/simple/networks/solana/token_price/{addresses}` | `attributes.token_prices` |

Offline tests load recorded JSON fixtures under `test/fixtures/coingecko/`. Missing upstream fields become `null` with a `nullReason` in tool output.

## How Solana is used

- Pool and token identifiers are **Solana network onchain addresses** returned by CoinGecko (base58 strings).
- The scout never submits transactions or moves funds.
- Optional **Ed25519** signature over the SHA-256 digest of the rendered brief (local key only, for auditability of agent output).

## MCP tools (read only)

| Tool | Description |
| --- | --- |
| `scout_list_rules` | Rule catalog and active thresholds |
| `scout_run_screen` | Full discover → enrich → evaluate run |
| `scout_explain_pool` | Figures and decisions for one `poolAddress` |
| `scout_render_brief` | Markdown brief plus optional signature |

No trading, swaps, or wallet spend tools are exposed.

## CoinGecko attribution

Display and brief footer include: **Data by CoinGecko API**.

## License

MIT. See [LICENSE](LICENSE).