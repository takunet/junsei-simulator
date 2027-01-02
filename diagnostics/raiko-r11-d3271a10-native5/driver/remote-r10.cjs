'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),[cfgPath,pin,scope]=process.argv.slice(2);
const scopes=['fixed-390-match3x','fixed-667-match3x','natural-390','natural-667','related'];
A.ok(scopes.includes(scope));const root=path.join(__dirname,'..'),ap=path.join(root,'approval.json');
A.match(pin||'',/^[a-f0-9]{64}$/);A.equal(sha(fs.readFileSync(ap)),pin);
const a=JSON.parse(fs.readFileSync(ap)),cfg=JSON.parse(fs.readFileSync(cfgPath));
A.equal(cfg.baseCommit,a.officialCommit);A.equal(cfg.old.tree,a.officialTree);A.equal(cfg.next.tree,a.productTree);A.equal(a.rawBuildVerified,true);A.equal(a.formalBound,true);A.equal(a.actual4CleanIndependentGO,true);A.equal(a.flavor,'R11');A.deepEqual(a.nativeScope5,scopes);
for(const [n,h]of Object.entries(a.pins))A.equal(sha(fs.readFileSync(path.join(root,n))),h,n);
const {exactBuild,makeHost,open,artifactWriter}=require('./r10-lib.cjs'),F=require('./fixed-r10.cjs'),N=require('./natural-r10.cjs');
(async()=>{
 const builds={old:exactBuild('old',cfg.old),next:exactBuild('next',cfg.next)};
 for(const side of ['old','next']){
  const b=builds[side],p=a.modes[(side==='next'?'new':side)+'-on'];A.equal(b.allow.size,46);A.equal(b.proof.runtimeSHA,p.runtimeSHA);A.equal(b.proof.singleSHA,p.standaloneSHA);A.equal(b.proof.manifestSHA,p.manifestSHA);
  for(const [mode,key]of [['fixedr10','fixed'],['r10observe','natural']]){
   const x=b.qa[mode].proof,y=a.qaProof[side+'-'+key];for(const k of ['qaRuntimeSHA','qaIndexSHA','qaSingleSHA','patchCount'])A.equal(x[k],y[k]);
   A.ok(x.restoreExact&&y.reverseRuntimeSingleAndIndexExact&&x.fixedOnly===y.fixedAPI);
  }
 }
 A.equal(builds.old.engineSHA,builds.next.engineSHA);A.deepEqual(builds.old.manifest.cardPack,builds.next.manifest.cardPack);A.deepEqual(builds.old.manifest.staticFiles,builds.next.manifest.staticFiles);A.deepEqual(builds.old.manifest.resourceCounts,builds.next.manifest.resourceCounts);
 const out=path.resolve(cfg.out);fs.mkdirSync(out,{recursive:false});const W=artifactWriter(out,{max:96*1024*1024,imageMax:32*1024*1024});const host=makeHost(builds);await host.begin();let browser;
 const report={scope:'R11 '+scope+'; native fixed Canvas and unforced natural routes separately',status:'RUNNING',start:new Date().toISOString(),binding:pin,proof:{old:builds.old.proof,next:builds.next.proof},rows:[],failures:[]};
 const persist=()=>A.ok(W.writeReport(report));
 try{
  const {chromium}=require('playwright');browser=await chromium.launch({headless:true,proxy:{server:host.origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});report.fence=await require('./fence.cjs')({origin:host.origin,denied:host.denied,isLocalUrl:host.isLocalUrl})(browser);
  const denied=host.denied.length;persist();
  if(scope==='related'){
   try{report.harborPinballSwitch=await require('./pinball-switch-gate.cjs').run(cfg,a,host,W);A.equal(report.harborPinballSwitch.status,'PINBALL_SWITCHES_PASS');}
   catch(e){report.failures.push({tag:'related-harbor-pinball-switch',error:String(e),stack:e.stack});}persist();
  }
  const m=scope.match(/^fixed-(390|667)-match3x$/),n=scope.match(/^natural-(390|667)$/),width=Number((m||n)?.[1]||390),form=width===390?'web':'single',no=width===390?103:106;
  const cases=m?['old','next'].map(side=>[side,width,form,no,'fixedr10']):n?[['next',width,form,no,'r10observe']]:[['next',390,'web',103,'untouched'],['next',390,'single',106,'untouched'],['next',390,'web',101,'untouched'],['next',667,'single',102,'untouched']];
  const fixed={};
  for(const [side,w,kind,mach,mode]of cases){const tag=[scope,side,w,kind,mach].join('-');let r;
   try{
    r=await open(browser,host,builds,side,mode,kind,w,mach,{seed:true});const cap=async label=>W.save(tag+'-'+label+'.png',await r.page.screenshot(),{image:true});
    if(m){
     const x=await F.run(r,builds[side].engine,W,side,tag);r.assertClean();fixed[side]=x;report.rows.push({tag,status:x.status,sixStories:true,speed:3,dimensions:x.moviePixels,raw:W.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof})});
     if(side==='next'){
      A.ok(fixed.old);const c=await F.compare(r.page,out,fixed.old,fixed.next);A.equal(c.status,'FIXED_NATIVE_R11_SIX_STORIES_PASS');report.matched={...c,raw:W.raw(tag+'-matched',c)};
     }
    }else if(n){
     const x=await N.run(r,builds[side].engine,W,tag,cap);r.assertClean();const audio=x.actual.audio.events;
     report.rows.push({tag,status:x.status,naturalStatus:x.releaseGate,eligibleFrames:x.observed.eligibleFrames,changedFrames:x.observed.changedFrames,liveFrames:x.observed.liveFrames,liveNormalSignalFrames:x.observed.liveNormalSignalFrames,extendedNormalStarts:x.actual.extension?.normalStarts,extensionStopReason:x.actual.extension?.stopReason,causalSummary:x.causalSummary,threeXObservedCount:x.observed.observed3XReceipts.length,actualStoryVoiceStarts:audio.filter(e=>e.kind==='start'&&e.method==='storyVoice').length,actualStoryVoiceEvents:audio.filter(e=>e.method==='storyVoice').length,raw:W.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof})});
    }else if(mach===101||mach===102){
     const x=await require('./other-cabinet.cjs').run(r,builds[side].engine,cap);r.assertClean();A.equal(x.status,'OTHER_CABINET_NATIVE_PASS');report.rows.push({tag,status:x.status,raw:W.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof})});
    }else{
     const x=await require('./related.cjs').run(r,builds[side].engine,kind,cap);r.assertClean();report.rows.push({tag,status:'RELATED_PASS',raw:W.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof})});
    }
   }catch(e){r=r||e.qaContext;const f={tag,error:String(e),stack:e.stack};if(r){
    try{f.lastScreenshot=W.save(tag+'-NG.png',await r.page.screenshot(),{image:true});}catch(s){f.screenshotError=String(s);}
    try{f.partial=W.raw(tag+'-NG',{natural:r.naturalTrace??null,extension:r.naturalExtensionTrace??null,causal:r.r10CausalBeforeReload??await r.page.evaluate(()=>window.__qaR10CauseRaw?.()??null).catch(()=>null),related:r.relatedTrace??null,otherCabinet:r.otherCabinetTrace??null,otherCabinetAudioEvidence:r.otherCabinetAudioEvidence??null,geometry:r.geometry??null,seedProof:r.seedProof??null,title:r.titleProof??null,observer:r.r10BeforeReload??await r.page.evaluate(()=>window.__qaR10Raw?.()??null).catch(()=>null),nativeSlipOracle:r.nativeSlipOracleProof??null,mirrors:await require('./v5.cjs').persisted(r.page).catch(()=>null),pageErrors:r.errors,foreign:r.foreign,blocked:r.blocked});}catch(e){f.partialError=String(e)}
   }report.failures.push(f);}
   finally{await r?.context.close().catch(()=>{});persist();}
  }
  A.equal(host.denied.length,denied);A.ok(!W.capExceeded);
  if(m&&!report.failures.length){A.equal(report.rows.length,2);A.equal(report.matched.status,'FIXED_NATIVE_R11_SIX_STORIES_PASS');}
  const unobserved=!!n&&!report.failures.length&&(!report.rows.length||report.rows.some(row=>row.naturalStatus!=='NATURAL_R11_3X_TRUE_REACH_AND_500MS_SUBTITLE_OBSERVED'||row.threeXObservedCount<1));
  if(n)report.naturalObservationGate=unobserved?'UNOBSERVED_NOT_PASS':report.failures.length?'NG':'OBSERVED';
  if(scope==='related'&&!report.failures.length){A.equal(report.rows.length,4);A.equal(report.harborPinballSwitch.status,'PINBALL_SWITCHES_PASS');}
  report.status=report.failures.length?'NG':unobserved?'NATURAL_R11_UNOBSERVED_NOT_PASS':m?'FIXED_NATIVE_R11_SIX_STORIES_PASS':n?'NATURAL_UI_SAFETY_AND_CAMERA_PASS':'RELATED_R9_GAMES_PASS_M2_SEPARATE';
  report.releaseApproved=false;process.exitCode=report.failures.length?1:unobserved?3:0;
 }catch(e){report.status='NG';report.failures.push({tag:'driver',error:String(e),stack:e.stack});process.exitCode=1;}
 finally{report.end=new Date().toISOString();persist();await browser?.close();host.server.close();}
})().catch(e=>{console.error(String(e));process.exitCode=1});
