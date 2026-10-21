import importlib.util
from pathlib import Path
from types import SimpleNamespace
import unittest
spec = importlib.util.spec_from_file_location('bridge', Path(__file__).parents[1] / 'bridge' / 'mt5_bridge.py')
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)

class BridgeTests(unittest.TestCase):
    def test_https_enforced(self):
        self.assertEqual(bridge.safe_origin('https://example.com/'),'https://example.com')
        self.assertEqual(bridge.safe_origin('http://localhost:3000'),'http://localhost:3000')
        for origin in ['http://example.com','https://user:secret@example.com','https://example.com/path','file:///data']:
            with self.assertRaises(ValueError): bridge.safe_origin(origin)

    def test_investor_only(self):
        a=SimpleNamespace(login=90000001,server='Synthetic-Demo',currency='USD',trade_mode=0,trade_allowed=False)
        mt5=SimpleNamespace(terminal_info=lambda:SimpleNamespace(connected=True),account_info=lambda:a)
        self.assertTrue(bridge.account_metadata(mt5)['readOnly'])
        a.trade_allowed=True
        with self.assertRaises(RuntimeError): bridge.account_metadata(mt5)

    def test_disconnected_rejected(self):
        mt5=SimpleNamespace(terminal_info=lambda:None,account_info=lambda:None)
        with self.assertRaises(RuntimeError): bridge.account_metadata(mt5)

    def test_deals_use_string_ids_and_preserve_missing(self):
        d=SimpleNamespace(type=0,entry=0,symbol='EURUSD',time_msc=1700000000000,price=1,volume=1,ticket=123,position_id=456)
        r=bridge.deal_record(d)
        self.assertEqual(r['ticket'],'123')
        self.assertIsNone(r['fee'])

if __name__ == '__main__': unittest.main()
