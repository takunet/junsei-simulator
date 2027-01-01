'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const {chromium}=require('playwright'),O=require('./audio-origin.cjs'),{verifyTrace}=require('./verify-trace.cjs');
const [cfgPath,pin,scope]=process.argv.slice(2),D=P.resolve(__dirname,'..'),config=JSON.parse(fs.readFileSync(cfgPath)),out=config.out;
const H={mainCommit:'78024da74aea5f40ab760c1ab421b2ca00e4e8bf',oldTree:'e11402fc446db4dedd9d73c774835a838afc6fd7',newTree:'65524a0ca5b2ca3aa60d35a660b79a5449f6833e',oldAssertSHA:'129127d4598cc29ce2b9a8c1fc99f4fbb14616d8398ce2c0246567130f0cacb9',oldDiagnosticRun:53119702926,priorOldNGPreserved:true};
const hex=b=>crypto.createHash('sha256').update(b).digest('hex'),aPath=P.join(D,'approval.json'),ab=fs.readFileSync(aPath),a=JSON.parse(ab);
A.equal(hex(ab),pin);A.ok(a.scope13.includes(scope));A.match(scope,/^audio-(old|next)-(101|102)$/);
A.equal(config.baseCommit,H.mainCommit);A.equal(config.original.tree,H.oldTree);A.equal(config.next.tree,H.newTree);A.equal(config.original.tree,a.officialTree);A.equal(config.old.tree,a.correctedOldTree);A.equal(config.next.tree,a.productTree);A.equal(config.original.runtimeSHA,a.originalRuntimeSHA);A.equal(config.old.runtimeSHA,a.oldRuntimeSHA);A.equal(config.next.runtimeSHA,a.nextRuntimeSHA);A.equal(a.rawBuildVerified,true);A.equal(a.releaseApproved,false);
for(const [n,k] of [['build-receipt.json','receiptSHA'],['final-proof.json','proofSHA']])A.equal(hex(fs.readFileSync(P.join(D,n))),a[k]);
const originalDriver=P.join(D,'driver-original'),req=n=>require(P.join(originalDriver,n));A.equal(hex(fs.readFileSync(P.join(originalDriver,'other-cabinet.cjs'))),H.oldAssertSHA);
const G=req('v5.cjs'),S=req('settlement.cjs'),Other=req('other-cabinet.cjs'),Old=req('r8-lib.cjs'),L=require('../driver/r8-lib.cjs'),{makeHost,open,artifactWriter}=L;
const builds={original:Old.exactBuild('old',config.original),next:L.exactBuild('next',config.next)};
A.equal(builds.original.proof.runtimeSHA,a.originalRuntimeSHA);A.equal(builds.next.proof.runtimeSHA,a.nextRuntimeSHA);A.equal(builds.original.engineSHA,builds.next.engineSHA);A.equal(builds.original.allow.size,46);A.equal(builds.next.allow.size,46);
const host=makeHost(builds),Q=P.resolve(out);fs.mkdirSync(Q,{recursive:false});const W=artifactWriter(Q,{max:64*1024*1024,imageMax:16*1024*1024});
const report={scope,status:'RUNNING',oldGatePreserved:true,start:new Date().toISOString(),binding:H,rows:[],failures:[],oldGatePreserved:true};const update=()=>A.ok(W.writeReport(report));let browser;
(async()=>{
 await host.begin();
 try{
  browser=await chromium.launch({headless:true,proxy:{server:host.origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
  report.fence=await req('fence.cjs')({origin:host.origin,denied:host.denied,isLocalUrl:host.isLocalUrl})(browser);const deniedBefore=host.denied.length;update();
  const proxy={newContext:async options=>{const c=await browser.newContext(options);await c.addInitScript(O.installAudioOrigin);return c}};
  const m=scope.match(/^audio-(old|next)-(101|102)$/),machine=Number(m[2]);const cases=[[m[1]==='old'?'original':'next',machine===101?390:667,machine===101?'web':'single',machine]];
  for(const [side,width,form,no]of cases){
   const tag=[side,width,form,no].join('-'),row={tag,side,width,form,no,start:new Date().toISOString(),oldRoute:'UNEXECUTED',captures:[],traces:[]};let r,raw,oldError=null;
   try{
    r=await open(proxy,host,builds,side,'untouched',form,width,no,{seed:true});const p=r.page,E=builds[side].engine;
    A.equal(await p.evaluate(()=>window.__qaExitOrigin.installSfx()),true);await p.evaluate(()=>window.__qaExitOrigin.mark('seated-before-original-other-cabinet'));
    let preReload=null,preReloadBody=null;
    const capture=async label=>{const s=await p.screenshot(),file=W.save(tag+'-'+label+'.png',s,{image:true});row.captures.push(file);return file};
    const snapshot=async label=>{const s=await p.evaluate(()=>({newTrace:window.__qaExitOrigin?.snapshot(),oldTrace:window.__qaAudio?.()??null}));A.ok(s.newTrace,'observer lost');return {...s,label}};
    const click=r.click.bind(r);r.click=async sel=>{await p.evaluate(sel=>window.__qaExitOrigin.mark('before:'+sel),sel);const ret=await click(sel);await p.evaluate(sel=>window.__qaExitOrigin.mark('after:'+sel),sel);return ret};
    const realReload=p.reload.bind(p);p.reload=async(...args)=>{preReload=await snapshot('before-original-actual-reload');preReloadBody=await G.snap(p);row.traces.push(preReload);return realReload(...args)};
    // Original code (including every existing assertion) remains byte-identical.
    try{row.original=await Other.run(r,E,capture);row.oldRoute='PASS';}
    catch(e){oldError=e;row.oldRoute='NG';row.originalError={message:String(e),stack:e.stack};}
    if(oldError){
     const s=await snapshot('original-route-NG');row.traces.push(s);
     row.captures.push(W.save(tag+'-original-NG.png',await p.screenshot(),{image:true}));
     // If the original later sound assertion failed, continue independent
     // read-only proof + real reload ONLY after the actual street and strong
     // full V5 mirror evidence. Original remains NG, even if this passes.
     let street=await p.evaluate(()=>window.__JUN_CORE?.sfx?.seated===false&&!document.querySelector('#rpgSubView.open'));
     const audioFailure=/non-Raiko audio started after exit|non-Raiko source still active|finalAudio\.events/.test(String(oldError));
     if(!street&&audioFailure&&await p.locator('#subViewBackBtn').isVisible()&&await p.evaluate(()=>window.__JUN_CORE?.sfx?.seated===false)){
       // Complete the same trusted town navigation as a diagnostic complement
       // after the original assertion has already failed; never amend its result.
       await r.click('#subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'hidden'});
       const t=S.createTrace(no);let stable=null,stableAt=0,head=null,final=null,deadline=Date.now()+45000;
       while(Date.now()<=deadline){const q=await S.checkpoint(p,t,'origin-complement-street-readonly');if(S.ready(q)){const text=G.canonical(q.after.body);if(stable!==text){stable=text;stableAt=Date.now();head=q.mirrors.local}else if(Date.now()-stableAt>=4500&&q.mirrors.local!==head){final=q;break}}else{stable=null;stableAt=0;head=null}await p.waitForTimeout(250)}
       A.ok(final,'separate street complement did not settle');row.complementTrace=t;street=true;
     }
     if(street&&s.newTrace.events.some(e=>e.kind==='trusted-click'&&e.trusted&&e.target==='pachiFloorBtn')){
       const before=await G.snap(p);A.ok(E.validate(before));row.independentBeforeReload=await G.strictSave(p,'origin-street-readonly-complement',before,r.inert);row.streetClock=before.clockMin;
       preReload=await snapshot('before-independent-complement-reload');row.traces.push(preReload);await realReload({waitUntil:'domcontentloaded'});await p.locator('#titleContinueBtn').waitFor({state:'visible'});const after=await G.snap(p);A.deepEqual(after,S.expectedReload(before));row.independentReload=await G.strictSave(p,'origin-street-complement-reload',after,r.inert);
     }else row.independentReload={status:'NOT_AT_REAL_STREET_NO_FORCED_NAVIGATION'};
    }
    const snap=await snapshot('final-document');row.traces.push(snap);r.assertClean();
    row.seedProof=r.seedProof;row.titleProof=r.titleProof;row.otherCabinetTrace=r.otherCabinetTrace??null;
    const mainTrace=preReload??row.traces[0];A.ok(mainTrace?.newTrace?.events?.length);A.equal(mainTrace.newTrace.overflow,false);A.deepEqual(mainTrace.newTrace.errors,[]);
    row.analysis=O.analyze(mainTrace.newTrace,mainTrace.oldTrace);
    row.traceVerification=verifyTrace(row,mainTrace);A.ok(row.traceVerification.complete,'original source/markers/end evidence incomplete');
    row.diagnosticStatus='COMPLETE';
    if(side==='original'){
     row.scopeResult=row.oldRoute==='NG'?'HISTORICAL_CABINET_NG_REOBSERVED':'HISTORICAL_CABINET_NG_UNOBSERVED';
     if(row.oldRoute==='NG'){A.ok(/finalAudio\.events|non-Raiko audio started after exit|non-Raiko source still active/.test(String(oldError)),'unrelated old failure');A.ok(row.analysis.postExit.some(z=>z.classification.explicitCabinet),'old NG without corroborated origin')}
    }else{
     A.equal(row.oldRoute,'PASS','corrected product original strict fixture must pass');
     A.equal(row.analysis.postExitCount,0,'corrected product still started native source in BGM-off cabinet-to-town route');
     A.equal(row.traceVerification.legacyPost,0,'corrected product retained original native cabinet leak');
     row.positive=await positive(r,E,G,capture,row);r.assertClean();row.scopeResult='CORRECTED_CABINET_ZERO_AND_OTHER_AUDIO_HEALTHY';
    }
    row.end=new Date().toISOString();
   }catch(e){row.diagnosticStatus='INCOMPLETE';row.diagnosticError={error:String(e),stack:e.stack};report.failures.push({tag,error:String(e)});try{if(r){row.emergency=await r.page.evaluate(()=>({trace:window.__qaExitOrigin?.snapshot(),old:window.__qaAudio?.()??null}));row.captures.push(W.save(tag+'-diagnostic-NG.png',await r.page.screenshot(),{image:true}));}}catch(x){row.emergencyError=String(x)}}
   finally{raw=W.raw(tag,row);report.rows.push({tag,oldRoute:row.oldRoute,diagnosticStatus:row.diagnosticStatus,originalError:row.originalError??null,begin:row.start,end:row.end??new Date().toISOString(),traceVerification:row.traceVerification??null,scopeResult:row.scopeResult??null,positive:row.positive?{streetMusic:true,freeGameAudio:true}:null,afterExitSources:row.analysis?.postExit.map(x=>({id:x.id,tag:x.tag,region:x.region,at:x.at,method:x.source.chain.map(y=>y.method),stack:x.source.stack,decodeStack:x.source.decodeStack,category:x.classification.label,oldDetector:x.legacyCorrespondences.length,ended:x.end.map(y=>[y.kind,y.at])}))??null,raw});await r?.context.close().catch(()=>{});update()}
  }
  A.equal(host.denied.length,deniedBefore);A.ok(!W.capExceeded);A.equal(report.rows.length,1);
  report.externalBeyondFence=host.denied.length-deniedBefore;report.end=new Date().toISOString();report.instrumentation=report.failures.length?'INCOMPLETE':'COMPLETE';
  report.releaseGate='NOT APPROVED; original #375/#377 and all prior NG retained';report.status=report.failures.length?'NG':m[1]==='old'?'ORIGINAL_CONTROL_COMPLETE_HISTORICAL_NG_RETAINED':'CORRECTED_NATIVE_AUDIO_PASS';report.evidenceComplete=!report.failures.length;
  update();console.log('R9_AUDIO_ORIGIN_DIAGNOSTIC',JSON.stringify({instrumentation:report.instrumentation,rows:report.rows.map(x=>[x.tag,x.oldRoute,x.diagnosticStatus,x.afterExitSources?.length]),external:report.externalBeyondFence}));
  if(report.failures.length)process.exitCode=1;
 }finally{await browser?.close();await new Promise(r=>host.server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});


async function positive(r,E,G,capture,row){
 const p=r.page,proof=row.positivePartial={start:new Date().toISOString(),phase:'after-original-exact-reload',navigation:[]};
 // This is a real reload of a non-cabinet street. The product initializes
 // sfx.seated on entering a cabinet; after this reload it is undefined, not
 // false. A missing machine + not seated + actual street/pin DOM are required,
 // without changing the original strict false/zero exit gate.
 const state=async()=>p.evaluate(()=>({seat:typeof window.__JUN_CORE?.sfx?.seated==='boolean'?window.__JUN_CORE.sfx.seated:null,machine:window.__JUN_PACHI_MACHINE?.no??null,street:!document.querySelector('#rpgSubView.open')&&!!document.querySelector('#rpgShell:not(.hidden)'),sub:!!document.querySelector('#rpgSubView.open'),menu:!!document.querySelector('#hamburgerBackdrop.open'),drawer:!!document.querySelector('#drawerBackdrop.open')}));
 const step=async(label)=>{const v=await state();proof.phase=label;proof.navigation.push({label,...v});return v};
 const initial=await G.snap(p);proof.startFinance={wallet:initial.walletYen,bank:initial.lifeSavings,account:E.validate(initial)};
 A.equal(await p.evaluate(()=>window.__qaExitOrigin.installSfx()),true);
 await r.click('#titleContinueBtn');
 for(const id of ['wakeUpStartBtn','morningRiseBtn','leaveRoomToTownBtn'])if(await p.locator('#'+id).isVisible())await r.click('#'+id);
 if(await p.locator('#rpgSubView.open').isVisible())await r.click('#subViewBackBtn');
 await p.locator('#hamburgerOpenBtn').waitFor({state:'visible'});
 const street=await step('actual-street-after-continue');A.equal(street.machine,null);A.notEqual(street.seat,true);A.equal(street.street,true);A.equal(street.menu,false);
 // navSave is physically nested in the closed hamburger. Open through the
 // same trusted visible button that the real player uses; no force/DOM writes.
 await r.click('#hamburgerOpenBtn');await p.locator('#hamburgerBackdrop.open').waitFor({state:'visible'});
 A.equal((await step('actual-menu-open')).menu,true);await r.click('#navSaveBtn');
 await p.locator('#drawerBackdrop.open').waitFor({state:'visible'});await p.locator('#cfgBgmBtn').waitFor({state:'visible'});
 const settings=await step('actual-settings-visible');A.equal(settings.menu,false);A.equal(settings.drawer,true);
 if(!(await G.snap(p)).settings.bgm)await r.click('#cfgBgmBtn');
 A.equal((await G.snap(p)).settings.bgm,true);A.equal((await G.snap(p)).settings.sound,true);
 await r.click('#drawerCloseBtn');await p.locator('#drawerBackdrop.open').waitFor({state:'hidden'});
 await r.click('#navWarpBtn');await p.locator('#hamburgerBackdrop.open').waitFor({state:'visible'});await r.click('#locCenter');await p.locator('#gcMedals').waitFor({state:'visible'});
 if(await p.locator('.soft-guide[data-guide="center"][open] summary').isVisible())await r.click('.soft-guide[data-guide="center"][open] summary');
 const before=await G.snap(p);A.deepEqual(E.validate(before),E.validate(initial));A.equal(before.walletYen,initial.walletYen);
 await r.click('#gcPinOpen');await p.locator('#pinCanvas').waitFor({state:'visible'});
 const pin=await step('actual-free-pin-ready');A.equal(pin.machine,null);A.notEqual(pin.seat,true);A.equal(pin.sub,true);
 const at=await p.evaluate(()=>{window.__qaExitOrigin.mark('positive-free-pin-before-launch');return performance.now()});
 await r.click('#pinLaunch');await p.locator('#pinLaunch:disabled').waitFor({state:'visible'});
 // Actual hit() native oscillator and real free-pin subview. Null seat after
 // verified reload is valid only with no assigned cabinet and the actual UI.
 await p.waitForFunction(t=>window.__qaExitOrigin.snapshot().events.some(e=>e.kind==='start'&&e.tag==='oscillator'&&e.at>=t&&e.route.seated!==true&&e.route.machine===null&&e.route.subOpen&&/(?:\bhit\b|\blaunch\b|harborPin)/i.test(e.stack)),at,{timeout:8000});
 proof.pinLaunchAt=at;proof.phase='native-pin-oscillator-observed';
 await r.click('#pinPause');await p.locator('#harborPin[data-paused="true"]').waitFor({state:'visible'});
 const pinIds=await p.evaluate(t=>window.__qaExitOrigin.snapshot().events.filter(e=>e.kind==='start'&&e.tag==='oscillator'&&e.at>=t&&e.route.seated!==true&&e.route.machine===null&&e.route.subOpen&&/(?:\bhit\b|\blaunch\b|harborPin)/i.test(e.stack)).map(e=>e.id),at);
 A.ok(pinIds.length>0);await p.waitForFunction(ids=>{const events=window.__qaExitOrigin.snapshot().events;return ids.every(id=>events.some(e=>e.id===id&&e.kind==='ended')&&events.some(e=>e.id===id&&(e.kind==='disconnect'||e.kind==='stop')))},pinIds,{timeout:8000});
 proof.pinIds=pinIds;await capture('positive-free-pin');await r.click('#pinBack');await p.locator('#pinCanvas').waitFor({state:'hidden'});
 A.deepEqual(await G.snap(p),before);const townAt=await p.evaluate(()=>{window.__qaExitOrigin.mark('positive-before-return-to-town');return performance.now()});
 await r.click('#subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'hidden'});
 const returned=await step('actual-street-return');A.equal(returned.machine,null);A.notEqual(returned.seat,true);A.equal(returned.street,true);
 await p.waitForFunction(t=>{const q=window.__qaExitOrigin.snapshot().events;return q.some(e=>e.at>=t&&e.kind==='sfx-call'&&e.method==='playSceneBgm'&&/^town_(day|night)$/.test(e.first?.[0]||''))&&q.some(e=>e.at>=t&&e.kind==='start'&&e.route.seated!==true&&e.route.machine===null&&!e.route.subOpen&&/(?:stepFn|score|scene|startArrangement)/i.test(e.stack));},townAt,{timeout:15000});
 proof.townReturnAt=townAt;proof.phase='native-town-audio-observed';await capture('positive-town-bgm-on');
 const end=await G.snap(p);A.deepEqual(E.validate(end),E.validate(initial));A.equal(end.walletYen,initial.walletYen);A.equal(end.lifeSavings,initial.lifeSavings);
 // Actual UI mute provides a positive stop/end boundary and restores the
 // original BGM flag. Never use programmatic scene/music calls or timers.
 await r.click('#hamburgerOpenBtn');await p.locator('#hamburgerBackdrop.open').waitFor({state:'visible'});await r.click('#navSaveBtn');await p.locator('#cfgBgmBtn').waitFor({state:'visible'});
 // The previous tap-intent timer preceded the actual landscape click by
 // 299 ms, so it could include legitimate pre-click music. Observe the
 // trusted click on this real control itself; capture runs before its normal
 // product handler, then confirm the setting actually became false.
 const muteIntentAt=await p.evaluate(()=>{
  window.__qaExitOrigin.mark('positive-before-town-bgm-off');
  const events=[],listener=e=>{const target=e.target?.closest?.('#cfgBgmBtn');if(target)events.push({at:performance.now(),eventTimeStamp:e.timeStamp,trusted:e.isTrusted,target:target.id,bgmBefore:window.__JUN_CORE.getSave().settings.bgm,activeBefore:target.classList.contains('active')})};
  document.addEventListener('click',listener,true);window.__qaNativeMuteClick={events,listener};return performance.now();
 });
 await r.click('#cfgBgmBtn');
 const muteProof=await p.evaluate(()=>{const q=window.__qaNativeMuteClick,events=q.events.slice();document.removeEventListener('click',q.listener,true);delete window.__qaNativeMuteClick;return {events,afterReadAt:performance.now(),bgmAfter:window.__JUN_CORE.getSave().settings.bgm,activeAfter:document.querySelector('#cfgBgmBtn')?.classList.contains('active')}});
 proof.muteIntentAt=muteIntentAt;proof.actualMuteClick=muteProof;
 A.equal(muteProof.events.length,1,'one actual BGM toggle click');const click=muteProof.events[0];A.equal(click.target,'cfgBgmBtn');A.equal(click.trusted,true);A.equal(click.bgmBefore,true);A.equal(click.activeBefore,true);A.equal(muteProof.bgmAfter,false);
 A.ok(Number.isFinite(click.at)&&click.at>=muteIntentAt&&muteProof.afterReadAt>=click.at);const muteAt=click.at;proof.muteAt=muteAt;
 A.equal((await G.snap(p)).settings.bgm,false);A.equal((await G.snap(p)).settings.sound,true);
 await r.click('#drawerCloseBtn');await p.locator('#drawerBackdrop.open').waitFor({state:'hidden'});
 const townIds=await p.evaluate(({from,to})=>window.__qaExitOrigin.snapshot().events.filter(e=>e.kind==='start'&&e.at>=from&&e.at<to&&e.route.seated!==true&&e.route.machine===null&&!e.route.subOpen&&/(?:stepFn|score|scene|startArrangement)/i.test(e.stack)).map(e=>e.id),{from:townAt,to:muteAt});
 proof.townIds=townIds;A.ok(townIds.length>0);await p.waitForFunction(ids=>{const q=window.__qaExitOrigin.snapshot().events;return ids.every(id=>q.some(e=>e.id===id&&e.kind==='ended'))},townIds,{timeout:15000});
 await p.waitForTimeout(600);
 const trace=await p.evaluate(()=>window.__qaExitOrigin.snapshot());proof.trace=trace;A.equal(trace.overflow,false);A.deepEqual(trace.errors,[]);
 // No grace window. Every real scene start at/after the trusted click fails.
 A.ok(!trace.events.some(e=>e.kind==='start'&&e.at>=muteAt&&e.route.machine===null&&!e.route.subOpen&&/(?:stepFn|score|scene|startArrangement)/i.test(e.stack)),'town BGM still started at/after actual trusted UI disable click');
 proof.streetMusic=true;proof.freeGameAudio=true;
 const saved=await G.snap(p);A.deepEqual(E.validate(saved),E.validate(initial));A.equal(saved.walletYen,initial.walletYen);A.equal(saved.lifeSavings,initial.lifeSavings);A.deepEqual(saved.settings,initial.settings);
 proof.saved=await G.strictSave(p,'positive-audio-post-street',saved,r.inert);proof.phase='actual-eight-mirror-save';
 await p.reload({waitUntil:'domcontentloaded'});await p.locator('#titleContinueBtn').waitFor({state:'visible'});const after=await G.snap(p);A.deepEqual(after,S.expectedReload(saved));
 proof.reloaded=await G.strictSave(p,'positive-audio-reload-exact',after,r.inert);proof.phase='complete';proof.end=new Date().toISOString();return proof
}
