import { fail } from './security.mjs';
const num = v => typeof v === 'number' && Number.isFinite(v);
const id = v => typeof v === 'string' && /^\d{1,24}$/.test(v);
export function validateAccount(a) {
  if (!a || !id(a.login) || typeof a.server !== 'string' || !a.server.trim() || a.server.length > 120 || !/^[A-Z]{3,8}$/.test(a.currency || '') || ![0,1,2].includes(a.mode)) throw fail(400, 'Invalid account metadata');
  if (a.readOnly !== true) throw fail(400, 'The terminal must use investor/read-only access');
  return { login:a.login, server:a.server.trim(), currency:a.currency, mode:a.mode };
}
export function validateDeal(d) {
  if (!d || !id(d.ticket) || !id(d.position_id) || ![0,1].includes(d.type) || ![0,1,2,3].includes(d.entry) || typeof d.symbol !== 'string' || !d.symbol || d.symbol.length > 64 || !Number.isSafeInteger(d.time_msc) || d.time_msc < 0 || d.time_msc > Date.now()+300_000 || !num(d.price) || !num(d.volume) || d.volume <= 0) throw fail(400, 'Invalid execution deal');
  const r = Object.fromEntries(['ticket','position_id','type','entry','symbol','time_msc','price','volume'].map(k=>[k,d[k]]));
  for (const k of ['profit','commission','swap','fee']) {
    if (d[k] != null && !num(d[k])) throw fail(400, `Invalid ${k}`);
    r[k] = d[k] ?? null;
  }
  return r;
}
// Only complete round trips are normalized. Reversals/close-by and incomplete
// history stay visible as issues; no guessed allocation, R, stop or target.
export function normalizeTrades(account, deals) {
  const groups = new Map(), trades = [], issues = [];
  for (const d of deals) { const g=groups.get(d.position_id)||[];g.push(d);groups.set(d.position_id,g); }
  for (const [position, rows] of groups) {
    rows.sort((a,b)=>a.time_msc-b.time_msc || a.ticket.localeCompare(b.ticket));
    const entries=rows.filter(d=>d.entry===0), exits=rows.filter(d=>d.entry===1);
    const volume=entries.reduce((s,d)=>s+d.volume,0), closed=exits.reduce((s,d)=>s+d.volume,0);
    const direction=entries[0]?.type;
    const complete=entries.length && exits.length && Math.abs(volume-closed)<1e-8 && rows.every(d=>d.entry<2 && d.symbol===rows[0].symbol && (d.entry===0?d.type===direction:d.type!==direction));
    if (!complete) {issues.push({position,reason:rows.some(d=>d.entry>=2)?'Reversal or close-by requires manual reconciliation':'Open position or incomplete history'});continue;}
    const known = rows.every(d=>['profit','commission','swap','fee'].every(k=>num(d[k])));
    const sum = k=>rows.reduce((s,d)=>s+d[k],0);
    const weighted = list=>list.reduce((s,d)=>s+d.price*d.volume,0)/volume;
    const open=new Date(entries[0].time_msc).toISOString(), close=new Date(exits.at(-1).time_msc).toISOString();
    trades.push({ id:`mt5-${account.id}-${position}`, externalId:position, account:`MT5 ${account.login} · ${account.server}`, source:'MT5 bridge', environment:account.mode===0?'Demo':account.mode===2?'Live':'Contest', currency:account.currency, symbol:rows[0].symbol, side:direction===0?'Buy':'Sell', date:open.slice(0,10), time:open.slice(11,16), closeDate:close.slice(0,10), closeTime:close.slice(11,16), timezone:'Etc/UTC', entry:weighted(entries), exit:weighted(exits), size:volume, pnl:known?sum('profit')+sum('commission')+sum('swap')+sum('fee'):null, fees:known?-(sum('commission')+sum('fee')):null, stop:null,target:null,risk:null,r:null,status:'Closed', review:'Needs review',quality:'Not reviewed',model:'Not set',session:'Not set',rules:[null,null,null,null],shift:null,aligned:null,sample:false,executionFacts:rows });
  }
  return {trades,issues};
}
