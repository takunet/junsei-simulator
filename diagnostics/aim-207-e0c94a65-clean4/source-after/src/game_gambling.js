/* =========================================================
   JUNCHAN AAA GAMBLING MODULES — 3D CYLINDER REELS & DYNAMIC 2.5D RACES
   1. 🍒 Slot『S大工の順源』(尾道パーラー 60fps 3D Cylindrical Canvas Drum Reels + Gen-san LCD!)
   2. 🏇 Horse Racing WINS (Animated Galloping Horses + Dust Particles + Final Sprint Speedlines!)
   3. 🚤 Boat Race (Dynamic Wake Trails + Water Spray Particles + Turn-Mark Banking!)
   4. 🃏 Underground Casino『黒薔薇』(Blackjack & Baccarat)
========================================================= */
(() => {
  'use strict';

  function getCtx() {
    return { core: window.__JUN_CORE, rpg: window.__JUN_RPG };
  }

  // =========================================================
  // 0. 🎰🍒 UNIFIED MEGA-PARLOR 『尾道パーラー』
  //    - 6 Pachinko Machines (101〜106番台) + 6 Slot Machines (201〜206番台)
  //    - Real-style Data Lamp & Slump Graph Comparison (当日/昨日/一昨日)
  //    - Illegal Actions: 👊台パン / 🧲磁石ゴト / ⏱️体感器ゴト & Strict Arrest Penalties!
  // =========================================================
  let activeSlotConfiscateHook = null;

  function makeSlumpSeries(endVal, stepScale, points = 16) {
    const arr = [0];
    let cur = 0;
    for (let i = 1; i < points - 1; i++) {
      const target = (endVal * i) / (points - 1);
      const jitter = (Math.random() - 0.5) * stepScale;
      cur = Math.round(cur * 0.45 + (target + jitter) * 0.55);
      arr.push(cur);
    }
    arr.push(Math.round(endVal));
    return arr;
  }

  const series = ['P大工の順ちゃん', 'P大工の順ちゃんBLACK', 'P大工の順ちゃん　超韋駄天'];
  const modelIndex = no => (no - 101) % series.length;
  function ensureParlorFloor(s, r) {
    if (r.parlorFloor && r.parlorFloor.day === s.day && Array.isArray(r.parlorFloor.pachi) && Array.isArray(r.parlorFloor.slot)) {
      // Keep same-day histories and nail grades when loading an older floor.
      for (const machine of r.parlorFloor.pachi) machine.name = series[modelIndex(machine.no)];
      return r.parlorFloor;
    }
    const isEv7 = s.day % 10 === 7;
    // Varied nail configs: 1~2 generous, 2~3 average, 2 tight (better on 7-day!)
    const nailPool = isEv7
      ? [0.36, 0.28, 0.16, 0.08, -0.05, -0.14]
      : [0.28, 0.12, 0.02, -0.06, -0.15, -0.22];
    nailPool.sort(() => Math.random() - 0.5);

    const pachi = nailPool.map((nailBonus, i) => {
      const no = 101 + i;
      const rpmEst = +(16.2 + nailBonus * 14 + (Math.random() - 0.5) * 1.1).toFixed(1);
      const hitsToday = Math.max(0, Math.floor((Math.random() * 14 + (nailBonus > 0.1 ? 5 : 0)) * (Math.random() < 0.25 ? 1.5 : 0.85)));
      const maxRen = hitsToday === 0 ? 0 : Math.min(hitsToday, 1 + Math.floor(Math.random() * Math.min(12, hitsToday + 1)));
      const curSpin = i === 2 ? (380 + Math.floor(Math.random() * 240)) : (25 + Math.floor(Math.random() * 340));
      const totalSpins = curSpin + hitsToday * (75 + Math.floor(Math.random() * 95));
      const diffBalls = Math.round(hitsToday * 1050 - totalSpins * (250 / Math.max(11, rpmEst)) + (Math.random() - 0.5) * 1800);
      const prevHits = [Math.floor(Math.random() * 22), Math.floor(Math.random() * 19)];
      const memo = nailBonus >= 0.22
        ? '💎 ヘソ釘広め!? 回転率かなり優秀'
        : curSpin >= 380
          ? '💀 激ハマり中…そろそろ爆発か!?'
          : diffBalls >= 6000
            ? '🔥 本日絶好調！連チャン履歴アリ'
            : nailBonus <= -0.14
              ? '⚠️ 釘ガチガチ…回らない危険台'
              : '📊 平均的な挙動・データ次第';
      return {
        no, name: series[modelIndex(no)], nailBonus, rpmEst, hitsToday, maxRen, curSpin, totalSpins,
        diffBalls, prevHits, slump: makeSlumpSeries(diffBalls, 2600), memo
      };
    });

    // Slot settings 1..6: strictly realistic distribution!
    const settingPool = isEv7
      ? [6, 5, 4, 3, 2, 1]
      : [5, 4, 2, 1, 1, 1];
    settingPool.sort(() => Math.random() - 0.5);

    const slot = settingPool.map((setting, i) => {
      const no = 201 + i;
      const totalG = 480 + Math.floor(Math.random() * 2200);
      const scale = [1.0, 1.04, 1.09, 1.16, 1.24, 1.33][setting - 1];
      const bigCnt = Math.max(0, Math.round((totalG / (345 / scale)) * (0.7 + Math.random() * 0.6)));
      const regCnt = Math.max(0, Math.round((totalG / (420 / scale)) * (0.7 + Math.random() * 0.6)));
      const atCnt = Math.max(0, Math.round(((bigCnt + regCnt) * 0.45 + totalG / (620 / scale)) * (0.65 + Math.random() * 0.65)));
      // Guarantee at least one ceiling-hyena target (470〜645G)!
      const gSinceHit = i === 4 ? (475 + Math.floor(Math.random() * 170)) : (22 + Math.floor(Math.random() * 395));
      const expectedRtp = [0.965, 0.985, 1.005, 1.04, 1.07, 1.11][setting - 1];
      const netMedals = Math.round(totalG * 3 * (expectedRtp - 1) + (Math.random() - 0.5) * 1450);
      const prevDiff = [Math.round((Math.random() - 0.52) * 3200), Math.round((Math.random() - 0.52) * 3200)];
      const combDenom = (bigCnt + regCnt + atCnt) > 0 ? Math.round(totalG / (bigCnt + regCnt + atCnt)) : totalG;
      const memo = gSinceHit >= 470
        ? `🔥 現在${gSinceHit}Gハマり!! 天井777Gハイエナ狙い目!!`
        : combDenom <= 145 && netMedals > 500
          ? '✨ 合算抜群＆右肩上がり!! 高設定(5・6)濃厚!?'
          : netMedals >= 1500
            ? '📈 綺麗な出玉グラフ・挙動良好'
            : combDenom >= 260 && netMedals < -800
              ? '💀 合算重すぎ…設定1の回収台か!?'
              : '📊 中間挙動・見極めが必要な台';
      return {
        no, name: 'S大工の順源', setting, totalG, gSinceHit, bigCnt, regCnt, atCnt,
        netMedals, prevDiff, slump: makeSlumpSeries(netMedals, 650), memo
      };
    });

    r.parlorFloor = { day: s.day, pachi, slot };
    coreSaveSafe();
    return r.parlorFloor;
  }

  function coreSaveSafe() {
    const { core } = getCtx();
    if (core && core.persist) core.persist(false);
  }

  function drawSlumpSparkline(canvas, pts, bigMode = false) {
    if (!canvas || !Array.isArray(pts) || pts.length < 2) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#060b16';
    ctx.fillRect(0, 0, w, h);

    const padX = bigMode ? 10 : 5;
    const padY = bigMode ? 10 : 6;
    const maxAbs = Math.max(500, ...pts.map(v => Math.abs(v))) * 1.15;
    const yOf = (v) => padY + ((maxAbs - v) / (maxAbs * 2)) * (h - padY * 2);
    const xOf = (idx) => padX + (idx / (pts.length - 1)) * (w - padX * 2);
    const zeroY = yOf(0);

    // Subtle grid + zero baseline
    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, padY); ctx.lineTo(w - padX, padY);
    ctx.moveTo(padX, h - padY); ctx.lineTo(w - padX, h - padY);
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(250,204,21,0.52)';
    ctx.beginPath(); ctx.moveTo(padX, zeroY); ctx.lineTo(w - padX, zeroY); ctx.stroke();
    ctx.restore();

    const finalVal = pts[pts.length - 1];
    const lineCol = finalVal >= 0 ? '#4ade80' : '#fb7185';
    const fillCol = finalVal >= 0 ? 'rgba(74,222,128,0.18)' : 'rgba(251,113,133,0.18)';

    // Area fill to zero line
    ctx.beginPath();
    ctx.moveTo(xOf(0), zeroY);
    pts.forEach((v, idx) => ctx.lineTo(xOf(idx), yOf(v)));
    ctx.lineTo(xOf(pts.length - 1), zeroY);
    ctx.closePath();
    ctx.fillStyle = fillCol;
    ctx.fill();

    // Glowing slump curve
    ctx.beginPath();
    pts.forEach((v, idx) => {
      if (idx === 0) ctx.moveTo(xOf(idx), yOf(v));
      else ctx.lineTo(xOf(idx), yOf(v));
    });
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = bigMode ? 2.4 : 1.8;
    ctx.stroke();

    // Latest point dot
    const lx = xOf(pts.length - 1), ly = yOf(finalVal);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(lx, ly, bigMode ? 3.2 : 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = lineCol; ctx.lineWidth = 1.5; ctx.stroke();

    if (bigMode) {
      ctx.fillStyle = 'rgba(226,232,240,0.65)';
      ctx.font = '800 9px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`+${Math.round(maxAbs)}`, 4, 11);
      ctx.fillText(`-${Math.round(maxAbs)}`, 4, h - 4);
      ctx.textAlign = 'right';
      ctx.fillStyle = lineCol;
      ctx.fillText(`${finalVal >= 0 ? '+' : ''}${Math.round(finalVal)}`, w - 5, ly < 16 ? 14 : ly - 5);
    }
  }

  function handleParlorArrest(crimeKind, sourceMode) {
    const { core, rpg } = getCtx();
    const s = core.getSave();
    const strict=core.getFreeWriterCapability?.().exclusive===true;
    if(strict&&core.canReplaceSave?.()===false)return false;
    let r=strict?null:rpg.ensureRpgState(s);

    const crimeLabel = crimeKind === 'magnet'
      ? '磁石ゴト（窃盗罪・建造物侵入）'
      : crimeKind === 'taikanki'
        ? '体感器ゴト（窃盗罪・不正電磁機器使用）'
        : '台パン破壊（器物損壊罪・威力業務妨害）';

    let confiscatedMedals = 0;
    const confiscateMedals=()=>{
      if(typeof activeSlotConfiscateHook==='function'){
        try {confiscatedMedals=activeSlotConfiscateHook()||0;}catch(_){}
        activeSlotConfiscateHook=null;
      }
    };
    if(!strict)confiscateMedals();

    const lostYen = (s.walletYen || 0) + (s.sandCreditYen || 0);
    const lostBalls = s.balls || 0;
    const p = s.heldPrizes || { gold5000: 0, silver1000: 0, bronze200: 0 };
    const lostPrizes = (p.gold5000 || 0) + (p.silver1000 || 0) + (p.bronze200 || 0);

    let expelledNow=false;
    const financedArrest=strict&&!!core.getFinanceDebtOverview?.();
    if(strict){
      const next={...s,rpg:s.rpg?{...s.rpg,diary:Array.isArray(s.rpg.diary)?s.rpg.diary.slice():[]}:undefined};
      const nr=rpg.ensureRpgState(next),clamp=v=>Math.max(0,Math.min(100,Math.round(v)));
      Object.assign(next,{walletYen:0,sandCreditYen:0,balls:0,heldPrizes:{gold5000:0,silver1000:0,bronze200:0}});
      next.junDebt=(next.junDebt||0)+300000;
      if(nr.career==='student'){nr.career='freeter';nr.credits=0;nr.expelledByCrime=true;expelledNow=true;nr.commu=clamp(nr.commu-25);nr.social=clamp(nr.social-30);}
      else {nr.commu=clamp(nr.commu-15);nr.social=clamp(nr.social-20);}
      nr.halowsRank=1;next.day+=5;nr.parlorBanUntilDay=next.day+10;nr.timeSlot=0;nr.hp=25;nr.parlorHeat=35;nr.arrestCount=(nr.arrestCount||0)+1;
      next.sanity=Math.max(0,Math.min(100,next.sanity-30));next.addiction=Math.max(0,Math.min(100,next.addiction-10));
      const slot=rpg.TIME_SLOTS[0];
      nr.diary.unshift(`DAY${next.day} ${slot.icon} 🚨 現行犯逮捕!!【${crimeLabel}】所持金/玉/メダル全没収・示談金+¥30万${expelledNow ? '・大学即時除籍' : ''}・留置5日・10日間出禁！`);
      if(nr.diary.length>42)nr.diary.pop();
      if(!core.persistFreeEconomicReplacement(s,next,'confiscate')){rpg.showToast('保存できません。再読み込みしてください。');return false;}
      r=s.rpg;
      confiscateMedals();
      core.sfx.init();
      if(core.sfx.stopSceneBgm)core.sfx.stopSceneBgm();
      core.sfx.setBgm('none');
      if(core.sfx.rightShootAlarm)core.sfx.rightShootAlarm();
      core.sfx.puchun();
      core.ejectAfterArrest();
    }else {
    core.sfx.init();
    if (core.sfx.stopSceneBgm) core.sfx.stopSceneBgm();
    core.sfx.setBgm('none');
    if (core.sfx.rightShootAlarm) core.sfx.rightShootAlarm();
    core.sfx.puchun();

    // 1. Confiscate ALL cash, balls, medals, prizes!
    core.confiscateAllAssets();

    // 2. Damages / settlement +¥300,000 added to debt
    s.junDebt = (s.junDebt || 0) + 300000;

    // 3. University immediate disciplinary expulsion if still student!
    expelledNow = false;
    if (r.career === 'student') {
      r.career = 'freeter';
      r.credits = 0;
      r.expelledByCrime = true;
      expelledNow = true;
      rpg.shiftSocialStats(-25, -30);
    } else {
      rpg.shiftSocialStats(-15, -20);
    }

    // 4. Demote Halows rank, +5 days detention, then 10-day parlor ban after release, record +1
    r.halowsRank = 1;
    s.day += 5;
    r.parlorBanUntilDay = s.day + 10;
    r.timeSlot = 0;
    r.hp = 25;
    r.parlorHeat = 35;
    r.arrestCount = (r.arrestCount || 0) + 1;
    core.shiftPsyche(-30, -10);

    rpg.addDiary(`🚨 現行犯逮捕!!【${crimeLabel}】所持金/玉/メダル全没収・示談金+¥30万${expelledNow ? '・大学即時除籍' : ''}・留置5日・10日間出禁！`);
    core.persist(true);

    }

    // Return visually to town shell behind modal
    const shell = document.getElementById('rpgShell');
    if (shell) shell.classList.remove('hidden');
    rpg.closeSubView();
    rpg.renderHub();

    const isRepeat = r.arrestCount >= 2;
    rpg.openEventModal('blood-box', `
      <div style="text-align:center;font-size:28px;line-height:1.1;">🚨🚔⛓️</div>
      <div class="rpg-ev-title" style="color:#ff6b81;text-align:center;">現行犯逮捕!! 尾道パーラーから警察へ通報</div>
      <div class="rpg-ev-body" style="font-size:11.5px;line-height:1.6;">
        <div style="background:rgba(220,38,38,0.22);border:1px solid #ef4444;border-radius:8px;padding:7px;margin-bottom:8px;color:#fecaca;font-weight:900;">
          容疑：${crimeLabel}<br>
          防犯カメラ＆ホルコン異常検知で黒服店員に取り押さえられ、パトカーで連行された!!
        </div>
        <div style="font-size:11px;color:#f8fafc;display:flex;flex-direction:column;gap:3px;">
          <div>💸 <strong>全財産・出玉没収</strong>：現金¥${lostYen.toLocaleString()} / ${lostBalls.toLocaleString()}玉 / ${confiscatedMedals}枚 / 景品${lostPrizes}個 → <strong>すべて¥0没収！</strong></div>
          <div>⚖️ <strong>損害賠償・示談金</strong>：借金に <strong>+¥300,000</strong> 追加！</div>
          ${financedArrest?'<div>金融建玉をゲーム内相場で決済、金融口座現金を没収。不足金は別債務として残ります（ゲーム内規則）。</div>':''}
          ${expelledNow ? '<div style="color:#fda4af;">🎓 <strong>大学・懲戒除籍処分!!</strong> 逮捕歴が大学に通知され即時除籍・取得単位0・フリーター転落!!</div>' : ''}
          <div>🛒 <strong>ハローズ降格</strong>：バイトランクが「見習い(Lv1)」へ降格…</div>
          <div>🚫 <strong>顔認証ブラックリスト</strong>：尾道パーラー <strong>10日間出入禁止</strong>（留置場5日経過）</div>
          <div>🚔 <strong>前科カウント</strong>：現在 <strong>${r.arrestCount}犯</strong> ${isRepeat ? '（再犯により実刑判決確定!!）' : '（次捕まると実刑バッドEND!!）'}</div>
        </div>
      </div>
      <button class="mg-btn red" id="arrestAckBtn">${isRepeat ? '⛓️ 留置場から拘置所へ送られる…' : '🙇 頭を下げて釈放される（所持金¥0から再起）'}</button>
    `, (box, close) => {
      box.querySelector('#arrestAckBtn').addEventListener('click', () => {
        close();
        if (isRepeat) {
          core.unlockEnding(
            'end_prison_goto',
            '⛓️ 鉄格子の向こう側（ゴト師・器物損壊の末路）',
            `一度目の逮捕でも懲りず、尾道パーラーで再び${crimeLabel}に手を染めた順ちゃん。<br>再犯として起訴され、実刑判決が下された…借金100万円の返済も、自由も、すべて鉄格子の外に消えた。`,
            'blood-box',
            true
          );
        } else {
          rpg.showToast('🚨 釈放された…所持金¥0・10日間出禁から立て直せ！');
        }
      });
    });
  }

  function triggerParlorCrime(crimeKind, sourceMode, onSuccess = null, onVisual = null) {
    const { core, rpg } = getCtx();
    const s = core.getSave();
    const r = rpg.ensureRpgState(s);
    core.sfx.init();

    if (crimeKind === 'daipan') {
      if (sourceMode === 'pachi' && core.triggerDaipan) core.triggerDaipan();
      if (typeof onVisual === 'function') onVisual();
      core.shiftPsyche(8, 4);
      r.parlorHeat = Math.min(100, (r.parlorHeat || 0) + 28);
      core.persist(false);

      const caught = r.parlorHeat >= 75 || (r.parlorHeat >= 45 && Math.random() < 0.40) || Math.random() < 0.16;
      if (caught) {
        handleParlorArrest('daipan', sourceMode);
        return;
      }

      rpg.addDiary(`👊 尾道パーラーで台パン!! ストレス発散(+8%)したが店員に睨まれた(警戒度${r.parlorHeat}%)`);
      rpg.openEventModal('', `
        <div style="text-align:center;font-size:26px;">👊💢👁️</div>
        <div class="rpg-ev-title" style="color:#fbbf24;text-align:center;">ドゴォン!! 台パン炸裂!!（店員が飛んできた!）</div>
        <div class="rpg-ev-body" style="font-size:11.5px;">
          黒服店員「お客様!! 台を叩く行為は<strong>器物損壊</strong>にあたります！次やったら即警察に通報しますよ!!」<br><br>
          ・正気度 <strong>+8%</strong>（少しスッキリした）<br>
          ・防犯カメラ＆店員警戒度：<strong style="color:#ff6b81;">${r.parlorHeat}%</strong>（75%以上またはガラス破損で即逮捕＆全財産没収!!）
        </div>
        <button class="mg-btn gold" id="daipanWarnOk">💦 「す、すみません…」と謝って続ける</button>
      `, (box, close) => {
        box.querySelector('#daipanWarnOk').addEventListener('click', close);
      });
      return;
    }

    if (crimeKind === 'magnet' || crimeKind === 'taikanki') {
      r.parlorHeat = Math.min(100, (r.parlorHeat || 0) + 38);
      core.persist(false);
      const catchProb = Math.min(0.92, 0.28 + (r.parlorHeat / 100) * 0.50);
      if (Math.random() < catchProb) {
        handleParlorArrest(crimeKind, sourceMode);
        return;
      }

      if (crimeKind === 'magnet') {
        if (core.activateMagnet) core.activateMagnet(8);
        rpg.addDiary(`🧲 磁石ゴト発動(8秒)!! 玉がヘソへ吸い込まれた…(警戒度${r.parlorHeat}%)`);
        rpg.showToast(`🧲 磁石ゴト発動(8秒)!! 警戒度${r.parlorHeat}%・次やると極めて危険!!`);
      } else {
        if (core.sfx.sakibare) core.sfx.sakibare();
        if (typeof onSuccess === 'function') onSuccess();
        rpg.addDiary(`⏱️ スロット体感器ゴト発動!! 次G大当り確率急上昇…(警戒度${r.parlorHeat}%)`);
        rpg.showToast(`⏱️ 体感器同期成功!! 警戒度${r.parlorHeat}%・店員の視線が痛い!!`);
      }
    }
  }

  function openParlorHall(initialTab = 'pachi', returningNo) {
    const { core, rpg } = getCtx();
    const s = core.getSave();
    const r = rpg.ensureRpgState(s);
    const banLeft = Math.max(0, (r.parlorBanUntilDay || 0) - s.day);
    const isEv7 = s.day % 10 === 7;

    if (banLeft > 0) {
      rpg.openSubView('🚫 尾道パーラー【出入禁止中】', (body) => {
        body.innerHTML = `
          <div class="mg-card" style="border-color:#ef4444;background:linear-gradient(180deg,#2a080f,#120408);text-align:center;">
            <div style="font-size:36px;">🚫👮‍♂️📸</div>
            <div style="font-size:15px;font-weight:900;color:#fca5a5;">顔認証システムで入店拒否!!</div>
            <div style="font-size:11.5px;color:#e2e8f0;line-height:1.6;">
              店長「ゴト師・台パン常習犯は二度と敷居をまたぐな!!」<br>
              出入禁止解除まで：残り <strong style="color:#fde047;font-size:15px;">${banLeft}日</strong>（DAY ${r.parlorBanUntilDay}〜）<br>
              現在の前科：<strong>${r.arrestCount}犯</strong> ／ 防犯警戒度：<strong>${r.parlorHeat}%</strong>
            </div>
            <button class="mg-btn dark" id="banLeaveBtn">🚶 仕方なく退散する（街へ戻る）</button>
          </div>
        `;
        body.querySelector('#banLeaveBtn').addEventListener('click', () => rpg.closeSubView());
      });
      return;
    }

    const normal=core.normalSlotStatus?.();
    if(normal?.pendingTime&&!core.finishNormalExitTime?.()){rpg.showToast('退店時刻を再読み込みしてください');return;}
    const floor = ensureParlorFloor(s, r);
    let activeTab = initialTab === 'slot' ? 'slot' : 'pachi';
    let selectedNo = returningNo; // render falls back to the first machine on fresh entry or a missing number.

    rpg.openSubView((isEv7?'🎰🍒 尾道パーラー 🔥7の日特日':'🎰🍒 尾道パーラー ')+'('+(normal?.available?13:12)+'台)', (body) => {
      const render = () => {
        const curS = core.getSave();
        const curR = rpg.ensureRpgState(curS);
        const aim=core.normalSlotStatus?.(),slotList=aim?.available?floor.slot.concat(aim.machine):floor.slot;
        const list = activeTab === 'pachi' ? floor.pachi : slotList;
        let sel = list.find(m => m.no === selectedNo) || list[0];
        selectedNo = sel.no;
        const heatCol = curR.parlorHeat >= 65 ? '#ef4444' : curR.parlorHeat >= 35 ? '#f59e0b' : '#22c55e';

        body.innerHTML = `
          <div class="mg-card" style="padding:7px 9px;gap:5px;border-color:rgba(255,210,76,0.45);background:linear-gradient(180deg,#12172b,#0b0f1d);">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:10.5px;font-weight:900;">
              <span style="color:#fde68a;">👁️ 店員＆防犯カメラ警戒度: <strong style="color:${heatCol};">${curR.parlorHeat}%</strong></span>
              <span style="color:${curR.arrestCount > 0 ? '#fda4af' : '#94a3b8'};">🚔 前科 ${curR.arrestCount}犯</span>
            </div>
            <div style="height:5px;background:#1e293b;border-radius:99px;overflow:hidden;">
              <div style="height:100%;width:${curR.parlorHeat}%;background:${heatCol};transition:width 0.25s;"></div>
            </div>
            <div class="mg-row2" style="margin-top:2px;">
              <button class="mg-btn ${activeTab === 'pachi' ? 'gold' : 'dark'}" id="tabPachiFloor" style="padding:7px 4px;font-size:11.5px;">🎰 パチンコ島 (6台)</button>
              <button class="mg-btn ${activeTab === 'slot' ? 'gold' : 'dark'}" id="tabSlotFloor" style="padding:7px 4px;font-size:11.5px;">🍒 スロット島 (${slotList.length}台)</button>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;" id="parlorGrid">
            ${list.map(m => {
              const isSel = m.no === sel.no;
              const val = activeTab === 'pachi' ? m.diffBalls : m.netMedals;
              const valStr = `${val >= 0 ? '+' : ''}${val.toLocaleString()}${activeTab === 'pachi' ? '玉' : '枚'}`;
              const comb = activeTab === 'slot'
                ? ((m.bigCnt + m.regCnt + m.atCnt) > 0 ? `1/${Math.round(m.totalG / (m.bigCnt + m.regCnt + m.atCnt))}` : '---')
                : `${m.rpmEst}回/k`;
              const badge = activeTab === 'slot' && m.no!==207 && m.gSinceHit >= 470
                ? '<span style="background:#dc2626;color:#fff;padding:1px 4px;border-radius:4px;font-size:8.5px;">天井狙い</span>'
                : val >= (activeTab === 'pachi' ? 5000 : 1200)
                  ? '<span style="background:#16a34a;color:#fff;padding:1px 4px;border-radius:4px;font-size:8.5px;">好調</span>'
                  : (activeTab === 'pachi' && m.curSpin >= 380)
                    ? '<span style="background:#7e22ce;color:#fff;padding:1px 4px;border-radius:4px;font-size:8.5px;">大ハマり</span>'
                    : '';
              return `
                <div class="parlor-mach-card" data-no="${m.no}" style="background:${isSel ? 'linear-gradient(180deg,#1e293b,#172554)' : '#0d1322'};border:2px solid ${isSel ? '#ffd24c' : 'rgba(148,163,184,0.28)'};border-radius:10px;padding:6px;cursor:pointer;display:flex;flex-direction:column;gap:3px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:10.5px;font-weight:900;color:#ffe285;">
                    <span>${m.no}番台</span>
                    ${badge}
                  </div>
                  <div style="font-size:9px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${activeTab === 'pachi' ? ['順ちゃん ｜ 祭', 'BLACK ｜ 月蝕', '超韋駄天 ｜ 雷光'][modelIndex(m.no)] : m.name}</div>
                  <canvas class="mini-slump-cvs" data-no="${m.no}" width="150" height="40" style="width:100%;height:40px;border-radius:5px;border:1px solid #334155;display:block;"></canvas>
                  <div style="display:flex;justify-content:space-between;font-size:9.5px;font-weight:900;">
                    <span style="color:#93c5fd;">${activeTab === 'pachi' ? `当${m.hitsToday} / ${m.curSpin}回` : `B${m.bigCnt} R${m.regCnt} / ${m.gSinceHit}G`}</span>
                    <span style="color:${val >= 0 ? '#4ade80' : '#fb7185'};">${valStr}</span>
                  </div>
                  <div style="font-size:8.5px;color:#94a3b8;display:flex;justify-content:space-between;">
                    <span>${activeTab === 'pachi' ? `最大${m.maxRen}連` : `総${m.totalG}G`}</span>
                    <span style="color:#fde68a;">${activeTab === 'pachi' ? `釘目安 ${comb}` : `合算 ${comb}`}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="mg-card" style="border-color:#ffd24c;background:linear-gradient(180deg,#111827,#090d18);padding:9px;gap:6px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div style="font-size:12.5px;font-weight:900;color:#fde047;">📊 ${sel.no}番台 データランプ詳細 (${sel.name})</div>
              <div style="font-size:10px;font-weight:900;color:#7dd3fc;">${activeTab === 'pachi' ? `現在 ${sel.curSpin}回転` : `現在 ${sel.gSinceHit}G`}</div>
            </div>
            <canvas id="bigSlumpCvs" width="320" height="68" style="width:100%;height:68px;border-radius:7px;border:1px solid #475569;display:block;"></canvas>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;font-size:9.5px;text-align:center;background:rgba(255,255,255,0.04);padding:5px;border-radius:7px;">
              <div><div style="color:#94a3b8;">本日</div><strong style="color:#fde68a;">${activeTab === 'pachi' ? `大当り ${sel.hitsToday}回` : sel.no===207?`B:${sel.bigCnt} R:${sel.regCnt}`:`B:${sel.bigCnt} R:${sel.regCnt} AT:${sel.atCnt}`}</strong></div>
              <div><div style="color:#94a3b8;">昨日</div><strong>${activeTab === 'pachi' ? `大当り ${sel.prevHits[0]}回` : sel.no===207&&sel.prevDiff[0]===null?'—':`${sel.prevDiff[0] >= 0 ? '+' : ''}${sel.prevDiff[0]}枚`}</strong></div>
              <div><div style="color:#94a3b8;">一昨日</div><strong>${activeTab === 'pachi' ? `大当り ${sel.prevHits[1]}回` : sel.no===207&&sel.prevDiff[1]===null?'—':`${sel.prevDiff[1] >= 0 ? '+' : ''}${sel.prevDiff[1]}枚`}</strong></div>
            </div>
            <div style="font-size:10.5px;color:#e2e8f0;background:rgba(56,189,248,0.1);border-left:3px solid #38bdf8;padding:5px 7px;border-radius:4px;">
              ${activeTab === 'pachi' ? ['扇釘・鳳凰羽根・祭囃子', '菱形釘・月蝕シャッター・低音ベル', '段違い釘・雷光タービン・高速三連音'][modelIndex(sel.no)] + '　' : ''}${sel.memo}
            </div>
            <button class="mg-btn gold" id="sitMachineBtn" style="font-size:13px;padding:10px;">
              💺 ${sel.no}番台に座って打つ!! (${activeTab === 'pachi' ? 'パチンコ実機へ' : 'スロット実機へ'})
            </button>
            <div style="font-size:9px;color:#94a3b8;text-align:center;">
              ※着席後は台移動も自由！台パン・磁石ゴト・体感器ゴトは発覚時に全財産没収＆逮捕されます。
            </div>
            <details class="parlor-music-credit" style="color:#a8b5c8;font-size:11px;">
              <summary>店内放送の楽曲</summary>
              <p lang="en"><a style="color:inherit" href="https://incompetech.com/music/royalty-free/index.html?Search=Search&amp;isrc=USUAN1300010" target="_blank" rel="noopener noreferrer">Local Forecast</a> · Kevin MacLeod (incompetech.com) · <a style="color:inherit" href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener noreferrer" target="_blank">CC BY 4.0</a></p>
              <p>店内放送用に一部を抜粋し、モノラル化・音量調整・ループ編集。</p>
            </details>
          </div>
        `;

        // Draw mini slump sparklines & detailed slump chart
        body.querySelectorAll('.mini-slump-cvs').forEach(cvs => {
          const m = list.find(x => x.no === Number(cvs.dataset.no));
          if (m) drawSlumpSparkline(cvs, m.slump, false);
        });
        drawSlumpSparkline(body.querySelector('#bigSlumpCvs'), sel.slump, true);

        body.querySelector('#tabPachiFloor').addEventListener('click', () => {
          activeTab = 'pachi'; selectedNo = floor.pachi[0].no; render();
        });
        body.querySelector('#tabSlotFloor').addEventListener('click', () => {
          activeTab = 'slot'; selectedNo = floor.slot[0].no; render();
        });
        body.querySelectorAll('.parlor-mach-card').forEach(card => {
          card.addEventListener('click', () => {
            selectedNo = Number(card.dataset.no);
            render();
          });
        });
        body.querySelector('#sitMachineBtn').addEventListener('click', () => {
          if (activeTab === 'pachi') {
            rpg.enterPachinkoCabinet(sel);
          } else {
            if (sel.no!==207&&core.sfx.playSceneBgm) core.sfx.playSceneBgm('slot');
            openSlot(sel);
          }
        });
      };
      render();
    });
  }

  // Foreground scenery for the slot LCD, over the bundled Onomichi channel.

  // Upper display only. Atlas cells are original scenery and poses and
  // contain no labels, paytables, unseen stop targets, or verdicts.
  const SLOT_HARBOR_ATLAS='{{SLOT_CZ_AT_HARBOR_WEBP}}';
  let slotHarborAtlas=null;
  function prepareSlotHarborAtlas() {
    if(!slotHarborAtlas&&/^[A-Za-z0-9+/]+={0,2}$/.test(SLOT_HARBOR_ATLAS)){
      const art=new Image();art.decoding='async';art.src='data:image/webp;base64,'+SLOT_HARBOR_ATLAS;
      art.decode?.().catch(()=>{});
      slotHarborAtlas=art;
    }
    return slotHarborAtlas;
  }
  function slotHarborReady(art) {
    return !!(art?.complete&&art.naturalWidth===1320&&art.naturalHeight===392);
  }
  function paintSlotHarborFilm(c,art,mode,elapsed,quiet,stageW) {
    if(!slotHarborReady(art))return false;
    const at=mode==='at', sy=at?196:0, t=quiet?0:Math.max(0,elapsed);
    const cycle=t%(at?2.24:2.02);
    // The two actor/tool drawings are distinct poses. Keep one cel per
    // frame rather than blending faces, hands, ropes, or tools together.
    const cel=!quiet&&cycle>=(at?.54:.48)&&cycle<(at?1.88:1.72)?660:0;
    const width=Math.min(330,330*330/Math.max(330,stageW)), inset=(330-width)/2;
    const source=(sx)=>{
      if(inset>0){
        c.drawImage(art,sx,sy,18,196,0,0,inset+.25,98);
        c.drawImage(art,sx+642,sy,18,196,330-inset-.25,0,inset+.25,98);
      }
      c.drawImage(art,sx,sy,660,196,inset,0,width,98);
    };
    c.save();
    try {
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      source(cel);
      // Narrow environmental motion, never a full-LCD flashing cue.
      c.translate(inset,0);c.scale(width/330,1);
      c.beginPath();c.rect(at?182:117,at?41:47,at?144:97,at?12:24);c.clip();
      c.lineCap='round';
      for(let i=0;i<(at?5:4);i++){
        const u=(i*.19+(quiet?.30:t*(at?.45:.56)))%1;
        const x=(at?185:120)+u*(at?130:88),y=(at?43:50)+i*(at?1.45:4.6);
        c.globalAlpha=(at?.32:.21)*Math.sin(u*Math.PI);
        c.strokeStyle=at?'#c0dfd8':'#e9bf8d';c.lineWidth=at?.85:1;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+(at?14:5)*Math.sin(u*Math.PI),y+(at?0:1.55));c.stroke();
      }
      return true;
    } catch (_) { return false; }
    finally { c.restore(); }
  }
  function paintSlotHarborReadout(c,v) {
    const at=v.mode==='at', ink=at?'#ffdfa3':'#d8e9fa', nav=at&&v.navi;
    // A prior performance or cut-in owns the picture underneath. The
    // narrow top strip can still show the same already-public stop order.
    c.save();
    try{
      const plate=(x,y,w,h,edge,fill)=>{
        c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,4);else c.rect(x,y,w,h);c.fillStyle=fill;c.fill();
        c.lineWidth=.75;c.strokeStyle=edge;c.stroke();
      };
      const fill=(txt,x,y,sz,align,col,max)=>{
        c.textAlign=align;c.textBaseline='middle';c.font='900 '+sz+'px system-ui,sans-serif';c.fillStyle=col;
        c.fillText(txt,x,y,max);
      };
      plate(5,4,320,23,at?'#a58b55':'#587a94',at?'#201d16eb':'#101b29ee');
      if(v.priority&&nav){
        fill('AT 残'+v.left+'G',13,15.2,12.5,'left',ink,102);
        fill('ナビ '+v.navi,317,15.2,14,'right','#fff3c9',191);
      }else{
        fill(at?'AT 超源RUSH':'鬼瓦決戦',13,15.4,at?13.5:13,'left',ink,110);
        if(at)fill('獲得 +'+v.total+'枚',212,15.7,12,'right','#dce9d7',94);
        else if(v.title&&!v.directorCue)fill(v.title,233,15.7,10.5,'right','#c7d3df',107);
        fill('残 '+v.left+'G',314,15.2,15,'right','#fff4cf',77);
      }
      if(v.priority)return;
      if(nav){
        plate(136,56,183,19,'#c7974f','#251d12ef');
        fill('ナビ '+v.navi,227.5,65.3,14,'center','#fff0bc',170);
      }else if(!at){
        // Three notches describe the remaining games, not rival health or
        // a hidden win grade. Never advance them on the animation timer.
        for(let i=0;i<3;i++)plate(137+i*19,66,15,4,'#577086',i<v.left?'#dcbc8d':'#1e2a38');
        if(v.left===1)fill('最終G',165,57,11,'center','#fff1d8',70);
      }
    }finally{c.restore();}
  }

  function createSlotShrine(scale) {
    const scene = document.createElement('canvas');
    scene.width = 330 * scale; scene.height = 98 * scale;
    const g = scene.getContext('2d');
    g.scale(scale, scale);
    const paint = (path, color) => { g.fillStyle = color; g.fill(new Path2D(path)); };
    const lacquer = (x, width) => {
      const grad = g.createLinearGradient(x, 0, x + width, 0);
      for (const [t,col] of [[0,'#65230b'],[.17,'#f56c34'],[.35,'#c73212'],[.88,'#77160c'],[1,'#390e0a']]) grad.addColorStop(t,col);
      return grad;
    };
    for (const x of [139,184]) {
      g.fillStyle = lacquer(x,7); g.fillRect(x,19,7,68);
      g.fillStyle = '#241611'; g.fillRect(x-1,72,9,14); g.fillRect(x-2,69,11,3);
      g.fillStyle = '#f39047'; g.fillRect(x,69,5,1);
    }
    paint('M129 37H201V42H129Z M121 13 Q165 22 209 13 L205 21 Q165 28 125 21Z', '#ad210c');
    paint('M119 10 Q165 18 211 10 L209 15 Q165 22 121 15Z M129 41H201V43H129Z', '#271916');
    paint('M128 16 Q165 21 202 16 Q165 23 128 16Z M130 37H200V38H130Z', '#ffae5b');
    g.fillStyle = '#4b1f12'; g.fillRect(159,21,12,19);
    g.strokeStyle = '#d8a95f'; g.lineWidth = .8; g.strokeRect(160,22,10,17);
    g.fillStyle = '#f2d9a4'; g.font = 'bold 7px serif'; g.textAlign = 'center';
    g.fillText('尾',165,30); g.fillText('道',165,37);
    g.lineWidth = 1.2;
    g.stroke(new Path2D('M146 45 Q165 55 184 45'));
    for (const x of [150,159,168,177]) {
      const y = (x === 150 || x === 177) ? 47 : 50;
      paint('M'+x+' '+y+'h3l-1 4h2l-2 6v-4h-2z', '#fff9e6');
    }
    // Ribbed paper lanterns at the near eaves.
    for (const x of [16,57,273,314]) {
      g.save(); g.translate(x,x === 16 || x === 314 ? 46 : 39);
      if (x === 57 || x === 273) g.scale(.65,.65);
      const glow = g.createRadialGradient(-3,0,1,0,0,16);
      glow.addColorStop(0,'#fff4a4'); glow.addColorStop(.46,'#ff7428'); glow.addColorStop(1,'#8b0d09');
      g.fillStyle='#2b1612'; g.fillRect(-.5,-32,1,18); g.fillRect(-6,-17,12,34);
      g.beginPath(); g.ellipse(0,0,11,15.5,0,0,Math.PI*2); g.fillStyle=glow; g.fill(); g.clip();
      g.fillStyle='#66150a66';
      for (let y=-14; y<=14; y+=2) g.fillRect(-11,y,22,.55);
      g.restore();
    }
    paint('M0 81 H330 V98 H0Z', '#35221a');
    for (let y=81; y<98; y+=4) {
      g.fillStyle='#a96939'; g.fillRect(0,y,330,2.8);
      g.fillStyle='#dfab6e'; g.fillRect(0,y,330,.55);
    }
    const shade = g.createLinearGradient(0,0,0,98);
    shade.addColorStop(0,'#130e12ad'); shade.addColorStop(.38,'#130e1200');
    shade.addColorStop(.8,'#130e1200'); shade.addColorStop(1,'#130e12ba');
    g.fillStyle=shade; g.fillRect(0,0,330,98);
    return scene;
  }

  // Original die-cut artwork, drawn once per cabinet. The print order is the
  // same SYMS order used by the machine, not a second reel/result table.
  function printSlotSymbol(g, symbol) {
    const ink = '#321813';
    const gradient = (x0, y0, x1, y1, colors) => {
      const l = g.createLinearGradient(x0, y0, x1, y1);
      colors.forEach((col, i) => l.addColorStop(i / (colors.length - 1), col));
      return l;
    };
    const gold = gradient(23, 0, 75, 7, ['#813609','#ffb014','#fff9ab','#ffa007','#a44a09','#fff270','#c05c00']);
    const red = gradient(0, 6, 0, 55, ['#ff854d','#ff1630','#a60021','#ec0014','#700012']);
    const leaf = gradient(45, 4, 49, 24, ['#c5e931','#44aa19','#135722']);
    const shape = (p, fill, stroke = null, weight = 2) => {
      const path = typeof p === 'string' ? new Path2D(p) : p;
      if (stroke) { g.lineWidth = weight; g.strokeStyle = stroke; g.stroke(path); }
      g.fillStyle = fill; g.fill(path);
    };
    const oval = (x, y, w, h, color, line, tilt = 0) => {
      const p = new Path2D();
      p.ellipse(x, y, w, h, tilt, 0, Math.PI * 2);
      shape(p, color, line, 2.6);
    };
    const gem = (x, y, r, light, base, dark) => {
      const fill = g.createRadialGradient(x-r*.4, y-r*.48, 0, x, y, r);
      fill.addColorStop(0, light); fill.addColorStop(.47, base); fill.addColorStop(1, dark);
      oval(x, y, r, r*.94, fill, ink);
      oval(x-r*.36, y-r*.48, r*.27, r*.12, '#fff6d9', null, -.6);
    };
    g.lineJoin = 'round';
    switch (symbol) {
      case '7️⃣': {
        const seven = 'M20 6 C41 1 55 13 78 5 L82 13 Q61 33 59 53 L32 54 Q39 35 59 20 Q34 16 28 26 L16 25 Z';
        shape(seven, gold, '#200e1b', 6);
        shape(seven, red, '#ffdd75', 3);
        shape('M22 8 C38 4 61 15 76 8 C54 21 34 7 22 14 Z M39 48 Q50 27 70 18 Q49 33 46 48 Z', '#ffad7c');
        shape('M33 52 L57 51 Q60 34 77 16 Q62 22 53 46 Z M18 23 L26 24 L31 17 Z', '#7b0923');
        shape('M19 17 L43 18 L29 20 L25 24 L24 19 Z', '#fff6bf');
        break;
      }
      case '🔔':
        oval(50, 10, 6, 6, gold, ink);
        shape('M18 44 Q28 40 30 26 C33 3 67 3 70 26 Q72 40 82 44 Q50 35 18 44Z', gold, ink, 4);
        shape('M30 38 Q34 13 47 13 Q39 17 38 36 Z', '#fffbd6');
        shape('M32 26 Q52 18 69 26 L69 29 Q48 23 32 29Z', '#a34407');
        oval(50, 45, 32, 7.3, gold, ink);
        oval(50, 46, 27, 4.8, '#562306');
        gem(50, 49, 6, '#fff482', '#f6a414', '#904005');
        break;
      case '🍉':
        shape('M15 13 Q30 7 50 7 L85 16 C78 71 20 66 15 13Z', leaf, ink, 4);
        shape('M17 14 L83 16 C74 60 27 60 17 14Z', '#fff8b2');
        shape('M20 15 L50 8 L81 16 C72 55 28 55 20 15Z', red);
        shape('M22 16 Q45 12 78 17 L52 19 Z', '#ff9074');
        for (const [x,y] of [[30,22],[42,24],[54,23],[68,23],[39,33],[50,36],[61,32]]) {
          oval(x, y, 1.8, 3.2, '#2f1422', null, (50-x)*.034);
        }
        break;
      case '🍒':
        shape('M32 40 Q55 25 55 6 L61 5 Q58 20 68 42 L65 44 Q58 32 56 20 Q50 34 34 43 Z', '#629205', ink, 2.5);
        shape('M56 11 Q35 -1 20 19 Q43 24 56 11 Z', leaf, '#173605', 2.5);
        shape('M22 18 Q36 11 49 11 Q37 14 22 18 Z', '#edff8a');
        gem(65, 39, 15, '#ff9e65', '#eb001f', '#73001e');
        gem(36, 40, 16, '#ff9671', '#f00024', '#73001e');
        break;
      case '🍇':
        shape('M49 25 L53 5 L58 4 L53 24 Z M53 12 Q31 -1 19 15 Q39 24 53 12 Z M54 14 Q70 3 80 18 Q68 26 54 14Z', leaf, '#153719', 2.6);
        for (const [x,y] of [[51,49],[40,40],[61,39],[30,28],[70,26],[54,21],[41,20],[49,32]]) {
          gem(x, y, 9, '#ffbdff', '#9d38d0', '#340c6d');
        }
        break;
      case '👑':
        shape('M23 45 L15 14 L35 29 L50 6 L64 29 L85 14 L76 45Z', gold, ink, 4);
        for (const [x,y] of [[15,14],[50,7],[85,14]]) gem(x, y, 4.5, '#ffffe4', '#ffc200', '#ad5003');
        shape('M23 42 Q50 37 77 42 L76 51 Q50 47 24 51 Z', gold, ink, 3);
        gem(50, 29, 7, '#ffabb7', '#ff193e', '#73091c');
        for (const x of [30,70]) gem(x, 34, 4, '#bbfff8', '#17cada', '#065899');
        break;
      case '🔨':
        shape('M39 25 L47 19 L74 47 Q75 54 66 55 Z', gradient(49,35,57,27,['#8b300a','#ffbd5a','#641e12']), ink, 4);
        shape('M18 25 L57 5 Q68 8 70 25 L30 45 Q20 44 18 25Z', gradient(30,14,42,39,['#743514','#ffd165','#bf5b0d','#6c1d02']), ink, 4);
        oval(24, 35, 7, 12, gold, ink, -.55);
        shape('M46 10 L52 7 Q62 12 65 27 L59 30 Q56 16 46 10Z', gold, ink, 1.7);
        shape('M26 24 L49 13 L51 16 L28 26Z', '#fffbc7');
        break;
    }
  }

  // Project the printed film onto three drums. Reuse the film, shutter
  // exposure and glass; no images, font glyphs or network assets at runtime.
  function createSlotDrums(canvas, symbols, scale) {
    const c = canvas.getContext('2d');
    const surface = (width, height) => {
      const el = document.createElement('canvas');
      el.width = width * scale; el.height = height * scale;
      const ctx = el.getContext('2d');
      ctx.scale(scale, scale);
      return ctx;
    };
    const pitch = 60;
    const length = (symbols.length + 5) * pitch;
    const film = surface(100, length);
    const stock = film.createLinearGradient(0, 0, 100, 0);
    // Back-lit pearl polyester: neutral translucent stock, a denser edge
    // and a pale specular shoulder. Cache this substrate with the print.
    [[0,'#9da9ae'],[.035,'#bbc7c8'],[.075,'#e5edec'],[.14,'#fbfcf7'],
      [.23,'#e9efee'],[.42,'#fbfff9'],[.66,'#fcfdf8'],[.88,'#edf2ee'],[.965,'#d0dadd'],[1,'#aab3b6']]
      .forEach(([t,col])=>stock.addColorStop(t,col));
    film.fillStyle = stock; film.fillRect(0, 0, 100, length);
    for (const x of [3,6,94,97]) {
      film.fillStyle = x===3||x===97 ? '#657b8580' : '#fffdf9b3';
      film.fillRect(x,0,.51,length);
    }
    // Fine print grain, not conspicuous paper ruled lines. Break the
    // low-contrast dashes deterministically so no gambling RNG is called.
    for(let row=0,y=0;y<length;row++,y+=1.47){
      film.fillStyle=row%2?'#526c7412':'#ffffff32';
      const gap=4+(row*17)%23;
      film.fillRect(4,y,gap,.12);
      film.fillRect(4+gap+3,y,89-gap,.12);
    }
    for (let row = 0; row < symbols.length + 5; row++) {
      film.save(); film.translate(0, row * pitch);
      film.fillStyle='#75613421'; film.fillRect(7,.5,86,.45);
      for (const x of [8,84]) {
        film.fillStyle = '#cab591'; film.fillRect(x, 0, 8, .7);
        film.fillStyle = '#a63029'; film.fillRect(x, 29, 8, 1.1);
        for(let q=0;q<4;q++) {
          film.fillStyle=q===2?'#91744cc4':'#bdac8772';
          film.fillRect(x,19+q*6.3,q===2?4.5:2,.52);
        }
      }
      // One pair of pressed registration slots per pitch, exposed
      // with the printed strip, without adding a second animation clock.
      for (const x of [6,91]) {
        film.fillStyle='#fff4d5';film.fillRect(x,13,3,7);
        film.fillStyle='#897557';film.fillRect(x,12,3,7);
        film.fillStyle='#564635';film.fillRect(x+.5,12.5,2,4.5);
      }
      printSlotSymbol(film, symbols[(row + symbols.length - 2) % symbols.length]);
      film.restore();
    }
    // Cache three shutter exposures, rather than blurring each live draw.
    const exposures = [0,7,15,31].map(width=>{
      if(!width)return {image:film.canvas,shift:0};
      const ex=surface(100,length);
      ex.drawImage(film.canvas,0,0,100,length);
      ex.globalAlpha=.5;
      for(let d=1;d<=width;d*=2)ex.drawImage(ex.canvas,0,-d,100,length);
      return {image:ex.canvas,shift:width/2};
    });

    // Board logic finishes a spin immediately. An independent shutter can
    // keep moving from the last physical phase toward that settled symbol,
    // without delaying a button, changing the outcome, or reading a target
    // before its own STOP. All positions are measured in symbol pitches.
    const wrap = p => ((p % symbols.length) + symbols.length) % symbols.length;
    const drums=Array.from({length:3},()=>({phase:0,speed:0,turning:false,brake:null,registered:false,seat:0}));
    const gains=[17.5,19,20.5];
    const spin=()=>{
      for (const drum of drums) {
        drum.turning=true;drum.brake=null;drum.registered=false;drum.seat=0;
      }
    };
    const stop=(i,target)=>{
      const drum=drums[i];
      drum.turning=false;
      const from=drum.phase, distance=wrap(target-from);
      if(distance<.025){
        drum.phase=target;drum.brake=null;drum.speed=0;drum.registered=true;drum.seat=.19;return;
      }
      const duration=Math.min(.35,Math.max(.12,2*distance/(Math.max(drum.speed,16)+4)));
      const launch=Math.min(drum.speed,2.65*distance/duration)*duration;
      drum.brake={target,from,distance,duration,launch,t:0};
    };
    const snap=positions=>{
      for(let i=0;i<drums.length;i++)Object.assign(drums[i],
        {phase:positions[i],speed:0,turning:false,brake:null,registered:true,seat:0});
    };
    const move=(dt,positions,quiet)=>{
      for(let i=0;i<drums.length;i++){
        const drum=drums[i];
        drum.seat=quiet?0:Math.max(0,drum.seat-dt);
        if(drum.turning){
          const old=drum.speed;
          drum.speed=gains[i]+(old-gains[i])*Math.exp(-dt*(11-i));
          drum.phase=wrap(drum.phase+(old+drum.speed)*.5*dt);
        }else if(drum.brake){
          const b=drum.brake;
          b.t+=dt;
          const u=Math.min(1,b.t/b.duration), u2=u*u, u3=u2*u;
          if(quiet||u>=1){
            drum.phase=b.target;drum.brake=null;drum.speed=0;
            drum.registered=true;drum.seat=quiet?0:.19;
          }else{
            // Cubic Hermite: continuous incoming phase and near-continuous
            // speed; closes exactly at the registered symbol with zero speed.
            drum.phase=wrap(b.from+b.distance*(3*u2-2*u3)+b.launch*(u3-2*u2+u));
            drum.speed=(b.distance*(6*u-6*u2)+b.launch*(3*u2-4*u+1))/b.duration;
          }
        }else drum.phase=positions[i];
      }
    };

    // A point at y = R sin(angle) samples the film at angle / pitchAngle.
    // At the sight line y = 0 the source is always the actual reel position.
    const radius = 55.5;
    const offset = y => pitch * Math.asin((y - 54) / radius) * symbols.length / (2 * Math.PI);
    // Only the longest shutter can share samples on the low-curvature
    // shoulders (at most .072 film px of interpolation error). Keep the
    // sight line, silhouette and the entire braking stroke at full detail.
    const projection = fast => {
      const rows = [];
      for (let y = 0; y < 108;) {
        const h = fast && ((y >= 24 && y < 48) || (y >= 60 && y < 84)) ? 6 : 3;
        const start = offset(y);
        rows.push([y, start, offset(y + h) - start, h]);
        y += h;
      }
      return rows;
    };
    const bands = projection(false), fastBands = projection(true);

    const glass = surface(330, 126);
    const glaze = (x, y, w, h, stops, across = false) => {
      const grad = glass.createLinearGradient(x, y, x + (across ? w : 0), y + (across ? 0 : h));
      for (const [step, color] of stops) grad.addColorStop(step, color);
      glass.fillStyle = grad; glass.fillRect(x, y, w, h);
    };
    // A half ellipse follows the same radius as the projected film. The
    // rim reflects the light bank above and a warm bounce from the sill.
    const lip = new Path2D();
    lip.ellipse(10,0,7,radius,0,Math.PI*.5,Math.PI*1.5);
    const recess = new Path2D(lip);
    recess.lineTo(0,-radius);recess.lineTo(0,radius);recess.closePath();
    const metal = glass.createLinearGradient(0,-54,0,54);
    [[0,'#15141a'],[.10,'#80603c'],[.19,'#fff2ce'],[.22,'#e1f7ff'],
      [.27,'#948161'],[.40,'#35383f'],[.59,'#252029'],[.76,'#777066'],
      [.82,'#ffdf97'],[.88,'#956c43'],[1,'#1a111a']]
      .forEach(([t,col])=>metal.addColorStop(t,col));
    const wall = glass.createLinearGradient(0,0,9,0);
    wall.addColorStop(0,'#090811');wall.addColorStop(.45,'#363339');wall.addColorStop(1,'#120e10');
    const rim = (x,dir) => {
      glass.save();glass.translate(x,63);glass.scale(dir,1);
      glass.beginPath();glass.rect(0,-54,15,108);glass.clip();
      glass.fillStyle=wall;glass.fill(recess);
      glass.strokeStyle='#150f18a2';glass.lineWidth=6.8;glass.stroke(lip);
      glass.strokeStyle=metal;glass.lineWidth=3.8;glass.stroke(lip);
      glass.strokeStyle='#0e0e18a8';glass.lineWidth=1;glass.stroke(lip);
      glass.translate(1.5,0);
      glass.strokeStyle=dir===1?'#fffce7cc':'#fff5d778';glass.lineWidth=.72;glass.stroke(lip);
      glass.restore();
    };
    const chrome = [[0,'#130f13'],[.12,'#fffbe3'],[.2,'#a38960'],[.39,'#42342a'],[.49,'#1a1819'],[.61,'#413d3a'],[.85,'#e8d3a5'],[1,'#382716']];
    glaze(0, 0, 330, 126, [[0,'#867457'],[.04,'#393c40'],[.08,'#121315'],[.5,'#080709'],[.92,'#15151c'],[.98,'#544a39'],[1,'#0c0b0e']]);
    for (const y of [0,121]) glaze(0,y,330,5,chrome);
    for (const x of [4,109,213,318]) glaze(x,5,8,116,chrome,true);
    for (let i = 0; i < 3; i++) {
      const x = 14 + i * 104;
      glass.clearRect(x, 9, 94, 108);
      // Cylindrical falloff, top light bank, reflector below, edge occlusion.
      glaze(x,9,94,108,[[0,'#080a11f7'],[.055,'#1916288f'],[.16,'#49466034'],[.23,'#f4faff29'],[.32,'#ffffff02'],[.6,'#65390700'],[.82,'#57372830'],[.95,'#12152a99'],[1,'#090912fa']]);
      glaze(x,9,94,108,[[0,'#030616c2'],[.025,'#12081762'],[.055,'#100e1d1a'],[.19,'#8c5a1200'],[.79,'#451a0100'],[.944,'#21190012'],[.985,'#10081680'],[1,'#04040adb']],true);
      glaze(x,29,94,9,[[0,'#ffffff00'],[.25,'#ffffff64'],[.66,'#ffffff24'],[1,'#ffffff00']]);
      glaze(x,92,94,3,[[0,'#ffd8a800'],[.85,'#fff2be42'],[1,'#ffffff00']]);
      glass.strokeStyle = '#000b'; glass.lineWidth = 2;
      glass.beginPath(); glass.roundRect(x - .5, 8, 95, 110, 4); glass.stroke();
      rim(x,1);rim(x+94,-1);
    }
    // Shallow reflections in the protective glass span the separate drums.
    glaze(9,6,312,1,[[0,'#ffffff15'],[.2,'#fff8dddb'],[.52,'#f3ead315'],[.81,'#fff8dd88'],[1,'#ffffff16']],true);
    glass.fillStyle = '#f3faff1a';
    glass.fill(new Path2D('M56 6H99L37 120H11V87Z M106 6H111L49 120H44Z M264 6H290L228 120H202Z'));
    for (const x of [8,322]) {
      for (const y of [16,110]) {
        glass.fillStyle = '#111015'; glass.beginPath(); glass.arc(x, y, 3, 0, Math.PI * 2); glass.fill();
        glass.fillStyle = '#bfab89'; glass.beginPath(); glass.arc(x, y, 2.3, 0, Math.PI * 2); glass.fill();
        glass.fillStyle = '#2c292c'; glass.fillRect(x - 2, y - .45, 4, .9);
      }
      glass.save(); glass.translate(x,63); glass.scale(x === 8 ? 1 : -1, 1);
      const index = new Path2D('M-5 -8 L8 0 L-5 8Z');
      glass.lineWidth = 1.7; glass.strokeStyle = '#fee7a0'; glass.stroke(index);
      glass.fillStyle = '#c91c16'; glass.fill(index); glass.restore();
    }

    // Printed sight-line optics. Blackout still shades the rotating drum, but
    // once it has registered, a fixed light pipe keeps the centre line readable.
    const blackout = surface(94,108), settledShade=blackout.createLinearGradient(0,0,0,108);
    [[0,'#07080baf'],[.23,'#07080b8c'],[.36,'#07080b24'],[.41,'#07080b00'],
      [.61,'#07080b00'],[.68,'#07080b32'],[.81,'#07080b9a'],[1,'#07080bc4']]
      .forEach(([t,col])=>settledShade.addColorStop(t,col));
    blackout.fillStyle=settledShade;blackout.fillRect(0,0,94,108);
    const sightGlow=surface(94,108), light=sightGlow.createLinearGradient(0,0,0,108);
    [[0,'#fff0c600'],[.30,'#fff0c600'],[.47,'#fff5cb30'],[.52,'#fff5cb38'],
      [.64,'#fff0c600'],[1,'#fff0c600']].forEach(([t,col])=>light.addColorStop(t,col));
    sightGlow.fillStyle=light;sightGlow.fillRect(0,0,94,108);

    // The cabinet is a mechanical second stage. These four profiles move in
    // different ways across a short stroke and never pass through the pay line.
    // Their only inputs are the public beat and the brake's displayed state.
    const cues={
      normal:{color:'#88b4bb',body:'#273f48',stroke:'#a3c7c8',teeth:1},
      red:{color:'#ec967c',body:'#783c33',stroke:'#ffceae',teeth:2},
      gold:{color:'#e0bc7b',body:'#655034',stroke:'#ffe8b7',teeth:3},
      crest:{color:'#e9c97e',body:'#695231',stroke:'#fff1c1',teeth:4}
    };
    const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
    const mechanism=(x,i,cue,quiet)=>{
      const m=cues[cue.tier];
      if(!m)return;
      const {registered,brake}=drums[i], register=registered&&!brake;
      const still=quiet||cue.quiet||cue.motion==='still';
      const elapsed=Math.max(0,cue.beatElapsed||0);
      const run=still?1:smooth((elapsed-i*29)/205);
      const impact=(cue.beat==='impact'||cue.beat==='settle')&&run>0;
      const closing=cue.gimmick==='rail-coupler'||cue.gimmick==='crane-sweep'||cue.motion==='cross'
        || cue.story==='bridge'||cue.story==='rival';
      const gate=cue.gimmick==='counterweight'||cue.motion==='gate'||cue.story==='freight';
      const pad=register&&cue.tier==='crest'?5.5:0;
      const piston=register?1:impact?.76:run*.51;
      c.save();c.translate(x,0);
      c.beginPath();c.rect(0,0,94,126);c.clip();
      // Far edge, thick section, and light-facing edge of the sliding assembly.
      const plate=(left,y,w,h,tip=3)=>{
        if(w<=1)return;
        c.fillStyle='#100d10b0';c.fillRect(left,y+1.6,w,h+1);
        c.fillStyle=m.body;c.beginPath();
        c.moveTo(left,y);c.lineTo(left+w,y);c.lineTo(left+w-tip,y+h);c.lineTo(left+tip,y+h);c.closePath();c.fill();
        c.fillStyle=m.stroke;c.fillRect(left+1,y+.55,Math.max(0,w-2),.48);
        c.fillStyle=m.color;c.fillRect(left+tip,y+h-1,Math.max(0,w-2*tip),.65);
      };
      if(cue.tier==='normal'){
        const total=19+run*32;
        plate(47-total/2,1+run, total,3.4);
        c.fillStyle=m.color;
        c.fillRect(47-total/2+2,3+run,total-4,.8);
      }else if(cue.tier==='red'||closing&&cue.tier!=='crest'&&!gate){
        const jaw=10+run*(cue.tier==='gold'?28:23),dep=3.8+2.2*piston;
        plate(0,1,jaw,dep);
        plate(94-jaw,1,jaw,dep);
        if(jaw>=25){
          c.lineWidth=1;c.strokeStyle=m.color;
          c.beginPath();c.moveTo(jaw-6,6);c.lineTo(47,9);c.lineTo(100-jaw,6);c.stroke();
        }
      }else{
        const y=-4+(gate?8:9)*run;
        plate(6,y,82,gate?6.5:7.6,5);
        c.fillStyle='#151519e8';
        c.fillRect(9,y+2,12,2);c.fillRect(73,y+2,12,2);
        c.fillStyle=m.color;
        for(let t=0;t<m.teeth;t++)c.fillRect(46-(m.teeth-1)*2.6+t*5.2,y+2,2,3);
        if(cue.tier==='crest'){
          // A latch is seated separately for each actually registered reel.
          const rise=pad*(still?1:run);
          plate(8,125-rise,78,7,4);
          c.strokeStyle=m.stroke;c.lineWidth=.68;
          c.beginPath();c.moveTo(42,124-rise);c.lineTo(47,121-rise);c.lineTo(52,124-rise);c.stroke();
        }
      }
      c.restore();
    };

    let lastFrame = '';
    const names = ['赤7','ベル','スイカ','チェリー','ブドウ','王冠','木槌'];
    const draw = ({reelPos, spinning, blackoutStep, lit, rainbow, quiet, sparks, winFlash, dt, cue}) => {
      move(dt,reelPos,quiet);
      // The screen reader reports the visible state during mechanical braking.
      const labels=reelPos.map((pos,i)=>spinning[i]?'回転中':drums[i].brake?'制動中':names[pos]);
      const key=[labels.join('、'),drums.map(d=>+d.registered).join(''),blackoutStep,
        lit,rainbow,quiet,cue?.id,cue?.beat].join('/');
      const active=!quiet&&(drums.some(d=>d.turning||d.brake||d.seat)||sparks.length||winFlash
        ||cue&&!cue.quiet&&cue.motion!=='still');
      if (!active && lastFrame === key) return;
      const description = 'リール左から ' + labels.join('、') + '。回転中はタップで左から順に停止。';
      if (canvas.getAttribute('aria-label') !== description) canvas.setAttribute('aria-label', description);
      lastFrame = active ? '' : key;
      for (let i = 0; i < 3; i++) {
        const x = 14 + i * 104;
        if (quiet && spinning[i]) {
          c.fillStyle = '#eee7d8'; c.fillRect(x, 9, 94, 108);
          c.fillStyle = '#4b3835'; c.font = 'bold 15px sans-serif'; c.textAlign = 'center';
          c.fillText('回転中', x + 47, 68);
        } else {
          const {phase,speed} = drums[i];
          const shutter=exposures[speed>14?3:speed>7?2:speed>2?1:0];
          const center=(phase+2.5)*pitch-shutter.shift;
          const strip=shutter.image;
          const rows = spinning[i] && shutter === exposures[3] ? fastBands : bands;
          for (const [y, start, height, h] of rows) {
            c.drawImage(strip, 0, (center + start) * scale, strip.width, height * scale, x, 9 + y, 94, h);
          }
        }
        if (i<blackoutStep) {
          if(drums[i].registered)c.drawImage(blackout.canvas,x,9,94,108);
          else{c.fillStyle='#000a';c.fillRect(x,9,94,108);}
        }
        if(drums[i].registered)c.drawImage(sightGlow.canvas,x,9,94,108);
      }
      c.drawImage(glass.canvas,0,0,330,126);
      for(let i=0;i<3;i++){
        const x=14+i*104, d=drums[i], braking=!!d.brake, resting=d.registered;
        if(cue)mechanism(x,i,cue,quiet);
        // Shapes and lettering carry the state even under a coloured signal.
        if(spinning[i]||braking||resting){
          const color=spinning[i]?'#83ddea':braking?'#ffd092':'#ffecb9';
          const label=spinning[i]?'回転':braking?'制動':'停止';
          c.fillStyle='#100f11e8';
          c.beginPath();c.roundRect(x+22,10,50,10,3);c.fill();
          c.strokeStyle=color;c.lineWidth=.55;c.stroke();
          c.fillStyle=color;c.textAlign='center';c.font='800 7px sans-serif';
          c.fillText(label,x+48,17.4);
          c.save();c.translate(x+30,15);
          if(braking){c.fillRect(-1.7,-1.5,1,3);c.fillRect(.5,-1.5,1,3);}
          else if(resting)c.fillRect(-1.5,-1.5,3,3);
          else{
            c.beginPath();c.moveTo(-1.5,-2);c.lineTo(2,0);c.lineTo(-1.5,2);c.closePath();c.fill();
          }
          c.restore();
        }
        // Etched register ticks outside the picture, not a flash over the print.
        if(resting){
          const over=quiet?1:1+2*d.seat/.19;
          c.strokeStyle='#fff0bd';c.lineWidth=.75;
          c.beginPath();
          c.moveTo(x+4,59);c.lineTo(x+4,63);c.lineTo(x+7+over,63);
          c.moveTo(x+90,59);c.lineTo(x+90,63);c.lineTo(x+87-over,63);c.stroke();
        }else if(!braking&&!spinning[i]&&(rainbow||lit)){
          c.fillStyle=rainbow?['#ff7a54','#fce87a','#64edff'][i]:'#ffd34b';
          c.fillRect(x+34,4,26,1.4);
        }
      }
      if (!quiet) {
        for (const p of sparks) {
          c.globalAlpha = Math.min(.83, Math.max(0, p.life * 1.8));
          c.fillStyle = p.col; c.fillRect(p.x, p.y, .9, 2.5);
        }
        c.globalAlpha = 1;
      }
    };
    return {draw,spin,stop,snap};
  }

  // =========================================================
  // 1. 🍒 REAL-SPEC PACHISLOT 『S大工の順源 〜極源BONUS〜』(尾道パーラー)
  //    Verified ~96.5% Medal RTP (Setting 1) up to ~111% (Setting 6!)
  //    46枚貸出 / 5.6枚交換 (¥17.85/枚) + 台上部データランプ + 60fps大工の順源LCD + キャラカットイン!
  // =========================================================
  function openAimNormalSlot(){
    const {core,rpg}=getCtx();const status=core.normalSlotStatus?.();
    if(!status?.available){rpg.showToast('共有保存を確認してから着席してください');return;}
    if(status.pendingTime){if(!core.finishNormalExitTime?.())rpg.showToast('退店時刻を再読み込みしてください');return;}
    let session=null,mounted=null,foley=null,disposed=false,leaving=false,box=null,finish;
    const cleanup=()=>{disposed=true;mounted?.dispose();mounted=null;foley?.stopAll();session?.close();session=null;
      core.sfx.stopSlotStopFoley?.();};
    const exit=async()=>{
      if(disposed||leaving||!session)return;
      const s=session.getState();
      if(s.phase!=='IDLE'){rpg.showToast('リールをすべて停止してから精算してください');return;}
      leaving=true;
      try{const out=await session.dispatch({type:'exit',expectedBankSeq:s.bankSeq});
        if(!out?.accepted){leaving=false;rpg.showToast('精算できません。保存を確認してください');return;}
        finish();
      }catch(_){leaving=false;rpg.showToast('保存を再読み込みしてください');}
    };
    finish=()=>{if(disposed)return;leaving=true;rpg.setSubViewReturn(null);rpg.closeSubView();
      if(!core.finishNormalExitTime?.())rpg.showToast('退店時刻を再読み込みしてください');};
    rpg.openSubView('207番台 アイムジュンチャン｜スロット',async(body,refresh)=>{
      box=body;body.textContent='遊技記録を確認中…';core.sfx.init();
      // Same audio context/mixer; no external recording and no new background track.
      core.sfx.stopSceneBgm?.();
      try{
        session=await core.openNormalSlotSession(()=>!disposed&&box?.isConnected);
        if(disposed){session?.close();return;}
        if(!session)throw Error('保存を確認できません');
        body.textContent='';
        const ctx=core.sfx.ctx;if(ctx&&core.sfx.master)foley=globalThis.JunseiNormalSlotFoley.makeFoley(ctx,core.sfx.master,{});
        mounted=globalThis.JunseiNormalSlotUI.mount(body,{
          clockOrigin:session.clockOrigin,getState:session.getState,
          dispatch:async ev=>{const out=await session.dispatch(ev);if(out?.accepted&&!disposed)refresh();return out;},
          isMuted:()=>!core.sfx.canPlay()||document.hidden,
          onFailure:()=>{foley?.stopAll();rpg.showToast('遊技の保存を確認できません。再読み込みしてください');},
          onExit:finish
        },foley);
        session.onDispose(()=>{mounted?.dispose();foley?.stopAll();});
        rpg.setSubViewReturn(exit,'← 精算して街へ戻る');
      }catch(_){cleanup();body.textContent='着席できません。共有保存を確認して再読み込みしてください。';rpg.setSubViewReturn(null);}
    },cleanup,{returnTo:exit,backLabel:'← 精算して街へ戻る'});
  }
  function openSlot(machine = null) {
    if(machine?.no===207){openAimNormalSlot();return;}
    const { core, rpg } = getCtx();
    const s = core.getSave();
    const r = rpg.ensureRpgState(s);
    const floor = ensureParlorFloor(s, r);
    const mach = machine || floor.slot[0];
    const isEv7 = s.day % 10 === 7;
    const setting = Math.max(1, Math.min(6, mach.setting || (isEv7 ? 4 : 1)));
    const settingScale = [1.0, 1.03, 1.07, 1.13, 1.19, 1.27][setting - 1];
    const SYMS = ['7️⃣', '🔔', '🍉', '🍒', '🍇', '👑', '🔨'];
    const NAVIS = ['①左→②中→③右', '①中→②左→③右', '①右→②中→③左'];

    let medals = 0;
    let atLeft = 0;
    let atTotal = 0;
    let gSinceHit = mach.gSinceHit || 0;
    let highLeft = 0;
    let czLeft = 0;       // 3G continuous Gen-san battle countdown
    let czWin = false;
    let czBoss = '黒龍組・鬼瓦';
    let czScenario = null;
    let reviveNext = false; // カンナ祈願・BET復活フラグ！
    let taikankiArmed = false; // ⏱️ 体感器ゴト強制当選フラグ!
    let confiscatedFlag = false;
    let bigCnt = mach.bigCnt || 0, regCnt = mach.regCnt || 0, atCnt = mach.atCnt || 0;
    let netMedals = mach.netMedals || 0;

    let gogoLit = false;
    let gogoRainbow = false;
    let spinning = [false, false, false];
    let stoppedCount = 0;
    let reelPos = [0, 0, 0];
    let reelTarget = [0, 0, 0];
    let reelBounce = [0, 0, 0];
    let sparks = [];
    let pendingOutcome = null;
    let spinRaf = null;
    let disposeSlotShow = () => {};
    let sessionSpins = 0;
    let sessionDeltaYen = 0;

    // Rich visual FX states for 60fps Upper LCD, Character Cut-ins & 3D Drum
    let winFlash = 0;
    let freezeTimer = 0;
    let shakeTimer = 0;
    let hammerSwing = 0;
    let blackoutStep = 0; // 0..3 (1消灯→2消灯→全消灯!)
    let bannerText = '';
    let bannerCol = '#fde047';
    let bannerTimer = 0;
    let naviText = '';
    let lcdTick = 0;
    let cutinTier = 0;    // 0:none 1:blue 2:green 3:red 4:gold 5:rainbow
    let cutinTitle = '';
    let cutinSub = '';
    let slotTopDataOpen = false;
    let slotLineActor = 'jungen';
    let slotLineText = '';
    let slotLineTimer = 0;
    let betInserted = 0; // 0 or 3 (MAX BET LEDs!)
    let sessionInvestYen = 0;
    let lastPayout = 0;
    let displayMedals = 0;
    let sandAnimTimer = null;
    let leverPullTimer = null;
    const safeSfx = (fn) => { try { if (typeof fn === 'function') fn(); } catch (_) {} };

    activeSlotConfiscateHook = () => {
      safeSfx(() => core.sfx.stopSlotStopFoley?.());
      const m = medals + betInserted;
      medals = 0; betInserted = 0; displayMedals = 0;
      confiscatedFlag = true;
      return m;
    };

    const syncMachineData = () => {
      mach.gSinceHit = gSinceHit;
      mach.bigCnt = bigCnt;
      mach.regCnt = regCnt;
      mach.atCnt = atCnt;
      mach.netMedals = netMedals;
      if (Array.isArray(mach.slump) && sessionSpins > 0 && sessionSpins % 5 === 0) {
        mach.slump.push(netMedals);
        if (mach.slump.length > 24) mach.slump.shift();
      }
    };

    rpg.openSubView(`🍒 尾道パーラー ${mach.no}番台 S大工の順源${isEv7 ? ' 🔥7の日' : ''}`, (body, refreshMeta) => {
      const initWallet = core.getSave().walletYen || 0;
      body.innerHTML = `
        <div class="pc-split-layout slot-screen-layout">
          <div class="pc-split-main">
            <div class="slot-cabinet" id="slotCabEl" style="gap:6px;padding:8px;position:relative;overflow:hidden;
              background:linear-gradient(103deg,#17171b,#424245 14%,#17181c 36%,#0a0c10 77%,#2d3034 95%,#12151b);
              border:2px solid #9d8a68;box-shadow:inset 0 1px #f8eac8,inset 0 -2px #504939,0 10px 28px #0008;">
              <!-- 台上部オーバーヘッドデータカウンター (タップで詳細スランプ・履歴展開) -->
              <div id="slotTopDataBar" role="button" tabindex="0" aria-expanded="false" aria-controls="slotTopDataDetail" aria-label="台データの詳細を表示" style="background:linear-gradient(180deg,#0f172a,#050814);border:1.5px solid #736853;border-radius:8px;padding:5px 7px;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,0.5);">
                <div class="slot-top-data-heading" style="display:flex;align-items:center;justify-content:space-between;gap:5px;margin-bottom:3px;">
                  <span style="font-size:9.5px;font-weight:900;color:#fde047;">📊 尾道パーラー ${mach.no}番台｜S大工の順源</span>
                  <span id="slotTopDataCaret" style="font-size:9px;font-weight:900;color:#7dd3fc;">データ詳細 ▼</span>
                </div>
                <div class="slot-top-data-metrics" style="display:grid;grid-template-columns:1.1fr 1.15fr 1fr auto;gap:4px;align-items:center;font-size:9.5px;font-weight:900;text-align:center;">
                  <div style="background:rgba(0,0,0,0.5);border-radius:5px;padding:2px 3px;color:#38bdf8;" id="slotDataG">${gSinceHit}G / 天井777</div>
                  <div style="background:rgba(0,0,0,0.5);border-radius:5px;padding:2px 3px;color:#fda4af;" id="slotDataHit">B:${bigCnt} R:${regCnt} AT:${atCnt}</div>
                  <div style="background:rgba(0,0,0,0.5);border-radius:5px;padding:2px 3px;color:${netMedals >= 0 ? '#5ef29d' : '#fda4af'};" id="slotDataDiff">${netMedals >= 0 ? '+' : ''}${netMedals}枚</div>
                  <canvas id="slotMiniSlump" width="54" height="18" style="border-radius:4px;border:1px solid #334155;background:#040712;display:block;"></canvas>
                </div>
                <div id="slotTopDataDetail" aria-hidden="true" style="display:none;margin-top:6px;padding-top:6px;border-top:1px dashed rgba(148,163,184,0.35);">
                  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-bottom:5px;font-size:9.5px;text-align:center;" id="slotTopDataStats"></div>
                  <canvas id="slotTopSlumpCvs" width="310" height="66" style="width:100%;height:66px;border-radius:6px;border:1px solid #475569;background:#040712;display:block;"></canvas>
                </div>
              </div>

              <!-- 筐体上部ランプバー -->
              <div class="slot-lamp-bar" style="background:#0d0e12;border-color:#57524a;">
                <div class="slot-gogo-lamp" id="slotGogo">🔨 極源!!</div>
                <div style="font-size:10.5px;font-weight:900;color:#ffe285;" id="slotModeTxt">🏮 尾道神社・昼 (46枚貸)</div>
                <div style="font-size:11.5px;font-weight:900;color:#5ef29d;" id="slotMedalTxt">メダル 0枚</div>
              </div>

              <!-- 上部演出LCDモニター -->
              <div style="position:relative;">
                <canvas id="slotLcdCanvas" class="om-sea" width="330" height="98" aria-hidden="true" style="width:100%;height:98px;border-radius:7px;background:#153147 var(--view,none) center 48%/cover;border:2px solid #07070b;box-shadow:0 1px #e1d2a799,0 -1px #594b3e;display:block;"></canvas>
                <div id="slotCutinHost" style="position:absolute;inset:0;pointer-events:none;z-index:20;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:10px;"></div>
              </div>

              <!-- 3D円筒ドラムリール -->
              <canvas id="slot3dCanvas" width="330" height="126" role="img" aria-label="3つの回転リール。回転中はタップで左から順番に停止できます。" aria-describedby="slotMsg" style="width:100%;height:auto!important;aspect-ratio:330/126;min-height:126px;max-height:clamp(196px,25vh,264px);border-radius:7px;background:#07040c;box-shadow:0 -1px #e9d7bb80,0 2px #020306;display:block;cursor:pointer;touch-action:manipulation;"></canvas>

              <!-- 7セグメントLED & BETランプバー -->
              <div class="slot-bet-led-bar">
                <div class="slot-seg-group">
                  <div class="slot-bet-leds">
                    <span style="font-size:8px;font-weight:900;color:#fde047;">BET</span>
                    <span class="slot-bet-led" id="slotBetLed0"></span>
                    <span class="slot-bet-led" id="slotBetLed1"></span>
                    <span class="slot-bet-led" id="slotBetLed2"></span>
                  </div>
                  <div class="slot-seg-box">
                    <span class="slot-seg-lbl">CREDIT</span>
                    <span class="slot-seg-val" id="slotCreditSeg">000</span>
                  </div>
                  <div class="slot-seg-box">
                    <span class="slot-seg-lbl">PAYOUT</span>
                    <span class="slot-seg-val pay" id="slotPaySeg">00</span>
                  </div>
                </div>
                <div id="slotMsg" role="status" aria-live="polite" aria-atomic="true" style="font-size:10px;font-weight:900;text-align:right;color:#fde68a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;">① サンドにお札投入 → ② レバーON!!</div>
              </div>

              <!-- 実機パチスロ筐体操作盤: 左=MAX BET / 中左=赤玉レバー / 右=丸型凹み3連ストップボタン -->
              <div class="slot-hw-deck" id="slotHwDeck">
                <div class="slot-hw-controls">
                  <button class="slot-real-maxbet" id="sMaxBetBtn" type="button" title="MAX BET (3枚投入 / Bキー)">
                    <span class="slot-real-maxbet-cap">
                      <span id="sMaxBetLbl">MAX BET</span>
                      <span style="font-size:8px;opacity:0.9;">3枚投入</span>
                    </span>
                  </button>
                  <button class="slot-real-lever" id="sLeverBtn" type="button" title="スタートレバー (Space / Wキー)">
                    <span class="slot-lever-socket">
                      <span class="slot-lever-stem"></span>
                      <span class="slot-lever-ball"></span>
                    </span>
                    <span class="slot-lever-tag" id="sLeverLbl">レバーON</span>
                  </button>
                  <div class="slot-stop-deck">
                    <button class="slot-stop-btn" id="sStop0" type="button" aria-label="左リールを停止" disabled><span>左</span><small>STOP</small></button>
                    <button class="slot-stop-btn" id="sStop1" type="button" aria-label="中リールを停止" disabled><span>中</span><small>STOP</small></button>
                    <button class="slot-stop-btn" id="sStop2" type="button" aria-label="右リールを停止" disabled><span>右</span><small>STOP</small></button>
                  </div>
                </div>
                <div class="slot-hw-subbar">
                  <button class="slot-auto-btn" id="sFast10Btn" type="button">⚡ 高速10G</button>
                  <button class="mg-btn dark" id="sFloorMoveBtn" type="button" style="padding:6px 4px;font-size:10px;">💺 台移動</button>
                  <button class="mg-btn dark" id="sCashoutBtn" type="button" style="padding:6px 4px;font-size:10px;">🧾 精算退店</button>
                </div>
              </div>
            </div>
          </div>

          <div class="pc-split-side">
            <!-- 尾道パーラー 紙幣識別サンドユニット (お札吸引演出!) -->
            <section class="slot-sand-unit need-cash" id="slotSandUnit" role="group" aria-label="紙幣投入ユニット">
              <div class="sand-head-row">
                <span class="sand-brand-tag"><span class="sand-led-dot"></span>尾道パーラー 紙幣識別サンド (46枚貸)</span>
                <span style="font-size:9px;font-weight:900;color:#64748b;">5.6枚交換</span>
              </div>
              <div class="sand-meters">
                <div class="sand-meter-box">
                  <span class="sand-meter-lbl">財布残高</span>
                  <span class="sand-meter-val" id="sandWalletVal">¥${initWallet.toLocaleString()}</span>
                </div>
                <div class="sand-meter-box">
                  <span class="sand-meter-lbl">本日投資</span>
                  <span class="sand-meter-val invest" id="sandInvestVal">¥0</span>
                </div>
              </div>
              <div class="sand-mouth-stage">
                <div class="sand-slot-bezel">
                  <div class="sand-slot-slit"></div>
                </div>
                <div class="sand-intake-arrows" id="sandArrowTxt">▲ ▲ ▲ 紙幣挿入口 ▲ ▲ ▲</div>
                <div class="sand-status-note" id="sandStatusTxt">¥1,000 / ¥5,000 / ¥10,000 対応</div>
                <div class="sand-bill-chute">
                  <div class="sand-bill-paper yen1k" id="sandBillPaper">
                    <div class="sand-bill-top"><span>日本銀行券</span><span id="sandBillKanji">壱千円</span></div>
                    <div class="sand-bill-main"><span id="sandBillNum">1000</span><span class="sand-bill-serial">JS 777462 A</span></div>
                  </div>
                </div>
                <div class="sand-drain-pop" id="sandDrainPop">-¥1,000</div>
              </div>
              <div class="sand-bill-btns">
                <button class="sand-insert-btn b1k" id="sBuy50Btn" type="button">💴 ¥1,000<small>+46枚貸出</small></button>
                <button class="sand-insert-btn b5k" id="sBuy5kBtn" type="button">💵 ¥5,000<small>+230枚一括</small></button>
                <button class="sand-insert-btn b10k" id="sBuy10kBtn" type="button">💰 ¥10,000<small>+460枚諭吉</small></button>
              </div>
            </section>

            <!-- 操作ガイド & 台パン・ゴト -->
            <div class="mg-card" id="slotRulesCard" style="gap:7px;padding:9px;">
              <div class="pc-hotkey-bar" style="margin-top:0;">
                <span><kbd>B</kbd> MAX BET</span>
                <span><kbd>Space</kbd>/<kbd>W</kbd> レバーON</span>
                <span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 左中右停止</span>
              </div>
              <div class="mg-row2">
                <button class="mg-btn red" id="sDaipanBtn" type="button" style="padding:6px 4px;font-size:10px;">👊 台パン (警戒度UP)</button>
                <button class="mg-btn" id="sTaikankiBtn" type="button" style="padding:6px 4px;font-size:10px;background:linear-gradient(180deg,#7e22ce,#4c1d95);border-color:#e879f9;color:#fff;">⏱️ 体感器ゴト (高リスク)</button>
              </div>
              <div style="font-size:9px;color:#94a3b8;line-height:1.4;text-align:center;">
                尾道パーラー ${mach.no}番台・46枚貸/5.6枚交換｜レバーON一発で自動3枚BET＆回転！リール面タップ停止対応
              </div>
            </div>
          </div>
        </div>
      `;

      const lcdCvs = body.querySelector('#slotLcdCanvas');
      const cvs = body.querySelector('#slot3dCanvas');
      // Use integer film pixels so adjacent bands meet even on fractional DPR displays.
      const scale = Math.min(3, Math.max(2, Math.ceil(cvs.clientWidth * (window.devicePixelRatio || 1) / 330)));
      for (const el of [lcdCvs, cvs]) {
        el.width *= scale; el.height *= scale;
        el.getContext('2d').scale(scale, scale);
      }
      const lc = lcdCvs.getContext('2d');
      const shrine = createSlotShrine(scale);
      const drums = createSlotDrums(cvs, SYMS, scale);
      const harborAtlas=prepareSlotHarborAtlas();
      let harborPhase=null,harborAt=0,harborFit=false;
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const quietSlot = () => motion.matches || core.getSave().settings?.flashLevel === 'mild';
      const cutinHost = body.querySelector('#slotCutinHost');

      // The scene is subordinate to the cabinet: it only paints the upper LCD,
      // and never owns an input, result, payout, or lock on the next game.
      const showApi = window.__JUN_CABINET_SHOW;
      const caption = document.createElement('div');
      caption.dataset.slotShow = '';
      caption.hidden = true;
      caption.style.cssText='position:absolute;inset:auto 3px 3px;min-width:0;padding:3px 6px;background:linear-gradient(90deg,#100f15ed,#1c131be8);border:1px solid #e7b961;border-radius:5px;box-shadow:0 1px 3px #000b;display:none;align-items:center;gap:5px;';
      const tag=document.createElement('strong'),copy=document.createElement('span');
      tag.style.cssText='flex:0 0 auto;font:800 9px/1.24 system-ui;padding:3px 5px;border:1px solid currentColor;border-radius:3px;white-space:nowrap';
      copy.style.cssText='min-width:0;color:#fff4e8;font:700 clamp(10px,2.9vw,13px)/1.26 system-ui;overflow-wrap:anywhere;text-shadow:0 1px 2px #000';
      caption.append(tag,copy);
      const voiceApi=window.__JUN_REVEAL_VOICE || window.__JUN_CABINET_VOICE;
      let player=null,showGeneration=0,voice=null,voiceTail=0,lastScene=null,voiceCue=0;
      let spokenCaption='',spokenActor='',spokenVoice='';
      let stageWidth=330;
      const fitStage=()=>{
        const {clientWidth:w,clientHeight:h}=lcdCvs;
        if(w>0&&h>0)stageWidth=98*w/h;
      };
      fitStage();
      const lcdSize=showApi&&typeof ResizeObserver==='function'?new ResizeObserver(fitStage):null;
      lcdSize?.observe(lcdCvs);
      const hideCaption=()=>{caption.hidden=true;caption.style.display='none';};
      const clearShow=()=>{
        player?.cancel?.();
        voiceCue++;
        voice?.stop?.();
        spokenCaption=spokenActor=spokenVoice='';voiceTail=0;lastScene=null;
        hideCaption();
      };
      try {
        voice=voiceApi?.create?.({core});
        player=showApi?.createPlayer?.(event=>{
          if(event?.voice&&!document.hidden&&!quietSlot()){
            spokenCaption=voiceApi?.line?.(event.actor,event.voice)||'';
            spokenActor=event.actor;spokenVoice=event.voice;
            const duration=voiceApi?.duration?.(event.actor,event.voice)||0;
            voiceTail=spokenCaption?duration+.18:0;
            const cue=++voiceCue;
            // Count from actual audio start if a slower device must decode.
            void voice?.play?.(event.actor,event.voice)?.then?.(started=>{
              if(started&&cue===voiceCue)voiceTail=Math.max(voiceTail,duration+.12);
            })?.catch?.(()=>{});
          }
        });
      } catch (_) {}
      const beginShow=(stage,data,fast=false)=>{
        if(!player||document.hidden)return false;
        try {
          clearShow();
          const options={machine:'slot',stage,sequence:++showGeneration,quiet:quietSlot(),fast};
          if(stage==='signal')options.cue=data;
          else options.outcome=data;
          const plan=showApi.plan(options);
          if(!plan)return false;
          clearTimeout(_slotCutinTimer);
          cutinHost.replaceChildren(caption);
          player.play(plan);
          return true;
        } catch (_) {
          hideCaption();
          return false;
        }
      };
      const showColors={normal:'#bde7ed',red:'#ff988c',gold:'#fadb8c',crest:'#fff1ae'};
      const renderShow=(dt,quiet)=>{
        if(!player||document.hidden)return;
        let scene;
        try {
          if(quiet&&(player.snapshot()?.quiet===false||voiceTail>0)){clearShow();return;}
          voiceTail=Math.max(0,voiceTail-dt);
          if(!voiceTail)spokenCaption=spokenActor=spokenVoice='';
          player.tick(dt*1000);
          scene=player.snapshot();
          if(scene)lastScene=scene;
          // Hold the final still and matching line if the performer is
          // speaking after the quick mechanical cut. Any new input can
          // replace it; this is not a second timer on the game or a lock.
          if(!scene&&voiceTail>0&&lastScene){
            const actor=spokenActor||lastScene.actor;
            const swapped=lastScene.screenRight && actor===lastScene.opponent;
            scene={...lastScene,actor,opponent:swapped?lastScene.actor:lastScene.opponent,progress:1,motion:'still'};
          }
          if(!scene?.actor||!scene.tier){
            if(!caption.hidden)clearShow();
            return;
          }
        } catch (_){hideCaption();return;}
        const mark=[scene.mark,scene.label].filter(Boolean).join(' ')||'尾道祭り';
        const tier=scene.tier, color=showColors[tier]||showColors.normal;
        if(caption.dataset.tier!==tier){
          caption.dataset.tier=tier;
          tag.style.color=color;copy.style.color=color;caption.style.borderColor=color;
        }
        if(caption.dataset.beat!==scene.beat)caption.dataset.beat=scene.beat;
        if(caption.dataset.story!==scene.story)caption.dataset.story=scene.story;
        if(caption.dataset.stage!==scene.stage)caption.dataset.stage=scene.stage;
        if(caption.dataset.slotShow!==scene.id)caption.dataset.slotShow=scene.id;
        if(tag.textContent!==mark)tag.textContent=mark;
        const performer=window.__JUN_SHOW_CAST?.cast?.[spokenActor]?.name;
        const heard=spokenCaption && performer ? performer+'｜'+spokenCaption : spokenCaption;
        const text=heard||scene.text||scene.label||'';
        if(copy.textContent!==text)copy.textContent=text;
        caption.hidden=false;
        caption.style.display='flex';
        const art=window.__JUN_SHOW_CAST;
        if(art?.draw){
          lc.save();
          try{
            // The legacy LCD scales independently by axis on desktop. Draw
            // the cinematic in screen-aspect units so faces keep their shape.
            lc.scale(330/stageWidth,1);
            art.draw(lc,{x:0,y:0,w:stageWidth,h:98,actor:scene.actor,opponent:scene.opponent,screenRight:scene.screenRight,
              tier,beat:scene.beat,progress:quiet?0:(scene.progress||0),story:scene.story,
              reduced:quiet||scene.quiet,variant:'slot',motion:scene.motion,gimmick:scene.gimmick,
              beatElapsed:scene.beatElapsed,voice:spokenActor===scene.actor?spokenVoice:null,mouth:!quiet&&!scene.quiet?(voice?.mouth?.(scene.actor)||0):0});
          }catch(_){}
          finally{lc.restore();}
        }
        return scene;
      };
      const onShowVisibility=()=>{if(document.hidden){clearShow();harborPhase=null;}};
      if(player)document.addEventListener('visibilitychange',onShowVisibility);
      disposeSlotShow=()=>{
        document.removeEventListener('visibilitychange',onShowVisibility);
        lcdSize?.disconnect();
        clearTimeout(_slotCutinTimer);
        clearShow();
        voice?.dispose?.();
      };

      const triggerBanner = (txt, col = '#fde047', dur = 1.6) => {
        bannerText = txt; bannerCol = col; bannerTimer = dur;
      };

      const slotSay = (charId, lineKey, fallback = '', dur = 2.0) => {
        const GS = window.__JUN_GENSAN;
        const ch = GS && GS.CHARS[charId];
        slotLineActor = charId;
        slotLineText = (ch && ch.lines[lineKey]) || fallback;
        slotLineTimer = dur;
      };

      let _slotCutinTimer = null;
      const triggerSlotCharCutin = (charId, mainText, subText = '', styleClass = 'cutin-gold', durMs = 1550, mood = 'fire', badge = '') => {
        const GS = window.__JUN_GENSAN;
        if (!cutinHost || !GS) return;
        clearTimeout(_slotCutinTimer);
        cutinHost.innerHTML = '';
        const el = document.createElement('div');
        el.className = `cutin-banner ${styleClass}`;
        el.style.padding = '5px 8px';
        el.style.width = '100%';
        el.style.animationDuration = `${Math.max(1.1, durMs / 1000)}s`;
        if (quietSlot()) Object.assign(el.style, { animation:'none', transform:'none', opacity:'1' });
        el.innerHTML = GS.buildCutinHTML({ charId, mainText, subText, mood, badge });
        cutinHost.appendChild(el);
        _slotCutinTimer = setTimeout(() => { if (cutinHost) cutinHost.innerHTML = ''; }, durMs + 150);
      };

      const renderSlotTopData = () => {
        const mini = document.getElementById('slotMiniSlump');
        if (mini && Array.isArray(mach.slump)) drawSlumpSparkline(mini, mach.slump, false);
        const detail = document.getElementById('slotTopDataDetail');
        const caret = document.getElementById('slotTopDataCaret');
        const dataToggle = document.getElementById('slotTopDataBar');
        if (detail) {
          detail.style.display = slotTopDataOpen ? 'block' : 'none';
          detail.setAttribute('aria-hidden', String(!slotTopDataOpen));
        }
        if (dataToggle) dataToggle.setAttribute('aria-expanded', String(slotTopDataOpen));
        if (caret) caret.textContent = slotTopDataOpen ? '閉じる ▲' : 'データ詳細 ▼';
        if (!slotTopDataOpen) return;
        const statsEl = document.getElementById('slotTopDataStats');
        const totalG = mach.totalG || 0;
        const totalHits = bigCnt + regCnt + atCnt;
        const comb = totalHits > 0 ? `1/${Math.round(totalG / totalHits)}` : '---';
        const prev0 = Array.isArray(mach.prevDiff) ? mach.prevDiff[0] : 0;
        const prev1 = Array.isArray(mach.prevDiff) ? mach.prevDiff[1] : 0;
        if (statsEl) {
          statsEl.innerHTML = `
            <div style="background:rgba(255,255,255,0.06);border-radius:6px;padding:3px;"><div style="color:#94a3b8;font-size:8px;">総ゲーム数</div><div style="color:#fff;font-weight:900;">${totalG}G</div></div>
            <div style="background:rgba(255,255,255,0.06);border-radius:6px;padding:3px;"><div style="color:#94a3b8;font-size:8px;">合算確率</div><div style="color:#fde047;font-weight:900;">${comb}</div></div>
            <div style="background:rgba(255,255,255,0.06);border-radius:6px;padding:3px;"><div style="color:#94a3b8;font-size:8px;">昨日 / 一昨日</div><div style="color:#cbd5e1;font-weight:900;font-size:8.5px;">${prev0 >= 0 ? '+' : ''}${prev0} / ${prev1 >= 0 ? '+' : ''}${prev1}</div></div>
          `;
        }
        const bigCvs = document.getElementById('slotTopSlumpCvs');
        if (bigCvs && Array.isArray(mach.slump)) drawSlumpSparkline(bigCvs, mach.slump, true);
      };

      const topBarEl = body.querySelector('#slotTopDataBar');
      if (topBarEl) {
        const toggleSlotTop = () => { slotTopDataOpen = !slotTopDataOpen; renderSlotTopData(); };
        topBarEl.addEventListener('click', toggleSlotTop);
        topBarEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSlotTop(); } });
      }

      const updateSlotButtons = () => {
        const gEl = document.getElementById('slotDataG');
        const hEl = document.getElementById('slotDataHit');
        const dEl = document.getElementById('slotDataDiff');
        if (gEl) gEl.textContent = atLeft > 0 ? `超源AT 残${atLeft}G` : `${gSinceHit}G / 天井777`;
        if (hEl) hEl.textContent = `B:${bigCnt} R:${regCnt} AT:${atCnt}`;
        if (dEl) {
          dEl.textContent = `${netMedals >= 0 ? '+' : ''}${netMedals}枚`;
          dEl.style.color = netMedals >= 0 ? '#5ef29d' : '#fda4af';
        }
        renderSlotTopData();
        const shownM = Math.round(displayMedals);
        const mEl = document.getElementById('slotMedalTxt');
        if (mEl) mEl.textContent = `メダル ${shownM}枚`;
        const credEl = document.getElementById('slotCreditSeg');
        if (credEl) credEl.textContent = String(Math.min(999, Math.max(0, shownM))).padStart(3, '0');
        const payEl = document.getElementById('slotPaySeg');
        if (payEl) payEl.textContent = String(Math.min(999, Math.max(0, lastPayout))).padStart(2, '0');
        const hwDeck = document.getElementById('slotHwDeck');
        if (hwDeck) hwDeck.classList.toggle('at-hot', atLeft > 0 || gogoLit);
        const stageLabel = atLeft > 0
          ? `🔥 超源RUSH 残${atLeft}G (+${atTotal}枚)`
          : czLeft > 0
            ? `⚔️ ${czScenario ? czScenario.act : '鬼瓦決戦'} 残${czLeft}G`
            : highLeft > 0
              ? `🏮 尾道祭り・高確`
              : taikankiArmed
                ? `⏱️ 体感器同期中!!`
                : `🏮 尾道神社・昼 (46枚貸)`;
        const modeEl = document.getElementById('slotModeTxt');
        if (modeEl) modeEl.textContent = stageLabel;
        const gogoEl = document.getElementById('slotGogo');
        if (gogoEl) {
          gogoEl.classList.toggle('lit', gogoLit);
          gogoEl.style.background = gogoLit && gogoRainbow
            ? 'linear-gradient(90deg,#ef4444,#facc15,#22c55e,#38bdf8,#a855f7)'
            : '';
        }
        const isSpinning = spinning.some(Boolean);
        // Mirror only the order already shown on the LCD. A wrong-order
        // press still works; neither the input handler nor the draw is gated.
        const positions = '左中右';
        const guide = isSpinning && naviText ? naviText.match(/[左中右]/g) : null;
        const next = guide?.find(pos => spinning[positions.indexOf(pos)]);
        for (let i = 0; i < 3; i++) {
          const btn = document.getElementById(`sStop${i}`);
          if (btn) {
            btn.disabled = !spinning[i];
            if (spinning[i]) btn.classList.remove('plunger-return');
            const pos = positions[i];
            if (guide) {
              const rank = guide.indexOf(pos) + 1;
              const state = !spinning[i] ? 'done' : pos === next ? 'next' : 'wait';
              const mark = rank + '-' + state;
              if (btn.dataset.navStep !== mark) {
                btn.dataset.navStep = mark;
                btn.dataset.navState = state;
                btn.firstElementChild.textContent = String(rank);
                btn.lastElementChild.textContent = state === 'next' ? '次・' + pos : state === 'done' ? '済・' + pos : pos;
                btn.setAttribute('aria-label', pos+'リールを停止、押し順'+rank+'番'+(state==='next'?'、次に押す':state==='done'?'、停止済み':''));
              }
            } else if (btn.hasAttribute('data-nav-step')) {
              delete btn.dataset.navStep; delete btn.dataset.navState;
              btn.firstElementChild.textContent = pos;
              btn.lastElementChild.textContent = 'STOP';
              btn.setAttribute('aria-label', pos+'リールを停止');
            }
          }
          const led = document.getElementById(`slotBetLed${i}`);
          if (led) led.classList.toggle('on', betInserted > i || isSpinning);
        }
        const mb = document.getElementById('sMaxBetBtn');
        const mbLbl = document.getElementById('sMaxBetLbl');
        if (mb) {
          mb.disabled = isSpinning;
          mb.classList.toggle('bet-lit', betInserted >= 3);
          mb.classList.toggle('ready-pulse', !isSpinning && betInserted < 3 && medals >= 3);
        }
        if (mbLbl) mbLbl.textContent = betInserted >= 3 ? 'BET OK' : 'MAX BET';
        const lb = document.getElementById('sLeverBtn');
        const lbLbl = document.getElementById('sLeverLbl');
        const fb = document.getElementById('sFast10Btn');
        if (lb) {
          lb.disabled = isSpinning;
          lb.classList.toggle('armed', !isSpinning && (betInserted >= 3 || medals >= 3));
        }
        if (lbLbl) lbLbl.textContent = isSpinning ? '回転中…' : (betInserted >= 3 ? 'レバーON!!' : (medals >= 3 ? 'BET&レバー' : 'お札投入'));
        if (fb) fb.disabled = isSpinning;
        // Update Sand Bill-Acceptor meters
        const curSave = core.getSave();
        const swEl = document.getElementById('sandWalletVal');
        const siEl = document.getElementById('sandInvestVal');
        const sandEl = document.getElementById('slotSandUnit');
        if (swEl) swEl.textContent = `¥${(curSave.walletYen || 0).toLocaleString()}`;
        if (siEl) {
          siEl.textContent = sessionInvestYen > 0 ? `-¥${sessionInvestYen.toLocaleString()}` : '¥0';
          siEl.classList.toggle('heavy', sessionInvestYen >= 5000);
        }
        if (sandEl) sandEl.classList.toggle('need-cash', !isSpinning && betInserted < 3 && medals < 3);
        refreshMeta();
      };

      const spawnSparks = (rx, col, cnt = 14) => {
        for (let k = 0; k < cnt; k++) {
          const a = Math.random() * Math.PI * 2, sp = 45 + Math.random() * 145;
          sparks.push({ x: rx, y: 63, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col, life: 0.45 });
        }
      };

      // Strictly calibrated 96.5% Setting-1 up to ~111% Setting-6 outcome table!
      const rollOutcome = () => {
        const roll = Math.random();
        // ⏱️ 体感器ゴト強制当選!!
        if (taikankiArmed) {
          taikankiArmed = false;
          if (Math.random() < 0.55) {
            return {
              type: 'BIG', syms: [0, 0, 0], pay: 195, atAdd: 45, gogoMode: 'rainbow',
              tell: 'vibe', blackout: 3, cutin: 5, cutinChar: 'jungen',
              cTitle: '⏱️ 体感器ゴト直撃!! 極源BIG+AT!!',
              cSub: '乱数ピンポイント抜き成功!! +195枚 & 超源RUSH 45G!!',
              msg: '⏱️🌈 体感器ゴト直撃!! 777 極源BIG + 超源RUSH 45G強制当選!!'
            };
          }
        }

        // AT『超源RUSH』中 (純増約2.5枚/G)
        if (atLeft > 0) {
          const atBellP = 0.505;
          const atRepP = 0.137;
          const atRareP = 0.027;
          const atBigP = (1 / 320) * settingScale;
          const atGodP = 1 / 8192;
          if (roll < atGodP) {
            return {
              type: 'GOD', syms: [5, 5, 5], pay: 120, atAdd: 100, gogoMode: 'rainbow',
              tell: 'freeze', blackout: 3, cutin: 5, cutinChar: 'genzo',
              cTitle: '👑 極源炎舞フリーズ 1/8192 👑', cSub: '師匠・源蔵降臨!! +120枚 & 超源RUSH +100G!!',
              msg: '⚡👑 AT中 師匠・源蔵『極源炎舞フリーズ』!! +120枚＆+100G!!'
            };
          }
          if (roll < atGodP + atBigP) {
            return {
              type: 'BIG', syms: [0, 0, 0], pay: 180, atAdd: 18, gogoMode: 'pre',
              tell: 'vibe', blackout: 2, cutin: 4, cutinChar: 'jungen',
              cTitle: '🎉 AT中 極源BIG BONUS!!', cSub: '+180枚 & 超源RUSH +18G上乗せ!!',
              msg: '🎉 AT中 777 極源BIG!! +180枚＆超源RUSH +18G!!'
            };
          }
          if (roll < atGodP + atBigP + atBellP) {
            const nav = NAVIS[Math.floor(Math.random() * NAVIS.length)];
            return {
              type: 'AT_BELL', syms: [1, 1, 1], pay: 10, atAdd: 0, gogoMode: 'none',
              tell: 'navi', navi: nav, blackout: 0, cutin: 0,
              msg: `🔔 押し順ナビ [${nav}] ベル揃い +10枚!!`
            };
          }
          if (roll < atGodP + atBigP + atBellP + atRepP) {
            return {
              type: 'REPLAY', syms: [4, 4, 4], pay: 3, atAdd: 0, gogoMode: 'none',
              tell: 'normal', blackout: 0, cutin: 0, msg: '🍇 ATリプレイ (+3枚)'
            };
          }
          if (roll < atGodP + atBigP + atBellP + atRepP + atRareP) {
            const up = Math.random();
            const addG = up < 0.035 ? 50 : up < 0.15 ? 20 : up < 0.44 ? 10 : 0;
            return {
              type: 'AT_RARE', syms: [3, 2, 4], pay: 2, atAdd: addG, gogoMode: 'none',
              tell: addG >= 20 ? 'vibe' : 'notice', blackout: addG > 0 ? 2 : 1,
              cutin: addG >= 50 ? 5 : addG >= 20 ? 4 : addG > 0 ? 3 : 2,
              cutinChar: addG >= 50 ? 'genzo' : addG >= 20 ? 'jungen' : 'kanna',
              cTitle: addG > 0 ? `🔨 極源ハンマー上乗せ +${addG}G!!` : '🍒 レア役!!',
              cSub: addG >= 50 ? '師匠・源蔵「極源炎舞の真髄を見よ!!」' : addG > 0 ? '棟梁・順源「まだまだ叩き込むぜ!!」' : '上乗せ抽選中…',
              msg: addG > 0 ? `🔨 極源ハンマー上乗せ!! 超源RUSH +${addG}G!!` : '🍒 AT中レア役 (+2枚)'
            };
          }
          const a = 2, b = 4, ci = 6;
          return {
            type: 'MISS', syms: [a, b, ci], pay: 0, atAdd: 0, gogoMode: 'none',
            tell: 'normal', blackout: 0, cutin: 0, msg: `🔥 超源RUSH消化中… (残${Math.max(0, atLeft - 1)}G)`
          };
        }

        // 通常時 (gSinceHitカウント＆天井777G＆鬼瓦決戦シナリオ解決!)
        const nextG = gSinceHit + 1;
        if (reviveNext) {
          reviveNext = false;
          return {
            type: 'AT_WIN', syms: [0, 0, 0], pay: 3, atAdd: 45, gogoMode: 'rainbow',
            tell: 'vibe', blackout: 3, cutin: 5, cutinChar: 'kanna',
            cTitle: '🌸 カンナの祈り・復活逆転!!', cSub: '「まだ終わってないよ順源さん!!」超源RUSH 45G確定!!',
            msg: '🌸💥 BET復活逆転!! カンナの祈り → AT『超源RUSH』45G突入!!'
          };
        }
        if (nextG >= 777) {
          return {
            type: 'AT_WIN', syms: [0, 0, 0], pay: 3, atAdd: 45, gogoMode: 'rainbow',
            tell: 'vibe', blackout: 3, cutin: 4, cutinChar: 'genzo',
            cTitle: '⛓️ 天井777G到達・極源解放!!', cSub: '救済AT『超源RUSH』45G確定!!',
            msg: '⛓️ 天井777G到達!! AT『超源RUSH』45G突入!!'
          };
        }
        if (czLeft > 0) {
          const isFinal = czLeft === 1;
          const scTitle = czScenario ? `${czScenario.act}「${czScenario.title}」` : `VS ${czBoss}`;
          if (isFinal) {
            if (czWin) {
              if (Math.random() < 0.25) {
                reviveNext = true;
                return {
                  type: 'CZ_FAKE_LOSE', syms: [6, 3, 6], pay: 0, atAdd: 0, gogoMode: 'none',
                  tell: 'notice', blackout: 1, cutin: 3, cutinChar: 'onigawara',
                  cTitle: `💥 ${czBoss}の鉄球直撃…!?`, cSub: '次レバーを叩け…カンナの声が聞こえる…',
                  msg: `💥 ${czBoss}の鉄球が振り下ろされた… もうダメか…？`
                };
              }
              return {
                type: 'AT_WIN', syms: [0, 0, 0], pay: 3, atAdd: 45, gogoMode: 'after',
                tell: 'vibe', blackout: 3, cutin: 4, cutinChar: 'jungen',
                cTitle: `🔨 ${czBoss} 完全粉砕!!`, cSub: `${scTitle} 勝利 → 超源RUSH 45G突入!!`,
                msg: `🔨 連続演出勝利!! ${czBoss}を撃破 → 超源RUSH 45G突入!!`
              };
            }
            return {
              type: 'CZ_LOSE', syms: [6, 4, 6], pay: 0, atAdd: 0, gogoMode: 'none',
              tell: 'normal', blackout: 0, cutin: 1, cutinChar: 'onigawara',
              cTitle: `💨 ${czBoss}に阻まれた…`, cSub: '尾道神社ステージへ戻る…',
              msg: `💨 決戦失敗… 鬼瓦「ちっぽけな木槌で俺の重機が止められるかよ!!」`
            };
          }
          const tier = czWin ? (Math.random() < 0.65 ? 3 : 2) : (Math.random() < 0.25 ? 3 : 1);
          return {
            type: 'CZ_STEP', syms: [2, 6, 4], pay: 0, atAdd: 0, gogoMode: 'none',
            tell: tier >= 3 ? 'notice' : 'normal', blackout: tier >= 3 ? 2 : 0,
            cutin: tier, cutinChar: tier >= 3 ? 'kanna' : 'dan',
            cTitle: `⚔️ ${scTitle} (残${czLeft - 1}G)`,
            cSub: tier >= 3 ? '🌸 カンナ応援赤カットイン!! 期待度急上昇!!' : '弟弟子・弾「棟梁、俺も加勢するぜ!!」',
            msg: tier >= 3 ? `🌸 カンナ赤カットイン発生!! 勝利期待度急上昇!!` : `⚔️ ${scTitle} 激闘中… (残${czLeft - 1}G)`
          };
        }

        const godP = (1 / 8192) * (setting >= 5 ? 1.15 : 1.0);
        const bigP = (1 / 365) * settingScale;
        const regP = (1 / 445) * settingScale;
        const bellP = 1 / 7.85;
        const repP = 1 / 7.3;
        const wCherP = 1 / 83;
        const suikaP = 1 / 96;
        const sRareP = 1 / 255;

        if (roll < godP) {
          return {
            type: 'GOD', syms: [5, 5, 5], pay: 120, atAdd: 100, gogoMode: 'rainbow',
            tell: 'freeze', blackout: 3, cutin: 5, cutinChar: 'genzo',
            cTitle: '👑 極源炎舞フリーズ 1/8192 👑', cSub: '師匠・源蔵降臨!! +120枚 & 超源RUSH 100G!!',
            msg: '⚡👑 師匠・源蔵『極源炎舞フリーズ』(1/8192)!! +120枚＆超源RUSH 100G!!'
          };
        }
        if (roll < godP + bigP) {
          const hitAt = Math.random() < (0.35 + (setting - 1) * 0.025);
          const tellPick = Math.random();
          const tell = tellPick < 0.22 ? 'silent' : tellPick < 0.50 ? 'delay' : tellPick < 0.78 ? 'vibe' : 'normal';
          const gogoMode = tellPick < 0.35 ? 'pre' : 'after';
          return {
            type: 'BIG', syms: [0, 0, 0], pay: 195, atAdd: hitAt ? 42 : 0, gogoMode,
            tell, blackout: 3, cutin: hitAt ? 5 : 4, cutinChar: hitAt ? 'jungen' : 'kanna',
            cTitle: hitAt ? '🌈 777 極源BIG + 超源RUSH!!' : '🔨 777 極源BIG BONUS!!',
            cSub: hitAt ? '棟梁・順源「これぞ大工の意地だぜ!!」+195枚 & AT42G' : '+195枚獲得!!',
            msg: hitAt ? '🌈 777 極源BIG!! +195枚＆AT『超源RUSH』42G!!' : '🔨 777 極源BIG BONUS!! +195枚獲得!!'
          };
        }
        if (roll < godP + bigP + regP) {
          const hitAt = Math.random() < (0.10 + (setting - 1) * 0.02);
          const gogoMode = Math.random() < 0.4 ? 'pre' : 'after';
          return {
            type: 'REG', syms: [0, 0, 6], pay: 68, atAdd: hitAt ? 32 : 0, gogoMode,
            tell: Math.random() < 0.3 ? 'delay' : 'normal', blackout: 2, cutin: hitAt ? 4 : 3, cutinChar: hitAt ? 'jungen' : 'dan',
            cTitle: hitAt ? '⚡ 棟梁BONUS昇格!! 超源RUSH!!' : '🔨 棟梁REG BONUS',
            cSub: hitAt ? '+68枚 & 奇跡の超源RUSH 32G昇格!!' : '+68枚獲得',
            msg: hitAt ? '⚡ 棟梁REGから奇跡の超源RUSH昇格!! +68枚＆AT32G!!' : '🔨 棟梁REG BONUS +68枚'
          };
        }
        if (roll < godP + bigP + regP + bellP) {
          return { type: 'BELL', syms: [1, 1, 1], pay: 8, atAdd: 0, gogoMode: 'none', tell: 'normal', blackout: 0, cutin: 0, msg: '🔔 ベル揃い +8枚' };
        }
        if (roll < godP + bigP + regP + bellP + repP) {
          return { type: 'REPLAY', syms: [4, 4, 4], pay: 3, atAdd: 0, gogoMode: 'none', tell: 'normal', blackout: 0, cutin: 0, msg: '🍇 リプレイ (+3枚)' };
        }
        if (roll < godP + bigP + regP + bellP + repP + wCherP) {
          const goHigh = Math.random() < 0.37;
          const startCz = Math.random() < (highLeft > 0 ? 0.17 : 0.055);
          return {
            type: 'CHERRY', syms: [3, 2, 4], pay: 2, atAdd: 0, gogoMode: 'none',
            tell: startCz ? 'delay' : 'notice', blackout: 1, cutin: startCz ? 3 : 2, cutinChar: startCz ? 'onigawara' : 'dan',
            cTitle: '🍒 弱チェリー!!', cSub: startCz ? '⚔️ 黒龍組・鬼瓦 襲来!! 決戦へ!!' : goHigh ? '🏮 祭り高確ステージ移行チャンス!' : '+2枚',
            goHigh: goHigh ? 20 : 0, startCz, czWin: startCz && Math.random() < (0.39 + (setting - 1) * 0.03),
            msg: startCz ? '🍒 チェリーから黒龍組・鬼瓦 決戦バトル発展!!' : '🍒 弱チェリー (+2枚)'
          };
        }
        if (roll < godP + bigP + regP + bellP + repP + wCherP + suikaP) {
          const startCz = Math.random() < 0.095;
          return {
            type: 'SUIKA', syms: [2, 2, 2], pay: 4, atAdd: 0, gogoMode: 'none',
            tell: 'notice', blackout: 2, cutin: 2, cutinChar: 'kanna',
            cTitle: '🍉 スイカ揃い!!', cSub: '🏮 尾道・祭り高確ステージ移行!!',
            goHigh: 25, startCz, czWin: startCz && Math.random() < (0.32 + (setting - 1) * 0.03),
            msg: startCz ? '🍉 スイカから黒龍組・鬼瓦 決戦発展!!' : '🍉 スイカ揃い +4枚 → 祭り高確へ!'
          };
        }
        if (roll < godP + bigP + regP + bellP + repP + wCherP + suikaP + sRareP) {
          const win = Math.random() < (highLeft > 0 ? (0.52 + (setting - 1) * 0.025) : (0.31 + (setting - 1) * 0.025));
          return {
            type: 'STRONG_RARE', syms: [3, 3, 5], pay: 2, atAdd: 0, gogoMode: 'none',
            tell: 'vibe', blackout: 3, cutin: 3, cutinChar: 'jungen',
            cTitle: '🔥 強チェリー／極源チャンス目!!', cSub: '⚔️ 激アツ鬼瓦決戦シナリオへ突入!!',
            goHigh: 25, startCz: true, czWin: win,
            msg: '🔥 激アツ強レア役!! 棟梁・順源 VS 黒龍組・鬼瓦 決戦突入!!'
          };
        }
        const a = Math.floor(Math.random() * 5) + 1;
        const b = (a + 1 + Math.floor(Math.random() * 3)) % SYMS.length;
        const cIdx = (b + 1 + Math.floor(Math.random() * 3)) % SYMS.length;
        const fakeBlackout = Math.random() < 0.08 ? 1 : 0;
        return {
          type: 'MISS', syms: [a, b, cIdx], pay: 0, atAdd: 0, gogoMode: 'none',
          tell: 'normal', blackout: fakeBlackout, cutin: 0,
          msg: highLeft > 0 ? '🏮 尾道祭り・高確滞在… (レア役で鬼瓦決戦!!)' : 'ハズレ…'
        };
      };

      const applyOutcomeState = (o, silentFast = false) => {
        const GS = window.__JUN_GENSAN;
        medals += o.pay;
        netMedals += o.pay - 3;
        mach.totalG = (mach.totalG || 0) + 1;
        if (atLeft > 0) {
          atTotal += o.pay;
          atLeft = Math.max(0, atLeft - 1);
        } else {
          gSinceHit += 1;
          if (highLeft > 0) highLeft -= 1;
          if (czLeft > 0) czLeft -= 1;
        }

        if (o.goHigh) highLeft = Math.max(highLeft, o.goHigh);
        if (o.startCz && atLeft === 0 && czLeft === 0) {
          czLeft = 3; czWin = !!o.czWin;
          czScenario = GS ? GS.pickScenario(o.type === 'STRONG_RARE') : { act: '第壱幕', title: '尾道神社・祭り防衛戦' };
          czBoss = Math.random() < 0.55 ? '黒龍組・鬼瓦' : '黒龍組・鉄球クレーン';
          if (!silentFast) {
            if (core.sfx.gensanHyoshigi) core.sfx.gensanHyoshigi();
            triggerSlotCharCutin('onigawara', `⚔️ ${czScenario.act}「${czScenario.title}」`, '鬼瓦「尾道の祭りも商店街も更地にしてやるぜ!!」', 'cutin-sakibare', 1500, 'normal', czScenario.act);
            slotSay('onigawara', 'ready', '', 2.4);
          }
        }
        if (o.type === 'GOD') { gSinceHit = 0; bigCnt++; atCnt++; atTotal = 0; czLeft = 0; }
        else if (o.type === 'BIG') { gSinceHit = 0; bigCnt++; czLeft = 0; if (o.atAdd > 0) { atCnt++; if (atLeft === 0) atTotal = 0; } }
        else if (o.type === 'REG') { gSinceHit = 0; regCnt++; czLeft = 0; if (o.atAdd > 0) { atCnt++; if (atLeft === 0) atTotal = 0; } }
        else if (o.type === 'AT_WIN') { gSinceHit = 0; atCnt++; atTotal = 0; czLeft = 0; }
        if (o.atAdd > 0) atLeft += o.atAdd;

        if (!silentFast) {
          try {
            if (o.gogoMode === 'after' || o.gogoMode === 'rainbow') {
              gogoLit = true; gogoRainbow = o.gogoMode === 'rainbow';
              if (core.sfx.slotPeka) core.sfx.slotPeka(gogoRainbow); else core.sfx.sakibare();
            }
            const msgEl = document.getElementById('slotMsg');
            if (msgEl) msgEl.textContent = o.msg;
            if (o.type === 'GOD') {
              winFlash = 1.0; freezeTimer = 2.0; shakeTimer = 0.75; hammerSwing = 1;
              if (core.sfx.slotFreeze) core.sfx.slotFreeze(); else core.sfx.jackpotFanfare();
              if (core.sfx.gensanEnbu) setTimeout(() => safeSfx(() => core.sfx.gensanEnbu()), 550);
              triggerSlotCharCutin('genzo', '👑 極源炎舞フリーズ 1/8192 👑', '師匠・源蔵「黄金の一撃、今ここに!!」+120枚＆+100G', 'cutin-rainbow', 2400, 'rainbow', '極源');
              slotSay('genzo', 'freeze', '', 3.0);
              core.shiftPsyche(18, 18); spawnSparks(165, '#ffd24c', 45);
            } else if (o.type === 'BIG' || o.type === 'AT_WIN') {
              winFlash = 1.0; shakeTimer = 0.45; hammerSwing = 1;
              core.sfx.jackpotFanfare();
              if (core.sfx.gensanHammer) core.sfx.gensanHammer(true);
              core.shiftPsyche(10, 12);
              const ch = o.cutinChar || 'jungen';
              triggerSlotCharCutin(ch, o.cTitle || '🔨 極源BIG BONUS!!', o.cSub || '超源RUSH突入!!', o.atAdd > 0 ? 'cutin-rainbow' : 'cutin-gold', 1900, o.atAdd > 0 ? 'rainbow' : 'gold', o.atAdd > 0 ? '超源AT' : 'BIG');
              slotSay(ch, ch === 'kanna' ? 'revive' : 'win', '', 2.4);
              spawnSparks(165, '#ffd24c', 34);
            } else if (o.type === 'REG') {
              winFlash = 0.75; core.sfx.kyuin(); core.shiftPsyche(4, 6); hammerSwing = 0.8;
              triggerSlotCharCutin(o.cutinChar || 'dan', o.cTitle || '🔨 棟梁REG BONUS', o.cSub || '+68枚獲得', o.atAdd > 0 ? 'cutin-gold' : 'cutin-steel', 1500, o.atAdd > 0 ? 'gold' : 'normal', 'REG');
              spawnSparks(165, '#ff4d94', 22);
            } else if (o.type === 'AT_RARE' && o.atAdd > 0) {
              winFlash = 0.85; shakeTimer = 0.35; hammerSwing = 1;
              if (core.sfx.gensanHammer) core.sfx.gensanHammer(o.atAdd >= 20);
              if (core.sfx.slotPeka) core.sfx.slotPeka(o.atAdd >= 20);
              triggerSlotCharCutin(o.cutinChar || 'jungen', `🔨 極源上乗せ +${o.atAdd}G!!`, o.cSub || '超源RUSH加速!!', o.atAdd >= 20 ? 'cutin-rainbow' : 'cutin-gold', 1550, o.atAdd >= 20 ? 'rainbow' : 'fire', `+${o.atAdd}G`);
              spawnSparks(165, '#5ef29d', 28);
            } else if (o.type === 'CZ_FAKE_LOSE') {
              triggerSlotCharCutin('kanna', '🌸「順源さん!! まだ諦めないで!!」', '次レバーで奇跡が起きる…!?', 'cutin-sakibare', 1500, 'fire', '復活!?');
              slotSay('kanna', 'revive', '', 2.4);
            } else if (o.type === 'CZ_STEP' && o.cutin >= 3) {
              if (core.sfx.gensanHyoshigi) core.sfx.gensanHyoshigi();
              triggerSlotCharCutin('kanna', '🌸 カンナ応援カットイン!!', '「順源さんのハンマーよ、届いて!!」', 'cutin-gold', 1200, 'gold', '激アツ');
              slotSay('kanna', 'fire', '', 2.0);
            } else if (o.pay > 0) {
              winFlash = 0.32; core.sfx.chucker();
            }
          } catch (_) {}
        }
        sessionSpins += 1; r.slotSpins += 1;
        syncMachineData();
        if (sessionSpins % 15 === 0) core.shiftPsyche(-2, 2);
      };

      const finishSpin = () => {
        if (!pendingOutcome) return;
        const o = pendingOutcome; pendingOutcome = null;
        lastPayout = o.pay || 0;
        applyOutcomeState(o, false);
        beginShow('settled',o);
        // Authentic Japanese pachislot REPLAY: automatically lights 3 BET LEDs for a free next spin!
        if (o.type === 'REPLAY' && medals >= 3) {
          medals -= 3;
          betInserted = 3;
          safeSfx(() => core.sfx.slotBet ? core.sfx.slotBet() : core.sfx.chucker());
          const msgEl = document.getElementById('slotMsg');
          if (msgEl) msgEl.textContent = '🍇 リプレイ!! 自動3BET済 → 🔴レバーON!!';
        }
        updateSlotButtons();
      };

      const doMaxBet = () => {
        safeSfx(() => core.sfx.init());
        if (spinning.some(Boolean)) return;
        if (betInserted >= 3) {
          const msgEl = document.getElementById('slotMsg');
          if (msgEl) msgEl.textContent = '✅ 3枚投入済！🔴レバーONでリール回転!!';
          return;
        }
        if (medals < 3) {
          const msgEl = document.getElementById('slotMsg');
          if (msgEl) msgEl.textContent = '💴 メダル不足！右のサンドにお札を投入しよう';
          const sandEl = document.getElementById('slotSandUnit');
          if (sandEl) sandEl.classList.add('need-cash');
          return;
        }
        medals -= 3;
        displayMedals = Math.min(displayMedals, medals);
        betInserted = 3;
        lastPayout = 0;
        safeSfx(() => core.sfx.slotBet ? core.sfx.slotBet() : core.sfx.chucker());
        const msgEl = document.getElementById('slotMsg');
        if (msgEl) msgEl.textContent = '🪙 MAX BET(3枚)投入!! 🔴レバーONで回転!!';
        updateSlotButtons();
      };

      const startSpin = () => {
        safeSfx(() => core.sfx.init());
        if (spinning.some(Boolean)) return;
        if (betInserted < 3) {
          if (medals < 3) {
            const msgEl = document.getElementById('slotMsg');
            if (msgEl) msgEl.textContent = '💴 メダル不足！サンドにお札を投入してください';
            const sandEl = document.getElementById('slotSandUnit');
            if (sandEl) sandEl.classList.add('need-cash');
            return;
          }
          medals -= 3;
          displayMedals = Math.min(displayMedals, medals);
          safeSfx(() => { if (core.sfx.slotBet) core.sfx.slotBet(); });
        }
        // Tactile physical lever pull tilt animation!
        const lbEl = document.getElementById('sLeverBtn');
        if (lbEl) {
          lbEl.classList.add('lever-pulled');
          clearTimeout(leverPullTimer);
          leverPullTimer = setTimeout(() => { if (lbEl) lbEl.classList.remove('lever-pulled'); }, 180);
        }
        betInserted = 0;
        lastPayout = 0;
        blackoutStep = 0; stoppedCount = 0; naviText = '';
        pendingOutcome = rollOutcome();
        gogoLit = pendingOutcome.gogoMode === 'pre' || pendingOutcome.gogoMode === 'rainbow';
        gogoRainbow = pendingOutcome.gogoMode === 'rainbow';
        cutinTier = pendingOutcome.cutin || 0;
        cutinTitle = pendingOutcome.cTitle || '';
        cutinSub = pendingOutcome.cSub || '';
        if (pendingOutcome.navi) naviText = pendingOutcome.navi;

        safeSfx(() => {
          if (pendingOutcome.tell === 'freeze') {
            freezeTimer = 1.8; shakeTimer = 0.65; hammerSwing = 1;
            if (core.sfx.slotFreeze) core.sfx.slotFreeze(); else core.sfx.puchun();
            triggerBanner('⚡ 極源炎舞フリーズ!!', '#fde047', 2.4);
          } else if (pendingOutcome.tell === 'silent') {
            triggerBanner('🔇 ……無音スタート!?', '#c084fc', 1.8);
          } else if (pendingOutcome.tell === 'delay') {
            if (core.sfx.gensanHyoshigi) core.sfx.gensanHyoshigi();
            else if (core.sfx.slotLever) core.sfx.slotLever(true);
            triggerBanner('🪵 拍子木遅れ発生!! 激アツ!!', '#fb923c', 1.5);
          } else if (pendingOutcome.tell === 'vibe') {
            shakeTimer = 0.35; hammerSwing = 0.9;
            if (core.sfx.slotNotice) core.sfx.slotNotice(3); else core.sfx.sakibare();
            if (pendingOutcome.cutinChar) {
              triggerSlotCharCutin(pendingOutcome.cutinChar, pendingOutcome.cTitle || '🔥 極源予告!!', pendingOutcome.cSub || '', 'cutin-gold', 1100, 'fire', '予告');
            }
          } else if (pendingOutcome.tell === 'notice') {
            if (core.sfx.gensanHyoshigi) core.sfx.gensanHyoshigi();
            else if (core.sfx.slotNotice) core.sfx.slotNotice(1);
          } else {
            if (core.sfx.slotLever) core.sfx.slotLever(false); else core.sfx.nailClink();
          }
          if (gogoLit && pendingOutcome.tell !== 'freeze') {
            if (core.sfx.slotPeka) core.sfx.slotPeka(gogoRainbow); else core.sfx.sakibare();
          }
        });

        reelTarget = [...pendingOutcome.syms];
        spinning = [true, true, true];
        drums.spin();
        // Only the already visible cue is sent here. The API cannot receive
        // the result or a copy of the predetermined stop targets.
        beginShow('signal',{tell:pendingOutcome.tell,
          cutin:cutinTier,gogoMode:gogoRainbow?'rainbow':gogoLit?'before':'none'});
        const msgEl = document.getElementById('slotMsg');
        if (msgEl) {
          msgEl.textContent = pendingOutcome.tell === 'silent'
            ? '🔇 無音!! まさかのプレミア確定!? 慎重に止めろ!!'
            : gogoLit
              ? '🔨 ペカッ!! 先告知・極源ランプ点灯!! 7を揃えろ!!'
              : naviText
                ? `🔥 押し順ナビ発生!! [ ${naviText} ]`
                : '回転中… 左・中・右の丸ボタンでストップ！';
        }
        updateSlotButtons();
      };

      // Render 60fps Upper Gen-san LCD + 3D Cylindrical Drum Reels + Rolling Credit Counter!
      let lastNow = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        lcdTick += dt;
        const GS = window.__JUN_GENSAN;
        if (winFlash > 0) winFlash = Math.max(0, winFlash - dt * 1.4);
        if (freezeTimer > 0) freezeTimer = Math.max(0, freezeTimer - dt);
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
        if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);
        if (slotLineTimer > 0) slotLineTimer = Math.max(0, slotLineTimer - dt);
        hammerSwing = Math.max(0, hammerSwing - dt * 2.5);

        // Smoothly roll credit/medal display during sand hopper cascade or bonus payout!
        if (Math.abs(displayMedals - medals) > 0.1) {
          const diff = medals - displayMedals;
          const step = Math.sign(diff) * Math.max(Math.abs(diff) * Math.min(1, dt * 8.5), dt * 70);
          displayMedals = Math.abs(step) >= Math.abs(diff) ? medals : displayMedals + step;
          const shownM = Math.round(displayMedals);
          const mEl = document.getElementById('slotMedalTxt');
          if (mEl) mEl.textContent = `メダル ${shownM}枚`;
          const credEl = document.getElementById('slotCreditSeg');
          if (credEl) credEl.textContent = String(Math.min(999, Math.max(0, shownM))).padStart(3, '0');
        }

        const quiet = quietSlot();
        const stageTime = quiet ? 0 : lcdTick;
        const cabEl = document.getElementById('slotCabEl');
        if (cabEl) {
          // Preserve the existing random draws even when motion is suppressed.
          const shake = shakeTimer > 0
            ? `translate(${((Math.random() - 0.5) * 8).toFixed(1)}px, ${((Math.random() - 0.5) * 6).toFixed(1)}px)`
            : '';
          cabEl.style.transform = quiet ? '' : shake;
        }

        // --- 1. UPPER 60FPS GEN-SAN CHARACTER LCD STAGE & EFFECTS ---
        lc.clearRect(0, 0, 330, 98);
        const phase=document.hidden||freezeTimer>.35 ? null : atLeft>0 ? 'at' : czLeft>0 ? 'cz' : null;
        if(phase!==harborPhase){harborPhase=phase;harborAt=lcdTick;harborFit=!!phase&&slotHarborReady(harborAtlas);}
        const harborPainted=harborFit&&paintSlotHarborFilm(lc,harborAtlas,phase,lcdTick-harborAt,quiet,stageWidth);
        if(harborFit&&!harborPainted)harborFit=false;
        if (freezeTimer > 0.35) {
          lc.fillStyle = '#07030f'; lc.fillRect(0, 0, 330, 98);
          lc.strokeStyle = '#fde047'; lc.lineWidth = 3;
          lc.beginPath(); lc.moveTo(0, 49);
          for (let lx = 20; lx <= 330; lx += 25) lc.lineTo(lx, 49 + Math.sin(lx * 0.15 + stageTime * 40) * 18);
          lc.stroke();
          if (GS && GS.drawCharCanvas) GS.drawCharCanvas(lc, 'genzo', 48, 56, 1.05, stageTime, 'rainbow');
          if (GS && GS.drawMalletCanvas) GS.drawMalletCanvas(lc, 286, 52, -0.35 + Math.sin(stageTime * 18) * 0.2, 0.9, true, stageTime);
          lc.fillStyle = '#fde047'; lc.font = '900 16px sans-serif'; lc.textAlign = 'center';
          lc.fillText('👑 極源炎舞フリーズ 1/8192 👑', 170, 54);
        } else {
          const bg = lc.createLinearGradient(0, 0, 0, 98);
          if (atLeft > 0) {
            bg.addColorStop(0, '#450a0a'); bg.addColorStop(0.55, '#dc2626'); bg.addColorStop(1, '#f59e0b');
          } else if (czLeft > 0) {
            bg.addColorStop(0, '#1e1b4b'); bg.addColorStop(0.6, '#581c87'); bg.addColorStop(1, '#09090b');
          } else if (highLeft > 0) {
            bg.addColorStop(0, '#7c2d12bb'); bg.addColorStop(0.55, '#ea580c66'); bg.addColorStop(1, '#fde04788');
          }
          if (!harborPainted && (atLeft > 0 || czLeft > 0 || highLeft > 0)) {
            lc.fillStyle = bg; lc.fillRect(0, 0, 330, 98);
          }

          if (harborPainted) {
            // The established settlement/voice/caption layers still run below.
          } else if (atLeft > 0) {
            // Blazing Festival 『超源RUSH』 background beams + Jungen & Genzo!
            for (let b = 0; b < 5; b++) {
              const bx = ((stageTime * 110 + b * 72) % 380) - 25;
              lc.fillStyle = `hsla(${(stageTime * 140 + b * 65) % 360}, 95%, 65%, 0.25)`;
              lc.fillRect(bx, 0, 18, 98);
            }
            lc.fillStyle = 'rgba(0,0,0,0.44)'; lc.fillRect(6, 5, 318, 88);
            if (GS && GS.drawCharCanvas) {
              GS.drawCharCanvas(lc, atLeft >= 50 ? 'genzo' : 'jungen', 36, 54, 0.92, stageTime, 'rainbow');
              GS.drawMalletCanvas(lc, 62, 46, -0.4 + Math.sin(stageTime * 14) * 0.25, 0.65, true, stageTime);
            }
            lc.fillStyle = '#fde047'; lc.font = '900 14px sans-serif'; lc.textAlign = 'left';
            lc.fillText('🔥 AT 超源RUSH', 84, 24);
            lc.fillStyle = '#5ef29d'; lc.font = '900 20px sans-serif'; lc.textAlign = 'right';
            lc.fillText(`残 ${atLeft}G`, 316, 28);
            lc.fillStyle = '#fff'; lc.font = '900 11px sans-serif'; lc.textAlign = 'left';
            lc.fillText(`獲得 +${atTotal}枚 (純増2.5枚/G)`, 84, 43);
            if (naviText) {
              lc.fillStyle = '#ffd24c'; lc.fillRect(82, 54, 234, 28);
              lc.fillStyle = '#111827'; lc.font = '900 14px sans-serif'; lc.textAlign = 'center';
              lc.fillText(`ナビ: ${naviText}`, 199, 73);
            }
          } else if (czLeft > 0) {
            // Gen-san VS Onigawara Dramatic Battle!
            if (Math.sin(stageTime * 24) > 0.7) {
              lc.strokeStyle = 'rgba(250,204,21,0.75)'; lc.lineWidth = 2;
              lc.beginPath(); lc.moveTo(270, 0); lc.lineTo(255, 43); lc.lineTo(275, 53); lc.lineTo(250, 98); lc.stroke();
            }
            lc.fillStyle = 'rgba(0,0,0,0.48)'; lc.fillRect(6, 5, 318, 88);
            lc.fillStyle = '#fde047'; lc.font = '900 11.5px sans-serif'; lc.textAlign = 'center';
            const scTitle = czScenario ? `${czScenario.act}「${czScenario.title}」` : `VS ${czBoss}`;
            lc.fillText(`⚔️ ${scTitle} (残${czLeft}G)`, 165, 21);
            if (GS && GS.drawCharCanvas) {
              GS.drawCharCanvas(lc, 'jungen', 54 + hammerSwing * 14, 58, 0.92, stageTime, 'fire');
              GS.drawMalletCanvas(lc, 84 + hammerSwing * 24, 48, -0.5 + hammerSwing * 1.4, 0.72, true, stageTime);
              GS.drawCharCanvas(lc, 'onigawara', 274, 58, 0.92, stageTime + 1.5, 'normal');
            }
            lc.font = '900 16px sans-serif'; lc.fillStyle = '#ff3b30'; lc.fillText('VS', 165, 58);
            // Boss HP bar
            const hpPct = czLeft / 3;
            lc.fillStyle = 'rgba(255,255,255,0.16)'; lc.fillRect(114, 26, 102, 7);
            lc.fillStyle = hpPct <= 0.4 ? '#ef4444' : '#a855f7'; lc.fillRect(114, 26, 102 * hpPct, 7);
            lc.fillStyle = '#fde047'; lc.font = '900 10px sans-serif';
            lc.fillText(czLeft === 1 ? '🔥 最終G!! 極源ハンマーで叩き砕け!!' : '勝利でAT『超源RUSH』45G確定!!', 165, 86);
          } else {
            lc.drawImage(shrine, 0, 0, 330, 98);
            if ((highLeft > 0 || slotLineTimer > 0) && GS && GS.drawCharCanvas) {
              GS.drawCharCanvas(lc, 'jungen', 136, 62, 0.86, stageTime, highLeft > 0 ? 'fire' : 'normal');
              GS.drawMalletCanvas(lc, 162, 52, -0.35 + Math.sin(stageTime * 6) * 0.16, 0.62, highLeft > 0, stageTime);
              GS.drawCharCanvas(lc, highLeft > 0 ? 'kanna' : 'dan', 208, 65, 0.78, stageTime + 1, 'normal');
            }
            if (highLeft > 0) {
              lc.fillStyle = 'rgba(0,0,0,0.56)'; lc.fillRect(6, 5, 152, 20);
              lc.fillStyle = '#fde047'; lc.font = '900 10.5px sans-serif'; lc.textAlign = 'left';
              lc.fillText('🏮 尾道祭り・高確!!', 12, 19);
            } else {
              lc.fillStyle = '#121520d9'; lc.fillRect(6, 5, 108, 19);
              lc.fillStyle = '#e2e8f0'; lc.font = '900 10px sans-serif'; lc.textAlign = 'left';
              lc.fillText(`⛩️ 尾道神社 (${mach.no}番台)`, 12, 18);
            }
            const pct = Math.min(1, gSinceHit / 777);
            lc.fillStyle = 'rgba(0,0,0,0.55)'; lc.fillRect(216, 6, 106, 15);
            lc.fillStyle = pct > 0.75 ? '#ef4444' : '#38bdf8'; lc.fillRect(218, 8, 102 * pct, 11);
            lc.fillStyle = '#fff'; lc.font = '900 9px sans-serif'; lc.textAlign = 'center';
            lc.fillText(`天井まで ${Math.max(0, 777 - gSinceHit)}G`, 269, 17);
          }

          if (slotLineTimer > 0 && slotLineText && !(bannerTimer > 0 && bannerText)) {
            const ch = GS && GS.CHARS[slotLineActor];
            lc.fillStyle = 'rgba(6,4,14,0.85)'; lc.fillRect(6, 77, 318, 17);
            lc.strokeStyle = (ch && ch.accent) || '#fde047'; lc.lineWidth = 1.2; lc.strokeRect(6, 77, 318, 17);
            lc.fillStyle = '#fff'; lc.font = '800 9.5px sans-serif'; lc.textAlign = 'center';
            lc.fillText(slotLineText.slice(0, 30), 165, 89);
          }

          if (bannerTimer > 0 && bannerText) {
            lc.fillStyle = 'rgba(0,0,0,0.78)'; lc.fillRect(10, 28, 310, 38);
            lc.strokeStyle = bannerCol; lc.lineWidth = 2; lc.strokeRect(10, 28, 310, 38);
            lc.fillStyle = bannerCol; lc.font = '900 13px sans-serif'; lc.textAlign = 'center';
            lc.fillText(bannerText, 165, 52);
          } else if (cutinTier > 0 && cutinTitle && spinning.some(Boolean)) {
            const cols = ['#fff', '#38bdf8', '#4ade80', '#f43f5e', '#facc15', '#e879f9'];
            const col = cols[Math.min(5, cutinTier)];
            lc.fillStyle = 'rgba(0,0,0,0.72)'; lc.fillRect(14, 54, 302, 38);
            lc.strokeStyle = col; lc.lineWidth = 2; lc.strokeRect(14, 54, 302, 38);
            lc.fillStyle = col; lc.font = '900 12px sans-serif'; lc.textAlign = 'center';
            lc.fillText(cutinTitle, 165, 70);
            lc.fillStyle = '#f8fafc'; lc.font = '800 9.5px sans-serif';
            lc.fillText(cutinSub, 165, 85);
          }
        }

        const cue=renderShow(dt,quiet);
        if(harborPainted)paintSlotHarborReadout(lc,{
          mode:phase,left:phase==='at'?atLeft:czLeft,total:atTotal,
          navi:phase==='at'?naviText:'',title:phase==='cz'?(czScenario?.title||''):'',
          directorCue:!!cue,
          priority:!!cue||!!(bannerTimer>0&&bannerText)||!!(cutinTier>0&&cutinTitle&&spinning.some(Boolean))
        });
        // --- 2. 3D CYLINDRICAL DRUM REELS + LED + BLACKOUT STEPS ---
        for (let i = 0; i < 3; i++) {
          if (spinning[i]) reelPos[i] = (reelPos[i] + (17.5 + i * 1.5) * dt) % SYMS.length;
          else if (Math.abs(reelBounce[i]) > 0.002) reelBounce[i] *= Math.pow(0.002, dt);
          else reelBounce[i] = 0;
        }
        sparks.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; });
        sparks = sparks.filter(p => p.life > 0);

        drums.draw({
          reelPos, spinning, blackoutStep, quiet, sparks, winFlash, dt, cue,
          lit: gogoLit || atLeft > 0 || winFlash > 0,
          rainbow: gogoRainbow || atLeft > 0
        });
        spinRaf = requestAnimationFrame(loop);
      };
      spinRaf = requestAnimationFrame(loop);

      const stopReel = (i) => {
        if (!spinning[i]) return;
        spinning[i] = false;
        stoppedCount++;
        reelPos[i] = reelTarget[i];
        drums.stop(i,reelPos[i]);
        reelBounce[i] = 0.44;
        if (pendingOutcome && stoppedCount <= (pendingOutcome.blackout || 0)) {
          blackoutStep = stoppedCount;
        }
        spawnSparks(61 + i * 104, blackoutStep > 0 ? '#facc15' : '#7dd3fc', 10);
        // Stop sound follows the real drum stop; it never delays settlement.
        safeSfx(() => core.sfx.slotStopFoley ? core.sfx.slotStopFoley(i) :
          core.sfx.reelStop ? core.sfx.reelStop(i) : core.sfx.nailClink());
        updateSlotButtons();
        if (!spinning.some(Boolean)) finishSpin();
        // Physical cap travel is presentation-only: the stop and sound are already settled.
        if (!quietSlot()) document.getElementById(`sStop${i}`)?.classList.add('plunger-return');
      };
      for (let i = 0; i < 3; i++) {
        body.querySelector(`#sStop${i}`).addEventListener('click', () => stopReel(i));
      }
      // Mobile ergonomic tap directly on 3D drum reels stops left -> center -> right!
      cvs.addEventListener('click', () => {
        const nextIdx = spinning.findIndex(Boolean);
        if (nextIdx >= 0) stopReel(nextIdx);
      });

      const mbBtn = body.querySelector('#sMaxBetBtn');
      if (mbBtn) mbBtn.addEventListener('click', doMaxBet);
      body.querySelector('#sLeverBtn').addEventListener('click', startSpin);
      body.querySelector('#sFast10Btn').addEventListener('click', () => {
        safeSfx(() => core.sfx.init());
        if (spinning.some(Boolean)) return;
        body.querySelectorAll('.slot-stop-btn.plunger-return').forEach(btn => btn.classList.remove('plunger-return'));
        if (betInserted > 0) { medals += betInserted; betInserted = 0; }
        let ran = 0, lastMsg = '';
        for (let k = 0; k < 10; k++) {
          if (medals < 3) break;
          medals -= 3; ran++;
          const o = rollOutcome();
          lastPayout = o.pay || 0;
          reelPos = [...o.syms]; reelBounce = [0.22, 0.22, 0.22];
          drums.snap(reelPos);
          blackoutStep = 0;
          const isBigMoment = o.type === 'GOD' || o.type === 'BIG' || o.type === 'REG' || o.type === 'AT_WIN' || (o.type === 'AT_RARE' && o.atAdd >= 20);
          applyOutcomeState(o, !isBigMoment);
          if (isBigMoment) beginShow('settled',o,true);
          else if (ran===1) clearShow();
          lastMsg = o.msg;
          if (isBigMoment || czLeft === 1) break;
        }
        displayMedals = medals;
        const msgEl = document.getElementById('slotMsg');
        if (msgEl) msgEl.textContent = ran === 0 ? '💴 サンドにお札を投入してください！' : `⚡ ${ran}G消化: ${lastMsg}`;
        core.shiftPsyche(-2, 3); updateSlotButtons();
      });

      body.querySelector('#sFloorMoveBtn').addEventListener('click', () => {
        const cur = core.getSave();
        const totalM = medals + betInserted;
        const payout = Math.round(totalM * 17.85);
        if (payout > 0) { cur.walletYen += payout; sessionDeltaYen += payout; safeSfx(() => core.sfx.cashCount()); }
        medals = 0; betInserted = 0; displayMedals = 0;
        syncMachineData();
        core.persist(false);
        openParlorHall('slot', mach.no);
      });

      body.querySelector('#sDaipanBtn').addEventListener('click', () => {
        triggerParlorCrime('daipan', 'slot', null, () => {
          shakeTimer = 0.85;
          reelBounce = [0.65, -0.55, 0.6];
          spawnSparks(165, '#ff1e42', 26);
          triggerBanner('👊 ドゴォン!! 台パン炸裂!!', '#ff4d6d', 1.6);
          safeSfx(() => { if (core.sfx.gimmickDrop) core.sfx.gimmickDrop(); });
        });
      });

      body.querySelector('#sTaikankiBtn').addEventListener('click', () => {
        triggerParlorCrime('taikanki', 'slot', () => {
          taikankiArmed = true;
          triggerBanner('⏱️ 体感器同期完了!! 次G激アツ!!', '#38bdf8', 2.0);
          const msgEl = document.getElementById('slotMsg');
          if (msgEl) msgEl.textContent = '⏱️ 体感器ゴト起動中!! 次のレバーONで強制当選狙い!!';
          updateSlotButtons();
        });
      });

      // Visceral Japanese Banknote Sand-Suction Handler (¥1,000 / ¥5,000 / ¥10,000)!
      const insertSandBill = (yen, addMedals) => {
        safeSfx(() => core.sfx.init());
        const cur = core.getSave();
        if (cur.walletYen < yen) {
          rpg.showToast(`💸 財布に¥${yen.toLocaleString()}足りない！`);
          return;
        }
        cur.walletYen -= yen;
        medals += addMedals;
        sessionDeltaYen -= yen;
        sessionInvestYen += yen;
        if (typeof cur.totalInvestedYen === 'number') cur.totalInvestedYen += yen;

        // Trigger stepped mechanical banknote suction animation!
        const sandEl = document.getElementById('slotSandUnit');
        const billEl = document.getElementById('sandBillPaper');
        const kanjiEl = document.getElementById('sandBillKanji');
        const numEl = document.getElementById('sandBillNum');
        const drainEl = document.getElementById('sandDrainPop');
        const statusEl = document.getElementById('sandStatusTxt');
        const arrowEl = document.getElementById('sandArrowTxt');

        if (billEl) {
          billEl.classList.remove('yen1k', 'yen5k', 'yen10k', 'sucking');
          billEl.classList.add(yen >= 10000 ? 'yen10k' : yen >= 5000 ? 'yen5k' : 'yen1k');
          if (kanjiEl) kanjiEl.textContent = yen >= 10000 ? '壱万円' : yen >= 5000 ? '伍千円' : '壱千円';
          if (numEl) numEl.textContent = yen.toLocaleString();
          void billEl.offsetWidth;
          billEl.classList.add('sucking');
        }
        if (drainEl) {
          drainEl.textContent = `💸 -¥${yen.toLocaleString()} サンド吸引!!`;
          drainEl.classList.remove('show');
          void drainEl.offsetWidth;
          drainEl.classList.add('show');
        }
        if (sandEl) {
          sandEl.classList.remove('need-cash');
          sandEl.classList.add('sucking');
        }
        if (arrowEl) arrowEl.textContent = '▲ 紙幣吸引中…ウィィィン!! ▲';
        if (statusEl) statusEl.textContent = `ローラー搬送中… +${addMedals}枚払出!!`;
        shakeTimer = Math.max(shakeTimer, yen >= 10000 ? 0.28 : 0.14);
        if (navigator.vibrate) try { navigator.vibrate(yen >= 10000 ? [35, 35, 55, 35, 70] : [20, 28, 45]); } catch (_) {}

        safeSfx(() => core.sfx.sandBillIntake ? core.sfx.sandBillIntake(yen, 'slot') : core.sfx.billFeed());

        clearTimeout(sandAnimTimer);
        sandAnimTimer = setTimeout(() => {
          if (sandEl) sandEl.classList.remove('sucking');
          if (arrowEl) arrowEl.textContent = '▲ ▲ ▲ 紙幣挿入口 ▲ ▲ ▲';
          if (statusEl) {
            statusEl.textContent = sessionInvestYen >= 10000
              ? `💸 諭吉消滅中… (累計投資 ¥${sessionInvestYen.toLocaleString()})`
              : sessionInvestYen >= 5000
                ? `⚠️ 投資 ¥${sessionInvestYen.toLocaleString()}突破…`
                : '¥1,000 / ¥5,000 / ¥10,000 対応';
          }
        }, 950);

        const msgEl = document.getElementById('slotMsg');
        if (msgEl) msgEl.textContent = `💴 -¥${yen.toLocaleString()}吸引 → ジャラジャラ +${addMedals}枚!! 🔴レバーON!!`;
        core.persist(false);
        updateSlotButtons();
      };

      body.querySelector('#sBuy50Btn').addEventListener('click', () => insertSandBill(1000, 46));
      const b5k = body.querySelector('#sBuy5kBtn');
      if (b5k) b5k.addEventListener('click', () => insertSandBill(5000, 230));
      const b10k = body.querySelector('#sBuy10kBtn');
      if (b10k) b10k.addEventListener('click', () => insertSandBill(10000, 460));

      body.querySelector('#sCashoutBtn').addEventListener('click', () => {
        const cur = core.getSave();
        const totalM = medals + betInserted;
        const payout = Math.round(totalM * 17.85);
        if (payout > 0) { cur.walletYen += payout; sessionDeltaYen += payout; safeSfx(() => core.sfx.cashCount()); }
        r.slotProfit += sessionDeltaYen; r.hp = rpg.clampHp(r.hp - 12);
        syncMachineData();
        rpg.addDiary(`尾道パーラー S大工の順源 ${mach.no}番台(${sessionSpins}G / ${sessionDeltaYen >= 0 ? '+' : ''}¥${sessionDeltaYen.toLocaleString()})`);
        rpg.showToast(`🧾 メダル${totalM}枚→¥${payout.toLocaleString()}換金！(5.6枚交換)`);
        medals = 0; betInserted = 0; displayMedals = 0; rpg.closeSubView(); rpg.advanceTimeSlot(1);
      });

      updateSlotButtons();
    }, () => {
      activeSlotConfiscateHook = null;
      safeSfx(() => core.sfx.stopSlotStopFoley?.());
      clearTimeout(sandAnimTimer);
      clearTimeout(leverPullTimer);
      if (spinRaf) cancelAnimationFrame(spinRaf);
      disposeSlotShow();
      syncMachineData();
      const totalM = medals + betInserted;
      if (!confiscatedFlag && totalM > 0) {
        const cur = core.getSave();
        const payout = Math.round(totalM * 17.85);
        cur.walletYen += payout; sessionDeltaYen += payout; r.slotProfit += sessionDeltaYen;
        medals = 0; betInserted = 0; displayMedals = 0; core.persist(true);
      }
    });
  }

  // Exact Plackett-Luce finish order sampler so race outcomes strictly match displayed odds!
  function samplePlackettLuce(items) {
    const rem = items.map(it => ({ it, w: Math.max(0.001, it.prob) }));
    const order = [];
    while (rem.length > 0) {
      const sum = rem.reduce((a, b) => a + b.w, 0);
      let roll = Math.random() * sum;
      let pick = rem.length - 1;
      for (let i = 0; i < rem.length; i++) {
        roll -= rem[i].w;
        if (roll <= 0) { pick = i; break; }
      }
      order.push(rem[pick].it);
      rem.splice(pick, 1);
    }
    return order;
  }

  // =========================================================
  // 2. 🏇 REALISTIC 3D HORSE RACING (STAR DOPA 3D DERBY)
  //    Balanced JRA-style ~78% RTP (Plackett-Luce calibrated),
  //    Swinging Starting Gate, realistic running styles, & FULL RUN-THROUGH past Goal!
  // =========================================================
  // Shared helper: format race clock mm:ss and spawn floating danmaku yaji bubble
  function fmtRaceClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }
  function spawnYajiBubble(layerEl, text) {
    if (!layerEl) return;
    const b = document.createElement('div');
    b.className = 'yaji-danmaku';
    b.textContent = `🗣️「${text}」`;
    b.style.top = `${18 + Math.floor(Math.random() * 58)}%`;
    layerEl.appendChild(b);
    setTimeout(() => { if (b.parentNode) b.parentNode.removeChild(b); }, 3200);
  }

  function openHorse() {
    const { core, rpg } = getCtx();
    const s = core.getSave();
    const r = rpg.ensureRpgState(s);
    const HORSE_NAMES = [
      'ドパミンインパクト', 'シャッキンキング', 'ハローズヤキン', 'タンイブソク',
      'リボバライエクスプレス', 'ヤミキントイチ', 'ケンジャタイム', 'マンシュウミラクル',
      'ラストイチマン', 'ガケップチボーイ', 'サンテンホウシキ', 'ラッキートリガー'
    ];
    const JOCKEY_NAMES = ['武ドパ', 'ルメール順', '川田ユウ', '横山タケ', '戸崎ケイ', '坂井リュウ'];
    const RACE_TITLES = [
      { title: 'G1 尾道ダービー', dist: '芝2400m (2周)', meters: 2400, cond: '良' },
      { title: 'G1 ドパミン記念', dist: '芝2400m (2周)', meters: 2400, cond: '良' },
      { title: 'G1 借金完済グランプリ', dist: '芝2500m (2周)', meters: 2500, cond: '稍重' },
      { title: 'G1 極源ジャパンC', dist: '芝2400m (2周)', meters: 2400, cond: '重' }
    ];
    const SKILLS = {
      '逃げ': '「先手必勝・逃げ切りターボ!!」',
      '先行': '「好位抜け出し・黄金の脚!!」',
      '差し': '「外から一閃・鬼脚スパート!!」',
      '追込': '「大外強襲・極源の末脚!!」'
    };
    const HORSE_YAJI = [
      { label: '📣 差せぇぇ!!', text: '差せぇぇ!! 外からぶち抜けぇ!!' },
      { label: '🔥 そのまま残れ!!', text: 'そのまま残れ!! 粘り込めぇ!!' },
      { label: '🤬 騎手なにしてんだ!!', text: 'おい騎手!! 何してんだ追えコラ!!' },
      { label: '💸 俺の学費が!!', text: '頼む来てくれ!! 俺の学費がかかっとんじゃ!!' },
      { label: '🐴 内を突け!!', text: 'そこだ!! インをこじ開けろぉ!!' },
      { label: '⚡ ムチ入れろ!!', text: 'ここで仕掛けるんだ!! ムチぶち込め!!' }
    ];
    const STYLES = ['逃げ', '先行', '差し', '追込'];
    const CONDS = [
      { txt: '絶好調↑↑', col: '#4ade80', mult: 1.12 },
      { txt: '好調↗', col: '#a3e635', mult: 1.04 },
      { txt: '普通→', col: '#cbd5e1', mult: 1.00 },
      { txt: '不調↘', col: '#fca5a5', mult: 0.90 }
    ];
    const COLORS = ['#ffffff', '#1e293b', '#ef4444', '#3b82f6', '#eab308', '#22c55e'];
    const TEXT_COLS = ['#111', '#fff', '#fff', '#fff', '#111', '#fff'];
    const BET_META = {
      win:      { label: '単勝', need: 1, ordered: false, desc: '1着当て' },
      place:    { label: '複勝', need: 1, ordered: false, desc: '3着以内' },
      quinella: { label: '馬連', need: 2, ordered: false, desc: '1-2着順不同' },
      exacta:   { label: '馬単', need: 2, ordered: true,  desc: '1着→2着' },
      wide:     { label: 'ワイド', need: 2, ordered: false, desc: '3着以内2頭' },
      trifecta: { label: '3連単', need: 3, ordered: true,  desc: '1→2→3着!' }
    };

    let horses = [];
    let clods = [];
    let raceInfo = RACE_TITLES[0];
    let betType = 'win';
    let picked = [0];
    let betYen = 1000;
    let racing = false;
    let gateOpen = 0;
    let goalFlash = 0;
    let speedMult = 2; // default 2x (~1 min); 1x = ~2 min authentic 2-lap race!
    let camMode = 'auto'; // auto | closeup | aerial
    let rafId = null;
    let idleRafId = null;
    let lastYajiAt = 0;
    let yajiCount = 0;

    const calcHorseOdds = (type, picks) => {
      if (!horses.length || !picks.length) return 0;
      if (type === 'win' && picks.length >= 1) return horses[picks[0]].odds;
      if (type === 'place' && picks.length >= 1) {
        const p = horses[picks[0]].prob;
        const pTop3 = Math.min(0.86, 1 - Math.pow(1 - p, 2.55));
        return Math.max(1.1, Math.min(12.0, +(0.80 / Math.max(0.08, pTop3)).toFixed(1)));
      }
      if (type === 'quinella' && picks.length >= 2) {
        const pi = horses[picks[0]].prob, pj = horses[picks[1]].prob;
        const pQuin = pi * (pj / Math.max(0.01, 1 - pi)) + pj * (pi / Math.max(0.01, 1 - pj));
        return Math.max(2.0, Math.min(180, +(0.775 / Math.max(0.002, pQuin)).toFixed(1)));
      }
      if (type === 'exacta' && picks.length >= 2) {
        const pi = horses[picks[0]].prob, pj = horses[picks[1]].prob;
        const pEx = pi * (pj / Math.max(0.01, 1 - pi));
        return Math.max(2.8, Math.min(300, +(0.76 / Math.max(0.001, pEx)).toFixed(1)));
      }
      if (type === 'wide' && picks.length >= 2) {
        const pi = horses[picks[0]].prob, pj = horses[picks[1]].prob;
        const pWide = Math.min(0.68, (pi * pj * 5.2) / Math.max(0.05, 1 - (pi + pj) * 0.4));
        return Math.max(1.3, Math.min(45, +(0.78 / Math.max(0.015, pWide)).toFixed(1)));
      }
      if (type === 'trifecta' && picks.length >= 3) {
        const p1 = horses[picks[0]].prob, p2 = horses[picks[1]].prob, p3 = horses[picks[2]].prob;
        const pTri = p1 * (p2 / Math.max(0.01, 1 - p1)) * (p3 / Math.max(0.01, 1 - p1 - p2));
        return Math.max(6.0, Math.min(999, +(0.74 / Math.max(0.0004, pTri)).toFixed(1)));
      }
      return 0;
    };

    const generateRace = () => {
      raceInfo = RACE_TITLES[Math.floor(Math.random() * RACE_TITLES.length)];
      const pool = [...HORSE_NAMES].sort(() => Math.random() - 0.5).slice(0, 6);
      const jPool = [...JOCKEY_NAMES].sort(() => Math.random() - 0.5);
      const rawW = [1.38, 1.06, 0.86, 0.68, 0.53, 0.40]
        .map(w => w * (0.90 + Math.random() * 0.20))
        .sort(() => Math.random() - 0.5);
      const condArr = pool.map(() => CONDS[Math.floor(Math.random() * CONDS.length)]);
      const adjW = rawW.map((w, i) => w * condArr[i].mult);
      const sumW = adjW.reduce((a, b) => a + b, 0);
      horses = pool.map((name, i) => {
        const prob = adjW[i] / sumW;
        const odds = Math.max(1.5, Math.min(45, +(0.78 / prob).toFixed(1)));
        const form = [0, 1, 2].map(() => Math.max(1, Math.min(6, Math.round(1 + (1 - prob * 2.2) * 3.8 + (Math.random() - 0.5) * 2.5)))).join('-');
        return {
          gate: i + 1, name, jockey: jPool[i], style: STYLES[Math.floor(Math.random() * STYLES.length)],
          cond: condArr[i], form, mark: '',
          prob, odds, color: COLORS[i], tCol: TEXT_COLS[i],
          pos: 0, curSpeed: 0, laneOffset: 0, phase: Math.random() * 6,
          finishOrder: 0, finishSec: 0, targetEndSec: 115, styleArc: 0,
          wobblePh: 0, skillActive: false, yajiBoost: 0
        };
      });
      const byRank = [...horses].sort((a, b) => b.prob - a.prob);
      ['◎', '○', '▲', '△', '', ''].forEach((mk, idx) => { if (byRank[idx]) byRank[idx].mark = mk; });
      clods = []; gateOpen = 0; goalFlash = 0; yajiCount = 0;
      const need = BET_META[betType].need;
      picked = need === 1 ? [0] : need === 2 ? [0, 1] : [0, 1, 2];
    };
    generateRace();

    const formatHorseGap = (diffPos) => {
      const lengths = diffPos * 3.1; // 1.0 progress ≈ 3.1 horse lengths (~12m)
      if (lengths < 0.16) return 'ハナ';
      if (lengths < 0.38) return 'クビ';
      if (lengths < 0.72) return '½馬';
      if (lengths < 1.25) return '1馬';
      if (lengths < 5.0) return `${lengths.toFixed(1)}馬`;
      return `${Math.round(lengths)}馬`;
    };

    let horse3d = null;
    rpg.openSubView('🏇 STAR DOPA 3D 競馬 (WINS)', (body, refreshMeta) => {

      const drawHorseMinimap = () => {
        const mc = document.getElementById('horseMiniMap');
        if (!mc || !horse3d || !horse3d.sampleHorseOval) return;
        const c = mc.getContext('2d');
        if (!c) return;
        const w = mc.width, h = mc.height;
        c.clearRect(0, 0, w, h);
        // Oval track outline
        c.strokeStyle = 'rgba(74, 222, 128, 0.75)';
        c.lineWidth = 6;
        c.beginPath();
        for (let k = 0; k <= 48; k++) {
          const pt = horse3d.sampleHorseOval((k / 48) * 100, 2.5, 0);
          const mx = w * 0.5 + pt.x * 0.72;
          const my = h * 0.5 + pt.z * 0.68;
          if (k === 0) c.moveTo(mx, my); else c.lineTo(mx, my);
        }
        c.closePath(); c.stroke();
        // Goal line marker
        const gp = horse3d.sampleHorseOval(0, 2.5, 0);
        c.strokeStyle = '#fde047'; c.lineWidth = 2;
        c.beginPath();
        c.moveTo(w * 0.5 + gp.x * 0.72, h * 0.5 + gp.z * 0.68 - 5);
        c.lineTo(w * 0.5 + gp.x * 0.72, h * 0.5 + gp.z * 0.68 + 5);
        c.stroke();
        // 6 Horse dots
        horses.forEach((ho, i) => {
          const pt = horse3d.sampleHorseOval(Math.max(0, ho.pos), i, ho.laneOffset || 0);
          const mx = w * 0.5 + pt.x * 0.72;
          const my = h * 0.5 + pt.z * 0.68;
          c.fillStyle = ho.color;
          c.beginPath(); c.arc(mx, my, picked.includes(i) ? 4.2 : 3.2, 0, Math.PI * 2); c.fill();
          c.strokeStyle = picked.includes(i) ? '#fde047' : '#000';
          c.lineWidth = picked.includes(i) ? 1.5 : 0.8;
          c.stroke();
        });
      };

      const fireHorseYaji = (txt) => {
        const clean = String(txt || '').trim().slice(0, 32);
        if (!clean) return;
        const layer = document.getElementById('horseYajiLayer');
        spawnYajiBubble(layer, clean);
        yajiCount++;
        core.sfx.init();
        if (core.sfx.announcer) core.sfx.announcer.yaji(clean);
        else if (core.sfx.yajiShout) core.sfx.yajiShout();
        const now = Date.now();
        if (racing && now - lastYajiAt > 4200) {
          lastYajiAt = now;
          // Give a tiny fiery visual adrenaline spark to picked horse(s)
          picked.forEach(idx => {
            if (horses[idx] && horses[idx].finishOrder === 0) horses[idx].yajiBoost = 1.8;
          });
          if (yajiCount % 3 === 1 && core.sfx.announcer) {
            setTimeout(() => {
              if (racing && core.sfx.announcer) {
                core.sfx.announcer.say('スタンドからも激しい声援とヤジが飛んでいます！', { level: 2, priority: 'normal' });
              }
            }, 900);
          }
        }
      };

      const render = (focusTarget) => {
        const scrollTop = body.querySelector('.horse-race-layout')?.scrollTop || 0;
        const meta = BET_META[betType];
        const estMult = picked.length === meta.need ? calcHorseOdds(betType, picked) : 0;
        const estPayout = estMult ? Math.round(betYen * estMult) : 0;
        const sep = meta.ordered ? ' → ' : ' - ';
        const numbers = picked.map(x => `${x + 1}番`);
        const choice = numbers.join(sep) || '未選択';
        const spoken = meta.ordered ? numbers.map((n, i) => `${i + 1}着${n}`).join('、') : numbers.join('と');
        const voiceOn = !core.sfx.announcer || core.sfx.announcer.isEnabled();
        const camLbl = camMode === 'auto' ? '🎥TV' : camMode === 'closeup' ? '🎥接写' : '🎥俯瞰';

        body.innerHTML = `
          <div class="pc-split-layout race-screen-layout horse-race-layout">
            <div class="pc-split-main">
              <div class="race-stage-wrap">
                <canvas id="horseCanvas" role="img" aria-label="競馬レースの3D映像。画面上部にレース状況、右下にコース図を表示します。" class="race-canvas" width="360" height="226" style="height:226px;border-color:#4ade80;"></canvas>
                <div class="race-speed-overlay" id="horseSpeedFx"></div>
                <div class="race-yaji-layer" id="horseYajiLayer"></div>
                <div id="horseDistHud" style="position:absolute;top:6px;left:6px;font-size:10px;font-weight:900;color:#fde047;background:rgba(4,10,22,0.78);border:1px solid rgba(253,224,71,0.35);padding:2px 7px;border-radius:6px;pointer-events:none;z-index:6;">🏇 ${raceInfo.title} ${raceInfo.dist}</div>
                <div class="race-ctrl-bar">
                  <button type="button" class="race-ctrl-pill ${voiceOn ? 'on' : ''}" id="hVoiceBtn" aria-label="音声実況を切り替え" aria-pressed="${voiceOn}">${voiceOn ? '🎙️実況ON' : '🔇実況OFF'}</button>
                  <button type="button" class="race-ctrl-pill" id="hCamBtn" aria-label="カメラアングルを切り替え">${camLbl}</button>
                  <button type="button" class="race-ctrl-pill" id="hSpdBtn" aria-label="レース速度を切り替え">⏩${speedMult}×</button>
                </div>
                <canvas id="horseMiniMap" class="race-minimap" width="96" height="54"></canvas>
                <div class="race-skill-banner" id="horseSkillBanner"><span id="horseSkillTxt">⚡ 固有スキル発動!!</span><span style="font-size:10px;color:#fef08a;">SPURT!</span></div>
              </div>

              <div class="race-log" id="horseLog" role="status" aria-live="polite" aria-atomic="true" style="font-size:11px;line-height:1.35;">🎙️ ${raceInfo.title}（${raceInfo.dist}・馬場:${raceInfo.cond}）本格2周レース！券種と馬を選んで発走しろ！</div>

              <div class="race-telemetry-card" id="horseTelemetry" style="${racing ? '' : 'display:none;'}">
                <div class="race-battle-bar" id="horseBattleBar">
                  <span id="horseBattleTxt">🏁 1周目 位置取り争い中…</span>
                  <span id="horseClockTxt" style="font-variant-numeric:tabular-nums;color:#fde047;">00:00</span>
                </div>
                <div class="race-live-ranks" id="horseLiveRanks"></div>
              </div>

              <div class="race-yaji-deck" id="horseYajiDeck" style="${racing ? '' : 'display:none;'}">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:900;color:#fdba74;">
                  <span>📣 スタンドからヤジ・声援を飛ばす！</span>
                  <span style="font-size:9px;color:#94a3b8;">押すと実況画面に弾幕＆声援!</span>
                </div>
                <div class="race-yaji-grid">
                  ${HORSE_YAJI.map((y, idx) => `<button class="race-yaji-btn" data-hyaji="${idx}">${y.label}</button>`).join('')}
                </div>
                <div class="race-yaji-input-row">
                  <input class="race-yaji-input" id="hCustomYaji" maxlength="28" placeholder="オリジナルヤジを入力（例：単勝ぶち込んだぞ!!）" />
                  <button class="mg-btn gold" id="hSendYajiBtn" style="padding:5px 10px;font-size:10.5px;">📣 叫ぶ!</button>
                </div>
              </div>

              <div class="pc-hotkey-bar">
                <span><kbd>V</kbd> 音声実況</span>
                <span><kbd>C</kbd> カメラ切替</span>
                <span><kbd>Space</kbd> 倍速切替</span>
                <span><kbd>1</kbd>-<kbd>6</kbd> レース中ヤジ</span>
              </div>
            </div>

            <div class="pc-split-side">
              <div class="mg-card" id="horseBetCard" style="gap:6px;padding:8px;">
                <div class="race-bet-tabs" role="group" aria-label="馬券の券種">
                  ${Object.entries(BET_META).map(([k, v]) => `
                    <button type="button" class="race-bet-tab ${betType === k ? 'active' : ''}" data-htype="${k}" aria-pressed="${betType === k}" ${racing ? 'disabled' : ''}>${v.label}<span style="display:block;font-size:8px;opacity:0.85;">${v.desc}</span></button>
                  `).join('')}
                </div>
                <div class="race-ticket-summary" role="status" aria-live="polite" aria-atomic="true" style="display:flex;justify-content:space-between;align-items:center;background:rgba(0,0,0,0.42);border:1px solid rgba(250,204,21,0.35);border-radius:8px;padding:5px 8px;font-size:10.5px;font-weight:900;">
                  <span style="color:#86efac;">買い目: <strong>${choice}</strong></span>
                  <span style="color:#fde047;">${estMult ? `${estMult.toFixed(1)}倍 → 的中¥${estPayout.toLocaleString()}!!` : `${meta.need}頭選択`}</span>
                </div>
                <div id="horseList" role="group" aria-label="出走馬を選択" style="display:flex;flex-direction:column;gap:4px;"></div>
                <div class="race-stake-options" role="group" aria-label="馬券の購入金額" style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;">
                  ${[500, 1000, 3000, 10000].map(v => `<button type="button" class="mg-btn ${betYen === v ? 'cyan' : 'dark'} hBetBtn" data-v="${v}" aria-pressed="${betYen === v}" style="padding:6px 2px;font-size:10px;" ${racing ? 'disabled' : ''}>${v >= 1000 ? `¥${v / 1000}k` : `¥${v}`}</button>`).join('')}
                  <button type="button" class="mg-btn red" id="hBetMaxBtn" aria-label="所持金から購入金額を最大にする" style="padding:6px 2px;font-size:10px;" ${racing ? 'disabled' : ''}>MAX</button>
                </div>
              </div>
            </div>
          </div>
          <div class="pc-split-layout horse-ticket-dock">
            <button type="button" class="mg-btn green" id="horseStartBtn">
              <strong><span>${meta.label}</span><span>${choice}</span><span>¥${betYen.toLocaleString()}</span></strong>
              <small></small>
            </button>
          </div>
        `;

        const start = body.querySelector('#horseStartBtn');
        const refreshTicket = () => {
          const missing = meta.need - picked.length;
          const issue = missing ? `あと${missing}頭必要` : core.getSave().walletYen < betYen ? '所持金不足' : '';
          const action = racing ? '購入済み' : issue || '購入して発走';
          start.disabled = racing;
          start.classList.toggle('needs-selection', !racing && !!issue);
          start.querySelector('small').textContent = `${action}　2周・約4時間・${speedMult}倍速`;
          start.setAttribute('aria-label', `${meta.label}、${spoken || '未選択'}、${betYen.toLocaleString()}円、${action}、2周・約4時間・${speedMult}倍速`);
        };
        refreshTicket();

        const list = body.querySelector('#horseList');
        horses.forEach((h, idx) => {
          const orderPos = picked.indexOf(idx);
          const row = document.createElement('button');
          row.type = 'button';
          row.className = 'racer-row' + (orderPos >= 0 ? ' picked' : '');
          row.dataset.racerIndex = String(idx);
          row.setAttribute('aria-pressed', String(orderPos >= 0));
          row.style.gridTemplateColumns = '24px 18px minmax(0,1fr) 52px 48px';
          row.innerHTML = `
            <div class="gate-badge" style="background:${h.color};color:${h.tCol};">${h.gate}</div>
            <div style="font-size:12px;font-weight:900;color:${h.mark === '◎' ? '#f43f5e' : h.mark === '○' ? '#38bdf8' : '#fde047'};text-align:center;">${h.mark || '·'}</div>
            <div style="min-width:0;">
              <div style="font-weight:900;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${h.name}</div>
              <div style="font-size:8.6px;color:#94a3b8;">騎手:${h.jockey} ｜ 近3:${h.form} ｜ <span style="color:${h.cond.col};font-weight:900;">${h.cond.txt}</span></div>
            </div>
            <div style="font-size:9.5px;color:#93c5fd;text-align:center;font-weight:800;">${h.style}</div>
            <div style="font-weight:900;color:#ffe285;text-align:right;font-size:11px;">${orderPos >= 0 && meta.ordered ? `${orderPos + 1}着` : `${h.odds.toFixed(1)}倍`}</div>
          `;
          row.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            row.click();
          });
          row.addEventListener('click', () => {
            if (racing) return;
            const need = BET_META[betType].need;
            if (need === 1) picked = [idx];
            else if (picked.includes(idx)) picked = picked.filter(x => x !== idx);
            else if (picked.length < need) picked.push(idx);
            else picked = [...picked.slice(1), idx];
            render(`#horseList [data-racer-index="${idx}"]`);
          });
          list.appendChild(row);
        });
        const viewport = body.querySelector('.horse-race-layout');
        viewport.scrollTop = scrollTop;
        if (focusTarget) body.querySelector(focusTarget)?.focus({ preventScroll: true });

        // Wire HUD controls (Voice toggle, Camera mode, Speed 1x/2x/4x)
        const vBtn = body.querySelector('#hVoiceBtn');
        if (vBtn) vBtn.addEventListener('click', () => {
          if (!core.sfx.announcer) return;
          const next = !core.sfx.announcer.isEnabled();
          core.sfx.announcer.setEnabled(next);
          vBtn.textContent = next ? '🎙️実況ON' : '🔇実況OFF';
          vBtn.classList.toggle('on', next);
        });
        const cBtn = body.querySelector('#hCamBtn');
        if (cBtn) cBtn.addEventListener('click', () => {
          camMode = camMode === 'auto' ? 'closeup' : camMode === 'closeup' ? 'aerial' : 'auto';
          cBtn.textContent = camMode === 'auto' ? '🎥TV' : camMode === 'closeup' ? '🎥接写' : '🎥俯瞰';
        });
        const sBtn = body.querySelector('#hSpdBtn');
        if (sBtn) sBtn.addEventListener('click', () => {
          speedMult = speedMult === 1 ? 2 : speedMult === 2 ? 4 : speedMult === 4 ? 8 : 1;
          sBtn.textContent = `⏩${speedMult}×`;
          refreshTicket();
        });

        // Wire Yaji buttons & custom yaji input
        body.querySelectorAll('[data-hyaji]').forEach(btn => btn.addEventListener('click', () => {
          const item = HORSE_YAJI[Number(btn.dataset.hyaji)];
          if (item) fireHorseYaji(item.text);
        }));
        const sendYajiBtn = body.querySelector('#hSendYajiBtn');
        const customYajiIn = body.querySelector('#hCustomYaji');
        if (sendYajiBtn && customYajiIn) {
          const doSend = () => {
            if (customYajiIn.value.trim()) { fireHorseYaji(customYajiIn.value); customYajiIn.value = ''; }
            else { rpg.showToast('📣 ヤジを入力してから送信！'); customYajiIn.focus(); }
          };
          sendYajiBtn.addEventListener('click', doSend);
          customYajiIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSend(); });
        }

        body.querySelectorAll('[data-htype]').forEach(btn => btn.addEventListener('click', () => {
          betType = btn.dataset.htype;
          const need = BET_META[betType].need;
          picked = need === 1 ? [0] : need === 2 ? [0, 1] : [0, 1, 2];
          render(`[data-htype="${betType}"]`);
        }));
        body.querySelectorAll('.hBetBtn').forEach(btn => btn.addEventListener('click', () => {
          betYen = Number(btn.dataset.v);
          render(`.hBetBtn[data-v="${betYen}"]`);
        }));
        const maxB = body.querySelector('#hBetMaxBtn');
        if (maxB) maxB.addEventListener('click', () => {
          const w = core.getSave().walletYen || 0;
          betYen = Math.max(500, Math.min(100000, Math.floor(w / 500) * 500));
          render('#hBetMaxBtn');
        });

        if (horse3d && horse3d.destroy) { horse3d.destroy(); horse3d = null; }
        const cvs = document.getElementById('horseCanvas');
        horse3d = (cvs && window.__JUN_3D && window.__JUN_3D.createHorse3DRenderer) ? window.__JUN_3D.createHorse3DRenderer(cvs) : null;
        if (idleRafId) { cancelAnimationFrame(idleRafId); idleRafId = null; }
        const idleLoop = () => {
          if (racing || !document.getElementById('horseCanvas')) { idleRafId = null; return; }
          drawTrack();
          idleRafId = requestAnimationFrame(idleLoop);
        };
        drawTrack();
        idleRafId = requestAnimationFrame(idleLoop);

        start.addEventListener('click', () => {
          const cur = core.getSave();
          const need = BET_META[betType].need;
          if (picked.length < need) { rpg.showToast(`🐴 ${BET_META[betType].label}は${need}頭選んでください！`); return; }
          if (cur.walletYen < betYen) { rpg.showToast('💸 馬券代が足りない！'); return; }
          cur.walletYen -= betYen; r.horseProfit -= betYen; r.horseRaces += 1;
          core.sfx.init(); core.sfx.billFeed();
          if (idleRafId) { cancelAnimationFrame(idleRafId); idleRafId = null; }
          racing = true; refreshMeta();
          // Reveal live telemetry & yaji deck immediately on start!
          const tel = document.getElementById('horseTelemetry');
          const ydk = document.getElementById('horseYajiDeck');
          const bcd = document.getElementById('horseBetCard');
          if (tel) tel.style.display = 'flex';
          if (ydk) ydk.style.display = 'flex';
          if (bcd) bcd.style.opacity = '0.62';
          body.querySelectorAll('#horseBetCard button').forEach(b => { b.disabled = true; });
          refreshTicket();
          viewport.scrollTop = 0;
          runHorseRace(refreshMeta, render);
        });
      };

      const drawTrack = () => {
        if (horse3d) {
          horse3d.render(horses, picked, racing, { gateOpen, goalFlash, clods, camMode });
          drawHorseMinimap();
          return;
        }
        const cvs = document.getElementById('horseCanvas');
        if (!cvs) return;
        const c = cvs.getContext('2d');
        if (!c) return;
        c.fillStyle = '#14532d'; c.fillRect(0, 0, cvs.width, cvs.height);
      };

      const runHorseRace = (refreshMetaFn, rerenderFn) => {
        const planned = samplePlackettLuce(horses);
        // Authentic ~2-minute (114s) 2-lap race at 1x speed!
        let accSec = 114.0;
        planned.forEach((h, rank) => {
          if (rank > 0) accSec += 0.16 + Math.random() * 0.65;
          h.targetEndSec = accSec;
          h.pos = 0; h.curSpeed = 0; h.laneOffset = 0;
          h.finishOrder = 0; h.finishSec = 0; h.skillActive = false; h.yajiBoost = 0;
          h.styleArc = h.style === '逃げ' ? 11.5 : h.style === '先行' ? 5.2 : h.style === '差し' ? -6.2 : -11.4;
          h.wobblePh = Math.random() * Math.PI * 2;
        });

        clods = []; gateOpen = 0; goalFlash = 0;
        const finished = [];
        let raceSec = 0;
        let settled = false;
        let runoutSec = 0;
        let lastTs = performance.now();
        let slowMoSec = 0;
        let lastLeaderGate = -1;
        let lastPeriodicCallSec = -10;
        let skill1Fired = false, skill2Fired = false;
        const calledMarks = {};

        const logEl = document.getElementById('horseLog');
        const distEl = document.getElementById('horseDistHud');
        const battleBar = document.getElementById('horseBattleBar');
        const battleTxt = document.getElementById('horseBattleTxt');
        const clockTxt = document.getElementById('horseClockTxt');
        const ranksEl = document.getElementById('horseLiveRanks');
        const speedFx = document.getElementById('horseSpeedFx');
        const skillBan = document.getElementById('horseSkillBanner');
        const skillTxt = document.getElementById('horseSkillTxt');
        let skillTimer = null;

        const announce = (telop, speech, opts = {}) => {
          if (logEl) logEl.textContent = telop;
          if (core.sfx.announcer && speech) core.sfx.announcer.say(speech, opts);
        };
        const showSkill = (ho) => {
          ho.skillActive = true;
          if (core.sfx.raceSkill) core.sfx.raceSkill();
          if (core.sfx.whipCrack) core.sfx.whipCrack();
          if (skillTxt) skillTxt.textContent = `⚡ ${ho.gate}番 ${ho.name}（${ho.jockey}）${SKILLS[ho.style] || 'スパート!!'}`;
          if (skillBan) {
            skillBan.classList.add('show');
            clearTimeout(skillTimer);
            skillTimer = setTimeout(() => { if (skillBan) skillBan.classList.remove('show'); }, 2200);
          }
        };

        if (core.sfx.gateOpen) core.sfx.gateOpen();
        if (core.sfx.g1Fanfare) core.sfx.g1Fanfare();
        if (core.sfx.crowdRoar) core.sfx.crowdRoar(0.55);
        announce(
          `🔔 ${raceInfo.title}（${raceInfo.dist}）ガシャン!! 各馬一斉にゲートを飛び出した!!`,
          `さあファンファーレが鳴り響き、${raceInfo.title}、芝${raceInfo.meters}メートル、2周の戦いがスタートしました！各馬きれいなスタートを切りました！`,
          { level: 1, priority: 'urgent' }
        );

        const step = (ts) => {
          if (!document.getElementById('horseCanvas')) {
            if (core.sfx.announcer) core.sfx.announcer.stop();
            return;
          }
          const rawDt = Math.min(0.05, Math.max(0.004, (ts - lastTs) * 0.001));
          lastTs = ts;
          const timeScale = slowMoSec > 0 ? 0.35 : speedMult;
          if (slowMoSec > 0) slowMoSec = Math.max(0, slowMoSec - rawDt);
          const dt = rawDt * timeScale;
          raceSec += dt;
          if (gateOpen < 1) gateOpen = Math.min(1, gateOpen + dt * 3.5);
          if (goalFlash > 0) goalFlash = Math.max(0, goalFlash - rawDt * 2.2);

          let maxPos = 0;
          for (let i = 0; i < horses.length; i++) {
            const h = horses[i];
            if (h.yajiBoost > 0) h.yajiBoost = Math.max(0, h.yajiBoost - rawDt);
            if (h.finishOrder > 0) {
              h.curSpeed = Math.max(0.45, h.curSpeed * Math.pow(0.65, dt));
              h.pos += h.curSpeed * dt;
              h.phase += h.curSpeed * 7.4 * dt;
            } else {
              const u = Math.min(1.03, raceSec / h.targetEndSec);
              // Rich 2-lap pacing curve: front-runners lead Lap 1 & early Lap 2; closers surge from 3rd corner of Lap 2!
              const lap1Style = Math.sin(u * Math.PI) * (1 - u * 0.42) * h.styleArc;
              const lap2Surge = Math.sin(u * Math.PI * 5 + h.wobblePh) * Math.sin(u * Math.PI) * 2.1;
              const yajiMicro = h.yajiBoost > 0 ? 0.28 : 0;
              const ease = u < 0.03 ? (u * u) / 0.03 : u;
              const targetPos = ease * 200.0 + lap1Style + lap2Surge + yajiMicro;
              const prevPos = h.pos;
              const followK = Math.min(0.95, 1 - Math.exp(-3.4 * dt));
              h.pos = Math.max(prevPos + 0.9 * dt, prevPos + (targetPos - prevPos) * followK);
              h.curSpeed = Math.max(0.8, (h.pos - prevPos) / Math.max(0.005, dt));
              // Realistic thoroughbred stride frequency (~2.2–2.6 strides/sec -> phase ~15 rad/sec!)
              h.phase += (12.5 + h.curSpeed * 2.2) * dt;

              // Outer swing on Lap 2 corners 3-4 for 差し & 追込
              const targetLane = ((h.style === '差し' || h.style === '追込') && h.pos > 152) ? 1.45 : (h.style === '逃げ' && h.pos > 10 ? -0.55 : 0);
              h.laneOffset += (targetLane - h.laneOffset) * Math.min(1, dt * 1.4);

              if (h.pos >= 200) {
                finished.push(h);
                h.finishOrder = finished.length;
                h.finishSec = raceSec;
                if (finished.length === 1) {
                  goalFlash = 1.0;
                  slowMoSec = 0.55;
                  if (core.sfx.boatHorn) core.sfx.boatHorn();
                  if (core.sfx.crowdRoar) core.sfx.crowdRoar(1.0);
                }
              }
            }
            if (h.pos > maxPos) maxPos = h.pos;
            // Spawn 3D turf clods along the oval behind galloping hooves!
            if (horse3d && horse3d.sampleHorseOval && Math.random() < (h.skillActive ? 0.48 : 0.24)) {
              const hp = horse3d.sampleHorseOval(Math.max(0, h.pos - 0.3), i, h.laneOffset || 0);
              clods.push({
                x: hp.x + (Math.random() - 0.5) * 0.4, y: 0.22 + Math.random() * 0.18, z: hp.z + (Math.random() - 0.5) * 0.4,
                vx: -Math.cos(hp.yaw) * 0.08 + (Math.random() - 0.5) * 0.04,
                vy: 0.07 + Math.random() * 0.06,
                vz: Math.sin(hp.yaw) * 0.08 + (Math.random() - 0.5) * 0.04,
                col: Math.random() < 0.55 ? [0.18, 0.48, 0.20] : [0.46, 0.34, 0.20],
                life: 0.50
              });
            }
          }

          clods.forEach(cl => { cl.x += cl.vx; cl.y += cl.vy; cl.z += cl.vz; cl.vy -= 0.007; cl.life -= 0.025; });
          clods = clods.filter(cl => cl.life > 0 && cl.y > 0.02);
          drawTrack();

          // Live sorted order & battle intensity telemetry
          const sorted = [...horses].sort((a, b) => (a.finishOrder || 99) - (b.finishOrder || 99) || b.pos - a.pos);
          const leadH = sorted[0], secH = sorted[1], thirdH = sorted[2];
          const gap12 = Math.max(0, leadH.pos - secH.pos);
          const leadPt = horse3d && horse3d.sampleHorseOval ? horse3d.sampleHorseOval(Math.max(0, leadH.pos), leadH.gate - 1, leadH.laneOffset || 0) : { lapNum: leadH.pos >= 100 ? 2 : 1, section: '直線' };
          const remM = Math.max(0, Math.round(((200 - Math.min(200, maxPos)) / 200) * raceInfo.meters));

          if (speedFx) speedFx.classList.toggle('active', maxPos >= 170 && finished.length === 0);
          if (distEl) {
            distEl.textContent = finished.length > 0
              ? `🏁 GOAL!! 写真判定＆ウイニングラン`
              : `${leadPt.lapNum === 2 ? '🔥2周目' : '1周目'} ${leadPt.section} ｜ 残り ${remM}m`;
          }
          if (clockTxt) clockTxt.textContent = fmtRaceClock(raceSec);
          if (battleTxt && battleBar) {
            const hot = gap12 < 0.45 || maxPos >= 170;
            battleBar.classList.toggle('hot', hot);
            battleTxt.textContent = finished.length > 0
              ? `🏁 1着 ${finished[0].gate}番 ${finished[0].name} ゴール通過!!`
              : gap12 < 0.14 ? `🔥 ハナ差の壮絶な叩き合い!! (${leadH.gate}番 vs ${secH.gate}番)`
                : gap12 < 0.35 ? `🔥 クビ差の大接戦!! (${leadH.gate}番・${secH.gate}番)`
                  : gap12 < 0.85 ? `⚡ ${secH.gate}番が急接近!! 差は${formatHorseGap(gap12)}`
                    : `💨 ${leadH.gate}番 ${leadH.name} が${formatHorseGap(gap12)}リード`;
          }
          if (ranksEl) {
            ranksEl.innerHTML = sorted.map((ho, idx) => {
              const mine = picked.includes(ho.gate - 1);
              const gStr = idx === 0 ? '先頭' : formatHorseGap(Math.max(0, leadH.pos - ho.pos));
              return `
                <div class="race-rank-chip ${mine ? 'mine' : ''}">
                  <span style="color:#94a3b8;font-size:9px;">${idx + 1}</span>
                  <span style="background:${ho.color};color:${ho.tCol};font-size:9px;font-weight:900;padding:0 4px;border-radius:3px;">${ho.gate}</span>
                  <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ho.name.slice(0, 5)}</span>
                  <span class="r-gap">${gStr}</span>
                </div>
              `;
            }).join('');
          }

          // Skill Cut-ins in Lap 2 4th Corner & Final 350m!
          if (!skill1Fired && maxPos >= 166) {
            skill1Fired = true;
            showSkill(leadH);
          }
          if (!skill2Fired && maxPos >= 182) {
            skill2Fired = true;
            showSkill(secH || leadH);
          }

          // ===== AUTHENTIC 2-LAP JAPANESE SPORTS ANNOUNCER SCRIPT =====
          const gapSpoken = formatHorseGap(gap12).replace('½馬', '半馬身').replace('馬', '馬身');
          if (finished.length === 0) {
            if (!calledMarks.c1 && maxPos >= 10) {
              calledMarks.c1 = true;
              announce(
                `🎙️ 1周目第1コーナーへ！先頭は${leadH.gate}番 ${leadH.name}、2番手${secH.gate}番 ${secH.name}！`,
                `1周目の第1コーナーへと向かいます。先手を奪ったのは${leadH.gate}番${leadH.name}、騎手は${leadH.jockey}。${gapSpoken}差で${secH.gate}番${secH.name}が続いています。`,
                { level: 1, priority: 'normal' }
              );
            } else if (!calledMarks.back1 && maxPos >= 38) {
              calledMarks.back1 = true;
              announce(
                `🎙️ 1周目・向正面！先頭${leadH.gate}番 ${leadH.name}、差は${formatHorseGap(gap12)}！後続も脚を溜める！`,
                `各馬、1周目の向正面に入りました。先頭は依然${leadH.gate}番${leadH.name}。2番手に${secH.gate}番${secH.name}、3番手に${thirdH.gate}番${thirdH.name}がつけています。`,
                { level: 1, priority: 'normal' }
              );
            } else if (!calledMarks.c31 && maxPos >= 66) {
              calledMarks.c31 = true;
              announce(
                `🎙️ 1周目第3〜4コーナー！正面スタンド前へ！先頭${leadH.gate}番！`,
                `1周目の第3コーナーから第4コーナーをカーブして、各馬まもなく正面スタンド前へと向かいます。`,
                { level: 1, priority: 'normal' }
              );
            } else if (!calledMarks.lap2 && maxPos >= 98) {
              calledMarks.lap2 = true;
              if (core.sfx.crowdRoar) core.sfx.crowdRoar(0.6);
              announce(
                `🔥 正面スタンド前通過!! ここからファイナルラップ（残り1周・1200m）!! 先頭${leadH.gate}番 ${leadH.name}!!`,
                `正面スタンド前を通過して、ここからファイナルラップ！残り1周に入ります！先頭は${leadH.gate}番${leadH.name}、${gapSpoken}差で${secH.gate}番${secH.name}！`,
                { level: 2, priority: 'urgent' }
              );
            } else if (!calledMarks.back2 && maxPos >= 136) {
              calledMarks.back2 = true;
              announce(
                `⚡ 2周目・向正面!! 徐々にペースアップ！先頭${leadH.gate}番、2番手${secH.gate}番が詰める！`,
                `2周目の向正面！ここから徐々にペースが上がっていきます！先頭${leadH.gate}番${leadH.name}に、${secH.gate}番${secH.name}がじわじわと差を詰めていく！`,
                { level: 2, priority: 'normal' }
              );
            } else if (!calledMarks.c34 && maxPos >= 160) {
              calledMarks.c34 = true;
              if (core.sfx.crowdRoar) core.sfx.crowdRoar(0.78);
              announce(
                `🔥 ファイナルラップ第3〜4コーナー!! 残り600m標識通過！後続が一気に仕掛ける!!`,
                `残り600メートルを通過して第3コーナーから第4コーナー！さあ勝負どころ！外から各馬が一気に進出していきます！`,
                { level: 2, priority: 'urgent' }
              );
            } else if (!calledMarks.home && maxPos >= 174) {
              calledMarks.home = true;
              if (core.sfx.crowdRoar) core.sfx.crowdRoar(0.95);
              announce(
                `🔥 第4コーナーを回って最後の直線!! 残り400m！${leadH.gate}番 ${leadH.name} vs ${secH.gate}番 ${secH.name}!!`,
                `第4コーナーを回って最後の直線！残り400メートル！先頭は${leadH.gate}番${leadH.name}！外から${secH.gate}番${secH.name}が猛然と追い込んでくる！`,
                { level: 3, priority: 'urgent' }
              );
            } else if (!calledMarks.f200 && maxPos >= 187) {
              calledMarks.f200 = true;
              if (core.sfx.whipCrack) core.sfx.whipCrack();
              announce(
                `🔥🔥 残り200m!! 並んだ並んだ!! ${leadH.gate}番 ${leadH.name} と ${secH.gate}番 ${secH.name} の壮絶な叩き合い!!`,
                `残り200メートルを切った！並んだ並んだ！${leadH.gate}番${leadH.name}か、${secH.gate}番${secH.name}か！壮絶な叩き合いだ！`,
                { level: 3, priority: 'urgent' }
              );
            } else if (raceSec - lastPeriodicCallSec >= 11 && maxPos > 14 && maxPos < 185) {
              // Regular live position & overtake updates during the 2-minute race!
              lastPeriodicCallSec = raceSec;
              const leadChanged = lastLeaderGate !== -1 && lastLeaderGate !== leadH.gate;
              if (leadChanged) {
                announce(
                  `⚡ 先頭交代!! ${leadH.gate}番 ${leadH.name} が前に出た!! 2番手${secH.gate}番と${formatHorseGap(gap12)}差!`,
                  `おっとここで先頭が変わった！${leadH.gate}番${leadH.name}が先頭に立ちました！2番手${secH.gate}番${secH.name}とは${gapSpoken}の差です！`,
                  { level: maxPos > 120 ? 2 : 1, priority: 'normal' }
                );
              } else {
                const battleCall = gap12 < 0.35
                  ? `${leadH.gate}番${leadH.name}と${secH.gate}番${secH.name}、馬体を併せての激しい競り合いです！`
                  : `現在の順位は、1番手${leadH.gate}番${leadH.name}、2番手${secH.gate}番${secH.name}、3番手${thirdH.gate}番${thirdH.name}で進んでいます。`;
                announce(`🎙️ ${leadPt.lapNum}周目${leadPt.section}：1位${leadH.gate}番・2位${secH.gate}番(${formatHorseGap(gap12)})・3位${thirdH.gate}番`, battleCall, { level: maxPos > 110 ? 2 : 1, priority: 'normal' });
              }
            }
            lastLeaderGate = leadH.gate;
          } else if (!calledMarks.goal1) {
            calledMarks.goal1 = true;
            const w1 = finished[0];
            announce(
              `📸 ゴォーールイン!! 1着 ${w1.gate}番 ${w1.name}（${w1.jockey}）が駆け抜けた!!`,
              `ゴォーールイン！1着で駆け抜けたのは、${w1.gate}番${w1.name}！鞍上${w1.jockey}、見事な勝利です！`,
              { level: 4, priority: 'urgent' }
            );
          }

          if (finished.length === 6 && !settled) {
            settled = true;
            const [w1, w2, w3] = finished;
            const top2 = [w1.gate - 1, w2.gate - 1];
            const top3 = [w1.gate - 1, w2.gate - 1, w3.gate - 1];
            const diffS = w2.finishSec - w1.finishSec;
            const margin = diffS <= 0.08 ? 'ハナ差' : diffS <= 0.22 ? 'クビ差' : diffS <= 0.45 ? '1馬身差' : `${Math.min(9, Math.round(diffS * 2.8))}馬身差`;
            let wonYen = 0;
            const mult = calcHorseOdds(betType, picked);
            if (betType === 'win' && picked[0] === w1.gate - 1) wonYen = Math.round(betYen * mult);
            else if (betType === 'place' && top3.includes(picked[0])) wonYen = Math.round(betYen * mult);
            else if (betType === 'quinella' && top2.includes(picked[0]) && top2.includes(picked[1])) wonYen = Math.round(betYen * mult);
            else if (betType === 'exacta' && picked[0] === w1.gate - 1 && picked[1] === w2.gate - 1) wonYen = Math.round(betYen * mult);
            else if (betType === 'wide' && top3.includes(picked[0]) && top3.includes(picked[1])) wonYen = Math.round(betYen * mult);
            else if (betType === 'trifecta' && picked[0] === w1.gate - 1 && picked[1] === w2.gate - 1 && picked[2] === w3.gate - 1) wonYen = Math.round(betYen * mult);

            const cur = core.getSave();
            if (wonYen > 0) {
              cur.walletYen += wonYen; r.horseProfit += wonYen;
              core.sfx.jackpotFanfare(); core.shiftPsyche(12, 10);
              logEl.textContent = `🎉 ${BET_META[betType].label}的中!! 確定 ${w1.gate}-${w2.gate}-${w3.gate}(${margin}) → ¥${wonYen.toLocaleString()}!!`;
              rpg.addDiary(`競馬${BET_META[betType].label}的中!! ${w1.gate}-${w2.gate}-${w3.gate} (+¥${(wonYen - betYen).toLocaleString()})`);
              rpg.showToast(`🏇 ${BET_META[betType].label}的中!! +¥${wonYen.toLocaleString()}!!`);
            } else {
              core.sfx.puchun(); core.shiftPsyche(-8, 6);
              logEl.textContent = `💀 不的中… 確定 ${w1.gate}-${w2.gate}-${w3.gate}(${margin})。馬券は紙クズに…`;
              rpg.addDiary(`競馬ハズレ ${w1.gate}-${w2.gate}-${w3.gate} (-¥${betYen.toLocaleString()})`);
            }
            r.hp = rpg.clampHp(r.hp - 8);
            rpg.advanceTimeSlot(1); refreshMetaFn();
          }

          if (settled) runoutSec += rawDt;
          if (!settled || runoutSec < 3.6) {
            rafId = requestAnimationFrame(step);
          } else {
            racing = false;
            generateRace();
            if (document.getElementById('horseCanvas')) rerenderFn();
          }
        };
        rafId = requestAnimationFrame(step);
      };

      render();
    }, () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (idleRafId) cancelAnimationFrame(idleRafId);
      if (horse3d && horse3d.destroy) { horse3d.destroy(); horse3d = null; }
      if (core.sfx.announcer) core.sfx.announcer.stop();
    });
  }

  // =========================================================
  // 3. 🚤 REALISTIC 3D 2-LAP BOAT RACING (HYDRO DOPA 3D BOAT)
  //    - Full 2-Lap (~2-Minute at 1x speed) Oval Water Race!
  //    - Rebalanced ~75% BOATRACE RTP, Staggered Slow vs Dash Start,
  //    - Live Leaderboard/Gaps, Oval Minimap, Authentic Voice Announcer & Yaji!
  // =========================================================
  function openBoat() {
    const { core, rpg } = getCtx();
    const s = core.getSave();
    const r = rpg.ensureRpgState(s);
    const BOAT_COLS = ['#ffffff', '#111827', '#ef4444', '#2563eb', '#eab308', '#16a34a'];
    const BOAT_TCOLS = ['#111', '#fff', '#fff', '#fff', '#111', '#fff'];
    const PILOTS = ['峰ドパ', '桐生カズ', '毒島マコト', '松井シゲル', '白井エイジ', '瓜生マス'];
    const WINDS = [
      { txt: '追い風2m・イン有利', dashBoost: 0.96 },
      { txt: '無風・実力勝負', dashBoost: 1.00 },
      { txt: '向かい風4m・カドまくり警戒!', dashBoost: 1.08 },
      { txt: '向かい風6m・荒れ水面(万舟注意!)', dashBoost: 1.15 }
    ];
    const BOAT_YAJI = [
      { label: '🌊 まくれぇぇ!!', text: '外から全速でまくれぇぇ!!' },
      { label: '🔥 イン逃げろ!!', text: 'インから先マイ!! 絶対逃げ切れ!!' },
      { label: '⚡ 差し込め!!', text: 'そこが空いたぞ!! 鋭く差し込めぇ!!' },
      { label: '🤬 握りすぎだコラ!!', text: 'おいターン膨らむな!! ちゃんと回れコラ!!' },
      { label: '💸 万舟たのむ!!', text: '頼むそのまま決まってくれ!! 万舟券だ!!' },
      { label: '🚤 モンキー決めろ!!', text: '全速モンキーターンぶちかませぇ!!' }
    ];
    const BET_META = {
      win:      { label: '単勝', need: 1, ordered: false, desc: '1着当て' },
      quinella: { label: '2連複', need: 2, ordered: false, desc: '1-2着順不同' },
      exacta:   { label: '2連単', need: 2, ordered: true,  desc: '1着→2着' },
      wide:     { label: '拡連複', need: 2, ordered: false, desc: '3着以内2艇' },
      trifecta: { label: '3連単', need: 3, ordered: true,  desc: '万舟狙い!' }
    };

    let boats = [];
    let sprays = [];
    let windInfo = WINDS[0];
    let betType = 'exacta';
    let picked = [0, 1];
    let betYen = 1000;
    let racing = false;
    let goalFlash = 0;
    let speedMult = 2; // default 2x (~1 min); 1x = ~2 min authentic 2-lap boat race!
    let camMode = 'auto';
    let rafId = null;
    let idleRafId = null;
    let formationLabel = '枠なり 3対3';
    let lastYajiAt = 0;
    let yajiCount = 0;

    const calcBoatTicketOdds = (type, picks) => {
      if (!boats.length || !picks.length) return 0;
      if (type === 'win' && picks.length >= 1) return boats[picks[0]].odds;
      if (type === 'quinella' && picks.length >= 2) {
        const p1 = boats[picks[0]].prob, p2 = boats[picks[1]].prob;
        const pQ = p1 * (p2 / Math.max(0.01, 1 - p1)) + p2 * (p1 / Math.max(0.01, 1 - p2));
        return Math.max(1.8, Math.min(160, +(0.75 / Math.max(0.002, pQ)).toFixed(1)));
      }
      if (type === 'exacta' && picks.length >= 2) {
        const p1 = boats[picks[0]].prob, p2 = boats[picks[1]].prob;
        const pEx = p1 * (p2 / Math.max(0.01, 1 - p1));
        return Math.max(2.0, Math.min(250, +(0.75 / Math.max(0.001, pEx)).toFixed(1)));
      }
      if (type === 'wide' && picks.length >= 2) {
        const p1 = boats[picks[0]].prob, p2 = boats[picks[1]].prob;
        const pW = Math.min(0.68, (p1 * p2 * 5.0) / Math.max(0.05, 1 - (p1 + p2) * 0.4));
        return Math.max(1.2, Math.min(40, +(0.76 / Math.max(0.015, pW)).toFixed(1)));
      }
      if (type === 'trifecta' && picks.length >= 3) {
        const p1 = boats[picks[0]].prob, p2 = boats[picks[1]].prob, p3 = boats[picks[2]].prob;
        const pTri = p1 * (p2 / Math.max(0.01, 1 - p1)) * (p3 / Math.max(0.01, 1 - p1 - p2));
        return Math.max(4.0, Math.min(600, +(0.75 / Math.max(0.0004, pTri)).toFixed(1)));
      }
      return 0;
    };

    const genBoats = () => {
      windInfo = WINDS[Math.floor(Math.random() * WINDS.length)];
      const courseW = [0.35, 0.18, 0.15, 0.14, 0.10, 0.08];
      const names = [...PILOTS].sort(() => Math.random() - 0.5);
      const classes = ['A1', 'A1', 'A2', 'A2', 'B1', 'B1'].sort(() => Math.random() - 0.5);
      const fRoll = Math.random();
      const dashStartIdx = fRoll < 0.72 ? 3 : fRoll < 0.88 ? 4 : 2;
      formationLabel = dashStartIdx === 3 ? '枠なり 3対3 (4カド)' : dashStartIdx === 4 ? '4対2 (5カド)' : '2対4 (3カド攻め!)';

      const rawBoats = courseW.map((cw, i) => {
        const motor = 30 + Math.floor(Math.random() * 26);
        const cls = classes[i];
        const clsMult = cls === 'A1' ? 1.24 : cls === 'A2' ? 1.0 : 0.78;
        const motorMult = 0.84 + (motor - 30) * 0.013;
        const isDash = i >= dashStartIdx;
        const isKado = i === dashStartIdx;
        const weight = cw * clsMult * motorMult * (isDash ? windInfo.dashBoost : 1.0);
        const startProg = isDash
          ? -(17.5 + (i - dashStartIdx) * 3.1 + Math.random() * 1.4)
          : -(7.2 + i * 2.1 + Math.random() * 1.1);
        const approach = isKado ? '🔥カド' : isDash ? '⚡ダッシュ' : 'スロー';
        const exhTime = (6.84 - (motor - 30) * 0.006 - (cls === 'A1' ? 0.04 : 0) + (Math.random() - 0.5) * 0.04).toFixed(2);
        const avgSt = (0.18 - (cls === 'A1' ? 0.04 : cls === 'A2' ? 0.02 : 0) + (Math.random() - 0.5) * 0.03).toFixed(2);
        return {
          lane: i + 1, name: names[i], cls, motor, exhTime, avgSt, weight, prob: 0, odds: 2.0,
          color: BOAT_COLS[i], tCol: BOAT_TCOLS[i],
          startProg, isDash, isKado, approach,
          progress: startProg, curSpeed: 0, turnDrift: 0, finished: 0,
          targetEndSec: 112, slitSec: 9.0, skillActive: false, yajiBoost: 0
        };
      });
      const sumW = rawBoats.reduce((a, b) => a + b.weight, 0);
      rawBoats.forEach(bt => {
        bt.prob = bt.weight / sumW;
        bt.odds = Math.max(1.4, Math.min(45, +(0.75 / bt.prob).toFixed(1)));
      });
      boats = rawBoats;
      sprays = []; goalFlash = 0; yajiCount = 0;
      const need = BET_META[betType].need;
      picked = need === 1 ? [0] : need === 2 ? [0, 1] : [0, 1, 2];
    };
    genBoats();

    const formatBoatGap = (diffP) => {
      const len = diffP * 1.35;
      if (len < 0.2) return '舳先';
      if (len < 0.7) return '½艇';
      return `${len.toFixed(1)}艇`;
    };

    let boat3d = null;
    rpg.openSubView('🚤 HYDRO DOPA 3D 競艇', (body, refreshMeta) => {

      const drawBoatMinimap = () => {
        const mc = document.getElementById('boatMiniMap');
        if (!mc || !boat3d || !boat3d.sampleOval) return;
        const c = mc.getContext('2d');
        if (!c) return;
        const w = mc.width, h = mc.height;
        c.clearRect(0, 0, w, h);
        c.strokeStyle = 'rgba(56, 189, 248, 0.72)';
        c.lineWidth = 5;
        c.beginPath();
        for (let k = 0; k <= 40; k++) {
          const pt = boat3d.sampleOval((k / 40) * 100, 2.5, 0);
          const mx = w * 0.5 + pt.x * 2.15;
          const my = h * 0.5 + pt.z * 2.15;
          if (k === 0) c.moveTo(mx, my); else c.lineTo(mx, my);
        }
        c.closePath(); c.stroke();
        // Turn marks & Start/Finish line
        c.fillStyle = '#fb923c';
        c.beginPath(); c.arc(w * 0.5 - 12.5 * 2.15, h * 0.5, 2.8, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(w * 0.5 + 12.5 * 2.15, h * 0.5, 2.8, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#fde047'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(w * 0.5, h * 0.5 + 8); c.lineTo(w * 0.5, h * 0.5 + 24); c.stroke();

        boats.forEach((bt, i) => {
          const pt = boat3d.sampleOval(bt.progress, i, bt.turnDrift || 0);
          const mx = Math.max(5, Math.min(w - 5, w * 0.5 + pt.x * 2.15));
          const my = Math.max(5, Math.min(h - 5, h * 0.5 + pt.z * 2.15));
          c.fillStyle = bt.color;
          c.beginPath(); c.arc(mx, my, picked.includes(i) ? 4.2 : 3.2, 0, Math.PI * 2); c.fill();
          c.strokeStyle = picked.includes(i) ? '#fde047' : '#000';
          c.lineWidth = picked.includes(i) ? 1.5 : 0.8;
          c.stroke();
        });
      };

      const fireBoatYaji = (txt) => {
        const clean = String(txt || '').trim().slice(0, 32);
        if (!clean) return;
        spawnYajiBubble(document.getElementById('boatYajiLayer'), clean);
        yajiCount++;
        core.sfx.init();
        if (core.sfx.announcer) core.sfx.announcer.yaji(clean);
        else if (core.sfx.yajiShout) core.sfx.yajiShout();
        const now = Date.now();
        if (racing && now - lastYajiAt > 4200) {
          lastYajiAt = now;
          picked.forEach(idx => {
            if (boats[idx] && boats[idx].finished === 0) boats[idx].yajiBoost = 1.8;
          });
          if (yajiCount % 3 === 1 && core.sfx.announcer) {
            setTimeout(() => {
              if (racing && core.sfx.announcer) {
                core.sfx.announcer.say('スタンドから激しい声援とヤジが水面へ飛んでいます！', { level: 2, priority: 'normal' });
              }
            }, 900);
          }
        }
      };

      const render = () => {
        const meta = BET_META[betType];
        const estMult = picked.length === meta.need ? calcBoatTicketOdds(betType, picked) : 0;
        const estPay = estMult ? Math.round(betYen * estMult) : 0;
        const sep = meta.ordered ? ' → ' : ' - ';
        const voiceOn = !core.sfx.announcer || core.sfx.announcer.isEnabled();
        const camLbl = camMode === 'auto' ? '🎥TV' : camMode === 'closeup' ? '🎥接写' : '🎥俯瞰';

        body.innerHTML = `
          <div class="pc-split-layout race-screen-layout boat-race-layout">
            <div class="pc-split-main">
              <div class="race-stage-wrap">
                <canvas id="boatCanvas" role="img" aria-label="競艇レースの3D映像。画面上部にレース状況、右下にコース図を表示します。" class="race-canvas" width="360" height="226" style="height:226px;background:#082f49;border-color:#38bdf8;"></canvas>
                <div class="race-speed-overlay" id="boatSpeedFx"></div>
                <div class="race-yaji-layer" id="boatYajiLayer"></div>
                <div id="boatPhaseHud" style="position:absolute;top:6px;left:6px;font-size:10px;font-weight:900;color:#7dd3fc;background:rgba(4,10,22,0.78);border:1px solid rgba(56,189,248,0.38);padding:2px 7px;border-radius:6px;pointer-events:none;z-index:6;">🚤 2周戦｜${formationLabel}</div>
                <div class="race-ctrl-bar">
                  <button type="button" class="race-ctrl-pill ${voiceOn ? 'on' : ''}" id="bVoiceBtn" aria-label="音声実況を切り替え" aria-pressed="${voiceOn}">${voiceOn ? '🎙️実況ON' : '🔇実況OFF'}</button>
                  <button type="button" class="race-ctrl-pill" id="bCamBtn" aria-label="カメラアングルを切り替え">${camLbl}</button>
                  <button type="button" class="race-ctrl-pill" id="bSpdBtn" aria-label="レース速度を切り替え">⏩${speedMult}×</button>
                </div>
                <canvas id="boatMiniMap" class="race-minimap" width="96" height="54"></canvas>
                <div class="race-skill-banner" id="boatSkillBanner" style="background:linear-gradient(90deg,rgba(8,47,73,0.94),rgba(2,132,199,0.94),rgba(250,204,21,0.95));"><span id="boatSkillTxt">🌊 モンキーターン炸裂!!</span><span style="font-size:10px;color:#fef08a;">TURN!</span></div>
              </div>

              <div class="race-log" id="boatLog" role="status" aria-live="polite" aria-atomic="true" style="font-size:11px;line-height:1.35;">🎙️ 【${formationLabel}・2周レース】${windInfo.txt}！スロー逃げか、後方ダッシュのカドまくりか!?</div>

              <div class="race-telemetry-card" id="boatTelemetry" style="${racing ? '' : 'display:none;'}">
                <div class="race-battle-bar" id="boatBattleBar">
                  <span id="boatBattleTxt">⏱️ スタート展示→スリット接近中…</span>
                  <span id="boatClockTxt" style="font-variant-numeric:tabular-nums;color:#7dd3fc;">00:00</span>
                </div>
                <div class="race-live-ranks" id="boatLiveRanks"></div>
              </div>

              <div class="race-yaji-deck" id="boatYajiDeck" style="${racing ? '' : 'display:none;'}">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:900;color:#7dd3fc;">
                  <span>📣 水面スタンドからヤジ・声援を飛ばす！</span>
                  <span style="font-size:9px;color:#94a3b8;">押すと弾幕＆声援発動!</span>
                </div>
                <div class="race-yaji-grid">
                  ${BOAT_YAJI.map((y, idx) => `<button class="race-yaji-btn" data-byaji="${idx}">${y.label}</button>`).join('')}
                </div>
                <div class="race-yaji-input-row">
                  <input class="race-yaji-input" id="bCustomYaji" maxlength="28" placeholder="オリジナルヤジを入力（例：4カドぶちかませ!!）" />
                  <button class="mg-btn gold" id="bSendYajiBtn" style="padding:5px 10px;font-size:10.5px;">📣 叫ぶ!</button>
                </div>
              </div>

              <div class="pc-hotkey-bar">
                <span><kbd>V</kbd> 音声実況</span>
                <span><kbd>C</kbd> カメラ切替</span>
                <span><kbd>Space</kbd> 倍速切替</span>
                <span><kbd>1</kbd>-<kbd>6</kbd> レース中ヤジ</span>
              </div>
            </div>

            <div class="pc-split-side">
              <div class="mg-card" id="boatBetCard" style="gap:6px;padding:8px;">
                <div class="race-bet-tabs boat-bet-tabs" role="group" aria-label="舟券の券種" style="display:grid;grid-template-columns:repeat(5,1fr);gap:3px;">
                  ${Object.entries(BET_META).map(([k, v]) => `
                    <button type="button" class="race-bet-tab ${betType === k ? 'active' : ''}" data-btype="${k}" aria-pressed="${betType === k}" style="padding:5px 2px;font-size:9.8px;" ${racing ? 'disabled' : ''}>${v.label}<span style="display:block;font-size:7.5px;opacity:0.85;">${v.desc}</span></button>
                  `).join('')}
                </div>
                <div class="race-ticket-summary" role="status" aria-live="polite" aria-atomic="true" style="display:flex;justify-content:space-between;align-items:center;background:rgba(0,0,0,0.42);border:1px solid rgba(56,189,248,0.4);border-radius:8px;padding:5px 8px;font-size:10.5px;font-weight:900;">
                  <span style="color:#7dd3fc;">買い目: <strong>${picked.length ? picked.map(x => x + 1).join(sep) : '未選択'}</strong></span>
                  <span style="color:#fde047;">${estMult ? `${estMult.toFixed(1)}倍${estMult >= 10 ? '🔥万舟' : ''} → ¥${estPay.toLocaleString()}` : `${meta.need}艇選択`}</span>
                </div>
                <div id="boatList" role="group" aria-label="出走艇を選択" style="display:flex;flex-direction:column;gap:4px;"></div>
                <div class="race-stake-options" role="group" aria-label="舟券の購入金額" style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;">
                  ${[500, 1000, 3000, 10000].map(v => `<button type="button" class="mg-btn ${betYen === v ? 'cyan' : 'dark'} bBetBtn" data-v="${v}" aria-pressed="${betYen === v}" style="padding:6px 2px;font-size:10px;" ${racing ? 'disabled' : ''}>${v >= 1000 ? `¥${v / 1000}k` : `¥${v}`}</button>`).join('')}
                  <button type="button" class="mg-btn red" id="bBetMaxBtn" aria-label="所持金から購入金額を最大にする" style="padding:6px 2px;font-size:10px;" ${racing ? 'disabled' : ''}>MAX</button>
                </div>
                <button type="button" class="mg-btn cyan" id="boatStartBtn" style="padding:10px;" ${racing ? 'disabled' : ''}>🌊 ${meta.label} 舟券購入＆2周レース発走!! (-¥${betYen.toLocaleString()})<br><small style="opacity:0.88;">⏰約4時間 / 現在${speedMult}×（右上の⏩で1〜8×切替）</small></button>
              </div>
            </div>
          </div>
        `;

        const list = body.querySelector('#boatList');
        boats.forEach((bt, idx) => {
          const orderPos = picked.indexOf(idx);
          const row = document.createElement('button');
          row.type = 'button';
          row.className = 'racer-row' + (orderPos >= 0 ? ' picked' : '');
          row.dataset.racerIndex = String(idx);
          row.setAttribute('aria-pressed', String(orderPos >= 0));
          row.style.gridTemplateColumns = '24px minmax(0,1fr) 76px 46px';
          row.innerHTML = `
            <div class="gate-badge" style="background:${bt.color};color:${bt.tCol};">${bt.lane}</div>
            <div style="min-width:0;">
              <div style="font-weight:900;font-size:11px;">${bt.name} <span style="font-size:9px;color:${bt.cls === 'A1' ? '#fde047' : '#93c5fd'};">(${bt.cls})</span></div>
              <div style="font-size:8.6px;color:#94a3b8;">展示:${bt.exhTime} ｜ ST:${bt.avgSt} ｜ 機${bt.motor}%</div>
            </div>
            <div style="font-size:9.5px;color:${bt.isDash ? '#fca5a5' : '#cbd5e1'};text-align:center;font-weight:900;">${bt.approach}</div>
            <div style="font-weight:900;color:#ffe285;text-align:right;font-size:11px;">${orderPos >= 0 && meta.ordered ? `${orderPos + 1}着` : `${bt.odds.toFixed(1)}倍`}</div>
          `;
          row.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            row.click();
          });
          row.addEventListener('click', () => {
            if (racing) return;
            const maxP = BET_META[betType].need;
            if (maxP === 1) picked = [idx];
            else if (picked.includes(idx)) picked = picked.filter(x => x !== idx);
            else if (picked.length < maxP) picked.push(idx);
            else picked = [...picked.slice(1), idx];
            render();
            const nextRow = body.querySelector('.racer-row[data-racer-index="' + idx + '"]');
            if (nextRow) nextRow.focus({ preventScroll: true });
          });
          list.appendChild(row);
        });

        // Wire HUD controls
        const vBtn = body.querySelector('#bVoiceBtn');
        if (vBtn) vBtn.addEventListener('click', () => {
          if (!core.sfx.announcer) return;
          const next = !core.sfx.announcer.isEnabled();
          core.sfx.announcer.setEnabled(next);
          vBtn.textContent = next ? '🎙️実況ON' : '🔇実況OFF';
          vBtn.classList.toggle('on', next);
        });
        const cBtn = body.querySelector('#bCamBtn');
        if (cBtn) cBtn.addEventListener('click', () => {
          camMode = camMode === 'auto' ? 'closeup' : camMode === 'closeup' ? 'aerial' : 'auto';
          cBtn.textContent = camMode === 'auto' ? '🎥TV' : camMode === 'closeup' ? '🎥接写' : '🎥俯瞰';
        });
        const sBtn = body.querySelector('#bSpdBtn');
        if (sBtn) sBtn.addEventListener('click', () => {
          speedMult = speedMult === 1 ? 2 : speedMult === 2 ? 4 : speedMult === 4 ? 8 : 1;
          sBtn.textContent = `⏩${speedMult}×`;
        });

        // Wire Yaji buttons & custom input
        body.querySelectorAll('[data-byaji]').forEach(btn => btn.addEventListener('click', () => {
          const item = BOAT_YAJI[Number(btn.dataset.byaji)];
          if (item) fireBoatYaji(item.text);
        }));
        const sendBBtn = body.querySelector('#bSendYajiBtn');
        const customBIn = body.querySelector('#bCustomYaji');
        if (sendBBtn && customBIn) {
          const doSend = () => {
            if (customBIn.value.trim()) { fireBoatYaji(customBIn.value); customBIn.value = ''; }
            else { rpg.showToast('📣 ヤジを入力してから送信！'); customBIn.focus(); }
          };
          sendBBtn.addEventListener('click', doSend);
          customBIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSend(); });
        }

        body.querySelectorAll('[data-btype]').forEach(btn => btn.addEventListener('click', () => {
          betType = btn.dataset.btype;
          const need = BET_META[betType].need;
          picked = need === 1 ? [0] : need === 2 ? [0, 1] : [0, 1, 2];
          render();
        }));
        body.querySelectorAll('.bBetBtn').forEach(btn => btn.addEventListener('click', () => { betYen = Number(btn.dataset.v); render(); }));
        const bMax = body.querySelector('#bBetMaxBtn');
        if (bMax) bMax.addEventListener('click', () => {
          const w = core.getSave().walletYen || 0;
          betYen = Math.max(500, Math.min(100000, Math.floor(w / 500) * 500));
          render();
        });

        if (boat3d && boat3d.destroy) { boat3d.destroy(); boat3d = null; }
        const cvs = document.getElementById('boatCanvas');
        boat3d = (cvs && window.__JUN_3D && window.__JUN_3D.createBoat3DRenderer) ? window.__JUN_3D.createBoat3DRenderer(cvs) : null;
        if (idleRafId) { cancelAnimationFrame(idleRafId); idleRafId = null; }
        const idleLoop = () => {
          if (racing || !document.getElementById('boatCanvas')) { idleRafId = null; return; }
          drawWater();
          idleRafId = requestAnimationFrame(idleLoop);
        };
        drawWater();
        idleRafId = requestAnimationFrame(idleLoop);

        body.querySelector('#boatStartBtn').addEventListener('click', () => {
          const need = BET_META[betType].need;
          if (picked.length < need) { rpg.showToast(`🚤 ${BET_META[betType].label}は${need}艇選んでください！`); return; }
          const cur = core.getSave();
          if (cur.walletYen < betYen) { rpg.showToast('💸 舟券代が足りない！'); return; }
          cur.walletYen -= betYen; r.boatProfit -= betYen; r.boatRaces += 1;
          core.sfx.init(); core.sfx.billFeed();
          if (core.sfx.boatHorn) core.sfx.boatHorn();
          if (idleRafId) { cancelAnimationFrame(idleRafId); idleRafId = null; }
          racing = true; refreshMeta();
          const tel = document.getElementById('boatTelemetry');
          const ydk = document.getElementById('boatYajiDeck');
          const bcd = document.getElementById('boatBetCard');
          if (tel) tel.style.display = 'flex';
          if (ydk) ydk.style.display = 'flex';
          if (bcd) bcd.style.opacity = '0.62';
          body.querySelectorAll('#boatBetCard button').forEach(b => { b.disabled = true; });
          runBoatRace(refreshMeta, render);
        });
      };

      const drawWater = () => {
        if (boat3d) {
          boat3d.render(boats, picked, { racing, goalFlash, sprays, camMode });
          drawBoatMinimap();
          return;
        }
        const cvs = document.getElementById('boatCanvas');
        if (!cvs) return;
        const c = cvs.getContext('2d');
        if (!c) return;
        c.fillStyle = '#082f49'; c.fillRect(0, 0, 360, 226);
      };

      const runBoatRace = (refreshMetaFn, rerenderFn) => {
        const planned = samplePlackettLuce(boats);
        // Authentic ~2-minute (112s) 2-lap boat race at 1x speed!
        let accEnd = 112.0;
        planned.forEach((bt, rank) => {
          if (rank > 0) accEnd += 0.35 + Math.random() * 1.1;
          bt.targetEndSec = accEnd;
          bt.slitSec = 8.8 + (rank === 0 ? -0.35 : (Math.random() - 0.5) * 0.9) + (bt.isDash ? -0.25 : 0.12);
          bt.progress = bt.startProg;
          bt.curSpeed = bt.isDash ? 2.4 : 1.1;
          bt.turnDrift = 0; bt.finished = 0; bt.skillActive = false; bt.yajiBoost = 0;
          bt.midSurge = (Math.random() - 0.5) * 6.5 + (bt.isDash && rank <= 1 ? 5.0 : 0);
          bt.wavePh = Math.random() * Math.PI * 2;
        });

        sprays = []; goalFlash = 0;
        const finished = [];
        let raceSec = 0;
        let settled = false;
        let runoutSec = 0;
        let lastTs = performance.now();
        let slowMoSec = 0;
        let lastLeaderLane = -1;
        let lastPeriodicCallSec = -10;
        let slitPlayed = false, t1SkillFired = false, homeSkillFired = false;
        const called = {};

        const logEl = document.getElementById('boatLog');
        const phaseEl = document.getElementById('boatPhaseHud');
        const battleBar = document.getElementById('boatBattleBar');
        const battleTxt = document.getElementById('boatBattleTxt');
        const clockTxt = document.getElementById('boatClockTxt');
        const ranksEl = document.getElementById('boatLiveRanks');
        const speedFx = document.getElementById('boatSpeedFx');
        const skillBan = document.getElementById('boatSkillBanner');
        const skillTxt = document.getElementById('boatSkillTxt');
        let skillTimer = null;

        const announce = (telop, speech, opts = {}) => {
          if (logEl) logEl.textContent = telop;
          if (core.sfx.announcer && speech) core.sfx.announcer.say(speech, opts);
        };
        const showBoatSkill = (bt, moveName) => {
          bt.skillActive = true;
          if (core.sfx.raceSkill) core.sfx.raceSkill();
          if (skillTxt) skillTxt.textContent = `🌊 ${bt.lane}号艇 ${bt.name} ${moveName}`;
          if (skillBan) {
            skillBan.classList.add('show');
            clearTimeout(skillTimer);
            skillTimer = setTimeout(() => { if (skillBan) skillBan.classList.remove('show'); }, 2200);
          }
        };

        announce(
          `⏱️ 【${formationLabel}】大時計が回る！スロー＆後方ダッシュ、スリットへ一斉加速!!`,
          `進入は${formationLabel.replace(/\(.*?\)/, '')}。大時計の針が回って、まもなくスタートスリットです！`,
          { level: 0, priority: 'urgent' }
        );

        const step = (ts) => {
          if (!document.getElementById('boatCanvas')) {
            if (core.sfx.announcer) core.sfx.announcer.stop();
            return;
          }
          const rawDt = Math.min(0.05, Math.max(0.004, (ts - lastTs) * 0.001));
          lastTs = ts;
          const timeScale = slowMoSec > 0 ? 0.35 : speedMult;
          if (slowMoSec > 0) slowMoSec = Math.max(0, slowMoSec - rawDt);
          const dt = rawDt * timeScale;
          raceSec += dt;
          if (goalFlash > 0) goalFlash = Math.max(0, goalFlash - rawDt * 2.2);

          let maxProg = -30;
          for (let i = 0; i < boats.length; i++) {
            const bt = boats[i];
            if (bt.yajiBoost > 0) bt.yajiBoost = Math.max(0, bt.yajiBoost - rawDt);
            if (bt.finished > 0) {
              bt.curSpeed = Math.max(0.6, bt.curSpeed * Math.pow(0.7, dt));
              bt.progress += bt.curSpeed * dt;
            } else {
              let targetP;
              if (raceSec <= bt.slitSec) {
                const u = raceSec / Math.max(2, bt.slitSec);
                const accelCurve = bt.isDash ? Math.pow(u, 1.42) : Math.pow(u, 1.12);
                targetP = bt.startProg * (1 - accelCurve);
              } else {
                const u = Math.min(1.03, (raceSec - bt.slitSec) / Math.max(20, bt.targetEndSec - bt.slitSec));
                const turnBattle = Math.sin(u * Math.PI) * bt.midSurge + Math.sin(u * Math.PI * 4 + bt.wavePh) * Math.sin(u * Math.PI) * 2.2;
                const yajiMicro = bt.yajiBoost > 0 ? 0.35 : 0;
                targetP = u * 200.0 + turnBattle + yajiMicro;
              }
              const prevP = bt.progress;
              const fk = Math.min(0.95, 1 - Math.exp(-3.2 * dt));
              bt.progress = Math.max(prevP + 0.75 * dt, prevP + (targetP - prevP) * fk);
              bt.curSpeed = Math.max(0.75, (bt.progress - prevP) / Math.max(0.005, dt));

              if (bt.progress >= 200) {
                finished.push(bt);
                bt.finished = finished.length;
                if (finished.length === 1) {
                  goalFlash = 1.0;
                  slowMoSec = 0.55;
                  if (core.sfx.boatHorn) core.sfx.boatHorn();
                  if (core.sfx.crowdRoar) core.sfx.crowdRoar(1.0);
                }
              }
            }
            if (bt.progress > maxProg) maxProg = bt.progress;

            const modP = ((bt.progress % 100) + 100) % 100;
            const inTurn = bt.progress > 10 && ((modP > 14 && modP < 36) || (modP > 64 && modP < 86));
            const targetDrift = inTurn ? (i === 0 ? 0.22 : 0.72 + i * 0.14) : 0;
            bt.turnDrift += (targetDrift - bt.turnDrift) * Math.min(1, dt * 4.5);

            if (boat3d && boat3d.sampleOval && Math.random() < (inTurn ? 0.60 : 0.18)) {
              const spPos = boat3d.sampleOval(bt.progress - 1.2, i, bt.turnDrift);
              sprays.push({
                x: spPos.x + (Math.random() - 0.5) * 0.7,
                y: 0.28 + Math.random() * 0.35,
                z: spPos.z + (Math.random() - 0.5) * 0.7,
                vx: (Math.random() - 0.5) * 0.14,
                vy: 0.08 + Math.random() * 0.09,
                vz: (Math.random() - 0.5) * 0.14,
                life: 0.55
              });
            }
          }

          if (!slitPlayed && maxProg >= 0) {
            slitPlayed = true;
            if (core.sfx.g1Fanfare) core.sfx.g1Fanfare();
            if (core.sfx.crowdRoar) core.sfx.crowdRoar(0.6);
            announce(
              `🌊 スリット通過!! 各艇全速で1周第1ターンマークへ殺到!!`,
              `今スタートしました！各艇ほぼ横一線のきれいなスタート！1周目の第1ターンマークへと向かいます！`,
              { level: 1, priority: 'urgent' }
            );
          }

          sprays.forEach(sp => { sp.x += sp.vx; sp.y += sp.vy; sp.z += sp.vz; sp.vy -= 0.008; sp.life -= 0.025; });
          sprays = sprays.filter(sp => sp.life > 0 && sp.y > 0.02);
          drawWater();

          const lead = [...boats].sort((a, b) => (a.finished || 99) - (b.finished || 99) || b.progress - a.progress);
          const b1 = lead[0], b2 = lead[1], b3 = lead[2];
          const gap12 = Math.max(0, b1.progress - b2.progress);
          const lapNum = maxProg >= 100 ? 2 : 1;
          const lapMod = ((maxProg % 100) + 100) % 100;
          const secLabel = maxProg < 0 ? 'スリット助走'
            : lapMod < 14 ? 'ホーム直線'
              : lapMod < 36 ? '第1ターンマーク'
                : lapMod < 64 ? 'バックストレッチ'
                  : lapMod < 86 ? '第2ターンマーク' : 'ホーム直線';

          if (speedFx) speedFx.classList.toggle('active', ((lapMod >= 14 && lapMod <= 34) || maxProg >= 170) && finished.length === 0);
          if (phaseEl) {
            phaseEl.textContent = finished.length > 0
              ? '🏁 GOAL!! ゴール駆け抜け'
              : maxProg < 0 ? '⏱️ 助走→スリット接近中!!'
                : `${lapNum === 2 ? '🔥2周目' : '1周目'} ${secLabel}`;
          }
          if (clockTxt) clockTxt.textContent = fmtRaceClock(raceSec);
          if (battleTxt && battleBar) {
            const hot = gap12 < 1.2 || maxProg >= 170;
            battleBar.classList.toggle('hot', hot);
            battleTxt.textContent = finished.length > 0
              ? `🏁 1着 ${finished[0].lane}号艇 ${finished[0].name} ゴール!!`
              : gap12 < 0.45 ? `🔥 舳先が並ぶ大激戦!! (${b1.lane}号艇 vs ${b2.lane}号艇)`
                : gap12 < 1.2 ? `⚡ ${b2.lane}号艇が急追!! 差は${formatBoatGap(gap12)}`
                  : `💨 ${b1.lane}号艇 ${b1.name} が${formatBoatGap(gap12)}リード`;
          }
          if (ranksEl) {
            ranksEl.innerHTML = lead.map((bt, idx) => {
              const mine = picked.includes(bt.lane - 1);
              const gStr = idx === 0 ? '先頭' : formatBoatGap(Math.max(0, b1.progress - bt.progress));
              return `
                <div class="race-rank-chip ${mine ? 'mine' : ''}">
                  <span style="color:#94a3b8;font-size:9px;">${idx + 1}</span>
                  <span style="background:${bt.color};color:${bt.tCol};font-size:9px;font-weight:900;padding:0 4px;border-radius:3px;">${bt.lane}</span>
                  <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${bt.name.slice(0, 5)}</span>
                  <span class="r-gap">${gStr}</span>
                </div>
              `;
            }).join('');
          }

          if (!t1SkillFired && maxProg >= 18) {
            t1SkillFired = true;
            const mv = b1.lane === 1 ? '「渾身のイン逃げ先マイ!!」' : b1.isDash ? '「豪快・全速カドまくり!!」' : '「電光石火の差しハンドル!!」';
            showBoatSkill(b1, mv);
          }
          if (!homeSkillFired && maxProg >= 172) {
            homeSkillFired = true;
            showBoatSkill(b2 || b1, '「最終マーク・全速モンキーターン!!」');
          }

          // ===== AUTHENTIC 2-LAP BOAT RACE ANNOUNCER SCRIPT =====
          const bGapSpoken = formatBoatGap(gap12).replace('½艇', '半艇身').replace('艇', '艇身');
          if (finished.length === 0) {
            if (!called.t11 && maxProg >= 16) {
              called.t11 = true;
              const atk = b1.lane === 1 ? 'インから先マイ' : b1.isDash ? '豪快なカドまくり' : '鋭い差しハンドル';
              announce(
                `🌊 1周1マーク攻防!! ${b1.lane}号艇 ${b1.name} が${atk}!! ${b2.lane}号艇が追う!!`,
                `1周目の第1ターンマーク！${b1.lane}号艇${b1.name}が${atk}！外から${b2.lane}号艇${b2.name}も全速で迫ります！`,
                { level: 2, priority: 'urgent' }
              );
            } else if (!called.back1 && maxProg >= 42) {
              called.back1 = true;
              announce(
                `🎙️ 1周バックストレッチ！先頭${b1.lane}号艇 ${b1.name}、2番手${b2.lane}号艇（${formatBoatGap(gap12)}）！`,
                `バックストレッチへ抜けて、先頭は${b1.lane}号艇${b1.name}！${bGapSpoken}の差で${b2.lane}号艇${b2.name}、3番手に${b3.lane}号艇${b3.name}が続いています！`,
                { level: 1, priority: 'normal' }
              );
            } else if (!called.t21 && maxProg >= 68) {
              called.t21 = true;
              announce(
                `🌊 1周2マーク旋回!! まもなくホーム通過・最終周回へ!!`,
                `1周目の第2ターンマークを回って、各艇ホームストレッチへ戻ってまいります！`,
                { level: 1, priority: 'normal' }
              );
            } else if (!called.lap2 && maxProg >= 100) {
              called.lap2 = true;
              if (core.sfx.crowdRoar) core.sfx.crowdRoar(0.65);
              announce(
                `🔥 最終周回（ファイナルラップ）突入!! 先頭 ${b1.lane}号艇 ${b1.name}、2番手 ${b2.lane}号艇!!`,
                `時計前を通過してレースは最終周回、ファイナルラップに入りました！先頭は${b1.lane}号艇${b1.name}！`,
                { level: 2, priority: 'urgent' }
              );
            } else if (!called.t12 && maxProg >= 118) {
              called.t12 = true;
              announce(
                `🌊 2周1マーク!! 豪快なモンキーターン!! ${b1.lane}号艇 vs ${b2.lane}号艇!!`,
                `2周目の第1ターンマーク！先頭${b1.lane}号艇が先取り、${b2.lane}号艇が内を差して逆転を狙います！`,
                { level: 2, priority: 'normal' }
              );
            } else if (!called.back2 && maxProg >= 145) {
              called.back2 = true;
              announce(
                `⚡ 最終バックストレッチ!! 残るは最終第2ターンマークのみ!!`,
                `最終バックストレッチ！上位隊形は${b1.lane}番、${b2.lane}番、${b3.lane}番！残るは最終第2ターンマークのみ！`,
                { level: 2, priority: 'normal' }
              );
            } else if (!called.finalHome && maxProg >= 170) {
              called.finalHome = true;
              if (core.sfx.crowdRoar) core.sfx.crowdRoar(0.95);
              announce(
                `🔥🔥 最終ターンマーク通過→ホーム直線激闘!! ${b1.lane}号艇 押し切るか、${b2.lane}号艇 差し届くか!!`,
                `最終第2ターンマークを回って最後のホームストレッチ！先頭は${b1.lane}号艇${b1.name}！外から${b2.lane}号艇${b2.name}が猛追する！まもなくゴールです！`,
                { level: 3, priority: 'urgent' }
              );
            } else if (raceSec - lastPeriodicCallSec >= 11 && maxProg > 22 && maxProg < 188) {
              lastPeriodicCallSec = raceSec;
              const changed = lastLeaderLane !== -1 && lastLeaderLane !== b1.lane;
              if (changed) {
                announce(
                  `⚡ 先頭交代!! ${b1.lane}号艇 ${b1.name} がトップ浮上!!`,
                  `ここで先頭が入れ替わりました！${b1.lane}号艇${b1.name}がトップに躍り出ています！`,
                  { level: maxProg > 110 ? 2 : 1, priority: 'normal' }
                );
              } else {
                const msg = gap12 < 0.8
                  ? `${b1.lane}号艇${b1.name}と${b2.lane}号艇${b2.name}、舳先が並ぶ激しいトップ争いです！`
                  : `現在の順位は${b1.lane}号艇、${b2.lane}号艇、${b3.lane}号艇の順で航走しています。`;
                announce(`🎙️ ${lapNum}周目${secLabel}：1位${b1.lane}号艇・2位${b2.lane}号艇(${formatBoatGap(gap12)})・3位${b3.lane}号艇`, msg, { level: maxProg > 110 ? 2 : 1, priority: 'normal' });
              }
            }
            lastLeaderLane = b1.lane;
          } else if (!called.goal1) {
            called.goal1 = true;
            const w1 = finished[0];
            announce(
              `🏁 ゴォーールイン!! 1着 ${w1.lane}号艇 ${w1.name} 駆け抜けた!!`,
              `ゴォーールイン！1着でゴールしたのは、${w1.lane}号艇${w1.name}！見事な走りでした！`,
              { level: 4, priority: 'urgent' }
            );
          }

          if (finished.length === 6 && !settled) {
            settled = true;
            const [w1, w2, w3] = finished;
            const top2 = [w1.lane - 1, w2.lane - 1];
            const top3 = [w1.lane - 1, w2.lane - 1, w3.lane - 1];
            let won = 0;
            const mult = calcBoatTicketOdds(betType, picked);
            if (betType === 'win' && picked[0] === w1.lane - 1) won = Math.round(betYen * mult);
            else if (betType === 'quinella' && top2.includes(picked[0]) && top2.includes(picked[1])) won = Math.round(betYen * mult);
            else if (betType === 'exacta' && picked[0] === w1.lane - 1 && picked[1] === w2.lane - 1) won = Math.round(betYen * mult);
            else if (betType === 'wide' && top3.includes(picked[0]) && top3.includes(picked[1])) won = Math.round(betYen * mult);
            else if (betType === 'trifecta' && picked[0] === w1.lane - 1 && picked[1] === w2.lane - 1 && picked[2] === w3.lane - 1) won = Math.round(betYen * mult);

            const cur = core.getSave();
            if (won > 0) {
              cur.walletYen += won; r.boatProfit += won;
              core.sfx.jackpotFanfare(); core.shiftPsyche(14, 12);
              const isMan = won / betYen >= 10;
              logEl.textContent = `${isMan ? '🔥万舟券炸裂!!' : `🎉 ${BET_META[betType].label}的中!!`} 確定 ${w1.lane}-${w2.lane}-${w3.lane} → ¥${won.toLocaleString()}!!`;
              rpg.addDiary(`競艇${BET_META[betType].label}的中!! ${w1.lane}-${w2.lane}-${w3.lane} (+¥${(won - betYen).toLocaleString()})`);
              rpg.showToast(`🚤 ${isMan ? '万舟券!! ' : ''}+¥${won.toLocaleString()}!!`);
            } else {
              core.sfx.puchun(); core.shiftPsyche(-8, 6);
              logEl.textContent = `💀 不的中… 確定 ${w1.lane}-${w2.lane}-${w3.lane}。舟券を破り捨てた…`;
              rpg.addDiary(`競艇ハズレ ${w1.lane}-${w2.lane}-${w3.lane} (-¥${betYen.toLocaleString()})`);
            }
            r.hp = rpg.clampHp(r.hp - 8);
            rpg.advanceTimeSlot(1); refreshMetaFn();
          }

          if (settled) runoutSec += rawDt;
          if (!settled || runoutSec < 3.6) {
            rafId = requestAnimationFrame(step);
          } else {
            racing = false;
            genBoats();
            if (document.getElementById('boatCanvas')) rerenderFn();
          }
        };
        rafId = requestAnimationFrame(step);
      };

      render();
    }, () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (idleRafId) cancelAnimationFrame(idleRafId);
      if (boat3d && boat3d.destroy) { boat3d.destroy(); boat3d = null; }
      if (core.sfx.announcer) core.sfx.announcer.stop();
    });
  }

  // =========================================================
  // 4. 🃏 UNDERGROUND CASINO『黒薔薇』(BLACKJACK & BACCARAT)
  // =========================================================
  function openCasino() {
    const { core, rpg } = getCtx();
    const s = core.getSave();
    const r = rpg.ensureRpgState(s);
    const SUITS = ['♠', '♥', '♦', '♣'];
    const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    // DS Picture Poker 6 Symbols (Strongest 5 -> Weakest 0)
    const PK_SYMS = [
      { id: 0, name: 'クラウド', icon: '☁️', col: '#60a5fa', bg: '#eff6ff', rim: '#93c5fd' },
      { id: 1, name: 'ムーン',   icon: '🌙', col: '#0284c7', bg: '#e0f2fe', rim: '#38bdf8' },
      { id: 2, name: 'フラワー', icon: '🌺', col: '#ea580c', bg: '#fff7ed', rim: '#fb923c' },
      { id: 3, name: 'キノコ',   icon: '🍄', col: '#dc2626', bg: '#fef2f2', rim: '#f87171' },
      { id: 4, name: 'スター',   icon: '⭐', col: '#ca8a04', bg: '#fefce8', rim: '#facc15' },
      { id: 5, name: 'クラウン', icon: '👑', col: '#b45309', bg: '#fffbeb', rim: '#f59e0b' }
    ];
    const PK_HANDS = [
      { rank: 0, name: 'ブタ (役なし)', mult: 0 },
      { rank: 1, name: 'ワンペア',       mult: 2 },
      { rank: 2, name: 'ツーペア',       mult: 3 },
      { rank: 3, name: 'スリーカード',   mult: 4 },
      { rank: 4, name: 'フルハウス',     mult: 6 },
      { rank: 5, name: 'フォーカード',   mult: 8 },
      { rank: 6, name: 'ファイブカード', mult: 16 }
    ];

    let tab = 'poker'; // Featured default: 3D Picture Poker!
    let betYen = 1000;
    let sessionHands = 0;
    let bjState = 'idle';
    let pHand = [], dHand = [];
    // Blackjack presentation has no timers that gate input or draw from the game RNG.
    let bjPresentation = null;
    let bjReadTimer = 0, bjRestoreMeta = null, bjScoredHand = null;
    const bjMotion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && core.getSave().settings.flashLevel !== 'mild';
    const bjShowOrder = cue => !!cue && cue.kind !== 'deal' && dHand.length >= 2 && bjTotal(pHand) <= 21;
    const stopBjReadout = () => {
      clearTimeout(bjReadTimer);
      bjReadTimer = 0;
      if (bjRestoreMeta) { bjRestoreMeta(); bjRestoreMeta = null; }
    };
    let chipVoice = null;
    const bjSamples = Object.create(null);
    const stopBjVoice = () => {
      if (!chipVoice) return;
      try { chipVoice.stop(); } catch (_) {}
      chipVoice.disconnect();
      chipVoice = null;
    };
    function playBjAccent(kind) {
      const fx = core.sfx;
      if (!fx.canPlay() || !fx.compressor || document.hidden) return;
      const ctx = fx.ctx;
      if (!bjSamples[kind]) {
        const chip = kind === 'chip';
        const frames = Math.ceil(ctx.sampleRate * (chip ? .083 : .093));
        const sample = ctx.createBuffer(1, frames, ctx.sampleRate);
        const a = sample.getChannelData(0);
        let seed = 73, past = 0;
        for (let j = 0; j < frames; j++) {
          const t = j / ctx.sampleRate;
          seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
          const n = seed / 2147483648 - 1;
          if (chip) {
            const tap = Math.exp(-t * 136) + .42 * Math.exp(-Math.max(0,t-.023) * 180) * (t >= .023);
            a[j] = (.09 * (n - past) + .12 * Math.sin(t * 6145) + .09 * Math.sin(t * 3141)) * tap;
          } else {
            const glide = Math.sin(Math.min(1,t/.081) * Math.PI) * Math.exp(-t * 14);
            a[j] = .14 * (n - past) * glide + .05 * Math.sin(t * 2810) * Math.exp(-Math.pow((t - .058) * 220,2));
          }
          past = n;
        }
        bjSamples[kind] = sample;
      }
      stopBjVoice();
      const source = ctx.createBufferSource();
      chipVoice = source;
      source.buffer = bjSamples[kind];
      source.connect(fx.compressor);
      source.onended = () => { source.disconnect(); if (chipVoice === source) chipVoice = null; };
      source.start();
    }
    // Keep the existing noise draws at settlement. Only start its sound after the last visible card.
    function bjResultSound(key) {
      const fx = core.sfx;
      if (!bjShowOrder(bjPresentation) || !bjMotion() || !fx.canPlay(true)) return fx[key]();
      const voice = Object.create(fx), steps = [];
      voice.tone = (...args) => { if (fx.canPlay(args[7])) steps.push(() => fx.tone(...args)); };
      voice.noise = (...args) => {
        if (!fx.canPlay(args[6])) return;
        const buffer = fx.noiseBuffer(args[0]);
        args[7] = buffer;
        steps.push(() => fx.noise(...args));
      };
      voice.playBuffer = (buffer, ...args) => {
        if (!buffer || !fx.canPlay(true)) return false;
        steps.push(() => fx.playBuffer(buffer,...args));
        return true;
      };
      if (key === 'jackpotFanfare') voice.jackpotFanfare(false, {voice, enqueue: play => steps.push(play)});
      else voice[key]();
      bjPresentation.sound = () => { if (!document.hidden) steps.forEach(play => play()); };
    }
    function payBjChip(chip, won) {
      const moving = chip?.animate?.([
        {transform:'translate(0,0)',opacity:1},
        {transform:won > 0 ? 'translate(-45px,9px) scale(1.12)' : 'translate(0,-49px) scale(.73)',opacity:0}
      ],{duration:320,easing:'cubic-bezier(.32,.2,.25,1)',fill:'forwards'});
      moving?.addEventListener('finish',()=>chip.remove(),{once:true});
    }
    function playBjPresentation(table, cue, reading = false) {
      if (!cue) return;
      const motion = bjMotion();
      if (cue.settled && !reading) playBjAccent('chip');
      else if (!cue.settled && (cue.kind === 'deal' || cue.kind === 'hit')) playBjAccent('paper');
      if (cue.keys) table.querySelector(cue.settled ? '#bjDealBtn' : '#bjHitBtn')?.focus({preventScroll:true});
      const chip = table.querySelector('.bj-chip');
      if (!motion || !table.animate) {
        if (cue.settled) chip?.remove();
        return;
      }
      const slide = (side, index, delay) => {
        const from = table.querySelector('.bj-shoe').getBoundingClientRect();
        const card = table.querySelector(`[data-bj-card="${side}-${index}"]`);
        if (!card) return;
        const to = card.getBoundingClientRect();
        const x = from.x + from.width * .45 - to.x - to.width / 2;
        const y = from.y + from.height * .55 - to.y - to.height / 2;
        card.animate([
          { opacity:0, transform:`translate(${x}px,${y}px) rotate(15deg) scale(.62)` },
          { opacity:1, offset:.18 },
          { opacity:1, transform:'translate(0,0) rotate(0) scale(1)' }
        ],{duration:186,delay,easing:'cubic-bezier(.18,.7,.23,1)',fill:'backwards'});
      };
      if (cue.kind === 'deal') {
        [['player',0],['dealer',0],['player',1],['dealer',1]].forEach(([side,index],i)=>slide(side,index,i*51));
      } else {
        if (cue.kind === 'hit') slide('player',cue.playerStart,0);
        if (cue.settled) {
          const hole = table.querySelector('[data-bj-card="dealer-1"]');
          hole?.animate([{transform:'scaleX(.1)',opacity:.45},{transform:'scaleX(1)',opacity:1}],{duration:150,easing:'ease-out'});
        }
      }
      if (cue.settled && !reading) {
        for(let i = Math.max(2,cue.dealerStart); i < dHand.length; i++) slide('dealer',i,(i-1)*51);
        payBjChip(chip, cue.won);
      }
    }

    const bjStyles = `<style>
#rpgSubView .sub-body:has(.bj-felt){gap:5px}
#rpgSubView .casino-game-tabs:has(+ .casino-game-panel .bj-felt){gap:4px}
#rpgSubView .casino-game-tabs:has(+ .casino-game-panel .bj-felt) .casino-game-tab{min-height:44px}
#rpgSubView .casino-game-panel:has(.bj-felt){gap:5px}
#rpgSubView .casino-game-panel:has(.bj-felt)>.mg-card{padding:5px 7px;gap:3px;background:#141a18;border-color:#73664c!important}
#rpgSubView .casino-game-panel:has(.bj-felt) .casino-rate-options{grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
#rpgSubView .casino-game-panel:has(.bj-felt) .casBetBtn{padding:2px;min-height:44px}
#rpgSubView #casinoTable.bj-felt{--bj-ink:#f4edda;--bj-brass:#c7aa78;position:relative;isolation:isolate;max-width:620px;margin-inline:auto;gap:0;padding:0;color:var(--bj-ink);border:1px solid #907248;border-radius:19px 19px 28px 28px;background:#181b17;box-shadow:0 4px 10px #0008;font-family:system-ui,sans-serif}
#rpgSubView .bj-stage{position:relative;overflow:hidden;isolation:isolate;display:grid;grid-template-rows:35px auto auto;gap:4px;padding:6px 9px 7px;border-radius:18px 18px 17px 17px;background:radial-gradient(ellipse at 52% 10%,#3c3227,transparent 65%) 0 0/100% 48px no-repeat,#151915}
#rpgSubView .bj-stage::before{content:"";position:absolute;z-index:-1;inset:38px -12% -12px;border-radius:50% 50% 11% 11%/21% 21% 13% 13%;border:4px solid #553823;background:radial-gradient(ellipse at 52% 27%,#315848 0%,#214738 48%,#152d23 100%);box-shadow:inset 0 0 0 1px #b1905e,inset 0 9px 16px #0b1a14,0 0 0 2px #100d0c}
#rpgSubView .bj-stage::after{content:"";position:absolute;z-index:-1;inset:44px 0 0;pointer-events:none;opacity:.12;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Cfilter id='f'%3E%3CfeTurbulence baseFrequency='.66' numOctaves='2' seed='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Cpath fill='%23fff' d='M0 0H96V96H0z' filter='url(%23f)'/%3E%3C/svg%3E")}
#rpgSubView .bj-room-title{font:600 clamp(12px,4.4vw,18px)/1.02 Georgia,serif;letter-spacing:.16em;text-align:center;color:#dfbf8b;align-self:center}
#rpgSubView .bj-room-title small{display:block;font:650 8px/1.6 system-ui;letter-spacing:.19em;color:#b6a684}
#rpgSubView .bj-shoe{position:absolute;top:15px;right:6%;width:45px;height:23px;border-radius:2px 5px 3px 3px;border:1px solid #6d5736;transform:skewX(-17deg) rotate(5deg);background:linear-gradient(170deg,#575046,#201f1a 45%,#11140f);box-shadow:0 5px 4px #0008;pointer-events:none}
#rpgSubView .bj-shoe::before{content:"";position:absolute;inset:3px 9px 2px 5px;border:1px solid #c5b38d;background:repeating-linear-gradient(0deg,#a3947c 0 1px,#e7dabb 1px 2px);transform:skewX(11deg);box-shadow:0 2px 2px #160e09}
#rpgSubView .bj-shoe::after{content:"";position:absolute;inset:8px 30px 1px -5px;border-radius:3px;background:#31231b;border-bottom:2px solid #a1805b}
#rpgSubView .bj-felt .bj-row{display:grid;grid-template-columns:77px minmax(0,1fr);gap:3px;align-items:center;padding:0;border:0;background:none;box-shadow:none;min-width:0;min-height:56px}
#rpgSubView .bj-felt .bj-row+.bj-row{border-top:1px solid #b6a17b42;padding-top:4px}
#rpgSubView .bj-felt .bj-label{display:grid;gap:0;font-size:10px;font-weight:700;color:#e8d8ae}
#rpgSubView .bj-felt .bj-label strong{font:600 20px/1.12 Georgia,serif;color:#f6edda;font-variant-numeric:tabular-nums}
#rpgSubView .bj-felt .card-hand{display:flex;min-width:0;min-height:55px;gap:4px;align-items:center;flex-wrap:wrap}
#rpgSubView .bj-felt .card-hand:empty::after{content:"";width:74px;height:41px;border:1px solid #baa47873;border-radius:7px;background:linear-gradient(90deg,transparent 49%,#baa47863 49.5%,#baa47863 50.5%,transparent 51%)}
#rpgSubView .bj-felt .playing-card{position:relative;display:grid;place-items:center;flex:none;width:36px;height:51px;border-radius:4px;color:#292627;border:1px solid #c8b99f;background:linear-gradient(145deg,#faf3e1,#e7dbc2);box-shadow:0 1px #b9a786,0 2px #927e60,0 4px 7px #0b1b15d9;font-family:Georgia,serif}
#rpgSubView .bj-felt .playing-card.red{color:#902e41}
#rpgSubView .bj-felt .playing-card.back{color:#f0d5a2;background:radial-gradient(ellipse,#773d41,#4a242d);border:1px solid #dbc59e;box-shadow:0 1px #b9a786,0 2px #927e60,0 4px 7px #0b1b15d9}
#rpgSubView .bj-felt .card-hand.bj-read-hand{padding-bottom:11px;row-gap:15px}
#rpgSubView .bj-read-hand .playing-card{overflow:visible}
#rpgSubView .bj-running{position:absolute;left:-2px;right:-2px;bottom:-13px;text-align:center;white-space:nowrap;color:#f6e4b9;font:700 10px/12px system-ui,sans-serif;font-variant-numeric:tabular-nums;text-shadow:0 1px #102218}
#rpgSubView .bj-card-rank{position:absolute;left:3px;top:2px;font:700 10px/.86 Georgia,serif}
#rpgSubView .bj-card-rank.end{left:auto;top:auto;right:3px;bottom:2px;transform:rotate(180deg)}
#rpgSubView .bj-card-pip{font:700 21px/1 Georgia,serif}
#rpgSubView .bj-card-crest{width:25px;height:39px;color:#e6c589}
#rpgSubView .bj-chip{--bj-chip-color:#843c42;position:absolute;right:10px;bottom:12px;width:23px;height:13px;border:1px solid #ab8059;border-radius:50%;background:radial-gradient(ellipse,var(--bj-chip-color) 40%,transparent 44%),repeating-conic-gradient(var(--bj-chip-color) 0deg 32deg,#deb889 32deg 48deg);box-shadow:0 2px #4d2627,0 4px #5c2a28,0 6px 4px #102219;pointer-events:none}
#rpgSubView .bj-chip.is-paying{--bj-chip-color:#a9763e}
#rpgSubView .bj-felt .bj-controls{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;padding:6px}
#rpgSubView .bj-felt .bj-controls.single{grid-template-columns:minmax(0,1fr)}
#rpgSubView .bj-felt .bj-key{display:grid;place-content:center;min-width:0;min-height:49px;padding:4px;border:1px solid #896d4a;border-radius:8px;color:#f5ead5;background:linear-gradient(#4f3a43,#32272c);font:750 13px/1.15 system-ui;box-shadow:0 2px #090808;text-shadow:none;touch-action:manipulation}
#rpgSubView .bj-felt .bj-key .bj-key-sub{font:650 8px/1.22 system-ui;letter-spacing:.12em;text-transform:uppercase}
#rpgSubView .bj-felt .bj-key.primary{color:#251d15;background:linear-gradient(#e8d3ad,#bd9e71);border-color:#e9d5b2}
#rpgSubView .bj-felt .bj-key.secondary{background:linear-gradient(#37443c,#242f29)}
#rpgSubView .bj-felt .bj-key:focus-visible{outline:2px solid #eee0b9;outline-offset:-4px}
#rpgSubView .bj-felt .bj-key:disabled{opacity:.45;cursor:not-allowed}
#rpgSubView .casino-game-panel:has(.bj-felt) #casinoLog{max-width:620px;margin-inline:auto;min-height:36px;padding:4px 8px;background:#181d1a;border:1px solid #8d775064;color:#f2e4ca;font:650 11px/1.35 system-ui}
@media(min-width:520px){
 #rpgSubView .bj-stage{gap:9px;padding:12px 18px 14px;grid-template-rows:43px auto auto}
 #rpgSubView .bj-felt .bj-row{grid-template-columns:110px minmax(0,1fr)}
 #rpgSubView .bj-felt .playing-card{width:47px;height:66px}
 #rpgSubView .bj-felt .card-hand{min-height:68px}
 #rpgSubView .bj-shoe{width:62px;height:29px}
}
</style>`;

    // 3D Picture Poker State
    let pkCoinUnit = 1000; // 1 coin value in Yen
    let pkBetCoins = 1;    // 1..5 coins
    let pkStreak = 0;
    let pkPhase = 'idle';  // idle | dealing | choose | drawing | showdown
    let pkDealerCards = [];
    let pkPlayerCards = [];
    let pkDealerMood = 'idle';
    let pkWinCoins = 0;
    let pkDeck = [];
    let pkRaf = null;
    const stopPkLoop = () => {
      if (pkRaf) { cancelAnimationFrame(pkRaf); pkRaf = null; }
    };
    let pkTimers = [];
    let pkStatus = '🍄 緑スーツのディーラー『ジュイージ』「さぁ順ちゃん、3D絵合わせポーカーで勝負だ!!」';

    const clearPkTimers = () => { pkTimers.forEach(id => clearTimeout(id)); pkTimers = []; };
    const later = (fn, ms) => { const id = setTimeout(fn, ms); pkTimers.push(id); return id; };

    const freshPkDeck = () => {
      // Balanced 30-card Picture Poker shoe (5 of each of the 6 symbols so Five-of-a-Kind is genuinely possible!)
      const d = [];
      for (let sym = 0; sym < 6; sym++) for (let k = 0; k < 5; k++) d.push(sym);
      for (let i = d.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [d[i], d[j]] = [d[j], d[i]];
      }
      return d;
    };
    const popPkSym = () => {
      if (pkDeck.length < 4) pkDeck = freshPkDeck();
      return pkDeck.pop();
    };

    const evalPkHand = (cards) => {
      const cnt = [0, 0, 0, 0, 0, 0];
      cards.forEach(c => { cnt[c.sym]++; });
      const groups = [];
      for (let sym = 5; sym >= 0; sym--) {
        if (cnt[sym] > 0) groups.push({ sym, count: cnt[sym] });
      }
      groups.sort((a, b) => (b.count - a.count) || (b.sym - a.sym));
      const c0 = groups[0] ? groups[0].count : 0;
      const c1 = groups[1] ? groups[1].count : 0;
      let rank = 0;
      if (c0 === 5) rank = 6;
      else if (c0 === 4) rank = 5;
      else if (c0 === 3 && c1 === 2) rank = 4;
      else if (c0 === 3) rank = 3;
      else if (c0 === 2 && c1 === 2) rank = 2;
      else if (c0 === 2) rank = 1;
      const key = [rank, ...groups.map(g => g.sym)];
      const pairedSyms = new Set(groups.filter(g => g.count >= 2).map(g => g.sym));
      return { ...PK_HANDS[rank], key, groups, pairedSyms };
    };

    const comparePkHands = (a, b) => {
      const n = Math.max(a.key.length, b.key.length);
      for (let i = 0; i < n; i++) {
        const va = a.key[i] != null ? a.key[i] : -1;
        const vb = b.key[i] != null ? b.key[i] : -1;
        if (va !== vb) return va > vb ? 1 : -1;
      }
      return 0;
    };

    // Crisp custom vector art for all 6 DS Picture Poker symbols on the 3D-projected face overlay!
    const drawPkSymbolVector = (ctx, symId, r) => {
      ctx.save();
      if (symId === 5) {
        // 👑 Golden Crown with Rubies
        ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-r * 0.72, r * 0.45);
        ctx.lineTo(-r * 0.82, -r * 0.35);
        ctx.lineTo(-r * 0.32, 0.05 * r);
        ctx.lineTo(0, -r * 0.65);
        ctx.lineTo(r * 0.32, 0.05 * r);
        ctx.lineTo(r * 0.82, -r * 0.35);
        ctx.lineTo(r * 0.72, r * 0.45);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(0, r * 0.14, r * 0.16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(-r * 0.42, r * 0.18, r * 0.11, 0, Math.PI * 2); ctx.arc(r * 0.42, r * 0.18, r * 0.11, 0, Math.PI * 2); ctx.fill();
      } else if (symId === 4) {
        // ⭐ Classic Golden Star with cute eyes
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#a16207'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const ang = -Math.PI * 0.5 + (i * Math.PI) / 5;
          const rad = i % 2 === 0 ? r * 0.82 : r * 0.38;
          const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#111827';
        ctx.fillRect(-r * 0.19, -r * 0.12, r * 0.11, r * 0.28);
        ctx.fillRect( r * 0.08, -r * 0.12, r * 0.11, r * 0.28);
      } else if (symId === 3) {
        // 🍄 Classic Red-Spotted Mushroom
        ctx.fillStyle = '#fde68a'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(-r * 0.38, r * 0.05, r * 0.76, r * 0.58, r * 0.22); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(0, r * 0.06, r * 0.74, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0, -r * 0.34, r * 0.21, 0, Math.PI * 2);
        ctx.arc(-r * 0.44, -r * 0.14, r * 0.15, 0, Math.PI * 2);
        ctx.arc( r * 0.44, -r * 0.14, r * 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.fillRect(-r * 0.16, r * 0.20, r * 0.09, r * 0.22);
        ctx.fillRect( r * 0.07, r * 0.20, r * 0.09, r * 0.22);
      } else if (symId === 2) {
        // 🌺 Blazing Fire Flower
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(-r * 0.10, r * 0.24, r * 0.20, r * 0.45);
        ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#9a3412'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(0, -r * 0.14, r * 0.72, r * 0.52, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.ellipse(0, -r * 0.14, r * 0.48, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(0, -r * 0.14, r * 0.24, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      } else if (symId === 1) {
        // 🌙 Luminous Crescent Moon
        ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.68, 0.35 * Math.PI, 1.75 * Math.PI, false);
        ctx.arc(r * 0.28, -r * 0.12, r * 0.54, 1.55 * Math.PI, 0.55 * Math.PI, true);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        // ☁️ Fluffy Sky Cloud
        ctx.fillStyle = '#e0f2fe'; ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-r * 0.38, r * 0.10, r * 0.32, 0, Math.PI * 2);
        ctx.arc( r * 0.38, r * 0.10, r * 0.32, 0, Math.PI * 2);
        ctx.arc(0, -r * 0.12, r * 0.42, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    };

    const drawCard = () => {
      const suit = SUITS[Math.floor(Math.random() * 4)];
      const rank = RANKS[Math.floor(Math.random() * 13)];
      const isRed = suit === '♥' || suit === '♦';
      const bjVal = rank === 'A' ? 11 : ['J', 'Q', 'K'].includes(rank) ? 10 : Number(rank);
      const bacVal = rank === 'A' ? 1 : ['10', 'J', 'Q', 'K'].includes(rank) ? 0 : Number(rank);
      return { suit, rank, isRed, bjVal, bacVal };
    };
    const bjTotal = (hand) => {
      let tot = hand.reduce((a, c) => a + c.bjVal, 0);
      let aces = hand.filter(c => c.rank === 'A').length;
      while (tot > 21 && aces > 0) { tot -= 10; aces--; }
      return tot;
    };
    // Black Rose's own printed baccarat deck. Pips are vector ink, rather
    // than platform emoji; every number card shows its actual pip count.
    // The two-way court designs are original and entirely presentation-only.
    const SUIT_NAMES = { '♠': 'スペード', '♥': 'ハート', '♦': 'ダイヤ', '♣': 'クラブ' };
    const BAC_SUITS = {
      '♥': 'M0 4.2C-1.1 3.1-4.8.6-4.8-2.1C-4.8-4.8-1.6-5.4 0-3.1C1.6-5.4 4.8-4.8 4.8-2.1C4.8.6 1.1 3.1 0 4.2Z',
      '♦': 'M0-4.9L3.8 0 0 4.9-3.8 0Z',
      '♠': 'M0-5C-1.9-2.7-4.8-.3-4.8 1.6C-4.8 4.1-1.8 4.6-.5 2.9L-1 4.5-2.6 5H2.6L1 4.5.5 2.9C1.8 4.6 4.8 4.1 4.8 1.6 4.8-.3 1.9-2.7 0-5Z',
      '♣': 'M0-5A2.7 2.7 0 0 0-2.1-.6A2.8 2.8 0 1 0-.7 3L-1 4.6-2.4 5H2.4L1 4.6.7 3A2.8 2.8 0 1 0 2.1-.6A2.7 2.7 0 0 0 0-5Z'
    };
    function bacPip(suit, x, y, scale = 1, flip = false, main = false) {
      return `<path${main ? ' class="bac-pip-ink"' : ''} d="${BAC_SUITS[suit]}" transform="translate(${x} ${y})${flip ? ' rotate(180)' : ''} scale(${scale})" fill="currentColor"/>`;
    }
    function bacCourt(rank, suit) {
      const queen = rank === 'Q', king = rank === 'K';
      const dark = '#243e45', gold = '#b98d49', wine = '#973744', paper = '#f3e3c3';
      const crown = rank === 'J'
        ? `<path d="M16 20l2-4 5-2 6 3 2 4-8-1z" fill="${wine}" stroke="${dark}"/><path d="M17 20l13 .5" stroke="${gold}" stroke-width="1.2"/>`
        : queen
          ? `<path d="M16 20l-1-5 4 2 4-4 4 4 4-2-1 5z" fill="${gold}" stroke="${dark}"/><circle cx="23" cy="17" r="1" fill="${wine}"/>`
          : `<path d="M15.5 20l-1-6 4.5 3 4-5 4 5 4.5-3-1 6z" fill="${gold}" stroke="${dark}"/><path d="M16 20h14.5" stroke="${wine}" stroke-width="1.15"/>`;
      const staff = queen
        ? `<path d="M34 34l-1.2-13" stroke="${gold}" stroke-width="1.3"/><path d="M32.8 17.4c-2.2-3.1-4.5.4-1.4 1.6-2.6 1.5.2 3.4 1.6 1.2 1.9 2.2 4-.2 1.4-1.3 2.6-1.7.1-4.4-1.6-1.5Z" fill="${wine}" stroke="${gold}" stroke-width=".6"/>`
        : king
          ? `<path d="M34 35v-17l1-3 1 3v17z" fill="#d9e0d6" stroke="${dark}" stroke-width=".6"/><path d="M32 30h6" stroke="${gold}" stroke-width="1.2"/>`
          : `<path d="M33 35l2-16" stroke="${gold}" stroke-width="1.3"/><path d="M35 18l-4-3 7-2-1.5 6z" fill="#d9e0d6" stroke="${dark}" stroke-width=".6"/>`;
      const half = `<path d="M13 35v-5l7-4h8l9 4v5z" fill="${dark}" stroke="${gold}" stroke-width=".6"/>
        <path d="M17 34l3-8 4 4 5-4 4 8-10 2z" fill="${wine}" stroke="${gold}" stroke-width=".6"/>
        <path d="M20 26l4 5 3-5-3-1z" fill="${paper}" stroke="${gold}" stroke-width=".5"/>
        <path d="M17.7 21c.1-4 10.8-4.5 11.4-.1l-1 4.8-4.2 3.1-4.3-2.9z" fill="${dark}"/>
        <path d="M19.7 20.7h7.8l-.4 4.1-3.5 2.6-3.4-2.4z" fill="${paper}" stroke="${gold}" stroke-width=".45"/>
        <path d="M21 22h1.2m2.3 0h1.2m-2.3 0-.4 2 1.1.1" fill="none" stroke="${dark}" stroke-width=".55" stroke-linecap="round"/>
        ${king ? `<path d="M21 25l2.6 2 2.7-2-1.6 4h-2Z" fill="${dark}"/>` : `<path d="M22.4 25h2.1" stroke="${wine}" stroke-width=".6" stroke-linecap="round"/>`}
        ${crown}${staff}
        <path d="M15 32l3 1 2-1m7.5-.5 2 1 2-1M20 34l5-3 4 3" fill="none" stroke="${gold}" stroke-width=".62"/>
        ${bacPip(suit,15.8,24.5,.62,false,true)}`;
      return `<rect x="10.3" y="13.3" width="29.4" height="43.4" rx="1" fill="#f0dfb9" stroke="${gold}" stroke-width=".65"/>
        <path d="M11.5 15l27 40M38.5 15l-27 40M11.5 23l27 24m0-24-27 24" stroke="${gold}" opacity=".35" stroke-width=".5"/>
        ${half}<g transform="rotate(180 25 35)">${half}</g>
        <path d="M11 35h28" stroke="${gold}" stroke-width=".7"/><path d="M23 35l2-2 2 2-2 2z" fill="${paper}" stroke="${gold}" stroke-width=".65"/>`;
    }
    function bacFace(c) {
      const pip = (x,y,k=1) => bacPip(c.suit,x,y,k,y>35,true);
      let center = '';
      if (['J','Q','K'].includes(c.rank)) center = bacCourt(c.rank,c.suit);
      else if (c.rank === 'A') center = `<ellipse cx="25" cy="35" rx="10.7" ry="13.7" fill="none" stroke="#b6985b" stroke-width=".65"/>${pip(25,35,2.02)}`;
      else {
        const n = Number(c.rank), p = [];
        if (n <= 3) {
          p.push([25,19],[25,51]);
          if (n === 3) p.push([25,35]);
        } else {
          const rows = n <= 5 ? [20,50] : n <= 8 ? [18.5,35,51.5] : [17.8,29.3,40.7,52.2];
          for (const y of rows) for (const x of [16,34]) p.push([x,y]);
          if (n === 5 || n === 9) p.push([25,35]);
          if (n === 7 || n === 8) p.push([25,26.8]);
          if (n === 8) p.push([25,43.2]);
          if (n === 10) p.push([25,23.5],[25,46.5]);
        }
        center = p.map(([x,y]) => pip(x,y,n<=3?1.32:n>=9?.88:1.04)).join('');
      }
      const corner = `<text x="4.2" y="10.0" font-family="Georgia,serif" font-weight="700" font-size="${c.rank==='10'?9.8:11.3}" fill="currentColor">${c.rank}</text>${bacPip(c.suit,7.3,15.2,.58)}`;
      return `<svg viewBox="0 0 50 70" aria-hidden="true" focusable="false" style="display:block;width:100%;height:100%;flex:none">
        <rect x="2.3" y="2.3" width="45.4" height="65.4" rx="2" fill="none" stroke="#cbbfa5" stroke-opacity=".42" stroke-width=".35"/>
        ${center}${corner}<g transform="rotate(180 25 35)">${corner}</g>
      </svg>`;
    }
    const cardHtml = (c, hidden = false) => hidden
      ? `<div class="playing-card back" role="img" aria-label="伏せられたカード"><span aria-hidden="true">🌹</span></div>`
      : `<div class="playing-card ${c.isRed ? 'red' : ''}" role="img" aria-label="${SUIT_NAMES[c.suit]}の${c.rank}">${bacFace(c)}</div>`;

    let poker3d = null;
    rpg.openSubView('🃏 裏カジノ『黒薔薇』3D', (body, refreshMeta) => {
      let statusMsg = '🌹 ようこそ順ちゃん。今夜は3D絵合わせポーカー・バカラ・BJ・ルーレットで一攫千金だ…（遊んで退店すると⏰約4時間・HP-10）';
      let lastProjectedPlayer = [];

      const syncCasinoBgm = () => {
        if (!core.sfx || !core.sfx.playSceneBgm) return;
        core.sfx.playSceneBgm(tab === 'poker' ? 'casino_poker' : 'casino');
      };
      syncCasinoBgm();

      const startPkLoop = () => {
        stopPkLoop();
        let lastT = performance.now();
        const tick = (now) => {
          const dt = Math.min(0.05, (now - lastT) / 1000);
          lastT = now;
          const glCvs = document.getElementById('poker3dCanvas');
          const ovCvs = document.getElementById('pokerFaceCanvas');
          if (!glCvs || !ovCvs || tab !== 'poker') { pkRaf = null; return; }

          // Advance 3D card flight & smooth Y-axis flip rotation!
          const advanceCards = (arr) => {
            for (const card of arr) {
              if (card.fly < 1) card.fly = Math.min(1, card.fly + dt * 3.8);
              const diff = card.flipTarget - card.flip;
              if (Math.abs(diff) > 0.01) card.flip += diff * Math.min(1, dt * 11);
              else card.flip = card.flipTarget;
            }
          };
          advanceCards(pkDealerCards);
          advanceCards(pkPlayerCards);

          if (poker3d) {
            poker3d.render({
              dealerCards: pkDealerCards,
              playerCards: pkPlayerCards,
              dealerMood: pkDealerMood,
              betCoins: pkBetCoins,
              winCoins: pkWinCoins
            });
          }

          // Project razor-sharp 2D vector card faces onto the 3D WebGL cards!
          const rect = ovCvs.getBoundingClientRect();
          const cssW = rect.width || 350, cssH = rect.height || 252;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const pw = Math.floor(cssW * dpr), ph = Math.floor(cssH * dpr);
          if (ovCvs.width !== pw || ovCvs.height !== ph) { ovCvs.width = pw; ovCvs.height = ph; }
          const ctx = ovCvs.getContext('2d');
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, cssW, cssH);

          lastProjectedPlayer = [];
          const drawRow = (cards, isPlayer) => {
            if (!poker3d) return;
            cards.forEach((card, idx) => {
              const pr = poker3d.projectCard(card, cssW, cssH);
              if (!pr.visible) return;
              if (isPlayer) lastProjectedPlayer.push({ idx, ...pr });
              const cosF = Math.cos(pr.flip);
              const absC = Math.abs(cosF);
              if (absC < 0.06) return; // Card edge-on during 3D flip!
              const w = pr.halfW * 1.92 * absC;
              const h = pr.halfH * 1.88;
              ctx.save();
              ctx.translate(pr.x, pr.y);
              if (cosF >= 0) {
                // Face-up crisp vector card!
                const sym = PK_SYMS[card.sym] || PK_SYMS[0];
                ctx.fillStyle = sym.bg;
                ctx.strokeStyle = card.selected ? '#facc15' : card.highlight ? '#22c55e' : sym.rim;
                ctx.lineWidth = card.selected || card.highlight ? 2.6 : 1.5;
                ctx.beginPath(); ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 6); ctx.fill(); ctx.stroke();
                // Patterned face: clipped motif field + inner frame + corner pips
                ctx.save();
                ctx.beginPath(); ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 6); ctx.clip();
                // Bold ground pattern (地紋): repeating mini-emblems + lattice,
                // clearly visible behind the main symbol on every card.
                ctx.strokeStyle = sym.col; ctx.globalAlpha = 0.20; ctx.lineWidth = 1;
                for (let d = -h; d < h; d += 10) {
                  ctx.beginPath(); ctx.moveTo(-w * 0.5, d); ctx.lineTo(w * 0.5, d + w); ctx.stroke();
                  ctx.beginPath(); ctx.moveTo(-w * 0.5, d + w); ctx.lineTo(w * 0.5, d); ctx.stroke();
                }
                ctx.globalAlpha = 0.34; ctx.fillStyle = sym.col;
                ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                let row = 0;
                for (let py = -h * 0.5 + 8; py < h * 0.5; py += 15, row++) {
                  for (let px = -w * 0.5 + 8 + (row % 2 ? 7.5 : 0); px < w * 0.5; px += 15) {
                    ctx.fillText(sym.icon, px, py);
                  }
                }
                ctx.globalAlpha = 0.14;
                ctx.font = `${Math.round(h * 0.72)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(sym.icon, 0, 2);
                ctx.restore();
                ctx.strokeStyle = sym.rim; ctx.globalAlpha = 0.75; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.roundRect(-w * 0.5 + 3.5, -h * 0.5 + 3.5, w - 7, h - 7, 4); ctx.stroke();
                ctx.globalAlpha = 1;
                if (absC > 0.55) {
                  ctx.fillStyle = sym.col; ctx.font = '900 9px sans-serif'; ctx.textAlign = 'center';
                  ctx.fillText(sym.icon, -w * 0.5 + 8, -h * 0.5 + 11);
                  ctx.save(); ctx.translate(w * 0.5 - 8, h * 0.5 - 11); ctx.rotate(Math.PI);
                  ctx.fillText(sym.icon, 0, 0); ctx.restore();
                }
                ctx.save();
                ctx.scale(absC, 1);
                drawPkSymbolVector(ctx, card.sym, Math.min(pr.halfW, pr.halfH) * 0.72);
                ctx.restore();
                ctx.save();
                ctx.font = `${Math.round(Math.min(w, h) * 0.52)}px sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 2;
                ctx.fillText(sym.icon, 0, -h * 0.06);
                ctx.restore(); ctx.textBaseline = 'alphabetic';
                // Corner rank stars / badge
                if (absC > 0.55) {
                  ctx.fillStyle = sym.col; ctx.font = '900 8px sans-serif'; ctx.textAlign = 'center';
                  ctx.fillText(sym.name.slice(0, 4), 0, h * 0.44);
                }
              } else {
                // Crimson & Gold ornate diamond card back!
                ctx.fillStyle = '#991b1b';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 6); ctx.fill(); ctx.stroke();
                ctx.save();
                ctx.beginPath(); ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 6); ctx.clip();
                ctx.strokeStyle = 'rgba(253,224,71,0.30)'; ctx.lineWidth = 1;
                for (let d = -h; d < h; d += 9) {
                  ctx.beginPath(); ctx.moveTo(-w * 0.5, d); ctx.lineTo(w * 0.5, d + w); ctx.stroke();
                  ctx.beginPath(); ctx.moveTo(-w * 0.5, d + w); ctx.lineTo(w * 0.5, d); ctx.stroke();
                }
                ctx.restore();
                ctx.strokeStyle = 'rgba(253,224,71,0.85)'; ctx.lineWidth = 1.1;
                ctx.beginPath(); ctx.roundRect(-w * 0.5 + 3.5, -h * 0.5 + 3.5, w - 7, h - 7, 4); ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(0, -h * 0.34); ctx.lineTo(w * 0.34, 0);
                ctx.lineTo(0,  h * 0.34); ctx.lineTo(-w * 0.34, 0);
                ctx.closePath(); ctx.stroke();
                ctx.font = `${Math.round(h * 0.30)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('🌹', 0, 1); ctx.textBaseline = 'alphabetic';
              }
              ctx.restore();

              // Floating "🔄 交換" tag above selected player card!
              if (isPlayer && card.selected && pkPhase === 'choose') {
                ctx.save();
                ctx.fillStyle = '#facc15';
                ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(pr.x - 19, pr.y - pr.halfH - 16, 38, 15, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#1c0a00'; ctx.font = '900 9px sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('🔄交換', pr.x, pr.y - pr.halfH - 5.5);
                ctx.restore();
              }
            });
          };
          drawRow(pkDealerCards, false);
          drawRow(pkPlayerCards, true);

          // Live Hand Name Badges overlaid cleanly on left edge of felt!
          if (pkPlayerCards.length === 5 && (pkPhase === 'choose' || pkPhase === 'drawing' || pkPhase === 'showdown')) {
            const pEv = evalPkHand(pkPlayerCards);
            ctx.save();
            ctx.fillStyle = 'rgba(0,0,0,0.72)';
            ctx.beginPath(); ctx.roundRect(6, cssH - 22, 134, 17, 5); ctx.fill();
            ctx.fillStyle = pEv.rank >= 3 ? '#fde047' : pEv.rank >= 1 ? '#5ef29d' : '#cbd5e1';
            ctx.font = '900 10px sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`順ちゃん: ${pEv.name}`, 11, cssH - 10);
            ctx.restore();
          }
          if (pkDealerCards.length === 5 && pkPhase === 'showdown') {
            const dEv = evalPkHand(pkDealerCards);
            ctx.save();
            ctx.fillStyle = 'rgba(0,0,0,0.72)';
            ctx.beginPath(); ctx.roundRect(6, 6, 138, 17, 5); ctx.fill();
            ctx.fillStyle = '#fda4af'; ctx.font = '900 10px sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`ジュイージ: ${dEv.name}`, 11, 18);
            ctx.restore();
          }
          pkRaf = requestAnimationFrame(tick);
        };
        pkRaf = requestAnimationFrame(tick);
      };

      const togglePkCard = (idx) => {
        if (pkPhase !== 'choose' || !pkPlayerCards[idx]) return;
        pkPlayerCards[idx].selected = !pkPlayerCards[idx].selected;
        if (core.sfx.pokerSelect) core.sfx.pokerSelect(pkPlayerCards[idx].selected);
        updatePokerUi();
      };

      const startPkDeal = () => {
        core.sfx.init();
        const cur = core.getSave();
        if (cur.walletYen < pkCoinUnit) { rpg.showToast('💸 コイン代が足りない！レートを下げよう'); return; }
        clearPkTimers();
        cur.walletYen -= pkCoinUnit; r.casinoProfit -= pkCoinUnit; r.casinoHands++; sessionHands++;
        pkBetCoins = 1; pkWinCoins = 0; pkPhase = 'dealing'; pkDealerMood = 'deal';
        pkDeck = freshPkDeck();
        pkDealerCards = []; pkPlayerCards = [];
        pkStatus = '🃏 ジュイージが3Dカードを配っている…';
        refreshMeta(); updatePokerUi();

        // Staggered 3D dealing flight from card shoe!
        for (let i = 0; i < 5; i++) {
          later(() => {
            pkDealerCards.push({ row: 'dealer', idx: i, sym: popPkSym(), fly: 0, flip: Math.PI, flipTarget: Math.PI, selected: false, highlight: false });
            if (core.sfx.pokerDeal) core.sfx.pokerDeal();
          }, i * 75);
          later(() => {
            const cObj = { row: 'player', idx: i, sym: popPkSym(), fly: 0, flip: Math.PI, flipTarget: Math.PI, selected: false, highlight: false };
            pkPlayerCards.push(cObj);
            if (core.sfx.pokerDeal) core.sfx.pokerDeal();
            later(() => {
              cObj.flipTarget = 0;
              if (core.sfx.pokerFlip) core.sfx.pokerFlip();
            }, 220);
          }, 390 + i * 85);
        }
        later(() => {
          pkPhase = 'choose'; pkDealerMood = 'think';
          const ev = evalPkHand(pkPlayerCards);
          pkStatus = `✨ 現在【${ev.name}】！交換したいカードをタップ（＋追加ベット最大5枚まで可能）`;
          updatePokerUi();
        }, 1060);
      };

      const raisePkBet = () => {
        if (pkPhase !== 'choose' || pkBetCoins >= 5) return;
        const cur = core.getSave();
        if (cur.walletYen < pkCoinUnit) { rpg.showToast('💸 追加コイン代が足りない！'); return; }
        cur.walletYen -= pkCoinUnit; r.casinoProfit -= pkCoinUnit;
        pkBetCoins += 1;
        if (core.sfx.slotBet) core.sfx.slotBet(); else core.sfx.chucker();
        pkStatus = `🪙 追加ベット！現在 ${pkBetCoins}コイン (¥${(pkBetCoins * pkCoinUnit).toLocaleString()}) 賭け中!!`;
        refreshMeta(); updatePokerUi();
      };

      const drawAndShowdownPk = () => {
        if (pkPhase !== 'choose') return;
        core.sfx.init();
        clearPkTimers();
        pkPhase = 'drawing'; pkDealerMood = 'deal';
        const swapIdxs = pkPlayerCards.map((c, i) => c.selected ? i : -1).filter(i => i >= 0);
        pkStatus = swapIdxs.length > 0 ? `🔄 ${swapIdxs.length}枚を交換中…！` : '✊ ノーチェンジで勝負!! ジュイージが思考中…';
        updatePokerUi();

        // 1. Replace Player Selected Cards with 3D Flight & Flip!
        swapIdxs.forEach((idx, k) => {
          later(() => {
            const nc = { row: 'player', idx, sym: popPkSym(), fly: 0, flip: Math.PI, flipTarget: Math.PI, selected: false, highlight: false };
            pkPlayerCards[idx] = nc;
            if (core.sfx.pokerDeal) core.sfx.pokerDeal();
            later(() => { nc.flipTarget = 0; if (core.sfx.pokerFlip) core.sfx.pokerFlip(); }, 210);
          }, k * 110);
        });

        // 2. Smart Dealer AI swaps non-paired cards in 3D!
        const dBaseDelay = swapIdxs.length * 110 + 360;
        later(() => {
          const dEv = evalPkHand(pkDealerCards);
          const dSwaps = [];
          pkDealerCards.forEach((c, idx) => {
            if (!dEv.pairedSyms.has(c.sym)) {
              // If dealer has junk, keep crown/star to chase high pair; otherwise swap
              if (dEv.rank === 0 && c.sym >= 4 && dSwaps.length >= 3) return;
              dSwaps.push(idx);
            }
          });
          pkStatus = dSwaps.length > 0 ? `🎩 ジュイージが ${dSwaps.length}枚を交換した!! いざオープン!!` : '🎩 ジュイージ「フッ…俺はノーチェンジだ!! オープン!!」';
          updatePokerUi();
          dSwaps.forEach((idx, k) => {
            later(() => {
              pkDealerCards[idx] = { row: 'dealer', idx, sym: popPkSym(), fly: 0, flip: Math.PI, flipTarget: Math.PI, selected: false, highlight: false };
              if (core.sfx.pokerDeal) core.sfx.pokerDeal();
            }, k * 90);
          });

          // 3. Rhythmic 1-by-1 3D Dealer Flip Reveal & Exact Settlement!
          const revStart = dSwaps.length * 90 + 360;
          for (let i = 0; i < 5; i++) {
            later(() => {
              if (pkDealerCards[i]) {
                pkDealerCards[i].flipTarget = 0;
                if (core.sfx.pokerFlip) core.sfx.pokerFlip();
              }
            }, revStart + i * 130);
          }

          later(() => {
            pkPhase = 'showdown';
            const pEv = evalPkHand(pkPlayerCards);
            const dEvF = evalPkHand(pkDealerCards);
            const cmp = comparePkHands(pEv, dEvF);
            pkPlayerCards.forEach(c => { c.highlight = cmp > 0 && pEv.pairedSyms.has(c.sym); });
            pkDealerCards.forEach(c => { c.highlight = cmp < 0 && dEvF.pairedSyms.has(c.sym); });

            const totalStake = pkBetCoins * pkCoinUnit;
            const cur = core.getSave();
            if (cmp > 0) {
              const mult = Math.max(2, pEv.mult);
              const won = totalStake * mult;
              cur.walletYen += won; r.casinoProfit += won;
              pkStreak += 1; pkWinCoins = Math.min(14, pkBetCoins * mult);
              pkDealerMood = 'lose';
              if (core.sfx.pokerWin) core.sfx.pokerWin(mult >= 6); else core.sfx.jackpotFanfare();
              core.shiftPsyche(mult >= 6 ? 12 : 7, 8);
              pkStatus = `🎉 勝利!!【${pEv.name} ×${mult}】vs ${dEvF.name} → +¥${won.toLocaleString()} (★${pkStreak}連勝!)`;
              rpg.addDiary(`3D絵合わせポーカー勝利【${pEv.name}】(+¥${(won - totalStake).toLocaleString()})`);
              rpg.showToast(`🍄 3Dポーカー勝利!! +¥${won.toLocaleString()}!!`);
            } else if (cmp === 0) {
              cur.walletYen += totalStake; r.casinoProfit += totalStake;
              pkDealerMood = 'idle';
              if (core.sfx.pokerFlip) core.sfx.pokerFlip();
              pkStatus = `🤝 ドロー (引き分け)【${pEv.name}】賭け金 ¥${totalStake.toLocaleString()} 返還！`;
            } else {
              pkStreak = 0; pkWinCoins = 0; pkDealerMood = 'win';
              if (core.sfx.pokerLose) core.sfx.pokerLose(); else core.sfx.puchun();
              core.shiftPsyche(-7, 6);
              pkStatus = `💀 ジュイージ勝利…【${dEvF.name}】vs ${pEv.name} (-¥${totalStake.toLocaleString()})`;
              rpg.addDiary(`3D絵合わせポーカー敗北 (-¥${totalStake.toLocaleString()})`);
            }
            core.persist(true); refreshMeta(); updatePokerUi(); rpg.checkSpecialEndings();
          }, revStart + 760);
        }, dBaseDelay);
      };

      const updatePokerUi = () => {
        const logEl = document.getElementById('casinoLog');
        if (logEl && tab === 'poker') logEl.textContent = pkStatus;
        const ctrl = document.getElementById('pokerCtrlBox');
        if (!ctrl || tab !== 'poker') return;
        const dsCoins = document.getElementById('dsCoins');
        if (dsCoins) dsCoins.innerHTML = `🪙<strong>${Math.floor(core.getSave().walletYen / pkCoinUnit).toLocaleString()}</strong><small> BET ${'🪙'.repeat(pkBetCoins)}</small>`;
        const dsStreak = document.getElementById('dsStreak');
        if (dsStreak) dsStreak.innerHTML = pkStreak > 0
          ? `${'⭐'.repeat(Math.min(5, pkStreak))}<span class="ds-streak-num">${pkStreak}</span>` : '';
        const swapCnt = pkPlayerCards.filter(c => c.selected).length;
        const busy = pkPhase === 'dealing' || pkPhase === 'drawing';
        const inChoose = pkPhase === 'choose';
        ctrl.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:10.5px;font-weight:900;color:#fde68a;">
            <span>🪙 BET: <strong style="color:#5ef29d;">${pkBetCoins}枚</strong> (¥${(pkBetCoins * pkCoinUnit).toLocaleString()})</span>
            <span>⭐ 連勝: <strong style="color:#facc15;">${'★'.repeat(Math.min(5, pkStreak)) || '0'}</strong></span>
          </div>
          ${inChoose ? `
            <div class="ds-card-row" role="group" aria-label="交換するカードをタップ">
              ${pkPlayerCards.map((c, i) => { const sy = PK_SYMS[c.sym]; return `
                <button class="ds-card-btn ${c.selected ? 'selected' : ''} pkCardChip" data-idx="${i}"
                  style="--sym-col:${sy.col};--sym-bg:${sy.bg};--sym-rim:${sy.rim};"
                  aria-pressed="${c.selected}" aria-label="${sy.name} ${c.selected ? '交換する' : '残す'}">
                  <span class="ds-card-corner tl">${sy.icon}</span>
                  <span class="ds-card-pic">${sy.icon}</span>
                  <span class="ds-card-name">${sy.name}</span>
                  <span class="ds-card-state">${c.selected ? '🔄 交換' : 'タップで交換'}</span>
                  <span class="ds-card-corner br">${sy.icon}</span>
                </button>`; }).join('')}
            </div>
            <div style="font-size:10.5px;color:#bae6fd;text-align:center;line-height:1.5;">💡 ${(() => {
              const ev = evalPkHand(pkPlayerCards);
              if (ev.rank >= 4) return '強い役！交換せず勝負、追加ベットもアリ。';
              if (ev.rank >= 1) return 'ペアの絵柄を残して、他を交換するのが基本だよ。';
              return '役なし。強い絵柄（👑⭐）を残して他を交換してみよう。';
            })()}</div>
            <div class="mg-row3">
              <button class="mg-btn cyan" id="pkAssistBtn">💡 おすすめ交換</button>
              <button class="mg-btn gold" id="pkRaiseBtn" ${pkBetCoins >= 5 ? 'disabled' : ''}>🪙 追加ベット (残${5 - pkBetCoins})</button>
              <button class="mg-btn green" id="pkDrawBtn">${swapCnt > 0 ? `🔄 ${swapCnt}枚交換して勝負!!` : '✊ そのまま勝負!!'}</button>
            </div>
          ` : `
            ${pkPhase === 'showdown' && pkDealerCards.length === 5 && pkPlayerCards.length === 5 ? (() => {
              const pEv = evalPkHand(pkPlayerCards), dEv = evalPkHand(pkDealerCards);
              const cmp = comparePkHands(pEv, dEv);
              const row = (cards, ev, label, win) => `
                <div class="ds-show-row ${win ? 'win' : ''}">
                  <div class="ds-show-label">${label}<strong>${ev.name}</strong>${win ? '<span class="ds-win-badge">WIN</span>' : ''}</div>
                  <div class="ds-show-cards">${cards.map(c => { const sy = PK_SYMS[c.sym]; return `
                    <span class="ds-mini-card ${ev.pairedSyms.has(c.sym) ? 'paired' : ''}"
                      style="--sym-col:${sy.col};--sym-bg:${sy.bg};--sym-rim:${sy.rim};" title="${sy.name}">${sy.icon}</span>`; }).join('')}
                  </div>
                </div>`;
              return `<div class="ds-showdown">
                ${row(pkDealerCards, dEv, '🎩 ジュイージ', cmp < 0)}
                <div class="ds-vs">${cmp > 0 ? '🎉 順ちゃんの勝ち！' : cmp < 0 ? '💀 ジュイージの勝ち…' : '🤝 引き分け'}</div>
                ${row(pkPlayerCards, pEv, '🧑 順ちゃん', cmp > 0)}
              </div>`;
            })() : ''}
            <button class="mg-btn gold" id="pkDealBtn" style="padding:11px;font-size:13px;" ${busy ? 'disabled' : ''}>
              ${busy ? '🃏 カード演出中…' : `🍄 3Dディール開始 (1枚 ¥${pkCoinUnit.toLocaleString()})`}
            </button>
          `}
        `;
        ctrl.querySelectorAll('.pkCardChip').forEach(b => b.addEventListener('click', () => togglePkCard(Number(b.dataset.idx))));
        const dBtn = ctrl.querySelector('#pkDealBtn');
        if (dBtn) dBtn.addEventListener('click', startPkDeal);
        const aBtn = ctrl.querySelector('#pkAssistBtn');
        if (aBtn) aBtn.addEventListener('click', () => {
          const ev = evalPkHand(pkPlayerCards);
          if (ev.rank >= 4) {
            pkPlayerCards.forEach(c => { c.selected = false; });
          } else if (ev.pairedSyms.size) {
            pkPlayerCards.forEach(c => { c.selected = !ev.pairedSyms.has(c.sym); });
          } else {
            const keep = [...pkPlayerCards].sort((a, b) => b.sym - a.sym).slice(0, 2);
            pkPlayerCards.forEach(c => { c.selected = !keep.includes(c); });
          }
          if (core.sfx.pokerSelect) core.sfx.pokerSelect(true);
          updatePokerUi();
        });
        const rBtn = ctrl.querySelector('#pkRaiseBtn');
        if (rBtn) rBtn.addEventListener('click', raisePkBet);
        const drBtn = ctrl.querySelector('#pkDrawBtn');
        if (drBtn) drBtn.addEventListener('click', drawAndShowdownPk);
      };

      const pockets = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
      const wheelColor = i => i === 0 ? '緑' : i % 2 ? '赤' : '黒';
      let wheelIndex = null, wheelBet = '赤';
      let wheelLog = '赤・黒・奇数・偶数は2倍（0は対象外）。数字1点は36倍。倍率は元金込み。';

      // Angular drag and two short bounces only animate the outcome already drawn.
      // Angle zero is the seat-facing pocket. Clearing whole turns at rest keeps
      // the next spin continuous even if the same number is drawn twice.
      function wheelPose(from, to, t) {
        const n = pockets.length, step = 2 * Math.PI / n;
        const arc = 2 * Math.PI + ((from - to + n) % n) * step;
        const remaining = arc * (1 - t) ** 2;
        const flight = Math.max(0, 1 - t / .84);
        const fall = Math.max(0, Math.min(1, (t - .54) / .30));
        const drop = fall * fall * (3 - 2 * fall);
        const settle = Math.max(0, (t - .84) / .16);
        const bounce = (a, b) => {
          const u = (t - a) / (b - a);
          return Math.max(0, 4 * u * (1 - u));
        };
        return {
          rotor: -to * step - remaining,
          ball: -remaining + (4 * Math.PI + 2.3 + arc) * flight ** 2
            + .31 * step * Math.sin(settle * 3 * Math.PI) * (1 - settle) ** 2,
          radius: 389 - 119 * drop + 8 * bounce(.84, .93),
          lift: 24 * (1 - drop) + 20 * bounce(.68, .84) + 9 * bounce(.84, .93) + 3 * bounce(.93, 1)
        };
      }

      function makeWheelScene(canvas) {
        const ctx = canvas.getContext('2d');
        if (!ctx) return () => {};
        const tau = Math.PI * 2, step = tau / pockets.length;
        const cx = 480, cy = 309, depth = 2350, tilt = .555;
        // Project each height at the same table camera. A level circle is an
        // ellipse whose centre moves towards the viewer as its radius grows.
        function point(angle, r, h) {
          const z = r * Math.cos(angle), k = 1 / (1 - z / depth);
          return [cx - r * Math.sin(angle) * k, cy + (z * tilt - h) * k, k];
        }
        const back = document.createElement('canvas');
        back.width = canvas.width;
        back.height = canvas.height;
        let c = back.getContext('2d');
        if (!c) return () => {};
        const gradient = (x, y, u, v, ...cols) => {
          const g = c.createLinearGradient(x, y, u, v);
          cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
          return g;
        };
        const oval = (x, y, w, h, color) => {
          c.fillStyle = color;
          c.beginPath();
          c.ellipse(x, y, w, h, 0, 0, tau);
          c.fill();
        };
        const ring = (r, h, color) => {
          const k = 1 / (1 - (r / depth) ** 2);
          oval(cx, cy + (tilt * r * r / depth - h) * k,
            r * Math.sqrt(k), r * (tilt - h / depth) * k, color);
        };
        const cap = (x, y, r) => {
          const g = c.createRadialGradient(x - r * .32, y - r * .57, 1, x, y, r);
          ['#fff6d5', '#f4c475', '#5d2c12', '#edb562'].forEach((col, j) => g.addColorStop(j / 3, col));
          oval(x, y, r, r, g);
        };
        const metal = (x, w) => gradient(x - w, 0, x + w, 0,
          '#442411', '#c5823a', '#ffeab1', '#ab6126', '#613215', '#f7c477', '#fff7d3', '#9d5620', '#522c19');
        const wood = gradient(30, 0, 930, 0,
          '#160e0b', '#69271d', '#a65329', '#5f2417', '#36120d', '#803b21', '#45150d', '#170908');

        // The room, rail, fixed track and chips are painted only on mounting.
        c.fillStyle = gradient(0, 0, 0, 180, '#120e10', '#42211a', '#150c0b', '#06170e');
        c.fillRect(0, 0, 960, 660);
        for (let x = 0; x <= 960; x += 96) {
          c.fillStyle = metal(x, 4);
          c.fillRect(x - 4, 0, 8, 140);
          const light = c.createRadialGradient(x + 48, 28, 2, x + 48, 28, 52);
          light.addColorStop(0, '#ffdfa0');
          light.addColorStop(.16, '#dc863c88');
          light.addColorStop(1, '#b5551200');
          oval(x + 48, 28, 52, 52, light);
        }
        c.fillStyle = metal(cx, 405);
        c.fillRect(0, 60, 960, 5);
        c.fillStyle = gradient(0, 65, 0, 114, '#512a18', '#180e0a', '#412013', '#07090a');
        c.fillRect(0, 65, 960, 50);
        c.fillStyle = metal(cx, 180);
        c.fillRect(293, 0, 374, 66);
        c.fillStyle = '#160f10';
        c.fillRect(297, 0, 366, 62);
        c.textAlign = 'center';
        c.font = 'bold 25px Georgia, serif';
        c.fillStyle = '#fce2a7';
        c.fillText('B L A C K   R O S E', cx, 43);
        for (const x of [329, 631]) {
          c.save();
          c.translate(x, 32);
          c.rotate(Math.PI / 4);
          c.strokeStyle = '#b6914d';
          c.lineWidth = 2;
          c.strokeRect(-9, -9, 18, 18);
          c.fillRect(-4, -4, 8, 8);
          c.restore();
        }

        const felt = c.createRadialGradient(410, 475, 195, 480, 380, 556);
        felt.addColorStop(0, '#23825e');
        felt.addColorStop(.7, '#0c4b38');
        felt.addColorStop(1, '#061c1c');
        c.fillStyle = felt;
        c.fillRect(0, 114, 960, 546);
        c.fillStyle = '#c0ffda19';
        for (let i = 0; i < 9000; i++) {
          const x = (i * 317) % 960;
          if (x < 175 || x > 785) c.fillRect(x, 114 + (i * i * 7.13) % 546, 2, 1);
        }
        c.shadowBlur = 28;
        c.shadowColor = '#000';
        oval(cx, 373, 459, 281, '#040a09');
        c.shadowBlur = 0;
        const rail = metal(cx, 448);
        ring(441, -20, '#120905');
        ring(441, -15, rail);
        ring(441, -9, wood);
        ring(441, 17, '#2b120b');
        ring(441, 21, rail);
        ring(441, 26, '#481f11');
        ring(439, 28, wood);
        for (let i = 0; i < 14; i++) ring(436 - i * 1.45, 28, i % 2 ? '#22090328' : '#fff4c718');
        ring(415, 28, rail);
        ring(411, 26, '#381c0e');
        ring(405, 20, '#100908');
        ring(401, 18, gradient(65, 0, 895, 0, '#2a1009', '#7a3317', '#b56237', '#481c0d', '#1c0a05', '#69321a', '#221009'));
        ring(380, 18, rail);
        ring(377, 18, wood);
        ring(358, 9, '#130907');
        ring(353, 9, rail);
        ring(350, 7, '#170d0d');
        for (let i = 0; i < 12; i++) {
          const [x, y, k] = point((i + .5) * tau / 12, 371, 11);
          oval(x, y, 8 * k, 5 * k, '#250f05');
          oval(x, y - 3, 7 * k, 5 * k, metal(x, 7));
        }

        function chips(x, y, count, ink, edge) {
          oval(x + 5, y + 3, 52, 23, '#001405ad');
          for (let i = 0; i < count; i++) {
            const top = y - i * 9;
            oval(x, top, 45, 20, '#160d0a');
            oval(x, top - 2, 45, 20, edge);
            oval(x, top - 8, 45, 20, ink);
            for (let j = 0; j < 8; j++) {
              const a = j * tau / 8 + i * .3;
              const u = x + 40 * Math.sin(a), v = top + 18 * Math.cos(a);
              oval(u, v - 8, 5, 2.4, '#fff4c9');
              if (Math.cos(a) > 0) oval(u, v - 4, 4, 4, '#d4c3a1');
            }
          }
          oval(x, y - count * 9, 32, 14, '#ebd7a8');
          oval(x, y - count * 9, 29, 12, ink);
          oval(x, y - count * 9, 12, 5, '#ddbb7a');
        }
        chips(69, 585, 7, '#b53736', '#681118');
        chips(143, 616, 4, '#273248', '#111826');
        chips(883, 573, 5, '#273248', '#111826');
        chips(809, 605, 3, '#b53736', '#681118');
        chips(900, 632, 1, '#1c766a', '#103d34');

        function sector(angle, inner, outer, height, color) {
          c.beginPath();
          for (const sign of [-1, 1]) {
            const a = angle + sign * step / 2;
            const [x, y] = point(a, sign < 0 ? inner : outer, height);
            const [u, v] = point(a, sign < 0 ? outer : inner, height);
            c.lineTo(x, y);
            c.lineTo(u, v);
          }
          c.closePath();
          c.fillStyle = color;
          c.fill();
          c.strokeStyle = rail;
          c.lineWidth = 2;
          c.stroke();
        }

        // Turned wood catches the two fixed sources of light over the table.
        function cone() {
          ring(252, 4, rail);
          ring(242, 10, '#2e1108');
          ring(236, 14, wood);
          ring(226, 15, rail);
          ring(223, 15, gradient(264, 0, 696, 0, '#642313', '#b36437', '#742611', '#43170f', '#280d0e', '#661d12', '#b36029'));
          for (let i = 0; i < 80; i++) ring(221 - i * 1.475, 16 + i * .407, i % 2 ? '#58120504' : '#ffc78202');
          c.shadowColor = '#100301d6';
          c.shadowBlur = 32;
          c.shadowOffsetX = 21;
          c.shadowOffsetY = 12;
          ring(103, 50, rail);
          c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0;
          ring(94, 52, wood);
          ring(76, 59, metal(cx, 76));
          ring(60, 64, '#58250c');
          ring(58, 71, metal(cx, 56));
          ring(49, 76, '#3a1909');
        }

        cone();
        c = ctx;
        function hub(angle) {
          c.fillStyle = metal(cx, 27);
          c.fillRect(cx - 27, cy - 168, 54, 101);
          for (const h of [79, 89, 143, 166]) ring(33, h, metal(cx, 33));
          for (let i = 0; i < 4; i++) {
            const [x, y, k] = point(angle + i * tau / 4, 87, 145);
            c.beginPath();
            c.moveTo(cx, cy - 145);
            c.lineTo(x, y);
            c.lineWidth = 11;
            c.strokeStyle = '#652f14';
            c.stroke();
            c.lineWidth = 6;
            c.strokeStyle = '#f0c984';
            c.stroke();
            cap(x, y, 13 * k);
          }
          cap(cx, cy - 176, 26);
          oval(cx - 7, cy - 189, 10, 5, '#fff6d2');
        }

        function ivory(pose) {
          const [x, y, k] = point(pose.ball, pose.radius, pose.lift + 11);
          const [sx, sy] = point(pose.ball, pose.radius, -3);
          const r = 13 * k;
          oval(sx + 2, sy, r * 1.12, .40 * r, '#090409ad');
          const pearl = c.createRadialGradient(x - r * .4, y - r * .45, 1, x, y, r);
          pearl.addColorStop(0, '#fff');
          pearl.addColorStop(.4, '#fffdf1');
          pearl.addColorStop(.82, '#ddcba6');
          pearl.addColorStop(1, '#83715c');
          oval(x, y, r, r, pearl);
        }

        // Nine small poses baked from the Black Rose poker head-and-arm mesh.
        // No live 3D context or extra frame loop is needed, even without WebGL.
        const dealer = document.createElement('img');
        dealer.decoding = 'async';
        let pendingFrame = null;
        function paintDealer(pose, progress) {
          const cell = progress == null || progress < .09 || progress > .97 ? 0
            : progress < .23 || progress > .85 ? 1 : 2 + Math.round(3 * (1 + Math.sin(pose.ball)));
          c.save();
          c.beginPath();
          c.rect(0, 0, 960, 660);
          c.moveTo(cx + 450, 324);
          c.ellipse(cx, 324, 450, 241, 0, 0, tau);
          c.clip('evenodd');
          // Stand behind the rim, with a gloved hand above the side ledge.
          oval(886, 219, 56, 18, '#0a0607a8');
          c.beginPath();
          c.moveTo(801, 224); c.lineTo(940, 209); c.lineTo(938, 225); c.lineTo(803, 238);
          c.closePath(); c.fillStyle = '#2e1914'; c.fill();
          c.lineWidth = 2; c.strokeStyle = '#a96c3c'; c.stroke();
          c.drawImage(dealer, (cell % 3) * 216, Math.floor(cell / 3) * 204, 216, 204, 647, -8, 294, 277);
          c.restore();
        }
        // Decorative chip handling after the result is public. The same
        // contact point drives the glove and stack while they move together.
        const ease = (a, b, u) => {
          const t = Math.max(0, Math.min(1, (u - a) / (b - a)));
          return t * t * (3 - 2 * t);
        };
        function settleChips(u, win) {
          const reach = ease(0, .27, u), transfer = ease(.29, .73, u);
          const release = ease(.76, 1, u);
          // Pass chips along the small ledge beside the dealer rather than
          // reaching across the entire wheel to the player's foreground.
          const x = win ? 924 - 20 * transfer : 904 + 20 * transfer;
          const y = win ? 237 + 113 * transfer : 350 - 113 * transfer;
          const handX = x + (1 - reach + release) * 8;
          const handY = y - (1 - reach + release) * 42;
          const wristX = handX + 13, wristY = handY - 42;
          const elbowX = 911 + (wristY - 195) * .13;
          const elbowY = 188 + (wristY - 195) * .49;
          c.save();
          c.globalAlpha = Math.min(1, reach * 4) * (1 - ease(.87, 1, u));
          const shadow = '#09080760';
          oval(wristX - 11, wristY + 22, 25, 14, shadow);
          oval(handX + 1, handY + 12, 26, 10, shadow);
          // Shoulder and forearm turn around a visible elbow fold. The
          // shoulder starts within the portrait; the table hides its root.
          c.beginPath();
          c.moveTo(843, 164);
          c.quadraticCurveTo(858, 154, 874, 171);
          c.quadraticCurveTo(elbowX + 7, elbowY - 24, elbowX + 13, elbowY - 4);
          c.quadraticCurveTo(elbowX + 13, elbowY + 11, elbowX, elbowY + 14);
          c.quadraticCurveTo(867, 197, 846, 184);
          c.quadraticCurveTo(840, 176, 843, 164);
          c.fillStyle = gradient(848, 165, 929, 202, '#16131d', '#3b343d', '#1b171d');
          c.fill();
          c.strokeStyle = '#130e15'; c.lineWidth = 2; c.stroke();

          c.beginPath();
          c.moveTo(elbowX + 8, elbowY - 7);
          c.quadraticCurveTo(elbowX + 16, elbowY + 9, wristX + 14, wristY + 3);
          c.lineTo(wristX - 12, wristY - 2);
          c.quadraticCurveTo(elbowX - 11, elbowY + 20, elbowX - 13, elbowY + 6);
          c.quadraticCurveTo(elbowX - 9, elbowY - 8, elbowX + 8, elbowY - 7);
          c.fillStyle = gradient(elbowX - 17, elbowY, elbowX + 22, elbowY, '#14111b', '#423744', '#1d1822');
          c.fill();
          c.strokeStyle = '#130e15'; c.stroke();
          c.beginPath();
          c.moveTo(elbowX - 12, elbowY + 3);
          c.quadraticCurveTo(elbowX - 4, elbowY - 4, elbowX + 7, elbowY - 1);
          c.moveTo(elbowX + 4, elbowY + 8);
          c.quadraticCurveTo(wristX + 10, wristY - 24, wristX + 5, wristY);
          c.strokeStyle = '#674962'; c.lineWidth = 2; c.stroke();
          c.translate(wristX, wristY);
          c.rotate(Math.atan2(handY - wristY, handX - wristX));
          c.scale(.82, .82);
          const glove = gradient(0, -18, 0, 18, '#a99178', '#fff2d5', '#c1a586', '#725567');
          c.fillStyle = '#eee1c4'; c.fillRect(-11, -20, 24, 40);
          c.fillStyle = '#a66d3b'; c.fillRect(-11, -20, 4, 40);
          oval(4, -12, 3, 3, '#724324');
          c.beginPath();
          c.moveTo(6, -15); c.quadraticCurveTo(23, -23, 38, -11);
          c.quadraticCurveTo(47, -13, 60, -4);
          c.quadraticCurveTo(64, 0, 59, 4);
          c.quadraticCurveTo(55, 9, 42, 4);
          c.quadraticCurveTo(45, 16, 39, 17);
          c.quadraticCurveTo(34, 19, 28, 12);
          c.quadraticCurveTo(19, 18, 6, 12);
          c.closePath();
          c.fillStyle = glove; c.fill();
          c.strokeStyle = '#5b4344'; c.lineWidth = 1.5; c.stroke();
          c.beginPath(); c.moveTo(21, -9); c.quadraticCurveTo(29, -12, 42, -5);
          c.strokeStyle = '#b59479'; c.stroke();
          c.restore();
          c.save();
          c.globalAlpha = (win ? reach : 1) * (1 - release);
          oval(x + 4, y + 7, 26, 10, shadow);
          for (let k = 0; k < 3; k++) {
            const top = y - k * 7;
            oval(x, top, 21, 10, '#542821');
            oval(x, top - 3, 21, 10, '#c2854d');
            oval(x, top - 5, 21, 9, '#762c35');
            for (let j = 0; j < 6; j++) {
              const a = j * tau / 6;
              oval(x + 18 * Math.sin(a), top - 5 + 7 * Math.cos(a), 3, 1.8, '#f5ddb6');
            }
          }
          oval(x, y - 19, 11, 5, '#b9825a');
          oval(x, y - 19, 8, 3.5, '#762c35');
          c.restore();
        }

        let zoom = 1, offsetX = 0, offsetY = 0;
        const atTable = () => c.setTransform(zoom, 0, 0, zoom, offsetX, offsetY);
        const paint = (pose, showBall, progress, settled) => {
          // The camera approaches the front of the wheel, never the hidden number.
          // The reduced-motion path always keeps the full seated view.
          const near = ease(.68, .96, progress ?? 0);
          zoom = 1 + .38 * near;
          offsetX = -960 * (zoom - 1);
          offsetY = -435 * (zoom - 1);
          atTable();
          c.drawImage(back, 0, 0);
          if (dealer.naturalWidth === 648 && dealer.naturalHeight === 612) {
            pendingFrame = null;
            paintDealer(pose, progress);
          } else if (dealer.onload) pendingFrame = [pose, showBall, progress, settled];
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = 'bold 31px Arial, sans-serif';
          pockets.forEach((number, i) => {
            const a = i * step + pose.rotor;
            sector(a, 296, 347, 4, !i ? '#007057' : i % 2 ? '#ac1623' : '#101016');
            const lit = settled === number;
            sector(a, 246, 296, -5, !i ? '#084034' : i % 2 ? '#520c17' : '#09080c');
            if (lit) sector(a, 252, 292, -4, !i ? '#197d60' : i % 2 ? '#a92a34' : '#42414c');
            const [x, y, k] = point(a, 322, 4);
            const tx = Math.cos(a) - 322 / depth, ty = tilt * Math.sin(a);
            c.save();
            c.translate(x, y);
            c.rotate(Math.atan2(ty, tx));
            c.scale(Math.min(k, k * k * Math.hypot(tx, ty)), k * .85);
            c.fillStyle = '#fff8e9';
            c.fillText(number, 0, 0);
            c.restore();
          });
          // Shade the facing side of each separator, then catch a brass edge.
          for (const [height, width, color] of [[-1, 6, '#38231c'], [5, 3, '#d5b780']]) {
            c.beginPath();
            for (let i = 0; i < pockets.length; i++) {
              const a = (i - .5) * step + pose.rotor;
              const [x, y] = point(a, 248, height);
              const [u, v] = point(a, 296, height + 1);
              c.moveTo(x, y); c.lineTo(u, v);
            }
            c.lineWidth = width;
            c.strokeStyle = color;
            c.stroke();
          }
          const far = Math.cos(pose.ball) < 0;
          if (showBall && far) ivory(pose);
          hub(pose.rotor);
          if (showBall && !far) ivory(pose);
          c.resetTransform();
        };
        let resultDetail = null;
        paint.chipHandling = win => {
          // Cache only the side of the settled tabletop touched by the arm.
          // The wheel, ball and dealer portrait need no second full redraw.
          if (!dealer.naturalWidth) return null;
          const x = 817, y = 136, w = 143, h = 264;
          const left = Math.floor(x * zoom + offsetX), top = Math.floor(y * zoom + offsetY);
          const width = canvas.width - left, height = Math.ceil((y + h) * zoom + offsetY) - top;
          if (!resultDetail) resultDetail = document.createElement('canvas');
          resultDetail.width = width;
          resultDetail.height = height;
          const detail = resultDetail.getContext('2d');
          if (!detail) return null;
          detail.drawImage(canvas, left, top, width, height, 0, 0, width, height);
          return u => {
            c.drawImage(resultDetail, left, top);
            if (u < 1) {
              c.save();
              atTable();
              c.beginPath(); c.rect(x, y, w, h); c.clip();
              settleChips(u, win);
              c.restore();
            }
          };
        };
        dealer.onload = () => {
          const frame = pendingFrame;
          pendingFrame = null;
          dealer.onload = null;
          if (frame && canvas.isConnected && canvas.closest('#rpgSubView.open')) paint(...frame);
        };
        dealer.onerror = () => { dealer.onload = null; pendingFrame = null; };
        dealer.src = 'data:image/png;base64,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';
        return paint;
      }

      function mountWheel(table) {
        // Keep all five rates on a single row even on the 320px portrait table.
        // These nodes belong to this tab and are replaced on a game switch.
        for (const section of [table.parentElement, body.querySelector('.casino-game-tabs')]) {
          section.style.width = 'min(100%, 680px)';
          section.style.marginInline = 'auto';
        }
        body.querySelector('.casino-rate-options').style.gridTemplateColumns = 'repeat(auto-fit, minmax(44px, 1fr))';
        table.style.paddingBlock = '6px';
        table.style.gap = '6px';
        const choices = ['赤', '黒', '奇数', '偶数', ...Array.from({ length: 37 }, (_, i) => String(i))];
        table.innerHTML = `
          <canvas width="960" height="660" style="display:block;align-self:center;width:min(100%,625px,59vh);height:auto;border-radius:8px" role="img" aria-label="黒薔薇 シングルゼロ・ルーレット。手前の白い球が出目を示します。"></canvas>
          <div class="mg-row2">
            <select id="wheelBet" aria-label="賭け先" style="min-width:0;min-height:48px;background:#102e28;color:white;border:1px solid #b89b60;border-radius:7px;font-size:16px">
              ${choices.map((v,i) => `<option ${v === wheelBet ? 'selected' : ''} value="${v}">${v}　×${i < 4 ? 2 : 36}</option>`).join('')}
            </select>
            <button id="wheelSpin" class="mg-btn gold" style="min-height:48px">回す ¥${betYen.toLocaleString()}</button>
          </div>`;
        const log = body.querySelector('#casinoLog');
        log.textContent = wheelLog;
        const canvas = table.querySelector('canvas');
        const draw = makeWheelScene(canvas);
        const tableLabel = '黒薔薇 シングルゼロ・ルーレット';
        const announcePocket = i => {
          canvas.setAttribute('aria-label', i === null ? tableLabel : `${tableLabel}。着地：${wheelColor(i)} ${pockets[i]} 番`);
        };
        draw(wheelPose(0, wheelIndex ?? 0, 1), wheelIndex !== null, undefined, pockets[wheelIndex]);
        announcePocket(wheelIndex);
        const select = table.querySelector('select');
        select.onchange = () => { wheelBet = select.value; };
        const spin = table.querySelector('#wheelSpin');
        let visualTurn = 0;
        spin.onclick = () => {
          const save = core.getSave();
          if (spin.disabled || !spin.isConnected) return;
          if (save.walletYen < betYen) { log.textContent = '所持金が足りません。'; return; }
          const turn = ++visualTurn;
          const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || save.settings.flashLevel === 'mild';
          const from = wheelIndex ?? 0;
          wheelIndex = Math.floor(Math.random() * pockets.length);
          const number = pockets[wheelIndex];
          const color = wheelColor(wheelIndex);
          const parity = number % 2 ? '奇数' : '偶数';
          const straight = wheelBet === String(number);
          const win = straight || (number !== 0 && (wheelBet === parity || wheelBet === color));
          const net = win ? betYen * (straight ? 35 : 1) : -betYen;
          // Commit the transaction once, even when the player exits during the spin.
          save.walletYen += net;
          r.casinoProfit += net;
          r.casinoHands++;
          sessionHands++;
          wheelLog = `${color} ${number}　${wheelBet}に賭けて ${net > 0 ? '+' : '−'}¥${Math.abs(net).toLocaleString()}`;
          rpg.addDiary('裏カジノ・ルーレット ' + wheelLog);
          core.shiftPsyche(win ? 8 : -10, 8);
          core.persist(true);
          const controls = body.querySelectorAll('.casino-game-tab,.casBetBtn,#wheelBet,#wheelSpin');
          controls.forEach(el => { el.disabled = true; });
          log.textContent = '回転中…';
          announcePocket(null);
          table.scrollIntoView({ block: 'center' });
          const stillHere = () => spin.isConnected && table.closest('#rpgSubView.open');
          const finish = () => {
            if (!stillHere()) return;
            const finalPose = wheelPose(from, wheelIndex, 1);
            draw(finalPose, true, reduced ? undefined : 1, number);
            announcePocket(wheelIndex);
            refreshMeta();
            controls.forEach(el => { el.disabled = false; });
            log.textContent = wheelLog;
            if (win) core.sfx.cashCount?.();
            spin.focus({ preventScroll: true });
            if (reduced) return;
            const handling = draw.chipHandling?.(win);
            if (!handling) return;
            const shownAt = performance.now();
            const handle = now => {
              if (turn !== visualTurn || !stillHere()) return;
              const u = Math.max(0, Math.min(1, (now - shownAt) / 920));
              handling(u);
              if (u < 1) requestAnimationFrame(handle);
            };
            requestAnimationFrame(handle);
          };
          if (reduced) finish();
          else {
            // The bet is already saved. Reveal the balance with the ball, not before it.
            const balance = table.closest('#rpgSubView.open')?.querySelector('#subViewMeta');
            if (balance) balance.textContent = '結果待ち';
            const start = performance.now();
            const tick = now => {
              if (!stillHere()) return;
              const t = Math.max(0, (now - start) / 2300);
              if (t >= 1) return finish();
              draw(wheelPose(from, wheelIndex, t), true, t);
              requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          }
          rpg.checkSpecialEndings();
        };
      }

      const render = () => {
        stopBjReadout();
        stopPkLoop();
        const reading = tab === 'bj' && bjPresentation?.settled && bjShowOrder(bjPresentation) && bjMotion();
        const lockTabs = bjState === 'playing' || pkPhase === 'dealing' || pkPhase === 'choose' || pkPhase === 'drawing';
        body.innerHTML = `
          ${tab === 'bj' ? bjStyles : ''}
          <div class="mg-row3 casino-game-tabs" role="group" aria-label="黒薔薇カジノのゲーム">
            <button class="mg-btn casino-game-tab ${tab === 'poker' ? 'gold' : 'dark'}" id="casTabPoker" aria-pressed="${tab === 'poker'}" ${lockTabs ? 'disabled' : ''}>🍄 3Dポーカー</button>
            <button class="mg-btn casino-game-tab ${tab === 'bj' ? 'red' : 'dark'}" id="casTabBj" aria-pressed="${tab === 'bj'}" ${lockTabs ? 'disabled' : ''}>🃏 ブラックジャック</button>
            <button class="mg-btn casino-game-tab ${tab === 'bac' ? 'red' : 'dark'}" id="casTabBac" aria-pressed="${tab === 'bac'}" ${lockTabs ? 'disabled' : ''}>💎 バカラ</button>
            <button class="mg-btn casino-game-tab ${tab === 'wheel' ? 'gold' : 'dark'}" id="casTabWheel" aria-pressed="${tab === 'wheel'}" ${lockTabs ? 'disabled' : ''}>ルーレット</button>
          </div>
          <div class="casino-game-panel" id="casinoGamePanel">
          ${tab === 'poker' ? `
            <div class="pc-split-layout">
              <div class="pc-split-main">
                <div class="poker3d-stage ds-poker" id="pokerStageWrap">
                  <canvas id="poker3dCanvas" width="350" height="252" role="img" aria-label="3Dポーカーのカードテーブル"></canvas>
                  <canvas id="pokerFaceCanvas" width="350" height="252" aria-hidden="true" style="cursor:pointer;"></canvas>
                  <div class="ds-paytable" aria-label="配当表">
                    ${[[5,'⭐⭐⭐⭐⭐',16],[4,'⭐⭐⭐⭐',8],[3,'⭐⭐⭐🍄🍄',6],[2,'⭐⭐⭐',4],[1,'⭐⭐🍄🍄',3],[0,'⭐⭐',2]].map(([n,icons,mult]) =>
                      `<div class="ds-pay-row"><span class="ds-pay-icons">${icons}</span><strong>${mult}</strong></div>`).join('')}
                  </div>
                  <div class="ds-streak" id="dsStreak" aria-label="連勝"></div>
                  <div class="ds-coins" id="dsCoins"></div>
                  <div class="ds-ladder" aria-label="絵柄の強さ">
                    ${[...PK_SYMS].reverse().map(sy => `<span title="${sy.name}">${sy.icon}</span>`).join('')}
                  </div>
                  <div class="ds-felt-emblem">🌹</div>
                </div>
                <div class="race-log casino-log" id="casinoLog" role="status" aria-live="polite" aria-atomic="true">${pkStatus}</div>
                <div class="pc-hotkey-bar">
                  <span><kbd>1</kbd>-<kbd>5</kbd> 交換選択</span>
                  <span><kbd>R</kbd> レイズ</span>
                  <span><kbd>Space</kbd>/<kbd>Enter</kbd> ディール・勝負</span>
                </div>
              </div>
              <div class="pc-split-side">
                <div class="mg-card" style="padding:6px 8px;gap:5px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:900;color:#fde68a;">
                    <span>🪙 1コインのレート</span>
                    <span style="color:#86efac;">強さ: 👑＞⭐＞🍄＞🌺＞🌙＞☁️</span>
                  </div>
                  <div class="mg-row4">
                    ${[500, 1000, 5000, 10000].map(v => `<button class="mg-btn ${pkCoinUnit === v ? 'gold' : 'dark'} pkUnitBtn" data-v="${v}" aria-pressed="${pkCoinUnit === v}" style="padding:5px 2px;font-size:10px;" ${lockTabs ? 'disabled' : ''}>${v >= 1000 ? `¥${v / 1000}k` : `¥${v}`}</button>`).join('')}
                  </div>
                </div>
                <div class="poker-paytable">
                  <span>👑5カード ×16</span><span>⭐4カード ×8</span><span>🍄フルハウス ×6</span>
                  <span>🌺3カード ×4</span><span>🌙2ペア ×3</span><span>☁️1ペア ×2</span>
                </div>
                <div class="casino-table" id="pokerCtrlBox" style="padding:8px;gap:6px;"></div>
              </div>
            </div>
          ` : `
            <div class="mg-card">
              <div style="font-size:11px;font-weight:800;color:#fda4af;">賭け金レート選択</div>
              <div class="mg-row4 casino-rate-options" role="group" aria-label="賭け金レート選択">
                ${[1000, 5000, 10000, 30000, 100000].map(v => `<button class="mg-btn ${betYen === v ? 'gold' : 'dark'} casBetBtn" data-v="${v}" aria-pressed="${betYen === v}" ${lockTabs ? 'disabled' : ''}>${v >= 1000 ? `¥${v / 1000}k` : `¥${v}`}</button>`).join('')}
              </div>
            </div>
            <div class="casino-table" id="casinoTable"></div>
            <div class="race-log casino-log" id="casinoLog" role="status" aria-live="polite" aria-atomic="true">${reading ? 'ディーラーの開札' : statusMsg}</div>
          `}
          </div>
        `;

        const bindCasinoTab = (selector, nextTab) => {
          const button = body.querySelector(selector);
          if (!button) return;
          const activate = () => {
            const guide = document.querySelector('.soft-guide[data-guide="casino"]');
            if (guide) guide.open = false;
            if (tab === 'bj' && nextTab !== 'bj') stopBjVoice();
            tab = nextTab;
            syncCasinoBgm();
            render();
            const activeTab = body.querySelector(selector);
            if (activeTab) {
              try { activeTab.focus({ preventScroll: true }); } catch (_) { activeTab.focus(); }
            }
          };
          button.addEventListener('click', activate);
          button.addEventListener('keydown', event => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            activate();
          });
        };
        bindCasinoTab('#casTabPoker', 'poker');
        bindCasinoTab('#casTabBj', 'bj');
        bindCasinoTab('#casTabBac', 'bac');
        bindCasinoTab('#casTabWheel', 'wheel');

        if (tab === 'poker') {
          body.querySelectorAll('.pkUnitBtn').forEach(b => b.addEventListener('click', () => {
            pkCoinUnit = Number(b.dataset.v); render();
          }));
          if (poker3d && poker3d.destroy) { poker3d.destroy(); poker3d = null; }
          const glCvs = body.querySelector('#poker3dCanvas');
          const ovCvs = body.querySelector('#pokerFaceCanvas');
          poker3d = (glCvs && window.__JUN_3D && window.__JUN_3D.createPoker3DRenderer) ? window.__JUN_3D.createPoker3DRenderer(glCvs) : null;
          const tapCard = (e) => {
            if (pkPhase !== 'choose') return;
            const rect = ovCvs.getBoundingClientRect();
            const mx = e.clientX - rect.left, my = e.clientY - rect.top;
            let best = null, bestD = 1e9;
            for (const p of lastProjectedPlayer) {
              const d = Math.hypot(mx - p.x, my - p.y);
              if (d < bestD) { bestD = d; best = p; }
            }
            if (best && Math.abs(mx - best.x) <= Math.max(34, best.halfW * 1.35)
              && Math.abs(my - best.y) <= Math.max(44, best.halfH * 1.45)) {
              togglePkCard(best.idx);
            }
          };
          ovCvs.style.touchAction = 'manipulation';
          ovCvs.addEventListener('pointerdown', tapCard);
          updatePokerUi();
          startPkLoop();
          return;
        }

        body.querySelectorAll('.casBetBtn').forEach(b => b.addEventListener('click', () => { betYen = Number(b.dataset.v); render(); }));
        const tbl = body.querySelector('#casinoTable');
        if (tab === 'wheel') return mountWheel(tbl);
        if (tab === 'bj') {
          const dScore = bjState === 'playing' && dHand.length ? `${dHand[0].bjVal} + ?` : bjTotal(reading ? dHand.slice(0,2) : dHand);
          const cue = bjPresentation;
          bjPresentation = null;
          if (cue?.settled) bjScoredHand = bjShowOrder(cue) ? dHand : null;
          const scored = bjState === 'idle' && bjScoredHand === dHand;
          const cardRow = (hand, side, start = 0) => hand.slice(start).map((c, n) => {
            const i = start + n;
            const sum = scored && side === 'dealer' && i > 0 ? bjTotal(hand.slice(0,i+1)) : 0;
            const note = sum ? (i === 1 ? '開札 ' : '計 ') + sum : '';

            const hidden = side === 'dealer' && bjState === 'playing' && i === 1;
            const suitClass = c.isRed ? ' red' : '';
            const face = hidden ? '<svg class="bj-card-crest" viewBox="0 0 26 40" aria-hidden="true"><rect x="1" y="1" width="24" height="38" rx="2" fill="none" stroke="currentColor" stroke-width=".6"/><path d="M3 4l20 32M23 4L3 36M13 4L4 20l9 16 9-16zM3 13l20 14m0-14L3 27" fill="none" stroke="currentColor" stroke-width=".4" opacity=".57"/><circle cx="13" cy="20" r="6" fill="#55292f" stroke="currentColor" stroke-width=".7"/><path d="M13 24c-5-4-3-7 0-5 3-2 5 1 0 5Z" fill="currentColor"/></svg>'
              : `<span class="bj-card-rank" aria-hidden="true">${c.rank}<br>${c.suit}</span><span class="bj-card-pip" aria-hidden="true">${c.suit}</span><span class="bj-card-rank end" aria-hidden="true">${c.rank}<br>${c.suit}</span>`;
            return `<div class="playing-card${hidden ? ' back' : suitClass}" role="img" aria-label="${hidden ? '伏せられたカード' : SUIT_NAMES[c.suit] + 'の' + c.rank}" data-bj-card="${side}-${i}"${note ? ` aria-description="${note}点"` : ''}>${face}${note ? `<span class="bj-running" aria-hidden="true">${note}</span>` : ''}</div>`;
          }).join('');
          const key = (id, type, label, sub, disabled = false) => `<button class="bj-key mg-btn ${type}" id="${id}" ${disabled ? 'disabled' : ''}>${label}<span class="bj-key-sub" aria-hidden="true">${sub}</span></button>`;
          tbl.classList.add('bj-felt');
          tbl.innerHTML = `
            <div class="bj-stage">
              <div class="bj-room-title" aria-hidden="true">BLACK ROSE<small>BLACKJACK · TABLE 02</small></div>
              <div class="bj-shoe" aria-hidden="true"></div>
              <section class="casino-hand-section bj-row">
                <div class="bj-label">ディーラー<strong>${dHand.length ? dScore : '−'}</strong></div>
                <div class="card-hand${scored ? ' bj-read-hand' : ''}" role="group" aria-label="ディーラーの手札">${cardRow(reading ? dHand.slice(0,2) : dHand,'dealer')}</div>
              </section>
              <section class="casino-hand-section bj-row">
                <div class="bj-label">あなた<strong>${pHand.length ? bjTotal(pHand) : '−'}</strong></div>
                <div class="card-hand" role="group" aria-label="プレイヤーの手札">${cardRow(pHand,'player')}</div>
              </section>
              ${bjState === 'playing' || cue?.settled ? `<span class="bj-chip ${!reading && cue?.won > 0 ? 'is-paying' : ''}" aria-hidden="true"></span>` : ''}
            </div>
            <div class="bj-controls${bjState === 'idle' ? ' single' : ''}">${bjState === 'idle'
              ? key('bjDealBtn','primary',`ディール開始 ¥${betYen.toLocaleString()}`,'DEAL')
              : key('bjHitBtn','primary','ヒット','HIT') + key('bjStandBtn','','スタンド','STAND') +
                key('bjDoubleBtn','secondary','ダブル','DOUBLE',pHand.length > 2 || core.getSave().walletYen < betYen)}</div>
          `;
          playBjPresentation(tbl, cue, reading);
          if (reading) {
            // The hand is already settled. Only its presentation advances here.
            const hand = dHand, log = body.querySelector('#casinoLog');
            const score = tbl.querySelector('.bj-label strong');
            const row = tbl.querySelector('.bj-read-hand');
            const meta = document.getElementById('subViewMeta');
            if (meta) {
              const settledMeta = meta.textContent;
              meta.textContent = '開札中';
              bjRestoreMeta = () => { if (meta.textContent === '開札中') meta.textContent = settledMeta; };
            }
            let count = 2;
            const advance = () => {
              if (!tbl.isConnected || !tbl.closest('#rpgSubView.open')) { stopBjReadout(); return; }
              if (count < hand.length) {
                const visible = hand.slice(0,++count);
                row.insertAdjacentHTML('beforeend',cardRow(visible,'dealer',count-1));
                score.textContent = bjTotal(visible);
                row.lastElementChild.animate?.([{opacity:.35,transform:'translate(9px,-7px) rotate(5deg)'},{opacity:1,transform:'none'}],{duration:155,easing:'ease-out'});
                bjReadTimer = setTimeout(advance, 340);
              } else {
                stopBjReadout();
                log.textContent = statusMsg;
                cue.sound?.();
                playBjAccent('chip');
                const chip = tbl.querySelector('.bj-chip');
                if (cue.won > 0) chip?.classList.add('is-paying');
                payBjChip(chip, cue.won);
              }
            };
            bjReadTimer = setTimeout(advance, 340);
          }
          if (bjState === 'idle') {
            tbl.querySelector('#bjDealBtn').addEventListener('click', event => {
              const cur = core.getSave();
              if (cur.walletYen < betYen) { rpg.showToast('💸 チップ代が足りない！'); return; }
              cur.walletYen -= betYen; r.casinoProfit -= betYen; r.casinoHands++; sessionHands++;
              core.sfx.init(); core.sfx.billFeed();
              bjPresentation = {kind:'deal',playerStart:0,dealerStart:2,keys:event.detail === 0};
              pHand = [drawCard(), drawCard()]; dHand = [drawCard(), drawCard()];
              bjState = 'playing'; statusMsg = '🃏 ヒットかスタンドか選べ！';
              if (bjTotal(pHand) === 21) settleBJ(true); else { refreshMeta(); render(); }
            });
          } else {
            tbl.querySelector('#bjHitBtn').addEventListener('click', event => {
              bjPresentation = {kind:'hit',playerStart:pHand.length,dealerStart:dHand.length,keys:event.detail === 0};
              pHand.push(drawCard()); core.sfx.nailClink();
              if (bjTotal(pHand) > 21) settleBJ(false); else render();
            });
            tbl.querySelector('#bjStandBtn').addEventListener('click', event => {
              bjPresentation = {kind:'settle',dealerStart:dHand.length,keys:event.detail === 0};
              settleBJ(false);
            });
            tbl.querySelector('#bjDoubleBtn').addEventListener('click', event => {
              const cur = core.getSave(); if (cur.walletYen < betYen) return;
              cur.walletYen -= betYen; r.casinoProfit -= betYen; betYen *= 2;
              bjPresentation = {kind:'hit',playerStart:pHand.length,dealerStart:dHand.length,keys:event.detail === 0};
              pHand.push(drawCard()); settleBJ(false); betYen = Math.round(betYen / 2);
            });
          }
        } else {
          tbl.innerHTML = `
            <div class="casino-table-title">💎 バカラ <span>9に近い方が勝ち</span></div>
            <div class="mg-row2 casino-baccarat-hands">
              <section class="casino-hand-section player-side">
                <div class="casino-hand-label player">PLAYER <span>(${pHand.length ? pHand.reduce((a, c) => a + c.bacVal, 0) % 10 : '-'})</span></div>
                <div class="card-hand" role="group" aria-label="PLAYERの手札">${pHand.map(c => cardHtml(c)).join('')}</div>
              </section>
              <section class="casino-hand-section banker-side">
                <div class="casino-hand-label dealer">BANKER <span>(${dHand.length ? dHand.reduce((a, c) => a + c.bacVal, 0) % 10 : '-'})</span></div>
                <div class="card-hand" role="group" aria-label="BANKERの手札">${dHand.map(c => cardHtml(c)).join('')}</div>
              </section>
            </div>
            <div class="casino-bet-caption">ベット先を選択</div>
            <div class="mg-row3 casino-baccarat-bets">
              <button class="mg-btn cyan" id="bacPlayerBtn" aria-label="PLAYERに賭ける、配当2倍">PLAYER<br><small>2.0倍</small></button>
              <button class="mg-btn gold" id="bacTieBtn" aria-label="TIEに賭ける、配当8倍">TIE<br><small>8.0倍</small></button>
              <button class="mg-btn red" id="bacBankerBtn" aria-label="BANKERに賭ける、配当1.95倍">BANKER<br><small>1.95倍</small></button>
            </div>
          `;
          const playBac = (side) => {
            const cur = core.getSave();
            if (cur.walletYen < betYen) { rpg.showToast('💸 チップ代が足りない！'); return; }
            cur.walletYen -= betYen; r.casinoProfit -= betYen; r.casinoHands++; sessionHands++;
            core.sfx.init(); core.sfx.billFeed();
            pHand = [drawCard(), drawCard()]; dHand = [drawCard(), drawCard()];
            let pPts = (pHand[0].bacVal + pHand[1].bacVal) % 10;
            let bPts = (dHand[0].bacVal + dHand[1].bacVal) % 10;
            if (pPts < 8 && bPts < 8) {
              if (pPts <= 5) { pHand.push(drawCard()); pPts = (pPts + pHand[2].bacVal) % 10; }
              if (bPts <= 5) { dHand.push(drawCard()); bPts = (bPts + dHand[2].bacVal) % 10; }
            }
            const res = pPts > bPts ? 'player' : bPts > pPts ? 'banker' : 'tie';
            if (side === res) {
              const won = Math.round(betYen * (res === 'tie' ? 8 : res === 'banker' ? 1.95 : 2.0));
              cur.walletYen += won; r.casinoProfit += won;
              core.sfx.jackpotFanfare(); core.shiftPsyche(8, 9);
              statusMsg = `🔥 ${res.toUpperCase()}勝利!! (${pPts} vs ${bPts}) +¥${won.toLocaleString()}!!`;
              rpg.addDiary(`裏カジノ・バカラ勝利 (+¥${(won - betYen).toLocaleString()})`);
            } else {
              core.sfx.puchun(); core.shiftPsyche(-10, 8);
              statusMsg = `💀 ${res.toUpperCase()}勝利 (${pPts} vs ${bPts})… ¥${betYen.toLocaleString()}没収…`;
              rpg.addDiary(`裏カジノ・バカラ敗北 (-¥${betYen.toLocaleString()})`);
            }
            core.persist(true); refreshMeta(); render(); rpg.checkSpecialEndings();
            // Show only the just-dealt hand settling onto the felt. Settlement
            // and the next bet are already available; this has no timer or RNG.
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches &&
                core.getSave().settings.flashLevel !== 'mild') {
              const hands = body.querySelectorAll('.casino-baccarat-hands .card-hand');
              if (hands.length === 2) {
                let order = 0;
                for (let i = 0; i < 3; i++) {
                  for (const hand of hands) {
                    const card = hand.children[i];
                    if (card) card.style.setProperty('--bac-deal-delay', `${order++ * 92}ms`);
                  }
                }
                hands[0].closest('.casino-baccarat-hands').classList.add('bac-dealt-now');
              }
            }
          };
          tbl.querySelector('#bacPlayerBtn').addEventListener('click', () => playBac('player'));
          tbl.querySelector('#bacTieBtn').addEventListener('click', () => playBac('tie'));
          tbl.querySelector('#bacBankerBtn').addEventListener('click', () => playBac('banker'));
        }
      };

      const settleBJ = (natural = false) => {
        bjPresentation ||= {kind:'settle',playerStart:pHand.length,dealerStart:dHand.length};
        bjState = 'idle';
        const pt = bjTotal(pHand);
        if (pt <= 21) while (bjTotal(dHand) < 17) dHand.push(drawCard());
        const dt = bjTotal(dHand);
        const cur = core.getSave();
        let won = 0;
        if (pt > 21) { statusMsg = `💀 バースト (${pt})!! ¥${betYen.toLocaleString()}没収…`; bjResultSound('puchun'); core.shiftPsyche(-9, 7); }
        else if (natural && dt !== 21) { won = Math.round(betYen * 2.5); statusMsg = `👑 BLACKJACK!! +¥${won.toLocaleString()}!!`; bjResultSound('jackpotFanfare'); core.shiftPsyche(12, 10); }
        else if (dt > 21 || pt > dt) { won = betYen * 2; statusMsg = `🎉 勝利!! (${pt} vs ${dt}) +¥${won.toLocaleString()}!!`; bjResultSound('jackpotFanfare'); core.shiftPsyche(8, 8); }
        else if (pt === dt) { won = betYen; statusMsg = `🤝 プッシュ (${pt}) 賭け金返還`; }
        else { statusMsg = `💀 敗北 (${pt} vs ${dt})… ¥${betYen.toLocaleString()}没収…`; bjResultSound('puchun'); core.shiftPsyche(-9, 7); }
        if (won > 0) { cur.walletYen += won; r.casinoProfit += won; }
        bjPresentation.settled = true; bjPresentation.won = won;
        core.persist(true); refreshMeta(); render(); rpg.checkSpecialEndings();
      };

      render();
    }, () => {
      stopBjReadout();
      stopBjVoice();
      stopPkLoop();
      clearPkTimers();
      if (poker3d && poker3d.destroy) { poker3d.destroy(); poker3d = null; }
      if (sessionHands > 0) {
        // Advancing to the story deadline can close the same view again.
        // The session has already ended, so apply its existing cost only once.
        sessionHands = 0;
        r.hp = rpg.clampHp(r.hp - 10);
        rpg.advanceTimeSlot(1);
      }
    });
  }

  window.__JUN_GAMBLE = { openParlorHall,openAimNormalSlot, triggerParlorCrime, openSlot, openHorse, openBoat, openCasino };
})();
