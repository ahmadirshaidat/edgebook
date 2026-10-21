import http from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve, extname } from 'node:path';
import { token, digest, passwordMatches, publicOrigin, body, fail } from './security.mjs';
import { openStore } from './store.mjs';
import { validateAccount, validateDeal, normalizeTrades } from './trades.mjs';
const PUBLIC = fileURLToPath(new URL('../public/',import.meta.url));
export function createApp(config) {
  const origin=publicOrigin(config.origin), secure=origin.startsWith('https:'), db=openStore(config.dataDir);
  if (!/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(config.passwordHash||'')) throw Error('Run npm run setup before starting');
  const limits=new Map();
  const limited = (key, count=20) => {
    const now=Date.now();
    if(limits.size>10000) for(const [k,v] of limits) if(v.until<now) limits.delete(k);
    const record=limits.get(key)||{count:0,until:now+60_000};
    if(record.until<now){record.count=0;record.until=now+60_000;}
    limits.set(key,record);if(++record.count>count) throw fail(429,'Try again in a minute');
  };
  const headers = { 'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Cache-Control':'no-store','Permissions-Policy':'camera=(), microphone=(), geolocation=()', 'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'" };
  const json=(res,status,data,extra={})=>{res.writeHead(status,{...headers,'Content-Type':'application/json',...extra});res.end(JSON.stringify(data));};
  const cookie=value=>`edgebook_session=${value}; HttpOnly; SameSite=Lax; Path=/; ${secure?'Secure; ':''}Max-Age=${value?43200:0}`;
  function session(req) {
    const raw=(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('edgebook_session='))?.slice(17);
    if(!raw)return null;
    return db.prepare('SELECT * FROM sessions WHERE hash=? AND expires>?').get(digest(raw),Date.now())||null;
  }
  const accountRows=()=>db.prepare('SELECT * FROM accounts').all().map(a=>({ ...a, status:!db.prepare('SELECT id FROM devices WHERE account_id=? AND revoked=0').get(a.id)?'Disconnected':a.last_sync&&Date.now()-a.last_sync<180_000?'Connected':'Waiting for sync' }));
  const server=http.createServer(async(req,res)=>{
    try {
      const url=new URL(req.url,origin), path=url.pathname, method=req.method;
      if (method==='GET' && path==='/api/health') return json(res,200,{service:'edgebook',configured:true});
      const owner=session(req);
      if(method==='POST' && path==='/api/login') {
        if(req.headers.origin!==origin)throw fail(403,'Origin rejected');
        limited('login:'+req.socket.remoteAddress,8);const d=await body(req,4096);
        if(!passwordMatches(d.password,config.passwordHash))throw fail(401,'Password not accepted');
        db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());
        const secret=token(),csrf=token();db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(secret),csrf,Date.now()+43_200_000);
        return json(res,200,{csrf},{'Set-Cookie':cookie(secret)});
      }
      if(method==='POST' && path==='/api/bridge/pair') {
        limited('pair:'+req.socket.remoteAddress,10);const d=await body(req,4096),a=validateAccount(d.account),pair=db.prepare('SELECT * FROM pair_codes WHERE hash=? AND expires>?').get(digest(d.code||''),Date.now());
        if(!pair)throw fail(401,'Pairing code expired or invalid');
        const deviceToken=token(),deviceId=token().slice(0,16),existing=db.prepare('SELECT * FROM accounts WHERE login=? AND server=?').get(a.login,a.server),accountId=existing?.id||token().slice(0,16);
        if(existing&&(existing.currency!==a.currency||existing.mode!==a.mode))throw fail(409,'Account identity changed');
        db.exec('BEGIN IMMEDIATE');
        try {db.prepare('DELETE FROM pair_codes WHERE hash=?').run(pair.hash);if(!existing)db.prepare('INSERT INTO accounts(id,login,server,currency,mode) VALUES(?,?,?,?,?)').run(accountId,a.login,a.server,a.currency,a.mode);db.prepare('INSERT INTO devices(hash,id,account_id,created) VALUES(?,?,?,?)').run(digest(deviceToken),deviceId,accountId,Date.now());db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
        return json(res,201,{deviceToken,deviceId,accountId});
      }
      if(method==='POST' && path==='/api/bridge/sync') {
        const bearer=req.headers.authorization?.match(/^Bearer ([\w-]{40,})$/)?.[1];
        const device=bearer&&db.prepare('SELECT * FROM devices WHERE hash=? AND revoked=0').get(digest(bearer));
        if(!device)throw fail(401,'Bridge not authorized');limited('device:'+device.id,120);
        const d=await body(req),a=validateAccount(d.account),stored=db.prepare('SELECT * FROM accounts WHERE id=?').get(device.account_id);
        if(a.login!==stored.login||a.server!==stored.server||a.currency!==stored.currency||a.mode!==stored.mode)throw fail(409,'Terminal account differs from paired account');
        if(!Array.isArray(d.deals)||d.deals.length>2000)throw fail(400,'Send up to 2000 deals per batch');
        const deals=d.deals.map(validateDeal);let added=0,duplicates=0,conflicts=0;
        db.exec('BEGIN IMMEDIATE');
        try {
          for(const deal of deals){const facts=JSON.stringify(deal),old=db.prepare('SELECT facts FROM deals WHERE account_id=? AND ticket=?').get(stored.id,deal.ticket);if(old){if(old.facts===facts)duplicates++;else conflicts++;}else{db.prepare('INSERT INTO deals VALUES(?,?,?)').run(stored.id,deal.ticket,facts);added++;}}
          const now=Date.now();db.prepare('UPDATE accounts SET last_sync=? WHERE id=?').run(now,stored.id);
          db.prepare('INSERT INTO syncs(account_id,at,added,duplicates,conflicts) VALUES(?,?,?,?,?)').run(stored.id,now,added,duplicates,conflicts);db.exec('COMMIT');
        }catch(e){db.exec('ROLLBACK');throw e;}
        return json(res,200,{added,duplicates,conflicts,message:conflicts?'Conflicting facts retained unchanged. Reconcile before importing.':'History saved'});
      }
      if(path.startsWith('/api/')) {
        if(!owner)throw fail(401,'Sign in to your workspace');
        if(method!=='GET'&&(req.headers.origin!==origin||req.headers['x-csrf-token']!==owner.csrf))throw fail(403,'Refresh the page and try again');
        if(method==='GET'&&path==='/api/session')return json(res,200,{csrf:owner.csrf});
        if(method==='POST'&&path==='/api/logout'){db.prepare('DELETE FROM sessions WHERE hash=?').run(owner.hash);return json(res,200,{ok:true},{'Set-Cookie':cookie('')});}
        if(method==='POST'&&path==='/api/pairing'){limited('owner-pair',10);db.prepare('DELETE FROM pair_codes WHERE expires<?').run(Date.now());const code=token();const expires=Date.now()+600_000;db.prepare('INSERT INTO pair_codes VALUES(?,?)').run(digest(code),expires);return json(res,201,{code,expires});}
        if(method==='GET'&&path==='/api/accounts')return json(res,200,{accounts:accountRows(),history:db.prepare('SELECT * FROM syncs ORDER BY at DESC LIMIT 30').all()});
        if(method==='GET'&&path==='/api/trades'){
          const result={trades:[],issues:[]};
          for(const a of accountRows()){const rows=db.prepare('SELECT facts FROM deals WHERE account_id=?').all(a.id).map(r=>JSON.parse(r.facts)),normalized=normalizeTrades(a,rows);const conflicts=db.prepare('SELECT COUNT(*) AS n FROM syncs WHERE account_id=? AND conflicts>0').get(a.id).n;
            if(conflicts)result.issues.push({account:a.id,reason:'Source conflicts need reconciliation; this account is excluded from journal import'});else result.trades.push(...normalized.trades);
            result.issues.push(...normalized.issues.map(i=>({...i,account:a.id})));
          }return json(res,200,result);
        }
        if(method==='POST'&&path==='/api/disconnect'){const d=await body(req,4096);db.prepare('UPDATE devices SET revoked=1 WHERE account_id=?').run(String(d.accountId));return json(res,200,{ok:true});}
        throw fail(404,'Endpoint not found');
      }
      if(!['GET','HEAD'].includes(method))throw fail(405,'Method not allowed');
      if(!owner && !['/login','/login.js','/app.css','/icon.svg','/icon-192.png','/icon-512.png','/manifest.webmanifest'].includes(path)){
        res.writeHead(302,{...headers,Location:'/login'});return res.end();
      }
      const name=path==='/login'?'login.html':path==='/'?'index.html':decodeURIComponent(path).slice(1);
      if(!/^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/.test(name)||name.split('/').some(p=>p==='..'||p.startsWith('.')))throw fail(404,'File not found');
      const filename=resolve(PUBLIC,name);if(!filename.startsWith(PUBLIC))throw fail(404,'File not found');
      const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'}[extname(name)];
      if(!mime)throw fail(404,'File not found');let content;try{content=readFileSync(filename);}catch{throw fail(404,'File not found');}
      res.writeHead(200,{...headers,'Content-Type':mime,...(name==='sw.js'?{'Service-Worker-Allowed':'/'}:{})});res.end(method==='HEAD'?undefined:content);
    }catch(e){if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Server error. Check storage and configuration.'});else res.end();}
  });
  server.requestTimeout=30000;server.headersTimeout=10000;
  server.on('close',()=>db.close());
  return server;
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  try {const app=createApp({origin:process.env.APP_ORIGIN||'http://localhost:3000',dataDir:resolve(process.env.DATA_DIR||'data'),passwordHash:process.env.OWNER_PASSWORD_HASH});app.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('EDGEBOOK is ready at the configured APP_ORIGIN.'));}catch(e){console.error(e.message);process.exitCode=1;}
}
