/* Isolated input/render adapter. Production integration must supply an atomic
 * V5 host; this module does not access localStorage, other games or wallet.
 * Never pass internal draw/flag to the DOM; only publicView plus reel phase. */
(function(root,factory){
 const api=factory(root.JunseiNormalSlot,root.JunseiNormalSlotView,root.JunseiNormalSlotMotion);
 root.JunseiNormalSlotUI=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(core,view,motion){
 'use strict';
 function mount(box,host,foley){
   const origin=Number.isFinite(host?.clockOrigin)?host.clockOrigin:0,nowTime=()=>origin+performance.now();
   if(!box||!host||typeof host.getState!=='function'||typeof host.dispatch!=='function')throw Error('atomic host required');
   let state=host.getState(),disposed=false,tail=Promise.resolve(),pending=0,dirty=true,frame=0,scheduledTick=false;
   const root=document.createElement('section');root.className='ims-root';root.setAttribute('aria-label','アイムジュンチャン（非公式・ゲーム内メダル専用）');
   const stage=document.createElement('div');stage.className='ims-stage';
   const cvs=document.createElement('canvas');cvs.setAttribute('role','img');cvs.setAttribute('aria-label','三つの回転リールと告知ランプ');
   stage.append(cvs);root.append(stage);box.append(root);
   const c=cvs.getContext('2d'),scale=Math.min(2,devicePixelRatio||1);
   cvs.width=Math.round(view.W*scale);cvs.height=Math.round(view.H*scale);
   const films=view.makeFilmBank((w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e;});
   const makeButton=(label,rect,cb)=>{
      const el=document.createElement('button');el.type='button';el.className='ims-hardware';el.setAttribute('aria-label',label);el.title=label;
      const [x,y,w,h]=rect;Object.assign(el.style,{left:x/view.W*100+'%',top:y/view.H*100+'%',width:w/view.W*100+'%',height:h/view.H*100+'%'});
      if(cb)el.addEventListener('click',cb);stage.append(el);return el;
   };
   const bet=makeButton('MAX BET',[30,459,58,82],()=>enqueue(()=>({type:'bet'})));
   const lever=makeButton('スタートレバー',[89,453,65,87],()=>{const now=nowTime(),round=state.seq;enqueue(()=>({type:'lever',now,expectedSeq:round}));});
   const stopButtons=[0,1,2].map(i=>makeButton(['左','中','右'][i]+'リールを停止',[161+i*63,460,60,82]));
   const panel=document.createElement('div');panel.className='ims-panel';
   const caption=document.createElement('p');caption.className='ims-caption';caption.setAttribute('aria-live','polite');panel.append(caption);
   const budget=document.createElement('input');budget.type='number';budget.min='0';budget.step='1000';budget.value=String(state.budget);budget.setAttribute('aria-label','ゲーム内遊技予算');
   const setBudget=document.createElement('button');setBudget.textContent='予算を設定';setBudget.onclick=()=>enqueue(()=>({type:'budget',yen:Number(budget.value)}));
   panel.append(budget,setBudget);
   const buys=[1000,5000,10000].map(yen=>{
     const b=document.createElement('button');b.type='button';b.textContent='¥'+yen.toLocaleString()+' / '+yen/1000*46+'枚';
     b.onclick=()=>enqueue(()=>({type:'purchase',yen,expectedBankSeq:state.bankSeq}));panel.append(b);return [yen,b];
   });
   const exit=document.createElement('button');exit.type='button';exit.textContent='精算・退店';exit.onclick=()=>enqueue(()=>({type:'exit',expectedBankSeq:state.bankSeq}));panel.append(exit);
   const guide=document.createElement('p');guide.className='ims-note';guide.textContent='B：BET・Space：レバー・A/S/D・1/2/3：左中右停止。メダル・円はゲーム内専用。';panel.append(guide);root.append(panel);
   const brakes=[null,null,null],seats=[null,null,null],capture=new Map(),holds=new Map(),registered=[true,true,true],audioPending=[];
   let lampAt=nowTime(),lastLampAge=0,lastQuiet=false,lastCaption='',latestRound=state.seq;
   function quiet(){return !!host.isMuted?.()||matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden;}
   function play(e){if(!disposed)foley?.play(e,{muted:quiet()});}
   function currentPhase(i,now){
     const b=brakes[i];if(b)return motion.brake(b.spec,now-b.at,quiet()).phase;
     if(state.phase==='SPIN'&&state.spin?.positions[i]<0){
       const provisional=[...capture.values()].find(x=>x.i===i&&x.round===state.seq);
       if(provisional)return provisional.phase;
       return motion.running(state.positions[i],Math.max(0,now-state.spin.at));
     }
     return state.positions[i];
   }
   function updateResult(out,ev){
     if(!out||!out.accepted||!out.state){if(ev.type==='press')capture.delete(ev.token);dirty=true;return;}
     const prior=state;state=out.state;
     if(state.seq!==latestRound){latestRound=state.seq;audioPending.length=0;brakes.fill(null);seats.fill(null);registered.fill(true);}
     for(const e of out.events||[]){
       if(e.type==='lever'){registered.fill(false);brakes.fill(null);seats.fill(null);play(e);}
       else if(e.type==='physical-stop'){
         const cap=capture.get(ev.token),phase=cap?.phase??e.position;capture.delete(ev.token);
         const b=motion.planBrake(phase,e.position);brakes[e.reel]={spec:b,at:nowTime(),round:e.round};
         registered[e.reel]=false;play(e);
       }else if(e.type==='reach7'||e.type==='bonus-enter'&&e.kind==='BIG'){
         audioPending.push(e); // plays only after visible registers close
       }else if(e.type==='lamp'){lampAt=nowTime();lastLampAge=0;play(e);}
       else play(e);
     }
     if(ev.type==='press')capture.delete(ev.token);
     if(state.closed){foley?.stopAll();audioPending.length=0;host.onExit?.(state,prior);}
     dirty=true;
   }
   function enqueue(factory){
     pending++;
     tail=tail.then(async()=>{
       if(disposed)return;
       const ev=factory();if(!ev)return;
       try{const out=await host.dispatch(ev);if(!disposed)updateResult(out,ev);}
       catch(_){if(ev.token)capture.delete(ev.token);host.onFailure?.();}
     }).finally(()=>{pending--;dirty=true;});
     return tail;
   }
   let serial=0;
   function stopPress(i,identity){
     if(disposed||holds.size>0||holds.has(identity)||state.phase!=='SPIN'||state.spin?.positions[i]>=0||state.spin?.hold||
       nowTime()-state.spin.at<motion.READY_AT)return;
     const now=nowTime(),phase=currentPhase(i,now),token='input-'+(++serial),round=state.seq;
     const cap={i,phase,round,token};holds.set(identity,cap);capture.set(token,cap);
     enqueue(()=>({type:'press',round,reel:i,position:motion.sensorPosition(phase),token,now}));
   }
   function stopRelease(identity){
     const cap=holds.get(identity);if(!cap)return;
     holds.delete(identity);
     enqueue(()=>({type:'release',round:cap.round,reel:cap.i,token:cap.token,now:nowTime()}));
   }
   for(let i=0;i<3;i++){
     const b=stopButtons[i];
     b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();try{b.setPointerCapture?.(e.pointerId);}catch(_){}stopPress(i,'p'+e.pointerId);});
     for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>stopRelease('p'+e.pointerId));
     b.addEventListener('click',e=>{if(e.detail!==0)return;const k='access-'+(++serial);stopPress(i,k);stopRelease(k);});
   }
   const keyMap={a:0,s:1,d:2,'1':0,'2':1,'3':2};
   function onDown(e){
     if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)||!root.contains(document.activeElement))return;
     const k=e.key.toLowerCase();
     if(k in keyMap){e.preventDefault();e.stopImmediatePropagation();stopPress(keyMap[k],'k'+k);}
     else if(k==='b'){e.preventDefault();e.stopImmediatePropagation();enqueue(()=>({type:'bet'}));}
     else if(k===' '){
       e.stopImmediatePropagation(); // existing RPG window router must not see it
       e.preventDefault();const now=nowTime(),round=state.seq;enqueue(()=>({type:'lever',now,expectedSeq:round}));
     }
   }
   function onUp(e){const k=e.key.toLowerCase();if(k in keyMap&&holds.has('k'+k)){e.stopImmediatePropagation();stopRelease('k'+k);}}
   function onHidden(){if(document.hidden){foley?.stopAll();audioPending.length=0;}dirty=true;}
   window.addEventListener('keydown',onDown,true);window.addEventListener('keyup',onUp,true);document.addEventListener('visibilitychange',onHidden);
   function frameStep(frameNow){
     const now=origin+frameNow;
     if(disposed)return;
     const q=quiet();if(q&&!lastQuiet){foley?.stopAll();audioPending.length=0;}if(q!==lastQuiet)dirty=true;lastQuiet=q;
     if(!scheduledTick&&!pending&&!document.hidden&&state.spin&&(
        state.phase==='WAIT'&&now>=state.spin.at||
        state.phase==='SPIN'&&((state.spin.notice==='READY'&&!state.spin.notified&&now-state.spin.at>=motion.READY_AT)||
          state.lampStyle==='CHANCE_FIRST'&&now-state.spin.at>=100))){
       scheduledTick=true;enqueue(()=>({type:'tick',now:nowTime()})).finally(()=>{scheduledTick=false;});
     }
     const phases=state.positions.map((_,i)=>currentPhase(i,now));
     for(let i=0;i<3;i++){
       const b=brakes[i];if(b&&motion.brake(b.spec,now-b.at,q).settled){brakes[i]=null;registered[i]=true;seats[i]=now;dirty=true;}
     }
     for(let n=audioPending.length-1;n>=0;n--){
       const e=audioPending[n];if(e.round!==state.seq||q){audioPending.splice(n,1);continue;}
       const needed=e.type==='reach7'?(state.spin?.positions||[]).map((p,i)=>p>=0?i:-1).filter(i=>i>=0):[0,1,2];
       if(e.type==='reach7'&&needed.length!==2){audioPending.splice(n,1);continue;}
       if(needed.some(i=>!registered[i]))continue;
       audioPending.splice(n,1);play({...e,registered:true});
     }
     const publicState=core.publicView(state),ready=state.phase==='SPIN'&&now-state.spin.at>=motion.READY_AT;
     bet.disabled=state.closed||state.phase!=='IDLE'||!!state.stake||state.medals<(state.mode?2:3);
     lever.disabled=state.closed||state.phase!=='IDLE'||state.stake!==(state.mode?2:3)||brakes.some(Boolean);
     stopButtons.forEach((b,i)=>{
       // Do not disable the physically held cap: doing so would release
       // pointer capture and fake a third-button-release while still held.
       const held=[...holds.values()].some(h=>h.i===i&&h.round===state.seq);
       const d=held?false:!ready||state.spin?.positions[i]>=0||!!state.spin?.hold||holds.size>0;
       if(b.disabled!==d)b.disabled=d;
     });
     setBudget.disabled=state.closed||state.phase!=='IDLE';
     for(const [yen,b] of buys)b.disabled=state.closed||state.phase!=='IDLE'||yen>state.virtualWallet||yen+state.invested>state.budget;
     exit.disabled=state.closed||state.phase!=='IDLE'||brakes.some(Boolean);
     const msg=state.phase==='WAIT'?'WAIT '+(Math.max(0,state.spin.at-now)/1000).toFixed(1)+'秒':state.phase==='SPIN'?(ready?'停止ボタン：左・中・右':'リール加速中'):state.closed?'精算完了':publicState.lamp?'CHANCE 点灯':publicState.mode?'ボーナス遊技':'BET / レバー';
     if(msg!==lastCaption){caption.textContent=msg;lastCaption=msg;}
     const lampAge=now-lampAt;
     const delayed=state.lamp&&['CHANCE_DELAY','JUN_DELAY'].includes(state.lampStyle)&&!q;
     if(delayed&&lastLampAge<200&&lampAge>=200)dirty=true;
     lastLampAge=lampAge;
     const seatOffsets=seats.map(at=>at===null?0:motion.settleBounce(now-at,q));
     for(let i=0;i<3;i++)if(seats[i]!==null&&(q||now-seats[i]>=120)){seats[i]=null;dirty=true;}
     const active=publicState.spinning.some(Boolean)||brakes.some(Boolean)||seats.some(at=>at!==null)||state.phase==='WAIT'||
       state.lamp&&state.lampStyle==='RAINBOW'&&!q||delayed&&lampAge<200;
     if(dirty||active){c.setTransform(scale,0,0,scale,0,0);view.render(c,state,{quiet:q,phases,seatOffsets,filmBank:films,lampElapsed:now-lampAt,waitRemaining:state.phase==='WAIT'?Math.max(0,state.spin.at-now):0});dirty=false;}
     frame=requestAnimationFrame(frameStep);
   }
   stage.tabIndex=0;stage.focus({preventScroll:true});frame=requestAnimationFrame(frameStep);
   return Object.freeze({dispose(){disposed=true;cancelAnimationFrame(frame);window.removeEventListener('keydown',onDown,true);window.removeEventListener('keyup',onUp,true);document.removeEventListener('visibilitychange',onHidden);foley?.stopAll();audioPending.length=0;root.remove();}});
 }
 return Object.freeze({mount});
});
