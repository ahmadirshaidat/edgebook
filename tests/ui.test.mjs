import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInContext } from 'node:vm';
import { JSDOM,VirtualConsole } from 'jsdom';
function workspace(){
 const dom=new JSDOM('<html><head><meta name="theme-color"></head><body><div id="app"></div><div id="overlay"></div><div id="toast"></div></body></html>',{url:'https://edgebook.test/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 const w=dom.window;w.matchMedia=()=>({matches:false,addEventListener(){}});w.scrollTo=()=>{};
 w.fetch=async url=>({ok:true,json:async()=>url.endsWith('session')?{csrf:'synthetic'}:url.endsWith('accounts')?{accounts:[],history:[]}:{trades:[],issues:[]}});
 const ctx=dom.getInternalVMContext();
 for(const file of ['app.js','connect.js','install.js'])runInContext(readFileSync('public/'+file,'utf8'),ctx,{filename:file});
 return {dom,w,exec:source=>runInContext(source,ctx)};
}
test('all screens render in own and sample datasets and light/dark',async()=>{
 const {dom,exec}=workspace();try{for(const sample of [false,true])for(const theme of ['dark','light'])for(const route of ['home','journal','trade','calendar','analytics','log','playbook','model','study','practice','weekly','notes','accounts','connect','import','settings','plan','screens','components']){
 exec(`state.sample=${sample};prefs.theme='${theme}';location.hash='${route}';render()`);
 assert.ok(dom.window.document.querySelector('#main h1'),`${route} has heading`);
 assert.equal(dom.window.document.documentElement.dataset.theme,theme);
 assert.equal(dom.window.document.querySelectorAll('.bottom-nav button').length,5);
 }await new Promise(r=>setTimeout(r,0));}finally{dom.window.close();}
});
test('manual draft, filter and appearance choices persist',()=>{
 const {dom,w,exec}=workspace();try{
 exec(`location.hash='log';draft={symbol:'EURUSD',side:'Buy',status:'Open',date:TODAY,time:'09:00'};write('draft',draft);render();`);
 assert.equal(w.document.querySelector('#log-form [name="symbol"]').value,'EURUSD');
 exec(`location.hash='home';render();location.hash='log';render();`);
 assert.equal(w.document.querySelector('#log-form [name="symbol"]').value,'EURUSD');
 exec(`action('theme:light');action('journal-view:Needs review');`);
 assert.equal(JSON.parse(w.localStorage.getItem('edgebook.prefs')).theme,'light');
 assert.equal(JSON.parse(w.localStorage.getItem('edgebook.journalView')),'Needs review');
 }finally{w.close();}
});
test('sample trades cannot leak into personal analytics',()=>{
 const {w,exec}=workspace();try{assert.equal(exec('allTrades().length'),0);assert.ok(exec('state.sample=true;allTrades().length')>0);assert.equal(exec('state.sample=false;allTrades().length'),0);assert.equal(exec('money(null)'),'–');assert.match(exec('money(0)'),/0/);}finally{w.close();}
});
test('broker status requires actual backend sync and imported facts stay locked',async()=>{
 const {w,exec}=workspace();try{await new Promise(r=>setTimeout(r,0));assert.match(exec('accountsPage()'),/No account paired/);assert.doesNotMatch(exec('accountsPage()'),/✓ Connected/);
 exec(`trades=[{id:'import-test',account:'Synthetic',source:'MT5 bridge',date:TODAY,time:'09:00',closeDate:TODAY,closeTime:'09:10',symbol:'EURUSD',side:'Buy',session:'Not set',model:'Not set',status:'Closed',pnl:0,r:null,risk:null,entry:1,exit:1,size:1,fees:0,rules:[null,null,null,null],quality:'Not reviewed',review:'Needs review'}];state.tradeId='import-test';state.sample=false;location.hash='trade';render();`);
 assert.match(w.document.querySelector('#main').textContent,/Imported · facts locked/);
 assert.ok(w.document.querySelector('#review-form'));
 assert.equal(w.document.querySelector('[data-action="edit-trade:import-test"]'),null);
 exec(`action('result:import-test');`);
 assert.equal(w.document.querySelector('#result-form'),null);
 }finally{w.close();}
});
