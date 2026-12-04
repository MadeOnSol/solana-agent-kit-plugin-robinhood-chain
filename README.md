# solana-agent-kit-plugin-robinhood-chain

[![npm version](https://img.shields.io/npm/v/solana-agent-kit-plugin-robinhood-chain?style=flat-square)](https://www.npmjs.com/package/solana-agent-kit-plugin-robinhood-chain)
[![npm downloads](https://img.shields.io/npm/dm/solana-agent-kit-plugin-robinhood-chain?style=flat-square)](https://www.npmjs.com/package/solana-agent-kit-plugin-robinhood-chain)
[![SAK](https://img.shields.io/badge/Solana%20Agent%20Kit-plugin-blueviolet?style=flat-square)](https://github.com/sendaifun/solana-agent-kit)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

> 🤖 **[Robinhood Chain API](https://madeonsol.com/robinhood)** · 📚 **[API docs](https://madeonsol.com/api-docs)** · 💰 **[Free API key](https://madeonsol.com/pricing)** · 🤖 **[Solana Agent Kit](https://github.com/sendaifun/solana-agent-kit)**

**Robinhood Chain toolset for [Solana Agent Kit](https://github.com/sendaifun/solana-agent-kit).** EVM-native on-chain trading intelligence for **Robinhood Chain (chain id 4663)** — live KOL trades, KOL coordination and first touches, token discovery and batch lookups, launch-bundle detection, buyer-quality scoring, deployer reputation with trajectory/history/alerts, the DEX trade tape, smart-money wallet rankings, and the RHC **rule engine** from [MadeOnSol](https://madeonsol.com).

> **New in 0.10.0: bundle clusters, bundle share now, KOL trades per token, scouts and developer activity.** Five tools + actions (keyed `msk_` API). `tokenBundles` / `RHC_TOKEN_BUNDLES_ACTION` (PRO+): every block in a 1h/6h/24h window where at least `min_wallets` distinct effective trading accounts bought, launch and later; `summary.baseline` shows buys per active block, so a cluster is evidence, not a verdict. `tokenBundleShare` / `RHC_TOKEN_BUNDLE_SHARE_ACTION` (PRO+): `bundled_pct_of_supply_now` from balanceOf on our node; null with `held_now.incomplete_reason` unless every wallet was read. `tokenKolTrades` / `RHC_TOKEN_KOL_TRADES_ACTION` (BASIC+ with a 5-minute delay and 20 rows; `include_balances` is PRO+ and never reports a failed read as 0). `kolScoutLeaderboard` / `RHC_KOL_SCOUT_LEADERBOARD_ACTION` (PRO+): KOLs whose first touches drew other KOLs within 4 hours, 30 days. `deployerActivity` / `RHC_DEPLOYER_ACTIVITY_ACTION` (PRO+): a developer's launches and own-token buys/sells as one paged timeline (30 days by default, at most 90; `coverage.scan_truncated` says where a bounded scan stopped).

> **New in 0.9.1 — credentials are isolated per agent (security fix, SEC-03).** Fixed: this plugin used to cache the resolved `msk_` API key at module scope, so if a process ran more than one agent instance, a second agent's setup could silently overwrite or borrow the first agent's credentials. Auth is now cached per agent object; credential rotation and concurrent initialization are race-safe and cannot leak into or clobber another agent's session. No public API change. Only affects processes that run multiple `SolanaAgentKit` instances with different credentials side by side.
>
> **0.8.1** — version alignment with the wider RHC SDK release: WebSocket stream tokens (`POST /api/v1/stream/token`) **never expire** since 2026-08-27 — the same token comes back on every call, `expires_at` / `next_refresh_at` are always `null`, and only an explicit `{"rotate": true}` replaces one. This plugin's tools are REST-only and mint no stream token, so nothing here changed behavior.

> **0.5.0** — version alignment with the wider RHC SDK release: the stream channel names were corrected in the TS/Python/Rust SDKs (the RHC firehose channel is `rhc:dex_trades`; the server accepts `rhc:trades` only as a deprecated alias of it). This plugin's tools are REST-only, so nothing here changed behavior.

> **New in 0.9.0 — a real registration bug fixed.** An internal agentic-infra coverage audit found `tokenTopTraders`, `tokenFlow`, `tokenPeakHistory`, `tokenRisk`, and `tokenHolders` were exported from `tools/index.ts` but never imported into `index.ts` — present in the package, completely unreachable via `plugin.methods`. Fixed, along with adding `tokenEarlyBuyers` (`GET /rhc/tokens/{address}/early-buyers`) — first buyers of a token, ranked, with still-holding status, previously unreachable from any agent surface. 65 methods, was 59.
>
> **New in 0.8.0 — tokenized equities + the liquidity-removals feed.** Two new tools / actions. `equities` / `RHC_EQUITIES_ACTION` (`GET /rhc/equities`, **BASIC+**) lists every official Robinhood tokenized stock and ETF (NVDA, SPY, AAPL, …) with live price / MC / liquidity and 24h trades, ETH volume and buyer-seller split, sortable by `volume` / `trades` / `market_cap` / `last_trade` / `symbol`, filterable by exact `symbol` or substring `q`. **Identity is the issuer beacon, never the name**: a token is listed only if its contract is an EIP-1967 beacon proxy on Robinhood's issuer beacon `0xe10b6f6b…151b00`, read from our own node — on ship day there were 20 fake "GameStop • Robinhood Token" contracts and 8 fake NVDAs with the exact official suffix, and none of them appear. `lpEvents` / `RHC_LP_EVENTS_ACTION` (`GET /rhc/lp-events`, **PRO+**) is the rug signal: Uniswap v2/v3 `Burn` and v4 `ModifyLiquidity` with a negative delta on tracked pools, from our node's log subscription, filterable by `token` / `pool` / `provider` / `dex` and cursor-paginated on `next_before`. **Removals only** — adds are not persisted (the response's `coverage` block says `adds_persisted: false`), amounts are raw uint256 **strings**, v4 rows carry `liquidity` only, and `provider_is_token_deployer` is the classic rug tell. Data since 2026-08-05.

> **New in 0.7.0 — `holder_growth`: who arrived and who left.** `tokenHolders(agent, { address })` now returns `holder_growth` on `GET /rhc/tokens/{address}/holders`: `{ "1h", "24h", "7d" }` × `{ cutoff_block, entered, entered_still_holding, exited, net }`. *entered* = addresses whose first `Transfer` of the token landed at-or-after the window's cutoff block (any current balance); *entered_still_holding* = those still non-zero; *exited* = pre-existing holders whose last movement in the window left them at zero; *net* ≈ the change in `holder_count`. Pools and burn addresses are excluded from every count. This exists because RHC balances are folded from ERC-20 Transfer logs on our own node — the fold keeps first-seen and last-moved blocks per address and retains zero-balance rows — so it is a direct read, not an estimate; the Solana census is a point-in-time ledger scan with no history and cannot answer this. A window is `null` (never 0) only when the chain had no ingested trades in it; the whole block is `null` only if the growth read failed. Sanity check from ship day: a token launched that morning showed 593 entered / 560 still holding over 24h, and `holder_count` was exactly 560.

> **New in 0.6.0 — wallet intelligence.** Ten new operations covering the Robinhood Chain wallet surface, which had no SDK binding at all until now: `RHC_WALLET_ACTION`, `RHC_WALLET_PNL_ACTION`, `RHC_WALLET_POSITIONS_ACTION`, `RHC_WALLET_TRADES_ACTION`, plus the watchlist — `RHC_WALLET_TRACKER_LIST_ACTION`, `RHC_WALLET_TRACKER_ADD_ACTION`, `RHC_WALLET_TRACKER_REMOVE_ACTION`, `RHC_WALLET_TRACKER_RELABEL_ACTION`, `RHC_WALLET_TRACKER_TRADES_ACTION` and `RHC_WALLET_TRACKER_SUMMARY_ACTION`. Everything is **ETH**-denominated, and cost basis is FIFO over a rolling 90-day window — `cost_basis_observable_from` names the date the window opens, so a position opened before it reads as a sell with no matching buy. The profile / PnL / positions trio shares ONE snapshot cache server-side, so calling all three on an address costs roughly one computation rather than three; `cache_hit` says which call paid for it. Watchlist quotas are **per chain** (PRO 50 / ULTRA 250 / BUSINESS 1,000 RHC wallets), independent of your Solana list.

> **New in 0.4.0 — the rule engine: 47 tools (was 25).** 22 new operations let your agent create and manage server-side rules that push signals to a webhook or WebSocket: **copy-trade rules** (`copytradeRules` + `createCopytradeRule` / `copytradeRule` / `updateCopytradeRule` / `deleteCopytradeRule`, plus `copytradeSignals` for catch-up), **price alerts** (`priceAlerts` … `priceAlertEvents`), **KOL coordination alerts** (`coordinationAlertRules` …) and **first-touch subscriptions** (`firstTouchSubscriptions` …). Rules are data, never execution — a fired copy-trade rule delivers a *suggested* ETH size, it never places an order. Every quota is **per chain**: a full set of Solana rules does not consume RHC capacity.
>
> Earlier: deployer intelligence deepened — `deployerTrajectory` (is this deployer improving or declining), `deployerTokens` (the paginated launch list), `deployerHistory`, `deployerStats`, `deployerAlerts` and `deployerBestTokens` (reputable deployers only), plus `recentBonds`. KOL tools `kolCoordination` and `kolFirstTouches`, and two batch tools — `tokenBatch` (50 tokens) and `tokensBatchBuyerQuality` (20 tokens) — that each count as one request.

> **Honest framing:** "Solana Agent Kit" is SVM-branded, and the intelligence in this package is **EVM/Robinhood Chain**, not Solana. This is a Robinhood Chain toolset packaged in the SAK plugin shape so agent builders already on Solana Agent Kit can add RHC coverage without adopting a new framework. Every field is EVM-native — `token_address` (lowercase `0x`), `eth_amount`, `tx_hash`, `block_number`, `net_flow_eth`. If you want a native RHC client, see the [`robinhood-chain-sdk`](https://www.npmjs.com/package/robinhood-chain-sdk) / [ElizaOS](https://www.npmjs.com/package/@madeonsol/plugin-robinhood-chain) packages below.

> Robinhood Chain intelligence, EVM-native: track Solana KOLs' verified RHC wallets (recovered by tracing their Solana→EVM bridge deposits — a dataset unique to MadeOnSol), rank 99k+ RHC deployers by graduation/runner rate, detect same-block launch bundles and score early-buyer cohorts, and read the Uniswap v2/v3/v4 trade tape with the effective trader EOA (`tx.from`, or the ERC-4337 userOp sender when bundled — never the bundler or the router). **Same `msk_` API key, same base URL, bundled into every tier at no extra cost.** Get a free key at [madeonsol.com/pricing](https://madeonsol.com/pricing).

## Quick start (10 seconds)

```bash
npm install solana-agent-kit-plugin-robinhood-chain
```

```ts
import { SolanaAgentKit, KeypairWallet } from "solana-agent-kit";
import { Keypair } from "@solana/web3.js";
import RobinhoodChainPlugin from "solana-agent-kit-plugin-robinhood-chain";

const wallet = new KeypairWallet(Keypair.fromSecretKey(secretKey), rpcUrl); // secretKey: Uint8Array
const agent = new SolanaAgentKit(wallet, rpcUrl, { OTHER_API_KEYS: { ROBINHOOD_CHAIN_API_KEY: "msk_..." } }).use(RobinhoodChainPlugin); // .use() returns the typed agent; free key at https://madeonsol.com/pricing

const feed = await agent.methods.kolFeed(agent, { limit: 5, action: "buy" });
```

## Authentication

This toolset is **key-mode only** — a single MadeOnSol API key (`msk_`, Bearer). Robinhood Chain does have a keyless x402 pay-per-call rail (a narrow keyless subset, listed live at `/api/x402/rhc`, dual-accept USDG-on-RHC or USDC-on-Solana — see [madeonsol.com/robinhood/x402](https://madeonsol.com/robinhood/x402)), but it is **not** wired into this plugin.

| Config key | Notes |
|---|---|
| `ROBINHOOD_CHAIN_API_KEY` | Your `msk_` key. [Get a free one](https://madeonsol.com/pricing) — the same key already covers the Solana API. |
| `MADEONSOL_API_KEY` | Fallback — used if `ROBINHOOD_CHAIN_API_KEY` is unset. |

## Tools & actions

Each tool maps to one real `/rhc/*` endpoint. Tools are exposed on `agent.methods.*`; each also has an LLM action wrapper (zod-validated) for natural-language triggering.

| Tool (`agent.methods.*`) | Action | Endpoint | Tier |
|---|---|---|---|
| `kolFeed` | `RHC_KOL_FEED_ACTION` | `GET /rhc/kol/feed` | BASIC+ |
| `kolLeaderboard` | `RHC_KOL_LEADERBOARD_ACTION` | `GET /rhc/kol/leaderboard` | BASIC+ |
| `kolHotTokens` | `RHC_KOL_HOT_TOKENS_ACTION` | `GET /rhc/kol/hot-tokens` | BASIC+ |
| `kolProfile` | `RHC_KOL_PROFILE_ACTION` | `GET /rhc/kol/{wallet}` | BASIC+ |
| `kolCoordination` | `RHC_KOL_COORDINATION_ACTION` | `GET /rhc/kol/coordination` | BASIC+ |
| `kolFirstTouches` | `RHC_KOL_FIRST_TOUCHES_ACTION` | `GET /rhc/kol/first-touches` | BASIC+ |
| `kolScoutLeaderboard` | `RHC_KOL_SCOUT_LEADERBOARD_ACTION` | `GET /rhc/kol/scouts/leaderboard` | PRO+ |
| `trades` | `RHC_TRADES_ACTION` | `GET /rhc/trades` | PRO+ |
| `lpEvents` | `RHC_LP_EVENTS_ACTION` | `GET /rhc/lp-events` — liquidity **removals** only (rug signal) | PRO+ |
| `tokens` | `RHC_TOKENS_ACTION` | `GET /rhc/tokens` | PRO+ |
| `equities` | `RHC_EQUITIES_ACTION` | `GET /rhc/equities` — beacon-verified tokenized stocks/ETFs | BASIC+ |
| `token` | `RHC_TOKEN_ACTION` | `GET /rhc/tokens/{address}` | BASIC+ |
| `tokenBatch` | `RHC_TOKEN_BATCH_ACTION` | `POST /rhc/token/batch` (max 50) | BASIC+ |
| `tokenCandles` | `RHC_TOKEN_CANDLES_ACTION` | `GET /rhc/tokens/{address}/candles` | PRO+ |
| `tokenKolConsensus` | `RHC_KOL_CONSENSUS_ACTION` | `GET /rhc/tokens/{address}/kol-consensus` | PRO+ |
| `tokenBuyerQuality` | `RHC_BUYER_QUALITY_ACTION` | `GET /rhc/tokens/{address}/buyer-quality` | BASIC+ |
| `tokensBatchBuyerQuality` | `RHC_TOKENS_BATCH_BUYER_QUALITY_ACTION` | `POST /rhc/tokens/batch/buyer-quality` (**max 20**) | BASIC+ |
| `tokenBundle` | `RHC_TOKEN_BUNDLE_ACTION` | `GET /rhc/tokens/{address}/bundle` | BASIC+ |
| `tokenBundles` | `RHC_TOKEN_BUNDLES_ACTION` | `GET /rhc/tokens/{address}/bundles` — every buy cluster, launch and later | PRO+ |
| `tokenBundleShare` | `RHC_TOKEN_BUNDLE_SHARE_ACTION` | `GET /rhc/tokens/{address}/bundle-share` — null with a reason unless every wallet was read | PRO+ |
| `tokenKolTrades` | `RHC_TOKEN_KOL_TRADES_ACTION` | `GET /rhc/tokens/{address}/kol-trades` (`include_balances` PRO+) | BASIC+ |
| `deployerLeaderboard` | `RHC_DEPLOYER_LEADERBOARD_ACTION` | `GET /rhc/deployer-hunter/leaderboard` | BASIC+ |
| `deployerProfile` | `RHC_DEPLOYER_PROFILE_ACTION` | `GET /rhc/deployer-hunter/{address}` | BASIC+ |
| `deployerTrajectory` | `RHC_DEPLOYER_TRAJECTORY_ACTION` | `GET /rhc/deployer-hunter/{address}/trajectory` | BASIC+ |
| `deployerTokens` | `RHC_DEPLOYER_TOKENS_ACTION` | `GET /rhc/deployer-hunter/{address}/tokens` | BASIC+ |
| `deployerHistory` | `RHC_DEPLOYER_HISTORY_ACTION` | `GET /rhc/deployer-hunter/{address}/history` | PRO+ |
| `deployerActivity` | `RHC_DEPLOYER_ACTIVITY_ACTION` | `GET /rhc/deployer-hunter/{address}/activity` | PRO+ |
| `deployerBestTokens` | `RHC_DEPLOYER_BEST_TOKENS_ACTION` | `GET /rhc/deployer-hunter/best-tokens` | BASIC+ |
| `deployerStats` | `RHC_DEPLOYER_STATS_ACTION` | `GET /rhc/deployer-hunter/stats` | BASIC+ |
| `deployerAlerts` | `RHC_DEPLOYER_ALERTS_ACTION` | `GET /rhc/deployer-hunter/alerts` | BASIC+ |
| `recentBonds` | `RHC_RECENT_BONDS_ACTION` | `GET /rhc/deployer-hunter/recent-bonds` | BASIC+ |
| `alphaWallets` | `RHC_ALPHA_WALLETS_ACTION` | `GET /rhc/alpha-wallets` | PRO+ |
| `tokenTopTraders` | — | `GET /rhc/tokens/{address}/top-traders` | PRO+ |
| `tokenFlow` | — | `GET /rhc/tokens/{address}/flow` | PRO+ |
| `tokenPeakHistory` | — | `GET /rhc/tokens/{address}/peak-history` | PRO+ |
| `tokenRisk` | — | `GET /rhc/tokens/{address}/risk` | PRO+ |
| `tokenHolders` | — | `GET /rhc/tokens/{address}/holders` | PRO+ |
| `tokenEarlyBuyers` | — | `GET /rhc/tokens/{address}/early-buyers` | PRO+ |
| `wallet` | `RHC_WALLET_ACTION` | `GET /rhc/wallet/{address}` | PRO+ |
| `walletPnl` | `RHC_WALLET_PNL_ACTION` | `GET /rhc/wallet/{address}/pnl` | PRO+ |
| `walletPositions` | `RHC_WALLET_POSITIONS_ACTION` | `GET /rhc/wallet/{address}/positions` | PRO+ |
| `walletTrades` | `RHC_WALLET_TRADES_ACTION` | `GET /rhc/wallet/{address}/trades` | PRO+ |
| `walletTrackerList` | `RHC_WALLET_TRACKER_LIST_ACTION` | `GET /rhc/wallet-tracker/watchlist` | PRO+ |
| `walletTrackerAdd` | `RHC_WALLET_TRACKER_ADD_ACTION` | `POST /rhc/wallet-tracker/watchlist` | PRO+ |
| `walletTrackerRemove` | `RHC_WALLET_TRACKER_REMOVE_ACTION` | `DELETE /rhc/wallet-tracker/watchlist/{address}` | PRO+ |
| `walletTrackerRelabel` | `RHC_WALLET_TRACKER_RELABEL_ACTION` | `PATCH /rhc/wallet-tracker/watchlist/{address}` | PRO+ |
| `walletTrackerTrades` | `RHC_WALLET_TRACKER_TRADES_ACTION` | `GET /rhc/wallet-tracker/trades` | PRO+ |
| `walletTrackerSummary` | `RHC_WALLET_TRACKER_SUMMARY_ACTION` | `GET /rhc/wallet-tracker/summary` | PRO+ |

### Rule engine

The write surface. These create **server-side rules** that push signals to a webhook and/or WebSocket — nothing is executed on-chain, and a fired copy-trade rule returns a *suggested* size, not an order. Every quota below is **per chain**, so Solana rules do not eat into your RHC allowance.

Each group is one action with an `op` field (`list` | `get` | `create` | `update` | `delete`, defaulting to `list`) fronting five tools, so an LLM never has to pick between near-identical action names.

| Tool (`agent.methods.*`) | Action | Endpoint | Tier |
|---|---|---|---|
| `copytradeRules` | `RHC_COPYTRADE_RULES_ACTION` (`op: list`) | `GET /rhc/copytrade/subscriptions` | PRO+ |
| `createCopytradeRule` | ↑ (`op: create`) | `POST /rhc/copytrade/subscriptions` | PRO+ |
| `copytradeRule` | ↑ (`op: get`) | `GET /rhc/copytrade/subscriptions/{id}` | PRO+ |
| `updateCopytradeRule` | ↑ (`op: update`) | `PATCH /rhc/copytrade/subscriptions/{id}` | PRO+ |
| `deleteCopytradeRule` | ↑ (`op: delete`) | `DELETE /rhc/copytrade/subscriptions/{id}` | PRO+ |
| `copytradeSignals` | `RHC_COPYTRADE_SIGNALS_ACTION` | `GET /rhc/copytrade/signals` | PRO+ |
| `priceAlerts` | `RHC_PRICE_ALERTS_ACTION` (`op: list`) | `GET /rhc/price-alerts` | PRO+ |
| `createPriceAlert` | ↑ (`op: create`) | `POST /rhc/price-alerts` | PRO+ |
| `priceAlert` | ↑ (`op: get`) | `GET /rhc/price-alerts/{id}` | PRO+ |
| `updatePriceAlert` | ↑ (`op: update`) | `PATCH /rhc/price-alerts/{id}` | PRO+ |
| `deletePriceAlert` | ↑ (`op: delete`) | `DELETE /rhc/price-alerts/{id}` | PRO+ |
| `priceAlertEvents` | `RHC_PRICE_ALERT_EVENTS_ACTION` | `GET /rhc/price-alerts/events` | PRO+ |
| `coordinationAlertRules` | `RHC_COORDINATION_ALERTS_ACTION` (`op: list`) | `GET /rhc/kol/coordination/alerts` | PRO+ |
| `createCoordinationAlertRule` | ↑ (`op: create`) | `POST /rhc/kol/coordination/alerts` | PRO+ |
| `coordinationAlertRule` | ↑ (`op: get`) | `GET /rhc/kol/coordination/alerts/{id}` | PRO+ |
| `updateCoordinationAlertRule` | ↑ (`op: update`) | `PATCH /rhc/kol/coordination/alerts/{id}` | PRO+ |
| `deleteCoordinationAlertRule` | ↑ (`op: delete`) | `DELETE /rhc/kol/coordination/alerts/{id}` | PRO+ |
| `firstTouchSubscriptions` | `RHC_FIRST_TOUCH_SUBSCRIPTIONS_ACTION` (`op: list`) | `GET /rhc/kol/first-touches/subscriptions` | ULTRA+ |
| `createFirstTouchSubscription` | ↑ (`op: create`) | `POST /rhc/kol/first-touches/subscriptions` | ULTRA+ |
| `firstTouchSubscription` | ↑ (`op: get`) | `GET /rhc/kol/first-touches/subscriptions/{id}` | ULTRA+ |
| `updateFirstTouchSubscription` | ↑ (`op: update`) | `PATCH /rhc/kol/first-touches/subscriptions/{id}` | ULTRA+ |
| `deleteFirstTouchSubscription` | ↑ (`op: delete`) | `DELETE /rhc/kol/first-touches/subscriptions/{id}` | ULTRA+ |

Copy-trade and price-alert ids are **integers**; coordination-alert and first-touch ids are **UUIDs**.

Three RHC-specific behaviours to know before building on these:

- **Price alerts are event-driven, but not sub-second.** Since 2026-09-15 they are evaluated as trades land on the `rhc:dex_trade` feed, with a price-table poll (5 s while the feed is degraded, 60 s otherwise) and a trade-tape replay as safety nets; latency is a few seconds. The Solana price alerts fire sub-second; assuming parity will mis-size a strategy. Alerts also expire 30 days after creation, and `token_address` / `drop_pct` / `recovery_pct` are immutable (delete and recreate to change a threshold).
- **RHC copy-trade has no market-cap band.** The producer's event carries no market cap, so a `min_mc_usd` / `max_mc_usd` filter could only be a per-event lookup in the hot path of a ~3.3M trades/day chain. It is omitted rather than shipped as a filter that silently never matches. Amounts are ETH (`min_trade_eth`, `sizing_amount`), not SOL.
- **Coordination scores: `quality` is real, `earliness` is defaulted.** The v1 scorer is shared with Solana so the number is comparable, but RHC has no early-entry equivalent, so that component is defaulted to 50 while `quality` uses the real KOL 7-day win rate. Each fired signal records which components were real in `score_inputs`. Likewise, first-touch filters offer `min_kol_winrate` and `strategy` instead of Solana's `min_scout_tier` / `min_n_touches` — RHC has no scout score, and a filter that silently matched nothing would be worse than its absence.

## Usage

> **TypeScript `strict` mode:** solana-agent-kit 2.x takes a wallet (`KeypairWallet`), not a private key, and `.use()` returns the typed agent, so keep its result. Install `@solana/web3.js@1` next to it: solana-agent-kit 2.x is built on web3.js 1.x, and the 3.x `latest` tag returns a Promise from `Keypair.fromSecretKey`. Under `"strict": true` (which turns on `strictFunctionTypes`) the published action handler types do not yet satisfy solana-agent-kit's `Plugin` type, so the plain `.use(RobinhoodChainPlugin)` in the example below reports TS2345. Until a fixed release, the route that keeps `"strict": true` is `.use(RobinhoodChainPlugin as any)`; `agent.methods` is then untyped. Alternatively set `"strictFunctionTypes": false`, which keeps `agent.methods` typed.

```ts
// tsconfig "strict": true: cast the plugin at .use() (agent.methods is untyped)
const agent = new SolanaAgentKit(wallet, rpcUrl, {
  OTHER_API_KEYS: { ROBINHOOD_CHAIN_API_KEY: "msk_your_api_key_here" },
}).use(RobinhoodChainPlugin as any);
```

Without `strict` (or with `"strictFunctionTypes": false`):

```ts
import { SolanaAgentKit, KeypairWallet } from "solana-agent-kit";
import { Keypair } from "@solana/web3.js";
import RobinhoodChainPlugin from "solana-agent-kit-plugin-robinhood-chain";

const wallet = new KeypairWallet(Keypair.fromSecretKey(secretKey), rpcUrl); // secretKey: Uint8Array
const agent = new SolanaAgentKit(wallet, rpcUrl, {
  OTHER_API_KEYS: { ROBINHOOD_CHAIN_API_KEY: "msk_your_api_key_here" }, // free at madeonsol.com/pricing
}).use(RobinhoodChainPlugin); // .use() returns the typed agent

// Live KOL feed — EVM-native (eth_amount, token_address, tx_hash, block_number)
const feed = await agent.methods.kolFeed(agent, { limit: 10, action: "buy" });

// Consensus tokens — bought by 2+ KOLs in the window
const hot = await agent.methods.kolHotTokens(agent, { window: "1h" });

// Same-block launch-bundle detection (no atomic_tx on this Arbitrum Orbit L2)
const bundle = await agent.methods.tokenBundle(agent, { address: "0x1234567890abcdef1234567890abcdef12345678" });

// KOL consensus — net_flow_eth denominated
const consensus = await agent.methods.tokenKolConsensus(agent, { address: "0x1234567890abcdef1234567890abcdef12345678" });

// Deployer reputation — $40K graduation / $100K runner milestones (direct-to-DEX chain)
const deployers = await agent.methods.deployerLeaderboard(agent, { sort: "graduation_rate", limit: 20 });

// Is this deployer improving? (success = $40K+ peak MC — RHC has no bonding curve)
const traj = await agent.methods.deployerTrajectory(agent, { address: "0x1234567890abcdef1234567890abcdef12345678" });
// traj.trajectory → { trend: "improving" | "declining" | "stable", current_streak, rolling_bond_rates, ... }

// Deployer alert feed — tradability-filtered by DEFAULT (liquidity_usd >= $100).
// Each alert carries the CURRENT tier plus tier_at_alert / tier_is_stale.
const alerts = await agent.methods.deployerAlerts(agent, { deployer_tier: "elite", limit: 50 });
// pass { include_untradeable: true } for the raw, unfiltered tape

// Batch: up to 50 tokens priced in ONE request (counts as one call).
// Unknown addresses echo back as { address, found: false } — the array stays positional.
const batch = await agent.methods.tokenBatch(agent, { addresses: ["0x1234…", "0xabcd…"] });

// Batch buyer-quality — MAX 20 addresses, not 50 (per-token cohort computation)
const scores = await agent.methods.tokensBatchBuyerQuality(agent, { addresses: ["0x1234…", "0xabcd…"] });

// Smart-money discovery — realized net_eth, win_rate, likely_bot
const alpha = await agent.methods.alphaWallets(agent, { classification: "smart_money", min_memecoin_share: 0.7 });

// Tokenized equities — identity is the issuer BEACON, never the name (BASIC+)
const eq = await agent.methods.equities(agent, { sort: "volume", limit: 20 });
const nvda = await agent.methods.equities(agent, { symbol: "NVDA" });
// eq.equities[i] → { symbol, name, token_address, issuer_beacon, price_usd, market_cap_usd,
//                    liquidity_usd, trades_24h, volume_eth_24h, buyers_24h, sellers_24h, ... }

// Liquidity REMOVALS — the rug signal (PRO+). Removals only; adds are not persisted.
const lp = await agent.methods.lpEvents(agent, { token: "0x1234567890abcdef1234567890abcdef12345678", limit: 50 });
// lp.events[i] → { event: "remove", dex, provider, provider_is_token_deployer, liquidity,
//                  amount0, amount1, token_amount_raw, quote_amount_raw (raw uint256 STRINGS), ... }
// lp.coverage.adds_persisted === false; page with { before: lp.next_before }

// Or let the LLM trigger actions via natural language:
// "What are KOLs buying on Robinhood Chain?" → RHC_KOL_FEED_ACTION
```

### Rule engine (writes)

```ts
// Copy-trade rule — ETH-denominated, no market-cap band on RHC.
// Delivers a SUGGESTED size; it never places an order.
const rule = (await agent.methods.createCopytradeRule(agent, {
  name: "elite RHC wallets",
  source_wallets: ["0x1234…", "0xabcd…"], // lowercased server-side
  min_trade_eth: 0.05,
  only_action: "buy",
  sizing_mode: "proportional",
  sizing_amount: 0.25,
  delivery_mode: "webhook",
  webhook_url: "https://your-app.example/rhc-copytrade",
})) as { subscription: { id: number }; webhook_secret: string }; // methods return unknown: narrow the result
// rule.webhook_secret is shown ONCE — store it. Payloads are signed
// Lowercase hex HMAC-SHA256 (no prefix) over `<timestamp>.<rawBody>` in
// X-MadeOnSol-Signature; <timestamp> = X-MadeOnSol-Timestamp, unix MILLISECONDS;
// key = the webhook_secret string exactly as returned (do not hex-decode it).

// Catch-up after a missed webhook (7-day retention)
const signals = await agent.methods.copytradeSignals(agent, { subscription_id: rule.subscription.id });

// Price alert — market-cap denominated, baseline captured NOW.
// Event-driven off each rhc:dex_trade (a few seconds), NOT sub-second like the Solana alerts.
const alert = (await agent.methods.createPriceAlert(agent, {
  token_address: "0x1234567890abcdef1234567890abcdef12345678",
  drop_pct: 30,
  recovery_pct: 15, // optional second leg, measured off the dip low
  delivery_mode: "websocket",
})) as { alert: { id: number }; webhook_secret?: string }; // methods return unknown: narrow the result
// alert.evaluation → { mode: "event_driven", trigger: "rhc:dex_trade", interval_seconds: 5, fallback_poll_seconds: { fast: 5, slow: 60 }, note }

// Dip / recovery history (30-day retention)
const events = await agent.methods.priceAlertEvents(agent, { event_type: "dip", limit: 100 });

// Coordination alert rule — quality is real, earliness is defaulted on RHC
const coord = await agent.methods.createCoordinationAlertRule(agent, {
  min_kols: 4,
  window_minutes: 15,
  min_score: 60,
});

// First-touch subscription (ULTRA+) — filters is a whole-object REPLACE on update
const ft = (await agent.methods.createFirstTouchSubscription(agent, {
  filters: { min_first_buy_eth: 0.1, min_kol_winrate: 0.55, strategy: "swing" },
})) as { subscription: { id: string }; webhook_secret?: string }; // methods return unknown: narrow the result

// Pause / resume / delete
await agent.methods.updateCopytradeRule(agent, { id: rule.subscription.id, is_active: false });
await agent.methods.deletePriceAlert(agent, { id: alert.alert.id });
await agent.methods.deleteFirstTouchSubscription(agent, { id: ft.subscription.id }); // UUID
```

### Rate-limit headers

Every successful request populates a module-level `lastRateLimit` (`limit` / `remaining` / `reset` / `requestId`):

```ts
import { lastRateLimit } from "solana-agent-kit-plugin-robinhood-chain";
await agent.methods.kolFeed(agent, { limit: 10 });
console.log(lastRateLimit);
```

## Why Robinhood Chain

Robinhood Chain is an Arbitrum Orbit L2 (chain id 4663). Two things follow, and this toolset models both honestly:

- **No atomic multi-signer transaction** → the bundle detector reports `same_block` (3+ first buys in one block) or `none`; there is no `atomic_tx` kind.
- **Direct-to-DEX launchpads** (most RHC launchpads have no bonding curve) → "graduation" is a market-cap milestone: `graduation_rate` = share of a deployer's tokens that reached a $40K+ peak MC; `runner_rate` = share that reached $100K+.
- **Tiers ride `runner_rate`, not `graduation_rate`** → `elite` = 5+ tokens, 24h+ of deployer history, `runner_rate >= 0.50`; `good` = same with `>= 0.25`. `graduation_rate` is still returned and still means the $40K bar, but it no longer sets the tier (it proved farmable by operators rotating wallets); only `spammer` still keys off it (20+ tokens, `graduation_rate < 0.05`).

## Tiers

| Tier | Price | Requests/day | Requests/min |
|------|-------|--------------|--------------|
| BASIC (free) | $0 | 200 | 60 |
| PRO | €43/mo (€430/yr) ≈ $49 | 10,000 | 300 |
| ULTRA | €131/mo (€1310/yr) ≈ $149 | 100,000 | 1,200 |
| BUSINESS | €400/mo (€4000/yr) ≈ $456 | 500,000 | 3,000 |

Robinhood Chain coverage is bundled into every tier at no extra cost. BASIC tools work with any valid key; `trades`, `tokens`, `tokenCandles`, `tokenKolConsensus`, `tokenBundles`, `tokenBundleShare`, `kolScoutLeaderboard`, `deployerHistory`, `deployerActivity`, `alphaWallets`, `tokenKolTrades` with `include_balances`, and the whole rule engine except first touches (copy-trade rules + signals, price alerts + events, coordination alerts) require PRO+. The first-touch subscription tools require ULTRA+. Rule-engine quotas — how many rules, and how many source wallets per copy-trade rule — scale with tier and are counted **per chain**. ULTRA also unlocks the deepest read fields (full bundle cohort with wallet identity, KOL-consensus `buyers`/`exited` lists, `first_kol.evm_address` on `kolFirstTouches`, and the full 500-alert page on `deployerAlerts` — BASIC/PRO cap at 50). Get a key at [madeonsol.com/pricing](https://madeonsol.com/pricing).

## Also Available

| Platform | Package |
|---|---|
| ElizaOS | [`@madeonsol/plugin-robinhood-chain`](https://www.npmjs.com/package/@madeonsol/plugin-robinhood-chain) |
| TypeScript SDK | [`robinhood-chain-sdk`](https://www.npmjs.com/package/robinhood-chain-sdk) on npm |
| Python SDK | [`robinhood-chain`](https://pypi.org/project/robinhood-chain/) on PyPI |
| Rust SDK | [`robinhood-chain`](https://crates.io/crates/robinhood-chain) on crates.io |
| MCP Server (Claude, Cursor) | [`mcp-server-robinhood-chain`](https://www.npmjs.com/package/mcp-server-robinhood-chain) |

## Links

- **Robinhood Chain product** → https://madeonsol.com/robinhood
- **API docs** → https://madeonsol.com/api-docs
- **Pricing & free API key** → https://madeonsol.com/pricing

## License

MIT

---

## Agent Intelligence Gateway compatibility (coordinated release)

**Scope:** Solana Agent Kit Robinhood Chain plugin — Robinhood Chain.

MadeOnSol's [Agent Intelligence Gateway](https://madeonsol.com/agent-gateway) is
a separate six-action, read-only research layer: `discover_opportunities`,
`evaluate_token`, `inspect_wallet`, `inspect_deployer`, `evaluate_signal`,
and `changes_since`. These actions must not be inferred from a package's
existing endpoint tools or release number. Follow only an actually published
package manifest and the [six-tool reference](https://madeonsol.com/agent-gateway/docs).

Keep the current RHC Agent Kit action catalog as the source of truth. Planned Gateway integration must preserve EVM address validation, independent source provenance, source-scoped signed cursor gaps and the genuine chain coverage. Never expose the private single-operator MCP HTTP adapter as a hosted multi-tenant agent endpoint.

**Access models:** a paid subscription authenticates a recurring API client;
individual x402 calls are available only for exact live priced routes and
accepted payment legs. MCP/Agent Kit/ElizaOS are tool integration layers, not
independent billing plans. An account's usage limits and commercial
redistribution entitlements still apply.

The coordinated release is tracked in the [MadeOnSol source repository](https://github.com/MadeOnSol/madeonsol).
Do not claim six-tool support from an unpublished local manifest or call a
not-yet-deployed public Agent Gateway route. Client packages must be published
and their registry versions synchronized before the site advertises support.
