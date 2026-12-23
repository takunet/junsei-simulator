'use strict';
const f=require('node:fs'),p=require('node:path'),a=require('node:assert/strict'),crypto=require('node:crypto'),http=require('node:http'),{chromium}=require('playwright');
const d=__dirname,q=p.join(d,'qa'),widths=process.env.WEB_WIDTH?[Number(process.env.WEB_WIDTH)]:[320,390],prefix='/junsei-simulator/',old=p.join(d,'base-web'),next=p.join(d,'candidate-web');
const chrome=(process.env.CHROMIUM_BIN||'/tmp/nemo-raiko-0720.0IRRbP/chrome/chrome-headless-shell-linux64/chrome-headless-shell');
const lookup=x=>JSON.parse(f.readFileSync(p.join(x,'web-manifest.json'),'utf8'));
const age=x=>f.readFileSync(p.join(x,'service-worker.js'),'utf8').match(/const CACHE=PREFIX\+'([a-f0-9]+)'/)[1];
let phase='old', origin;
const suffix=process.env.WEB_WIDTH?'-'+process.env.WEB_WIDTH:'';
const generations={old:age(old),next:age(next)};
a.notEqual(generations.old,generations.next);
const map=JSON.parse(f.readFileSync(p.join(q,'tree-and-payload.json'),'utf8'));
const H=(b,algo='sha256',fmt='hex')=>crypto.createHash(algo).update(b).digest(fmt);
a.equal(lookup(old).offlineSha256,map.fromOffline);a.equal(lookup(next).offlineSha256,map.toOffline);
a.equal(H(f.readFileSync(p.join(old,'index.html'))),map.fromWeb);a.equal(H(f.readFileSync(p.join(next,'index.html'))),map.toWeb);
async function integrity(page,folder) {
 const links=await page.evaluate(()=>[...document.querySelectorAll('[integrity]')].map(x=>[x.src||x.href,x.integrity]));
 a.equal(links.length,35);
 for(const [url,v] of links){const file=p.join(folder,new URL(url).pathname.slice(prefix.length));const [algo,hash]=v.split('-',2);a.equal(H(f.readFileSync(file),algo,'base64'),hash);}
 return links.length;
}
async function crossingProof(page,phase,withStages){
 if(withStages)await page.waitForFunction(()=>{
   const c=document.createElement('canvas');c.width=312;c.height=291;const g=c.getContext('2d');
   const D=g.drawImage;let show=false;
   g.drawImage=function(m,...a){if(m instanceof HTMLImageElement&&m.naturalWidth===1248&&m.naturalHeight===582)show=true;return D.call(this,m,...a);};
   window.__JUN_PACHI_IDLE_2D?.draw(g,{w:312,h:291,t:3.51,berthRope:true,lifeStage:'matsuri',lifeRoom:Infinity});
   return show;
 },null,{timeout:12000});
 const r=await page.evaluate(({phase,withStages})=>{
   const c=document.getElementById('gameCanvas'),p=c?.getBoundingClientRect();
   if(!p?.width||!p.height||!document.querySelector('#stageWrap')?.hasAttribute('data-start-deck'))throw Error('103 Canvas unavailable');
   const probe=document.createElement('canvas');probe.width=312;probe.height=291;const g=probe.getContext('2d',{willReadFrequently:true});
   const D=g.drawImage,I=window.__JUN_PACHI_IDLE_2D;let cell=null;
   g.drawImage=function(m,...a){if(m instanceof HTMLImageElement&&m.naturalWidth===1248&&m.naturalHeight===582)cell=[a[0]/312,a[1]/291];return D.call(this,m,...a);};
   if(!I?.draw)throw Error('ordinary API');
   const read=k=>{
    if(!I.draw(g,{w:312,h:291,t:.01,berthRope:true}))throw Error('existing art not ready');
    const trace=[];
    for(let i=0;i<18;i++){
      g.clearRect(0,0,312,291);cell=null;I.draw(g,{w:312,h:291,t:3.51+i/30,berthRope:true,lifeStage:k,lifeRoom:Infinity});
      const pixels=g.getImageData(0,0,312,291).data;let h=2166136261;for(const v of pixels)h=Math.imul(h^v,16777619);
      trace.push({cell,hash:h>>>0});
    }
    return trace;
   };
   const stage=Object.fromEntries(['matsuri','shotengai','genba','kokuryu'].map(k=>[k,read(k)]));
   const s=__JUN_CORE.getSave(),cast=window.__JUN_SHOW_CAST;
   return {phase,table:window.__JUN_PACHI_MACHINE?.no,canvas:[c.width,c.height],box:[p.width,p.height],label:c.getAttribute('aria-describedby'),
           bridge:typeof cast.drawBridgeCoupler,rush:typeof cast.drawRushCrossing,withStages,trace:stage,stageRequestedByProbe:true,balls:s.balls,shots:s.totalBallsShot};
 },{phase,withStages});
 a.equal(r.table,103);a(r.canvas.every(x=>x>0));a.equal(r.label,'raikoBoardDescription');a.equal(r.bridge,'function');a.equal(r.rush,'function');
 for(const [col,list] of Object.values(r.trace).entries()){
  if(withStages){a(list.every(x=>x.cell?.[0]===col));a(new Set(list.map(x=>x.cell[1])).size===2);a(new Set(list.map(x=>x.hash)).size>2);}
  else a(list.every(x=>x.cell===null));
 }
 if(withStages)a.equal(new Set(Object.values(r.trace).map(l=>l[0].hash)).size,4);
 return r;
}

