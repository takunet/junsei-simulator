(() => {
  'use strict';

  const phaseNames = Object.freeze({
    setup:'仕掛けを準備', air:'キャスト', wait:'アタリを待つ', bite:'アワセの瞬間',
    fight:'魚とのやり取り', landed:'取り込み成功', miss:'釣行終了'
  });
  const guides = {
    none:'糸の張りを保ち、魚が走ったら巻くのを止めて少しドラグを緩めます。',
    float:'ウキ釣り。撒き餌と組み合わせ、ウキが沈んだところでアワセます。',
    jig:'メタルジグ。沈めてから軽く巻いて止めると、魚が追いやすくなります。',
    minnow:'ミノー。浅めをゆっくり引いて、止めたときのアタリを見ます。'
  };
  const clamp01 = value => Math.max(0, Math.min(1, Number(value) || 0));

  function mount(host, options) {
    const {slot, weather, weatherKey, weatherLabel, season, timeLabel, fishNames, core, canCast, onFinish, onBack, onAgain} = options;
    const rules=window.__JUN_FISHING;
    if (!rules) throw new Error('Fishing controls are unavailable.');
    const lighter=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shortPhone=window.matchMedia('(max-width:480px) and (max-height:760px)');
    const sim=rules.create({slot,weather,seed:(Math.random()*4294967296)>>>0,assisted:false});
    host.className='shore-sim';
    host.dataset.phase='setup';
    host.dataset.landable='0';
    host.innerHTML=`
      <header class="shore-heading">
        <div><small>尾道水道 <span aria-hidden="true">/</span> 岸壁</small><h2>潮を読む、岸壁釣り</h2></div>
        <div class="shore-conditions"></div>
      </header>
      <div class="shore-visual" aria-label="岸壁に座って見た、尾道水道">
        <div class="shore-render"></div>
        <div class="shore-view-label" aria-hidden="true"><span></span> 岸壁からの眺め</div>
      </div>
      <div class="shore-instrument">
        <div class="shore-state"><b id="fishPhase"></b><p id="fishHint" role="status" aria-atomic="true"></p></div>
        <div class="shore-meters" hidden>
          <label>糸の張り <meter aria-label="糸の張り" id="fishTension" max="1" low=".18" high=".86" optimum=".53"></meter><span data-fish-metric="tension"></span></label>
          <label>魚までの距離 <meter aria-label="魚までの距離" id="fishDistance" max="1"></meter><span data-fish-metric="distance"></span></label>
          <label>魚の体力 <meter aria-label="魚の体力" id="fishStamina" max="1"></meter><span data-fish-metric="stamina"></span></label>
        </div>
      </div>
      <fieldset class="shore-controls shore-rig"><legend>仕掛けを組む</legend>
        <div class="shore-picks">
          <label>仕掛け・ルアー <select id="fishRig"><option value="float">ウキ釣り</option><option value="jig">メタルジグ</option><option value="minnow">ミノー</option></select></label>
          <label>付け餌 <select id="fishBait"><option value="krill">オキアミ</option><option value="worm">イソメ</option><option value="none">餌なし</option></select></label>
          <label>狙う深さ <select id="fishDepth"><option value="surface">表層</option><option value="middle" selected>中層</option><option value="bottom">底付近</option></select></label>
        </div>
        <p id="fishRigGuide" class="shore-help"></p>
        <label class="shore-slider">投げる強さ <output id="fishCastValue" for="fishCastPower">62%</output><input id="fishCastPower" type="range" min="5" max="100" value="62" step="1"></label>
        <label class="shore-check"><input id="fishAssist" type="checkbox"> 操作補助（アタリを待てる時間が長くなります）</label>
        <div class="shore-actions"><button id="fishChum" type="button">撒き餌をまく</button><button id="fishCast" class="shore-primary" type="button">仕掛けを投げる</button></div>
        <p class="shore-help">1回の釣りで時間が1枠進みます。道具・餌は無料です。</p>
      </fieldset>
      <fieldset class="shore-controls shore-play" hidden><legend>竿と糸を操る</legend>
        <div class="shore-actions">
          <button id="fishStrike" type="button">竿を立ててアワセる</button>
          <button id="fishReel" type="button" aria-pressed="false">リールを巻く</button>
          <button id="fishNet" class="shore-primary" type="button" disabled>タモ網で取り込む</button>
        </div>
        <div class="shore-slider" id="fishDragRow"><label for="fishDrag" id="fishDragLabel" aria-hidden="true">ドラグ（糸が出るときの抵抗）</label><output id="fishDragValue" for="fishDrag">54%</output><input id="fishDrag" aria-labelledby="fishDragLabel" type="range" min="0" max="100" step="1" value="54"></div>
        <div class="shore-foot"><button id="fishChumWater" type="button">撒き餌を足す</button><button id="fishAbort" type="button">仕掛けを回収して終える</button></div>
      </fieldset>
      <section class="shore-controls shore-finish" hidden aria-label="釣果">
        <p id="fishSummary" tabindex="-1"></p>
        <div class="shore-actions"><button id="fishAgain" type="button">もう一度、岸壁で釣る</button><button id="fishFinish" class="shore-primary" type="button">海岸通りに戻る</button></div>
      </section>
      <button type="button" id="fishBack" class="shore-return">座るのをやめ、海岸通りに戻る</button>
    `;
    const controls=Object.fromEntries(Array.from(host.querySelectorAll('[id]'),el=>[el.id,el]));
    const $=id=>controls[id];
    const conditions=host.querySelector('.shore-conditions');
    conditions.textContent=[season,timeLabel,weatherLabel||weather].filter(Boolean).join(' ・ ');
    const resultPanel=host.querySelector('.shore-finish'), setupPanel=host.querySelector('.shore-rig');
    const playPanel=host.querySelector('.shore-play'), meters=host.querySelector('.shore-meters');
    const shownMetrics=Object.fromEntries(Array.from(host.querySelectorAll('[data-fish-metric]'),el=>[el.dataset.fishMetric,el]));
    const help=$('fishHint'), phaseText=$('fishPhase'), back=$('fishBack'), reel=$('fishReel');
    const configured=()=>sim.configure({rig:$('fishRig').value,bait:$('fishBait').value,
      depth:$('fishDepth').value,assisted:$('fishAssist').checked});
    let visual;
    try { visual=window.__JUN_FISH_SCENE?.mount(host.querySelector('.shore-render'),{slot,weather,weatherKey,reducedMotion:lighter}); }
    catch (_) { host.querySelector('.shore-render').classList.add('shore-render-static'); }
    let audio, disposed=false, committed=false, frame=0, prevTime=null, lastPhase='', lastWords='', notice='', noticeUntil=0, chumPulse=0;
    function sound(name, s=sim.snapshot()) {
      if (!audio) {
        try { audio=window.__JUN_FISH_AUDIO?.create({core}); } catch (_) {}
      }
      audio?.event(name,{strength:s.tension,pan:s.pull,distance:s.distance});
    }
    function subscribe(selector,action,event='click') { $(selector).addEventListener(event,action); }
    function announce(message) {
      notice=message;noticeUntil=performance.now()+1800;
      update(sim.snapshot(),performance.now());
    }
    function update(s,now) {
      if(disposed)return;
      const phase=s.phase, done=phase==='landed'||phase==='miss', setup=phase==='setup';
      const previous=lastPhase;
      if(previous!==phase){
        lastPhase=phase;
        host.dataset.phase=phase;
        phaseText.textContent=phaseNames[phase]||phase;
        const active=document.activeElement;
        const moveToPlay=setupPanel.contains(active)&&!setup;
        setupPanel.hidden=!setup;playPanel.hidden=setup||done;meters.hidden=setup||done;
        back.hidden=!setup;resultPanel.hidden=!done;
        $('fishStrike').disabled=phase!=='wait'&&phase!=='bite';
        $('fishChumWater').disabled=phase!=='wait';
        if(previous==='air'&&phase==='wait')sound('splash',s);
        if(phase==='bite')sound('nibble',s);
        if(moveToPlay&&!done)$('fishAbort').focus({preventScroll:true});
        if(phase==='fight'&&active===$('fishStrike')){
          // The compact layout removes the disabled strike button from view.
          if(shortPhone.matches)reel.disabled=false;
          reel.focus({preventScroll:true});
        }
        if(done&&!committed){
          committed=true;
          sound(phase==='landed'?'land':'miss',s);
          const fallback=phase==='landed'?`${fishNames[s.fishId]||'魚'}を釣りました。`:(s.hint||'ここで竿を納めました。');
          const message=onFinish(s, fallback);
          if(disposed)return;
          $('fishSummary').textContent=message||fallback;
          $('fishSummary').focus({preventScroll:true});
        }
      }
      const defaultHelp=phase==='bite'&&s.biteReady?'今、竿を立ててアワセる！':setup? (canCast()? guides[$('fishRig').value] : '魚かごは満杯です。料理に使うか、海岸通りでミカンに分けましょう。'):
        (s.hint||guides.none);
      const words=now<noticeUntil&&phase!=='bite'&&phase!=='fight'&&!done? notice:defaultHelp;
      if(lastWords!==words){help.textContent=words;lastWords=words;}
      if(done&&previous==='fight'&&shortPhone.matches&&
         resultPanel.getBoundingClientRect().bottom>host.parentElement.getBoundingClientRect().bottom){
        resultPanel.scrollIntoView({block:'nearest',behavior:'instant'});
      }
      $('fishCast').disabled=!canCast();
      $('fishRigGuide').textContent=guides[$('fishRig').value];
      $('fishNet').disabled=!s.landable;
      host.dataset.landable=s.landable?'1':'0';
      host.dataset.biteReady=s.biteReady?'1':'0';
      if(s.reason)host.dataset.reason=s.reason;
      const nowChum='撒き餌をまく（残り '+s.chumLeft+'）';
      if($('fishChum').textContent!==nowChum)$('fishChum').textContent=nowChum;
      const extraChum='撒き餌を足す（残り '+s.chumLeft+'）';
      if($('fishChumWater').textContent!==extraChum)$('fishChumWater').textContent=extraChum;
      $('fishChum').disabled=!s.chumLeft||s.baitPulse>.34;
      $('fishChumWater').disabled=phase!=='wait'||!s.chumLeft||s.baitPulse>.34;
      const nextReel=s.reel?'巻くのを止める':'リールを巻く';
      if(reel.textContent!==nextReel)reel.textContent=nextReel;
      reel.disabled=!(phase==='wait'||phase==='fight');
      reel.setAttribute('aria-pressed',s.reel?'true':'false');
      $('fishDrag').disabled=phase!=='fight';
      const read=[['fishTension','tension',s.tension],['fishDistance','distance',s.distance],['fishStamina','stamina',s.stamina]];
      for(const [id,key,v] of read){
        const num=Math.round(clamp01(v)*100), metric=$(id);
        if(metric.value!==num/100||!shownMetrics[key].textContent){
          metric.value=num/100;
          shownMetrics[key].textContent=num+'%';
        }
      }
      if(phase==='fight'){
        host.dataset.tension=s.tension>.85?'high':s.tension<.17?'low':'mid';
        if(!s.landable && $('fishNet')===document.activeElement)reel.focus({preventScroll:true});
      } else delete host.dataset.tension;
      visual?.update({...s,baitStrength:s.baitPulse,baitPulse:chumPulse});
      audio?.update({reeling:s.reel,dragging:s.lineSlips,tension:s.tension,pan:s.pull});
    }
    function loop(now){
      frame=0;
      if(disposed||document.hidden)return;
      if(prevTime!==null)sim.tick(Math.min(.10,Math.max(0,(now-prevTime)/1000)));
      prevTime=now;
      update(sim.snapshot(),now);
      if(!disposed&&!document.hidden)frame=requestAnimationFrame(loop);
    }
    function visibility(){
      if(frame)cancelAnimationFrame(frame);
      frame=0;prevTime=null;
      if(document.hidden){
        sim.setReel(false);
        audio?.update({reeling:false,dragging:false});
      }else if(!disposed)frame=requestAnimationFrame(loop);
    }
    const rigChange=()=>{
      const rig=$('fishRig').value;
      $('fishBait').value=rig==='float'?'krill':'none';
      $('fishDepth').value=rig==='jig'?'bottom':rig==='minnow'?'surface':'middle';
      const value={float:62,jig:82,minnow:70}[rig];
      $('fishCastPower').value=value;
      $('fishCastValue').value=value+'%';
      configured();update(sim.snapshot(),performance.now());
    };
    subscribe('fishRig',rigChange,'change');
    for (const id of ['fishBait','fishDepth','fishAssist'])subscribe(id,configured,'change');
    subscribe('fishCastPower',()=>$('fishCastValue').value=$('fishCastPower').value+'%','input');
    subscribe('fishDrag',()=>{
      const value=+$('fishDrag').value;
      $('fishDragValue').value=value+'%';sim.setDrag(value/100);
    },'input');
    for(const id of ['fishChum','fishChumWater'])subscribe(id,()=>{
      if(sim.chum()){chumPulse++;sound('chum');announce('撒き餌が潮に広がりました。流れる先を狙います。');}
      else announce('この仕掛けや状況では、今は撒き餌を足せません。');
    });
    subscribe('fishCast',()=>{
      if(!canCast())return;
      configured();sim.setDrag(+$('fishDrag').value/100);
      if(sim.cast(+$('fishCastPower').value/100)){
        noticeUntil=0;sound('cast');update(sim.snapshot(),performance.now());
        // The setup form may have scrolled the water above the short viewport.
        if(shortPhone.matches)host.parentElement.scrollTop=0;
      }
    });
    subscribe('fishStrike',()=>{if(sim.strike())sound('strike');update(sim.snapshot(),performance.now());});
    subscribe('fishReel',()=>{sim.setReel(!sim.snapshot().reel);update(sim.snapshot(),performance.now());});
    subscribe('fishNet',()=>{sim.net();update(sim.snapshot(),performance.now());});
    subscribe('fishAbort',()=>{sim.abort();update(sim.snapshot(),performance.now());});
    subscribe('fishFinish',onBack);subscribe('fishBack',onBack);subscribe('fishAgain',onAgain);
    configured();update(sim.snapshot(),performance.now());
    document.addEventListener('visibilitychange',visibility);
    visibility();
    return {dispose(){
      if(disposed)return;
      disposed=true;
      if(frame)cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange',visibility);
      visual?.dispose();audio?.dispose();
    }};
  }
  window.__JUN_SHORE_UI={mount};
})();
