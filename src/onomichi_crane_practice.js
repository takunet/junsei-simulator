/* Game-center practice panel. Its only state authority is the local crane visit.
 * The host supplies frames and a back callback; no global game, wallet, RNG, or save is read. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.__JUN_CRANE_PRACTICE = api;
})(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';
  let nextVisit = 0;
  const mounted = new WeakSet();
  const labels = Object.freeze({
    lower:'爪を降ろしています。',closing:'爪を閉じています。',raise:'巻き上げています。',
    carry:'取り出し口の上まで運んでいます。',opening:'爪を開いています。',return:'クレーンが戻っています。',
  });
  const instructions='前後左右で狙い、爪を降ろします。';
  const prizeNames=Object.freeze({
    'bear-sand':'はちみつ色のクマ','rabbit-berry':'木いちご色のウサギ','seal-blue':'青いアザラシ',
    'bear-oat':'オートミール色のクマ','rabbit-sage':'セージ色のウサギ','bear-cocoa':'ココア色のクマ',
  });
  function ready() {
    return typeof root.__JUN_CRANE_PHYSICS?.create==='function' && typeof root.__JUN_CRANE_VIEW?.createRenderer==='function';
  }
  function mount(host,{onBack,quiet=false}={}) {
    if(!host||!host.ownerDocument||!ready()||mounted.has(host)||typeof onBack!=='function') return null;
    const doc=host.ownerDocument,win=doc.defaultView||root;
    host.innerHTML=`
      <section class="crane-practice" aria-labelledby="cranePreviewTitle">
        <header class="crane-practice-head">
          <div><h2 id="cranePreviewTitle">港町クレーン</h2><p>無料・セーブ影響なし</p></div>
          <div class="crane-practice-tools">
            <button type="button" id="craneTop" aria-controls="cranePreviewCanvas" aria-pressed="false">真上から</button>
            <button type="button" id="craneInspectOpen" hidden aria-haspopup="dialog">景品を見る</button>
          </div>
        </header>
        <canvas id="cranePreviewCanvas" class="crane-practice-canvas" tabindex="0"
          role="group" aria-label="3Dクレーン盤面。矢印で前後左右、スペースで爪を降ろす。"></canvas>
        <div class="crane-practice-info">
          <div class="crane-practice-feedback">
            <div id="cranePreviewStatus" role="status" aria-live="polite" aria-atomic="true">${instructions}</div>
            <div id="craneLastResult" class="crane-practice-result">まだ結果はありません。</div>
          </div>
          <div class="crane-practice-score">
            <div id="cranePreviewCount" class="crane-practice-count">景品 0</div>
            <div id="craneRemaining">未獲得 －</div>
          </div>
        </div>
        <div id="cranePreviewControls" class="crane-practice-controls" role="group" aria-label="クレーン操作">
          <button type="button" data-x="-1" data-z="0">← 左</button>
          <button type="button" data-x="1" data-z="0">右 →</button>
          <button type="button" data-x="0" data-z="-1">↑ 奥</button>
          <button type="button" data-x="0" data-z="1">手前 ↓</button>
          <button type="button" id="cranePreviewDrop">爪を降ろす</button>
          <button type="button" id="cranePreviewBack">戻る</button>
        </div>
        <p class="crane-practice-help">爪を合わせる位置で、持ち上がり方が変わります。キーボード：矢印・Space、Shift＋矢印で微調整。</p>
        <dialog id="craneInspectDialog" aria-labelledby="craneInspectTitle">
          <header><h3 id="craneInspectTitle">景品の鑑賞</h3><button id="craneInspectClose" type="button" autofocus>閉じる</button></header>
          <canvas id="craneInspectCanvas" role="img"></canvas>
          <div class="crane-inspect-controls">
            <label>景品<select id="craneInspectPrize"></select></label>
            <button id="craneInspectTurn" type="button">角度を変える</button>
          </div>
          <p>閉じると同じ照準で遊べます。</p>
        </dialog>
      </section>`;
    const canvas=host.querySelector('#cranePreviewCanvas');
    let ctx;
    try {ctx=canvas?.getContext('2d');} catch (_) {}
    if(!ctx) {host.replaceChildren();return null;}
    const renderer=root.__JUN_CRANE_VIEW.createRenderer();
    const session='crane-practice-'+(++nextVisit),sim=root.__JUN_CRANE_PHYSICS.create({session});
    const status=host.querySelector('#cranePreviewStatus'),count=host.querySelector('#cranePreviewCount');
    const resultNote=host.querySelector('#craneLastResult'),remaining=host.querySelector('#craneRemaining');
    const drop=host.querySelector('#cranePreviewDrop'),back=host.querySelector('#cranePreviewBack');
    const buttons=Array.from(host.querySelectorAll('#cranePreviewControls [data-x][data-z]'));
    const motion=win.matchMedia?.('(prefers-reduced-motion: reduce)');
    const inspectOpen=host.querySelector('#craneInspectOpen'),inspect=host.querySelector('#craneInspectDialog');
    const inspectClose=host.querySelector('#craneInspectClose'),inspectCanvas=host.querySelector('#craneInspectCanvas');
    const inspectPrize=host.querySelector('#craneInspectPrize'),inspectTurn=host.querySelector('#craneInspectTurn');
    let inspectContext;
    if(typeof inspect?.showModal==='function'&&typeof root.__JUN_CRANE_VIEW.drawDetail==='function'){
      try{inspectContext=inspectCanvas.getContext('2d');}catch(_){}
      if(inspectContext)inspectOpen.hidden=false;
    }
    let inspected=[],inspectAngle=0;
    function paintDetail(){
      if(!inspect.open||!inspectContext)return;
      const p=inspected.find(item=>item.key===inspectPrize.value),r=inspectCanvas.getBoundingClientRect();
      if(!p||!r.width||!r.height)return;
      const d=Math.min(2,win.devicePixelRatio||1);
      inspectCanvas.width=Math.round(r.width*d);inspectCanvas.height=Math.round(r.height*d);
      inspectContext.setTransform(d,0,0,d,0,0);
      inspectCanvas.setAttribute('aria-label',(prizeNames[p.key]||'景品')+'の立体表示');
      root.__JUN_CRANE_VIEW.drawDetail(inspectContext,p,{width:r.width,height:r.height,angle:inspectAngle});
    }
    function showDetail(){
      if(disposed||!inspectContext||inProgress||aiming||inspect.open)return;
      inspected=sim.inspect().pieces.filter(p=>p.state==='deck');
      if(!inspected.length)return;
      const previous=inspectPrize.value;
      inspectPrize.replaceChildren(...inspected.map(p=>{
        const option=doc.createElement('option');option.value=p.key;option.textContent=prizeNames[p.key]||'景品';return option;
      }));
      if(inspected.some(p=>p.key===previous))inspectPrize.value=previous;
      inspectAngle=0;inspect.showModal();inspectClose.focus({preventScroll:true});paintDetail();
    }

    let disposed=false,inProgress=false,aiming=false,dirty=true,width=0,height=0,ratio=1,last=null,seenPhase=null;
    let serial=0,resultAtReturn='',lastLandedKey=null,releasedKey=null,slipped=false;
    const unlisten=[];
    const listen=(target,type,fn)=>{
      if(!target?.addEventListener) return;
      target.addEventListener(type,fn);
      unlisten.push(()=>target.removeEventListener(type,fn));
    };
    function say(value){if(status.textContent!==value)status.textContent=value;}
    const topView=host.querySelector('#craneTop');
    let overhead=false;
    function camera(active){
      overhead=active;dirty=true;
      topView.setAttribute('aria-pressed',String(active));
      topView.textContent=active?'斜めから':'真上から';
      canvas.style.cursor=active?'crosshair':'';
    }
    listen(topView,'click',()=>{
      if(inProgress||disposed||inspect?.open)return;
      camera(!overhead);
      say(overhead?'盤面をタップ。白い点が爪です。':instructions);
    });
    listen(canvas,'click',e=>{
      if(!overhead||inProgress||disposed||inspect?.open||!e.detail)return;
      const rect=canvas.getBoundingClientRect();
      const point=root.__JUN_CRANE_VIEW.deckPoint(
        e.clientX-rect.left-canvas.clientLeft,e.clientY-rect.top-canvas.clientTop,
        canvas.clientWidth,canvas.clientHeight,sim.inspect().field);
      if(point)track(sim.aim({session,...point}));
    });
    function track(result){
      if(result.ok){aiming=true;dirty=true;say('移動中。停止後に降ろせます。');}
    }
    function move(dx,dz,fine=false){
      if(disposed||inspect?.open) return;
      const distance=fine?.015:.045;
      track(sim.nudge({session,dx:dx*distance,dz:dz*distance}));
    }
    function lower(){
      if(disposed||inspect?.open) return;
      const result=sim.start({session,activation:'attempt-'+(serial+1)});
      if(result.ok){
        if(overhead)camera(false);
        serial++;resultAtReturn='';lastLandedKey=releasedKey=null;slipped=false;
        aiming=false;inProgress=true;dirty=true;
        check();
      } else if(result.reason==='aim-moving') say('照準が止まってから、もう一度押してください。');
    }
    function note(value,kind){
      if(resultNote.textContent!==value)resultNote.textContent=value;
      if(resultNote.dataset.result!==kind)resultNote.setAttribute('data-result',kind);
    }
    function check(){
      for(const e of sim.drain()){
        const name=prizeNames[e.key]||'景品';
        if(e.type==='empty-grip') {resultAtReturn='景品をつかめませんでした。';say(resultAtReturn);note('直近：空振り','miss');}
        if(e.type==='gripped') note('把持：'+name,'grip');
        if(e.type==='slipped') {
          releasedKey=e.key;slipped=true;resultAtReturn='景品が途中で滑り落ちました。';say(resultAtReturn);
          note('滑落：'+name,'slip');
        }
        if(e.type==='released') {
          releasedKey=e.key;resultAtReturn='景品は投入口に入りませんでした。';
          note('解放：'+name,'grip');
        }
        if(e.type==='landed'&&e.key===releasedKey) {
          lastLandedKey=e.key;
          note((slipped?'滑落':'落下')+'：'+name+'（盤面に戻る）','landed');
        }
        if(e.type==='outlet-edge') say('景品が投入口を通過しました。');
        if(e.type==='practice-receipt') {
          lastLandedKey=null;resultAtReturn='景品を1個受け取りました。';say(resultAtReturn);
          note('獲得：'+name,'received');
        }
      }
      const state=sim.inspect();
      inProgress=state.phase!=='idle';
      if(state.phase!==seenPhase){
        seenPhase=state.phase;
        topView.disabled=inProgress;
        if(!inProgress) say(resultAtReturn||instructions);
        else if(state.phase!=='return'||!resultAtReturn) say(labels[state.phase]||'爪が動いています。');
        for(const el of buttons.concat(drop)) el.setAttribute('aria-disabled',String(inProgress));
      }
      if(!inProgress&&aiming&&state.aim.settled){aiming=false;say('狙いが止まりました。');}
      if(inspectContext)inspectOpen.disabled=inProgress||aiming||!state.pieces.some(p=>p.state==='deck');
      const total='景品 '+state.practiceCollected;
      if(count.textContent!==total) count.textContent=total;
      const left='未獲得 '+(state.pieces.length-state.practiceCollected);
      if(remaining.textContent!==left)remaining.textContent=left;
      if(lastLandedKey&&!state.pieces.some(p=>p.key===lastLandedKey&&p.state==='deck')) lastLandedKey=null;
      return state;
    }
    function paint(state){
      const rect=canvas.getBoundingClientRect();
      if(!rect.width||!rect.height) return;
      const dpr=Math.min(2,win.devicePixelRatio||1);
      if(width!==rect.width||height!==rect.height||ratio!==dpr){
        width=rect.width;height=rect.height;ratio=dpr;
        canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
      }
      ctx.setTransform(ratio,0,0,ratio,0,0);
      if(overhead)return renderer.drawOverhead(ctx,state,width,height,lastLandedKey);
      const locallyQuiet=typeof quiet==='function'?quiet():quiet;
      renderer.draw(ctx,state,{width,height,reduced:!!(motion?.matches||locallyQuiet),lastLandedKey});
    }
    function frame(now){
      if(disposed||inspect?.open||doc.hidden||!Number.isFinite(now)) {last=null;return;}
      if(!dirty&&!inProgress&&!aiming) {last=null;return;}
      const dt=last===null?0:Math.max(0,(now-last)/1000);
      last=now;dirty=false;
      sim.tick(dt);paint(check());
      if(!inProgress&&!aiming) last=null;
    }
    const leave=()=>{if(!disposed) onBack();};
    for(const button of buttons) listen(button,'click',()=>move(Number(button.dataset.x),Number(button.dataset.z)));
    listen(drop,'click',lower);listen(back,'click',leave);
    if(inspectContext){
      listen(inspectOpen,'click',showDetail);
      listen(inspectClose,'click',()=>inspect.close());
      listen(inspect,'close',()=>{inspected=[];if(!disposed){last=null;dirty=true;inspectOpen.focus({preventScroll:true});}});
      listen(inspect,'keydown',e=>{
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();inspect.close();}
        else if(e.key.startsWith('Arrow')||e.key===' '||e.key==='Enter')e.stopPropagation();
      });
      listen(inspectPrize,'change',()=>{inspectAngle=0;paintDetail();});
      listen(inspectTurn,'click',()=>{inspectAngle=(inspectAngle+Math.PI*.5)%(Math.PI*2);paintDetail();});
    }
    listen(host,'keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||disposed||inspect?.open) return;
      const arrow={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(arrow) {e.preventDefault();move(arrow[0],arrow[1],e.shiftKey);}
      else if(e.key===' '&&e.target===canvas&&!e.repeat){e.preventDefault();lower();}
    });
    const invalidate=()=>{dirty=true;if(inspectContext&&inspect.open)paintDetail();};
    listen(doc,'visibilitychange',()=>{last=null;dirty=true;});
    listen(win,'resize',invalidate);listen(motion,'change',invalidate);
    const ro=typeof win.ResizeObserver==='function'?new win.ResizeObserver(invalidate):null;
    ro?.observe(canvas);
    mounted.add(host);
    canvas.focus({preventScroll:true});
    return Object.freeze({
      frame,
      dispose(){
        if(disposed) return;
        disposed=true;last=null;
        if(inspect?.open)inspect.close();
        ro?.disconnect();
        for(const unbind of unlisten.splice(0)) unbind();
        sim.close(session);renderer.reset();mounted.delete(host);
        host.replaceChildren();
      },
    });
  }
  return Object.freeze({ready,mount});
});
