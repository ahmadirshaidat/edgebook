import { test } from 'node:test';import assert from 'node:assert/strict';
import { normalizeTrades, validateDeal } from '../server/trades.mjs';
const account={id:'fixture',login:'90000001',server:'Test',currency:'USD',mode:0};
const d=(ticket,entry,volume,price=1)=>({ticket:String(ticket),position_id:'1',entry,type:entry===0?0:1,symbol:'EURUSD',volume,price,time_msc:1700000000000+ticket*1000,profit:entry?10:0,commission:-1,swap:0,fee:0});
test('partial exits produce one weighted round trip',()=>{const result=normalizeTrades(account,[d(1,0,2,1),d(2,1,1,2),d(3,1,1,4)]);assert.equal(result.trades.length,1);assert.equal(result.trades[0].exit,3);assert.equal(result.trades[0].pnl,17);assert.equal(result.trades[0].size,2);});
test('missing money remains missing, legitimate zero remains zero',()=>{const a=d(1,0,1),b=d(2,1,1);a.profit=null;assert.equal(normalizeTrades(account,[a,b]).trades[0].pnl,null);a.profit=0;b.profit=2;assert.equal(normalizeTrades(account,[a,b]).trades[0].pnl,0);});
test('open, incomplete, mixed side and reversals excluded',()=>{for(const rows of [[d(1,0,1)],[d(1,1,1)],[d(1,0,2),d(2,1,1)],[d(1,0,1),{...d(2,1,1),entry:2}],[d(1,0,1),{...d(2,1,1),type:0}]]){const result=normalizeTrades(account,rows);assert.equal(result.trades.length,0);assert.equal(result.issues.length,1);}});
test('bad financial and future execution facts rejected',()=>{assert.throws(()=>validateDeal({...d(1,0,1),fee:'0'}));assert.throws(()=>validateDeal({...d(1,0,1),time_msc:Date.now()+600000}));});
