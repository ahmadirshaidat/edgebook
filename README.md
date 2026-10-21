# EDGEBOOK

A calm, private, mobile-first trading journal. Plan a session, log quickly, review execution independently of profit, and turn repeated mistakes into deliberate practice.

## Run it

Requires **Node.js 24 or later** and Python 3.10+ only for the optional MT5 bridge.

```bash
npm ci
npm run setup
npm start
```

Open `http://localhost:3000` and sign in using the workspace password you created. Production code uses Node's built-in HTTP, crypto and SQLite modules. The npm development dependency is for UI tests.

The app starts with an empty personal journal. Sample data is a separate, explicitly labeled dataset. No broker credentials or personal trade history are included.

## Daily use

1. Open **Today → Daily plan**. Set weekly and daily FVG context, liquidity destination and Asian range.
2. Record the London sweep and market structure shift. Undefined rules stay **Not set**.
3. Use **+ Log** for a trade, note or historical practice entry. Defaults and unfinished drafts persist in this browser.
4. Add screenshots and a quick review. Result and execution quality are separate.
5. Open the review queue and choose one improvement task. Use Analytics and Weekly review for evidence, with sample sizes.

All 16 requested screens are included, plus the Daily Plan and component gallery. Dark, Light and System themes, phone navigation and laptop layouts share the same app.

## Install on your phone

Deploy the Node server behind HTTPS first. Android: browser menu → Install app. iPhone: Safari → Share → Add to Home Screen. Settings also includes an installation helper. This is an installable web app, not an App Store/Play Store binary.

The service worker is deliberately network-only: it never caches signed-in pages, API responses or financial history. Opening the app needs a connection. Drafts and reviews remain in local browser storage. See [deployment](docs/deployment.md).

## Account connection support

| Account/platform | Included now | Requirements |
| --- | --- | --- |
| Forex / IC Markets on MT5 | Read-only history bridge | Windows MT5 terminal with investor login and reachable EDGEBOOK backend |
| Funded account on MT5 | Same read-only history bridge | Provider permits investor access and account is available in MT5 |
| Futures on other platforms | Manual entry / mapped CSV | Direct platform adapter is not implemented |
| Stocks on other platforms | Manual entry / mapped CSV | Direct broker adapter is not implemented |
| Funded rules and trailing limits | Not implemented | Rules differ by provider; do not use the journal to certify compliance |

The bridge reads the account already signed into MT5. **Do not enter a broker password in EDGEBOOK, an environment variable, GitHub or a pairing code field.** See [MT5 setup](docs/mt5-setup.md). A real account has not been connected in this source package.

Only completed round trips with complete supported deal history are eligible for import. Reversals, close-by trades and partial history are flagged. Stops, targets, risk and R are never invented. Imported execution facts are locked in the journal; analysis remains editable. Separate balance cash flows are excluded. USD reporting only: non-USD account history can sync but is excluded from journal import until proper currency support is added.

## Privacy and storage

- Owner password is hashed with scrypt; the server stores an HttpOnly session cookie and uses CSRF checks.
- Pairing codes expire after 10 minutes and are single use. Device tokens are hashed server-side and can be revoked.
- Broker execution deals are immutable SQLite rows. Duplicate tickets are skipped; changed facts are flagged and block the account's journal import.
- Your journal, reviews, notes, study tasks, screenshots and plans are **browser-local**. They are not automatically synchronized across phones and laptops. Export/restore a workspace backup in Settings.
- SQLite broker history is in `data/` or `/data` in Docker. Back up the volume separately. Device tokens stay in the Windows bridge's ignored `device.json`.
- There are no trading endpoints, order calls, signals, ad trackers or external fonts.
- A private GitHub repository protects source access; it does not make a deployed app private by itself. Keep the app sign-in enabled and use HTTPS.

## Check and package

```bash
npm run check
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/package.py
```

Tests use synthetic fixtures, not a broker account. See [architecture](docs/architecture.md), [deployment](docs/deployment.md) and [limitations](docs/limitations.md).

## Push to a private GitHub repository

If the repo has not been created yet, sign in using the official GitHub CLI and run:

```bash
gh auth login
bash scripts/publish-github.sh
```

The script runs checks, creates a repository called `edgebook` with **`--private`**, pushes the code and prints the privacy status. It stops if an origin is already configured. No GitHub or broker secret is bundled. On Windows use Git Bash or run the equivalent `gh repo create edgebook --private --source=. --remote=origin --push` after committing.

Private proprietary project. No public redistribution license is granted.
