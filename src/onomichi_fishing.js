/* Onomichi shore fishing. No DOM, storage, clock or economy side effects. */
(() => {
  'use strict';
  const STEP = 1 / 60;
  const TAU = 2 * Math.PI;
  const clamp = (n, min=0, max=1) => Math.max(min, Math.min(max, n));
  const terminal = phase => phase === 'landed' || phase === 'miss';
  const choice = (key, table) => Object.prototype.hasOwnProperty.call(table, key);

  // Selection is descriptive only. The hub still owns the pouch, diary,
  // cooking and time cost; these IDs remain the original six save IDs.
  const fish = [
    { name:'アジ',   depth:.37, force:.55, burst:1.60, energy:.87, rig:[1.68,.88,1.32], bait:[1.52,.79,.87], slots:[1.7,.95,1.38,.82,.60] },
    { name:'シロギス', depth:.87, force:.46, burst:1.20, energy:.86, rig:[1.27,1.05,.69], bait:[.92,1.85,.61], slots:[1.10,1.84,1.28,.49,.40] },
    { name:'カサゴ', depth:.91, force:.70, burst:1.01, energy:.92, rig:[.89,1.81,.65], bait:[1.03,1.48,1.01], slots:[.62,.81,1.63,1.73,1.21] },
    { name:'メバル', depth:.48, force:.60, burst:1.45, energy:.91, rig:[1.42,.95,1.43], bait:[1.52,1.15,.91], slots:[.58,.57,1.25,1.86,1.55] },
    { name:'アナゴ', depth:.95, force:.66, burst:.82, energy:1.0, rig:[1.08,1.22,.54], bait:[.92,1.78,.55], slots:[.25,.37,.79,1.61,2.0] },
    { name:'マダイ', depth:.74, force:.92, burst:1.07, energy:1.0, rig:[.89,1.68,1.20], bait:[1.55,1.01,.97], slots:[.73,.78,1.05,.82,.62] }
  ];
  const rigs = {
    float:  { index:0, power:.62, depth:'middle', drift:1.09, sink:.42 },
    jig:    { index:1, power:.82, depth:'bottom', drift:.42, sink:1.25 },
    minnow: { index:2, power:.70, depth:'middle', drift:.67, sink:.71 }
  };
  const baits = { krill:0, worm:1, none:2 };
  const depths = { surface:.23, middle:.53, bottom:.88 };
  const misses = {
    no_bite:'この流しでは反応なし。時間帯やタナ、餌を変えてみよう。',
    late_strike:'アワセが遅れ、餌を放された。',
    line_break:'竿がのされ、糸が切れた。次は巻きを止め、ドラグを緩めよう。',
    slack:'糸がたるみ、針が外れた。次は軽く巻いて張りを戻そう。',
    escaped:'魚が沖に走り、仕掛けが届かなくなった。',
    timeout:'魚が疲れ切る前に外れた。走りが止まる間に巻いて距離を詰めよう。',
    aborted:'仕掛けを回収して釣りを終えた。'
  };

  function seeded(seed) {
    let state=seed>>>0;
    return () => ((state=Math.imul(state,1664525)+1013904223>>>0) / 4294967296);
  }

  function create(options={}) {
    const slot=clamp(Number.isFinite(options.slot) ? Math.floor(options.slot) : 0,0,4);
    const rain=options.weather==='雨' || options.weather==='rain';
    const cloudy=options.weather==='くもり' || options.weather==='曇り' || options.weather==='cloudy';
    const rng=typeof options.rng==='function' ? options.rng
      : Number.isFinite(options.seed) ? seeded(options.seed) : Math.random;
    function random() {
      const n=rng();
      return Number.isFinite(n) ? clamp(n,0,1-Number.EPSILON) : .5;
    }

    let phase='setup', rig='float', bait='krill', depthMode='middle', assisted=Boolean(options.assisted);
    let started=false, elapsed=0, phaseTime=0, acc=0, reason=null;
    let distance=0, depth=0, tension=0, stamina=0, pull=0, drift=0, lineSlips=false;
    let reel=false, drag=.48, baitPulse=0, chumLeft=2, fishId=null;
    let notice='', noticeTime=0, lastReel=0, lurePulse=0, slackTime=0, earlyLifts=0;
    let power=0, quality=0, flight=0, destination=0, tide=0, wave=0, draw=.5;
    let biteDuration=0, biteDelay=0, strikeFrom=0, attraction=0;
    const canPlay=() => !terminal(phase);
    const landable=() => phase==='fight' && distance<=.185 && stamina<=.45 && tension>=.13 && tension<=.86;
    const biteReady=() => phase==='bite' && phaseTime>=strikeFrom;
    const move=next => { phase=next; phaseTime=0; notice=''; noticeTime=0; };
    const alert=(message,seconds=1.6) => { notice=message; noticeTime=seconds; };
    function fail(why) {
      move('miss'); reason=why; reel=false; lineSlips=false;
    }

    function configure(next={}) {
      if (phase!=='setup' || !next || typeof next!=='object') return false;
      if (choice(next.rig,rigs) && next.rig!==rig) { rig=next.rig; depthMode=rigs[rig].depth; }
      if (choice(next.bait,baits)) bait=next.bait;
      if (choice(next.depth,depths)) depthMode=next.depth;
      if (typeof next.assisted==='boolean') assisted=next.assisted;
      return true;
    }

    function cast(value=rigs[rig].power) {
      if (phase!=='setup' || !Number.isFinite(value)) return false;
      power=clamp(value);
      const fit=1-clamp(Math.abs(power-rigs[rig].power)/.62);
      quality=.28+.72*fit;
      destination=.13+.78*power;
      flight=.42+.38*power;
      tide=(slot===1 || slot===2 ? 1 : -1) * (.43+.29*random()+(rain?.22:cloudy?.09:0));
      wave=random()*TAU;
      draw=random();
      biteDelay=1.6+.72*random();
      attraction=0;
      started=true;
      move('air');
      return true;
    }

    function chum() {
      if (!['setup','air','wait'].includes(phase) || !chumLeft || baitPulse>.34) return false;
      chumLeft--;
      baitPulse=1;
      alert('撒き餌が潮に広がる。流れに仕掛けを乗せよう。',1.8);
      return true;
    }

    function setReel(on) {
      if (!['wait','fight'].includes(phase)) return false;
      const next=Boolean(on);
      if (phase==='wait' && next && !reel && elapsed-lastReel>.38) {
        lurePulse=1;
        lastReel=elapsed;
      }
      reel=next;
      return true;
    }

    function setDrag(value) {
      if (!canPlay() || !Number.isFinite(value)) return false;
      drag=clamp(value);
      return true;
    }

    function strike() {
      if (phase==='wait') {
        // Lifting too early pulls fresh bait through the strike zone.
        attraction=Math.max(0,attraction-.13);
        lurePulse=.2;
        earlyLifts=Math.min(3,earlyLifts+1);
        alert('まだ前アタリ。竿先が沈み込んでからアワセよう。');
        return false;
      }
      if (phase!=='bite') return false;
      if (!biteReady()) { alert('小さな前アタリ。竿先が沈むまで待とう。',.3); return false; }
      move('fight'); reel=false; slackTime=0;
      tension=.28; stamina=fish[fishId].energy; pull=0;
      return true;
    }

    function net() {
      if (phase!=='fight') return false;
      if (!landable()) {
        alert(distance>.185 ? 'まだタモが届かない。岸まで寄せよう。'
          : stamina>.45 ? '魚はまだ元気。竿を立て、走りをいなそう。'
          : '糸の張りを整えてからタモ入れ。');
        return false;
      }
      move('landed'); reel=false; lineSlips=false; tension=0; pull=0;
      return true;
    }

    function abort() {
      if (!started || !canPlay()) return false;
      fail('aborted'); return true;
    }

    function hookFish() {
      // Choose at the bite, so current depth and the actual chum plume,
      // rather than only the initial gear selection, shape the encounters.
      const weights=fish.map((f,i)=>{
        const match=.19+.81*(1-clamp(Math.abs(f.depth-depth)*1.75));
        const plume= i===0 || i===3 || i===5 ? 1+.65*baitPulse : 1+.16*baitPulse;
        const sky=rain ? (i===2 || i===4 ? 1.48 : .90) : cloudy && i===3 ? 1.17 : 1;
        const range=i===5 ? (.44+.98*distance)*quality : 1-.19*distance*f.depth;
        return Math.max(.025,match*plume*sky*range*f.rig[rigs[rig].index]*f.bait[baits[bait]]*f.slots[slot]);
      });
      let n=draw*weights.reduce((sum,w)=>sum+w,0);
      fishId=weights.findIndex(weight=>(n-=weight)<0);
      if (fishId<0) fishId=5;
      strikeFrom=assisted ? 0 : .10;
      biteDuration=(assisted ? 1.85 : 1.04) + (1-fish[fishId].force)*.32;
      reel=false;
      move('bite');
    }

    function step() {
      elapsed+=STEP;
      phaseTime+=STEP;
      noticeTime-=STEP;
      baitPulse=Math.max(0,baitPulse-STEP*.094);
      lurePulse=Math.max(0,lurePulse-STEP*1.05);

      if (phase==='air') {
        distance=destination*clamp(phaseTime/flight);
        if (phaseTime>=flight) { move('wait'); depth=.09; }
      } else if (phase==='wait') {
        const tool=rigs[rig];
        const target=depths[depthMode]-(reel ? rig==='jig'?.23:rig==='minnow'?.081:.055 : 0);
        depth=clamp(depth+(target-depth)*tool.sink*STEP+(.019*Math.sin(elapsed*2+wave))*STEP);
        const wet=rain ? .8 : cloudy ? .92 : 1;
        drift=clamp(drift+tide*tool.drift*STEP*.108,-1,1);
        distance=clamp(distance+(Math.abs(tide)*tool.drift*.010-(reel?.086:0))*STEP,.025,1);
        if (phaseTime>=biteDelay) {
          // Lures imitate a darting prey fish only on retrieve; the float
          // catches by drifting naturally and is less effective dragged.
          const action=rig==='float' ? (reel?.57:1.06)
            : rig==='jig' ? .81+.63*lurePulse+(reel?.13:0)
            : reel ? 1.42 : .73+.41*lurePulse;
          const ease=assisted?1.36:1;
          const plume=1+.86*baitPulse*(rig==='float'?1:.58);
          const spread=distance<.115?.60:1;
          const freshness=1-.085*earlyLifts;
          const baitAppeal=rig==='float' ? (bait==='none'?.48:1.09)
            : rig==='minnow' && bait!=='none' ? .87 : 1;
          const pace=.104*quality*action*wet*ease*plume*spread*freshness*baitAppeal;
          attraction+=pace*STEP;
          if (attraction>=.52+.69*draw) { hookFish(); return; }
        }
        if (phaseTime>(assisted?33:27)) fail('no_bite');
      } else if (phase==='bite') {
        if (phaseTime>=biteDuration) fail('late_strike');
      } else if (phase==='fight') {
        const f=fish[fishId];
        const burst=Math.sin(phaseTime*f.burst*2.45+wave);
        const surge=Math.max(0,Math.sin(phaseTime*1.12+draw*TAU))**3;
        const force=clamp(f.force*(.37+.45*stamina)+burst*.28+surge*.23,-.16,1);
        pull=clamp((force-.27)*1.75,-1,1);
        lineSlips=force>.21+.70*drag && tension>.34;
        const load=.161+force*(.32+.53*drag)+(reel ? .241+.235*drag : 0)-.08*(1-drag);
        const target=Math.min(.62+drag*.64+(assisted?-.04:0),load);
        tension=clamp(tension+(target-tension)*(assisted?3.0:4.0)*STEP,0,1);
        const run=Math.max(0,force-.22-.51*drag);
        distance+=((!reel ? .038*Math.max(0,force) : -.16*(1-.49*stamina)*(.63+.52*drag))
          +run*(lineSlips?.22:.13))*STEP;
        drift=clamp(drift+(Math.sin(wave+phaseTime*.74)*.13*tide+pull*.04)*STEP,-1,1);
        depth=clamp(.30+.46*distance+.13*pull);
        const pressure=tension>=.21 && tension<=.9 ? .029+(reel?.035:0)+(lineSlips?.016:0) : .006;
        stamina=Math.max(0,stamina-pressure*STEP*(assisted?1.27:1));
        slackTime=tension<.105 ? slackTime+STEP : Math.max(0,slackTime-STEP*2.5);
        if (tension>(assisted?.988:.962)) fail('line_break');
        else if (slackTime>(assisted?3.6:2.2)) fail('slack');
        else if (distance>1.018) fail('escaped');
        else if (phaseTime>(assisted?51:39)) fail('timeout');
        distance=clamp(distance,.053,1);
      }
    }

    function tick(seconds=0) {
      if (!started || !canPlay() || !Number.isFinite(seconds) || seconds<=0) return;
      // RAF callers cap background-tab gaps; this limit bounds catch-up
      // work even for an untrusted caller passing a huge interval.
      acc+=Math.min(seconds,1);
      while (acc>=STEP-1e-10 && canPlay()) { acc-=STEP; step(); }
      acc=Math.max(0,acc);
    }

    function snapshot() {
      let hint=noticeTime>0 ? notice : '';
      const ready=biteReady(), near=landable();
      if (!hint) {
        if (phase==='setup') hint='仕掛けと狙う深さを選び、投げよう。';
        else if (phase==='air') hint='仕掛けが空を切る。着水してから流れに乗せよう。';
        else if (phase==='wait') hint=rig==='float' ? 'ウキを流して待つ。撒き餌はウキが落ち着いたら。'
          : rig==='jig' ? '底へ沈めて、短く巻いては止める。' : '巻いて泳がせ、ときどき止めて食わせる。';
        else if (phase==='bite') hint=ready ? '今、アワセ！' : '前アタリ。沈むまで待とう。';
        else if (phase==='fight') hint=near ? '岸に寄った。今、タモで取り込もう！'
          : tension>=.72 ? '糸が張っている。巻くのを止め、ドラグで逃がそう。'
          : tension<.16 ? '糸が緩い。巻いて張りを戻そう。' : pull>.48 ? '魚が走る。慌てず巻きを止めよう。'
          : '糸に余裕がある。巻いて岸へ寄せよう。';
        else if (phase==='landed') hint=fish[fishId].name+'を取り込んだ。';
        else hint=misses[reason];
      }
      const biteStrength=phase==='bite' ? (ready?.81+.18*Math.sin(phaseTime*18)**2:.36) : 0;
      return { phase,distance,tension,stamina,pull,baitPulse,fishId,rig,elapsed,
        bait,depth,depthMode,drift,lineSlips,reel,drag,landable:near,started,reason,hint,
        biteStrength,biteReady:ready,biteTimeLeft:phase==='bite'?Math.max(0,biteDuration-phaseTime):0,
        chumLeft,assisted,idealPower:rigs[rig].power,phaseTime };
    }
    return { snapshot,configure,cast,chum,strike,setReel,setDrag,net,tick,abort };
  }

  globalThis.__JUN_FISHING=Object.freeze({ create, fishNames:Object.freeze(fish.map(f=>f.name)) });
})();
