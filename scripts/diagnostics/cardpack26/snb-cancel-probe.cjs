'use strict';
// Diagnostic-only passive observation of the actual SNB cancel interaction.
// No calls to private product state setters, form patches, or monetary actions.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(process.env.CARD_ROOT||''),qa=path.resolve(process.env.QA_DIR||''),label=process.env.PROBE_LABEL,base='/junsei-simulator/';
assert(process.env.CARD_ROOT&&process.env.QA_DIR&&['official238','card26'].includes(label));fs.mkdirSync(qa,{recursive:true});
const assetHash=x=>crypto.createHash('sha256').update(x).digest('hex');
const expected=fs.readFileSync(path.join(root,'index.html')),manifest=JSON.parse(fs.readFileSync(path.join(root,'web-manifest.json'),'utf8'));
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1');if(!u.pathname.startsWith(base)){res.writeHead(404);res.end();return}const f=path.resolve(root,u.pathname.slice(base.length)||'index.html');if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}const mime={'.js':'application/javascript','.html':'text/html; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res)});
const report={label,syntheticOnly:true,productGate:false,sourceSHA:{finance:assetHash(fs.readFileSync(path.join(root,'src/jun-trade-connected.html'))),channel:assetHash(fs.readFileSync(path.join(root,'src/jun-finance-channel.js')))},webSHA:assetHash(expected),standaloneExpectedSHA:manifest.offlineSha256,events:[],browserConsole:[],foreign:[],errors:[],stages:[]};
const stamp=s=>report.stages.push({s,at:new Date().toISOString()});
let b,c;
(async()=>{try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port+base;
 b=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});c=await b.newContext({viewport:{width:390,height:844},hasTouch:true});
 await c.route(/^https?:/,async r=>{if(r.request().url().startsWith(origin))await r.continue();else{report.foreign.push(r.request().url());await r.abort()}});
 c.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))report.foreign.push(r.url())});
 const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>report.errors.push(String(e)));p.on('crash',()=>report.errors.push('renderer crash'));
 p.on('console',m=>{const text=m.text();if(m.type()==='error'||m.type()==='warning'||/sandbox|form submission|dialog/i.test(text))report.browserConsole.push({type:m.type(),text,location:m.location(),at:new Date().toISOString()})});
 await p.addInitScript(()=>{if(top!==self)return;const k='junchan_gamble_rpg_v7::free_life_v1';if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:5,gameMode:'free',day:365,walletYen:150000,lifeSavings:9500,rpg:{career:'student',credits:48,hp:93,timeSlot:0,prologueSeen:true},settings:{sound:false,bgm:false}}))});
 const hit=s=>p.locator(s).tap();
 const response=await p.goto(origin+'?mode=free',{waitUntil:'domcontentloaded'});assert.equal(response.status(),200);assert((await response.body()).equals(expected));
 await p.waitForFunction(()=>window.__JUN_CORE?.mode==='free');await hit('#titleContinueBtn');if(await p.locator('#wakeUpStartBtn').isVisible())await hit('#wakeUpStartBtn');if(await p.locator('#rpgSubView.open').count())await hit('#subViewBackBtn');if(!await p.locator('#leaveRoomToTownBtn').isVisible()){await hit('#navWarpBtn');await hit('#locHome');await p.locator('#leaveRoomToTownBtn').waitFor()}
 await hit('#homeJunTradeBtn');const el=await p.locator('#junTradeFrame').elementHandle(),f=await el.contentFrame();
 report.sandbox=await el.getAttribute('sandbox');assert.equal(report.sandbox,'allow-scripts allow-popups allow-popups-to-escape-sandbox');
 await f.waitForFunction(()=>/\d/.test(document.getElementById('headWallet')?.textContent||''));
 await f.locator('#snbPanel summary').click();assert(await f.locator('#snbPanel').evaluate(x=>x.open));assert.match(await f.locator('#snbPanel').innerText(),/2015年1月15日 10:30/);
 const money=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave(),a=s.junTradeV1;return {wallet:s.walletYen,bank:s.lifeSavings,seq:a.seq,cash:a.cash,debt:a.debt,position:a.position,scenario:a.scenario??null,journal:a.journal}});
 const before=await money();assert.equal(before.scenario,null);
 // Passive capture only. No preventDefault, click synthesis, form submission,
 // sandbox changes, or private finance state mutation.
 await f.evaluate(()=>{
  const dlg=document.getElementById('confirm'),btn=dlg.querySelector('button[value="cancel"]'),form=btn.form,entries=[];
  const desc=n=>n instanceof Element?{tag:n.tagName,id:n.id,value:n.getAttribute('value'),text:(n.textContent||'').trim().slice(0,35)}:null;
  const record=(stage,where,e)=>{const row={stage,where,type:e.type,trusted:e.isTrusted,target:desc(e.target),pointerType:e.pointerType??null,defaultPrevented:e.defaultPrevented,key:e.key??null,dialogOpen:dlg.open,time:performance.now()};entries.push(row);if(stage==='capture')queueMicrotask(()=>entries.push({...row,stage:'post-dispatch',defaultPrevented:e.defaultPrevented,dialogOpen:dlg.open}))};
  for(const type of ['pointerdown','pointerup','pointercancel','touchstart','touchend','touchcancel','mousedown','mouseup','click','submit','cancel','close','keydown'])for(const [where,n] of [['document',document],['button',btn],['form',form],['dialog',dlg]]){n.addEventListener(type,e=>record('capture',where,e),true);n.addEventListener(type,e=>record('bubble',where,e))}
  window.__snbCancelProbe=()=>entries.slice();
 });
 const cancel=f.locator('#confirm button[value="cancel"]');
 async function state(){
  await cancel.scrollIntoViewIfNeeded();
  const box=await cancel.boundingBox(),inside=await cancel.evaluate(btn=>{const dlg=btn.closest('dialog'),r=btn.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2),a=document.activeElement;return {open:dlg.open,returnValue:dlg.returnValue,buttonType:btn.type,formMethod:btn.form?.method,disabled:btn.disabled,rect:{x:r.x,y:r.y,width:r.width,height:r.height},childHit:!!hit&&btn.contains(hit),hitTag:hit?.tagName,hitValue:hit?.getAttribute('value'),activeTag:a?.tagName,activeId:a?.id}});
  assert(box);
  const parentHit=await p.evaluate(({x,y})=>{const hit=document.elementFromPoint(x,y),iframe=document.getElementById('junTradeFrame');return {tag:hit?.tagName,id:hit?.id,isExpectedFrame:hit===iframe,sandbox:iframe.getAttribute('sandbox')}},{x:box.x+box.width/2,y:box.y+box.height/2});
  return {box,inside,parentHit};
 }
 const dialog=()=>f.locator('#confirm').evaluate(d=>({open:d.open,returnValue:d.returnValue}));
 const arm=async()=>{await f.locator('#armSNB').tap();await f.locator('#confirm[open]').waitFor({state:'visible'});assert.match(await f.locator('#detail').innerText(),/最大3倍・1,000通貨/)};
 for(const method of ['tap','click']){
  if(!(await dialog()).open)await arm();
  stamp('before actual '+method);const prior=await state();assert(prior.inside.open&&prior.inside.childHit&&prior.parentHit.isExpectedFrame&&!prior.inside.disabled);
  const n=(await f.evaluate(()=>__snbCancelProbe())).length;const nConsole=report.browserConsole.length;
  await cancel[method]();await f.waitForTimeout(850);
  const after=await dialog(),events=(await f.evaluate(()=>__snbCancelProbe())).slice(n),console=report.browserConsole.slice(nConsole);
  const trusted=events.some(e=>e.where==='button'&&e.type==='click'&&e.trusted);const target=events.some(e=>e.where==='button'&&e.type==='pointerdown'&&e.trusted);
  report.events.push({method,prior,after,events,console,trustedClickOnButton:trusted,trustedPointerDownOnButton:target,money:await money()});assert.deepEqual(await money(),before);
  if(after.open)await p.screenshot({path:path.join(qa,label+'-'+method+'-still-open.png')});
 }
 assert(report.events.length===2);report.observedCancelByTap=!report.events[0].after.open;report.observedCancelByMouse=!report.events[1].after.open;report.trustedBoth=report.events.every(x=>x.trustedClickOnButton&&x.trustedPointerDownOnButton);
 await hit('#subViewBackBtn');assert.deepEqual(await money(),before);assert.deepEqual(report.errors,[]);assert.deepEqual(report.foreign,[]);
 // The runner's pass indicates complete diagnostic observations, not a product
 // pass: the separate outcome booleans may remain false.
 report.diagnosticCompleted=true;console.log(JSON.stringify({label,tap:report.observedCancelByTap,mouse:report.observedCancelByMouse,trustedBoth:report.trustedBoth,console:report.browserConsole},null,2));
 }catch(e){report.diagnosticCompleted=false;report.failure=String(e.stack||e);console.error(e);process.exitCode=1}finally{fs.writeFileSync(path.join(qa,label+'.json'),JSON.stringify(report,null,2));if(c)await c.close();if(b)await b.close();server.closeAllConnections();server.close()}})();
