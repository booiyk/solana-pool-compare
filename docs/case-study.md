# Case study: one token, several Solana pools

Captured 2026-12-01T20:30:06.305Z. Source: CoinGecko Pro API.

Discovery query: BONK. The provider labels the token Bonk; identity throughout this study is the exact contract `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`. The label is not an authenticity or safety endorsement.

Selection: first 3 pools on the provider-ranked first page with positive volume and reserves, out of 20 candidates returned. This is a convenience sample, not an exhaustive market survey. No pool was chosen because it had a favorable calculated share gap.

# Solana Pool Compare — Research brief

Exported: 2026-12-01T20:30:06.305Z
Source: CoinGecko Pro API
Network: Solana · Currency: USD · Token contract: DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263

## Snapshot metrics

| Pool / address | DEX | Reserves USD | Volume 24h USD | Turnover |
|---|---|---:|---:|---:|
| Bonk / USDC / 31p1hptjhFo6ZD8oBqkfutNXQKGGPyi7YcEAfsyKW777 | Meteora | 197578.9756 | 334428.241027392 | 1.6926307063381292 |
| Bonk / SOL / 5zpyutJu9ee6jFymDGoK7F6S5Kczqtc9FomP3ueKuyA9 | Orca | 216916.4634 | 279880.280044738 | 1.29026757885422 |
| Bonk / USDC / 5Dp922oSaj9rdLHTxZzq1B7QV7KmwY7U7K1JNCRhc45J | ZeroFi | 65185.1732 | 16730.2459794941 | 0.25665722982989786 |

## Sample shares

Shares apply only to these selected pools. Whole-pool reserves include both assets.

| Pool / address | Volume share % | Reserve share % | Gap pp |
|---|---:|---:|---:|
| Bonk / USDC / 31p1hptjhFo6ZD8oBqkfutNXQKGGPyi7YcEAfsyKW777 | 52.99646527105253 | 41.18969384520811 | 11.806771425844417 |
| Bonk / SOL / 5zpyutJu9ee6jFymDGoK7F6S5Kczqtc9FomP3ueKuyA9 | 44.35231156279208 | 45.2210195457218 | -0.8687079829297204 |
| Bonk / USDC / 5Dp922oSaj9rdLHTxZzq1B7QV7KmwY7U7K1JNCRhc45J | 2.6512231661554053 | 13.589286609070083 | -10.938063442914677 |

## Observations

- Bonk / USDC (Meteora): USD 334,428.24 rolling 24h pool volume / USD 197,578.98 current pool reserves = 1.69× turnover.
- Bonk / SOL (Orca): USD 279,880.28 rolling 24h pool volume / USD 216,916.46 current pool reserves = 1.29× turnover.
- Bonk / USDC (ZeroFi): USD 16,730.25 rolling 24h pool volume / USD 65,185.17 current pool reserves = 0.26× turnover.
- Within these 3 selected pools, Bonk / USDC (Meteora) accounts for 53.00% of reported 24h volume and 41.19% of current reserves: a +11.81 percentage-point gap. This describes reported activity relative to current reserves, not execution quality or organic demand.

## Price chart window

2026-11-30T20:00:00.000Z to 2026-12-01T19:00:00.000Z; 22 shared hourly observations. Endpoint changes: Bonk / USDC / 31p1hptjhFo6ZD8oBqkfutNXQKGGPyi7YcEAfsyKW777: 4.4429%; Bonk / SOL / 5zpyutJu9ee6jFymDGoK7F6S5Kczqtc9FomP3ueKuyA9: 4.1465%; Bonk / USDC / 5Dp922oSaj9rdLHTxZzq1B7QV7KmwY7U7K1JNCRhc45J: 4.1585%.

## Sources and retrieval times

- Bonk / USDC (31p1hptjhFo6ZD8oBqkfutNXQKGGPyi7YcEAfsyKW777); token side base: https://www.geckoterminal.com/solana/pools/31p1hptjhFo6ZD8oBqkfutNXQKGGPyi7YcEAfsyKW777 — snapshot 2026-12-01T20:30:05.282Z; OHLCV 2026-12-01T20:30:05.819Z
- Bonk / SOL (5zpyutJu9ee6jFymDGoK7F6S5Kczqtc9FomP3ueKuyA9); token side base: https://www.geckoterminal.com/solana/pools/5zpyutJu9ee6jFymDGoK7F6S5Kczqtc9FomP3ueKuyA9 — snapshot 2026-12-01T20:30:05.282Z; OHLCV 2026-12-01T20:30:05.901Z
- Bonk / USDC (5Dp922oSaj9rdLHTxZzq1B7QV7KmwY7U7K1JNCRhc45J); token side base: https://www.geckoterminal.com/solana/pools/5Dp922oSaj9rdLHTxZzq1B7QV7KmwY7U7K1JNCRhc45J — snapshot 2026-12-01T20:30:05.282Z; OHLCV 2026-12-01T20:30:06.305Z

## Methodology and limitations

Turnover = rolling 24h reported pool volume / current USD pool reserve. Volume and reserve shares use only the selected sample; the sample is not the whole market. Share gap = volume share minus reserve share, in percentage points. Entire pool reserves are counted, not the selected token balance. Shares are unavailable if any selected pool lacks the relevant metric. A flow and a snapshot cover different windows. Hourly USD price performance = (close / first shared close - 1) * 100, using the selected token side and shared timestamps only. No candles are filled. The latest candle may be incomplete. Retrieval time is not block time; separate requests are not atomic. No liquidity growth, organic demand, safety, yield, execution quality or slippage claim is inferred. Not investment advice.


## Reproduce

`npm run check:live` repeats discovery and retrieval. Market values and even selected pools can change; use the archived `artifacts/live-snapshot.json` to reproduce the captured calculation exactly.

Status: retrieved through the configured authenticated CoinGecko provider.
