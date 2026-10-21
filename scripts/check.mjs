import { readdirSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
const root=process.cwd(),excluded=new Set(['node_modules','.git','data','__pycache__','.venv']);let failed=false;
function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){if(excluded.has(e.name)||e.name.endsWith('.zip'))continue;const path=join(dir,e.name);if(e.isDirectory()){walk(path);continue;}if(e.name==='.env'||e.name==='device.json'||/\.(sqlite|db|log)$/.test(e.name)){continue;}if(!/\.(js|mjs|json|md|html|py|ya?ml|sh|txt|example)$/.test(e.name))continue;const content=readFileSync(path,'utf8');if(/(?:ghp_|github_pat_|sk_live_)[a-zA-Z0-9_]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(content)){console.error('Potential secret in',path);failed=true;}if(/\.(mjs|js)$/.test(e.name)){const r=spawnSync(process.execPath,['--check',path],{encoding:'utf8'});if(r.status){console.error(r.stderr);failed=true;}}}}
walk(root);
const tracked=spawnSync('git',['ls-files','-z'],{encoding:'utf8'});if(tracked.status===0&&tracked.stdout.split('\0').some(p=>p==='.env'||p==='bridge/device.json'||p.startsWith('data/'))){console.error('Private runtime files are tracked by git');failed=true;}
const bridge=readFileSync('bridge/mt5_bridge.py','utf8');if(/\b(order_send|order_check|TRADE_ACTION_DEAL|mt5\.login)\b/.test(bridge)){console.error('Unexpected trading capability in bridge');failed=true;}
const sw=readFileSync('public/sw.js','utf8');if(/cache\.put|cache\.add|respondWith/.test(sw)){console.error('Service worker must not cache private content');failed=true;}
if(failed)process.exitCode=1;else console.log('Syntax, secret-pattern and read-only bridge checks passed.');
