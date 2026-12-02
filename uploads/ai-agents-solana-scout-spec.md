# Solana long tail scout

Status: spec only. Not built, not deployed, not submitted.  
Approved: Max, 2 Dec 2026, Australia/Brisbane ("spec them both lets go for those two").  
Revised: Max, 3 Dec 2026, Australia/Brisbane ("do BOTH tracks; build the checks so we can easily reuse them for ALL venues"; "create the specs for both submission items and we go from there").  
Track: AI Agents with Coingecko Data (Long Tail: A Solana Hackathon).  
Deadline: 15 Dec 2026 23:59 UTC (16 Dec 2026 9:59am Australia/Brisbane). Results: 22 Dec 2026.

This is a separate project from the Solana trade check entry. One project, one track. Do not submit this work in any other track. See "How the two entries stay separate" below.

## 1. One-line pitch

An agent tool on the compi MCP server that turns a Solana token or a request for new pools into a short, sourced brief, with every figure traceable to CoinGecko, built on a reusable brief and rule layer that can later screen markets on any venue.

## 2. Track and why it fits

Enter **AI Agents** only.

The track lens is: does it act reliably on its own, and are its answers grounded in data? This build is a research and monitoring agent. The AI Agents FAQ says research, monitoring and reporting agents are welcome; the agent does not trade.

It matches two official idea prompts (token due diligence and a new-pool scout) without being a reskin of the Builder Kit. Judges can call the tools from the README, read a brief, and see the CoinGecko path and field behind each number.

If the main thing built were a pre-trade guardrail, that would belong in Trading. That work is the other project.

## 3. User story and 3-minute demo

User: someone already connecting an agent (Claude, ChatGPT, Grok, Cursor) to compi, who wants a trustworthy first look at a long tail Solana token before they do anything else.

### Demo video beats (up to 3 minutes)

1. **0:00 to 0:20.** State the problem: long tail Solana tokens are easy to talk about and hard to check. This tool writes a short brief where every number is sourced.
2. **0:20 to 1:10.** Call `compi_solana_scout` (or `compi_scout` with source `solana`) with a Solana token address. Show the brief: name, price, 24h volume, liquidity, pool age, holder concentration, mint and freeze authority. Point to the `source` on two or three figures (endpoint path and field). Show the attribution line.
3. **1:10 to 1:40.** Call the same tool with a ticker that matches more than one token. Show that it returns candidates and does not guess.
4. **1:40 to 2:25.** Call `compi_solana_new_pools` with explicit rules (for example: Solana only, minimum liquidity, maximum pool age, mint and freeze must be off). Show a short daily-style brief of pools that passed, each with reasons, and one example that was dropped, with the reason.
5. **2:25 to 2:50.** Optional schedule: run the same new-pools call as a daily brief (a local cron or agent schedule in the public repo). No trade is placed. One sentence is enough to say the rule engine is venue-neutral and Solana is the first data source.
6. **2:50 to 3:00.** Close: this is a new compi feature built from 1 Dec 2026, judges can run it from the README, and the brief layer stays on the MCP after the hackathon.

Do not show live Solana trading, profits, user counts, or audits. Do not show a real API key. Do not show a live Hyperliquid, Aster or Lighter scout.

## 4. Scope for 15 Dec

### Must have

- A reusable brief and rule layer (`compi-briefs`): source-tagged figures, and a pass/drop rule engine that is not hard-coded to Solana.
- A Solana data source adapter, using CoinGecko onchain data and network id `solana` only, as the first (and only live) source for this entry.
- Resolve a Solana token by contract address, or by name or symbol. If a name or symbol is ambiguous, return ranked candidates. Do not pick silently.
- `compi_solana_scout`: a short brief for one token, with every figure carrying a `source` (provider, path and field). Required figures: price, 24h volume, liquidity, pool age, holder concentration, mint authority, freeze authority. A generic `compi_scout` that takes `source=solana` is fine as the underlying tool; the Solana name can be a thin alias for the demo.
- `compi_solana_new_pools`: list new Solana pools that pass the caller's rules, with a pass or drop reason for each considered pool. Default rules are documented and overridable. A generic `compi_screen` that takes `source=solana` is likewise fine.
- Attribution on every brief and any UI, following the CoinGecko attribution guide.
- A standalone public GitHub repo a judge can run from the README, with `.env.example` and no real keys.
- Automated tests for sourcing, rule pass/drop (including at least one non-Solana fixture source, so the engine is not Solana-only), ambiguity, and "no key in the repo".
- A 3-minute demo video, recorded against the public repo.

