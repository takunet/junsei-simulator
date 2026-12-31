'use strict';
// Never ship this file. Run only in an approved diagnostic job against exact build outputs.
// CLI: node remote-observe.cjs CONFIG PINNED-BINDING-SHA natural|matched-old|matched-next
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),[configFile,pin,scope]=process.argv.slice(2);
A.ok(['natural','natural-rebind','related','freight-fixed'].includes(scope)||/^fixed-(?:[0-9]|10|11)$/.test(scope));
const lockPath=path.join(__dirname,'r6-reviewed-binding.json');A.match(pin||'',/^[a-f0-9]{64}$/);A.equal(sha(fs.readFileSync(lockPath)),pin);
const cfg=JSON.parse(fs.readFileSync(configFile)),lock=JSON.parse(fs.readFileSync(lockPath));
A.equal(cfg.baseCommit,lock.officialMain);A.equal(cfg.baseCommit,'b75c09b5334a4c2f33ac8242a4cec33d93cfbdab');A.equal(lock.officialTree,'b43cc5be4caa541e82d47b21e7b73dface9ec5aa');A.ok(lock.inverseStandaloneExact&&lock.rawBuildVerified);
const {exactBuild,makeHost,open,artifactWriter}=require('./r6-lib.cjs'),N=require('./natural.cjs'),O=require('./opportunity-run.cjs'),F=require('./freight-frames.cjs');
(async()=>{
 const builds={};for(const side of ['old','next']){
  A.equal(cfg[side].tree,lock[side].tree);builds[side]=exactBuild(side,cfg[side]);
  A.deepEqual(builds[side].proof,lock[side].proof);A.deepEqual(builds[side].opportunity.proof,lock[side].opportunity);
  builds[side].qa.opportunity=builds[side].opportunity;A.equal(builds[side].allow.size,46);
 }
 A.notEqual(cfg.old.tree,cfg.next.tree);A.equal(builds.old.proof.engineSHA,builds.next.proof.engineSHA);
 A.deepEqual(builds.old.manifest.cardPack,builds.next.manifest.cardPack);A.deepEqual(builds.old.manifest.staticFiles,builds.next.manifest.staticFiles);
 const out=path.resolve(cfg.out);fs.mkdirSync(out,{recursive:false});const W=artifactWriter(out);
 const host=makeHost(builds);await host.begin();let browser;
 const report={scope:'R6 '+scope+'; diagnostic only; screen fixtures, freight rails, and voiced story promotions are separate',status:'RUNNING',start:new Date().toISOString(),binding:pin,rows:[],failures:[]};
 const persist=()=>A.ok(W.writeReport(report));
 try{
  const {chromium}=require('playwright');
  browser=await chromium.launch({headless:true,proxy:{server:host.origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
  report.fence=await require('./fence.cjs')({origin:host.origin,denied:host.denied,isLocalUrl:host.isLocalUrl})(browser);const sealedFenceCount=host.denied.length;persist();
  if(scope.startsWith('fixed-')){
   const row=await require('./fixed-run.cjs').group(browser,host,builds,W,Number(scope.slice(6)));report.rows.push(row);persist();
  }
  if(scope==='freight-fixed'){
   const fixtureRaw=fs.readFileSync(path.join(__dirname,'caption-fixture.html'));A.equal(sha(fixtureRaw),'f49982d34dbbf4b1310d7998ca16f4f82e820c834e1201bc4c68a4b492b44de9');
   const html=fixtureRaw.toString('utf8'),source=fs.readFileSync(cfg.next.source,'utf8');
   const art=source.slice(source.indexOf('  let raikoFreightInk=null;'),source.indexOf('  function syncRaikoStoryPlateCaption('));
   const words=source.slice(source.indexOf('  function paintPanoramaStoryWords('),source.indexOf('  let raikoFreightInk=null;'));
   A.ok(art.length>2100&&words.length>1000&&html.includes(words+art),'isolated painter exact candidate extraction');
   for(const width of [390,667,1365]){
    const context=await browser.newContext({viewport:{width,height:640},serviceWorkers:'block'}),page=await context.newPage(),errors=[],requests=[];
    try{
     page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>requests.push(r.url()));
     await context.route('**/*',r=>r.abort('blockedbyclient'));
     await page.setContent(html,{waitUntil:'load'});const result=await page.locator('#result').textContent();
     A.deepEqual(errors,[]);A.deepEqual(requests,[]);A.match(result,/^PASS /);const m=JSON.parse(result.slice(5));
     A.ok(m.initialToMiddleGoldMarks>12&&m.middleToSettledGoldMarks>12&&m.initialToSettledGold>12);A.equal(m.goldLetteringDiff,0);A.equal(m.directVsSettled,0);
     report.rows.push({tag:'fixed-freight-'+width,status:'PASS',metrics:m,image:W.save('fixed-freight-'+width+'.png',await page.locator('canvas').screenshot(),{image:true}),scope:'isolated exact painter, synthetic clock, not natural or full cabinet'});
    }finally{await context.close();persist();}
   }
  }
  const cases=scope==='natural'?[
   ['next',390,'web',103],['next',390,'single',106],['next',667,'web',106],['next',1365,'single',103]
  ]:scope==='natural-rebind'?[['next',390,'web',103],['next',667,'web',106]]:
    scope==='related'?[['old',390,'web',103],['next',390,'web',103],['old',390,'single',106],['next',390,'single',106]]:
    scope.startsWith('matched-')?[[scope==='matched-old'?'old':'next',390,'web',103]]:[];
  for(const [side,width,form,no] of cases){
   const tag=[scope,side,width,form,no].join('-');let r;
   try{
    r=await open(browser,host,builds,side,(scope==='natural'||scope==='natural-rebind'||scope==='related')?'untouched':'opportunity',form,width,no,{seed:true});
    if(scope==='natural'||scope==='natural-rebind'){
     const x=await N.natural(r,builds[side].engine,r.inert,async label=>W.save(tag+'-'+label+'.png',await r.page.screenshot(),{image:true}),{firstSpeedMaxMs:90000});
     r.assertClean();A.deepEqual(x.speeds.map(t=>t.speed),[1,3]);
     report.rows.push({tag,status:'PASS',raw:W.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof})});
    }else if(scope==='related'){
     const x=await require('./related.cjs').run(r,builds[side].engine,form,async label=>W.save(tag+'-'+label+'.png',await r.page.screenshot(),{image:true}));
     r.assertClean();report.rows.push({tag,status:'PASS',raw:W.raw(tag,{...x,seedProof:r.seedProof,titleProof:r.titleProof}),scope:'real card29/home/FX P1 rotation/cancel/currency and V5'});
    }else{
     await r.page.evaluate(F.installFreightFrames);
     const x=await O.run(r,builds[side].engine);r.assertClean();A.ok(x.drained&&x.strictFinal);
     const frames=await r.page.evaluate(()=>window.__qaR6FreightFrames());
     const rail=F.assess(x.tailRaw.opportunity.events,frames);
     report.rows.push({tag,fundedShots:x.actual.shots,stop:x.stopReason,mode:x.finalMode,rail,
      voicedStoryGrade:x.status,strictSaved:true,raw:W.raw(tag,{trace:x,frames,seedProof:r.seedProof,titleProof:r.titleProof})});
    }
   }catch(e){
    r=r||e.qaContext;const f={tag,error:String(e),stack:e.stack};
    if(r){f.lastScreenshot=W.save(tag+'-NG.png',await r.page.screenshot(),{image:true});
     f.partial=W.raw(tag+'-NG',{opportunity:r.opportunityTrace??null,natural:r.naturalTrace??null,geometry:r.geometry??null,seedProof:r.seedProof??null,title:r.titleProof??null,
       freight:await r.page.evaluate(()=>window.__qaR6FreightFrames?.()??null).catch(()=>null),
       mirrors:await require('./v5.cjs').persisted(r.page).catch(()=>null),pageErrors:r.errors,foreign:r.foreign,blocked:r.blocked});}
    report.failures.push(f);
   }finally{await r?.context.close().catch(()=>{});persist();}
  }
  A.equal(host.denied.length,sealedFenceCount,'unexpected network attempt after fence proof');A.ok(!W.capExceeded);
  report.status=report.failures.length?'NG':(scope==='natural'||scope==='natural-rebind')?'AFFECTED_NATURAL_PASS':scope==='related'?'RELATED_PASS':scope.startsWith('fixed-')||scope==='freight-fixed'?'FIXED_PASS':'OBSERVATION_FINISHED';
  // Only a real pair with actual readable frames is 'OBSERVED'. An observation
  // finishing correctly is NOT a promotion pass or product-release approval.
  report.releaseApproved=false;process.exitCode=report.failures.length?1:0;
 }catch(e){report.status='NG';report.failures.push({tag:'driver',error:String(e),stack:e.stack});process.exitCode=1;}
 finally{report.end=new Date().toISOString();persist();await browser?.close();host.server.close();}
})().catch(e=>{console.error(String(e));process.exitCode=1});
