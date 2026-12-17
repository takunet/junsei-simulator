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
  function ready() {
    return typeof root.__JUN_CRANE_PHYSICS?.create==='function' && typeof root.__JUN_CRANE_VIEW?.createRenderer==='function';
  }
  function mount(host,{onBack,quiet=false}={}) {
    if(!host||!host.ownerDocument||!ready()||mounted.has(host)||typeof onBack!=='function') return null;
    const doc=host.ownerDocument,win=doc.defaultView||root;
    host.innerHTML=`
      <section class="crane-practice" aria-labelledby="cranePreviewTitle">
        <header class="crane-practice-head">
          <div><h2 id="cranePreviewTitle">港町クレーン</h2><p>メダルとセーブに影響しません。</p></div>
          <span class="crane-practice-badge">無料試遊</span>
        </header>
        <canvas id="cranePreviewCanvas" class="crane-practice-canvas" tabindex="0"
          role="group" aria-label="3Dクレーン盤面。矢印で前後左右、スペースで爪を降ろす。"></canvas>
        <div class="crane-practice-info">
          <div id="cranePreviewStatus" role="status" aria-live="polite" aria-atomic="true">${instructions}</div>
          <div id="cranePreviewCount" class="crane-practice-count">景品 0</div>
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
      </section>`;
    const canvas=host.querySelector('#cranePreviewCanvas');
    let ctx;
    try {ctx=canvas?.getContext('2d');} catch (_) {}
    if(!ctx) {host.replaceChildren();return null;}
    const renderer=root.__JUN_CRANE_VIEW.createRenderer();
    const session='crane-practice-'+(++nextVisit),sim=root.__JUN_CRANE_PHYSICS.create({session});
    const status=host.querySelector('#cranePreviewStatus'),count=host.querySelector('#cranePreviewCount');
    const drop=host.querySelector('#cranePreviewDrop'),back=host.querySelector('#cranePreviewBack');
    const buttons=Array.from(host.querySelectorAll('#cranePreviewControls [data-x][data-z]'));
    const motion=win.matchMedia?.('(prefers-reduced-motion: reduce)');
    let disposed=false,inProgress=false,aiming=false,dirty=true,width=0,height=0,ratio=1,last=null,seenPhase=null;
    let serial=0,resultAtReturn='';
    const unlisten=[];
    const listen=(target,type,fn)=>{
      if(!target?.addEventListener) return;
      target.addEventListener(type,fn);
      unlisten.push(()=>target.removeEventListener(type,fn));
    };
    function say(value){if(status.textContent!==value)status.textContent=value;}
    function move(dx,dz,fine=false){
      if(disposed) return;
      const distance=fine?.015:.045;
      const ok=sim.nudge({session,dx:dx*distance,dz:dz*distance});
      if(ok.ok){aiming=true;dirty=true;say('照準を移動しています。停止後に爪を降ろせます。');}
    }
    function lower(){
      if(disposed) return;
      const result=sim.start({session,activation:'attempt-'+(serial+1)});
      if(result.ok){
        serial++;resultAtReturn='';aiming=false;inProgress=true;dirty=true;
        check();
      } else if(result.reason==='aim-moving') say('照準が止まってから、もう一度押してください。');
    }
    function check(){
      for(const e of sim.drain()){
        if(e.type==='empty-grip') {resultAtReturn='景品をつかめませんでした。';say(resultAtReturn);}
        if(e.type==='slipped') {resultAtReturn='景品が途中で滑り落ちました。';say(resultAtReturn);}
        if(e.type==='released') resultAtReturn='景品は投入口に入りませんでした。';
        if(e.type==='outlet-edge') say('景品が投入口を通過しました。');
        if(e.type==='practice-receipt') {resultAtReturn='景品を1個受け取りました。';say(resultAtReturn);}
      }
      const state=sim.inspect();
      inProgress=state.phase!=='idle';
      if(state.phase!==seenPhase){
        seenPhase=state.phase;
        if(!inProgress) say(resultAtReturn||instructions);
        else if(state.phase!=='return'||!resultAtReturn) say(labels[state.phase]||'爪が動いています。');
        for(const el of buttons.concat(drop)) el.setAttribute('aria-disabled',String(inProgress));
      }
      if(!inProgress&&aiming&&state.aim.settled){aiming=false;say('狙いが止まりました。爪を降ろせます。');}
      const total='景品 '+state.practiceCollected;
      if(count.textContent!==total) count.textContent=total;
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
      const locallyQuiet=typeof quiet==='function'?quiet():quiet;
      renderer.draw(ctx,state,{width,height,reduced:!!(motion?.matches||locallyQuiet)});
    }
    function frame(now){
      if(disposed||doc.hidden||!Number.isFinite(now)) {last=null;return;}
      if(!dirty&&!inProgress&&!aiming) {last=null;return;}
      const dt=last===null?0:Math.max(0,(now-last)/1000);
      last=now;dirty=false;
      sim.tick(dt);paint(check());
      if(!inProgress&&!aiming) last=null;
    }
    const leave=()=>{if(!disposed) onBack();};
    for(const button of buttons) listen(button,'click',()=>move(Number(button.dataset.x),Number(button.dataset.z)));
    listen(drop,'click',lower);listen(back,'click',leave);
    listen(host,'keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||disposed) return;
      const arrow={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(arrow) {e.preventDefault();move(arrow[0],arrow[1],e.shiftKey);}
      else if(e.key===' '&&e.target===canvas&&!e.repeat){e.preventDefault();lower();}
    });
    const invalidate=()=>{dirty=true;};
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
        ro?.disconnect();
        for(const unbind of unlisten.splice(0)) unbind();
        sim.close(session);renderer.reset();mounted.delete(host);
        host.replaceChildren();
      },
    });
  }
  return Object.freeze({ready,mount});
});