### Will not have

- Any trading, paper or live. No `compi_propose`, no Solana wallet, no swap, no withdraw.
- Live screening of Hyperliquid, Aster or Lighter markets in this entry. Those sources can be described as later adapters; do not claim they work live.
- CoinGecko webhooks (not part of hackathon access).
- Telegram or Discord delivery as a hard requirement. A scheduled brief is a repeated tool call, documented for cron or the user's agent.
- `checks=no_honeypot` on Solana. The megafilter docs say that check is not supported for Solana.
- Changing existing CMP-170 tools, or inventing a second MCP server for the product path.
- Opening private compi repos, committing secrets, or pasting the Analyst key into chat, docs, tests or screenshots.
- A shared public package or third repo that this submission depends on. See "How the two entries stay separate".
- Claims of live users, volume, audits, or a CoinGecko partnership.

## Reusable core (generic vs Solana-specific)

The public repo ships a small `compi-briefs` layer plus a Solana/CoinGecko adapter. The same rule engine should later screen markets on any venue. compi is adding Solana as a venue soon; this layer is what we keep.

**Generic (not venue-specific):**

- A sourced figure: `{ label, value, source: { provider, path, field } }`. Missing values are `null` with a short reason. Never invent a number.
- A market or pool snapshot the engine can score: identity, venue or source id, price, volume, liquidity, age, optional token-risk fields, `asOf`.
- A rule engine: an ordered list of predicates (minimum liquidity, minimum volume, maximum age, maximum top-holder share, required token-risk state, and similar). Each item is `pass` or `drop` with the rule id and a short reason.
- Default rule sets that callers can override. The engine does not call any API itself.

**Solana-specific (the first data source):**

- CoinGecko onchain calls in section 5, always with network id `solana`.
- Mapping those fields into the snapshot: `price_usd` or `base_token_price_usd` to price, `volume_usd.h24` to volume, `reserve_in_usd` or `total_reserve_in_usd` to liquidity, elapsed time from `pool_created_at` to age, `mint_authority` and `freeze_authority` to token risk, `holders.distribution_percentage.top_10` to concentration.
- Authority mapping: treat `no` as off, any other non-null value as authority present, `null` as unknown. Unknown fails closed (drop and say why).
- Megafilter query params for new-pool discovery (`pool_created_hour_min` / `max`, `reserve_in_usd_min`, `h24_volume_usd_min`).
- Attribution for CoinGecko and GeckoTerminal.

**Later adapters (not live in this entry):** a Hyperliquid, Aster or Lighter source would map existing compi data (ticker, volume, book) into the same snapshot and reuse the same rules, skipping token-risk rules that do not apply. Do not ship live calls for those venues in the hackathon repo.

Suggested default rules for the Solana source (overridable per call), expressed as generic predicates:

- Source or venue is `solana` only.
- Minimum liquidity 10000 (from `reserve_in_usd`).
- Minimum 24h volume 1000 (from `volume_usd.h24`).
- Maximum age 72 hours (from `pool_created_at`).
- Drop if mint authority is not off.
- Drop if freeze authority is not off.
- Drop if top-10 holder share is above 40, when that field is present.
- If a required security field is `null` or the info call fails, drop and say why, rather than passing silently.

## 5. CoinGecko endpoints used (verified)

Base URL: `https://pro-api.coingecko.com/api/v3`.  
Auth: header `x-cg-pro-api-key`, value from the env var `COINGECKO_PRO_API_KEY` only. Never commit the key, never print it, never put it in `.env.example`.

The complimentary Analyst key is free until 31 Dec 2026. Megafilter and top holders are documented as Analyst plan and above. Other endpoints below had no Analyst-only badge on the docs pages checked on 2 Dec 2026.

Use only these paths. If an implementation needs another path, verify it on docs.coingecko.com first and update this spec. Do not use unofficial parameter names from overview pages (for example `pool_age_min` or `reserve_usd_min`). The OpenAPI names on the reference pages are the ones below.

