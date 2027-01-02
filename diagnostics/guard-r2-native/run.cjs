'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),F=require('./faults.cjs');
const expected={'old-on':'b99d0909e7753227283f2a391f6ef4c13ce5f809a3b8a6e40425b0fbfae16889','old-off':'ca1338795b16dd23d86d19542012fab03cd8f6704122ce7be399076a7bdadee0','new-on':'666f7f44e58aaaf6abe827f9f6bea82388f38c0e925081c984b8dac31af5ac5f','new-off':'b3857ae56ca59cfc0749b5cfe32c3a0ce9c2385ea9a82ce38c5b4a7943217bf8'};
const plan=[
 ['old-on','normal'],['new-on','normal'],['old-off','normal'],['new-off','normal'],
 ['old-on','oldFault-throw'],['old-on','oldFault-noop'],
 ['new-on','throw'],['new-on','noop'],['new-on','commitThrow'],['new-on','privateThrow'],
 ['new-on','backupInterleave'],['new-on','headInterleave'],['new-on','backupUnreadable'],['new-on','headUnreadable'],
 ['new-on','nullBackup'],['new-on','olderBackup'],['new-off','throw'],['new-off','noop'],
 ['old-on','unavailable'],['new-on','unavailable'],['old-on','strict'],['new-on','strict']];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
if(process.argv[2]==='--self-check'){
 const original=fs.readFileSync(process.argv[3]);A.equal(sha(original),'b3f0f24a5f24228d920404fbf561aeac6d08b4eaa25213082ba59224daf2b065');
 const t=F.instrumentOriginal(original.toString());A.ok(t.split('\n')[34].includes('assert.equal(paid.shared.cash,paid.live.cash)'));A.equal(plan.length,22);A.equal(new Set(plan.map(x=>x.join(':'))).size,22);
 console.log('GUARD_R2_STATIC_ORIGINAL_LINE35_UNCHANGED 22 scoped lanes; strict8 mirrors retained; no browser');process.exit(0);
}
A.equal(process.argv[2],'--actual');A.equal(process.env.GITHUB_ACTIONS,'true');A.equal(process.env.GUARD_R2_NATIVE_GO,'d3271a102e5af299964fca2a31aa93a22f686788:852f61bae18a3b407b85892fe4f8ab8c2d75da21');
const root=P.resolve(process.argv[3]),base=P.resolve(process.argv[4]),out=P.resolve(process.argv[5]),bind=JSON.parse(fs.readFileSync(P.join(root,'bound.json')));
A.equal(bind.main,'d3271a102e5af299964fca2a31aa93a22f686788');A.equal(bind.currentTree,'216c31d65c960d791eb761074185ab8a60c5f75b');A.equal(bind.sourceOnlyTree,'d69fdf3cdf1906a84e2e46fc96d56be9f404b227');A.equal(bind.all4Exact,true);
for(const n of ['old-on','old-off','new-on','new-off']){const got=sha(fs.readFileSync(P.join(root,n,'index.html')));A.equal(got,bind.modes[n].standaloneSHA);A.equal(got,expected[n]);}
fs.mkdirSync(out);let rows=[];const save=()=>fs.writeFileSync(P.join(out,'summary.json'),JSON.stringify({scope:'CONTROLLED_BROWSER_R2_GUARD, ORIGINAL LINE35 STRICT, NONMERGE',plan,rows},null,2));
(async()=>{const b=await require('playwright').chromium.launch();try{for(const [i,p]of plan.entries()){const [mode,kind]=p,label=String(i+1).padStart(2,'0')+'-'+mode+'-'+kind,d=P.join(root,mode),sub=P.join(out,label);fs.mkdirSync(sub);const row={label,mode,kind,beginUTC:new Date().toISOString()};
 try{let r;if(kind==='normal'){await F.originalNormal(b,d);r={originalPositive:true};}else if(kind.startsWith('oldFault-'))r=await F.oldFault(b,d,kind.split('-')[1],sub);else if(kind==='unavailable')r=await F.unavailableSingle(b,d,sub);else if(kind==='strict')r=await F.strict(b,d,sub,base);else r=await F.verifyLegacy(b,d,kind,sub);row.pass=true;row.result=r;}
 catch(e){row.pass=false;row.error=String(e.stack||e);}row.endUTC=new Date().toISOString();rows.push(row);save();console.log(JSON.stringify(row));}
 }finally{await b.close();save()}A.equal(rows.length,plan.length);A.equal(rows.filter(r=>r.pass).length,plan.length,'original/controlled guard gate NG preserved');})().catch(e=>{console.error(e);process.exitCode=1});
