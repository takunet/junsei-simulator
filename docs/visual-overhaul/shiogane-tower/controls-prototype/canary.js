(() => {
  'use strict';
  const loop=globalThis.__JUN_TOWER_CANARY_LOOP;
  const by=id=>document.getElementById(id);
  const ui=Object.fromEntries(['lobby','lobbyHeading','floor','start','back','exit','exitReceipt','insert','beginSatellite',
    'reroute','build','surface','aimMark','aimChoices','livePhase','message','adapterHint','towerMarks',
    'orbs','fieldCount','trayCount','leftCount','rightCount','unassigned','duplicates','eventTrail','motion','sceneHeading'].map(id=>[id,by(id)]));
  const names={field:'投入・押し板',satellite:'サテライト',cradle:'積み上げ',closed:'退出'};
  const labels={left:'左',center:'中央',right:'右'};
  const text=s=>{ui.message.textContent=s;};
  let state=loop.makeSession(), active=false, busy=false, generation=0, sequence=0, pointer=null, requestedQuiet=false;
  let aim={x:.5,lane:'center'},sides={left:0,right:0},duplicateCount=0,trail=[];
  let timers=new Set(),adapter=null;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const quiet=()=>motion.matches||requestedQuiet;
  const read=()=>Object.freeze({...state,seen:Object.freeze(state.seen.slice()),
    towers:Object.freeze(state.towers.map(t=>Object.freeze({...t,seenGroups:Object.freeze(t.seenGroups.slice())})))});
  function motionChanged(){
    document.documentElement.dataset.reduced=String(quiet());
    ui.motion.setAttribute('aria-pressed',String(quiet()));
    ui.motion.textContent=motion.matches?'演出軽減（端末設定）':requestedQuiet?'演出軽減：入':'演出軽減';
    if(active)adapter?.quiet?.(quiet());
    if(active)paint();
  }
  ui.motion.addEventListener('click',()=>{requestedQuiet=!requestedQuiet;motionChanged();});
  motion.addEventListener?.('change',motionChanged);
  function addStep(s){
    trail.push(s);
    trail=trail.slice(-24);
  }
  function paint(){
    ui.floor.dataset.phase=state.phase;
    ui.floor.dataset.busy=String(busy);
    ui.floor.dataset.stock=String(state.fieldStock);
    ui.surface.dataset.aim=aim.lane;
    ui.aimMark.style.left=(100*aim.x).toFixed(1)+'%';
    ui.livePhase.textContent=names[state.phase]||'準備';
    ui.orbs.textContent=state.orbs+' / 3';
    ui.fieldCount.textContent=state.fieldStock;
    ui.trayCount.textContent=state.tray;
    ui.leftCount.textContent=sides.left;
    ui.rightCount.textContent=sides.right;
    ui.unassigned.textContent=Math.max(0,state.house-sides.left-sides.right);
    ui.duplicates.textContent=duplicateCount;
    for(const node of ui.aimChoices.querySelectorAll('[role=radio]')){
      node.setAttribute('aria-checked',String(node.dataset.aim===aim.lane));
      node.tabIndex=node.dataset.aim===aim.lane?0:-1;
      node.disabled=!active||busy||state.phase!=='field';
    }
    ui.insert.hidden=state.phase!=='field';
    ui.beginSatellite.hidden=ui.reroute.hidden=state.phase!=='satellite';
    ui.build.hidden=state.phase!=='cradle';
    ui.insert.textContent=state.towers.some(t=>t.phase==='standing')?'投入して押し板を送る':'メダルを投入';
    ui.insert.setAttribute('aria-label',ui.insert.textContent+'／'+labels[aim.lane]+'を狙う');
    ui.build.textContent=state.rounds===0?'積み上げる':'仕上げの段を積む';
    for(const node of [ui.insert,ui.beginSatellite,ui.reroute,ui.build])node.disabled=!active||busy;
    ui.towerMarks.replaceChildren(...state.towers.filter(t=>t.phase!=='cleared').map(t=>{
      const node=document.createElement('div');
      node.className='tower-mark '+t.phase;
      node.textContent='塔'+t.id+'｜'+t.layers+'段';
      return node;
    }));
    ui.eventTrail.replaceChildren(...trail.map(s=>{const el=document.createElement('li');el.textContent=s;return el;}));
    adapter?.render?.(read(),Object.freeze({aim:Object.freeze({...aim}),reduced:quiet(),busy}));
  }
  function fault(code){
    const msg={
      'all-bays-full':'塔の置き場が満杯です。別航路から棚に戻れます。',
      'still-supported':'まだ塔が押し板に支えられています。',
      'not-crossed':'受け口を通るまでは枚数を計上しません。',
      'session-limit':'試作の通知上限に達しました。退出して新しく試してください。'
    };
    ui.floor.dataset.lastFailure=code;
    text(msg[code]||'試作アダプターの進行を止めました（'+code+'）。');
  }
  function apply(e){
    const before=state,r=loop.transition(before,e);
    if(r.code==='duplicate'||r.code==='group-duplicate'){
      duplicateCount++;addStep('重複を無視：'+r.code);paint();return r.code;
    }
    if(r.code!=='ok'){fault(r.code);return r.code;}
    state=r.state;
    if(e.kind==='groupCrossed'&&e.lane==='side'&&Object.hasOwn(sides,e.side))
      sides[e.side]+=state.house-before.house;
    addStep(e.kind+(e.kind==='groupCrossed'?':'+(e.side||e.lane)+' +'+e.pieces:''));
    const message={
      orbCaptured:state.phase==='satellite'?'オーブ3個。サテライトへ進めます。':'オーブ '+state.orbs+' / 3',
      satelliteSettled:state.phase==='cradle'?'積み上げ台へ。':'棚へ戻りました。回収は増えていません。',
      cradleSettled:state.phase==='field'?'塔が立ちました。投入して押し板を送りましょう。':'段を追加しました。受け皿はまだ増えません。',
      sweep:'塔が傾きました。通過を待っています。',
      groupCrossed:e.lane==='tray'?'中央の受け皿に '+e.pieces+' 枚。':(labels[e.side]||'横')+'の回収口に '+e.pieces+' 枚。'
    }[e.kind];
    if(message)text(message);
    paint();
    return r.code;
  }
  function waitFor(ms,valid){
    const duration=Number.isSafeInteger(ms)?Math.max(0,Math.min(ms,4500)):0;
    return new Promise(resolve=>{
      const undo=()=>{clearTimeout(timer);timers.delete(undo);resolve(false);};
      const timer=setTimeout(()=>{timers.delete(undo);resolve(valid());},duration);
      timers.add(undo);
    });
  }
  async function act(kind){
    if(!active||busy)return;
    const allowed={field:['insert'],satellite:['satellite','reroute'],cradle:['build']};
    if(!allowed[state.phase]?.includes(kind))return;
    const session=generation,id=++sequence,before=state.phase,focused=document.activeElement;
    const valid=()=>active&&generation===session;
    busy=true;ui.floor.dataset.lastFailure='';paint();
    const scope=Object.freeze({wait:ms=>waitFor(ms,valid),
      cue(key,note){if(valid()){ui.surface.dataset.cue=key;if(typeof note==='string')text(note);}},
      emit:e=>valid()?apply(e):'closed'});
    try{
      const res=await adapter.act(Object.freeze({kind,state:read(),aim:Object.freeze({...aim}),
         key:'S'+session+':A'+id,reduced:quiet()}),scope);
      if(valid()&&res&&res!=='ok'&&res!=='closed'&&!ui.floor.dataset.lastFailure)fault(res);
    }catch(_){if(valid())fault('adapter-stopped');}
    finally{if(valid()){
      busy=false;ui.surface.dataset.cue='idle';paint();
      if(before!==state.phase&&[ui.insert,ui.beginSatellite,ui.reroute,ui.build].includes(focused)&&
         (document.activeElement===document.body||document.activeElement===focused))
        ({field:ui.insert,satellite:ui.beginSatellite,cradle:ui.build})[state.phase]?.focus({preventScroll:true});
    }}
  }
  const laneAt=x=>x<1/3?'left':x>2/3?'right':'center';
  function moveAim(x){
    if(!active||busy||state.phase!=='field')return;
    x=Math.max(.035,Math.min(.965,x));
    aim={x,lane:laneAt(x)};paint();
    text(labels[aim.lane]+'を狙います。投入は下のボタンです。');
  }
  function aimFrom(e){
    const rect=ui.surface.getBoundingClientRect();
    if(rect.width)moveAim((e.clientX-rect.left)/rect.width);
  }
  ui.surface.addEventListener('pointerdown',e=>{
    if(!active||busy||state.phase!=='field'||(e.pointerType==='mouse'&&e.button!==0))return;
    if(pointer!==null)return;
    pointer=e.pointerId;
    try{ui.surface.setPointerCapture(pointer);}catch(_){}
    aimFrom(e);
  });
  ui.surface.addEventListener('pointermove',e=>{if(pointer===e.pointerId)aimFrom(e);});
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])
    ui.surface.addEventListener(kind,e=>{if(pointer===e.pointerId)pointer=null;});
  ui.aimChoices.addEventListener('click',e=>{
    const lane=e.target.closest('[data-aim]')?.dataset.aim;
    if(lane)moveAim({left:.167,center:.5,right:.833}[lane]);
  });
  ui.aimChoices.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    if(!active||busy||state.phase!=='field')return;
    e.preventDefault();
    const choices=[...ui.aimChoices.querySelectorAll('[role=radio]')],x=choices.findIndex(n=>n.dataset.aim===aim.lane);
    const next=e.key==='Home'?0:e.key==='End'?2:(x+(e.key==='ArrowLeft'?2:1))%3;
    moveAim([.167,.5,.833][next]);choices[next].focus();
  });
  ui.insert.addEventListener('click',()=>act('insert'));
  ui.beginSatellite.addEventListener('click',()=>act('satellite'));
  ui.reroute.addEventListener('click',()=>act('reroute'));
  ui.build.addEventListener('click',()=>act('build'));
  function leave(reason,byHistory=false){
    if(!active)return;
    active=false;generation++;busy=false;pointer=null;
    for(const undo of [...timers])undo();
    state=loop.transition(state,{kind:'leave'}).state;
    try{adapter?.dispose?.();}catch(_){}
    adapter=null;
    paint();
    ui.floor.hidden=true;ui.lobby.hidden=false;ui.exitReceipt.hidden=false;
    ui.exitReceipt.textContent=reason+'。中央 '+state.tray+'枚、左 '+sides.left+'枚、右 '+sides.right+
      '枚。盤面の残りは試作の終了時に整理。持ち越しはありません。';
    ui.start.textContent='もう一度開く';ui.lobbyHeading.focus({preventScroll:true});
    if(!byHistory&&location.hash==='#play')history.replaceState(null,'',location.pathname+location.search);
  }
  function show(){
    if(active)return;
    try{
      const create=globalThis.__JUN_TOWER_CANARY_ADAPTER_FACTORY||globalThis.__JUN_TOWER_SCRIPTED_ADAPTER;
      adapter=create(Object.freeze({surface:ui.surface}));
      if(typeof adapter?.act!=='function')throw Error('bad adapter');
    }catch(_){ui.exitReceipt.hidden=false;ui.exitReceipt.textContent='試作アダプターを開けませんでした。';return;}
    generation++;sequence=0;state=loop.makeSession();active=true;busy=false;
    aim={x:.5,lane:'center'};sides={left:0,right:0};duplicateCount=0;trail=[];
    ui.floor.dataset.lastFailure='';ui.surface.dataset.cue='idle';
    ui.lobby.hidden=true;ui.floor.hidden=false;
    ui.adapterHint.textContent=globalThis.__JUN_TOWER_CANARY_ADAPTER_FACTORY?'外部アダプター接続':'簡略表示 · 物理・金属の描画は別工程';
    history.pushState({towerCanary:true},'','#play');
    text('左右か中央を狙い、メダルを投入します。');paint();ui.sceneHeading.focus({preventScroll:true});
  }
  ui.start.addEventListener('click',show);
  ui.back.addEventListener('click',()=>leave('試作入口に戻りました'));
  ui.exit.addEventListener('click',()=>leave('試作台を退出しました'));
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.preventDefault();leave('Escで試作を終了しました');}});
  window.addEventListener('popstate',()=>{if(active)leave('ブラウザで戻りました',true);});
  if(location.hash==='#play')history.replaceState(null,'',location.pathname+location.search);
  motionChanged();
})();