| Use in the brief | Path | Fields or params we use | Notes |
| --- | --- | --- | --- |
| Resolve a name, symbol, or address to Solana pools and tokens | `GET /onchain/search/pools` | Query: `query`, `network=solana`, `include=base_token,quote_token,dex`. From each pool: `attributes.address`, `attributes.name`, `attributes.pool_created_at`, `attributes.base_token_price_usd`, `attributes.reserve_in_usd`, `attributes.volume_usd.h24`. From `included`: token `address`, `name`, `symbol`, `coingecko_coin_id`. | Pagination beyond 10 pages is Analyst plan or above. |
| Price, 24h volume, token-side liquidity | `GET /onchain/networks/{network}/tokens/{address}` with `{network}=solana` | `attributes.price_usd`, `attributes.volume_usd.h24`, `attributes.total_reserve_in_usd`, `attributes.name`, `attributes.symbol`, `attributes.coingecko_coin_id`. Optional `include=top_pools`. | `total_reserve_in_usd` is the requested token's reserve across pools, not both sides of a pair. |
| Security flags, holder buckets, GT score | `GET /onchain/networks/{network}/tokens/{address}/info` with `{network}=solana` | `attributes.mint_authority`, `attributes.freeze_authority`, `attributes.holders.count`, `attributes.holders.distribution_percentage.top_10` (Solana also has `11_20`, `21_40`, `rest`), `attributes.gt_score`, `attributes.gt_verified`, `attributes.is_honeypot`, `attributes.developer_holding_percentage`. | Holder data is documented as Beta. Metadata is unvetted unless `gt_verified` is true or CoinGecko has reviewed it. `mint_authority` and `freeze_authority` are nullable strings. Treat a value of `no` as off. Treat any other non-null value as authority present. Treat `null` as unknown. Do not invent other enum values. |
| Top holder concentration | `GET /onchain/networks/{network}/tokens/{address}/top_holders` with `{network}=solana` | Query: `holders` (Solana max 40). `attributes.holders[].rank`, `address`, `percentage`, `amount`, `value`, `label`. | Analyst plan and above. Data is Beta. |
| Pool age and pool liquidity for a known pool, or the token's top pools | `GET /onchain/networks/{network}/tokens/{token_address}/pools` with `{network}=solana` | `attributes.pool_created_at`, `attributes.reserve_in_usd`, `attributes.volume_usd.h24`, `attributes.name`, `attributes.base_token_price_usd`. Optional `include=base_token,quote_token,dex`. | Pool age is elapsed time from `pool_created_at`. |
| Screen new Solana pools | `GET /onchain/pools/megafilter` | Query: `networks=solana`, `include=base_token,quote_token,dex,network`, `sort=pool_created_at_desc`, `pool_created_hour_min`, `pool_created_hour_max`, `reserve_in_usd_min`, `reserve_in_usd_max`, `h24_volume_usd_min`, `h24_volume_usd_max`. From each pool: `attributes.pool_created_at`, `attributes.reserve_in_usd`, `attributes.volume_usd.h24`, `attributes.base_token_price_usd`, `attributes.address`, `attributes.name`. | Analyst plan and above. Up to 20 pools per page. Do not pass `checks=no_honeypot` for Solana. |

Optional, only when `coingecko_coin_id` is present and we want a listed-coin reference price: `GET /simple/price` with `ids` set to that coin id and `vs_currencies=usd`. Field: `{id}.usd`. This is extra context, not a substitute for the onchain price.

Every figure in tool output includes:

```json
{
  "label": "priceUsd",
  "value": "0.002108045566",
  "source": {
    "provider": "CoinGecko",
    "path": "/onchain/networks/solana/tokens/{address}",
    "field": "data.attributes.price_usd"
  }
}
```

Missing data is `null` with a short reason (not found, plan-gated, or upstream error). Never invent a number.

## 6. How Solana is used

Solana onchain data from CoinGecko, with network id `solana` on every onchain call. That meets the hackathon Solana rule. There is no Solana wallet, no user signature, no Solana program, and no live or paper trade in this project.

## 7. How it plugs into compi MCP, and what is new from 1 Dec

Existing pattern (already on the box, CMP-170):

- Trading MCP: `https://mcp.compi.ai/mcp`
- Data MCP: `https://mcp.compi.ai/data/mcp` (compi-data Worker). Read only, no Durable Objects, no user keys, no binding back to the relay.
- The relay already forwards `compi_data_*` calls one way to compi-data (`compi-relay/data-forward.ts`) and advertises those tools on `/mcp`.
- v1 data tools already cover Hyperliquid, Aster and Lighter. They do not cover Solana pools or CoinGecko onchain data.
- Data tools are open, with rate limits. They must not require a wallet. Output wrapper already uses `outcome`, `reason`, `asOf`, and `data`.

