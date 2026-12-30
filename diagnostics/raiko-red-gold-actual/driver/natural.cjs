'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),G=require('./v5.cjs');
const card=require('./card-legacy-fixture.json');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
// Exact ancestor's real finance engine creates an isolated, funded account
// and pending order before browser start. This seed is never rewritten later.
function makeSeed(E){
 let s={version:5,gameMode:'free',day:8,clockMin:540,walletYen:150000,lifeSavings:9500,cashLedger:[],balls:0,sandCreditYen:0,totalInvestedYen:0,totalBallsShot:0,totalBallsWon:0,totalSpins:0,totalNormalSpins:0,junDebt:0,heldPrizes:{gold5000:0,silver1000:0,bronze200:0},rpg:{career:'student',hp:90,prologueSeen:true,credits:8,timeSlot:0,diary:['隔離遊技検証']},settings:{sound:true,bgm:false,ambience:false,flashLevel:'max'},lastSavedAt:2};
 s=E.create(s,23,'123456789012345678901234');
 const go=cmd=>s=E.applyReviewed(s,E.token(s.junTradeV1),cmd,cmd.type==='tick'?null:E.review(s,cmd));
 go({type:'deposit',amount:20000});go({type:'tick'});
 go({type:'reserve',intent:'entry',kind:'limit',pair:'USD/JPY',side:1,size:100,lev:5,position:null,target:1,ttl:240});
 s={...s,junTradeLinkV1:2,junTradeTickWall:1700000000};
 const a=E.validate(s);A.equal(a.v,6);A.equal(a.pending.target,1);A.equal(a.cash,20000);
 return {head:s,prior:{...s,lastSavedAt:1},story:{version:5,day:29,walletYen:123456,junDebt:650000,settings:{sound:false,bgm:false,flashLevel:'mild'},rpg:{career:'student',credits:38,timeSlot:0,prologueSeen:true,gpa:1.15,hp:82,diary:[]},lastSavedAt:1},card};
}
async function seed(p,origin,fixture){
 await p.goto(origin+'/__qa-seed/');
 await p.evaluate(async({f,fk,sk})=>{
   const h=JSON.stringify(f.head),b=JSON.stringify(f.prior),story=JSON.stringify(f.story);
   localStorage.setItem(fk,h);localStorage.setItem(fk+'::backup',b);localStorage.setItem(sk,story);localStorage.setItem(sk+'::backup',story);
   localStorage.setItem('junsei.setouchi-card-lab.v1',JSON.stringify(f.card));
   await new Promise((resolve,reject)=>{const q=indexedDB.open('JunchanAutoSaveDB',1);q.onerror=()=>reject(q.error);q.onupgradeneeded=()=>q.result.createObjectStore('saves');q.onsuccess=()=>{const d=q.result,t=d.transaction('saves','readwrite'),o=t.objectStore('saves');for(const [k,v]of [[fk,h],[fk+'::backup',b],[sk,story],[sk+'::backup',story]])o.put(v,k);t.oncomplete=()=>{d.close();resolve()};t.onerror=t.onabort=()=>reject(t.error)}});
 },{f:fixture,fk:G.fk,sk:G.sk});
 return G.inactive(p);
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
async function natural(r,E,inert,capture,{observed=false}={}){
 const p=r.page;
 await p.evaluate(installReadout);A.equal(await p.evaluate(installAudio),true);
 const initial=await G.snap(p),entry=await G.strictSave(p,'seat-before-loan',initial,inert);
 A.equal(initial.sandCreditYen,0);await r.click('#loanBallsBtn');
 await p.waitForFunction(n=>window.__JUN_CORE.getSave().balls===n+125,initial.balls,{timeout:15000});
 const loan=await G.snap(p);
 A.equal(initial.walletYen-loan.walletYen,1000);A.equal(loan.balls-initial.balls,125);A.equal(loan.totalInvestedYen-initial.totalInvestedYen,1000);
 A.equal(loan.sandCreditYen,500);A.deepEqual(loan.cashLedger,[...initial.cashLedger,{day:loan.day,delta:-1000,balance:loan.walletYen}].slice(-24));A.deepEqual(E.validate(loan),E.validate(initial));A.equal(loan.lifeSavings,initial.lifeSavings);
 const speeds=[await playSpeed(r,E,1)],beforeSecond=await G.snap(p);
 // The remaining 500 game-yen deposit buys a second real 125 balls. This
 // keeps the faster run funded without a rigged RNG or a new wallet debit.
 await r.click('#loanBallsBtn');await p.waitForFunction(()=>window.__JUN_CORE.getSave().sandCreditYen===0,null,{timeout:15000});
 const secondLoan=await G.snap(p),secondShot=secondLoan.totalBallsShot-beforeSecond.totalBallsShot,secondWon=secondLoan.totalBallsWon-beforeSecond.totalBallsWon;
 A.equal(secondLoan.balls,beforeSecond.balls+125-secondShot+secondWon);
 A.equal(beforeSecond.sandCreditYen,500);A.equal(secondLoan.walletYen,beforeSecond.walletYen);A.equal(secondLoan.totalInvestedYen,beforeSecond.totalInvestedYen);
 A.deepEqual(E.validate(beforeSecond),E.validate(secondLoan));A.deepEqual(secondLoan.cashLedger,beforeSecond.cashLedger);
 speeds.push(await playSpeed(r,E,3));
 await p.waitForFunction(()=>window.__qaAudio().events.some(e=>e.kind==='start'&&e.method==='shoot'&&e.context==='running'&&e.peak>0&&e.duration>0),null,{timeout:5000});
 const quiet={before:await G.snap(p)};
 await flash(r,'mild');quiet.after=await G.snap(p);A.deepEqual(E.validate(quiet.before),E.validate(quiet.after));A.equal(quiet.after.settings.flashLevel,'mild');
 const qAt=await p.evaluate(()=>performance.now());
 await r.click('#shootBtn');await p.waitForTimeout(350);
 const mutedAt=await p.evaluate(()=>performance.now());await r.click('#soundToggleBtn');
 A.equal(await p.evaluate(()=>window.__JUN_CORE.getSave().settings.sound),false);await r.click('#shootBtn');await p.waitForTimeout(350);
 const cabinet=await G.snap(p),afterSecond=preserveEconomy(E,secondLoan,cabinet),shot={shot:cabinet.totalBallsShot-loan.totalBallsShot,won:cabinet.totalBallsWon-loan.totalBallsWon,balls:cabinet.balls,afterSecond};
 A.ok(shot.shot>0);A.equal(cabinet.balls,loan.balls+125-shot.shot+shot.won);A.equal(cabinet.walletYen,loan.walletYen);A.equal(cabinet.sandCreditYen,0);
 const screenshot=await capture('cabinet');
 // The wall-time anchor is armed before the ordinary Playwright action,
 // then recorded in the actual trusted DOM capture phase, before the
 // existing button's handler. Earlier quiet/mute/round stops cannot pass.
 const armedAt=await p.evaluate(()=>{
   const x=window.__qaExitBoundary={armedAt:performance.now(),click:null};
   const mark=e=>{if(!e.target?.closest?.('#pachiFloorBtn'))return;
     x.click={at:performance.now(),trusted:e.isTrusted,seated:!!window.__JUN_CORE.sfx.seated,sound:window.__JUN_CORE.getSave().settings.sound};
     document.removeEventListener('click',mark,true);
   };document.addEventListener('click',mark,true);return x.armedAt;
 });
 await r.click('#pachiFloorBtn');
 const boundary=await p.evaluate(()=>window.__qaExitBoundary);
 A.equal(boundary.armedAt,armedAt);A.ok(boundary.click?.trusted&&boundary.click.seated&&Number.isFinite(boundary.click.at)&&boundary.click.at>=armedAt,'no actual trusted seated exit click');
 await p.waitForFunction(exitAt=>{const a=window.__qaAudio(),after=a.events.filter(e=>e.at>=exitAt&&e.kind==='stopMethod'&&e.seated===false);return !a.seated&&a.legacyCabinetSamples===0&&['stopPachinkoFoley','stopCabinetSamples'].every(m=>after.some(e=>e.method===m))&&a.events.filter(e=>e.kind==='start').every(e=>a.events.some(t=>t.id===e.id&&(t.kind==='ended'||t.kind==='stop')))},boundary.click.at,{timeout:5000});
 await p.waitForTimeout(350);const atExit=await p.evaluate(()=>window.__qaAudio());
 const exitImmediate=exitEvidence(atExit,boundary,{qAt,mutedAt});
 await r.click('#subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'hidden'});await p.locator('#rpgShell:not(.hidden)').waitFor({state:'visible'});
 const end=await G.snap(p);A.deepEqual(E.validate(end),E.validate(initial));A.equal(end.lifeSavings,initial.lifeSavings);
 const saved=await G.strictSave(p,'street-before-reload',end,inert);
 // Continue the no-start observation through the actual street exit
 // and passive save wait, right up to reload of the isolated profile.
 const audio=await p.evaluate(()=>window.__qaAudio());
 const exitFinal=exitEvidence(audio,boundary,{qAt,mutedAt});
 await p.reload({waitUntil:'domcontentloaded'});await p.locator('#titleContinueBtn').waitFor({state:'visible'});
 A.deepEqual(await G.snap(p),end,'entire live body after natural reload');const reloaded=await G.strictSave(p,'title-after-reload',end,inert);A.equal(saved.canonicalV5,reloaded.canonicalV5);
 return {mode:observed?'observed QA':'untouched product',initial,entry,loan,beforeSecond,secondLoan,speeds,quiet,shot,cabinet,screenshot,end,saved,reloaded,exit:{boundary,exitImmediate,exitFinal},audio};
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
module.exports={makeSeed,seed,installReadout,installAudio,actualStop,preserveEconomy,flash,exitEvidence,natural,promotion};
