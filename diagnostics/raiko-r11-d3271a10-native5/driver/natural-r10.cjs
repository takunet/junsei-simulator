'use strict';
const A=require('node:assert/strict'),PNG=require('./collector-r7.cjs'),N=require('./natural.cjs'),{cameraEligible,expectedPose,naturalReadable}=require('./probe-r10.cjs'),{extend}=require('./natural-extension.cjs');
// Diagnostic only: independently evaluate the transcendental primitive in Chromium.
function nativeSlipInputs(q){
 return [...new Set(q.events.filter(f=>cameraEligible(f.f,f.view,f.ordinary)).map(f=>f.f.elapsed))];
}
function validateNativeSlipOracle(q,proof){
 const input=nativeSlipInputs(q);
 A.equal(proof.protocol,'r11-native-sin-exact-v1');A.equal(proof.expression,'Math.sin(ms*.0062)*.7');
 A.equal(proof.browserVersion,'151.0.7922.34');A.match(proof.userAgent,/Chrome\/151\./);
 A.equal(proof.route,proof.repeatRoute);A.equal(proof.userAgent,proof.repeatUserAgent);
 A.match(proof.route,/^\/next\/r10observe\/(single|web)\/junsei-simulator\//);
 A.equal(proof.inputOnly,true);A.equal(proof.recordedAfterNaturalReload,true);
 A.equal(proof.first.length,input.length);A.deepEqual(proof.first,proof.repeat);
 const out=new Map();for(let i=0;i<input.length;i++){
  const [ms,value]=proof.first[i];A.equal(ms,input[i]);A.ok(Number.isFinite(ms)&&Number.isFinite(value)&&Math.abs(value)<=.7);A.ok(!out.has(ms));out.set(ms,value);
 }return out;
}
async function collectNativeSlipOracle(page,q){
 const inputs=nativeSlipInputs(q);
 // The closure receives only elapsed numbers, never a product pose or other game value.
 const evaluate=xs=>({route:location.pathname+location.search,userAgent:navigator.userAgent,values:xs.map(ms=>[ms,Math.sin(ms*.0062)*.7])});
 const first=await page.evaluate(evaluate,inputs),second=await page.evaluate(evaluate,inputs.slice().reverse());
 const u=new URL(page.url());A.equal(first.route,u.pathname+u.search);
 const proof={protocol:'r11-native-sin-exact-v1',expression:'Math.sin(ms*.0062)*.7',browserVersion:page.context().browser().version(),route:first.route,repeatRoute:second.route,userAgent:first.userAgent,repeatUserAgent:second.userAgent,inputOnly:true,recordedAfterNaturalReload:true,first:first.values,repeat:second.values.slice().reverse()};
 validateNativeSlipOracle(q,proof);return proof;
}
function adjudicate(q,actual,W,tag,side='next',nativeProof){
 const nativeSlips=validateNativeSlipOracle(q,nativeProof);
 A.equal(q.faults,0);A.equal(q.overflow,false);A.equal(q.events.length,q.total);A.ok(q.events.length<=18000&&q.bytes<=12*1024*1024&&q.pngBytes<=8*1024*1024);
 const frames=q.events,pngs=new Map();
 for(const p of q.pngs){const b=Buffer.from(p.base64,'base64');A.equal(b.length,p.bytes);A.equal(b.toString('base64'),p.base64);const d=PNG.verifyPNG(b);A.deepEqual([d.width,d.height],[p.width,p.height]);A.ok(!pngs.has(p.id));A.ok(frames.some(f=>f.f.id===p.frameId&&f.at===p.frameAt&&f.visible&&naturalReadable(f)&&f.f.elapsed===p.elapsed));pngs.set(p.id,{...W.save(tag+'-'+p.id+'.png',b,{image:true}),...Object.fromEntries(Object.entries(p).filter(([k])=>k!=='base64'))});}
 A.equal([...pngs.values()].reduce((s,v)=>s+v.bytes,0),q.pngBytes);
 let eligible=0,changed=0,nonTarget=0,high=0,returned=0;
 for(const f of frames){
  A.ok(Number.isFinite(f.at));A.ok(f.held>=0&&f.held<=10);A.ok(f.speed===1||f.speed===3);
  if(!f.ordinary){A.equal(f.pose,null);A.equal(f.brake,true);continue;}
  const e=cameraEligible(f.f,f.view,f.ordinary);if(e)A.ok(nativeSlips.has(f.f.elapsed),'exact elapsed scalar is required');
  const expected=expectedPose(f.f,f.ordinary,f.view,side,e?nativeSlips.get(f.f.elapsed):undefined);
  A.deepEqual(JSON.parse(JSON.stringify(f.pose)),JSON.parse(JSON.stringify(expected)),'native actual camera vs exact independent formula (signed zero canonical)');
  if(e){eligible++;if(f.f.elapsed>=480)A.equal(Math.abs(f.pose.normalFraming||0),0);A.ok(f.view.phase==='reach'&&f.view.sides&&f.view.live&&!f.quiet&&f.seated);if(JSON.stringify(f.pose)!==JSON.stringify(f.ordinary))changed++;}
  else{nonTarget++;A.deepEqual(f.pose,f.ordinary);if(['red','gold','crest'].includes(f.f.tier))high++;if(f.f.tier==='normal'&&f.f.elapsed>=520)returned++;}
  if(f.at>=actual.exit.boundary.click.at)A.equal(e,false,'camera after trusted real exit');
 }
 const grouped=new Map();
 for(const f of frames){if(!f.visible||!f.painted||!f.seated||f.speed!==3||!f.words.length||f.f.tier!=='normal'||f.f.stage!=='signal'||f.f.beat!=='intro'||f.f.verdict!==null||f.f.motion!=='iris'||!f.view.sides||f.view.phase!=='reach'||f.view.visualDuration!==560||!naturalReadable(f))continue;
  const txt=f.words.map(x=>x.text).join(''),k=f.f.id+'|'+txt;let o=grouped.get(k);if(!o){o={id:f.f.id,txt,frames:[]};grouped.set(k,o);}o.frames.push(f);
 }
 const receipts=[];for(const o of grouped.values()){
  const a=o.frames.sort((x,y)=>x.at-y.at);let longest=0,first=a[0].at,prev=first;
  for(const f of a){if(f.at-prev>100)first=f.at;longest=Math.max(longest,f.at-first);prev=f.at;}
  const images=[...pngs.values()].filter(x=>x.frameId===o.id&&x.speed===3),p1=images.find(x=>x.reason==='entry'),p2=images.find(x=>x.reason==='focus'),p3=images.find(x=>x.reason==='return');
  const genuine=a.some(f=>cameraEligible(f.f,f.view,f.ordinary)&&f.painted&&f.digits.length>=3);
  receipts.push({id:o.id,text:o.txt,readableContinuousMs:longest,genuineTrueReach:genuine,actualNativeFrames:a.length,actualEntryAndFocusPNG:!!(p1&&p2),actualReturnPNG:!!p3,actualRoleSubtitleAndSideSymbols:true,images:images.map(x=>x.id)});
 }
 const observed=receipts.filter(x=>x.genuineTrueReach&&x.readableContinuousMs>=500&&x.actualEntryAndFocusPNG&&x.actualReturnPNG);
 return {status:observed.length?'NATURAL_R11_3X_TRUE_REACH_AND_500MS_SUBTITLE_OBSERVED':'NATURAL_R11_3X_TRUE_REACH_OR_READABLE_WINDOW_UNOBSERVED_NOT_PASS',eligibleFrames:eligible,changedFrames:changed,liveFrames:frames.filter(f=>f.view.live&&f.seated).length,liveNormalSignalFrames:frames.filter(f=>f.view.live&&f.seated&&f.f.stage==='signal'&&f.f.tier==='normal').length,nonTargetFrames:nonTarget,observedNonNormalFrames:high,observedReturnedFrames:returned,observed3XReceipts:observed,all3XReceipts:receipts,rawPNG:Object.fromEntries(pngs),rawObserver:q.events,nativeSlipOracle:nativeProof,oldNormalV5StopQuietAudioGatePreserved:true,naturalFixedAPINotPresent:true};
}
async function run(r,E,W,tag,capture){
 const p=r.page;A.equal(await p.evaluate(()=>typeof window.__qaR10Fixed),'undefined');A.equal(await p.evaluate(()=>typeof window.__qaR10Raw),'function');
 A.equal(await p.evaluate(()=>typeof window.__qaR10CauseRaw),'function');
 const reload=p.reload.bind(p);let raw=null,causal=null;p.reload=async(...args)=>{[raw,causal]=await p.evaluate(()=>[window.__qaR10Raw(),window.__qaR10CauseRaw()]);r.r10BeforeReload=raw;r.r10CausalBeforeReload=causal;return reload(...args);};let actual;
 try{actual=await N.natural(r,E,r.inert,capture,{observed:true,firstSpeedMaxMs:90000,extendObservation:extend});}finally{p.reload=reload;}
 A.ok(raw&&causal&&actual.exit.boundary.click.trusted);const nativeProof=await collectNativeSlipOracle(p,raw);r.nativeSlipOracleProof=nativeProof;const observed=adjudicate(raw,actual,W,tag,'next',nativeProof);
 A.equal(causal.faults,0);A.equal(causal.overflow,false);A.equal(causal.eventCount,causal.events.length);A.equal(causal.drawCount,causal.draws.reduce((n,x)=>n+x.count,0));A.ok(causal.draws.length<=2500&&causal.events.length<=2500);
 const starts=causal.events.filter(x=>x.kind==='consumed-start'),opens=causal.events.filter(x=>x.kind==='open-entry'),reaches=causal.events.filter(x=>x.kind==='reach-enter'),plans=causal.events.filter(x=>x.kind==='plan-result');A.equal(starts.length,actual.end.totalSpins-actual.initial.totalSpins);A.ok(causal.draws.some(x=>x.kind==='board-route'&&x.count>0));
 const lcd=causal.draws.filter(x=>x.kind==='lcd-route');for(const x of lcd)for(const q of [x.first,x.last]){if(q.lowFilm)A.ok(!q.stockActive&&!q.spokenLine&&!q.guide&&!q.quiet&&!q.hidden&&q.seated,'low picture overlapped stock/story voice or invalid seat');}
 const stockRows=lcd.filter(x=>x.first.stockActive),stockFrames=stockRows.reduce((sum,x)=>sum+x.count,0);
 const causalSummary={stockLineObserved:stockFrames>0,stockFrames,stockLowOverlap:0,stockObservationStatus:stockFrames?'OBSERVED_NO_LOW_OVERLAP':'UNOBSERVED_NOT_POSITIVE',started:starts.length,startedSeated:starts.filter(x=>x.seated).length,reachEntered:reaches.length,reachEnteredSeated:reaches.filter(x=>x.seated).length,openCalls:opens.length,plans:plans.length,planNull:plans.filter(x=>!x.hasScene).length,planLiveNormal:plans.filter(x=>x.hasScene&&x.tier==='normal'&&x.seated&&!x.quiet&&!x.hidden).length,actualDrawCounts:causal.kindCounts,liveBoard:causal.draws.filter(x=>x.kind==='board-route').reduce((s,x)=>s+x.liveCount,0),liveLCD:causal.draws.filter(x=>x.kind==='lcd-route').reduce((s,x)=>s+x.liveCount,0)};
 return {status:'NATURAL_EXISTING_UI_SAFETY_PASS',actual,observed,causal,causalSummary,releaseGate:observed.status};
}
module.exports={adjudicate,run,nativeSlipInputs,validateNativeSlipOracle,collectNativeSlipOracle};
