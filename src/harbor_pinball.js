// Free score attack. The only persistent state is a separate local high score.
(() => {
  'use strict';
  const BEST = 'om.harborPin.best.v1';
  let best = 0;
  function readBest() {
    if(window.__JUN_CORE?.canUseSharedStorage?.()===false)return;
    try {
      const n = Number(localStorage.getItem(BEST));
      if (Number.isSafeInteger(n) && n > best) best = n;
    } catch {} // Session record when storage is unavailable.
  }

  // Original percussive impacts routed through the existing effects mixer.
  function impacts(audio) {
    const sounds = {
      flip:[196,.042,.16], launch:[460,.105,.12], bumper:[1020,.13,.12],
      lane:[1590,.18,.09], sling:[630,.058,.115], rail:[1670,.025,.045], drain:[118,.16,.18]
    };
    const voices = new Set(), next = new Map();
    function hit(kind) {
      const ctx = audio?.ctx;
      if (!ctx || !audio.compressor || !audio.canPlay?.() || !sounds[kind] ||
          voices.size >= 5 || ctx.currentTime < (next.get(kind) || 0)) return;
      const [hz, length, gain] = sounds[kind];
      const now = ctx.currentTime;
      next.set(kind, now + (kind === 'rail' ? .07 : .032));
      const osc = ctx.createOscillator(), level = ctx.createGain();
      osc.type = kind === 'lane' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(hz * 1.6, now);
      osc.frequency.exponentialRampToValueAtTime(hz, now + .007);
      if (kind === 'launch' || kind === 'drain') osc.frequency.exponentialRampToValueAtTime(hz*.32, now+length);
      level.gain.setValueAtTime(0, now);
      level.gain.linearRampToValueAtTime(gain, now + .002);
      level.gain.exponentialRampToValueAtTime(.0001, now + length);
      osc.connect(level); level.connect(audio.compressor);
      voices.add(osc);
      osc.onended = () => { voices.delete(osc); osc.disconnect(); level.disconnect(); };
      osc.start(now); osc.stop(now + length);
    }
    function stop() {
      for (const osc of voices) { osc.disconnect(); osc.stop(); }
      voices.clear(); next.clear();
    }
    return {hit, stop};
  }

  function mount(host, {onBack, quiet, sfx}) {
    const canvas = document.createElement('canvas');
    canvas.width = 720; canvas.height = 1120;
    canvas.id = 'pinCanvas';
    canvas.setAttribute('aria-label','港灯ピンボールの盤面。左右の矢印でフリッパー、スペースを離して発射、Pで一時停止');
    const ctx = canvas.getContext('2d', {alpha:false});
    if (!ctx) return null;
    ctx.scale(2,2);
    const draw = HarborPinArt.create(ctx);
    const sound = impacts(sfx);
    const create = () => HarborPinCore.create(sound.hit);
    let game = create(), paused = false, disposed = false, last = null;
    readBest();
    host.innerHTML = `<section id="harborPin" aria-label="港灯ピンボール">
      <div class="pin-head">
        <button id="pinBack" type="button">台選択</button>
        <div class="pin-title">港灯ピンボール<small>尾道港 ・ 無料３球</small></div>
        <button id="pinPause" type="button">一時停止</button>
      </div>
      <div class="pin-meters">
        <span>得点<b id="pinScore"></b></span><span>最高点<b id="pinBest"></b></span>
        <span>球数<b id="pinBall"></b></span><span>倍率<b id="pinMulti"></b></span>
      </div>
      <div class="pin-field">
        <div class="pin-cover" hidden>
          <strong></strong>
          <button type="button" id="pinRetry">もう一度遊ぶ</button>
        </div>
      </div>
      <div class="pin-keys">
        <button id="pinLeft" type="button" aria-label="左フリッパー">◀ 左</button>
        <button id="pinLaunch" type="button">発射</button>
        <button id="pinRight" type="button" aria-label="右フリッパー">右 ▶</button>
      </div>
      <div class="pin-tips"><div id="pinStatus" role="status"></div>
      S・E・A の３灯で倍率アップ（最大５倍）<br>← → フリッパー　Space 発射　P 停止</div>
    </section>`;
    const root = host.firstElementChild;
    const find = id => root.querySelector('#pin' + id);
    const cover = root.querySelector('.pin-cover');
    cover.before(canvas);
    const abort = new AbortController();
    function listen(target, name, fn) {
      target.addEventListener(name, fn, {signal:abort.signal});
    }
    function resize() {
      const body = host.parentElement;
      const wide = matchMedia('(max-height:620px) and (orientation:landscape)').matches;
      const available = body.getBoundingClientRect().bottom - host.getBoundingClientRect().top - body.scrollTop;
      const extra = [...root.children].filter(el=>!el.classList.contains('pin-field'))
        .reduce((n, el)=>n+el.offsetHeight+6, 0);
      const width = Math.floor((available - (wide ? 0 : extra) - 9)*360/560);
      root.style.setProperty('--pin-board', Math.min(420, Math.max(154, width),
        wide ? Math.max(154,root.clientWidth-282) : root.clientWidth)+'px');
    }

    const buttons = {left:find('Left'),right:find('Right'),plunger:find('Launch')};
    const input = {left:false,right:false,plunger:false}, held = new Map();
    // A fast tap can begin and end between two RAF callbacks. Let the coil
    // complete its short strike even when the switch is already released.
    const strikeUntil = {left:0,right:0};
    const pause=find('Pause'), retry=find('Retry');
    const labels=Object.fromEntries(['Score','Best','Ball','Multi','Status'].map(id=>[id,find(id)]));
    const setText=(el,value)=>{if(el.textContent!==value)el.textContent=value};
    function remember(){
      if(game.state.score<=best)return;
      readBest();
      if(game.state.score>best){
        best=game.state.score;
        if(window.__JUN_CORE?.canUseSharedStorage?.()!==false)try{localStorage.setItem(BEST,String(best))}catch{}
      }
    }
    function paint(){
      const s=game.state, over=s.phase==='over';
      const changed=root.dataset.phase!==s.phase||root.dataset.paused!==String(paused);
      draw(s,quiet());
      setText(labels.Score,s.score.toLocaleString('ja-JP'));
      setText(labels.Best,Math.max(best,s.score).toLocaleString('ja-JP'));
      setText(labels.Ball,s.number+'/3');
      setText(labels.Multi,'×'+s.multiplier);
      setText(buttons.plunger,s.phase==='ready'?(input.plunger?Math.round(100*s.power)+'%':'長押し発射'):'発射済み');
      if(!changed)return;
      root.dataset.phase=s.phase;
      root.dataset.paused=String(paused);
      pause.disabled=over;
      pause.textContent=paused?'再開':'一時停止';
      cover.hidden=!(paused||over);
      retry.hidden=!over;
      cover.firstElementChild.textContent=over?'終了　'+labels.Score.textContent+' 点':'一時停止中';
      buttons.left.disabled=buttons.right.disabled=paused||over;
      buttons.plunger.disabled=paused||s.phase!=='ready';
      setText(labels.Status,paused?'再開で続きから':({
        ready:'発射を長押しして、離すと打ち出します',play:'左右のボタンで鋼球を打ち返そう',
        drain:'落球　次の球を準備中',over:'３球終了　'+labels.Score.textContent+' 点'
      })[s.phase]);
      if(over){remember();clear();retry.focus({preventScroll:true})}
    }
    function updateInput(){
      for(const name of Object.keys(input)){
        const down=[...held.values()].includes(name);
        input[name]=down;
        buttons[name].dataset.down=String(down);
        root.dataset[name]=String(down);
      }
    }
    function clear(){
      strikeUntil.left=strikeUntil.right=0;
      held.clear();updateInput();game.cancelPull();
    }
    function setPause(value){
      if(disposed||game.state.phase==='over'||paused===value)return;
      paused=value;last=null;clear();sound.stop();paint();
    }
    function down(id,name){
      if(disposed||paused||buttons[name].disabled||held.has(id))return;
      if(name!=='plunger') strikeUntil[name]=game.state.time+.05;
      held.set(id,name);updateInput();game.step(0,input);
    }
    function up(id,cancel=false){
      const action=held.get(id);
      if(!action)return;
      held.delete(id);updateInput();
      if(cancel&&action==='plunger'&&!input.plunger)game.cancelPull();
      else game.step(0,input);
    }
    for(const [name,button] of Object.entries(buttons)){
      listen(button,'pointerdown',e=>{
        if(e.button!==0)return;
        e.preventDefault();button.setPointerCapture(e.pointerId);down(e.pointerId,name);
      });
      listen(button,'pointerup',e=>up(e.pointerId));
      for(const type of ['pointercancel','lostpointercapture']) listen(button,type,e=>up(e.pointerId,true));
      listen(button,'contextmenu',e=>e.preventDefault());
      listen(button,'click',e=>{if(e.detail!==0)return;const key=Symbol();down(key,name);setTimeout(()=>up(key),100)});
    }
    const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'plunger'};
    listen(window,'keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||!root.isConnected)return;
      if(e.code==='KeyP'){e.preventDefault();if(!e.repeat)setPause(!paused);return}
      if(!keys[e.code]||paused||game.state.phase==='over')return;
      e.preventDefault();if(!e.repeat)down(e.code,keys[e.code]);
    });
    listen(window,'keyup',e=>up(e.code));
    listen(window,'blur',()=>setPause(true));
    listen(document,'visibilitychange',()=>{if(document.hidden)setPause(true)});
    listen(window,'resize',resize);
    listen(pause,'click',()=>setPause(!paused));
    listen(find('Back'),'click',onBack);
    listen(retry,'click',()=>{
      if(game.state.phase!=='over')return;
      sound.stop();game=create();last=null;paint();resize();
      buttons.plunger.focus({preventScroll:true});
    });
    clear();paint();resize();buttons.plunger.focus({preventScroll:true});
    return {
      frame(now){
        if(disposed||paused||game.state.phase==='over')return;
        const dt=last===null?0:Math.max(0,Math.min(.05,(now-last)/1000));
        last=now;
        game.step(dt,{
          left:input.left||game.state.time<strikeUntil.left,
          right:input.right||game.state.time<strikeUntil.right,
          plunger:input.plunger
        });
        paint();
      },
      dispose(){disposed=true;abort.abort();clear();sound.stop();remember();host.replaceChildren()}
    };
  }
  window.HarborPin={mount};
})();
