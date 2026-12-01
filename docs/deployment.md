# Deployment

## Environment

- `DATA_PROVIDER`: `geckoterminal`, `coingecko-demo`, or `coingecko-pro`.
- `COINGECKO_API_KEY`: private hosting secret, required for either CoinGecko mode.
- `HOST=0.0.0.0`: required for a standalone container or hosted Node service.
- `PORT`: supplied by hosting, otherwise 3100.

Do not put a key into frontend variables, screenshots, CLI arguments, repository files or the submission form.

## Docker / Render

`Dockerfile` runs as an unprivileged user, includes only runtime code, and installs no development dependencies. Build and smoke-test:

```sh
docker build -t solana-pool-compare .
docker run --rm -p 3100:3100 --env-file .env solana-pool-compare
```

Render's `render.yaml` defines a free-plan Docker web service with `/api/health`. Import the reviewed GitHub repository in Render and choose the Blueprint flow, or create a Docker web service. Set the authenticated provider and key in its private environment settings before validating the final demo. Free hosting availability and provider quotas must be checked in the actual account.

## Vercel

`api/index.mjs` adapts the same Node handler, and `vercel.json` routes requests to it and includes public assets. Import the repository, choose Other framework, and configure provider/key as server environment secrets. No frontend build output is required. The build runs unit/server tests.

The adapter is not a claim of a tested Vercel production deployment. Verify `/`, `/analytics.mjs`, `/api/health`, token discovery, comparison and export on the actual deployed URL. Original paths must reach the Node handler through rewrites. Add edge rate limiting and an API spending limit before exposing a paid provider key; process-local guards do not coordinate serverless instances.

## Production acceptance

1. `/api/health` reports the intended provider (this confirms configuration, not a successful upstream request).
2. `npm run check:coingecko` passes against the intended provider locally with the same environment.
3. A same-token study loads on the public demo, including a quote-side pool when available.
4. Refresh changes both pool/history retrieval timestamps; failed refresh preserves the prior result.
5. Export includes exact addresses, provider, sample scope and retrieval times.
6. Confirm no key appears in browser network responses, page source, static bundles or repository history.
