'use strict';
const A=require('node:assert/strict'),G=require('./v5.cjs'),N=require('./natural.cjs'),S=require('./settlement.cjs');
async function run(r,E,capture){
 const p=r.page,no=await p.evaluate(()=>window.__JUN_PACHI_MACHINE?.no);A.ok(no===101||no===102);
 A.equal(await p.evaluate(()=>typeof window.__qaR8Fixture),'undefined');
 A.equal(await p.evaluate(N.installAudio),true);
 const before=await G.snap(p);A.ok(E.validate(before));A.equal(before.sandCreditYen,0);
 const entry=await G.strictSave(p,'other-seat-entry',before,r.inert);
 await r.click('#loanBallsBtn');await p.waitForFunction(n=>window.__JUN_CORE.getSave().balls===n+125,before.balls,{timeout:15000});
 const loan=await G.snap(p);A.equal(before.walletYen-loan.walletYen,1000);A.equal(loan.balls-before.balls,125);A.deepEqual(E.validate(loan),E.validate(before));
 await r.click('#shootBtn');await p.waitForFunction(n=>window.__JUN_CORE.getSave().totalBallsShot>n,loan.totalBallsShot,{timeout:8000});
 const shot=await G.snap(p);A.ok(shot.totalBallsShot>loan.totalBallsShot);A.equal(shot.walletYen,loan.walletYen);
 // A true press only; no auto fire or injected game result.
 const shotImage=await capture('other-native-shot');
 const armed=await p.evaluate(()=>{const row={click:null};window.__qaOtherExit=row;const f=e=>{if(!e.target?.closest?.('#pachiFloorBtn'))return;row.click={at:performance.now(),trusted:e.isTrusted,seated:window.__JUN_CORE.sfx.seated,shots:window.__JUN_CORE.getSave().totalBallsShot};document.removeEventListener('click',f,true);};document.addEventListener('click',f,true);return performance.now();});
 await r.click('#pachiFloorBtn');const click=await p.evaluate(()=>window.__qaOtherExit.click);A.ok(click?.trusted&&click.seated&&click.at>=armed);
 await p.waitForFunction(()=>!window.__qaAudio().seated&&window.__qaAudio().legacyCabinetSamples===0,null,{timeout:15000});await p.waitForTimeout(350);
 const audio=await p.evaluate(()=>window.__qaAudio());r.otherCabinetAudioEvidence={exitClick:click,after350ms:audio};A.equal(audio.overflow,false);A.ok(!audio.seated);A.equal(audio.legacyCabinetSamples,0);A.ok(!audio.events.some(e=>e.kind==='start'&&e.at>=click.at),'non-Raiko audio started after exit');
 A.ok(audio.events.filter(e=>e.kind==='start').every(e=>audio.events.some(x=>x.id===e.id&&x.at>=e.at&&(x.kind==='ended'||x.kind==='stop'))),'non-Raiko source still active');
 await r.click('#subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'hidden'});
 // Observe a genuine steady post-exit head and a fresh autosave, rather than
 // forcing an immediate save or declaring a partially drained cabinet complete.
 const trace=r.otherCabinetTrace=S.createTrace(no),deadline=Date.now()+45000;let stable=null,stableAt=0,head=null,final=null;
 while(Date.now()<=deadline){const x=await S.checkpoint(p,trace,'other-street-readonly');if(S.ready(x)){
   const body=G.canonical(x.after.body);
   if(stable!==body){stable=body;stableAt=Date.now();head=x.mirrors.local;}
   else if(Date.now()-stableAt>=4500&&x.mirrors.local!==head){final=x;break;}
 }else{stable=null;stableAt=0;head=null;}await p.waitForTimeout(250);}
 A.ok(final,'other cabinet did not reach genuine stable full mirrors in 45s');
 const end=final.after.body;A.deepEqual(E.validate(end),E.validate(before));A.equal(end.walletYen,loan.walletYen);A.equal(end.lifeSavings,before.lifeSavings);
 A.equal(end.totalBallsShot,click.shots,'new physical shots after trusted cabinet exit');A.equal(end.balls,loan.balls-(end.totalBallsShot-loan.totalBallsShot)+(end.totalBallsWon-loan.totalBallsWon));
 A.deepEqual(end.rpg.parlorFloor.pachi.filter(x=>x.no!==no),before.rpg.parlorFloor.pachi.filter(x=>x.no!==no),'other cabinets unaffected');
 const saved=await G.strictSave(p,'other-street-end',end,r.inert);
 const finalAudio=await p.evaluate(()=>window.__qaAudio());r.otherCabinetAudioEvidence.final=finalAudio;A.equal(finalAudio.overflow,false);A.ok(!finalAudio.events.some(e=>e.kind==='start'&&e.at>=click.at));A.ok(!finalAudio.seated);
 const expect=S.expectedReload(end);await p.reload({waitUntil:'domcontentloaded'});await p.locator('#titleContinueBtn').waitFor({state:'visible'});A.deepEqual(await G.snap(p),expect);const reloaded=await G.strictSave(p,'other-reload-exact',expect,r.inert);
 return {status:'OTHER_CABINET_NATIVE_PASS',no,entry,before,loan,shot,shotImage,exitClick:click,audio,finalAudio,end,saved,reloaded,trace};
}
module.exports={run};
