# compi Solana long tail scout

Public hackathon entry for **CoinGecko API × Superteam Long Tail**, AI Agents track only. Read only agent tools that produce short, sourced briefs for Solana long tail tokens and new pools. Built on a reusable **compi briefs** layer (source tagged figures and a venue neutral pass/drop rule engine) with CoinGecko onchain data as the first live source.

**Screenshots:** [`docs/screenshots/`](docs/screenshots/)  
**Demo video:** [Watch the 3 minute demo](https://github.com/southerndreamfire-stack/compi-solana-long-tail-scout/releases/download/demo-v1/compi-solana-long-tail-scout-demo.mp4)

Spec: [`uploads/ai-agents-solana-scout-spec.md`](uploads/ai-agents-solana-scout-spec.md)

## Setup

Node.js 20+.

```bash
npm install
cp .env.example .env
```

Put your CoinGecko Pro key **only** in the local `.env` file (never commit):

```bash
COINGECKO_PRO_API_KEY=your_key_here
```

Header: `x-cg-pro-api-key` · Base URL: `https://pro-api.coingecko.com/api/v3`

```bash
npm run build
npm test
npm run start:mcp          # MCP stdio server
npm run scout -- rules
npm run scout -- scout TokenPass1111111111111111111111111111111111
npm run scout -- new-pools
```

Live mode: `COMPI_DATA_MODE=live` plus a valid `COINGECKO_PRO_API_KEY`.

### MCP config example

```json
{
  "mcpServers": {
    "compi-solana-scout": {
      "command": "node",
      "args": ["/absolute/path/to/dist/mcp.js"],
      "env": { "COMPI_DATA_MODE": "fixture" }
    }
  }
}
```

## How Coingecko API is used

| Use | Path | Fields / params |
| --- | --- | --- |
| Resolve name, symbol, or address | `GET /onchain/search/pools` | `query`, `network=solana`, `include=base_token,quote_token,dex` |
| Token price, volume, liquidity | `GET /onchain/networks/solana/tokens/{address}` | `price_usd`, `volume_usd.h24`, `total_reserve_in_usd` |
| Security and holder buckets | `GET /onchain/networks/solana/tokens/{address}/info` | `mint_authority`, `freeze_authority`, `holders.distribution_percentage.top_10` |
| Top holders (optional enrichment) | `GET /onchain/networks/solana/tokens/{address}/top_holders` | `holders[].percentage` |
| Pool age for a token | `GET /onchain/networks/solana/tokens/{address}/pools` | `pool_created_at`, `reserve_in_usd` |
| New pool discovery | `GET /onchain/pools/megafilter` | `networks=solana`, `reserve_in_usd_min`, `h24_volume_usd_min`, `pool_created_hour_max`, `sort=pool_created_at_desc` |
| Listed reference price (optional) | `GET /simple/price` | `{coin_id}.usd` when `coingecko_coin_id` is present |

Authority mapping: `"no"` means off; any other non null value means on; `null` is unknown and fails closed on screen rules.

Offline tests use recorded responses under `test/fixtures/coingecko/`. Missing values are `null` with `nullReason`, never invented.

## How Solana is used

Every onchain call uses network id **`solana`**. Pool and token addresses are Solana base58 strings from CoinGecko onchain data. There is **no Solana wallet**, no user signature, no onchain program call, and **no trading** (no `compi_propose`, no swaps).

## What was built from 1 Dec 2026 onwards

This repository is a **new** feature surface, separate from compi trading tools and from the trade check hackathon entry:

| Piece | Description |
| --- | --- |
| `compi-briefs` | Sourced figure shape `{ label, value, source: { provider, path, field } }` and generic pass/drop rule engine |
| Solana adapter | Maps CoinGecko onchain fields into snapshots; `solana` is the first live source |
| `compi_solana_scout` | Token brief with required figures and attribution |
| `compi_solana_new_pools` | Megafilter discovery plus rule screening with pass/drop reasons |
| Aliases | `compi_scout` (`source=solana`), `compi_screen` (`source=solana`) |

Tool responses use the compi data wrapper shape: `outcome`, `reason`, `asOf`, `data`.

## MCP tools (read only)

| Tool | Purpose |
| --- | --- |
| `compi_solana_scout` | Brief for one token address or search query |
| `compi_solana_new_pools` | Screen new Solana pools with overridable rules |
| `compi_scout` | Alias when `source` is `solana` |
| `compi_screen` | Alias when `source` is `solana` |

## Default screen rules (overridable)

| Rule | Default |
| --- | --- |
| Venue | `solana` |
| Minimum liquidity | `reserve_in_usd` ≥ 10 000 USD |
| Minimum 24h volume | `volume_usd.h24` ≥ 1 000 USD |
| Maximum pool age | 72 hours from `pool_created_at` |
| Mint authority | must be off (`"no"`) |
| Freeze authority | must be off (`"no"`) |
| Top 10 holder share | drop if `holders.distribution_percentage.top_10` > 40 when present |

Env overrides: `SCOUT_MIN_RESERVE_USD`, `SCOUT_MIN_VOLUME_H24_USD`, `SCOUT_MAX_POOL_AGE_HOURS`, `SCOUT_MAX_TOP10_HOLDER_PCT`.


## Screenshots

Live CoinGecko Solana runs, captured on 3 Dec 2026.

Ambiguous name search, no token selected:

![Ambiguous search candidates](docs/screenshots/ambiguous-search.png)

Sourced Bonk brief, including CoinGecko attribution:

![Bonk brief with sources](docs/screenshots/bonk-brief.png)

New pools brief, with pass and drop reasons. Null figures include a reason and are never invented:

![New pools pass and drop](docs/screenshots/new-pools.png)

## Attribution

Follow the [CoinGecko attribution guide](https://brand.coingecko.com/resources/attribution-guide).

- Onchain figures: **On-chain data provided by GeckoTerminal** and **Powered by Coingecko API**
- Listed coin reference from `/simple/price`: **Price data by Coingecko**

Use official CoinGecko and GeckoTerminal brand assets from the brand kit, not attribution sample images. Do not imply partnership or endorsement.

## Security

Never commit API keys. Leaked keys disqualify the hackathon entry. This repo includes `.env.example` with an empty key and `.gitignore` for `.env`.

## License

MIT. See [LICENSE](LICENSE).