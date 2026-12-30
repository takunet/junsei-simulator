'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const D=__dirname,H=b=>crypto.createHash('sha256').update(b).digest('hex'),P=path.resolve(process.argv[2]),Q=path.resolve(process.argv[3]),o=P+'/candidate-offline',w=P+'/candidate-web';
const {checkMatrix,exactBuild}=require('./driver.cjs'),{instrument}=require('./instrumentation.cjs'),N=require('./natural.cjs'),F=require('./fixed.cjs'),matrix=require('./fixed-cases.json');
const m=JSON.parse(fs.readFileSync(w+'/web-manifest.json')),rt=Object.keys(m.generated).find(x=>x.includes('/runtime-')),f=o+'/src/jun-finance-lifecycle-engine.js';
checkMatrix();
const old=exactBuild('old',{tree:'4b47fed3da88621796ab206ce9dbc54354c56d87',single:o+'/index.html',source:o+'/src/pachinko_base.html',web:w,singleSHA:m.offlineSha256,manifestSHA:H(fs.readFileSync(w+'/web-manifest.json')),runtimeSHA:m.generated[rt].sha256,engine:f,engineSHA:H(fs.readFileSync(f)),scripts:o+'/scripts'});
const src=fs.readFileSync(Q+'/pachinko_base.html'),S=src.toString();A.equal(H(src),'6fba201fbf663443ee19cd56efa20aa6c1730bd2298df49b56331b684c4ef34f');
const fixed=instrument(src,{fixed:true}),observe=instrument(src);A.ok(fixed.restoreExact&&observe.restoreExact);A.ok(fixed.bytes.includes(Buffer.from('paintLow:raikoLowPaint')));
const pool=JSON.parse(S.match(/const raikoDisplayPools=(.+);/)[1]),a=S.indexOf('function makeRaikoDisplayRouter'),b=S.indexOf('  const raikoDisplayPools=',a),env={};vm.runInNewContext(S.slice(a,b),env);
const router=env.makeRaikoDisplayRouter(pool),strong=Object.keys(m.generated).find(n=>n.includes('/raiko-strong-')),bankText=fs.readFileSync(w+'/'+strong,'utf8'),bank=JSON.parse(bankText.slice(bankText.indexOf('=')+1).trim().replace(/;$/,''));
for(const row of matrix.families){
 const round=router.begin(),pick=band=>router.pick({round,band,source:'signal',ready:id=>!!bank[id]});
 const red=pick('red');A.equal(red.plate,row.red);A.equal(H(Buffer.from(bank[red.plate],'base64')),row.redArtSHA);A.ok(router.painted(red));
 const gold=pick('gold');A.equal(gold.plate,row.gold);A.equal(gold.family,red.family);A.equal(H(Buffer.from(bank[gold.plate],'base64')),row.goldArtSHA);A.ok(gold.promotion&&router.painted(gold));A.equal(pick('gold'),null);router.end();
}
const seed=N.makeSeed(old.engine);A.equal(seed.head.junTradeV1.v,6);A.equal(seed.head.junTradeV1.pending.id,2);A.equal(seed.head.junTradeV1.cash,20000);A.equal(seed.head.walletYen,130000);
const state={...seed.head},after={...state,balls:3,totalBallsShot:7,totalBallsWon:10};A.equal(N.preserveEconomy(old.engine,state,after).shot,7);
A.throws(()=>N.preserveEconomy(old.engine,state,{...after,balls:4}));A.throws(()=>N.preserveEconomy(old.engine,state,{...after,walletYen:state.walletYen+1}));A.throws(()=>N.preserveEconomy(old.engine,state,{...after,junTradeTickWall:state.junTradeTickWall+1}));
const digit=ns=>ns.map((n,i)=>({n,x:i*10,y:10})),row=(spin,time,ns,reserve=1)=>({t:time,spin,reserve,digits:digit(ns)});
const r=[row(1,0,[1,2,3,4]),row(1,20,[1,2,3]),row(1,160,[1,2,3]),row(1,290,[1,2,3]),row(2,300,[4,5,6,7])];
A.equal(N.actualStop(r,0,3).stopped,'123');A.equal(N.actualStop(r.slice(0,-1),0,3),null);A.equal(N.actualStop([...r.slice(0,-1),row(1,295,[4,5,6,7]),r.at(-1)],0,3),null);
A.throws(()=>N.actualStop([row(1,0,[1,2,3,4],11)],0,1));
const c={bytes:Buffer.from([16,24,38,255]),w:1,h:1,age:400,speed:1,quiet:false,texts:[{args:['台詞',4,5,20],font:'800 21px sans-serif'}],draws:[{id:'RK037-C',args:[0,0,1,1]}],paths:[],outside:0};
A.equal(F.compare(c,{...c},{target:false,row:matrix.families[11],age:400,kind:'target',speed:1}).diffPixels,0);
A.throws(()=>F.compare(c,{...c,bytes:Buffer.from([1,2,3,255])},{target:false,row:matrix.families[11],age:400,kind:'target',speed:1}));
A.throws(()=>F.compare(c,{...c,texts:[{args:['different']}]},{target:false,row:matrix.families[11],age:400,kind:'target',speed:1}));
// Exit proof counterexamples: quiet/mute stops before the actual button
// boundary are insufficient; both real seat stops after the trusted click,
// zero tracked post-exit starts, and no active source are required.
const wall={armedAt:90,click:{at:100,trusted:true,seated:true,sound:false}},pre={kind:'stopMethod',method:'stopPachinkoFoley',at:20,seated:true};
const sound={seated:false,legacyCabinetSamples:0,overflow:false,events:[pre,{kind:'start',id:1,at:30,method:'shoot',quiet:false,sound:true,seated:true},{kind:'ended',id:1,at:40},{kind:'stopMethod',method:'stopPachinkoFoley',at:101,seated:false},{kind:'stopMethod',method:'stopCabinetSamples',at:102,seated:false}]};
const boundaryArgs={qAt:70,mutedAt:80};
A.equal(N.exitEvidence(sound,wall,boundaryArgs).trustedExitAt,100);
A.throws(()=>N.exitEvidence({...sound,events:sound.events.filter(x=>x.at!==101)},wall,boundaryArgs),/missing actual exit stop/);
A.throws(()=>N.exitEvidence({...sound,events:sound.events.filter(x=>x.at!==102)},wall,boundaryArgs),/missing actual exit stop/);
A.throws(()=>N.exitEvidence({...sound,events:[...sound.events,{kind:'start',id:2,at:103,method:'shoot'}]},wall,boundaryArgs),/started after cabinet exit/);
A.throws(()=>N.exitEvidence({...sound,seated:true},wall,boundaryArgs));
A.throws(()=>N.exitEvidence({...sound,events:sound.events.filter(x=>x.kind!=='ended')},wall,boundaryArgs),/still active/);
A.throws(()=>N.exitEvidence(sound,{...wall,click:{...wall.click,trusted:false}},boundaryArgs),/no actual trusted/);
// Use tiny real files to exercise the production writer's aggregate
// peak (old report + tmp), original retention and independent NG receipt.
const os=require('node:os'),{artifactWriter}=require('./driver.cjs'),test=fs.mkdtempSync(path.join(os.tmpdir(),'raiko-r2-cap-static-'));
let capProof;
try{
 const max=4096,aw=artifactWriter(test,{max,imageMax:1024,reserve:512});
 aw.save('raw.bin',Buffer.alloc(800,7));const first={status:'RUNNING',raw:'a'.repeat(440)};
 A.ok(aw.writeReport(first));const before=fs.readFileSync(path.join(test,'report.json'));
 A.ok(aw.writeReport({status:'RUNNING',raw:'b'.repeat(440)}));const second=fs.readFileSync(path.join(test,'report.json'));
 A.ok(aw.total.peakIncludingTemporary>=800+before.length+second.length);
 const over={status:'PASS',raw:'c'.repeat(2100)};A.equal(aw.writeReport(over),false);A.equal(over.status,'NG');A.equal(over.evidenceComplete,false);
 A.equal(aw.capExceeded,true);A.deepEqual(fs.readFileSync(path.join(test,'report.json')),second);A.equal(fs.existsSync(path.join(test,'report.json.tmp')),false);
 A.equal(JSON.parse(fs.readFileSync(path.join(test,'report-cap-NG.json'))).status,'NG');A.deepEqual(fs.readFileSync(path.join(test,'raw.bin')),Buffer.alloc(800,7));
 A.ok(fs.readdirSync(test).reduce((n,f)=>n+fs.statSync(path.join(test,f)).size,0)<=max);A.throws(()=>aw.save('oversize.bin',Buffer.alloc(max)),/raw artifact cap reached/);
 capProof=aw.total;
}finally{fs.rmSync(test,{recursive:true,force:true});}
const natural=fs.readFileSync(D+'/natural.cjs','utf8'),driver=fs.readFileSync(D+'/driver.cjs','utf8');
A.ok(!/Math\.random\s*=|\.setSave\(|dispatchEvent\(|force\s*:\s*true|game\.time\s*=/.test(natural+driver));
A.ok(driver.includes("side,'untouched',form,width,machine")&&driver.includes("side,'observe',form,width,machine")&&driver.includes("serviceWorkers:mode==='untouched'?'allow':'block'"));
A.ok(driver.includes("report.counts.nonTargets===103")&&driver.includes("if(report.status!=='PASS')process.exitCode=1")&&driver.includes('raw artifact cap reached'));
const result={scope:'Node/static only; no Playwright/Chrome, Git, product build, promotion, release, or actual screenshots',actualAncestor:old.proof,candidateSourceSHA:H(src),candidateFixedInstrumentReversible:fixed.restoreExact,candidateObserveInstrumentReversible:observe.restoreExact,actualRouterFamilies:20,actualArtSHAs:40,officialScriptsUnchanged:7,fullMatrix:{pairs:240,framePairs:1680,negativeCases:103,naturalContexts:24,naturalSpeedLegs:48,boundedPromotionContexts:4},seed:{wallet:130000,financeCash:20000,financeVersion:6,pending:2},syntheticCounterExamples:8,exitCounterExamples:6,aggregateCapProof:capProof,actualBrowser:false,productBuild:false};
fs.writeFileSync(D+'/static-proof.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
