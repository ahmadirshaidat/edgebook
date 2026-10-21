# Architecture

- `public/app.js` and `app.css`: the full journal UI, date-aware daily desk, live/manual/sample separation, forms, analytics, playbook and practice. `design-tokens.json` records the shared visual system.
- `public/connect.js`: owner API client, honest connection states, pairing, preview, idempotent closed-trade import, disconnect and install controls.
- `server/index.mjs`: same-origin authenticated Node HTTP server. Owner sessions, CSRF, login throttling, static allowlist, bounded JSON and device capabilities.
- `server/store.mjs`: SQLite immutable deal facts, account metadata, hashed sessions/tokens and sync audit counters. Tokens are never logged.
- `server/trades.mjs`: normalized execution validation and complete round-trip aggregation. Unknown financial fields remain null. Cash operations are excluded. Incomplete history and reversal/close-by cases are flagged.
- `bridge/mt5_bridge.py`: Python Windows bridge attaching to the existing investor terminal. Does not initialize or log in using a broker password; no order functions are present. A successful history request and server acceptance are required for status changes.
- `tests/`: synthetic authentication, import, aggregation, UI and bridge tests. They do not prove a real broker connection.

## Trust boundaries

A pairing code proves owner authorization, not the origin of supplied market data. A paired bridge is trusted to report its investor-account metadata accurately; the server cannot independently verify MT5 account permissions. Production ingestion should add device attestation or a vetted provider if that assurance is required. The bridge itself checks the terminal's reported permissions before each batch.

The browser keeps user analysis locally. The server retains source execution facts. Reviews are applied separately, so a profitable rule break is still a rule break. Current reports use USD only and preserve UTC timestamps from the broker; configurable sessions do not retroactively infer broker-time conversions.

## API

| Method | Path | Authorization |
| --- | --- | --- |
| GET | `/api/health` | Public minimal health |
| POST | `/api/login` | Workspace password + same origin |
| GET | `/api/session` | Owner cookie |
| POST | `/api/logout` | Owner + CSRF |
| GET | `/api/accounts` | Owner |
| POST | `/api/pairing` | Owner + CSRF; one-time 10 minute code |
| POST | `/api/bridge/pair` | One-time code + investor account metadata |
| POST | `/api/bridge/sync` | Revocable device bearer capability |
| GET | `/api/trades` | Owner; normalized eligible history + issues |
| POST | `/api/disconnect` | Owner + CSRF; revoke devices, retain history |

No CORS wildcard, third-party script, credential endpoint for brokers, or trade execution endpoint exists. Incoming deals are limited to 2,000 per request and 2MB. Identity/currency changes are rejected. Duplicate source facts are counted; conflicts preserve originals and block the affected account's import.