async function recordedMix(page,withMix){
 await page.waitForFunction(()=>{const s=window.__JUN_CORE?.sfx;return s?.ctx?.state==='running'&&!!s.activeCustomBgm;},null,{timeout:6500});
 const proof=await page.evaluate(async withMix=>{
  const core=window.__JUN_CORE,s=core.sfx,C=s.ctx;
  const api=window.__JUN_CABINET_VOICE;
  const v=api.create({core,volume:.49}),id='RK087-C';
  const pause=ms=>new Promise(r=>setTimeout(r,ms));
  const wait=async f=>{const start=performance.now();while(!f()){if(performance.now()-start>2500)throw Error('Web voice wait');await pause(16);}};
  const original=AudioBufferSourceNode.prototype.start,links=new WeakMap(),connect=AudioNode.prototype.connect;
  const sources=[];
  AudioNode.prototype.connect=function(node,...rest){links.set(this,node);return connect.call(this,node,...rest);};
  AudioBufferSourceNode.prototype.start=function(...args){
   const result=original.apply(this,args);
   const b=this.buffer,g=links.get(this);
   if(b&&g?.gain&&links.get(g)===s.master&&Math.abs(g.gain.value-.49)<.001){
    let h=2166136261;const a=b.getChannelData(0),raw=new Uint32Array(a.buffer,a.byteOffset,a.length);
    for(let i=0;i<raw.length;i++)h=Math.imul(h^raw[i],16777619);
    sources.push({rate:b.sampleRate,frames:b.length,mono:b.numberOfChannels,h:h>>>0,voiceGain:g.gain.value,at:args[0]});
   }
   return result;
  };
  try{
   const music=s.activeCustomBgm,title=s.trackId;
   v.prepareStory(id);await wait(()=>v.storyLength(id)>0);
   const before=s.cabinetMusicFocus?.node.gain.value??1;
   const length=v.storyLength(id);
   if(!v.playStoryReady(id))throw Error('Web clip refused');
   await pause(110);const focused=s.cabinetMusicFocus?.node.gain.value??1;
   await wait(()=>C.currentTime>=sources[0]?.at+length+.255);
   const restored=s.cabinetMusicFocus?.node.gain.value??1;
   return {expected:withMix,id,title,before,focused,restored,sameTrack:s.activeCustomBgm===music,sources,seat:s.seated,owner:s.cabinetDialogueOwner?.actor??null,
    bothPriorApis:typeof __JUN_SHOW_CAST?.drawRushCrossing==='function'&&typeof __JUN_SHOW_CAST?.drawBridgeCoupler==='function'};
  }finally{v.dispose();AudioBufferSourceNode.prototype.start=original;AudioNode.prototype.connect=connect;}
 },withMix);
 a.equal(proof.seat,true);a(proof.sameTrack&&proof.bothPriorApis);a.equal(proof.sources.length,1);a.equal(proof.owner,null);
 a(Math.abs(proof.before-1)<.015&&Math.abs(proof.restored-1)<.015&&Math.abs(proof.focused-(withMix?.630957:1))<.012,JSON.stringify(proof));
 return proof;
}

