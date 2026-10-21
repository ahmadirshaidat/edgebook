# Verification for 0.3.0

Automated checks completed on Node 24.19.0 and Python 3.12.14:

- 16 Node tests passed, including 19 routes × 2 datasets × 2 appearances, draft/navigation persistence, sample isolation and immutable imported-fact controls.
- HTTP integration tests passed for private pages, password/origin checks, HttpOnly sessions, CSRF, single-use pairing, investor-access enforcement, account pinning, duplicate sync, immutable conflict handling, revocation, traversal checks and logout.
- Aggregation tests cover weighted partial exits, unknown versus zero financial values, incomplete history, reversals and future/invalid executions.
- 4 Python tests passed for HTTPS validation, investor-only metadata, disconnected terminals and preservation of missing deal fields.
- JavaScript syntax checks and secret-pattern checks passed; no broker credentials are included. The bridge contains no order API calls.

The UI checks use a DOM environment; visual browser review was not available for this package. The Windows MT5 package and a real broker account were not available, so no real-account connection or live sync is claimed. See limitations and compare a demo account against the broker statement before relying on imports.

The source includes `scripts/publish-github.sh` for private GitHub publishing. Runtime configuration, broker passwords and device credentials are excluded from the repository.
