'use strict';
// Existing product source + past raw originals only. No actual browser or build.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),S=require('./settlement.cjs'),G=require('./v5.cjs'),N=require('./natural.cjs');
const D=__dirname,W=path.resolve(D,'..'),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),R=require('../raiko-red-gold-market500-official-build-only/retained-paths.json');
const old=fs.readFileSync(path.resolve(W,R['src/pachinko_base.html']),'utf8'),next=fs.readFileSync(path.resolve(W,'raiko-262-build-only-actual/raiko-red-gold-build-only/evidence/product/src/pachinko_base.html'),'utf8'),hub=fs.readFileSync(path.resolve(W,R['src/rpg_hub.js']),'utf8'),build=fs.readFileSync(path.resolve(W,R['src/build.js']),'utf8');
const exact=(a,b,left,right)=>{const ext=s=>s.slice(s.indexOf(left),s.indexOf(right,s.indexOf(left)+left.length));const x=ext(a),y=ext(b);A.equal(x,y,left);A.ok(x.length>20);return x;};
const clamp=exact(old,next,'  function clampSaveNumber(','  function sanitizeSaveMap(');
const fn=new Function(clamp+'\nreturn clampSaveNumber;')();
const norm=exact(old,next,'  function normalizeSaveData(','    normalized.heldPrizes = { ...def.heldPrizes }');
A.ok(norm.includes('clockMin: [0, 2880]')&&norm.includes('sanity: [0, 100]')&&norm.includes('Number.isInteger(def[key])'));
A.ok(old.includes('clockMin: 600,')&&old.includes('sanity: 100,'));
const blocker=exact(old,next,'  function raikoSwitchBlocker(','  function pachiCabinetCueAudible(');
A.ok(blocker.includes("game.horyu.length||game.reelState!=='idle'")&&blocker.includes('pachiFastResultVisible()'));
A.ok(build.includes('buildPegs, isRaikoSisterNumber, raikoSwitchBlocker,'));
A.ok(hub.includes("pFloorBtn.addEventListener('click', () => {\n      detachPachinkoSeatAudio();\n      core.stopAllAuto();"));
A.ok(exact(old,next,'  function stopAllAuto()','  // =========================================================\n  // 5. DAY CYCLE').includes('game.autoShoot = false;'));
A.ok(exact(old,next,'  function tickDebtAndClockOnSpin()','  // =========================================================\n  // 7. BALL PHYSICS').includes('saveData.clockMin += game.inRush ? 0.5 : 2.1;'));
A.ok(exact(old,next,'  function startNextSpin()','    if (saveData.totalSpins % 4 === 0)').includes('game.horyu.shift()'));
const py=`
import zipfile,json,gzip,hashlib,math
z=zipfile.ZipFile('raiko-269-R3-52743940879-actual-original.zip');assert z.testzip()is None
r=json.loads(z.read('actual/report.json'));out=[]
for q in r['failures']:
 e=q['error'];k=q['tag'];obs=json.loads(gzip.decompress(z.read('actual/'+q['observer']['name'])))
 if 'street-before-reload'in e:
  values=[i[2:]for i in e.splitlines()if i.startswith(('+ ','- '))and i!='+ actual - expected'];a,b=[json.loads(i.strip("'")) for i in values]
  out.append(dict(kind='street',tag=k,machine=int(k.split('-')[-1]),before=b,after=a))
 elif 'entire live body after natural reload'in e:
  lines=[i for i in e.splitlines()if i.startswith(('+ ','- '))and i!='+ actual - expected']
  changes=[v for v in lines if 'clockMin'not in v and 'sanity'not in v]
  if changes:out.append(dict(kind='late',tag=k,changes=changes));continue
  a=obs['save'];a.pop('lastSavedAt',None);b=dict(a)
  for line in lines:
   key,val=line[4:].strip().rstrip(',').split(': ',1)
   if line.startswith('- '):b[key]=float(val)
  out.append(dict(kind='reload',tag=k,before=b,after=a))
 else:out.append(dict(kind='unobserved',tag=k))
print(json.dumps(out))
`;
const observations=JSON.parse(cp.execFileSync('python',['-c',py],{cwd:W,maxBuffer:8*1024*1024}));A.equal(observations.length,24);
const E=require(path.resolve(W,R['src/jun-finance-lifecycle-engine.js']));
let street=0,reload=0,late=0,unobserved=0,negative=0;const samples=[];
for(const q of observations){
 if(q.kind==='street'){
  const d=S.checkDrain(E,q.machine,q.before,q.after,{ordinary:true});A.ok(d.spins>=1&&d.spins<=3);street++;samples.push({tag:q.tag,delta:d});
  const bad=JSON.parse(JSON.stringify(q.after));bad.totalBallsShot++;A.throws(()=>S.checkDrain(E,q.machine,q.before,bad,{ordinary:true}),/new physical shots/);negative++;
  const wrong=JSON.parse(JSON.stringify(q.after));wrong.walletYen++;A.throws(()=>S.checkDrain(E,q.machine,q.before,wrong,{ordinary:true}));negative++;
  const clock=JSON.parse(JSON.stringify(q.after));clock.clockMin+=.25;A.throws(()=>S.checkDrain(E,q.machine,q.before,clock,{ordinary:true}),/detached time/);negative++;
  const gain=JSON.parse(JSON.stringify(q.after));gain.balls++;A.throws(()=>S.checkDrain(E,q.machine,q.before,gain,{ordinary:true}),/held balls/);negative++;
 }else if(q.kind==='reload'){
  const expected=S.expectedReload(q.before);A.equal(expected.clockMin,fn(q.before.clockMin,600,0,2880,true));A.equal(expected.sanity,fn(q.before.sanity,100,0,100,true));A.deepEqual(expected,q.after);reload++;
  const bad=JSON.parse(JSON.stringify(q.after));bad.totalSpins++;A.notDeepEqual(expected,bad);negative++;
 }else if(q.kind==='late'){A.ok(q.changes.some(v=>v.includes('totalSpins')));late++;}
 else unobserved++;
}
A.deepEqual({street,reload,late,unobserved,negative},{street:8,reload:14,late:1,unobserved:1,negative:46});
const Writer=require(path.resolve(W,R['src/free-save-gate.js'])),Host=require(path.resolve(W,R['src/v5-finance-host.js'])),seed=N.makeSeed(E,Writer,Host),body=G.bodyWithoutStamp(seed.headRaw);
const m={local:seed.headRaw,session:seed.headRaw,profile:{latest:seed.headRaw,backup:seed.backupRaw},idb:{head:seed.headRaw,backup:seed.backupRaw},backup:seed.backupRaw,sessionBackup:seed.backupRaw};
let x={before:{body,busy:null,seated:false},after:{body,busy:null,seated:false},mirrors:m};
A.equal(S.ready(x),true);A.equal(S.ready({...x,after:{...x.after,busy:{no:103,rush:false}}}),false);A.equal(S.ready({...x,after:{...x.after,body:{...body,balls:1}}}),false);
A.equal(S.ready({...x,mirrors:{...m,idb:{...m.idb,head:null}}}),false);A.equal(S.ready({...x,mirrors:{...m,backup:seed.headRaw}}),false);
// Past paired street snapshots are arithmetic fixtures only; R3 lacked actual
// timeline. Positive/negative synthetic transition cases validate R4 logic.
const streetCase=observations.find(q=>q.kind==='street');
const makeAnchor=(busy,visibleReserve=1)=>({at:100,machine:streetCase.machine,other:streetCase.machine===103?106:103,busy,seated:true,auto:'false',visible:{spin:streetCase.before.totalSpins,reserve:visibleReserve,at:99},stamp:1,body:streetCase.before});
const nextStep=(body,busy,at=200)=>({at,machine:streetCase.machine,other:streetCase.machine===103?106:103,busy,seated:false,auto:'false',visible:null,stamp:2,body});
const realBusy={no:streetCase.machine,rush:false};
const positive=S.createTrace(streetCase.machine);S.anchorFlight(positive,makeAnchor(realBusy));
const d=S.flightStep(E,positive,nextStep(streetCase.after,null),'natural-drain');A.ok(d.delta.spins>=1);A.equal(positive.flight.firstIdleAt,200);
A.equal(S.flightStep(E,positive,nextStep(streetCase.after,null,300),'unchanged-idle').delta.spins,0);
const nullStart=S.createTrace(streetCase.machine);S.anchorFlight(nullStart,makeAnchor(null,0));A.throws(()=>S.flightStep(E,nullStart,nextStep(streetCase.after,null),'after-idle'),'spin after observed quiescent exit');
const rollback=S.createTrace(streetCase.machine);S.anchorFlight(rollback,makeAnchor(realBusy));S.flightStep(E,rollback,nextStep(streetCase.after,realBusy),'prior-busy');A.throws(()=>S.flightStep(E,rollback,nextStep(streetCase.before,realBusy,300),'rollback'));
A.throws(()=>S.flightStep(E,positive,nextStep(streetCase.after,realBusy,400),'busy-after-idle'),/became busy/);
A.throws(()=>S.anchorFlight(S.createTrace(streetCase.machine),makeAnchor(null,1)),/rendered held reserve/);
const wrongMachine=S.createTrace(streetCase.machine);S.anchorFlight(wrongMachine,makeAnchor(realBusy));A.throws(()=>S.flightStep(E,wrongMachine,{...nextStep(streetCase.after,null),machine:streetCase.machine===103?106:103},'wrong-owner'));
const reversed=S.createTrace(streetCase.machine);S.anchorFlight(reversed,makeAnchor(realBusy));A.throws(()=>S.flightStep(E,reversed,nextStep(streetCase.after,realBusy,99),'backward-clock'),/went backward/);
const trace=S.createTrace(103);const h=S.mirrored(trace,m);A.equal(new Set(Object.values(h)).size,2);A.equal(Object.keys(trace.rawBodies).length,2);A.deepEqual(S.mirrored(trace,m),h);A.equal(Object.keys(trace.rawBodies).length,2);
for(const n of ['fixed.cjs','fixed-cases.json','instrumentation.cjs','official-scripts.json','fence.cjs','prior-fixed-proof.json','card-legacy-fixture.json','v5.cjs'])A.equal(sha(fs.readFileSync(path.join(D,n))),sha(fs.readFileSync(path.join(W,'raiko-red-gold-formal-driver-r3',n))),n);
const a=fs.readFileSync(path.join(D,'driver.cjs'),'utf8'),b=fs.readFileSync(path.join(W,'raiko-red-gold-formal-driver-r3','driver.cjs'),'utf8');
const artifact=s=>s.slice(s.indexOf('function artifactWriter('),s.indexOf('async function execute(cfg)'));
A.equal(artifact(a),artifact(b));A.ok(a.includes("row.naturalTrace=artifact.raw")&&a.includes("row.failurePersisted=artifact.raw"));
const proof={scope:'past R3 raw replay of arithmetic/official static contracts only; natural R4 not run; newest P1 base must be rebound independently',sourceSHA:{old:sha(old),next:sha(next),hub:sha(hub),build:sha(build)},pastStreet8ArithmeticOnly:street,rounding14Only:reload,lateReloadStillNG:late,reserveUnobservedStillNG:unobserved,negativeChecks:negative+4+6,syntheticCausalTimelineChecks:8,busyNullRejectsSubsequentChanges:true,eachOpportunityMonotone:true,rawDedupLossless:true,fullClockSanityExpectedBody:true,currentStrictSaveUnchanged:true,fixedHookAndPriorUnchanged:true,scope96MiBUnchanged:true,samples,actualBrowser:false,Git:false};
fs.writeFileSync(path.join(D,'static-proof.json'),JSON.stringify(proof,null,2)+'\n');console.log(JSON.stringify({...proof,samples:undefined}));
