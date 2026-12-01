# Submission checklist

Official brief: https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data

The brief calls for a working analytics product, CoinGecko as a core dependency, meaningful Solana use, a public demo, public GitHub repository and <=3-minute video. README must explain setup, CoinGecko usage, Solana integration, screenshots/demo and attribution. One project can enter one track. Verify the actual deadline, eligibility and final form immediately before submitting.

## Prepared locally

- Working same-token analytics product with explicit selected-sample interpretation.
- Unit/server/browser regression tests, including quote-side orientation and failed refresh.
- README with dedicated CoinGecko and Solana sections, attribution and screenshots.
- Deterministic case-study export and offline reproduction tool.
- Container, hosting adapter/configurations and CI workflow.
- Demo script and development walkthrough capture tool.

## Release evidence

Use `docs/release-status.json` for confirmed publication/deployment state. A configuration file or local screenshot does not establish a public demo. Mock provider tests do not establish live authenticated access.

## Before final submission

- [x] Authenticated live CoinGecko check passed with the configured key (coingecko-pro).
- [ ] Public demo loads, including upstream calls and export.
- [x] Public repository published; source/artifact credential-pattern check completed.
- [ ] Final reviewed video is uploaded and viewable without account restrictions.
- [ ] Case study and video correspond to the configured provider and make no unsupported claims.
- [ ] Submit through the owner's Superteam account.
