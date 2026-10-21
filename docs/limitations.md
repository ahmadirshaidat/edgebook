# Current limits and release checks

Included: complete responsive journal UI, daily data entry and review flows, explicit sample isolation, local drafts, CSV import/export, screenshots, appearance settings, PWA installation metadata, owner backend authentication, SQLite immutable MT5 deal storage, and a Windows investor-only read bridge.

Not included: an already-connected broker account, automatic deployment, stock/futures platform APIs outside MT5, funded drawdown/rule certification, currency conversion, multi-user accounts, automatic journal synchronization across devices, push reminders or offline opening. Direct MT5 access is not possible from the frontend alone.

Only complete supported round trips are imported. Reversals and close-by transactions need manual reconciliation; open trades can be logged manually. Separate cash-flow deals, standalone commission adjustments and corporate actions are not allocated to trades. The full deal record is retained for supported buy/sell executions; do not use this app as an authoritative broker statement or tax ledger. Planned risk, initial stop and original target are not inferred from execution history. R is null until the user supplies planned risk in their own analysis/manual records.

No broker login has been tested using a real account. Before relying on sync, compare a demo account's counts, entry/exit prices, partial closes, commission, swap and net P&L against its broker statement. Prefer a complete history start date. Connect one account at a time for this verification. The package includes synthetic automated coverage, not broker certification or an independent security audit.

Existing local journal data stays in the original website origin. A new GitHub deployment has different browser storage. Export from the original app and restore into the new deployment to migrate your own workspace.
