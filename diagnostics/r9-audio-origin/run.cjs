'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const {chromium}=require('playwright'),O=require('./audio-origin.cjs'),{verifyTrace}=require('./verify-trace.cjs');
const [original,cfgPath,out]=process.argv.slice(2),root=P.resolve(original),config=JSON.parse(fs.readFileSync(cfgPath));
const originalDriver=P.join(root,'diagnostics/raiko-r9-actual/driver'),req=n=>require(P.join(originalDriver,n)),H=require('./binding.json');
const G=req('v5.cjs'),S=req('settlement.cjs'),Other=req('other-cabinet.cjs'),{exactBuild,makeHost,open,artifactWriter}=req('r8-lib.cjs');
const a=JSON.parse(fs.readFileSync(P.join(root,'diagnostics/raiko-r9-actual/approval.json'))),hex=b=>crypto.createHash('sha256').update(b).digest('hex'),git=(...args)=>cp.execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
A.equal(git('rev-parse','HEAD'),H.originalDiagHead);A.equal(git('rev-parse','HEAD^{tree}'),H.originalDiagTree);A.equal(hex(fs.readFileSync(P.join(originalDriver,'other-cabinet.cjs'))),H.oldAssertSHA);
A.equal(config.baseCommit,H.mainCommit);A.equal(config.old.tree,H.oldTree);A.equal(config.next.tree,H.newTree);A.equal(config.old.runtimeSHA,H.runtimeSHA);A.equal(config.next.runtimeSHA,H.runtimeSHA);A.equal(a.officialCommit,H.mainCommit);A.equal(a.productTree,H.newTree);A.equal(a.rawBuildVerified,true);
const builds={old:exactBuild('old',config.old),next:exactBuild('next',config.next)};
A.equal(builds.old.proof.runtimeSHA,builds.next.proof.runtimeSHA);A.equal(builds.old.engineSHA,builds.next.engineSHA);
const host=makeHost(builds),Q=P.resolve(out);fs.mkdirSync(Q,{recursive:false});const W=artifactWriter(Q,{max:64*1024*1024,imageMax:16*1024*1024});
const report={status:'diagnostic-only; original pass/fail never overridden',start:new Date().toISOString(),binding:H,rows:[],failures:[],oldGatePreserved:true};const update=()=>A.ok(W.writeReport(report));let browser;
(async()=>{
 await host.begin();
 try{
  browser=await chromium.launch({headless:true,proxy:{server:host.origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
  report.fence=await req('fence.cjs')({origin:host.origin,denied:host.denied,isLocalUrl:host.isLocalUrl})(browser);const deniedBefore=host.denied.length;update();
  const proxy={newContext:async options=>{const c=await browser.newContext(options);await c.addInitScript(O.installAudioOrigin);return c}};
  const cases=[['old',390,'web',101],['next',390,'web',101],['old',667,'single',102],['next',667,'single',102]];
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
    row.diagnosticStatus='COMPLETE';row.end=new Date().toISOString();
   }catch(e){row.diagnosticStatus='INCOMPLETE';row.diagnosticError={error:String(e),stack:e.stack};report.failures.push({tag,error:String(e)});try{if(r){row.emergency=await r.page.evaluate(()=>({trace:window.__qaExitOrigin?.snapshot(),old:window.__qaAudio?.()??null}));row.captures.push(W.save(tag+'-diagnostic-NG.png',await r.page.screenshot(),{image:true}));}}catch(x){row.emergencyError=String(x)}}
   finally{raw=W.raw(tag,row);report.rows.push({tag,oldRoute:row.oldRoute,diagnosticStatus:row.diagnosticStatus,originalError:row.originalError??null,begin:row.start,end:row.end??new Date().toISOString(),traceVerification:row.traceVerification??null,afterExitSources:row.analysis?.postExit.map(x=>({id:x.id,tag:x.tag,region:x.region,at:x.at,method:x.source.chain.map(y=>y.method),stack:x.source.stack,decodeStack:x.source.decodeStack,category:x.classification.label,oldDetector:x.legacyCorrespondences.length,ended:x.end.map(y=>[y.kind,y.at])}))??null,raw});await r?.context.close().catch(()=>{});update()}
  }
  A.equal(host.denied.length,deniedBefore);A.ok(!W.capExceeded);A.equal(report.rows.length,4);
  report.externalBeyondFence=host.denied.length-deniedBefore;report.end=new Date().toISOString();report.instrumentation=report.failures.length?'INCOMPLETE':'COMPLETE';
  report.releaseGate='NOT APPROVED; original 101/102 failures retained; diagnostic investigation only';
  update();console.log('R9_AUDIO_ORIGIN_DIAGNOSTIC',JSON.stringify({instrumentation:report.instrumentation,rows:report.rows.map(x=>[x.tag,x.oldRoute,x.diagnosticStatus,x.afterExitSources?.length]),external:report.externalBeyondFence}));
  if(report.failures.length)process.exitCode=1;
 }finally{await browser?.close();await new Promise(r=>host.server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
