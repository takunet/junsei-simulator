'use strict';
// Verify only the actual official source modules and R2 prior observations.
// No Playwright/Chrome, Git, builds, or title/gameplay claims.
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto');
const D=__dirname,W=path.resolve(D,'..'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const prior=require('./prior-fixed-proof.json'),driver=require('./driver.cjs'),N=require('./natural.cjs');
const base=require(path.join(W,'raiko-red-gold-market500-official-build-only/retained-paths.json'));
const E=require(path.join(W,base['src/jun-finance-lifecycle-engine.js'])),Host=require(path.join(W,base['src/v5-finance-host.js'])),Writer=require(path.join(W,base['src/free-save-gate.js']));
A.equal(hash(fs.readFileSync(path.join(W,base['src/free-save-gate.js']))),'641a49cc6334d205df7da5243591825c0610c02d07cec5b56d4dd9d0cd9d2d01');
const V=Writer.withFinance(s=>{Host.validateIntegrated(E,s);return true});
const old=require('../raiko-red-gold-formal-driver-r2/natural.cjs').makeSeed(E);
A.equal(old.head.freeSaveHeadVersion,undefined);A.equal(V.inspect(JSON.stringify(old.head)).kind,'protected');A.equal(V.inspect(JSON.stringify(old.prior)).kind,'protected');
const bad=V.plan([{source:'local',available:true,present:true,raw:JSON.stringify(old.head)},{source:'local::backup',available:true,present:true,raw:JSON.stringify(old.prior)}],true);A.deepEqual(bad,{ok:false,why:'金融または新形式の保存を保護中'});
const f=N.makeSeed(E,Writer,Host),{head,prior:previous,generated}=f;
A.equal(head.freeSaveHeadVersion,1);A.equal(previous.freeSaveHeadVersion,1);
const strip=(s)=>{const {freeSaveHeadVersion,...other}=s;return other;};
A.deepEqual(strip(head),old.head);A.deepEqual(strip(previous),old.prior);A.deepEqual(f.story,old.story);A.deepEqual(f.card,old.card);
A.deepEqual(Host.validateIntegrated(E,head),old.head.junTradeV1);
A.equal(generated.officialPlan.ok,true);A.equal(generated.officialPlan.head,f.headRaw);A.equal(generated.guard,'junsei:linked-free:previous-v5:1');
A.equal(new Set(Object.entries(generated.allEightRaw).filter(([k])=>['ls','ss','window','idb'].includes(k)).map(([,v])=>v)).size,1);
A.equal(new Set([generated.allEightRaw.backup,generated.allEightRaw.ssBackup,generated.allEightRaw.windowBackup,generated.allEightRaw.idbBackup]).size,1);
const again=N.verifySeedRaw(V,Host,E,f,generated.allEightRaw);A.deepEqual(again,generated);
A.throws(()=>N.verifySeedRaw(V,Host,E,f,{...generated.allEightRaw,window:JSON.stringify(old.head)}),/canonical head/);
A.throws(()=>N.verifySeedRaw(V,Host,E,f,{...generated.allEightRaw,idbBackup:JSON.stringify(old.prior)}),/guarded prior/);
A.throws(()=>N.verifySeedRaw(V,Host,E,f,{...generated.allEightRaw,ssBackup:JSON.stringify(head)}),/guarded prior/);
A.equal(V.plan([{source:'local',available:true,present:true,raw:f.headRaw},{source:'local::backup',available:true,present:true,raw:JSON.stringify(old.prior)}],true).ok,false);
A.equal(V.plan([{source:'local',available:true,present:true,raw:JSON.stringify(old.head)},{source:'local::backup',available:true,present:true,raw:f.backupRaw}],true).ok,false);
for(const name of ['fixed.cjs','instrumentation.cjs','fixed-cases.json','v5.cjs','official-scripts.json','card-legacy-fixture.json','fence.cjs']){
 A.equal(hash(fs.readFileSync(path.join(D,name))),hash(fs.readFileSync(path.join(W,'raiko-red-gold-formal-driver-r2',name))),name+' changed');
}
driver.checkMatrix();A.equal(hash(fs.readFileSync(path.join(D,'prior-fixed-proof.json'))),'8e180f3562588e484303e4e86f1bbc43eda213f1f72d828bfca8d2f0a4e9ac09');
A.equal(prior.fixedRepresentative.length,12);A.equal(prior.negativeRepresentative.length,7);
A.equal(prior.counts.fixedPairs,240);A.equal(prior.counts.fixedFramePairs,1680);A.equal(prior.counts.nonTargets,103);
for(const r of prior.fixedRepresentative){A.equal(r.row,'RK037');A.equal(r.frames.length,7);A.ok(r.frames.slice(0,5).every(x=>x.diffPixels>0));A.ok(r.frames.slice(5).every(x=>x.diffPixels===0));}
const current=fs.readFileSync(path.join(D,'driver.cjs'),'utf8'),previousDriver=fs.readFileSync(path.join(W,'raiko-red-gold-formal-driver-r2','driver.cjs'),'utf8');
const writerBlock=s=>s.slice(s.indexOf('function artifactWriter('),s.indexOf('async function execute(cfg)'));
A.equal(writerBlock(current),writerBlock(previousDriver));A.ok(current.includes('fixedPairs===12&&report.counts.fixedFramePairs===84')&&current.includes('naturalContexts===24&&report.counts.actualSpeeds===48')&&current.includes('promotionRuns===4')&&current.includes('report.counts.nonTargets===7'));
A.ok(!/Math\.random\s*=|\.setSave\(|dispatchEvent\(|force\s*:\s*true|game\.time\s*=/.test(fs.readFileSync(path.join(D,'natural.cjs'),'utf8')+current));
const result={scope:'actual product Node host/writer negative/positive only; no Playwright/Chrome, Git or product build',oldNG:bad,exactSameEconomicSeed:true,canonicalGeneratedByActualWriterCommit:true,hostValidate:true,canonicalMarkedHead:true,guardedPrevious:true,rawHeadFourSHA:generated.allEightSHA.ls,rawBackupFourSHA:generated.allEightSHA.backup,writerPlanTrue:generated.officialPlan.ok,seedWrongRawNegativeTests:5,priorActual:{archiveSHA:prior.archiveSHA,reportSHA:prior.reportSHA,fixedPairs:240,fixedFramePairs:1680,nonTargets:103,naturalContexts:0},representativePlan:{fixedPairs:12,fixedFramePairs:84,negative:7,naturalContexts:24,speeds:48,promotionContexts:4},oldFixedFunctionsAndWholeV5Unchanged:true,aggregateArtifact96Unchanged:true,actualBrowser:false,productBuilt:false};
fs.writeFileSync(path.join(D,'static-proof.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