Product path for this feature (after the hackathon, in private compi):

- Add the brief and screen tools to compi-data, same read-only wrapper and `readOnlyHint: true`.
- Advertise them on `/data/mcp` and forward them from `/mcp` through the existing data-forward list.
- Store `COINGECKO_PRO_API_KEY` only as a compi-data Worker secret. The relay must never receive or log the key. compi still never stores user keys on the relay, THICC, or any server.
- Do not add these tools to the trading tool list. Do not call propose, precheck, or any order path.
- Fold `compi-briefs` into the private product so later venue sources (Hyperliquid, Aster, Lighter, and Solana as a venue) reuse the same engine.

New from 1 Dec 2026 (this is the existing-project test the README must describe):

- The reusable brief format and pass/drop rule engine.
- Solana token briefs and new-pool screening, driven by CoinGecko onchain data, as the first source.
- The `source` object on every figure.
- Nothing in this entry is a reskin of `compi_data_ticker`, `compi_data_search`, or `compi_data_movers`.

Hackathon submission path:

- A separate public repo, not a compi private repo made public.
- Judges run a standalone MCP or small CLI with the same tool names and the same output shape.
- Production wiring into mcp.compi.ai can follow once the public demo works. It is not required for the judges to reach private infrastructure.

## 8. Paper-trade and rules behaviour

This project does not trade. There is no paper trade, no live trade, no kill-switch check, and no order-size check. The only rules are the caller's screen rules, which the rule engine applies to briefs. The agent must not call `compi_propose` as part of this demo.

## 9. Public repo and README

Suggested public repo name: `compi-solana-long-tail-scout`. Keep it public, small, and free of compi private code and secrets.

Required contents:

- The `compi-briefs` layer (sourced figures and rule engine) plus the Solana/CoinGecko adapter, in this repo only. Do not depend on the trade-check repo.
- Runnable server or CLI, install and run steps that work on a clean machine.
- `.env.example` with `COINGECKO_PRO_API_KEY=` and no real value. Comment: header is `x-cg-pro-api-key`, base URL is `https://pro-api.coingecko.com/api/v3`.
- Tests and a short fixture set (recorded CoinGecko-shaped responses, plus at least one non-Solana fixture for the rule engine, no secrets).
- 2 to 4 screenshots or GIFs of a sourced brief, an ambiguous search, a new-pools brief with reasons, and attribution.
- CoinGecko and GeckoTerminal logos from the official brand kit, not from attribution sample images.
- `LICENSE` and a security note: never commit keys; leaked keys take the entry out of the running.

Required README sections (hackathon submission wording):

- Setup steps, including how to put the key in the env var only.
- **How Coingecko API is used**: the table in section 5, in short form.
- **How Solana is used**: Solana onchain data, network id `solana`. No wallet and no trades.
- **What was built from 1 Dec 2026 onwards**: this scout is a new, clearly separate feature on top of existing compi MCP data tools. Name the tools, the sourced brief, and the reusable rule engine, with Solana as the first source.
- Attribution, with a link to https://brand.coingecko.com/resources/attribution-guide.
- Link to the demo video once it exists.

On-chain figures should use a line such as "On-chain data provided by GeckoTerminal" or "Powered by Coingecko API", close to the data. Listed-coin prices from `/simple/price` should use "Price data by Coingecko". Do not claim a partnership or endorsement.

## 10. Acceptance checks

1. A judge with only the public repo, an Analyst (or other eligible) key in `COINGECKO_PRO_API_KEY`, and the README can start the tools and call `compi_solana_scout` on a known Solana address.
2. The brief includes price, 24h volume, liquidity, pool age, holder concentration, mint authority and freeze authority, each with a `source.path` and `source.field` that match section 5.
3. Those figures match the live CoinGecko response for the same path and field, or the test fixtures when run offline.
4. An ambiguous ticker returns candidates and does not pick one token silently.
5. `compi_solana_new_pools` returns only Solana pools that pass the stated rules, and every dropped example in the demo has a reason.
6. A pool with mint or freeze authority other than `no` is dropped by the default rules.
7. The rule engine, given a non-Solana fixture snapshot, can pass or drop it using the same predicates. That test must not call live Hyperliquid, Aster or Lighter APIs.
8. No tool places or proposes a trade.
9. `git grep` (or equivalent) on the public repo finds no value starting with the CoinGecko key prefix, no `.env` secret file, and no key in screenshots.
10. Attribution is visible on the brief and in the README. The README describes what was built from 1 Dec 2026 and how CoinGecko and Solana are used.

