'use strict';
const SaveOwner=require('./save-owner-readout.cjs');
const A=require('node:assert/strict'),G=require('./v5.cjs'),N=require('./natural.cjs'),S=require('./settlement.cjs'),{installAudioObserver}=require('./slot-stop-probe-hooks.cjs');
const names=['赤7','ベル','スイカ','チェリー','ブドウ','王冠','木槌'];
function labels(text){const m=text.match(/^リール左から (.+?)。/);A.ok(m,text);const x=m[1].split('、');A.equal(x.length,3);A.ok(x.every(v=>names.includes(v)||['回転中','制動中'].includes(v)));return x}
function checkAudio(q,order=[0,1,2]){const starts=q.events.filter(e=>e.kind==='bufferStart'&&e.type==='new');A.deepEqual(starts.map(e=>e.i),order);for(const e of starts){A.equal(e.context,'running');A.equal(e.rate,24000);A.equal(e.duration,.155);A.ok(e.peak>0&&e.onsetMs!==null&&e.onsetMs<=10);A.ok(e.startArg!==null&&Math.abs(e.startArg-e.ctxBeforeStart)<.015);}
 A.equal(q.events.filter(e=>e.kind==='legacyReelStop'&&e.type==='new'&&e.audible===false).length,3);A.ok(!q.events.some(e=>e.kind==='oscillatorStart'&&e.type==='new'));A.ok(q.highWater<=3);return starts;
}
function cashout({base,bought,result,total,boundary,end}){
 const x=boundary[0];A.equal(boundary.length,1);A.equal(x.steps,1);const gain=Math.round(total*17.85);
 A.equal(result.walletYen,bought.walletYen);A.equal(x.before.walletYen-bought.walletYen,gain);A.equal(x.before.rpg.slotProfit-base.rpg.slotProfit,gain-1000);A.equal(result.rpg.slotSpins,bought.rpg.slotSpins+1);A.equal(x.before.rpg.slotSpins,result.rpg.slotSpins);
 A.equal(x.before.rpg.hp,Math.max(0,base.rpg.hp-12));A.equal(x.before.rpg.timeSlot,base.rpg.timeSlot);A.equal(x.after.rpg.timeSlot,base.rpg.timeSlot+1);A.equal(x.after.clockMin,780);A.equal(x.after.rpg.slotProfit,x.before.rpg.slotProfit);A.equal(x.after.rpg.slotSpins,x.before.rpg.slotSpins);A.equal(x.after.walletYen,end.walletYen);A.equal(x.after.clockMin,end.clockMin);
 const prefix=bought.cashLedger,ledger=end.cashLedger;A.deepEqual(ledger.slice(0,prefix.length),prefix);let balance=bought.walletYen;for(const row of ledger.slice(prefix.length)){balance+=row.delta;A.equal(row.balance,balance)}A.equal(balance,end.walletYen);
 return {total,gain,net:gain-1000,townEventDelta:x.after.walletYen-x.before.walletYen,slotSpins:1};
}
async function run({p,origin,E,W,F,lane,side,record,capture}){
 const fixture=N.makeSeed(E,W,F),seed=await N.seed(p,origin,fixture,W,F,E);record('seed',seed.proof);
 const L=s=>p.locator(s),at=id=>L('#'+id),reel=at('slot3dCanvas');const tap=async id=>{const l=at(id);await l.waitFor({state:'visible'});A.equal(await l.count(),1);A.ok(await l.isEnabled());await(lane.touch?l.tap():l.click())};
 const snap=()=>G.snap(p);const save=async(n,v)=>record(n,await G.strictSave(p,n,v,seed.inert));
 await p.goto(origin+'/?mode=free',{waitUntil:'domcontentloaded'});await SaveOwner.observe(p,record,'00-save-admission');await tap('titleContinueBtn');for(const id of ['wakeUpStartBtn','morningRiseBtn','leaveRoomToTownBtn'])if(await at(id).isVisible())await tap(id);if(await L('#rpgSubView.open').isVisible())await tap('subViewBackBtn');
 await tap('navWarpBtn');await tap('locPachinko');await tap('tabSlotFloor');const tile=L('#parlorGrid .parlor-mach-card').nth(lane.card);const no=Number(await tile.getAttribute('data-no'));A.ok(Number.isInteger(no));await tile.scrollIntoViewIfNeeded();const hit=await tile.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});A.ok(hit);await(lane.touch?tile.tap():tile.click());A.ok((await at('sitMachineBtn').innerText()).includes(no+'番台'));await tap('sitMachineBtn');await reel.waitFor();
 const base=await snap();A.equal(base.walletYen,fixture.head.walletYen);A.deepEqual(E.validate(base),E.validate(fixture.head));await tap('sBuy50Btn');await p.waitForFunction(()=>Number(document.getElementById('slotCreditSeg').textContent)===46);
 const bought=await snap();A.equal(base.walletYen-bought.walletYen,1000);A.deepEqual(E.validate(bought),E.validate(base));
 await p.waitForFunction(()=>{const s=window.__JUN_CORE.sfx;return s.ctx?.state==='running'&&s.samples?.S100 instanceof AudioBuffer&&s.samples?.clink2 instanceof AudioBuffer;},null,{timeout:15000});
 A.equal(await p.evaluate(installAudioObserver),true);
 const rects={};for(const id of ['sMaxBetBtn','sLeverBtn','sCashoutBtn']){const l=at(id);await l.scrollIntoViewIfNeeded();const q=await l.evaluate(e=>{const r=e.getBoundingClientRect();return{w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}});A.ok(q.w>=44&&q.h>=44&&q.hit,id);rects[id]=q}
 await reel.scrollIntoViewIfNeeded();await capture('01-before-spin',reel);
 await tap('sMaxBetBtn');await tap('sLeverBtn');await p.waitForFunction(()=>document.getElementById('slot3dCanvas').getAttribute('aria-label')?.includes('回転中'));
 await reel.scrollIntoViewIfNeeded();
 const fps=await p.evaluate(async()=>{const z=[];let last=await new Promise(requestAnimationFrame);for(let i=0;i<60;i++){const next=await new Promise(requestAnimationFrame);z.push(next-last);last=next}return z});A.equal(fps.length,60);A.ok(fps.every(x=>Number.isFinite(x)&&x>0));const sorted=fps.slice().sort((a,b)=>a-b);const perf={raw:fps,fps:60000/fps.reduce((a,b)=>a+b,0),p95:sorted[56],scope:'visible native rotating reel plus actual cabinet; no hardware claim'};record('02-native-frames',perf);await capture('02-rotating',reel);
 const stopped=[],order=lane.order;
 for(const i of order){
   const control=at('sStop'+i);await control.scrollIntoViewIfNeeded();
   const box=await control.evaluate(e=>{const r=e.getBoundingClientRect();return{w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}});A.ok(box.w>=44&&box.h>=44&&box.hit);rects['stop'+i]=box;
   const before=labels(await reel.getAttribute('aria-label'));A.equal(before[i],'回転中'); const nav=await control.getAttribute('data-nav-state'); if(nav!==null)A.ok(['next','wait'].includes(nav));
   if(lane.touch||i!==1)await tap('sStop'+i);else{await control.focus();await p.keyboard.press('Enter')}
   A.equal(await control.isDisabled(),true);
   await p.waitForFunction(i=>{const text=document.getElementById('slot3dCanvas')?.getAttribute('aria-label')||'',part=text.match(/^リール左から (.+?)。/)?.[1]?.split('、')[i];return !!part&&!['回転中','制動中'].includes(part)},i,{timeout:12000});
   const after=labels(await reel.getAttribute('aria-label'));A.ok(names.includes(after[i]));for(const q of stopped)A.equal(after[q.i],q.symbol);
   stopped.push({i,symbol:after[i],before,after,nav,disabledAfter:await control.isDisabled()});await capture('03-registered-'+i,reel);
 }
 record('03-native-controls',rects);const result=await snap();
 record('03-before-counter-gate',{side,no,base,bought,result,stopped,perf,aria:await reel.getAttribute('aria-label')});
 A.ok(Number.isSafeInteger(bought.rpg.slotSpins)&&Number.isSafeInteger(result.rpg.slotSpins));A.equal(result.rpg.slotSpins-bought.rpg.slotSpins,1);A.equal(result.walletYen,bought.walletYen);A.deepEqual(E.validate(result),E.validate(base));
 const paid=Number(await at('slotPaySeg').innerText()),total=43+paid;A.ok(Number.isSafeInteger(paid)&&paid>=0);
 await p.waitForFunction(total=>Number(document.getElementById('slotCreditSeg').textContent)+document.querySelectorAll('.slot-bet-led.on').length===total,total,{timeout:10000});
 const image=await reel.evaluate(c=>{const x=c.getContext('2d'),b=x.getImageData(0,0,c.width,c.height).data;let sum=0,lo=255,hi=0;for(let i=0;i<b.length;i+=64){const v=b[i]+b[i+1]+b[i+2];sum+=v;lo=Math.min(lo,v/3);hi=Math.max(hi,v/3)}return{width:c.width,height:c.height,sum,lo,hi,aria:c.getAttribute('aria-label')}});A.ok(image.sum>0&&image.hi-image.lo>30);A.deepEqual(labels(image.aria),stopped.slice().sort((a,b)=>a.i-b.i).map(x=>x.symbol));
 const panel=await at('slotMsg').evaluate(e=>({content:e.textContent,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight}));A.ok(panel.content&&panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1,'readable old status panel');
 const audio=await p.evaluate(()=>__slotAudioQA.read());checkAudio(audio,order);record('04-natural-stop-result',{side,no,base,bought,result,stopped,image,paid,total,panel,audio,perf});await capture('04-final-cabinet',at('slotCabEl'));
 // Native leave/cashout and exact same regular town clock boundary. Observe
 // full live saves before/after existing function, no forced result or RNG.
 await p.evaluate(()=>{const r=window.__JUN_RPG,c=window.__JUN_CORE,old=r.advanceTimeSlot,A=[];const read=()=>JSON.parse(JSON.stringify(c.getSave()));r.advanceTimeSlot=function(...a){const before=read();try{return old.apply(this,a)}finally{A.push({steps:a[0]??1,before,after:read()})}};window.__qaFilmCashout=()=>{r.advanceTimeSlot=old;return A.slice()}});
 await tap('sCashoutBtn');await L('#rpgSubView.open').waitFor({state:'hidden'});const boundary=await p.evaluate(()=>window.__qaFilmCashout()),end=await snap();A.deepEqual(E.validate(end),E.validate(base));
 const paidProof=cashout({base,bought,result,total,boundary,end});record('05-cashout',{boundary,end,paidProof});
 await p.waitForTimeout(350);const exitAudio=await p.evaluate(()=>__slotAudioQA.read());checkAudio(exitAudio,order);A.equal(exitAudio.activeCount,0);record('05-audio-exit',exitAudio);
 const keep=(s,key)=>s.rpg.parlorFloor[key].filter(x=>x.no!==no);A.deepEqual(keep(result,'slot'),keep(bought,'slot'));A.deepEqual(result.rpg.parlorFloor.pachi,bought.rpg.parlorFloor.pachi);
 await SaveOwner.observe(p,record,'05-save-owner-after-exit');await save('05-linked-after-cashout',end);const restored=S.expectedReload(end);await p.reload({waitUntil:'domcontentloaded'});await SaveOwner.observe(p,record,'07-save-readmission');await at('titleContinueBtn').waitFor();A.deepEqual(await snap(),restored);await save('06-real-reload',restored);
 return {pass:true,side,no,stopped:stopped.slice().sort((a,b)=>a.i-b.i).map(x=>x.symbol),nativeAudio:3,perf,form:lane.form,width:lane.width,simulationOnly:true};
}
module.exports={run,labels,checkAudio,cashout};