const log=[],ty={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/monitor'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>lifecycle monitor</title>');return;}
 if(!url.pathname.startsWith(prefix)){res.writeHead(404);res.end();return;}
 const rel=url.pathname.slice(prefix.length)||'index.html',root=phase==='old'?old:next,file=p.resolve(root,rel);
 log.push([phase,rel]);
 if(!file.startsWith(root+p.sep)||!f.existsSync(file)||!f.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':ty[p.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
 f.createReadStream(file).pipe(res);
});
async function observe(page){
 return page.evaluate(async()=>{
  const s=window.__JUN_CORE.getSave(),names=await caches.keys();
  const r=await navigator.serviceWorker.getRegistration('./');
  return {names,active:r?.active?.state??null,waiting:r?.waiting?.state??null,controller:!!navigator.serviceWorker.controller,
   assets:Object.fromEntries(Object.entries(window.__JUN_WEB_ASSETS).map(([k,v])=>[k,Object.keys(v).length])),
   save:{wallet:s.walletYen,credit:s.sandCreditYen,balls:s.balls,clock:s.clockMin,ship:s.ship,state:!!window.__JUN_PACHI_MACHINE,version:s.saveVersion??s.version??null,storedKeys:Object.keys(localStorage).filter(x=>x.includes('dopamine')||x.includes('junchan')).sort()}};
 });
}
async function seat(page,newSave){
 const route=[newSave?'#titleNewGameBtn':'#titleContinueBtn','#wakeUpSkipBtn','#omFallbackMapBtn','.om-index [data-place=locPachinko]','.om-route','.parlor-mach-card[data-no="103"]','#sitMachineBtn'];
 for(const sel of route){
   if(sel==='#wakeUpSkipBtn'&&!newSave&&!await page.locator(sel).isVisible())continue;
   if(sel.startsWith('.parlor-mach-card')&&!await page.locator(sel).isVisible()&&await page.locator('#tabPachiFloor').isVisible())await page.locator('#tabPachiFloor').tap();
   await page.locator(sel).tap({timeout:14000});
 }
}
const processed=state=>[state.wallet,state.credit,state.balls,state.version,state.storedKeys];
const outside=(p,outer)=>outer.filter(n=>!n.startsWith(origin)&&!n.startsWith('blob:')&&!n.startsWith('data:'));
const face=(width,c)=>()=>c.newPage();
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 origin='http://127.0.0.1:'+server.address().port;
 const addr=origin+prefix+'?mode=free';
 const audit=(width,at,data)=>f.appendFileSync(p.join(q,'upgrade-milestones'+suffix+'.ndjson'),JSON.stringify({width,at,data})+'\n');
 f.writeFileSync(p.join(q,'upgrade-milestones'+suffix+'.ndjson'),'');
 const b=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-webgl','--disable-features=BackForwardCache']});
 const trials=[];
 try{
  for(const width of widths){
   phase='old';
   const co=await b.newContext({viewport:{width,height:width===320?568:844},isMobile:true,hasTouch:true});
   const failures=[],net=[],ext=[];
   co.on('request',r=>net.push(r.url()));
   co.on('response',r=>{if(r.status()>=400)failures.push([r.status(),r.url()]);});
   const monitor=page=>page.on('pageerror',e=>ext.push(String(e)));
   const before=await co.newPage();monitor(before);
   await before.goto(addr,{waitUntil:'load'});await before.evaluate(()=>caches.open('unrelated-test-proof'));
   await before.waitForFunction(()=>!!navigator.serviceWorker.controller);await seat(before,true);
   const start=await observe(before);
   const oldCrossing=await crossingProof(before,'parent online',true);
   const parentAudio=await recordedMix(before,false);
   const oldSRI=await integrity(before,old);
   a(start.names.some(x=>x.endsWith(generations.old)));a(!start.names.some(x=>x.endsWith(generations.next)));
   await before.locator('#loanBallsBtn').tap();await before.waitForFunction(n=>window.__JUN_CORE.getSave().balls===n+125,start.save.balls);
   // Leave through the real hall action. This stores a synthetic Free game.
   await before.locator('#pachiFloorBtn').tap();
   await before.locator('.parlor-mach-card[data-no="103"]').waitFor({state:'visible'});
   await before.waitForTimeout(480);
   const saved=await observe(before);
   a.equal(saved.save.wallet,start.save.wallet-1000);a.equal(saved.save.balls,start.save.balls+125);
   phase='next';
   await before.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration('./');await r.update();});
   let waiting=null, waitingStates=[];
   for(let i=0;i<150;i++){
     const reading=await observe(before);
     if(waitingStates.length===0 || JSON.stringify(waitingStates.at(-1))!==JSON.stringify([reading.waiting,reading.names]))
        waitingStates.push([reading.waiting,reading.names]);
     if(reading.waiting==='installed'&&reading.names.some(x=>x.endsWith(generations.old))&&reading.names.some(x=>x.endsWith(generations.next))){
       waiting=reading;break;
     }
     await before.waitForTimeout(100);
   }
   a(waiting,JSON.stringify({kind:'did not observe waiting',width,waitingStates}));
   a.equal(waiting.waiting,'installed');
   // Keep a same-origin page outside the worker scope, as in the
   // independently-tested #165 lifecycle check. Do not let a new in-scope
   // page revive the old active worker while its final client is closing.
   const neutral=await co.newPage();monitor(neutral);
   await neutral.goto(origin+'/monitor',{waitUntil:'load'});
   a.equal(await neutral.evaluate(()=>Boolean(navigator.serviceWorker.controller)),false);
   await before.close();
   let activated=null, phaseStates=[];
   for(let i=0;i<175;i++){
     const read=await neutral.evaluate(async path=>{
       const r=await navigator.serviceWorker.getRegistration(path);
       return {active:r?.active?.state??null,waiting:r?.waiting?.state??null,controller:!!navigator.serviceWorker.controller,names:(await caches.keys()).sort()};
     },prefix);
     if(!phaseStates.length||JSON.stringify(phaseStates.at(-1))!==JSON.stringify(read))phaseStates.push(read);
     if(!read.controller&&read.active==='activated'&&!read.waiting&&!read.names.some(x=>x.endsWith(generations.old))&&read.names.some(x=>x.endsWith(generations.next))){activated=read;break;}
     await neutral.waitForTimeout(200);
   }
   a(activated,JSON.stringify({kind:'new activation (neutral scope)',phaseStates}));
   a(activated.names.includes('unrelated-test-proof'));
   const after=await co.newPage();monitor(after);
   await after.goto(addr,{waitUntil:'load'});
   await after.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
   const transferred=await observe(after);
   a(transferred.controller&&transferred.active==='activated');
   a(transferred.names.some(x=>x.endsWith(generations.next))&&!transferred.names.some(x=>x.endsWith(generations.old)));
   await neutral.close();
   a.deepEqual(processed(saved.save),processed(transferred.save));
   a(transferred.names.includes('unrelated-test-proof'));a.deepEqual(transferred.assets,lookup(next).resourceCounts);
   audit(width,'migration',{waiting,activated,transferred});
   await seat(after,false);
   const main=after.locator('#stageWrap');
   const newSRI=await integrity(after,next);
   const cabinetOnline=await crossingProof(after,'online',true);
   const onlineAudio=await recordedMix(after,true);
   a.equal(await after.evaluate(()=>typeof __JUN_SHOW_CAST.drawBridgeCoupler),'function');
   await a.doesNotReject(async()=>main.screenshot({path:p.join(q,'upgrade-web-'+width+'-103.png'),animations:'disabled'}));
   a(await after.locator('#raikoAuxToggle').isVisible());
   const stage=await main.evaluate(el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height}));
   await after.locator('#speedBtn').tap();
   a.equal((await after.locator('#speedBtn').innerText()).trim(),'3x');
   await after.locator('#shootBtn').tap();await after.waitForFunction(n=>window.__JUN_CORE.getSave().balls<n,transferred.save.balls);
   const played=await observe(after);await after.locator('#pachiFloorBtn').tap();
   await after.locator('.parlor-mach-card[data-no="103"]').waitFor({state:'visible'});
   await after.waitForTimeout(480);
   const persistedAfterPlay=await observe(after);
   audit(width,'online-shot',{played,persistedAfterPlay,cabinetOnline,oldSRI,newSRI});
   await after.close();
   await co.setOffline(true);
   const afterOffline=await co.newPage();monitor(afterOffline);
   await afterOffline.goto(addr,{waitUntil:'load'});
   const offline=await observe(afterOffline);a.deepEqual(offline.assets,transferred.assets);
   a.equal(offline.save.wallet,played.save.wallet);a.equal(offline.save.balls,persistedAfterPlay.save.balls);
   audit(width,'offline-resume',offline);
   await seat(afterOffline,false);await afterOffline.locator('#shootBtn').tap();
   await afterOffline.waitForFunction(n=>window.__JUN_CORE.getSave().balls<n,offline.save.balls);
   const shotOffline=await observe(afterOffline);
   const offlineSRI=await integrity(afterOffline,next);
   const cabinetOffline=await crossingProof(afterOffline,'offline',true);
   const offlineAudio=await recordedMix(afterOffline,true);
   const card=x=>x.sources.map(({at,...v})=>v);
   a.deepEqual(card(parentAudio),card(onlineAudio));a.deepEqual(card(onlineAudio),card(offlineAudio));
   a.deepEqual(oldCrossing.trace,cabinetOnline.trace);
   a.deepEqual(cabinetOnline.canvas,cabinetOffline.canvas);
   a.deepEqual(cabinetOnline.box,cabinetOffline.box);
   a.deepEqual(cabinetOnline.trace,cabinetOffline.trace);
   a.deepEqual(outside(null,net),[]);a.deepEqual(ext,[]);a.deepEqual(failures,[]);
   const row={width,old:start,new:transferred,waiting,waitingStates,activated,phaseStates,played,persistedAfterPlay,offline,shotOffline,oldCrossing,cabinetOnline,cabinetOffline,oldSRI,newSRI,offlineSRI,stage,parentAudio,onlineAudio,offlineAudio,errors:ext,failedHTTP:failures,requests:net.length,serverCount:log.length};
   f.appendFileSync(p.join(q,'upgrade-raw'+suffix+'.ndjson'),JSON.stringify(row)+'\n');trials.push(row);
   await co.close();
  }
 }finally{await b.close();server.closeAllConnections();await new Promise(ok=>server.close(ok));}
 console.log(JSON.stringify({oldOffline:lookup(old).offlineSha256,newOffline:lookup(next).offlineSha256,generations,trials},null,2));
})().catch(e=>{console.error(e.stack);server.closeAllConnections();server.close();process.exitCode=1;});
