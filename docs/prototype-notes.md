# Earlier static prototype notes

These notes describe version 0.2 before the private backend and MT5 bridge were added. For the current package, use the root README and setup documentation.

# EDGEBOOK

A calm, mobile-first trading journal and improvement workspace. A clickable, browser-local journal. No execution, automation, or signals.

## Explore

Open the deployed Site. Use the labeled bottom navigation on phone, or sidebar on laptop. Profile → Screen index opens all 16 requested screens, the additional Daily plan, and the component/state gallery.

Every screen supports Dark, Light and System. Home, Journal, Calendar and Analytics adapt to laptop layouts. Journal tables scroll within their container on narrow screens; rows expand to reveal the review action.

## Implemented behavior

- A daily desk with a next action, today’s trades, open entries, preparation and a review queue.
- A three-section daily plan with saved context and London preparation.
- Quick capture with remembered account/model/session/symbol, explicit direction, automatic date/time, and draft recovery.
- Add or correct a manual closed result directly from Home or Journal.
- Journal shortcuts for Today, This week, Needs review, Open and All.
- Daily context and London preparation, with unknown rules left unset.
- Manual open/closed trades, auto-saved drafts, review quality separate from P&L.
- Filterable and sortable journal, calendar month/agenda views, real calculations from displayed records.
- Playbook rules, custom models, examples, archive/restore.
- Study tasks, priority/status changes, process goals and habit completions.
- Historical practice in its own dataset, weekly reflection and linked daily notes.
- Image attachments and inspection; browser-local JSON backup/restore and CSV export.
- CSV mapping, preview, duplicate detection, missing/future date validation, partial import and retry.
- Honest disconnected MT5 setup flow. No broker credentials or trading permissions are collected. Success examples are explicitly simulated.

## Data boundaries

The personal journal is the default. Sample / Demo records live in a separate sample journal and never enter personal results. Locally entered trades are Manual; imported facts remain read-only while analysis and review stay editable. Practice never enters live performance calculations. Missing numeric values stay missing. Today follows the configured timezone. Day rollover archives the previous plan and resets daily confirmations. Analytics defaults to the current month and supports month selection; Calendar can browse other months.

Local data stays in this browser. This prototype does not provide cross-device synchronization, real MT5 integration, scheduled notifications, currency conversion, or production authentication. Stocks, futures, and funded-account rules are planned features.

## Design system

The Components screen contains live color tokens, typography, spacing, controls, status pills, table behavior, heatmap cells, navigation, and inspectable loading/empty/error/saved/connection/import states. Token source: `dist/design-tokens.json`; styles: `dist/app.css`.

## Run

Buildless HTML/CSS/JavaScript in `dist/`. Serve this directory with any static HTTP server. No dependency installation or build is required.

## Verification

JavaScript syntax checked. DOM integration checks cover every screen with populated and empty datasets, theme switching, filtering, CSV duplicate/missing/future-date validation, manual trade creation and R calculation, review persistence, separate practice records, dialogs, and sample financial totals. Additional checks cover entry defaults, draft recovery, open-to-closed records, zero results, explicit rule answers, protected drafts when editing, sample isolation, day rollover, backup contents and storage failures. Visual browser QA was unavailable in the authoring environment.
