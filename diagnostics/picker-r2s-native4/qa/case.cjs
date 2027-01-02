'use strict';
const fs=require('node:fs'),A=require('node:assert/strict'),crypto=require('node:crypto'),G=require('./v5.cjs'),N=require('./natural.cjs'),S=require('./settlement.cjs'),X=require('./exit-contract.cjs'),art=require('../art-provenance.json');
const tabIds=['medal','smart','rhythm','peak','crane','air'];
const fee=['1枚／投入','20枚／10球','20枚／32秒','1〜20枚／発','15枚／回','20枚／対戦'];
const playControl=['gcDrop','gcSbStart','gcRhStart','peakFire','gcCraneDrop','gcAirStart'];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function linkedPicker({p,origin,engine:E,writer:W,financeHost:F,width,touch,format,scope,record,capture}){
 const fixture=N.makeSeed(E,W,F),seed=await N.seed(p,origin,fixture,W,F,E),inert=seed.inert;
 record('fixture',seed.proof);
 const L=s=>p.locator(s),at=id=>L('#'+id),picker=at('gcMachinePicker'),tabs=L('#gcMachinePicker .gcTabBtn'),tab=id=>L('#gcMachinePicker .gcTabBtn[data-tab="'+id+'"]');
 const act=async loc=>{await loc.waitFor({state:'visible'});A.equal(await loc.count(),1);A.ok(await loc.isEnabled());await(touch?loc.tap():loc.click())};
 const tap=id=>act(at(id)),snap=()=>G.snap(p),save=async(label,state)=>record(label,await G.strictSave(p,label,state,inert));
 await p.goto(origin+'/?mode=free',{waitUntil:'domcontentloaded'});await tap('titleContinueBtn');
 for(const id of ['wakeUpStartBtn','morningRiseBtn','leaveRoomToTownBtn'])if(await at(id).isVisible())await tap(id);
 if(await L('#rpgSubView.open').isVisible())await tap('subViewBackBtn');
 await tap('navWarpBtn');await tap('locCenter');await picker.waitFor();
 const guide=L('.soft-guide[data-guide="center"][open] summary');if(await guide.isVisible())await act(guide);
 const baseline=await snap();A.equal(baseline.rpg.medals,100);A.equal(baseline.walletYen,fixture.head.walletYen);A.deepEqual(E.validate(baseline),E.validate(fixture.head));await save('00-before',baseline);
 A.equal(await tabs.count(),6);A.equal(await picker.getAttribute('aria-label'),'ゲーム選択');A.equal(await picker.getAttribute('role'),'group');
 A.ok((await picker.innerText()).includes('選ぶだけなら消費なし'));
 await picker.scrollIntoViewIfNeeded();
 const visual=await picker.evaluate(async el=>{const r=el.getBoundingClientRect();const rows=[];
 for(const b of el.querySelectorAll('.gcTabBtn')){
 const im=b.querySelector('img');await im.decode();const rect=b.getBoundingClientRect();
 const labels=[...b.querySelectorAll('.gcName,.gcFare,.gcHow,.gcSeat')].map(t=>({text:t.textContent,client:t.clientWidth,scroll:t.scrollWidth,font:parseFloat(getComputedStyle(t).fontSize)}));
 rows.push({id:b.dataset.tab,pressed:b.getAttribute('aria-pressed'),aria:b.getAttribute('aria-label'),type:b.type,price:b.querySelector('.gcFare').textContent,seat:b.querySelector('.gcSeat').innerText,seatAvailable:getComputedStyle(b.querySelector('.gcSeatAvailable')).display,seatChosen:getComputedStyle(b.querySelector('.gcSeatChosen')).display,animation:getComputedStyle(im).animationName,activeAnimations:im.getAnimations().length,pointerEvents:getComputedStyle(im).pointerEvents,img:im.src,dim:[im.naturalWidth,im.naturalHeight],rect:{x:rect.x,w:rect.width,h:rect.height,right:rect.right},lab:labels,client:b.clientWidth,scroll:b.scrollWidth,imageDecorative:im.alt===''&&im.getAttribute('aria-hidden')==='true'});
 } const all=[...el.querySelectorAll('.gcTabBtn')];return{rows,rect:{x:r.x,w:r.width,right:r.right},vw:innerWidth,vh:innerHeight,scrollW:el.scrollWidth,clientW:el.clientWidth,documentExcess:document.documentElement.scrollWidth-innerWidth,columns:new Set(rows.map(x=>Math.round(x.rect.x))).size}});
 A.equal(visual.rows.filter(r=>r.pressed==='true').length,1);A.equal(visual.rows[0].pressed,'true');A.deepEqual(visual.rows.map(r=>r.id),tabIds);
 A.ok(visual.rect.x>=-0.5&&visual.rect.right<=visual.vw+0.5&&visual.scrollW<=visual.clientW+1);
 A.ok(visual.documentExcess<=1);A.equal(visual.columns,width<=520?2:3);
 for(let i=0;i<6;i++){
 const r=visual.rows[i],leaf=art.find(x=>x.id===r.id);A.equal(r.price,fee[i]);A.equal(r.type,'button');A.ok(r.imageDecorative);A.deepEqual(r.dim,[220,160]);A.equal(r.seat,i?'選択可':'選択中');A.equal(r.seatAvailable==='none',i===0);A.equal(r.seatChosen==='none',i!==0);A.equal(r.animation,'none');A.equal(r.activeAnimations,0);A.equal(r.pointerEvents,'none');
 A.ok(r.aria.includes(r.price));A.ok(r.rect.w>=44&&r.rect.h>=44&&r.rect.x>=-0.5&&r.rect.right<=visual.vw+.5,'native rect '+r.id);
 A.ok(r.lab.every(x=>x.scroll<=x.client+1&&x.font>=13),'visible text/overflow '+r.id);A.ok(r.scroll<=r.client+1);
 const m=r.img.match(/^data:image\/webp;base64,([A-Za-z0-9+/=]+)$/);A.ok(m);A.equal(sha(Buffer.from(m[1],'base64')),leaf.gameStaticImageSHA);r.imgSHA256=leaf.gameStaticImageSHA;delete r.img;
 }
 record('01-visual',visual);await capture('01-all-six',picker);
 // Real viewport navigation only: these are static stills, not animated demos or observer updates.
 const phase=async where=>{
  await picker.evaluate((el,where)=>{const b=el.closest('.sub-body')||el.closest('#subViewBody');if(!b)throw Error('no picker scroll container');b.scrollTo({top:where==='top'?0:b.scrollHeight-b.clientHeight,behavior:'instant'})},where);
  await p.waitForTimeout(140);
  const x=await picker.evaluate(el=>{const body=el.closest('.sub-body')||el.closest('#subViewBody'),br=body.getBoundingClientRect();return {scrollTop:body.scrollTop,maxScroll:body.scrollHeight-body.clientHeight,rows:[...el.querySelectorAll('.gcTabBtn')].map(b=>{const im=b.querySelector('img'),r=im.getBoundingClientRect(),w=Math.max(0,Math.min(r.right,br.right,innerWidth)-Math.max(r.left,br.left,0)),h=Math.max(0,Math.min(r.bottom,br.bottom,innerHeight)-Math.max(r.top,br.top,0));return{id:b.dataset.tab,src:im.src,animation:getComputedStyle(im).animationName,active:im.getAnimations().length,ratio:w*h/(r.width*r.height||1)}})}});
  for(const v of x.rows){A.equal(v.animation,'none');A.equal(v.active,0);const m=v.src.match(/^data:image\/webp;base64,([A-Za-z0-9+/=]+)$/);A.ok(m);v.sha=sha(Buffer.from(m[1],'base64'));A.equal(v.sha,art.find(a=>a.id===v.id).gameStaticImageSHA);delete v.src;}
  return x;
 };
 const top=await phase('top'),bottom=await phase('bottom'),again=await phase('top');A.ok(bottom.scrollTop>=top.scrollTop&&again.scrollTop<=bottom.scrollTop);
 const reached=top.rows.filter((v,i)=>v.ratio>.02&&bottom.rows[i].ratio<=.0001&&again.rows[i].ratio>.02).map(x=>x.id);if(width<=390){A.ok(bottom.scrollTop>top.scrollTop+30&&reached.length>0)}
 A.deepEqual(await snap(),baseline);record('01-static-scroll',{top,bottom,again,reached,staticOnly:true});
 // Select each cabinet by trusted native mouse or touch, with no pay action.
 // Native bounding box & hit are checked after scrolling that button into view.
 const history=[];for(let i=0;i<6;i++){
 const id=tabIds[i],l=tab(id);await l.scrollIntoViewIfNeeded();
 const box=await l.evaluate(b=>{const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{w:r.width,h:r.height,hit:b.contains(hit)}});A.ok(box.w>=44&&box.h>=44&&box.hit);
 if(id==='rhythm'&&!touch){await tab('smart').focus();await p.keyboard.press('Tab');A.equal(await p.evaluate(()=>document.activeElement?.dataset.tab),id);const focus=await l.evaluate(b=>({match:b.matches(':focus-visible'),style:getComputedStyle(b).outlineStyle,width:getComputedStyle(b).outlineWidth}));A.ok(focus.match&&focus.style!=='none'&&parseFloat(focus.width)>=2);await p.keyboard.press('Enter');record('keyboard',focus);}else await act(l);
 A.equal(await l.getAttribute('aria-pressed'),'true');A.equal(await L('#gcMachinePicker .gcTabBtn[aria-pressed="true"]').count(),1);
 const seats=await picker.evaluate(el=>[...el.querySelectorAll('.gcTabBtn')].map(b=>({id:b.dataset.tab,pressed:b.getAttribute('aria-pressed'),word:b.querySelector('.gcSeat').innerText,available:getComputedStyle(b.querySelector('.gcSeatAvailable')).display,chosen:getComputedStyle(b.querySelector('.gcSeatChosen')).display})));
 A.equal(seats.filter(v=>v.word==='選択中').length,1);for(const v of seats){A.equal(v.word,v.id===id?'選択中':'選択可');A.equal(v.available==='none',v.id===id);A.equal(v.chosen==='none',v.id!==id)}
 A.ok(await at(playControl[i]).isVisible(),id+' existing operation missing');
 const control=await at(playControl[i]).innerText();if(id==='medal')A.ok(/1\s*枚\s*投入/.test(control));if(id==='smart')A.ok(/10球.*-20/.test(control));if(id==='rhythm')A.ok(/-20メダル.*32秒/.test(control));if(id==='crane')A.ok(/-15/.test(control));if(id==='peak'){A.ok((await at('peakBet').innerText()).match(/BET (?:[1-9]|1\d|20)$/));A.ok((await L('#gcControls details').textContent()).includes('1〜20枚'))}if(id==='air')A.ok(control.includes('20枚')&&await at('gcAirDrill').isVisible());
 A.equal(await at('gcPinOpen').isVisible(),id==='medal');A.equal(await at('gcSmartPaid').isVisible(),id==='smart');A.equal(await at('gcSmartTrial').isVisible(),id==='smart');A.equal(await at('gcCranePhysicsPractice').isVisible(),id==='crane');
 const now=await snap();A.deepEqual(now,baseline,'selection debited or advanced '+id);history.push({id,box,control,seats,wallet:now.walletYen,medals:now.rpg.medals,clock:now.clockMin});
 }
 record('02-six-native-free-selections',history);await save('02-after-free-selections',baseline);
 const selected=async id=>{await picker.waitFor({state:'visible'});A.equal(await tab(id).getAttribute('aria-pressed'),'true');A.equal(await picker.evaluate(e=>e.inert),false)};
 const hidden=async()=>{await picker.waitFor({state:'hidden'});A.deepEqual(await picker.evaluate(e=>[e.hidden,e.inert]),[true,true]);A.equal(await at('centerCanvas').isVisible(),false);};
 let leaveBase=baseline,played=false;
 if(scope==='pin'){
   // #365 actual test already covered retry/all three balls. Here only native
   // selected context, one physical action, hidden picker and audio disposal.
   await act(tab('medal'));await tap('gcPinOpen');await at('pinCanvas').waitFor();await hidden();
   await p.evaluate(()=>{const C=window.AudioContext||window.webkitAudioContext;const q=window.__qaPickerNativeAudio={n:0,e:[],overflow:false},emit=v=>{if(q.e.length>=1024){q.overflow=true;return;}q.e.push(v)},f=C.prototype.createOscillator;C.prototype.createOscillator=function(...a){const x=f.apply(this,a),id=++q.n;for(const k of ['start','stop','disconnect']){const g=x[k];x[k]=function(...b){const v=g.apply(this,b);emit({id,k,t:performance.now(),context:this.context.state});return v;};}x.addEventListener('ended',()=>emit({id,k:'ended',t:performance.now()}),{once:true});return x;}});
   await tap('pinLaunch');await L('#pinLaunch:disabled').waitFor();await p.waitForFunction(()=>window.__qaPickerNativeAudio.e.some(e=>e.k==='start'&&e.context==='running'));await tap('pinPause');
   await capture('03-pin-trial',null);await at('pinBack').evaluate(el=>el.addEventListener('click',e=>{window.__qaPickerPinExit={t:performance.now(),trusted:e.isTrusted}}, {once:true,capture:true}));await tap('pinBack');await selected('medal');A.equal(await at('pinCanvas').count(),0);
   await p.waitForTimeout(350);const q=await p.evaluate(()=>({audio:window.__qaPickerNativeAudio,exit:window.__qaPickerPinExit}));A.ok(q.exit.trusted&&!q.audio.overflow);A.ok(!q.audio.e.some(e=>e.k==='start'&&e.t>=q.exit.t));for(const e of q.audio.e.filter(e=>e.k==='start'))A.ok(q.audio.e.some(v=>v.id===e.id&&v.t>=e.t&&['ended','disconnect'].includes(v.k)));record('03-native-pin-audio',q);A.deepEqual(await snap(),baseline);
 }else if(scope==='paid'){
   // One refund of an unused purchased round specifically checks that the
   // paid route did not become free or share the legacy score cabinet.
   await act(tab('smart'));A.ok((await at('gcSmartPaid').innerText()).includes('20枚 / 10球'));await tap('gcSmartPaid');await hidden();A.equal(await at('bellCabinet').getAttribute('data-paid'),'true');await tap('bellTimed');
   await at('bellMedals').filter({hasText:'80枚'}).waitFor();const buy=await snap(),active=await p.evaluate(()=>window.__JUN_CORE.smartPhysicalStatus());A.equal(buy.rpg.medals,80);A.equal(buy.walletYen,baseline.walletYen);A.deepEqual(E.validate(buy),E.validate(baseline));A.equal(active.active.checkpoint.ledger.held,10);await save('03-paid-20',buy);
   await tap('bellFinish');await p.waitForFunction(()=>!window.__JUN_CORE.smartPhysicalStatus().active&&window.__JUN_CORE.smartPhysicalStatus().last?.kind==='unused_cancel');await at('bellHeading').filter({hasText:'未発射取消'}).waitFor();
   const receipt=await p.evaluate(()=>window.__JUN_CORE.smartPhysicalStatus().last);A.equal(receipt.id,active.active.id);A.equal(receipt.amount,20);A.equal(receipt.shots,0);
   await capture('03-paid-receipt',null);await tap('bellBack');await selected('smart');leaveBase=await snap();A.equal(leaveBase.rpg.medals,100);A.equal(leaveBase.walletYen,baseline.walletYen);A.equal(leaveBase.clockMin,baseline.clockMin);A.deepEqual(E.validate(leaveBase),E.validate(baseline));await save('03-paid-refund',leaveBase);record('03-paid-receipt',receipt);played=true;
 }else if(scope==='free'){
   // Free 30-ball entry is distinct from both paid routes. No need to replay
   // full physical rounds already checked on #365; verify a native start.
   await act(tab('smart'));await tap('gcSmartTrial');await hidden();A.equal(await at('bellMedals').count(),0);A.notEqual(await at('bellCabinet').getAttribute('data-paid'),'true');A.equal(await at('bellLeft').innerText(),'30');await tap('bellTimed');await at('bellShoot').waitFor();A.equal(await at('bellLeft').innerText(),'30');await capture('03-free30',null);await tap('bellBack');await selected('smart');A.deepEqual(await snap(),baseline);
 }else if(scope==='crane'){
   // Keep the official overhead function; no redundant full prize drops.
   await act(tab('crane'));await tap('gcCranePhysicsPractice');await hidden();
   await tap('craneTop');A.equal(await at('craneTop').getAttribute('aria-pressed'),'true');await act(at('cranePreviewCanvas'));await capture('03-crane-overhead',null);await tap('cranePreviewBack');await selected('crane');A.deepEqual(await snap(),baseline);
 }else A.fail('unexpected scope');
 await save('03-linked-after-subgame',leaveBase);await capture('04-picker-restored',picker);
 await tap('subViewBackBtn');const end=await snap();
 if(played)record('04-existing-venue-event',X.verifyExit(leaveBase,end));else A.deepEqual(end,baseline);
 A.deepEqual(E.validate(end),E.validate(baseline));await save('04-exit',end);
 const restored=S.expectedReload(end);await p.reload({waitUntil:'domcontentloaded'});await at('titleContinueBtn').waitFor();A.deepEqual(await snap(),restored);await save('05-real-reload',restored);
 return {status:'PASS',scope,width,format,selectionCount:6,nativeMinTarget:Math.min(...history.flatMap(x=>[x.box.w,x.box.h])),account:'linked V5 8 head/backup copies, Story/card unchanged',paidReplayed:played};
}
module.exports={linkedPicker};