## 11. What we keep after the hackathon

- The `compi-briefs` layer (source-tagged figures and the pass/drop rule engine), which later screens markets on any venue.
- The Solana/CoinGecko adapter, and the two discovery tools on compi-data, advertised through the existing MCP, for any connected agent.
- Screen-rule defaults that can be reused when Solana is added as a compi venue, and when we attach Hyperliquid, Aster or Lighter sources.

The complimentary Analyst key ends 31 Dec 2026. The tools stay. After that date, megafilter and top holders (and any other Analyst-only calls) need a paid CoinGecko plan, or the tools must fail clearly with `UPSTREAM_UNAVAILABLE` and a sentence that the data plan has ended. Do not silently drop fields or switch to guessed numbers. A prize plan, if won, would be applied to a CoinGecko account by 15 Jan 2027.

## 12. Risks

- Time: build, tests, public repo, README and a 3-minute video must be done by 16 Dec 2026 9:59am Australia/Brisbane.
- Analyst-only endpoints: megafilter and top holders fail if the key is missing, revoked, or expired.
- Holder and top-holder data is Beta; coverage and freshness can be incomplete. The brief must say when a field is missing.
- Token metadata can be unvetted unless `gt_verified` is true.
- Symbol collisions on Solana are common. Guessing the wrong token would be a trust failure.
- Rate limits and call budget (hackathon Analyst access is documented as 500k calls and 500 RPM). Cache where it is honest to do so.
- A leaked key, or one project entered in two tracks, takes the entry out of the running.
- Overview articles use different filter names than the official OpenAPI. Implementations must follow the reference pages in section 5.
- The public repo must stay separate from private compi repos, and from the trade-check submission.

## How the two entries stay separate

The hackathon rule is one project, one track. These two submissions must stay clearly different projects:

- Separate public repos, separate READMEs, separate demo videos, and separate Superteam submissions. Neither repo is a track of the other.
- This repo is the AI Agents entry: research and monitoring only. It must not include a pre-trade allow or block, a paper fill, or the trade-check tools.
- The other repo is the Trading entry. It must not include this scout or new-pools demo as a submission feature.
- Do not publish a third public "shared" repo that both entries depend on. That would blur the one-project rule and add setup for judges.
- Recommended, simplest compliant option: **duplicate** any small shared types (for example the sourced-figure shape) inside this repo. Do not depend on the trade-check repo, and do not ask that repo to depend on this one.
- After the deadline, private compi can merge both into one product (`compi-briefs` beside `compi-checks`) and delete the duplicated copies. That merge is not part of either submission.

## Build plan

Owner: a cloud coding agent on Composer 2.5 standard. Run checks locally only. No CI reruns, and no GitHub Actions spend beyond a single deploy later if Max approves one (not needed for this public-repo demo). Times below are Australia/Brisbane.

- **3 Dec.** Spec locked. Repo skeleton, `.env.example`, no keys.
- **4 to 5 Dec.** `compi-briefs` sourced figures and rule engine. Fixture tests for pass/drop and source tags, including one non-Solana fixture.
- **6 to 8 Dec.** Solana/CoinGecko adapter, `compi_solana_scout` and `compi_solana_new_pools`, ambiguity handling.
- **9 to 10 Dec.** Local tests green, attribution, 2 to 4 screenshots.
- **11 to 12 Dec.** README with the required hackathon sections, polish.
- **13 Dec.** Record the 3-minute demo video against the public repo.
- **14 Dec.** Buffer and a final local check.
- **15 Dec, before 23:59 UTC (16 Dec 9:59am).** Submit the AI Agents entry only.

## Open questions (do not block the build)

- Exact default thresholds (liquidity, volume, top-10 share, pool age) can be tuned during implementation, as long as they are documented and overridable.
- Whether the scheduled brief in the video is a cron in the public repo or an agent calling the tool once a day. Either is fine. Do not add webhooks.
- Whether the demo leads with `compi_solana_scout` or with `compi_scout` plus `source=solana`. Either is fine if both names resolve to the same tool.
