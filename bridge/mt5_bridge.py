"""Read-only local MT5 history bridge. No broker password or trading API calls.
Run on Windows beside an MT5 terminal signed in using investor access.
"""
from __future__ import annotations
import argparse
import getpass
import json
import os
from pathlib import Path
import sys
import time
from datetime import datetime, timedelta, timezone
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

CONFIG = Path(__file__).with_name('device.json')


def safe_origin(value):
    p = urlsplit(value.rstrip('/'))
    local = p.hostname in ('localhost', '127.0.0.1', '::1')
    if p.username or p.password or p.query or p.fragment or p.path not in ('', '/') or not (p.scheme == 'https' or (p.scheme == 'http' and local)):
        raise ValueError('Use your EDGEBOOK HTTPS origin, without a path. HTTP is allowed only on localhost.')
    return value.rstrip('/')


def post(origin, route, payload, device_token=None):
    headers = {'Content-Type': 'application/json'}
    if device_token:
        headers['Authorization'] = 'Bearer ' + device_token
    req = Request(safe_origin(origin) + route, data=json.dumps(payload, allow_nan=False).encode(), headers=headers, method='POST')
    try:
        with urlopen(req, timeout=30) as response:
            return json.load(response)
    except HTTPError as exc:
        # Deliberately do not print request bodies, account metadata or tokens.
        raise RuntimeError(f'EDGEBOOK returned HTTP {exc.code}. Check pairing, server status and account identity.') from None
    except URLError:
        raise RuntimeError('Cannot reach EDGEBOOK. Check the origin, HTTPS certificate and network.') from None


def account_metadata(mt5):
    terminal, account = mt5.terminal_info(), mt5.account_info()
    if terminal is None or not terminal.connected or account is None:
        raise RuntimeError('Open MT5 and sign in with investor access first.')
    if account.trade_allowed is not False:
        raise RuntimeError('Trading access is enabled. Sign in with the investor/read-only password, then restart the bridge.')
    return {'login': str(account.login), 'server': account.server, 'currency': account.currency, 'mode': account.trade_mode, 'readOnly': True}


def deal_record(d):
    r = {k: getattr(d, k) for k in ('type', 'entry', 'symbol', 'time_msc', 'price', 'volume')}
    r.update(ticket=str(d.ticket), position_id=str(d.position_id))
    for key in ('profit', 'commission', 'swap', 'fee'):
        r[key] = getattr(d, key, None)
    return r


def save_config(config):
    tmp = CONFIG.with_suffix('.private.json')
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(config, f, indent=2)
    os.chmod(tmp, 0o600)
    tmp.replace(CONFIG)
    os.chmod(CONFIG, 0o600)


def sync(mt5, config):
    a = account_metadata(mt5)
    if any(a[k] != config['account'][k] for k in ('login', 'server', 'currency', 'mode')):
        raise RuntimeError('MT5 is using a different account. Switch back or pair this account separately.')
    end = datetime.now(timezone.utc)
    start = datetime.fromisoformat(config.get('cursor', config['start']))
    # Overlap catches normal delayed history updates. Re-run --full for older updates.
    start = max(datetime.fromisoformat(config['start']), start - timedelta(days=7))
    totals = {'added': 0, 'duplicates': 0, 'conflicts': 0}
    while start < end:
        stop = min(start + timedelta(days=7), end)
        rows = mt5.history_deals_get(start, stop)
        if rows is None:
            raise RuntimeError('MT5 history is unavailable. No cursor was advanced.')
        records = [deal_record(d) for d in rows if d.type in (0, 1)]
        batches = [records[i:i+1000] for i in range(0, len(records), 1000)] or [[]]
        for batch in batches:
            # Recheck before each transmission in case terminal access changed.
            current = account_metadata(mt5)
            if current != a:
                raise RuntimeError('Terminal account changed during sync.')
            result = post(config['origin'], '/api/bridge/sync', {'account': a, 'deals': batch}, config['deviceToken'])
            for key in totals:
                totals[key] += result[key]
        config['cursor'] = stop.isoformat()
        save_config(config)
        start = stop
    print('Sync saved: {added} new, {duplicates} unchanged, {conflicts} conflicts.'.format(**totals))
    if totals['conflicts']:
        print('Original facts were retained. Reconcile source conflicts before journal import.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pair', action='store_true', help='Pair with a one-time code from EDGEBOOK')
    parser.add_argument('--once', action='store_true', help='Sync once instead of every 60 seconds')
    parser.add_argument('--full', action='store_true', help='Re-read from the original history start')
    parser.add_argument('--terminal', help='Optional path to the intended terminal64.exe')
    args = parser.parse_args()
    if sys.platform != 'win32':
        raise RuntimeError('The MetaTrader5 Python package requires Windows. Run this bridge on the MT5 Windows machine.')
    import MetaTrader5 as mt5
    ok = mt5.initialize(args.terminal) if args.terminal else mt5.initialize()
    if not ok:
        raise RuntimeError('Cannot attach to MT5. Open the intended terminal first.')
    try:
        a = account_metadata(mt5)
        if args.pair:
            origin = safe_origin(input('EDGEBOOK origin (https://…): ').strip())
            start = input('History start (YYYY-MM-DD): ').strip()
            dt = datetime.strptime(start, '%Y-%m-%d').replace(tzinfo=timezone.utc)
            if dt > datetime.now(timezone.utc):
                raise ValueError('History start must not be in the future.')
            code = getpass.getpass('One-time pairing code: ').strip()
            paired = post(origin, '/api/bridge/pair', {'code': code, 'account': a})
            config = {'origin': origin, 'start': dt.isoformat(), 'account': a, **paired}
            save_config(config)
            print('Device paired. Syncing history before showing Connected.')
        else:
            if not CONFIG.exists():
                raise RuntimeError('Run with --pair first.')
            config = json.loads(CONFIG.read_text(encoding='utf-8'))
        if args.full:
            config.pop('cursor', None)
        while True:
            sync(mt5, config)
            if args.once:
                break
            time.sleep(60)
    finally:
        mt5.shutdown()


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print('Bridge stopped.')
    except (RuntimeError, ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
