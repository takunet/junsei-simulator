'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),G=require('./v5.cjs');
const card=require('./card-legacy-fixture.json'),S=require('./settlement.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
// Exact ancestor's real finance engine creates an isolated, funded account
// and pending order before browser start. This seed is never rewritten later.
function makeSeed(E,Writer,Host){
 let s={version:5,gameMode:'free',day:8,clockMin:540,walletYen:150000,lifeSavings:9500,cashLedger:[],balls:0,sandCreditYen:0,totalInvestedYen:0,totalBallsShot:0,totalBallsWon:0,totalSpins:0,totalNormalSpins:0,junDebt:0,heldPrizes:{gold5000:0,silver1000:0,bronze200:0},rpg:{"prologueSeen":true,"timeSlot":0,"hp":90,"commu":12,"social":15,"career":"student","credits":8,"gpa":1.15,"univAttended":0,"halowsShifts":0,"halowsScoreSum":0,"halowsRank":1,"workDays":0,"interviewsFailed":0,"momTrust":75,"pocketCooldown":0,"parentsBanDays":0,"parentLoansTaken":0,"parentLoanCooldown":0,"momFoodDays":0,"roomLootFound":{},"collectorVisits":0,"royaleTrophies":1200,"royaleWins":0,"royaleLosses":0,"royaleDeckLevel":1,"tissues":4,"selfReliefCount":0,"mirrorTrainDay":0,"mirrorTrainCount":0,"debtMilestones":{},"slotSpins":0,"slotProfit":0,"horseRaces":0,"horseProfit":0,"boatRaces":0,"boatProfit":0,"casinoHands":0,"casinoProfit":0,"kenjiTip":"","parlorHeat":0,"parlorBanUntilDay":0,"arrestCount":0,"expelledByCrime":false,"kobanPrayDay":0,"parlorFloor":null,"diary":["隔離遊技検証"]},settings:{sound:true,bgm:false,ambience:false,flashLevel:'max'},lastSavedAt:2};
 s=E.create(s,23,'123456789012345678901234');
 const go=cmd=>s=E.applyReviewed(s,E.token(s.junTradeV1),cmd,cmd.type==='tick'?null:E.review(s,cmd));
 go({type:'deposit',amount:20000});go({type:'tick'});
 go({type:'reserve',intent:'entry',kind:'limit',pair:'USD/JPY',side:1,size:100,lev:5,position:null,target:1,ttl:240});
 s={...s,freeSaveHeadVersion:1,junTradeLinkV1:2,junTradeTickWall:1700000000};
 const a=E.validate(s);A.equal(a.v,6);A.equal(a.pending.target,1);A.equal(a.cash,20000);
 // Generate the canonical linked backup through the *actual* writer
 // createGate.commit, not by bypassing bootstrap or writing a fake envelope.
 const prior={...s,lastSavedAt:1},headRaw=JSON.stringify(s),priorRaw=JSON.stringify(prior);
 const writer=Writer.withFinance(x=>{Host.validateIntegrated(E,x);return true});
 A.deepEqual(Host.validateIntegrated(E,s),a);A.deepEqual(Host.validateIntegrated(E,prior),a);
 A.equal(writer.inspect(headRaw).marked,true);A.equal(writer.inspect(priorRaw).marked,true);
 const data=new Map([[G.fk,priorRaw]]),localStorage={getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 let mirrored=null;const gate=writer.createGate({localStorage},G.fk,priorRaw,priorRaw,{finance:true,mirror:x=>{mirrored={raw:x.raw,previous:x.previous}}});
 A.equal(gate.canTrade,true);A.equal(gate.commit(headRaw),true);A.equal(gate.head,headRaw);A.equal(data.get(G.fk),headRaw);
 const backupRaw=data.get(G.fk+'::backup');A.deepEqual(mirrored,{raw:headRaw,previous:backupRaw});
 A.deepEqual(JSON.parse(backupRaw),{version:6,format:'junsei:linked-free:previous-v5:1',previousFreeV5:priorRaw});
 const story={version:5,day:29,walletYen:123456,junDebt:650000,settings:{sound:false,bgm:false,flashLevel:'mild'},rpg:{career:'student',credits:38,timeSlot:0,prologueSeen:true,gpa:1.15,hp:82,diary:[]},lastSavedAt:1};
 const fixture={head:s,prior,headRaw,backupRaw,story,card};
 const raw={ls:headRaw,backup:backupRaw,ss:headRaw,ssBackup:backupRaw,window:headRaw,windowBackup:backupRaw,idb:headRaw,idbBackup:backupRaw};
 const generated=verifySeedRaw(writer,Host,E,fixture,raw);
 return {...fixture,generated};
}
function verifySeedRaw(writer,Host,E,fixture,raw){
 for(const k of ['ls','ss','window','idb'])A.equal(raw[k],fixture.headRaw,k+' canonical head');
 for(const k of ['backup','ssBackup','windowBackup','idbBackup'])A.equal(raw[k],fixture.backupRaw,k+' guarded prior');
 const h=writer.inspect(raw.ls),p=writer.inspect(JSON.parse(raw.backup).previousFreeV5);
 A.equal(h.kind,'ok');A.equal(p.kind,'ok');A.equal(h.marked,true);A.equal(p.marked,true);A.ok(h.stamp>p.stamp);
 A.deepEqual(Host.validateIntegrated(E,h.body),E.validate(fixture.head));A.deepEqual(Host.validateIntegrated(E,p.body),E.validate(fixture.prior));
 const rows=[['local','ls'],['local::backup','backup'],['session','ss'],['session::backup','ssBackup'],['window.latest','window'],['window.backup','windowBackup'],['IDB','idb'],['IDB::backup','idbBackup']].map(([source,k])=>({source,available:true,present:true,raw:raw[k]}));
 const plan=writer.plan(rows,true);A.equal(plan.ok,true,'official writer blocked canonical fixture: '+plan.why);A.equal(plan.raw,fixture.headRaw);A.equal(plan.head,fixture.headRaw);
 return {officialPlan:plan,headMarker:h.marked,priorMarker:p.marked,guard:JSON.parse(raw.backup).format,allEightRaw:raw,allEightSHA:Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,sha(Buffer.from(v))])),hostValidate:true};
}
async function seed(p,origin,fixture,Writer,Host,E){
 await p.goto(origin+'/__qa-seed/');
 await p.evaluate(async({f,fk,sk})=>{
   // Exactly the linked V5 current and protective previous envelope emitted
   // by the official writer. Initial synthetic profile only; no subsequent
   // write, reset, seed repair or modification after the game is loaded.
   const h=f.headRaw,b=f.backupRaw,story=JSON.stringify(f.story);
   if(localStorage.getItem(fk)!==null||sessionStorage.getItem(fk)!==null||window.name)throw Error('not a clean isolated seed origin');
   localStorage.setItem(fk,h);localStorage.setItem(fk+'::backup',b);sessionStorage.setItem(fk,h);sessionStorage.setItem(fk+'::backup',b);
   window.name='__JUN_PROFILES_V1__:'+JSON.stringify({story:{},free:{latest:h,backup:b}});
   localStorage.setItem(sk,story);localStorage.setItem(sk+'::backup',story);
   localStorage.setItem('junsei.setouchi-card-lab.v1',JSON.stringify(f.card));
   await new Promise((resolve,reject)=>{const q=indexedDB.open('JunchanAutoSaveDB',1);q.onerror=()=>reject(q.error);q.onupgradeneeded=()=>q.result.createObjectStore('saves');q.onsuccess=()=>{const d=q.result,t=d.transaction('saves','readwrite'),o=t.objectStore('saves');for(const [k,v]of [[fk,h],[fk+'::backup',b],[sk,story],[sk+'::backup',story]])o.put(v,k);t.oncomplete=()=>{d.close();resolve()};t.onerror=t.onabort=()=>reject(t.error)}});
 },{f:fixture,fk:G.fk,sk:G.sk});
 const x=await G.persisted(p),raw={ls:x.local,backup:x.backup,ss:x.session,ssBackup:x.sessionBackup,window:x.profile?.latest,windowBackup:x.profile?.backup,idb:x.idb.head,idbBackup:x.idb.backup};
 const writer=Writer.withFinance(y=>{Host.validateIntegrated(E,y);return true}),actual=verifySeedRaw(writer,Host,E,fixture,raw);
 const inert=await G.inactive(p),storyIDBOriginal=await p.evaluate(async sk=>new Promise((resolve,reject)=>{const r=indexedDB.open('JunchanAutoSaveDB',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('saves','readonly'),o=t.objectStore('saves'),a=o.get(sk),b=o.get(sk+'::backup');t.oncomplete=()=>{db.close();resolve([a.result,b.result])};t.onabort=t.onerror=()=>{db.close();reject(t.error)}}}),G.sk);A.deepEqual(storyIDBOriginal,[inert.story,inert.storyBackup]);
 return {inert,proof:{generated:fixture.generated,actual,inertOriginal:inert,storyIDBOriginal,initialHostShape:{wallet:fixture.head.walletYen,account:fixture.head.junTradeV1.cash,pending:fixture.head.junTradeV1.pending,seed:fixture.head.junTradeV1.seed,run:fixture.head.junTradeV1.run,mode:fixture.head.gameMode}}};
}
// Observe actual successful Canvas text paints, not synthetic stops or forced
// random results. A frame ends at the real reserve-rail text. Renderer draws
// 1 glyph for a stopped symbol, 2 neighbouring glyphs while rolling.
function installReadout(){
 const proto=CanvasRenderingContext2D.prototype,orig=proto.fillText;
 const q={frames:[],total:0,overflow:false,active:false,digits:[],last:null};
 window.__qaReadout=q;
 proto.fillText=function(...a){
  const ret=orig.apply(this,a);
  if(!q.active||this.canvas?.id!=='gameCanvas'||!window.__JUN_CORE?.sfx.seated)return ret;
  const s=String(a[0]),m=s.match(/^(\d+)\/10$/),core=window.__JUN_CORE.getSave();
  if(/^[1-9]$/.test(s)&&/\b5[3-7](?:\.\d+)?px\b/.test(this.font)&&this.textAlign==='center'&&a[1]===0&&a[2]===0){
    const t=this.getTransform();q.digits.push({n:Number(s),x:Math.round(t.e*100)/100,y:Math.round(t.f*100)/100});
  }
  if(m){
    const next={t:performance.now(),spin:core.totalSpins,reserve:Number(m[1]),digits:q.digits.slice(),stage:document.getElementById('pachiStoryCaption')?.dataset?.tier??null};q.digits=[];
    q.total++;q.last=next;if(q.frames.length<12000)q.frames.push(next);else q.overflow=true;
  }
  return ret;
 };
}
function installAudio(){
 const s=window.__JUN_CORE.sfx,proto=AudioBufferSourceNode.prototype,start=proto.start,stop=proto.stop;
 const q={events:[],calls:{},overflow:false},nodes=new WeakMap();let active=null,id=0;
 function emit(kind,x){if(q.events.length>=12000){q.overflow=true;return}q.events.push({kind,at:performance.now(),...x})}
 for(const method of ['shoot','nailClink','raikoStartFoley','stopPachinkoFoley','stopCabinetSamples']){
    const f=s[method];if(typeof f!=='function')continue;
    s[method]=function(...args){q.calls[method]=(q.calls[method]||0)+1;if(method.startsWith('stop'))emit('stopMethod',{method,seated:!!s.seated});const prior=active;active=method;try{return f.apply(this,args)}finally{active=prior}};
 }
 proto.start=function(...args){
   const ret=start.apply(this,args);
   const voice=/\bstartBuffer\b/.test(new Error().stack||''),method=active||(voice?'storyVoice':null);
   if(method&&['shoot','nailClink','raikoStartFoley','storyVoice'].includes(method)){
     const key=++id,buffer=this.buffer;let peak=0;if(buffer?.length){const pcm=buffer.getChannelData(0);for(let k=0;k<pcm.length;k+=Math.max(1,Math.floor(pcm.length/64)))peak=Math.max(peak,Math.abs(pcm[k]));}
     nodes.set(this,key);emit('start',{id:key,method,duration:buffer?.duration||0,peak,context:this.context.state,quiet:window.__JUN_CORE.getSave().settings.flashLevel==='mild'||matchMedia('(prefers-reduced-motion: reduce)').matches,sound:window.__JUN_CORE.getSave().settings.sound,seated:!!s.seated});
     this.addEventListener('ended',()=>emit('ended',{id:key}),{once:true});
   }return ret;
 };
 proto.stop=function(...args){const ret=stop.apply(this,args),i=nodes.get(this);if(i)emit('stop',{id:i,method:active});return ret;};
 window.__qaAudio=()=>({...q,seated:!!s.seated,legacyCabinetSamples:s.cabinetSamples?.size??0,context:s.ctx?.state});
 return true;
}
function actualStop(frames,startSpin,speed){
 let activeSpin=null,seenMoving=false,stable=null,highest=0,completed=null;
 for(const f of frames){
    if(!(f.reserve>=0&&f.reserve<=10))throw Error('rendered reserve overflow');
    highest=Math.max(highest,f.reserve);
    if(f.spin<=startSpin)continue;
    // An increment proves the previous actual lottery finished rather than
    // only holding its three glyphs during a pseudo-repeat. Only a stable
    // interval immediately preceding that increment qualifies.
    if(activeSpin!==f.spin){
      if(stable?.qualified)completed={spin:activeSpin,stopped:stable.key,holdObservedMs:stable.duration,frames:stable.count,highest,hasMoving:true,nextSpin:f.spin};
      if(completed)return completed;
      activeSpin=f.spin;seenMoving=false;stable=null;
    }
    if(f.digits.length>3){seenMoving=true;stable=null;continue;}
    if(!seenMoving||f.digits.length!==3||!f.digits.every((d,i)=>i===0||d.x>f.digits[i-1].x)){stable=null;continue;}
    const key=f.digits.map(x=>x.n).join('');
    if(!stable||stable.key!==key)stable={key,at:f.t,count:1,duration:0,qualified:false};else{stable.count++;stable.duration=f.t-stable.at;}
    if(speed===1?stable.count>=1:stable.count>=3&&stable.duration>=250)stable.qualified=true;
 }
 return null;
}
function preserveEconomy(E,before,after,{street=false}={}){
 A.deepEqual(E.validate(after),E.validate(before),'inactive FX account/position/pending changed');
 for(const key of ['junTradeLinkV1','junTradeTickWall','totalInvestedYen'])A.equal(after[key],before[key],key);
 for(const k of ['lifeSavings','sandCreditYen','heldPrizes'])A.deepEqual(after[k],before[k],k);
 if(!street){A.equal(after.walletYen,before.walletYen);A.deepEqual(after.cashLedger,before.cashLedger);}
 const shot=after.totalBallsShot-before.totalBallsShot,won=after.totalBallsWon-before.totalBallsWon;
 A.ok(Number.isSafeInteger(shot)&&shot>=0&&Number.isSafeInteger(won)&&won>=0);
 A.equal(after.balls,before.balls-shot+won,'actual ball accounting');
 return {shot,won,balls:after.balls};
}
async function flash(r,want){
 await r.click('#dataBtn');await r.click('.dtab[data-tab=custom]');
 const p=r.page;const now=await p.evaluate(()=>window.__JUN_CORE.getSave().settings.flashLevel);
 if(now!==want)await r.click('#cfgFlashBtn');
 A.equal(await p.evaluate(()=>window.__JUN_CORE.getSave().settings.flashLevel),want);await r.click('#drawerCloseBtn');
}
async function playSpeed(r,E,speed,{maxMs=45000}={}){
 const p=r.page,start=await G.snap(p);
 if((await p.locator('#speedBtn').innerText()).trim()!==speed+'x')await r.click('#speedBtn');
 A.equal((await p.locator('#speedBtn').innerText()).trim(),speed+'x');
 await p.evaluate(()=>{window.__qaReadout.frames=[];window.__qaReadout.digits=[];window.__qaReadout.total=0;window.__qaReadout.overflow=false;window.__qaReadout.active=true});
 await r.click('#leftPresetBtn');await r.click('#autoBtn');
 let result=null,done=null,cursor=0,all=[];
 const begin=Date.now();
 try{
   while(Date.now()-begin<maxMs){
      await p.waitForTimeout(200);
      const raw=await p.evaluate(cursor=>({frames:window.__qaReadout.frames.slice(cursor),overflow:window.__qaReadout.overflow,total:window.__qaReadout.total}),cursor);
      A.equal(raw.overflow,false);all.push(...raw.frames);cursor+=raw.frames.length;A.equal(cursor,raw.total);
      A.ok(raw.frames.every(x=>x.reserve>=0&&x.reserve<=10),'actual visible reserve bounds');
      result=actualStop(all,start.totalSpins,speed);
      if(result&&all.some(x=>x.reserve>0)){done=Date.now();break;}
   }
 }finally{
   if(await p.locator('#autoBtn').getAttribute('aria-pressed')==='true')await r.click('#autoBtn');
   await p.evaluate(()=>window.__qaReadout.active=false);
 }
 if(r.naturalTrace){r.naturalTrace.stages.push({label:'speed-'+speed,observed:!!done,actualStop:result,frames:all.length,maxReserve:all.length?Math.max(...all.map(x=>x.reserve)):0});if(!result||!done)r.naturalTrace.failedSpeedFrames=all;}
 A.ok(result,'no genuine rolling → readable stopped result');A.ok(done,'no naturally displayed held reserve');
 const after=await G.snap(p),money=preserveEconomy(E,start,after);A.ok(money.shot>0);A.ok(after.totalSpins>start.totalSpins);
 return {speed,start,after,money,result,observedReserveMax:Math.max(...all.map(x=>x.reserve)),frames:all,begin:new Date(begin).toISOString(),end:new Date(done).toISOString()};
}
function exitEvidence(audio,boundary,{qAt,mutedAt}){
 A.ok(boundary.click?.trusted&&boundary.click.seated&&Number.isFinite(boundary.armedAt)&&Number.isFinite(boundary.click.at)&&boundary.click.at>=boundary.armedAt,'no actual trusted seated exit click');
 const t=boundary.click.at;A.equal(audio.overflow,false);A.equal(audio.seated,false);A.equal(audio.legacyCabinetSamples,0);
 const stops=audio.events.filter(e=>e.kind==='stopMethod'&&e.at>=t&&e.seated===false);
 for(const name of ['stopPachinkoFoley','stopCabinetSamples'])A.ok(stops.some(e=>e.method===name),'missing actual exit stop '+name);
 A.ok(!audio.events.some(e=>e.kind==='start'&&e.at>=t),'audio started after cabinet exit');
 A.ok(audio.events.filter(e=>e.kind==='start').every(e=>audio.events.some(z=>z.id===e.id&&z.at>=e.at&&(z.kind==='ended'||z.kind==='stop'))),'cabinet source still active after exit');
 A.ok(!audio.events.some(e=>e.kind==='start'&&e.method==='storyVoice'&&(e.quiet||!e.sound||!e.seated||e.at>=qAt)),'story voice began in quiet/mute/exit');
 A.ok(!audio.events.some(e=>e.kind==='start'&&e.method==='shoot'&&!e.sound&&e.at>=mutedAt),'shot sample after audio-off');
 return {trustedExitAt:t,realExitStopMethods:stops,postExitStarts:0,legacyCabinetSamples:0,seated:false};
}
async function natural(r,E,inert,capture,{observed=false,firstSpeedMaxMs=45000}={}){
 A.ok(firstSpeedMaxMs===45000||firstSpeedMaxMs===90000,'only independently approved observation bounds');
 const p=r.page,machine=await p.evaluate(()=>window.__JUN_PACHI_MACHINE?.no);A.ok(machine===103||machine===106);
 const trace=r.naturalTrace=S.createTrace(machine);
 await p.evaluate(installReadout);A.equal(await p.evaluate(installAudio),true);
 const initial=await G.snap(p),entry=await G.strictSave(p,'seat-before-loan',initial,inert);trace.entry=entry;trace.initial=initial;
 A.equal(initial.sandCreditYen,0);await r.click('#loanBallsBtn');
 await p.waitForFunction(n=>window.__JUN_CORE.getSave().balls===n+125,initial.balls,{timeout:15000});
 const loan=await G.snap(p);
 A.equal(initial.walletYen-loan.walletYen,1000);A.equal(loan.balls-initial.balls,125);A.equal(loan.totalInvestedYen-initial.totalInvestedYen,1000);
 A.equal(loan.sandCreditYen,500);A.deepEqual(loan.cashLedger,[...initial.cashLedger,{day:loan.day,delta:-1000,balance:loan.walletYen}].slice(-24));A.deepEqual(E.validate(loan),E.validate(initial));A.equal(loan.lifeSavings,initial.lifeSavings);trace.loan=loan;
 const speeds=[await playSpeed(r,E,1,{maxMs:firstSpeedMaxMs})],beforeSecond=await G.snap(p);
 // The remaining 500 game-yen deposit buys a second real 125 balls. This
 // keeps the faster run funded without a rigged RNG or a new wallet debit.
 await r.click('#loanBallsBtn');await p.waitForFunction(()=>window.__JUN_CORE.getSave().sandCreditYen===0,null,{timeout:15000});
 const secondLoan=await G.snap(p),secondShot=secondLoan.totalBallsShot-beforeSecond.totalBallsShot,secondWon=secondLoan.totalBallsWon-beforeSecond.totalBallsWon;
 A.equal(secondLoan.balls,beforeSecond.balls+125-secondShot+secondWon);
 A.equal(beforeSecond.sandCreditYen,500);A.equal(secondLoan.walletYen,beforeSecond.walletYen);A.equal(secondLoan.totalInvestedYen,beforeSecond.totalInvestedYen);
 A.deepEqual(E.validate(beforeSecond),E.validate(secondLoan));A.deepEqual(secondLoan.cashLedger,beforeSecond.cashLedger);
 speeds.push(await playSpeed(r,E,3));
 trace.secondLoan=secondLoan;trace.speeds=speeds.map(v=>({speed:v.speed,money:v.money,result:v.result,observedReserveMax:v.observedReserveMax}));
 // Keep observing the *real* last reserve glyphs during the final natural
 // quiet/mute shots, until the trusted exit click; no simulation state write.
 await p.evaluate(()=>{const q=window.__qaReadout;q.frames=[];q.total=0;q.digits=[];q.overflow=false;q.active=true});
 await p.waitForFunction(()=>window.__qaAudio().events.some(e=>e.kind==='start'&&e.method==='shoot'&&e.context==='running'&&e.peak>0&&e.duration>0),null,{timeout:5000});
 const quiet={before:await G.snap(p)};
 await flash(r,'mild');quiet.after=await G.snap(p);A.deepEqual(E.validate(quiet.before),E.validate(quiet.after));A.equal(quiet.after.settings.flashLevel,'mild');
 const qAt=await p.evaluate(()=>performance.now());
 await r.click('#shootBtn');await p.waitForTimeout(350);
 const mutedAt=await p.evaluate(()=>performance.now());await r.click('#soundToggleBtn');
 A.equal(await p.evaluate(()=>window.__JUN_CORE.getSave().settings.sound),false);await r.click('#shootBtn');await p.waitForTimeout(350);
 const cabinet=await G.snap(p),afterSecond=preserveEconomy(E,secondLoan,cabinet),shot={shot:cabinet.totalBallsShot-loan.totalBallsShot,won:cabinet.totalBallsWon-loan.totalBallsWon,balls:cabinet.balls,afterSecond};
 A.ok(shot.shot>0);A.equal(cabinet.balls,loan.balls+125-shot.shot+shot.won);A.equal(cabinet.walletYen,loan.walletYen);A.equal(cabinet.sandCreditYen,0);
 const screenshot=await capture('cabinet');trace.cabinet=cabinet;trace.cabinetScreenshot=screenshot;
 // The wall-time anchor is armed before the ordinary Playwright action,
 // then recorded in the actual trusted DOM capture phase, before the
 // existing button's handler. Earlier quiet/mute/round stops cannot pass.
 const armedAt=await p.evaluate(machine=>{
   const x=window.__qaExitBoundary={armedAt:performance.now(),click:null};
   const mark=e=>{if(!e.target?.closest?.('#pachiFloorBtn'))return;
     const core=window.__JUN_CORE,body=JSON.parse(JSON.stringify(core.getSave())),stamp=body.lastSavedAt;delete body.lastSavedAt;
     const other=machine===103?106:103,shown=window.__qaReadout?.last;
     x.click={at:performance.now(),trusted:e.isTrusted,seated:!!core.sfx.seated,sound:body.settings.sound,machine:window.__JUN_PACHI_MACHINE?.no,other,busy:core.raikoSwitchBlocker(other),auto:document.getElementById('autoBtn')?.getAttribute('aria-pressed'),visible:shown?{spin:shown.spin,reserve:shown.reserve,at:shown.t}:null,stamp,body};
     document.removeEventListener('click',mark,true);
   };document.addEventListener('click',mark,true);return x.armedAt;
 },machine);
 await r.click('#pachiFloorBtn');
 const boundary=await p.evaluate(()=>window.__qaExitBoundary);
 A.equal(boundary.armedAt,armedAt);A.ok(boundary.click?.trusted&&boundary.click.seated&&Number.isFinite(boundary.click.at)&&boundary.click.at>=armedAt,'no actual trusted seated exit click');
 await p.waitForFunction(exitAt=>{const a=window.__qaAudio(),after=a.events.filter(e=>e.at>=exitAt&&e.kind==='stopMethod'&&e.seated===false);return !a.seated&&a.legacyCabinetSamples===0&&['stopPachinkoFoley','stopCabinetSamples'].every(m=>after.some(e=>e.method===m))&&a.events.filter(e=>e.kind==='start').every(e=>a.events.some(t=>t.id===e.id&&(t.kind==='ended'||t.kind==='stop')))},boundary.click.at,{timeout:5000});
 await p.waitForTimeout(350);const atExit=await p.evaluate(()=>window.__qaAudio());
 const exitImmediate=exitEvidence(atExit,boundary,{qAt,mutedAt});
 A.equal(boundary.click.machine,machine);A.equal(boundary.click.auto,'false');A.ok(boundary.click.visible&&boundary.click.visible.reserve>=0&&boundary.click.visible.reserve<=10&&boundary.click.visible.at<=boundary.click.at&&boundary.click.at-boundary.click.visible.at<500,'missing real recent reserve glyph at trusted exit');
 trace.boundary={armedAt,click:S.markLive(trace,'trusted-exit-click',boundary.click),trusted:boundary.click.trusted,sound:boundary.click.sound};S.anchorFlight(trace,boundary.click);trace.exitImmediate=exitImmediate;
 await p.evaluate(()=>window.__qaReadout.active=false);
 await S.checkpoint(p,trace,'floor-after-trusted-exit',E);
 await r.click('#subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'hidden'});await p.locator('#rpgShell:not(.hidden)').waitFor({state:'visible'});
 await S.checkpoint(p,trace,'street-immediate',E); // not the final save: old table may still finish its real committed work
 const end=await S.settleStreet(p,E,trace,boundary.click.body);A.deepEqual(E.validate(end),E.validate(initial));A.equal(end.lifeSavings,initial.lifeSavings);
 const saved=await G.strictSave(p,'street-settled-before-reload',end,inert);trace.saved=saved;
 A.equal(saved.canonicalV5,G.normalizedDigest(JSON.stringify(end)));
 // No start allowed throughout naturally detached settlement and passive save.
 const audio=await p.evaluate(()=>window.__qaAudio());
 const exitFinal=exitEvidence(audio,boundary,{qAt,mutedAt});trace.exitFinal=exitFinal;trace.audioBeforeReload=audio;
 const pre=await S.checkpoint(p,trace,'street-last-before-reload',E);A.deepEqual(pre.before.body,end);A.deepEqual(pre.after.body,end);A.ok(S.ready(pre),'latest settled 8 mirrors diverged before reload');
 A.ok(trace.flight.firstIdleAt!==null&&trace.flight.transitions>=4);trace.flight.closed=true;
 const normalized=S.expectedReload(end);
 trace.reloadExpectation={before:end,expected:normalized,preDigest:saved.canonicalV5,expectedDigest:G.normalizedDigest(JSON.stringify(normalized)),clock:{before:end.clockMin,after:normalized.clockMin},sanity:{before:end.sanity,after:normalized.sanity}};
 await p.reload({waitUntil:'domcontentloaded'});await p.locator('#titleContinueBtn').waitFor({state:'visible'});
 const title=await G.snap(p);trace.reloadActual=title;await S.checkpoint(p,trace,'title-immediate');
 A.deepEqual(title,normalized,'entire official normalized live body after reload');
 const reloaded=await G.strictSave(p,'title-after-reload-normalized',normalized,inert);trace.reloaded=reloaded;
 A.equal(reloaded.canonicalV5,trace.reloadExpectation.expectedDigest);A.deepEqual(await G.snap(p),normalized);
 return {mode:observed?'observed QA':'untouched product',initial,entry,loan,beforeSecond,secondLoan,speeds,quiet,shot,cabinet,screenshot,end,saved,reloaded,exit:{boundary,exitImmediate,exitFinal},audio,trace};
}
// Separate bounded natural opportunity observation: no fixtures/tickets/clock
// injected; success counted only from the real router's committed seals.
async function promotion(r,cap){
 const p=r.page;let since,events=[],observed=[],shots;
 await p.evaluate(()=>{window.__qaSeals=[];window.__qaSealFrames={};window.__qaRaikoR1Seal=x=>{
   if(window.__qaSeals.length>=1200)return;
   const mark={...x,wall:performance.now()};window.__qaSeals.push(mark);
   if(x.grade==='red'&&!x.promotion||x.grade==='gold'&&x.promotion){
     const key=x.turn+':'+x.family+':'+x.grade;
     if(Object.keys(window.__qaSealFrames).length>=80||Object.hasOwn(window.__qaSealFrames,key))return;
     requestAnimationFrame(()=>{const c=document.getElementById('gameCanvas');if(c?.width&&c.height)window.__qaSealFrames[key]={wall:performance.now(),width:c.width,height:c.height,png:c.toDataURL('image/png').split(',')[1]};});
   }
  };});
 if((await p.locator('#speedBtn').innerText()).trim()!=='3x')await r.click('#speedBtn');
 const initial=await G.snap(p);
 await r.click('#loanBallsBtn');await p.waitForFunction(n=>window.__JUN_CORE.getSave().balls===n+125,initial.balls,{timeout:15000});
 await r.click('#leftPresetBtn');await r.click('#autoBtn');since=Date.now();let added=false;
 try{
  while(Date.now()-since<90000){
   await p.waitForTimeout(150);
   events=await p.evaluate(()=>window.__qaSeals);
   const s=await G.snap(p);if(s.totalSpins-initial.totalSpins>=30)break;
   shots=s.totalBallsShot-initial.totalBallsShot;if(!added&&s.balls<30&&s.sandCreditYen===500){await r.click('#loanBallsBtn');added=true;}
   for(const gold of events.filter(x=>x.grade==='gold'&&x.promotion)){
    const red=events.find(x=>x.grade==='red'&&!x.promotion&&x.turn===gold.turn&&x.family===gold.family&&x.wall<gold.wall);
    A.ok(red,'promotion lacks actual prior red commit');A.equal(red.id,red.family+'-B');A.equal(gold.id,gold.family+'-C');A.ok(!red.quiet&&!gold.quiet);
    if(!observed.some(x=>x.gold.turn===gold.turn&&x.gold.family===gold.family)){const frames=await p.evaluate(({red,gold})=>({red:window.__qaSealFrames[red.turn+':'+red.family+':red']??null,gold:window.__qaSealFrames[gold.turn+':'+gold.family+':gold']??null}),{red,gold});
      A.ok(frames.red&&frames.gold&&frames.red.wall>=red.wall&&frames.gold.wall>=gold.wall&&frames.gold.wall-gold.wall<360,'natural committed transition frame not retained within 360ms');
      observed.push({red,gold,frames,screenshot:await cap('natural-promotion')});break;}
   }
   if(observed.length)break;
  }
 }finally{if(await p.locator('#autoBtn').getAttribute('aria-pressed')==='true')await r.click('#autoBtn');}
 return {status:observed.length?'observed':'UNOBSERVED',boundedWallMs:Date.now()-since,actualShots:shots||0,seals:events,observed,scope:'natural UI/real router; no force or synthetic ticket'};
}
module.exports={makeSeed,verifySeedRaw,seed,installReadout,installAudio,actualStop,preserveEconomy,flash,exitEvidence,natural,promotion};
