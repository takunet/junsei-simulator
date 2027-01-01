'use strict';
// Pending binder template: actual approval file is generated only after
// official clean build artifact and independent root approval.
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),[cfgPath,pin,scope]=process.argv.slice(2);
const scopes=['fixed-390-1x','fixed-390-3x','fixed-667-1x','fixed-667-3x','natural-390','natural-667','control-390-3x','control-667-3x','related'];
A.ok(scopes.includes(scope));const approvalPath=path.join(__dirname,'../approval.json');
A.match(pin||'',/^[a-f0-9]{64}$/);A.equal(sha(fs.readFileSync(approvalPath)),pin);const a=JSON.parse(fs.readFileSync(approvalPath)),cfg=JSON.parse(fs.readFileSync(cfgPath));
A.equal(cfg.baseCommit,a.officialCommit);A.equal(cfg.next.tree,a.productTree);A.equal(cfg.old.tree,a.correctedOldTree);A.equal(cfg.original.tree,a.officialTree);A.equal(a.rawBuildVerified,true);
for(const [n,key]of [['build-receipt.json','receiptSHA'],['final-proof.json','proofSHA']])A.equal(sha(fs.readFileSync(path.join(__dirname,'..',n))),a[key]);
const {exactBuild,makeHost,open,artifactWriter}=require('./r8-lib.cjs'),F=require('./fixed-low.cjs'),N=require('./natural-low.cjs');
const Original=require('../driver-original/r8-lib.cjs'),FOriginal=require('../driver-original/fixed-low.cjs');
(async()=>{
 const builds={original:Original.exactBuild('old',cfg.original),old:exactBuild('old',cfg.old),next:exactBuild('next',cfg.next)};A.equal(builds.original.allow.size,46);A.equal(builds.old.allow.size,46);A.equal(builds.next.allow.size,46);
 A.equal(builds.original.proof.runtimeSHA,a.originalRuntimeSHA);A.equal(builds.old.proof.runtimeSHA,a.oldRuntimeSHA);A.equal(builds.next.proof.runtimeSHA,a.nextRuntimeSHA);
 for(const [side,modes] of [['original',['fixedlow']],['old',['fixedlow']],['next',['fixedlow','r8observe']]])for(const mode of modes){
  const proof=builds[side].qa[mode].proof,expected=a.qaProof[side][mode];
  // Pin independent raw runtime and Web index. The single HTML is rebuilt
  // from exact product bytes and manifest on the approved runner; no
  // external audio is fetched by local binder creation. Its reversible
  // observer source and resulting hash are independently recorded in raw.
  for(const k of ['qaRuntimeSHA','qaIndexSHA','restoreExact','patchCount','fixedOnly'])A.equal(proof[k],expected[k]);
  A.match(proof.qaSingleSHA,/^[0-9a-f]{64}$/);A.equal(Object.hasOwn(expected,'qaSingleSHA'),false);
 }
 A.equal(builds.old.engineSHA,builds.next.engineSHA);A.deepEqual(builds.old.manifest.cardPack,builds.next.manifest.cardPack);A.deepEqual(builds.old.manifest.staticFiles,builds.next.manifest.staticFiles);
 const count0=builds.old.manifest.resourceCounts,count1=builds.next.manifest.resourceCounts;A.equal(count0.low,69);A.equal(count1.low,69);A.deepEqual(count0,count1);A.equal(builds.old.proof.runtimeSHA,builds.next.proof.runtimeSHA);
 const out=path.resolve(cfg.out);fs.mkdirSync(out,{recursive:false});const W=artifactWriter(out,{max:96*1024*1024,imageMax:32*1024*1024});const host=makeHost(builds);await host.begin();let browser;
 const report={scope:'R9 '+scope+'; fixed native Canvas differs from actual natural play',status:'RUNNING',start:new Date().toISOString(),binding:pin,proof:{original:builds.original.proof,old:builds.old.proof,next:builds.next.proof},rows:[],failures:[]};const persist=()=>A.ok(W.writeReport(report));
 try{
  const {chromium}=require('playwright');browser=await chromium.launch({headless:true,proxy:{server:host.origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});report.fence=await require('./fence.cjs')({origin:host.origin,denied:host.denied,isLocalUrl:host.isLocalUrl})(browser);const denied=host.denied.length;persist();
  if(scope==='related'){
   try{
    report.harborPinballSwitch=await require('./pinball-switch-gate.cjs').run(cfg,a,host,W);
    if(report.harborPinballSwitch.status!=='PINBALL_SWITCHES_PASS')report.failures.push({tag:'related-harbor-pinball-switch',error:'official switch fixture did not pass; actual raw saved'});
   }catch(e){report.failures.push({tag:'related-harbor-pinball-switch',error:String(e),stack:e.stack});}
   persist();
  }
  const m=scope.match(/^fixed-(390|667)-(1|3)x$/),n=scope.match(/^natural-(390|667)$/),pair=scope.match(/^control-(390|667)-3x$/);
  const cases=m?[['next',+m[1],+m[1]===390?'web':'single',+m[1]===390?103:106,'fixedlow',+m[2]]]:n?[['next',+n[1],+n[1]===390?'web':'single',+n[1]===390?103:106,'r8observe']]:pair?['original','old','next'].map(side=>[side,+pair[1],+pair[1]===390?'web':'single',+pair[1]===390?103:106,'fixedlow',3]):[['next',390,'web',103,'untouched'],['next',390,'single',106,'untouched'],['next',390,'web',101,'untouched'],['next',667,'single',102,'untouched']];
  const matched={};
  for(const [side,width,form,no,mode,speed]of cases){const tag=[scope,side,width,form,no].join('-');let r;
   try{r=await (side==='original'?Original.open:open)(browser,host,builds,side,mode,form,width,no,{seed:true});const capture=async label=>W.save(tag+'-'+label+'.png',await r.page.screenshot(),{image:true});
    if(m||pair){const x=await (side==='original'?FOriginal:F).run(r,builds[side].engine,W,speed,{side:side==='original'?'old':side,tag,perf:!!pair});r.assertClean();report.rows.push({tag,status:x.status,fixed9:true,speed,dimensions:x.moviePixels,raw:W.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof})});
     if(pair){matched[side]=x;if(side==='next'){
       A.ok(matched.original&&matched.old);
       try{const c=await require('./visual-before-after.cjs').compare(r.page,out,matched.original,matched.old);report.originalToCorrectedOld={...c,raw:W.raw(tag+'-original-to-corrected-old',c)};if(c.status!=='ORIGINAL_TO_CORRECTED_OLD_PASS')report.failures.push({tag:tag+'-original-to-corrected-old',error:'first/partial, second interior or measured performance changed unexpectedly'});}
       catch(e){report.failures.push({tag:tag+'-original-to-corrected-old',error:String(e),stack:e.stack});}
       persist();
       try{const c=await require('./pair-r9.cjs').compare(r.page,out,matched.old,matched.next);report.matched={...c,raw:W.raw(tag+'-matched',c)};A.equal(c.performanceResult,'PASS','matched idle performance not qualified or regressed; raw retained');}
       catch(e){report.failures.push({tag:tag+'-corrected-old-to-R9',error:String(e),stack:e.stack});}
       persist();r.assertClean();
     }}
    }
    else if(n){const x=await N.run(r,builds[side].engine,W,tag,capture);r.assertClean();report.rows.push({tag,status:x.status,naturalStatus:x.natural.status,normalStartDenominator:x.natural.normalStartDenominator,paintedLowCount:x.natural.consumedPaintedLow,candidateOffers:x.natural.candidateOffers,nativeSecondEvidence:x.natural.evidenceCount,threeXReadableObserved:x.natural.threeXReadableObserved,raw:W.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof})});}
    else if(no===101||no===102){const x=await require('./other-cabinet.cjs').run(r,builds[side].engine,capture);r.assertClean();report.rows.push({tag,status:x.status,raw:W.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof})});}
    else{const x=await require('./related.cjs').run(r,builds[side].engine,form,capture);r.assertClean();report.rows.push({tag,status:'RELATED_PASS',raw:W.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof})});}
   }catch(e){r=r||e.qaContext;const f={tag,error:String(e),stack:e.stack};if(r){try{f.lastScreenshot=W.save(tag+'-NG.png',await r.page.screenshot(),{image:true});}catch(s){f.screenshotError=String(s);}try{f.partial=W.raw(tag+'-NG',{natural:r.naturalTrace??null,related:r.relatedTrace??null,otherCabinet:r.otherCabinetTrace??null,otherCabinetAudioEvidence:r.otherCabinetAudioEvidence??null,geometry:r.geometry??null,seedProof:r.seedProof??null,title:r.titleProof??null,observer:r.r8BeforeReload??await r.page.evaluate(()=>window.__qaR8Raw?.()??null).catch(()=>null),fixedRows:await r.page.evaluate(()=>window.__qaR8FixedRows??null).catch(()=>null),mirrors:await require('./v5.cjs').persisted(r.page).catch(()=>null),pageErrors:r.errors,foreign:r.foreign,blocked:r.blocked});}catch(e){f.partialError=String(e);}}report.failures.push(f);}
   finally{await r?.context.close().catch(()=>{});persist();}
  }
  A.equal(host.denied.length,denied);A.ok(!W.capExceeded);
  const naturalUnobserved=!!n&&!report.failures.length&&(!report.rows.length||report.rows.some(row=>row.naturalStatus!=='NATURAL_SECOND_CEL_OBSERVED'||row.nativeSecondEvidence<1));
  if(n)report.naturalObservationGate=naturalUnobserved?'UNOBSERVED_NOT_PASS':report.failures.length?'NG':'OBSERVED';
  report.status=report.failures.length?'NG':naturalUnobserved?'NATURAL_SECOND_CEL_UNOBSERVED_NOT_PASS':pair?'NINE_MATCHED_NATIVE_PIXEL_AND_PERF_PASS':m?'FIXED_9_NATIVE_CANVAS_PASS':n?'NATURAL_UI_SAFETY_PASS':'RELATED_PASS';
  report.releaseApproved=false;process.exitCode=report.failures.length?1:naturalUnobserved?3:0;
 }catch(e){report.status='NG';report.failures.push({tag:'driver',error:String(e),stack:e.stack});process.exitCode=1;}
 finally{report.end=new Date().toISOString();persist();await browser?.close();host.server.close();}
})().catch(e=>{console.error(String(e));process.exitCode=1});
