/* Original Onomichi cabinet stories. A presentation scheduler, not a lottery. */
(() => {
  'use strict';
  const tiers=Object.freeze({
    normal: {rank:1,label:'予兆',mark:'○',frames:560},
    red:    {rank:2,label:'赤演出・展開',mark:'／／',frames:900},
    gold:   {rank:3,label:'金演出・山場',mark:'◆◆◆',frames:1240},
    crest:  {rank:4,label:'成立印・結果',mark:'⬢',frames:1400}
  });

  const stories={
    signal: {title:'引き波',actor:'ren',opponent:null,
      start:'水面に新しい引き波。', next:'海面から目を離さずに。', impact:'潮の向きが変わる。', entrance:'iris', action:'signal-lamp'},
    bridge: {title:'桟橋の連結',actor:'ren',opponent:'shino',
      start:'連結器があと一目盛り。',next:'ミカと一条凪。二人が同じ目印を狙う。',impact:'二班の連結器が向き合った。',entrance:'cross',action:'rail-coupler'},
    freight: {title:'夜明けの搬入',actor:'akari',opponent:'kurogane',
      start:'低い霧の中、搬入口が開く。',next:'鬼頭大龍が進路を塞ぐ。',impact:'大金具が支点に届くか。',entrance:'gate',action:'counterweight'},
    beacon: {title:'水道の灯標',actor:'ren',opponent:null,
      start:'小さな誘導灯が沖に浮かぶ。',next:'源三が鏡を返して光をつなぐ。',impact:'灯標の歯車が合う、その一瞬。',entrance:'iris',action:'beacon-aperture'},
    rival: {title:'巡回クレーン',actor:'akari',opponent:'shino',
      start:'一条凪の吊り荷が視界を横切る。',next:'源三が横風を読み、吊り具を返す。',impact:'二つのクレーンが同じ高さに並んだ。',entrance:'cross',action:'crane-sweep'},
    echo: {title:'もう一つの航路',actor:'ren',opponent:'kurogane',
      start:'短い静けさ。反対側の通路へ。',next:'遠くで別の合図が返ってくる。',impact:'連絡線から応答。',entrance:'iris',action:'dimmer'},
    bonus: {title:'昇降機の解錠',actor:'akari',opponent:null,
      start:'最後の掛け金が外れた。',next:'整備班が合図を返す。',impact:'作動完了。',entrance:'gate',action:'rail-coupler'},
    crest: {title:'水路開通',actor:'akari',opponent:'kurogane',
      start:'左右の水門が同時に開く。',next:'対岸に源三の木槌の音が響く。',impact:'成立印が刻まれた。',entrance:'crest',action:'crest-lock'},
    loss: {title:'静かな引き波',actor:'ren',opponent:null,
      start:'潮が引き、金具を戻す。',next:'次の合図を待つ。',impact:'点検に戻る。',entrance:'iris',action:'dimmer'}
  };

  // Dialogue follows the roles in these storyboards. Rotation is keyed to
  // the already-determined turn number, never another random draw.
  const tensionLines={
    bridge:[['shino','challenge'],['ren','brace'],['akari','brace']],
    freight:[['kurogane','challenge'],['akari','notice'],['kurogane','brace'],['akari','advance']],
    beacon:[['ren','advance'],['ren','notice'],['akari','advance']],
    rival:[['shino','challenge'],['akari','challenge'],['shino','advance'],['akari','advance']],
    echo:[['kurogane','notice'],['ren','advance'],['akari','advance']],
    signal:[['ren','notice']]
  };
  const resultSpeakers={
    crest:['akari','kurogane'], rival:['akari','shino'], freight:['akari','kurogane'],
    bonus:['akari','ren'], bridge:['ren','akari'], beacon:['ren','akari'], echo:['ren','akari']
  };

  const wonTypes=new Set(['GOD','BIG','REG','AT_WIN']);
  const reachStories={
    battle:['rival','freight'],mash:['bridge','freight'], heartbeat:['beacon','echo'],
    normal_long:['beacon','bridge'],jikai:['beacon','freight'], freeze3000:['freight','beacon'],
    kyuin_instant:['signal','beacon']
  };
  const has=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
  function pair(list,n) { return list[n%list.length]; }

  function classifySignal(machine,cue,n) {
    if (machine==='pachinko') {
      const reach=has(reachStories,cue.reachType) ? cue.reachType : null;
      // Read only an already visible signal. Neither a golden cue nor
      // even a displayed rainbow is a settled result in this interface.
      if (cue.goldCutin===true || cue.color==='gold' || cue.color==='rainbow') {
        return ['gold',pair(reachStories[reach] || ['beacon','freight'],n),null];
      }
      if (cue.color==='red' || cue.revabull===true || cue.horde===true || cue.shutterEvolve===true) {
        return ['red',pair(reachStories[reach] || ['bridge','rival'],n),null];
      }
      if (reach || cue.sakibare===true || cue.gijiren>=2) return ['normal',reach ? pair(reachStories[reach],n) : 'signal',null];
      return null;
    }
    if (cue.tell==='freeze' || cue.gogoMode==='rainbow') return ['gold',pair(['freight','beacon'],n),null];
    if (cue.tell==='vibe' || cue.cutin>=3 || cue.gogoMode==='before') return ['red',pair(['rival','bridge'],n),null];
    if (cue.tell==='notice' || cue.tell==='delay' || cue.cutin>=2) return ['normal',pair(['signal','bridge'],n),null];
    return null;
  }

  function classifySettled(machine,outcome,cue,n) {
    if (!outcome || typeof outcome!=='object') return null;
    if (machine==='pachinko') {
      if (outcome.win===true) {
        return ['crest',outcome.isRevival===true?'echo':outcome.is3000===true?'crest':pair(['bonus','beacon','bridge'],n),'win'];
      }
      if (outcome.win===false && classifySignal(machine,cue,n)) return ['normal','loss','loss'];
      return null;
    }
    const type=outcome.type;
    if (wonTypes.has(type)) return [type==='REG'?'gold':'crest',
      type==='GOD'?'crest':type==='AT_WIN'?'rival':pair(['bonus','freight','bridge'],n),'win'];
    if (type==='AT_RARE' && outcome.atAdd>0) return [outcome.atAdd>=20?'gold':'red',pair(['bridge','beacon'],n),'add'];
    if (type==='CZ_LOSE') return ['normal','loss','loss'];
    if (type==='CZ_FAKE_LOSE') return ['normal','echo',null];
    if (type==='CZ_STEP' && outcome.cutin>=3) return ['red',pair(['rival','freight'],n),null];
    if (type==='STRONG_RARE' || (outcome.startCz===true && (type==='CHERRY' || type==='SUIKA'))) {
      return ['red',type==='STRONG_RARE'?pair(['freight','rival'],n):'bridge',null];
    }
    if ((type==='CHERRY' || type==='SUIKA') && (outcome.cutin>=2 || cue.cutin>=2)) {
      return ['normal',type==='CHERRY'?'signal':'beacon',null];
    }
    return null;
  }

  function plan(input={}) {
    if (!input || (input.machine!=='pachinko' && input.machine!=='slot')
      || (input.stage!=='signal' && input.stage!=='settled')) return null;
    const {machine,stage}=input;
    const n=Number.isSafeInteger(input.sequence)?Math.max(0,input.sequence):0;
    const cue=input.cue || {};
    const fast=input.fast===true;
    const quiet=input.quiet===true || fast;
    if (fast && stage==='signal') return null;
    const spec=stage==='signal' ? classifySignal(machine,cue,n) : classifySettled(machine,input.outcome,cue,n);
    if (!spec) return null;
    const [tier,story,verdict]=spec;
    if (fast && verdict!=='win' && !(verdict==='add' && tier==='gold')) return null;
    const path=stories[story], strength=tiers[tier];
    const baseLabel=verdict==='win' && tier!=='crest' ? '金演出・成立' : strength.label;
    const label=verdict==='loss' ? '今回の結果' : baseLabel;
    const resultText=verdict==='win' ? (machine==='pachinko'?'大当り成立':input.outcome.type==='AT_WIN'?'AT突入成立':'ボーナス成立')
      : verdict==='add' ? '上乗せ成立' : verdict==='loss' ? (machine==='pachinko'?'今回はハズレ':'決戦終了') : null;
    const events=[];
    function add(at,kind,text,actor,{voice=null,gimmick=null,motion='still'}={}) {
      // Keep the other cabinets' lines. On this cabinet these two people address each other.
      const craneLine=machine==='pachinko'&&input.voiceProfile==='raiko103'&&story==='rival'&&
        voice==='challenge'&&(actor==='akari'||actor==='shino');
      events.push(Object.freeze({ at,kind,text,actor,opponent:path.opponent===actor?path.actor:path.opponent,
        voice:quiet?null:craneLine?'rivalChallenge':voice,gimmick:quiet?null:gimmick,motion:quiet?'still':motion }));
    }
    const duration=fast?780:quiet?Math.min(strength.frames,980):strength.frames;
    if (quiet) {
      add(0,verdict?'settle':'intro',resultText || path.start,path.actor);
    } else if (verdict==='loss') {
      add(0,'settle',resultText,path.actor);
    } else if (verdict==='win') {
      // The result label is already explicit from the first frame.
      add(0,'intro',resultText,path.actor,{motion:path.entrance});
      add(270,'story',path.next,path.actor,{motion:'cross'});
      const speaker=pair(resultSpeakers[story] || [path.actor],Math.floor(n/2)+n%2);
      add(550,'settle',resultText,speaker,{voice:'triumph',gimmick:'crest-lock',motion:tier==='crest'?'crest':'brake'});
    } else if (verdict==='add') {
      add(0,'intro',resultText,path.actor,{motion:'gate'});
      add(330,'settle',resultText,path.actor,{voice:'advance',gimmick:path.action,motion:'brake'});
    } else if (tier==='normal') {
      add(0,'intro',path.start,path.actor,{motion:'iris'});
    } else if (tier==='red') {
      add(0,'intro',path.start,path.actor,{motion:path.entrance});
      const [actor,voice]=pair(tensionLines[story] || [['akari','brace']],Math.floor(n/2)+n%2);
      add(265,'story',path.next,actor,{voice,gimmick:path.action,motion:'cross'});
    } else {
      add(0,'intro',path.start,path.actor,{motion:path.entrance});
      const [actor,voice]=pair(tensionLines[story] || [['akari','advance']],Math.floor(n/2)+n%2);
      add(220,'story',path.next,actor,{voice,motion:'cross'});
      add(550,'impact',path.impact,'akari',{gimmick:path.action,motion:'brake'});
    }
    return Object.freeze({id:machine+':'+n+':'+stage+':'+tier+':'+story,turn:machine+':'+n+':'+stage,
      machine,stage,sequence:n,tier,label,mark:strength.mark,story,title:path.title,
      rank:strength.rank,duration,quiet,fast,verdict,events:Object.freeze(events)});
  }

  // No timers or work after teardown. Adapters own elapsed time, canvas and
  // any voice calls. Cancel/replacement invalidates in-flight dispatch.
  function createPlayer(onEvent) {
    let active=null, last=null;
    function dispatch(run) {
      const scene=run.scene;
      while (active===run && run.i<scene.events.length && scene.events[run.i].at<=run.time) {
        run.event=scene.events[run.i++];
        if (typeof onEvent==='function') onEvent(run.event,scene);
      }
    }
    function play(scene) {
      if (!scene || !scene.events?.length || last?.id===scene.id
        || (last?.turn===scene.turn && (last.rank>scene.rank || (active && last.rank===scene.rank)))) return false;
      last=scene;
      active={scene,i:0,time:0,event:null};
      dispatch(active);
      return true;
    }
    function tick(ms) {
      if (!active || !Number.isFinite(ms) || ms<=0) return;
      const run=active, duration=run.scene.duration;
      run.time=Math.min(duration,run.time+ms);
      // If resuming after a long-paused tab, don't fire stale voice/impacts.
      if (run.time>=duration) { active=null; return; }
      dispatch(run);
    }
    function cancel() { const running=Boolean(active); active=null; return running; }
    function snapshot() {
      if (!active || !active.event) return null;
      const {scene,event,time}=active;
      const pair=stories[scene.story];
      // Dialogue names the current performer, not a new camera axis.
      const screenRight=pair?.opponent && (event.actor===pair.actor || event.actor===pair.opponent)
        ? pair.opponent : null;
      return { id:scene.id,stage:scene.stage,tier:scene.tier,rank:scene.rank,label:scene.label,mark:scene.mark,
        story:scene.story,title:scene.title,quiet:scene.quiet,verdict:scene.verdict,actor:event.actor,opponent:event.opponent,screenRight,
        beat:event.kind,text:event.text,voice:event.voice,gimmick:event.gimmick,motion:event.motion,
        elapsed:time,beatElapsed:time-event.at,duration:scene.duration,progress:time/scene.duration };
    }
    return {play,tick,cancel,snapshot};
  }

  globalThis.__JUN_CABINET_SHOW=Object.freeze({plan,createPlayer});
})();
