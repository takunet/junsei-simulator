/* In-game Shio-gane Tower trial. Integrates observation and input only.
 * Owns no clock loop, saved money, journal, award, storage, sound engine or route. */
((root)=>{
  'use strict';
  const MAX_QUEUE=2, GAP=.235;
  const POINTS=Object.freeze({left:-1.075,center:0,right:1.075});
  const WORDS=Object.freeze({left:'左',center:'中央',right:'右'});
  const PHASE=Object.freeze({field:'盤面',satellite:'灯台チャレンジ',jackpot:'JACKPOTチャレンジ',continue:'盤面へ戻る'});
  const RESULT=Object.freeze({lighthouse:'灯台チャレンジを突破。JACKPOTチャレンジへ。',
    'back-to-field':'盤面へ戻りました。',queued:'中央の建設口からタワーを組み立てます。',build:'タワーの建設が始まります。',erected:'中央にタワーが建ちました。投入してまっすぐ手前へ押しましょう。'});
  const REEL_WORDS=Object.freeze({miss:'今回ははずれ',satellite:'777。灯台チャレンジへ',orb:'オーブの役',medals:'メダルの役'});
  const COMPACT_GUIDE=Object.freeze({
    satellite:['灯台チャレンジ','下へスクロール ↓','下へスクロールし、「灯台チャレンジを始める」ボタンへ進んでください。'],
    jackpot:['JACKPOTチャレンジ','下へスクロール ↓','下へスクロールし、「JACKPOTチャレンジを始める」ボタンへ進んでください。'],
    preparing:['建設口を準備中','詳しくは下へ ↓','タワーの建設口を準備中です。進み具合は画面の下にあります。'],
    building:['タワー建設中','詳しくは下へ ↓','タワー建設中です。進み具合は画面の下にあります。'],
    exhausted:['試遊メダル終了','ゲーム選択は上へ ↑','試遊メダルを使い切りました。上へスクロールすると「ゲーム選択へ戻る」ボタンがあります。'],
    paused:['試遊台を停止中','ゲーム選択は上へ ↑','試遊台を一時停止しました。上へスクロールすると「ゲーム選択へ戻る」ボタンがあります。'],
    progress:['進行状況は下へ ↓','','進行状況は画面の下にあります。']
  });
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function aimLimit(g){
    // A new extension must only narrow the launcher's real hard limits.
    const valid=n=>Number.isFinite(n)&&n>=.08&&n<=4;
    const legacy=valid(g?.entryHalf)?g.entryHalf:null;
    const safe=valid(g?.safeEntryHalf)?g.safeEntryHalf:null;
    const limit=legacy==null?(safe??1.075):safe==null?legacy:Math.min(legacy,safe);
    return Math.floor(limit*1000+1e-8)/1000;
  }
  function aimValue(x,limit){
    return Number.isFinite(x)?Number(clamp(x,-limit,limit).toFixed(3)):null;
  }
  function aimText(x,limit){
    return x===0?'中央':(x<0?'左':'右')+Math.round(Math.abs(x)/limit*100)+'%';
  }
  let nextVisit=0;
  function viewProgress(raw){
    if(!raw||raw.failed===true||!Object.hasOwn(PHASE,raw.phase)||!Number.isInteger(raw.orbs)||raw.orbs<0||raw.orbs>3)return null;
    const constructing=raw.constructing===true, pending=raw.pendingDraw;
    const drawId=!constructing&&['satellite','jackpot'].includes(raw.phase)&&pending&&
      pending.kind===raw.phase&&typeof pending.id==='string'&&/^[a-zA-Z0-9:_-]{1,96}$/.test(pending.id)?pending.id:null;
    const checker=raw.checker,number=(x)=>Number.isSafeInteger(x)&&x>=0&&x<=4096?x:0;
    const rise=raw.towerRise;
    const labels={waiting:'建設位置が空くのを待っています',raising:'床下から組み立て中',assembled:'組み立て完了',transferring:'盤面へ着座中'};
    const riseView=rise&&Object.hasOwn(labels,rise.phase)&&number(rise.total)>=1&&number(rise.total)<=3&&number(rise.index)>=1&&number(rise.index)<=rise.total&&
      number(rise.totalLayers)>=1&&number(rise.layersSeen)<=rise.totalLayers?Object.freeze({phase:rise.phase,label:labels[rise.phase],index:rise.index,total:rise.total,
        layers:number(rise.layersSeen),maximum:rise.totalLayers}):null;
    return {phase:raw.phase,orbs:raw.orbs,constructing,drawId,rise:riseView,
      checker:checker?{hits:number(checker.hits),left:number(checker.left),right:number(checker.right),pending:number(checker.pending),awaitingSupply:number(checker.awaitingSupply)+(checker.activeSupply?1:0)}:null,
      after777:raw.challengeTrigger==='checker-777',
      result:raw.result==='queued'&&riseView?.phase==='waiting'&&riseView.index>1?'次の塔が建つまで、今ある塔を押せます。':Object.hasOwn(RESULT,raw.result)?RESULT[raw.result]:'',
      title:raw.preparingLift===true?'建設口を整えています':constructing?'タワー建設中':PHASE[raw.phase],canFeed:raw.phase==='field'&&!constructing};
  }
  function receivedAmount(event,session){
    if(event?.type!=='outlet'||event.session!==session||event.support!=='receiver'||event.lane!=='center'||
      typeof event.key!=='string'||!event.key.length)return 0;
    const amount=event.amount??1;
    return Number.isSafeInteger(amount)&&amount>=1&&amount<=9999?amount:0;
  }
  function dependencies(){
    const provider=root.__JUN_SHIOGANE_TRIAL_PROVIDER;
    const integrated=root.__JUN_SHIOGANE_COMBINED_VIEW;
    const combined=provider?.checkerPresentation===true&&typeof integrated?.create==='function'&&
      typeof root.__JUN_SHIOGANE_REELS?.createSequencer==='function'&&typeof root.__JUN_SHIOGANE_SUPPLY_FLAP?.create==='function';
    const view=combined?integrated:root.__JUN_SHIOGANE_PLAY_VIEW;
    return provider?.kind==='wide-release-trial'&&Number.isInteger(provider.stock)&&provider.stock>=1&&provider.stock<=520&&provider.physicalTower===true&&provider.officialLoop===true&&
      Number.isInteger(provider.trialTokens)&&provider.trialTokens>=1&&provider.trialTokens<=512&&provider.core?.geometry&&
      typeof provider.create==='function'&&typeof view?.create==='function'?{provider,view,combined}:null;
  }
  function mount(host,{onBack,quiet=()=>false,recoveryAudio}={}){
    const deps=dependencies();
    if(!deps||!host||typeof onBack!=='function')return null;
    const {provider,view,combined}=deps,doc=host.ownerDocument,win=doc.defaultView;
    const session='shiogane-trial-'+(++nextVisit);
    let engine,initial,limit,points=POINTS,physicalTick=null;
    try{
      engine=provider.create({session,boardAudio:combined&&!!recoveryAudio?.board});
      if(!['tick','insert','inspect','drain','close','progress','startStage'].every(fn=>typeof engine?.[fn]==='function'))throw Error('unsupported trial engine');
      initial=viewProgress(engine.progress());
      const board=engine.inspect();
      if(combined&&Number.isSafeInteger(board?.tick)&&board.tick>=0)physicalTick=board.tick;
      limit=aimLimit({...provider.core.geometry,...board?.geometry});
      const holeX=side=>board?.checkers?.find(h=>h.side===side)?.x;
      const lx=holeX('left'),rx=holeX('right');
      if(combined&&Number.isFinite(lx)&&Number.isFinite(rx)&&lx>=-limit&&lx<0&&rx>0&&rx<=limit)
        points=Object.freeze({left:lx,center:0,right:rx});
      if(!initial||(combined&&(!initial.checker||typeof engine.drainSupply!=='function')))throw Error('unsupported trial loop state');
    }catch(_){
      try{engine?.close?.(session);}catch(_){}
      return null;
    }
    const events=new win.AbortController(), comfort=win.matchMedia?.('(prefers-reduced-motion: reduce)');
    const compactGuide=win.matchMedia?.('(max-width:540px) and (max-height:640px)');
    const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:events.signal});
    host.innerHTML=`
      <section class="shiogane-trial" id="shioganeTrialPanel" aria-labelledby="shioganeTrialHeading">
        <header class="shiogane-trial-head">
          <div class="shiogane-trial-top" id="shioganeTrialTop">
            <span class="shiogane-trial-kicker">無料<span class="shiogane-trial-desktop">の試遊</span></span>
            <h2 id="shioganeTrialHeading" tabindex="-1">潮鋼タワー<span class="shiogane-trial-desktop">（お試し）</span></h2>
            <button type="button" class="shiogane-trial-back" id="shioganeTrialBack">ゲーム選択へ戻る</button>
            <span class="shiogane-trial-compact-head-guide" id="shioganeTrialCompactHeadGuide" aria-hidden="true" hidden><strong id="shioganeTrialHeadGuideTitle"></strong><span id="shioganeTrialHeadGuideDirection"></span></span>
          </div>
          <p class="shiogane-trial-desktop" aria-hidden="true">左・中央・右から投入。押し板のすぐ手前、左右の入賞口に入るたびにリールが回ります。777か、オーブ3個で灯台チャレンジへ。財布や通常メダルは使いません。</p>
        </header>
        <div class="shiogane-trial-machine">
          <canvas class="shiogane-trial-canvas" id="shioganeTrialCanvas" width="1" height="1"
            role="img" aria-label="潮鋼タワーの盤面。押し板が往復し、積もったメダルの塔を手前へ押します。" aria-describedby="shioganeTrialHelp"></canvas>
          <div id="shioganeTrialReels" hidden></div>
        </div>
        <div class="shiogane-trial-meters" aria-label="試遊メダル">
          <div class="shiogane-trial-feed-meters" role="group" aria-label="投入の状況">
            <span><span>投入可能</span><output id="shioganeTrialRemaining" aria-label="投入できる残り" aria-live="off"></output><span>枚</span></span>
            <span><span>投入待ち</span><output id="shioganeTrialInputPending" aria-label="投入待ち" aria-live="off">0</output><span>枚</span>
              <span class="shiogane-trial-input-lamps" id="shioganeTrialInputLamps" data-pending="0" aria-hidden="true"><i></i><i></i></span></span>
            <span><span>投入済み</span><output id="shioganeTrialInputAccepted" aria-label="投入済み" aria-live="off">0</output><span>枚</span></span>
          </div>
          <div class="shiogane-trial-recovery-meters">
            <span><span>回収</span><output id="shioganeTrialCollected" aria-label="回収した試遊メダル">0</output><span>枚</span></span>
            <span class="shiogane-trial-compact-checker" id="shioganeTrialCheckerCompact" aria-hidden="true" hidden><span>入賞</span><strong></strong></span>
            <span id="shioganeTrialTowerMeter" hidden><span>うち塔</span><output id="shioganeTrialTowerCollected" aria-label="塔から回収した試遊メダル">0</output><span>枚</span></span>
          </div>
          <span class="shiogane-trial-input-live" id="shioganeTrialInputReadout" role="status" aria-live="polite" aria-atomic="true"></span>
        </div>
        <div id="shioganeTrialAim" class="shiogane-trial-aim" role="group" aria-label="メダルを入れる位置">
          <button type="button" data-lane="left" aria-pressed="false">左</button>
          <button type="button" data-lane="center" aria-pressed="true">中央</button>
          <button type="button" data-lane="right" aria-pressed="false">右</button>
        </div>
        <div class="shiogane-trial-fine">
          <label for="shioganeTrialAimFine">狙いの微調整</label>
          <output id="shioganeTrialAimValue" for="shioganeTrialAimFine">中央</output>
          <input type="range" id="shioganeTrialAimFine" value="0" step="0.001" min="${-limit}" max="${limit}" aria-valuetext="中央" aria-describedby="shioganeTrialAimHint">
          <p class="shiogane-trial-desktop" id="shioganeTrialAimHint">左右は入賞口、中央は手前の回収口を狙いやすい位置です。スライダーで微調整できます。</p>
        </div>
        <button type="button" class="shiogane-trial-primary" id="shioganeTrialInsert"><span class="shiogane-trial-insert-label">メダルを1枚投入</span><span class="shiogane-trial-compact-guide" id="shioganeTrialCompactGuide" aria-hidden="true" hidden><strong id="shioganeTrialGuideTitle"></strong><span id="shioganeTrialGuideDirection"></span></span></button>
        <span class="shiogane-trial-compact-live" id="shioganeTrialGuideLive" role="status" aria-live="polite" aria-atomic="true"></span>
        <p id="shioganeTrialStatus" class="shiogane-trial-status" role="status" aria-live="off">中央を選択中です。</p>
        <span id="shioganeTrialMessageReadout" class="shiogane-trial-input-live" role="status" aria-live="polite" aria-atomic="true"></span>
        <div class="shiogane-trial-progress" aria-label="タワーの進み具合">
          <span id="shioganeTrialOrbs">オーブ 0 / 3</span>
          <span id="shioganeTrialStage" tabindex="-1" role="status" aria-live="polite">盤面</span>
          <button type="button" id="shioganeTrialChallenge" hidden></button>
          <p id="shioganeTrialStageResult" class="shiogane-trial-result" role="status" hidden></p>
          <p id="shioganeTrialRise" class="shiogane-trial-result" hidden></p>
        </div>
        <p id="shioganeTrialCheckerStatus" aria-live="polite" role="status" hidden></p>
        <details class="shiogane-trial-help">
          <summary>遊び方と回収のルール</summary>
          <div>
            <p id="shioganeTrialHelp">左・中央・右から投入。押し板のすぐ手前、左右の入賞口に入るたびにリールが回ります。777か、オーブ3個で灯台チャレンジへ。財布や通常メダルは使いません。</p>
            <p>左右は入賞口、中央は手前の回収口を狙いやすい位置です。スライダーで微調整できます。</p>
            <p class="shiogane-trial-note">手前の中央受け口に落ちた分だけ回収。左右の脇に落ちた分は回収されません。持ち帰りや交換はできず、ゲーム内の時間も進みません。</p>
          </div>
        </details>
      </section>`;
    const panel=host.querySelector('#shioganeTrialPanel'),canvas=panel.querySelector('#shioganeTrialCanvas');
    const activeCtx=canvas.getContext('2d'),aim=panel.querySelector('#shioganeTrialAim');
    const focus=panel.querySelector('#shioganeTrialHeading'),add=panel.querySelector('#shioganeTrialInsert');
    const remainEl=panel.querySelector('#shioganeTrialRemaining'),catchesEl=panel.querySelector('#shioganeTrialCollected');
    const inputPending=panel.querySelector('#shioganeTrialInputPending'),inputAccepted=panel.querySelector('#shioganeTrialInputAccepted'),
      inputLamps=panel.querySelector('#shioganeTrialInputLamps'),inputReadout=panel.querySelector('#shioganeTrialInputReadout');
    const message=panel.querySelector('#shioganeTrialStatus'),back=panel.querySelector('#shioganeTrialBack');
    const messageReadout=panel.querySelector('#shioganeTrialMessageReadout');
    const orbCount=panel.querySelector('#shioganeTrialOrbs'),phaseLabel=panel.querySelector('#shioganeTrialStage');
    const fine=panel.querySelector('#shioganeTrialAimFine'),aimLabel=panel.querySelector('#shioganeTrialAimValue');
    const towerEl=panel.querySelector('#shioganeTrialTowerCollected'),towerMeter=panel.querySelector('#shioganeTrialTowerMeter');
    const checkerStatus=panel.querySelector('#shioganeTrialCheckerStatus'),reelHost=panel.querySelector('#shioganeTrialReels');
    const compactChecker=panel.querySelector('#shioganeTrialCheckerCompact'),compactCheckerValue=compactChecker.querySelector('strong');
    let reels=null,flap=null;
    const reelFacts=new Set(),supplyCues=[];
    if(combined){
      flap=root.__JUN_SHIOGANE_SUPPLY_FLAP.create({session});
      reels=root.__JUN_SHIOGANE_REELS.createSequencer({reduced:!!quiet()||!!comfort?.matches,
        onSettled:e=>{flap?.reelsStopped({session,receiptId:e.id,kind:e.kind});reelResult=REEL_WORDS[e.kind]??'';}});
    }else if(initial.checker&&typeof root.__JUN_SHIOGANE_REELS?.mount==='function'){
      // Legacy overlay only; the cabinet sequencer above shares this room's RAF.
      try{reels=root.__JUN_SHIOGANE_REELS.mount(reelHost,{reducedMotion:!!quiet()||!!comfort?.matches});}catch(_){}
    }
    const challenge=panel.querySelector('#shioganeTrialChallenge'),resultEl=panel.querySelector('#shioganeTrialStageResult');
    const riseEl=panel.querySelector('#shioganeTrialRise');
    const guide=panel.querySelector('#shioganeTrialCompactGuide'),guideTitle=panel.querySelector('#shioganeTrialGuideTitle'),
      guideDirection=panel.querySelector('#shioganeTrialGuideDirection'),guideLive=panel.querySelector('#shioganeTrialGuideLive');
    const top=panel.querySelector('#shioganeTrialTop'),headGuide=panel.querySelector('#shioganeTrialCompactHeadGuide'),
      headGuideTitle=panel.querySelector('#shioganeTrialHeadGuideTitle'),headGuideDirection=panel.querySelector('#shioganeTrialHeadGuideDirection');
    if(!activeCtx){
      events.abort();
      try{engine.close(session);}catch(_){}
      host.replaceChildren();
      return null;
    }
    const choices=Array.from(aim.querySelectorAll('button[data-lane]'));
    const trialTokens=provider.trialTokens;
    let closed=false,drawingFailed=false,selected='center',selectedX=0,left=trialTokens,collected=0,towerCollected=0,serial=0,reelResult='';
    let lastNow=null,lastPaint=null,cool=0,screen=null,screenKey='',paintNeeded=true,renderState=null;
    let shownCollected=0,shownTowerCollected=0,recoveryThrough=null;
    const queue=[],seen=new Set(),calledDraws=new Set();
    let progress=initial,shownGuide=null;
    const say=(s,announce=true)=>{
      if(message.textContent!==s)message.textContent=s;
      const spoken=announce?s:'';
      if(messageReadout.textContent!==spoken)messageReadout.textContent=spoken;
    };
    const visible=()=>!doc.hidden&&!closed&&panel.isConnected;
    const keyText=()=>selected?WORDS[selected]+'を選択中です。':aimText(selectedX,limit)+'を狙います。';
    function refresh(){
      const canUse=left-queue.length>0&&!drawingFailed&&progress.canFeed;
      // A reservation is not a spent medal. Render only this existing split.
      const available=String(Math.max(0,left-queue.length)),waiting=String(queue.length),accepted=String(trialTokens-left);
      if(remainEl.value!==available||inputPending.value!==waiting||inputAccepted.value!==accepted){
        if(remainEl.value!==available)remainEl.value=available;
        if(inputPending.value!==waiting)inputPending.value=waiting;
        if(inputAccepted.value!==accepted)inputAccepted.value=accepted;
        if(inputLamps.dataset.pending!==waiting)inputLamps.dataset.pending=waiting;
        inputReadout.textContent='投入可能 '+available+'枚、投入待ち '+waiting+'枚、投入済み '+accepted+'枚。';
      }
      if(!combined)showRecovery();
      const disabled=String(!canUse||queue.length>=MAX_QUEUE);
      if(add.getAttribute('aria-disabled')!==disabled)add.setAttribute('aria-disabled',disabled);
      showCompactGuide(disabled==='true');
    }
    function showCompactGuide(disabled){
      // Presentation only. The actual challenge stays on its separate button.
      let cue=null;
      if(compactGuide?.matches&&disabled){
        if(drawingFailed)cue=COMPACT_GUIDE.paused;
        else if(!challenge.hidden&&progress.drawId)cue=COMPACT_GUIDE[progress.phase]??null;
        else if(progress.constructing)cue=progress.title==='建設口を整えています'?COMPACT_GUIDE.preparing:COMPACT_GUIDE.building;
        else if(left===0)cue=COMPACT_GUIDE.exhausted;
        else if(!progress.canFeed)cue=COMPACT_GUIDE.progress;
      }
      if(cue===shownGuide)return;
      shownGuide=cue;
      guide.hidden=headGuide.hidden=!cue;
      if(cue)add.dataset.compactGuide=top.dataset.compactGuide='on';
      else{delete add.dataset.compactGuide;delete top.dataset.compactGuide;}
      guideTitle.textContent=headGuideTitle.textContent=cue?.[0]??'';
      guideDirection.textContent=headGuideDirection.textContent=cue?.[1]??'';
      guideLive.textContent=cue?.[2]??'';
    }
    let collectedPieces=0,shownPieces=0,mutedThrough=0;
    let boardContacts=0,boardLandings=0,boardSoundDeadline=null;
    function clearBoardSound(){
      boardContacts=boardLandings=0;boardSoundDeadline=null;
    }
    function updateBoardSound(now,received){
      if(!combined||!recoveryAudio?.board||!engine.drainBoardSound)return;
      const a=engine.drainBoardSound();
      if(received){clearBoardSound();return;} // The visible tray wins this beat.
      if(a){
        boardContacts=Math.min(5,boardContacts+a.contacts);
        boardLandings=Math.min(5,boardLandings+a.landings);
        boardSoundDeadline??=now+47;
      }
      if(boardSoundDeadline!==null&&now>=boardSoundDeadline){
        try{recoveryAudio.board(boardContacts,boardLandings);}catch(_){}
        clearBoardSound();
      }
    }
    function stopRecoveryCue(){
      mutedThrough=collectedPieces;clearBoardSound();
      try{recoveryAudio?.stop?.();}catch(_){}
    }
    function showRecovery(){
      const newlyShown=collectedPieces-Math.max(shownPieces,mutedThrough);
      shownPieces=collectedPieces;
      if(shownCollected!==collected){
        shownCollected=collected;catchesEl.value=String(shownCollected);
      }
      if(shownTowerCollected!==towerCollected){
        shownTowerCollected=towerCollected;towerMeter.hidden=false;towerEl.value=String(shownTowerCollected);
      }
      // Combined requires an actual post-receipt board draw before requesting this cue.
      // A repeated paint has no newly shown credit; legacy views are silent.
      if(combined&&newlyShown>0&&visible()){
        try{recoveryAudio?.play?.(newlyShown);}catch(_){}
      }
    }
    function inputUnavailable(state){
      if(state.constructing)return state.title==='建設口を整えています'?'建設口を準備中です。':'タワー建設中です。';
      if(state.drawId&&!calledDraws.has(state.drawId))return state.title+'を先に進めてください。';
      return '盤面の進行中は投入できません。';
    }
    const stockSpent='試遊メダルを使い切りました。盤面の動きは引き続き見られます。';
    const returnedText=count=>'未受理の'+count+'枚を投入可能に戻しました。';
    function display(next){
      if(!next)throw Error('invalid trial progress');
      if(!next.canFeed&&queue.length){
        const returned=queue.length;
        queue.length=0;refresh();
        say(inputUnavailable(next)+' '+returnedText(returned));
      }
      progress=next;
      const orbs='オーブ '+next.orbs+' / 3';
      if(orbCount.textContent!==orbs)orbCount.textContent=orbs;
      if(phaseLabel.textContent!==next.title)phaseLabel.textContent=next.title;
      if(next.checker){
        checkerStatus.hidden=false;
        // The compact visual copy never creates a second live announcement.
        const compactLabel='左'+next.checker.left+'・右'+next.checker.right;
        if(compactCheckerValue.textContent!==compactLabel)compactCheckerValue.textContent=compactLabel;
        if(compactChecker.hidden)compactChecker.hidden=false;
        const detail=['左右の入賞口 '+next.checker.hits+' 回（左 '+next.checker.left+'・右 '+next.checker.right+'）'];
        if(next.checker.pending)detail.push('抽選待ち '+next.checker.pending);
        if(next.checker.awaitingSupply)detail.push('盤面への供給待ち '+next.checker.awaitingSupply);
        if(next.after777)detail.push('777 から灯台チャレンジ');
        else if(reelResult)detail.push(reelResult);
        const label=detail.join('・');
        if(checkerStatus.textContent!==label)checkerStatus.textContent=label;
      }
      const show=!!next.drawId&&!calledDraws.has(next.drawId)&&!drawingFailed;
      const appeared=show&&challenge.hidden,focused=doc.activeElement;
      if(challenge.hidden===show)challenge.hidden=!show;
      if(show&&challenge.textContent!==next.title+'を始める')challenge.textContent=next.title+'を始める';
      if(appeared&&focused===add)challenge.focus({preventScroll:true});
      else if(!show&&focused===challenge)phaseLabel.focus({preventScroll:true});
      if(resultEl.textContent!==next.result)resultEl.textContent=next.result;
      if(resultEl.hidden===!!next.result)resultEl.hidden=!next.result;
      const r=next.rise;
      const towerText=r?(r.total>1?r.index+' / '+r.total+'棟目・':'')+r.label+'（'+r.layers+' / '+r.maximum+'段）':'';
      if(riseEl.hidden===!!r)riseEl.hidden=!r;
      if(riseEl.textContent!==towerText)riseEl.textContent=towerText;
      refresh();
    }
    function choose(name){
      if(!Object.hasOwn(points,name)||selected===name)return;
      updateAim(aimValue(points[name],limit),name);
    }
    function updateAim(x,exact=null){
      if(x==null)return;
      selectedX=x;selected=exact;
      for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.lane===selected));
      const label=aimText(x,limit);
      fine.value=String(x);fine.setAttribute('aria-valuetext',label);aimLabel.value=label;
      if(!drawingFailed&&left>0)say(keyText());
    }
    on(fine,'input',()=>{
      const x=aimValue(fine.valueAsNumber,limit);
      const exact=Object.keys(points).find(k=>aimValue(points[k],limit)===x)??null;
      updateAim(x,exact);
    });
    function enqueue(){
      if(!visible()||drawingFailed)return;
      if(!progress.canFeed){say(inputUnavailable(progress));return;}
      if(left-queue.length<=0){
        say(left===0?stockSpent:queue.length+'枚投入待ちです。待ち分の投入をお待ちください。');return;
      }
      if(queue.length>=MAX_QUEUE){say(queue.length+'枚投入待ちです。メダルが入ってからお試しください。');return;}
      const label=selected?WORDS[selected]:aimText(selectedX,limit);
      queue.push({x:selectedX,label});
      say(label+'に投入を予約しました。'+queue.length+'枚投入待ちです。',false);
      refresh();
    }
    on(aim,'click',event=>{
      const button=event.target.closest('button[data-lane]');
      if(button&&aim.contains(button))choose(button.dataset.lane);
    });
    on(aim,'keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      const i=choices.findIndex(b=>b.dataset.lane===selected);
      const k=event.key==='Home'?0:event.key==='End'?2:(i+(event.key==='ArrowLeft'?2:1))%3;
      event.preventDefault();choose(choices[k].dataset.lane);choices[k].focus();
    });
    on(add,'click',enqueue);
    on(challenge,'click',()=>{
      const drawId=progress.drawId;
      if(!visible()||drawingFailed||!drawId||calledDraws.has(drawId))return;
      try{
        const result=engine.startStage({session,activation:'draw-'+(++serial),drawId});
        if(result?.ok!==true){say('チャレンジはまだ始められません。');return;}
        calledDraws.add(drawId);display(viewProgress(engine.progress()));paintNeeded=true;
      }catch(_){failure();}
    });
    on(add,'keydown',event=>{
      if(event.repeat&&['Enter',' ','Spacebar'].includes(event.key))event.preventDefault();
    });
    on(back,'click',()=>{if(!closed)onBack();});
    on(panel,'keydown',event=>{
      if(event.key==='Escape'&&!event.defaultPrevented&&!closed){
        event.preventDefault();event.stopPropagation();onBack();
      }
    });
    on(doc,'visibilitychange',()=>{
      if(doc.hidden)stopRecoveryCue();
      lastNow=null;lastPaint=null;paintNeeded=true;
      if(doc.hidden&&queue.length){
        const returned=queue.length;
        queue.length=0;refresh();
        say('画面を離れたため、'+returnedText(returned));
      }
    });
    function consume(events){
      for(const event of events){
        const amount=receivedAmount(event,session);
        if(!amount||seen.has(event.key))continue;
        seen.add(event.key);
        collected+=amount;collectedPieces++;
        if(event.source==='tower')towerCollected+=amount;
        // Credits are authoritative now. Bind only their display to the frame
        // endpoint (the provider can drain several fixed steps at once).
        if(combined)recoveryThrough=physicalTick??Infinity;
      }
    }
    function consumeReels(reduced,dt){
      if(typeof engine.peekChecker!=='function'||typeof engine.ackChecker!=='function')return;
      reels?.setReduced?.(reduced);
      // This is strictly a paint clock. The physical clock has already run.
      if(combined){
        const local=reels?.snapshot?.();
        const backlog=progress.checker?.pending||0;
        const tempo=local?.kind==='satellite'?1:backlog>=12?5:local?.pending>=5?3:1;
        reels?.step?.(Math.min(55,dt*1000)*tempo);
        for(const e of engine.drainSupply())if(e?.session===session&&supplyCues.length<8192)supplyCues.push(e);
      }
      const next=engine.peekChecker();
      if(next&&Object.hasOwn(REEL_WORDS,next.kind)){
        if(combined&&!reelFacts.has(next.id)){
          if(flap?.resolved({session,receiptId:next.id,kind:next.kind})?.ok)reelFacts.add(next.id);
        }
        let taken=true;
        if(reels){
          try{const accepted=reels.enqueue(next);taken=(accepted===true||accepted?.ok===true);}
          catch(_){try{reels.dispose();}catch(_){}reels=null;}
        }
        if(taken&&engine.ackChecker(next.id)&&(!reels||!combined))reelResult=REEL_WORDS[next.kind];
      }
      if(!flap)return;
      for(let i=0;i<supplyCues.length;){
        const e=supplyCues[i];
        if(!reelFacts.has(e.receiptId)){i++;continue;}
        if(e.type==='supply-reserved')flap.queued(e);
        else if(e.type==='supply-release')flap.released(e);
        else if(e.type==='supply-complete')flap.completed(e);
        supplyCues.splice(i,1);
      }
    }
    function failure(){
      if(!drawingFailed)stopRecoveryCue();
      if(drawingFailed)return;
      const returned=queue.length;
      drawingFailed=true;queue.length=0;challenge.hidden=true;refresh();
      say('試遊台を一時停止しました。'+(returned?' '+returnedText(returned):'ゲーム選択へ戻れます。'));
    }
    on(canvas,'contextlost',event=>{event.preventDefault();failure();});
    const cap=(n,min,max)=>Math.max(min,Math.min(max,n));
    function draw(now,reduced){
      const rect=canvas.getBoundingClientRect();
      const w=Math.round(rect.width),h=Math.round(rect.height);
      if(w<2||h<2)return;
      const dpr=Math.min(cap(win.devicePixelRatio||1,1,1.5),Math.sqrt(480000/(w*h)));
      const width=Math.max(1,Math.round(w*dpr)),height=Math.max(1,Math.round(h*dpr));
      const k=w+'x'+h+'@'+width+'x'+height;
      if(k!==screenKey){
        screen?.dispose?.();screen=null;
        canvas.width=width;canvas.height=height;
        screen=view.create({width:w,height:h,dpr,core:provider.core,framed:true});
        if(!screen?.draw)throw Error('trial display unavailable');
        const r=screen.layout?.reelWindow;
        const overlay=!combined&&reels&&r&&[r.x,r.y,r.width,r.height].every(Number.isFinite)&&r.x>=0&&r.y>=0&&r.width>0&&r.height>0&&r.x+r.width<=w&&r.y+r.height<=h;
        reelHost.hidden=!overlay;
        if(overlay)Object.assign(reelHost.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});
        screenKey=k;paintNeeded=true;
      }
      if(!paintNeeded&&lastPaint!==null&&now-lastPaint<(reduced?36:15))return;
      if(!renderState)renderState=engine.inspect();
      activeCtx.setTransform(width/w,0,0,height/h,0,0);
      if(combined){
        const painted=screen.draw(activeCtx,renderState,{reduced,reel:reels?.snapshot?.(),flap:flap?.sample(renderState,{reducedMotion:reduced})});
        if(recoveryThrough!==null&&Number.isSafeInteger(renderState?.tick)&&renderState.tick>=recoveryThrough&&Number.isFinite(painted?.drawn)){
          recoveryThrough=null;showRecovery();
        }
      }else screen.draw(activeCtx,renderState,{reduced});
      paintNeeded=false;lastPaint=now;
    }
    function frame(now){
      if(!visible()||!Number.isFinite(now)||drawingFailed){lastNow=null;return;}
      try{
        const reduced=!!quiet()||!!comfort?.matches;
        const dt=lastNow===null?0:cap((now-lastNow)/1000,0,.05);
        lastNow=now;cool=Math.max(0,cool-dt);
        if(progress.canFeed&&queue.length&&cool<=0&&left>0){
          const shot=queue.shift(),inserted=engine.insert({session,activation:'input-'+(++serial),x:shot.x});
          cool=GAP;
          if(inserted?.ok===true){
            left--;paintNeeded=true;
            say(left===0?stockSpent:shot.label+'にメダルを1枚投入しました。',left===0);
          }else say('台が投入を受け付けませんでした。 '+returnedText(1));
          refresh();
        }
        if(dt>0){
          const advanced=engine.tick(dt);
          if(combined&&physicalTick!==null)physicalTick=Number.isSafeInteger(advanced)&&advanced>=0?physicalTick+advanced:null;
        }
        const beforePieces=collectedPieces;
        consume(engine.drain());consumeReels(reduced,dt);display(viewProgress(engine.progress()));
        // Do not build the observation on a frame that will not render.
        renderState=null;draw(now,reduced);
        updateBoardSound(now,beforePieces!==collectedPieces||recoveryThrough!==null);
      }catch(_){failure();}
    }
    function dispose(){
      if(closed)return;
      closed=true;events.abort();queue.length=0;seen.clear();calledDraws.clear();stopRecoveryCue();
      try{screen?.dispose?.();}catch(_){}
      try{reels?.dispose?.();}catch(_){}reels=null;
      try{flap?.dispose?.();}catch(_){}flap=null;reelFacts.clear();supplyCues.length=0;
      try{engine.close(session);}catch(_){}
      renderState=null;screen=null;recoveryThrough=null;host.replaceChildren();
    }
    display(initial);
    focus.focus({preventScroll:true});
    return Object.freeze({frame,dispose,focus});
  }
  const api=Object.freeze({ready:()=>!!dependencies(),mount});
  if(typeof module==='object'&&module.exports)module.exports=Object.freeze({...api,viewProgress,receivedAmount,aimLimit,aimValue,aimText});
  else root.__JUN_SHIOGANE_TRIAL=api;
})(globalThis);
