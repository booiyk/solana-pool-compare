# Solana Pool Compare

**One token. Many pools.** A Solana research desk that compares where a token's reported trading activity and pool reserves sit, then exports a sourced brief.

Built for the Long Tail **Analytics, Data & Media** track. Current data status is documented in [validation](docs/validation.md). Public provider access is not presented as authenticated CoinGecko validation.

![Desktop research desk](artifacts/desktop.png)

## The question

For the **same token contract**, how does the distribution of rolling 24h volume compare with the distribution of current USD reserves across a selected set of pools?

Tickers are discovery hints, not identities. Pool Compare uses the exact Solana token address, handles pools where that token is on either the base or quote side, and labels cross-token exploration separately.

## Try locally

Node.js 22+ is required. Runtime uses only Node standard libraries; no build is needed.

```sh
cp .env.example .env
npm start
```

Open http://127.0.0.1:3100. Search a token symbol, then click **Study … across pools**, or choose **Same-token study** and enter an exact contract. Select two or three pools. Use **Refresh comparison** to refresh metrics and candles together, and **Export brief** for the report.

## Features and evidence

- Contract-based study with provider-ranked pool candidates; first page and selected-sample limitations disclosed.
- USD pool reserves, rolling 24h volume, turnover, and base-token transaction counts.
- Selected-sample volume share, reserve share, and their difference in percentage points. Candidate-count coverage is disclosed; same-cohort refreshes show the gap change versus the previous observation in the current session. Two observations do not establish a persistent trend.
- Correct selected-token prices for base- and quote-side pools. Base-token 24h change is never relabeled as quote-token change.
- Shared-timestamp hourly price comparison, with missing history disclosed.
- Refresh bypasses the local response cache for **both** metrics and candles. Explicit refresh commits only a complete result; failed refresh or selection change retains the previous valid comparison and timestamps. On initial load, unavailable OHLCV is disclosed while real snapshot analytics remain usable.
- Markdown export with exact metrics, contract/pool addresses, source links, retrieval times and limitations.
- [Real-data case study](docs/case-study.md), [archived source snapshot](artifacts/live-snapshot.json), and [sample brief](artifacts/sample-brief.md).

![Mobile research desk](artifacts/mobile.png)

## CoinGecko API usage

The primary integration supports CoinGecko Demo and Pro/Analyst onchain endpoints. Configure the matching environment:

```env
DATA_PROVIDER=coingecko-pro
COINGECKO_API_KEY=your_private_key
```

Use `coingecko-demo` for a Demo key. An Analyst key uses `coingecko-pro`. Credentials are sent only in the matching server-side `x-cg-*-api-key` header. They are never URL parameters or browser data. Unsupported provider names or missing authenticated keys fail closed; there is no silent fallback.

The default `geckoterminal` mode uses the public GeckoTerminal API for development without a key. The UI and exported report identify the provider. This should **not** be assumed to meet the organizer's authenticated CoinGecko usage requirements without verification.

```sh
npm run check:coingecko
```

This command requires a configured key, then retrieves actual token pools, snapshots and OHLCV and builds the case study. Mock authentication tests are separate from this live check.

### Endpoints

Paths are relative to the provider's onchain API base:

| Route | Purpose |
|---|---|
| `/networks/solana/pools` | Explore provider-ranked pools |
| `/search/pools?network=solana&query=…` | Discover candidate token/pool identities |
| `/networks/solana/tokens/{token}/pools` | Retrieve a first-page sample for one exact contract |
| `/networks/solana/pools/{pool}` | Retrieve current metrics during comparison/refresh |
| `/networks/solana/pools/{pool}/ohlcv/hour?...&token=base` or `quote` | Price history for the selected token side |

Pool calls include base-token, quote-token and DEX relationships. References: [CoinGecko token pools](https://docs.coingecko.com/reference/top-pools-contract-address), [OHLCV](https://docs.coingecko.com/reference/pool-ohlcv-contract-address).

## Solana integration

All discovery, pool identity and OHLCV requests are scoped to the **Solana network**. The exact token mint address links pools across DEXes. Base/quote relationship addresses are checked before same-token shares are computed, and the server rejects pools that do not contain the requested contract. No wallet or onchain transaction is needed for this analytics use case.

## Methodology

- **Turnover** = rolling 24h reported pool volume ÷ current USD whole-pool reserves.
- **Volume share** = pool volume ÷ sum of volumes in the selected sample.
- **Reserve share** = pool reserves ÷ sum of reserves in the selected sample.
- **Share gap** = volume share − reserve share, in **percentage points**.
- **Price performance** = `(selected_token_close / first_shared_close - 1) × 100`, using only timestamps shared across all selected pools.

If any selected pool lacks a metric, its corresponding sample shares are unavailable; missing values are not zero. Zero denominators yield N/A. Volume and reserves cover different windows. Reserves include both assets and are not an estimate of selected-token inventory or executable depth. The last candle may be incomplete. No missing candles are filled. The provider's 24h percentage and the chart cover different windows.

Only the first provider-ranked page is offered. Shares cover **selected pools only**, never all Solana pools or all DEXes. Selection and retrieval times are disclosed. Separate provider requests are not atomic, and the provider may cache responses even after local cache bypass. No organic-demand, safety, liquidity-growth, APY, slippage or execution-quality claim is inferred.

## Tests and reproducibility

```sh
npm ci
npm test
npx playwright install chromium
npm run test:e2e
npm run check:live
npm run reproduce:case
npm run capture:demo
```

Unit and server tests use explicit fixtures and injected providers: no API key or external requests required. Browser regression tests mock API responses so refresh failures and token collisions are reproducible. `check:live` is separate and makes external requests; it writes real-data evidence. `reproduce:case` recomputes the archived study offline. `capture:demo` captures current real-data UI screenshots and a development walkthrough. API limits can make live checks wait or fail; no synthetic data is substituted.

The [33-second development preview video](artifacts/walkthrough-preview.mp4) is `artifacts/walkthrough-preview.mp4` (or `.webm` before conversion), deliberately labeled a development walkthrough. The current recording uses authenticated CoinGecko. Review it and record the deployed demo before calling it the final submission video.

## Deploy

[Deployment instructions](docs/deployment.md) cover Docker/Render and the Vercel adapter. Configurations are provided; they do not imply a hosting account has been configured or deployment has succeeded.

The proxy caches for 60 seconds, deduplicates pending requests, times out upstream calls, limits concurrency to four, and caps upstream requests at 24 per minute per process. A per-client guard caps API requests at 60 per minute per process. Multi-instance public deployments need a hosting edge quota/rate limit as well. Test the actual plan's quotas before public traffic.

## Submission

See [submission checklist](docs/submission.md) and [demo script](docs/demo-script.md). No prize eligibility or judging outcome is guaranteed. Code is MIT licensed; third-party API data remains subject to its provider terms. Data attribution: [CoinGecko](https://www.coingecko.com/en/api) / [GeckoTerminal](https://www.geckoterminal.com/).
