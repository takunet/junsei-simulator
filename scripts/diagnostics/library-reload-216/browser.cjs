'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),http=require('http'),crypto=require('crypto'),{chromium}=require('playwright');
const {closeOrigin,tcpReceipt,reopenOrigin,createNetworkProbe,evaluateNetworkProof}=require('./network-probe.cjs');
const root=__dirname,q=path.resolve(process.env.DIAGNOSTIC_QA_DIR||''),side=process.argv[2],form=process.argv[3],w=Number(process.argv[4]),other=JSON.parse(fs.readFileSync(path.join(root,'fixture.json'),'utf8'));
assert(['base','next'].includes(side)&&form==='web'&&[390,1365].includes(w));assert(process.env.DIAGNOSTIC_QA_DIR&&process.env.DIAGNOSTIC_WEB_DIR);fs.mkdirSync(q,{recursive:true});
const fk='junchan_gamble_rpg_v7::free_life_v1',sk='junchan_gamble_rpg_v7';
const free={version:5,gameMode:'free',day:8,walletYen:14650,rpg:{career:'student',credits:48,hp:93,timeSlot:1,prologueSeen:true,diary:['以前の日記']},settings:{sound:false,bgm:false,flashLevel:w===320?'mild':'max'}};
const story={version:5,day:17,walletYen:123456,rpg:{career:'student',credits:43,hp:77,timeSlot:0,prologueSeen:true}};
const pre='/junsei-simulator/',web=path.resolve(process.env.DIAGNOSTIC_WEB_DIR),manifest=JSON.parse(fs.readFileSync(path.join(web,'web-manifest.json'),'utf8')),allow=new Set([...Object.keys(manifest.generated),...Object.keys(manifest.staticFiles),'web-manifest.json']);assert.equal(allow.size,44);const probe=createNetworkProbe(pre);
const server=http.createServer((req,res)=>{probe.observe(req);if(probe.handle(req,res))return;const u=new URL(req.url,'http://localhost'),name=u.pathname.slice(pre.length)||'index.html',f=path.resolve(web,name);if(!u.pathname.startsWith(pre)||!allow.has(name)||!f.startsWith(web+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',({'html':'text/html; charset=utf-8','js':'application/javascript','json':'application/json','png':'image/png','webmanifest':'application/manifest+json'})[f.split('.').at(-1)]||'application/octet-stream');fs.createReadStream(f).pipe(res);});
const norm=x=>{let a=typeof x==='string'?JSON.parse(x):structuredClone(x);delete a.lastSavedAt;return a;},tag=[side,form,w].join('-'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 let origin='http://localhost'+pre;const errors=[],foreign=[],states={},store={},frames={},sizes=[],cachePolls=[],network={probePath:probe.probePath,legacyNavigatorPassed:null,proven:false};
 if(form==='web'){await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port+pre;}
 const b=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
 const ctx=await b.newContext({viewport:{width:w,height:w===320?568:w===390?844:920},hasTouch:w<600,reducedMotion:w===320?'reduce':'no-preference',offline:form==='single'}),p=await ctx.newPage();p.setDefaultTimeout(90000);
 // Observation only: no GC, no BFCache change, no extra product or network actions.
 const trace=path.join(q,tag+'-navigation.jsonl'),record=(event,fields={})=>fs.appendFileSync(trace,JSON.stringify({at:new Date().toISOString(),event,freeRAM:require('node:os').freemem(),...fields})+'\n');
 record('browser-ready',{chromium:b.version(),playwright:require('playwright/package.json').version,node:process.version,totalRAM:require('node:os').totalmem(),cpuCount:require('node:os').cpus().length});
 p.on('request',r=>record('request',{url:r.url(),resource:r.resourceType(),navigation:r.isNavigationRequest()}));
 p.on('response',r=>record('response',{url:r.url(),status:r.status(),fromSW:r.fromServiceWorker()}));
 p.on('requestfinished',r=>record('finished',{url:r.url(),timing:r.timing()}));
 p.on('requestfailed',r=>record('failed',{url:r.url(),failure:r.failure()}));
 p.on('domcontentloaded',()=>record('DOMcontentLoaded',{url:p.url()}));p.on('crash',()=>record('page-crashed',{url:p.url()}));
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))foreign.push(r.url());});
 try{
  await p.addInitScript(({fk,sk,free,story})=>{if(!sessionStorage.getItem('__seatFixture')){if(!localStorage.getItem(fk))localStorage.setItem(fk,JSON.stringify(free));if(!localStorage.getItem(sk))localStorage.setItem(sk,JSON.stringify(story));sessionStorage.setItem('__seatFixture','1');}const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/i.test(t)?null:get.call(this,t,...a);};Math.random=()=>.9868;},{fk,sk,free,story});
  const l=id=>p.locator('#'+id),hit=id=>w<600?l(id).tap():l(id).click(),go=async(...ids)=>{for(const i of ids)await hit(i);};
  const heading=txt=>l('campusLibraryHeading').filter({hasText:txt}).waitFor({state:'visible'});
  const load=async suffix=>{const res=await p.goto(origin+suffix,{waitUntil:'domcontentloaded'});assert(res.ok());await p.waitForFunction(()=>!!window.__JUN_CORE);await go('titleContinueBtn');for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await l(id).isVisible())await hit(id);if(await p.locator('#rpgSubView.open').count())await hit('subViewBackBtn');return res;};
  const readIDB=name=>p.evaluate(async name=>{if(!(await indexedDB.databases()).some(x=>x.name===name))return null;return new Promise((resolve,reject)=>{const o=indexedDB.open(name);o.onerror=()=>reject(o.error);o.onupgradeneeded=()=>{o.transaction.abort();reject(Error('unexpected DB create'));};o.onsuccess=()=>{const d=o.result,tx=d.transaction(name==='JunchanAutoSaveDB'?'saves':'runs'),s=tx.objectStore(name==='JunchanAutoSaveDB'?'saves':'runs'),k=s.getAllKeys(),v=s.getAll();tx.oncomplete=()=>{d.close();resolve(k.result.map((x,i)=>[x,v.result[i]]));};tx.onerror=()=>{d.close();reject(tx.error);};};});},name);
  const inactive=[[sk,JSON.stringify({...story,lastSavedAt:1000})],[sk+'::backup',JSON.stringify({...story,walletYen:123446,lastSavedAt:999})]];
  const seed=()=>p.evaluate(async({other,inactive})=>{localStorage.setItem('junsei.setouchi-card-lab.v1',JSON.stringify(other.card));localStorage.setItem('junsei.setouchi-delivery-demo.v1',other.delivery);sessionStorage.setItem('onomichi.scratch.lab.v1',JSON.stringify(other.scratch));const put=(name,store,values,create)=>new Promise((resolve,reject)=>{const o=indexedDB.open(name,1);o.onerror=()=>reject(o.error);o.onupgradeneeded=()=>{if(!create){o.transaction.abort();reject(Error('unexpected main create'));}else o.result.createObjectStore(store);};o.onsuccess=()=>{const db=o.result,t=db.transaction(store,'readwrite'),st=t.objectStore(store);for(const [k,v]of values)st.put(v,k);t.oncomplete=()=>{db.close();resolve();};t.onerror=()=>{db.close();reject(t.error);};};});await put('JunchanAutoSaveDB','saves',inactive,false);await put('onomichi-periodic-draw-lab-v1','runs',[['harbor-first-practice',other.periodic]],true);await put('junsei.island-market.trade.v1','runs',[['active',other.fxHeld]],true);},{inactive,other});
  const otherExpected={card:JSON.stringify(other.card),delivery:other.delivery,scratch:JSON.stringify(other.scratch),periodic:[['harbor-first-practice',other.periodic]],fx:[['active',other.fxHeld]]};
  const snapshot=async()=>{const base=await p.evaluate(sk=>{const full=JSON.parse(JSON.stringify(__JUN_CORE.getSave()));delete full.lastSavedAt;return {full,story:localStorage.getItem(sk),other:{card:localStorage.getItem('junsei.setouchi-card-lab.v1'),delivery:localStorage.getItem('junsei.setouchi-delivery-demo.v1'),scratch:sessionStorage.getItem('onomichi.scratch.lab.v1')}};},sk);base.other.periodic=await readIDB('onomichi-periodic-draw-lab-v1');base.other.fx=await readIDB('junsei.island-market.trade.v1');return base;};
  const persist=async(x)=>{const t=Date.now()+45000;let rows,ls;do{rows=await readIDB('JunchanAutoSaveDB');ls=await p.evaluate(fk=>localStorage.getItem(fk),fk);if(rows&&ls){try{assert.equal(rows.length,4);assert.deepEqual(rows.filter(z=>z[0]!==fk&&z[0]!==fk+'::backup'),inactive);for(const key of [fk,fk+'::backup'])assert.deepEqual(norm(rows.find(y=>y[0]===key)[1]),x.full);assert.deepEqual(norm(ls),x.full);return {local:norm(ls),raw:rows};}catch{}}await p.waitForTimeout(150);}while(Date.now()<t);throw Error('V5 persistence mismatch '+JSON.stringify({ls,rows}));};
  const capture=async(name,settle=true)=>{if(settle)await p.waitForTimeout(510);const raw=await l('campusLibraryScene').evaluate(c=>c.toDataURL('image/png'));frames[name]={canvasSHA256:sha(Buffer.from(raw.split(',')[1],'base64')),heading:await l('campusLibraryHeading').textContent(),paper:await l('campusLibraryPaper').textContent(),aria:await l('campusLibraryScene').getAttribute('aria-label')};await p.screenshot({path:path.join(q,tag+'-'+name+'.png')});return frames[name];};
  const dimensions=async ids=>{const z=await p.evaluate(ids=>({rows:ids.map(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return {id,x:r.x,y:r.y,right:r.right,w:r.width,h:r.height};}),control:{width:document.getElementById('campusLibraryControls').clientWidth,scroll:document.getElementById('campusLibraryControls').scrollWidth},width:innerWidth}),ids);assert(z.rows.every(x=>x.x>=0&&x.right<=w+1&&x.w>=44&&x.h>=44)&&z.control.scroll<=z.control.width+1,JSON.stringify(z));sizes.push(z);};
  const enter=async()=>{await go('navWarpBtn','locUniv');await l('campusScheduleHeading').waitFor();await go('campusLibraryBtn','campusLibraryEnterBtn');await heading('入退館ゲート');};
  await load('?mode=free');
  await p.waitForFunction(async k=>{if(!(await indexedDB.databases()).some(x=>x.name==='JunchanAutoSaveDB'))return false;return new Promise(resolve=>{const o=indexedDB.open('JunchanAutoSaveDB');o.onerror=()=>resolve(false);o.onsuccess=()=>{const d=o.result,t=d.transaction('saves'),s=t.objectStore('saves'),a=s.getKey(k),b=s.getKey(k+'::backup');t.oncomplete=()=>{d.close();resolve(a.result===k&&b.result===k+'::backup');};};});},fk,{timeout:45000});
  await seed();await enter();const start=states.start=await snapshot();assert.deepEqual(start.other,otherExpected);assert.equal(start.story,JSON.stringify(story));store.start=await persist(start);
  await go('campusLibraryShelfBtn','campusLibraryBook-0');await heading('手元の本');
  assert.equal(await l('campusLibraryCarrelBtn').count(),side==='next'?1:0);
  await dimensions(['campusLibraryDeskBtn',...(side==='next'?['campusLibraryCarrelBtn']:[]),'campusLibraryReshelveBtn','campusLibraryTakeLoanBtn']);
  await go('campusLibraryDeskBtn');await heading('窓辺の閲覧席');assert(await l('campusLibraryPrevBtn').isDisabled());await dimensions(['campusLibraryPrevBtn','campusLibraryNextBtn','campusLibraryReturnBtn']);await capture('window-first');
  await go('campusLibraryNextBtn');await capture('window-page2');await go('campusLibraryReturnBtn','campusLibraryRestoreBtn','campusLibraryBrowseAgainBtn','campusLibraryBook-0');assert.deepEqual(await snapshot(),start);
  await go(side==='next'?'campusLibraryCarrelBtn':'campusLibraryDeskBtn');await heading(side==='next'?'個別閲覧席':'窓辺の閲覧席');
  const seatFirst=await capture('seat-first');assert(seatFirst.paper.includes('1 / 3頁')&&seatFirst.aria===seatFirst.heading);if(side==='next')assert.notEqual(seatFirst.canvasSHA256,frames['window-first'].canvasSHA256);
  await go('campusLibraryNextBtn');const seatPage2=await capture('seat-page2');assert(seatPage2.paper.includes('2 / 3頁'));
  await go('campusLibraryReturnBtn','campusLibraryResumeBtn');await heading(side==='next'?'個別閲覧席':'窓辺の閲覧席');const resume=await capture('seat-resume');assert.equal(resume.canvasSHA256,seatPage2.canvasSHA256);assert.equal(resume.paper,seatPage2.paper);
  await go('campusLibraryNextBtn');assert(await l('campusLibraryNextBtn').isDisabled());await go('campusLibraryPrevBtn');await dimensions(['campusLibraryPrevBtn','campusLibraryNextBtn','campusLibraryReturnBtn']);
  await go('campusLibraryReturnBtn','campusLibraryRestoreBtn','campusLibraryBrowseAgainBtn','campusLibraryBook-1','campusLibraryDeskBtn');await heading('窓辺の閲覧席');assert((await l('campusLibraryPaper').textContent()).includes('坂の町の線描帳'));await capture('other-book-window');
  const read=states.read=await snapshot();assert.deepEqual(read,start);store.read=await persist(read);
  await go('campusLibraryReturnBtn','campusLibraryRestoreBtn','campusLibraryBrowseAgainBtn','campusLibraryBook-1','campusLibraryTakeLoanBtn');await heading('館外貸出の確認');await go('campusLibraryIssueLoanBtn');await heading('貸出票');
  const loan=states.loan=await snapshot(),expected=structuredClone(start);expected.full.rpg.campusLibraryLoan={id:'hillside-sketch',due:11};assert.deepEqual(loan,expected);store.loan=await persist(loan);
  await go('campusLibraryExitBtn');
  if(form==='web'){
   let stable=0,deadline=Date.now()+90000;do{const s=await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration(),k=(await caches.keys()).find(x=>x.startsWith('junsei-web:'));return{controller:navigator.serviceWorker.controller?.state,active:r?.active?.state,count:k?(await(await caches.open(k)).keys()).length:0};});cachePolls.push(s);stable=s.controller==='activated'&&s.active==='activated'&&s.count===40?stable+1:0;if(stable>=2)break;await p.waitForTimeout(150);}while(Date.now()<deadline);assert(stable>=2);network.cache40Before=true;
   // Same-origin probe is not in the committed SW FILES set. Both cache lookup
   // and the out-of-process server receipt distinguish this from SW cache.
   network.online=await probe.measure(p,origin,'online');network.onlineProof=probe.proofOnline(network.online);assert(network.onlineProof,'non-cached online probe must succeed at real server');
   await ctx.setOffline(true);const previous=probe.hitCount();
   network.originOff={stopped:await closeOrigin(server)};network.offlineStartIndex=probe.hitCount();
   network.originOff.requestsDuringShutdown=probe.allHits().slice(previous,network.offlineStartIndex);
   network.originOff.before=await tcpReceipt(network.originOff.stopped.port);assert.equal(network.originOff.before.code,'ECONNREFUSED');network.beforeReload=await probe.measure(p,origin,'offline-before-reload');network.beforeReloadProof=probe.proofOffline(network.beforeReload);
 
  }
  record('before-offline-navigation',{form,w});const resp=await load('?mode=free&restore=1');assert.equal(resp.status(),200);record('after-offline-navigation',{status:resp.status(),fromSW:resp.fromServiceWorker()});network.reloadStatus=resp.status();network.reloadFromSW=resp.fromServiceWorker();
  // Preserve #219's exact legacy expectation as a separate qualification.
  // A mismatch is still a strict failure; continue to collect stronger network
  // evidence and complete the already-existing save/return assertions.
  network.navigatorOnLineAfterReload=await p.evaluate(()=>navigator.onLine);network.legacyNavigatorPassed=network.navigatorOnLineAfterReload===false;
  network.afterReload=await probe.measure(p,origin,'offline-after-reload');network.afterReloadProof=probe.proofOffline(network.afterReload);
  network.cacheAfterReload=await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration(),k=(await caches.keys()).find(x=>x.startsWith('junsei-web:'));return{controller:navigator.serviceWorker.controller?.state,active:r?.active?.state,count:k?(await(await caches.open(k)).keys()).length:0};});network.cache40After=network.cacheAfterReload.controller==='activated'&&network.cacheAfterReload.active==='activated'&&network.cacheAfterReload.count===40;
  if(form==='web')assert(resp.fromServiceWorker());assert.deepEqual(await snapshot(),loan);
  await enter();await go('campusLibraryLoanDeskBtn','campusLibraryBringBackBtn','campusLibraryFinishLoanBtn');await heading('館外返却完了');states.returned=await snapshot();assert.deepEqual(states.returned,start);store.returned=await persist(states.returned);
  await go('campusLibraryAfterLoanBtn','campusLibraryBook-0','campusLibraryDeskBtn');await heading('窓辺の閲覧席');assert((await l('campusLibraryPaper').textContent()).includes('1 / 3頁'));await go('campusLibraryExitBtn');assert.deepEqual(await snapshot(),start);
  assert.deepEqual(errors,[]);assert.deepEqual(foreign,[]);
  network.originOff.after=await tcpReceipt(network.originOff.stopped.port);assert.equal(network.originOff.after.code,'ECONNREFUSED');
  network.offlineEndIndex=probe.hitCount();network.offlineServerHits=network.offlineEndIndex-network.offlineStartIndex;network.offlineServerRequests=probe.allHits().slice(network.offlineStartIndex,network.offlineEndIndex);
  await ctx.close(); // after every player action and IDB comparison, while the fixture remains down
  network.originOff.reopened=await reopenOrigin(server,network.originOff.stopped.port);
  network.health=await probe.health(origin);network.healthProof=probe.proofHealth(network.health);network.proven=evaluateNetworkProof(network);
  // Browser never goes back online during restore/return. Node health is an
  // independent final HTTP receipt and is outside the offline browser interval.
  const strictPassed=network.legacyNavigatorPassed&&network.proven;
  fs.writeFileSync(path.join(q,tag+'.json'),JSON.stringify({tag,states,store,frames,sizes,cachePolls,fromSW:resp.fromServiceWorker(),offline:network.proven,completedUI:true,strictPassed,network,serverHits:probe.allHits(),errors,foreign,at:new Date().toISOString()},null,2));
  console.log('LIBRARY_CARREL_BROWSER_RESULT',tag,'strict='+strictPassed,'verifiedNetworkRestore='+network.proven,'legacyNavigator='+network.legacyNavigatorPassed,states.returned.full.walletYen,states.returned.full.rpg.hp);
  if(!strictPassed)process.exitCode=1;
 }catch(e){console.error(e,errors,foreign);await p.screenshot({path:path.join(q,tag+'-fail.png'),timeout:5000}).catch(()=>{});fs.writeFileSync(path.join(q,tag+'-error.json'),JSON.stringify({states,store,frames,sizes,cachePolls,network,serverHits:probe.allHits(),error:String(e),errors,foreign},null,2));throw e;}
 finally{await ctx.close();await b.close();if(form==='web'&&server.listening){await closeOrigin(server);}}
})().catch(e=>{console.error(e);process.exitCode=1;});
