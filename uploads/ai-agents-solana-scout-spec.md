# compi Solana long tail scout — build spec

Hackathon: CoinGecko API × Superteam Long Tail, AI Agents track (deadline 15 Dec 2026 23:59 UTC).

## Product

Read only new pool scout for Solana DEX pools. Uses the reusable **compi briefs** layer: every figure is source tagged; pass/drop screening is a declarative rule engine. No trading, signing transactions, or fund movement.

## CoinGecko Pro endpoints (only these)

Base URL: `https://pro-api.coingecko.com/api/v3`  
Auth header: `x-cg-pro-api-key` from env `COINGECKO_PRO_API_KEY`.

| Endpoint | Use |
| --- | --- |
| `GET /onchain/networks/solana/new_pools` | Discover candidates (`include=base_token,quote_token,dex`) |
| `GET /onchain/networks/solana/tokens/{token_address}/info` | `mint_authority`, `freeze_authority`, metadata |
| `GET /onchain/networks/solana/tokens/{token_address}/top_holders` | `holders[].percentage` concentration |
| `GET /onchain/simple/networks/solana/token_price/{addresses}` | `attributes.token_prices` for base token USD |

### Field names used in rules and briefs

**Pool (`data[].attributes`):** `address`, `name`, `pool_created_at`, `reserve_in_usd`, `volume_usd.h24`

**Token info (`data.attributes`):** `address`, `symbol`, `name`, `mint_authority`, `freeze_authority` (`"no"` means renounced)

**Top holders (`data.attributes`):** `holders[].percentage`, `holders[].rank`

**Token price (`data.attributes.token_prices`):** address keyed USD strings

Missing fields → `null` in output with `nullReason`, never invented values.

## Default pass/drop rules

| Rule ID | Drop when |
| --- | --- |
| `min_reserve_usd` | `reserve_in_usd` < 10_000 |
| `min_pool_age_hours` | pool age < 1 hour |
| `max_pool_age_hours` | pool age > 720 hours |
| `mint_authority_renounced` | `mint_authority` ≠ `"no"` |
| `freeze_authority_renounced` | `freeze_authority` ≠ `"no"` |
| `max_top10_holder_pct` | sum of top 10 `percentage` > 80 (drop if percentages unavailable) |

Overrides via env vars documented in `.env.example`.

## compi briefs layer (reusable)

- `TaggedFigure`: `{ key, value, unit?, source, nullReason? }`
- `source`: `{ provider, endpoint, fieldPath, fetchedAtUtc }`
- `evaluateRules(figures, rules)` → per rule `pass` | `drop` with cites to figure keys
- `renderBriefMarkdown(run)` → daily brief with attribution footer

## MCP tools (read only)

| Tool | Description |
| --- | --- |
| `scout_list_rules` | Default rules and env overrides |
| `scout_run_screen` | Discover, enrich, evaluate, return JSON summary |
| `scout_explain_pool` | One pool address: figures + rule decisions |
| `scout_render_brief` | Markdown brief for last run or provided payload |

## CLI

`compi-scout rules | screen [--live] | brief [--live]`

## Solana

Solana base58 pool and token addresses from CoinGecko onchain data. Optional Ed25519 signature over brief digest (local key only, no on chain transaction).

## Deliverables

TypeScript MCP server, CLI, offline fixtures, tests, MIT LICENSE, README sections per hackathon checklist.