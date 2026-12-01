# Validation evidence

## Passing checks

- **27 unit/provider/server tests**: missing values, turnover, common-time price baselines, token-contract collisions, base/quote orientation, selected-sample denominators, zero/missing metrics, export sources, Demo/Pro host and auth-header selection, cache/deduplication, explicit refresh cache bypass, sanitized errors, quota reset, membership checks, strict refresh failures and initial history degradation.
- **6 Chromium regression tests**: same-token study, sample-share table, metric/history refresh, failed-refresh retention, sourced Markdown download, selection limit/removal, validation error focus, responsive overflow at 375/768/1024/1440px.
- **Real-data GeckoTerminal case study**: exact Bonk token contract, three provider-ranked pools, 22 shared hourly observations. See `docs/case-study.md` and archived `artifacts/live-snapshot.json`.
- **Offline reproduction**: archived chart baseline recomputed identically; available sample shares sum to 100% within floating-point tolerance.
- **Visual QA**: desktop and mobile screenshots inspected. Chart and sample table scroll internally on narrow screens; page has no horizontal overflow.
- **Development video**: authenticated CoinGecko browser walkthrough recaptured; captions use the actual provider. Screenshots, exported brief and archive use the same browser response, with discovery/candidate selection provenance. The deployed final video remains outstanding.
- **Dependency audit**: npm reported zero known vulnerabilities during install.

## Explicit limitations

- **Authenticated CoinGecko integration is live-validated** after local key configuration: `check:coingecko` passed through coingecko-pro for discovery, three pool snapshots and 22 shared hourly observations. Updated case-study data is archived in `artifacts/live-snapshot.json`. Screenshots/video have been recaptured using CoinGecko; a deployed final recording and public deployment remain outstanding.
- **Public hosting is not validated**: no Vercel, Render or Netlify deployment credentials/project link were available. Docker/Vercel/Render configurations are supplied.
- **Docker image build not run**: CLI is installed but no Docker daemon is reachable.
- Public GeckoTerminal requests returned 429 repeatedly; the case study eventually succeeded. Rate limiting is a real operational constraint.
- Full screen-reader testing, sustained traffic and multi-instance edge rate limiting remain outstanding.
- Official eligibility/deadline and final submission have not been completed. Video is a development preview, not an authenticated-provider final submission recording.

Publication state is recorded separately in `docs/release-status.json`.

## Follow-up regression fixes

Tiny positive prices use scientific notation; candidate searches lock comparison controls; failed selection changes restore the prior comparison; keyboard focus is retained. Snapshot cache expiry follows original retrieval time. Same-cohort refreshes expose a two-observation gap change, and candidate count coverage is disclosed. New cases are covered by the passing regression suite.
