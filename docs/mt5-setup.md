# Connect MT5 with investor access

This setup runs on your Windows computer or Windows VPS. A phone alone cannot run the official MetaTrader5 Python bridge.

1. Start the EDGEBOOK Node backend. For access from a phone or separate bridge machine, deploy it at an HTTPS origin with a persistent data volume.
2. Open the intended broker's MT5 terminal. In MT5, log into the intended account/server using its **investor/read-only password**. Turn off auto-trading as a precaution; investor access is still required. The bridge refuses an account where `trade_allowed` is true.
3. Install 64-bit Python and the official MetaQuotes package:

   ```powershell
   py -m pip install -r bridge/requirements.txt
   ```

4. In EDGEBOOK, open **Accounts → Set up MT5 → Create pairing code**. You must be signed into your private backend.
5. On the Windows computer run:

   ```powershell
   py bridge/mt5_bridge.py --pair
   ```

6. Enter your EDGEBOOK origin, a history start date covering the positions you want to import, and the one-time pairing code at the private prompt. No broker password is requested. If there are multiple terminals, pass `--terminal "C:\Path\To\terminal64.exe"`.
7. The bridge uploads history and repeats every 60 seconds. Refresh Accounts. **Connected** appears only after a successful sync and becomes **Waiting for sync** if no history sync has arrived for three minutes.
8. Choose **Preview MT5 history**. Check closed trades and any reconciliation issues, then import eligible USD trades. Duplicate records are skipped. Review notes and screenshots stay editable in the journal.

On later starts run `py bridge/mt5_bridge.py`. Use `--once` for one sync or `--full --once` to re-read from the original history start. A seven-day overlap captures normal recent updates; older changes need a full re-read.

The token in `bridge/device.json` authorizes history upload to your backend. It cannot execute trades. Keep that file private, restrict its Windows permissions to your user, and do not share or commit it. The Python `chmod` restriction is not a replacement for Windows NTFS ACLs. On a shared machine, use Windows Security → Advanced to remove other users' access.

Use **Disconnect** to revoke all bridge tokens for the account. Stored history stays available. To reconnect, create a new pairing code and run `--pair` again. Pairing a second account uses a separate copy of the bridge folder/config. Each process is pinned to the account/server it paired with and will stop if the terminal switches accounts.

## Troubleshooting

- **Backend unavailable:** a static frontend deployment cannot receive bridge data. Deploy the included Node backend and use its origin.
- **Trading access enabled:** use the investor password inside MT5. A trading/master login is intentionally rejected.
- **History unavailable:** open the terminal, confirm it is online and that history is available. No cursor advances on a failed batch.
- **Pairing expired:** create a new code. Each code lasts 10 minutes and can be used only once.
- **Incomplete history:** move the original history start earlier and re-pair with a new device config, then import only when the entire round trip is present.
- **Source conflict:** original facts were retained; the account is blocked from journal import. Export the raw database and investigate before any deliberate data repair. No automatic overwrite is implemented.
- **Non-USD account:** history sync is retained, but journal import is blocked to avoid mixing currencies in USD analytics.

Official references: [MetaQuotes Python integration](https://www.mql5.com/en/docs/python_metatrader5), [account_info](https://www.mql5.com/en/docs/python_metatrader5/mt5accountinfo_py), [history_deals_get](https://www.mql5.com/en/docs/python_metatrader5/mt5historydealsget_py).
