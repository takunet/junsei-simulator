/* =========================================================
   JUNCHAN GAME CENTER — medal pusher / smart ball / rhythm
   + provisional crane & air hockey. Canvas 2.5D, 60fps physics.
========================================================= */
(() => {
  'use strict';
  const getCtx = () => ({ core: window.__JUN_CORE, rpg: window.__JUN_RPG });
  const W = 360, H = 300;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  function openCenter() {
    const { core, rpg } = getCtx();
    const s = core.getSave();
    const r = rpg.ensureRpgState(s);
    if (typeof r.medals !== 'number') r.medals = 100;
    let tab = 'medal';
    let played = false;
    let closed = false;
    let raf = null;
    let lastT = performance.now();
    let msg = '中央の水色ゲートで抽選。手前の金色の口に落とすと獲得、両端の赤い口は回収されます。';

    /* ---------- medal pusher state ---------- */
    const coins = [];
    let pusherT = 0, dropX = 180, dropCd = 0;
    // reference-grade systems: checker slot, orbs/tower, JP balls, fever
    let orbCount = 0, jpCount = 0, jpPool = 120, feverUntil = 0, dropTotal = 0;
    let slotQueue = 0, slotSpinUntil = 0, slotReels = ['🍒', '⭐', '🪙'], slotResult = '';
    let autoDrop = false, holdTimer = null, autoTimer = null;
    const stopHold = () => { clearInterval(holdTimer); holdTimer = null; };
    const stopDrops = () => {
      stopHold();
      clearInterval(autoTimer);
      autoTimer = null; autoDrop = false;
    };
    // Shiogane: an original night-ferry cabinet. Geometry uses the same
    // world-space edges as the solver; rendering never samples gameplay RNG.
    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reduceEffects = false;
    const quietCabinet = () => reduceEffects || motionQuery?.matches || core.getSave().settings?.flashLevel === 'mild';
    const cabinetCue = (name, fallback) => {
      if (core.sfx.arcadeCue) core.sfx.arcadeCue(name);
      else if (fallback && core.sfx[fallback]) core.sfx[fallback]();
    };
    const project = (x, y) => {
      const t = clamp((y - 56) / 236, 0, 1);
      const scale = 0.70 + 0.36 * t;
      return { x: 180 + (x - 180) * scale, y: 76 + 187 * t, scale };
    };
    const trackAim = (screenX) => {
      dropX = clamp(180 + (screenX - 180) / project(180, 60).scale, 60, 300);
      const slider = bodyEl.querySelector('#gcAim');
      if (slider) slider.value = Math.round(dropX);
    };
    const lastFalls = [];
    let collected = 0, sideFalls = 0, lastGate = -Infinity;
    let show = null;
    const celebrate = (title, detail, color, priority = 1) => {
      const now = performance.now();
      if (show && now < show.until && show.priority > priority) return;
      show = { title, detail, color, priority, start: now, until: now + (priority > 1 ? 3800 : 2200) };
    };
    const markFall = (coin, label, color) => {
      if (lastFalls.length >= 12) lastFalls.shift();
      const lip = project(coin.x, 292);
      // Keep detached bodies out of the scoring pile. Motion is in deck units / s.
      lastFalls.push({
        x: lip.x, radius: coin.r * lip.scale, kind: coin.kind, silver: coin.silver,
        vx: coin.vx * lip.scale, vy: Math.max(0, coin.vy),
        spin: coin.spin, label, color, start: performance.now()
      });
    };
    const showerCoins = (n, kind = 'medal') => {
      for (let i = 0; i < n; i++) {
        coins.push({ x: rand(70, 290), y: rand(64, 96), vx: rand(-30, 30), vy: rand(20, 90),
          r: kind === 'medal' ? rand(11, 12.5) : 15, kind, spin: rand(0, 6.28) });
      }
    };
    const spawnSpecial = (kind) => {
      coins.push({ x: rand(90, 270), y: 72, vx: rand(-16, 16), vy: 40, r: 15, kind, spin: 0 });
    };
    const seedPile = () => {
      coins.length = 0;
      // settled grid pile: overlapping spawns would explode outward and
      // pay out for free, so seed coins already at rest, barely touching
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 12; col++) {
          if (row === 0 && col % 3 === 0) continue; // gaps near the pusher
          coins.push({
            x: 48 + col * 24.5 + (row % 2 ? 11 : 0) + rand(-2.5, 2.5),
            y: 146 + row * 20.5 + rand(-2, 2), vx: 0, vy: 0,
            r: rand(11, 12.5), kind: 'medal', silver: (col * 7 + row * 3) % 11 < 4, spin: rand(0, 6.28)
          });
        }
      }
      for (let i = 0; i < 2; i++) {
        coins.push({ x: 120 + i * 120 + rand(-8, 8), y: 196 + (i % 2) * 42, vx: 0, vy: 0, r: 16, kind: 'ball', spin: 0 });
      }
    };
    seedPile();

    /* ---------- smart ball state ---------- */
    let sbBalls = [], sbLeft = 10, sbScore = 0, sbPower = 0.62, sbActive = false;
    const sbPins = [];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 8; col++) {
        sbPins.push({ x: 52 + col * 37 + (row % 2 ? 18 : 0), y: 74 + row * 27 });
      }
    }
    const sbPockets = [5, 10, 30, 100, 30, 10, 5];

    // Score tokens are a visual ledger only. Never feed them back into scoring.
    let sbTray = [], sbGate = Array(sbPockets.length).fill(0);
    const smartPrize = (slot) => {
      sbGate[slot] = .42;
      core.sfx.smartPocketBell?.();
      const start = sbTray.length;
      while (sbTray.length < Math.floor(sbScore / 12)) {
        const i = sbTray.length;
        sbTray.push({ delay: (i - start) * .055, y: 19, v: 0,
          x: 24 + 11 * (i % 29) + (Math.floor(i / 29) % 2) * 5,
          floor: 47 - 10 * Math.floor(i / 29), done: false });
      }
    };

    /* ---------- rhythm state ---------- */
    let rhNotes = [], rhStart = 0, rhPlaying = false, rhScore = 0, rhCombo = 0, rhMaxCombo = 0;
    let rhJudge = '', rhJudgeT = 0, rhHitFx = [0, 0, 0, 0];
    const RH_LEN = 32; // seconds
    const makeChart = () => {
      rhNotes = [];
      let t = 1.2;
      while (t < RH_LEN - 1) {
        rhNotes.push({ t, lane: Math.floor(Math.random() * 4), hit: 0 });
        t += [0.469, 0.469, 0.938, 0.234][Math.floor(Math.random() * 4)];
        if (Math.random() < 0.16) rhNotes.push({ t, lane: Math.floor(Math.random() * 4), hit: 0 });
      }
    };

    /* ---------- crane / air hockey (provisional) ---------- */
    let craneX = 180, craneY = 46, craneState = 'move', cranePrize = null, craneMsg = '◀ ▶ で移動、ボタンで落下';
    const plush = Array.from({ length: 7 }, (_, i) => ({
      x: 52 + i * 43, y: 252 + (i % 2) * 18, ico: ['🧸', '🐰', '🐱', '🐼', '🦊', '🐸', '🐧'][i], got: false
    }));
    let ah = null, ahActive = false;
    const resetAirHockey = () => {
      ah = { target: { x: 180, y: 258 }, pause: .65, puck: { x: 180, y: 150, vx: rand(-90, 90), vy: 150 }, me: { x: 180, y: 262 }, cpu: { x: 180, y: 38 }, my: 0, cpuScore: 0, over: false };
    };
    resetAirHockey();

    const spendMedals = (n) => {
      if (r.medals < n) { msg = '🪙 メダル不足！カウンターで買ってね'; render(); return false; }
      r.medals -= n; played = true; return true;
    };
    const gainMedals = (n, why) => {
      r.medals += n;
      if (why) msg = why;
      core.persist(true);
    };

    /* ================= physics / updates ================= */
    const stepMedal = (dt) => {
      const balanceBefore = r.medals;
      pusherT += dt;
      dropCd = Math.max(0, dropCd - dt);
      const plateY = 104 + Math.sin(pusherT * 2.4) * 17; // pusher front edge
      const plateVel = Math.cos(pusherT * 2.4) * 40.8; // d(plateY)/dt
      const damp = Math.exp(-4.2 * dt); // frame-rate independent friction
      for (const c of coins) {
        // gravity only while a dropped coin is still falling onto the field;
        // coins lying flat on the field stay put until pushed
        if (c.y < 122) c.vy += 620 * dt;
        // pusher plate shoves coins toward the front edge
        if (c.y - c.r < plateY && c.y > 62) {
          c.y = plateY + c.r;
          if (plateVel > 0) c.vy = Math.max(c.vy, plateVel);
        }
        c.x += c.vx * dt; c.y += c.vy * dt;
        c.vx *= damp; c.vy *= (c.y < 122 ? 0.995 : damp);
        c.spin += c.vx * dt * 0.05;
        if (c.x < 26 + c.r) { c.x = 26 + c.r; c.vx = Math.abs(c.vx) * 0.4; }
        if (c.x > 334 - c.r) { c.x = 334 - c.r; c.vx = -Math.abs(c.vx) * 0.4; }
        if (c.y < 40 + c.r) { c.y = 40 + c.r; c.vy = Math.abs(c.vy) * 0.3; }
      }
      // coin-coin collisions (pile behaviour)
      for (let i = 0; i < coins.length; i++) {
        const a = coins[i];
        for (let j = i + 1; j < coins.length; j++) {
          const b = coins[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const min = a.r + b.r - 2.5, d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < min * min) {
            const d = Math.sqrt(d2), push = (min - d) / d * 0.5;
            a.x -= dx * push; a.y -= dy * push;
            b.x += dx * push; b.y += dy * push;
            const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
            const imp = (rvx * dx + rvy * dy) / d;
            if (imp < 0) {
              a.vx += dx / d * imp * 0.45; a.vy += dy / d * imp * 0.45;
              b.vx -= dx / d * imp * 0.45; b.vy -= dy / d * imp * 0.45;
            }
          }
        }
      }
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        if (c.y > 292) {
          coins.splice(i, 1);
          const side = c.x < 52 || c.x > 308;
          if (side) {
            sideFalls++;
            markFall(c, '×', '#ff927d');
          } else {
            const fx = (text, color = '#ffdf93') => markFall(c, text, color);
            if (c.kind === 'orb') {
              orbCount += 1; fx(`灯 ${orbCount}/3`, '#67e8f9');
              msg = `🔵 灯台の玉を獲得！ ${orbCount}/3`;
              if (orbCount >= 3) {
                orbCount = 0;
                celebrate('潮鋼  •  灯台点灯', 'タワー出現   /   赤メダルは 10 枚分', '#75f5ff', 2);
                msg = '🗼 灯台の玉3個！メダルタワーが盤面に登場！崩して落とせ！';
                for (let row = 0; row < 5; row++) for (let col = 0; col < 5 - (row > 2 ? 1 : 0); col++) {
                  coins.push({ x: 132 + col * 24 + row * 5, y: 196 + row * 17, vx: 0, vy: 0,
                    r: 12.5, kind: row % 2 ? 'red10' : 'medal', spin: 0 });
                }
                cabinetCue('tower', 'jackpotFanfare');
              }
            } else if (c.kind === 'jp') {
              jpCount += 1; fx(`JP ${jpCount}/7`, '#fca5a5');
              msg = `🔴 JPボール獲得！ ${jpCount}/7（プール${jpPool}枚）`;
              if (jpCount >= 7) {
                jpCount = 0;
                const direct = Math.floor(jpPool / 3);
                const rain = Math.min(70, Math.ceil(jpPool / 3));
                celebrate('潮鋼  •  大漁祭', `JP  +${direct} 枚獲得   /   盤面に ${rain} 枚`, '#ffd379', 3);
                msg = `🏆 大漁祭！JPで${direct}枚獲得。さらに盤面に${rain}枚追加！`;
                showerCoins(rain);
                gainMedals(direct);
                jpPool = 120;
                cabinetCue('jackpot', 'jackpotFanfare');
              }
            } else if (c.kind === 'fever') {
              feverUntil = performance.now() + 20000;
              celebrate('満潮フィーバー', '20 秒間   /   金・銀メダルの払い出し 2 倍', '#e2b7ff');
              cabinetCue('fever');
              msg = '🟣 フィーバー！20秒間、投入が速く金・銀メダル払い出し2倍！';
            } else if (c.kind === 'chain') {
              celebrate('連鎖ボール', '盤面に 14 枚 ＋ 次のボール', '#ffe67e');
              cabinetCue('chain');
              msg = '🟡 連鎖ボール！次のボールとメダルシャワー！';
              showerCoins(14); spawnSpecial(['orb', 'jp', 'fever', 'ball'][Math.floor(Math.random() * 4)]);
            } else if (c.kind === 'ball') {
              const bonus = [15, 25, 40, 60, 100][Math.floor(Math.random() * 5)];
              gainMedals(bonus); fx(`+${bonus}`);
              celebrate('宝玉ボーナス', `ルーレット   /   +${bonus} 枚獲得`, '#ffb5df');
              msg = `🎱 ボール落下！ルーレットで +${bonus}メダル！`;
              cabinetCue('bonus', 'jackpotFanfare');
            } else {
              const val = c.kind === 'red10' ? 10 : (performance.now() < feverUntil ? 2 : 1);
              gainMedals(val);
              fx(`+${val}`, c.kind === 'red10' ? '#fca5a5' : '#fde047');
              const oldChime = core.sfx.cashCount && Math.random() < 0.3;
              if (core.sfx.arcadeCue || oldChime) cabinetCue('collect', 'cashCount');
            }
          }
        }
      }
      collected += r.medals - balanceBefore;
      // checker gate: dropped coins passing the center gate spin the slot
      for (const c of coins) {
        if (c.kind === 'medal' && !c.checked && c.y > 112 && c.y < 132 && Math.abs(c.x - 180) < 26) {
          c.checked = true; slotQueue += 1; lastGate = performance.now();
        }
      }
      const nowMs = performance.now();
      // Settle the completed spin before a queued spin replaces its result.
      if (slotResult && nowMs > slotSpinUntil) {
        if (slotResult === 'shower') { showerCoins(12); msg = '🎰 スロット当たり！メダルシャワー！'; celebrate('メダルシャワー', '盤面に 12 枚追加', '#ffda84'); }
        else if (slotResult === 'orb') { spawnSpecial('orb'); msg = '🎰 灯台の玉が出現！手前に落として集めよう'; }
        else if (slotResult === 'jp') { spawnSpecial('jp'); msg = '🎰 JPボール出現！7個集めると大漁祭'; }
        else if (slotResult === 'fever') { spawnSpecial('fever'); msg = '🎰 フィーバーボール出現！'; }
        else if (slotResult === 'chain') { spawnSpecial('chain'); msg = '🎰 連鎖ボール出現！'; }
        slotResult = '';
      }
      if (slotQueue > 0 && nowMs > slotSpinUntil) {
        slotQueue -= 1; slotSpinUntil = nowMs + 1400;
        const syms = ['🍒', '⭐', '🪙', '🔔', '💎'];
        const roll = Math.random();
        if (roll < 0.34) { slotReels = ['🍒', '🍒', '🍒']; slotResult = 'shower'; }
        else if (roll < 0.50) { slotReels = ['⭐', '⭐', '⭐']; slotResult = 'orb'; }
        else if (roll < 0.60) { slotReels = ['💎', '💎', '💎']; slotResult = 'jp'; }
        else if (roll < 0.68) { slotReels = ['🔔', '🔔', '🔔']; slotResult = 'fever'; }
        else if (roll < 0.74) { slotReels = ['🪙', '🪙', '🪙']; slotResult = 'chain'; }
        else { slotReels = [syms[Math.floor(rand(0, 5))], syms[Math.floor(rand(0, 5))], syms[Math.floor(rand(0, 5))]]; slotResult = 'miss'; }
        cabinetCue('checker', 'pokerFlip');
      }
      if (coins.length < 52) { // attendant tops up the back rows
        for (let i = 0; i < 12; i++) coins.push({ x: 52 + i * 24 + rand(-3, 3), y: 140 + rand(-3, 3), vx: 0, vy: 0, r: rand(11, 12.5), kind: 'medal', spin: 0 });
      }
    };

    const stepSmart = (dt) => {
      for (let i = 0; i < sbGate.length; i++) if (sbGate[i] > 0) sbGate[i] = Math.max(0, sbGate[i] - dt);
      let struck = false;
      const quiet = quietCabinet();
      for (const token of sbTray) {
        if (token.done) continue;
        if (quiet) { token.done = true; token.y = token.floor; continue; }
        token.delay -= dt;
        if (token.delay > 0) continue;
        token.v += 980 * dt;
        token.y += token.v * dt;
        if (token.y >= token.floor) {
          token.y = token.floor;
          if (token.v > 100 && !struck) {
            core.sfx.tone?.(730 + token.x, .046, 'triangle', .055, 350);
            struck = true;
          }
          token.v *= -.32;
          token.done = Math.abs(token.v) < 24;
        }
      }
      for (let i = sbBalls.length - 1; i >= 0; i--) {
        const b = sbBalls[i];
        b.vy += 760 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < 24) { b.x = 24; b.vx = Math.abs(b.vx) * 0.65; }
        if (b.x > 336) { b.x = 336; b.vx = -Math.abs(b.vx) * 0.65; }
        for (const p of sbPins) {
          const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
          if (d > 0.01 && d < 13) {
            b.x = p.x + dx / d * 13; b.y = p.y + dy / d * 13;
            const vn = b.vx * dx / d + b.vy * dy / d;
            if (vn < 0) { b.vx -= 1.55 * vn * dx / d; b.vy -= 1.55 * vn * dy / d; }
            if (core.sfx.nailClink && Math.random() < 0.25) core.sfx.nailClink();
          }
        }
        if (b.y > 278) {
          const idx = clamp(Math.floor((b.x - 24) / 44.6), 0, 6);
          const pts = sbPockets[idx];
          sbScore += pts;
          smartPrize(idx);
          msg = `🎯 ${pts}点ポケット！ 合計${sbScore}点（残り${sbLeft}球）`;
          sbBalls.splice(i, 1);
          if (sbLeft <= 0 && sbBalls.length === 0 && sbActive) {
            sbActive = false;
            const prize = Math.floor(sbScore / 12);
            gainMedals(prize, `🏁 スマートボール終了 ${sbScore}点 → +${prize}メダル！`);
            rpg.addDiary(`スマートボール ${sbScore}点 (+${prize}メダル)`);
            render();
          }
        }
      }
    };

    const stepRhythm = (now) => {
      if (!rhPlaying) return;
      const t = (now - rhStart) / 1000;
      for (const n of rhNotes) {
        if (!n.hit && t - n.t > 0.22) { n.hit = -1; rhCombo = 0; rhJudge = 'MISS'; rhJudgeT = now; }
      }
      if (t > RH_LEN) {
        rhPlaying = false;
        const prize = Math.floor(rhScore / 350);
        gainMedals(prize, `🎵 演奏終了！ SCORE ${rhScore.toLocaleString()} / MAX ${rhMaxCombo}コンボ → +${prize}メダル`);
        rpg.addDiary(`音ゲー SCORE ${rhScore} (+${prize}メダル)`);
        render();
      }
    };
    const hitLane = (lane) => {
      if (!rhPlaying) return;
      const now = performance.now();
      const t = (now - rhStart) / 1000;
      rhHitFx[lane] = now;
      let best = null, bestD = 1e9;
      for (const n of rhNotes) {
        if (n.lane === lane && !n.hit) {
          const d = Math.abs(n.t - t);
          if (d < bestD) { bestD = d; best = n; }
        }
      }
      const freq = [523.25, 659.25, 783.99, 1046.5][lane];
      if (core.sfx.tone) core.sfx.tone(freq, 0.14, 'triangle', 0.3);
      if (best && bestD <= 0.22) {
        best.hit = 1;
        const judge = bestD <= 0.07 ? 'PERFECT' : bestD <= 0.14 ? 'GREAT' : 'GOOD';
        rhCombo += 1; rhMaxCombo = Math.max(rhMaxCombo, rhCombo);
        rhScore += (judge === 'PERFECT' ? 300 : judge === 'GREAT' ? 200 : 100) + Math.min(100, rhCombo * 2);
        rhJudge = judge; rhJudgeT = now;
      }
    };

    const stepCrane = (dt) => {
      if (craneState === 'drop') {
        craneY += 150 * dt;
        if (craneY >= 238) {
          craneState = 'lift';
          const near = plush.filter(p => !p.got).sort((a, b) => Math.abs(a.x - craneX) - Math.abs(b.x - craneX))[0];
          if (near && Math.abs(near.x - craneX) < 26 && Math.random() < 0.7) {
            cranePrize = near; craneMsg = '🎉 つかんだ！そのまま運べ…';
          } else craneMsg = '💨 空振り…位置を合わせて再挑戦';
        }
      } else if (craneState === 'lift') {
        craneY -= 120 * dt;
        if (cranePrize) { cranePrize.x = craneX; cranePrize.y = craneY + 26; }
        if (craneY <= 46) {
          if (cranePrize) {
            cranePrize.got = true;
            craneMsg = `🧸 ${cranePrize.ico} GET！景品交換 +25メダル`;
            gainMedals(25, craneMsg);
            cranePrize = null;
          }
          msg = craneMsg;
          craneState = 'move';
          render();
        }
      }
    };

    // A visit owns one ball. Resolve the whole route at launch, independently of frame rate.
    const decks = [
      { name: '山麓', holes: 3, rate: .2 },
      { name: '溶岩洞', holes: 4, rate: .7 },
      { name: '火口', holes: 4, rate: 2 },
      { name: 'JP チャンス', holes: 3, rate: 6 },
      { name: '紅蓮 JP', holes: 3, rate: 18 },
      { name: '白金 JP', holes: 3, rate: 54 },
      { name: '頂上決戦', holes: 3, rate: 100 }
    ];
    const turn = Math.PI * 2;
    const peak = { bet: 10, stage: 0, route: [], angle: 0, elapsed: 0, moving: false, paid: 0 };
    function launchPeak() {
      if (peak.moving || !spendMedals(peak.bet)) return;
      peak.route = [];
      peak.stage = 0;
      peak.elapsed = 0;
      peak.moving = true;
      peak.paid = 0;
      let from = peak.angle % turn;
      for (const deck of decks) {
        // Random release phase plus rotation at firing determines the pocket under the ball.
        const phase = from / turn + Math.random();
        const pocket = Math.floor((phase % 1) * deck.holes);
        const to = turn * (2 - pocket / deck.holes);
        peak.route.push({ from, to, pocket });
        if (pocket !== 0) break;
        from = 0;
      }
      msg = '金のUPで次の段へ。青い穴で表示枚数を獲得。';
      core.persist(true);
      cabinetCue('drop', 'cashCount');
      render();
    }
    function settlePeak() {
      if (!peak.moving) return;
      peak.moving = false;
      peak.stage = peak.route.length - 1;
      const last = peak.route[peak.stage];
      peak.angle = last.to;
      const rate = last.pocket === 0 ? 300 : decks[peak.stage].rate;
      peak.paid = Math.floor(peak.bet * rate);
      const title = rate === 300 ? '大噴火 JP' : decks[peak.stage].name;
      msg = `${title}　獲得 ${peak.paid}枚（差引 ${peak.paid - peak.bet}枚）`;
      gainMedals(peak.paid);
      if (!closed) {
        cabinetCue(rate >= 18 ? 'jackpot' : 'collect', 'cashCount');
        render();
      }
    }
    function stepPeak(dt) {
      if (!peak.moving) {
        if (!peak.route.length && !quietCabinet()) peak.angle = (peak.angle + dt * .65) % turn;
        return;
      }
      peak.elapsed += dt;
      const duration = quietCabinet() ? .55 : 2.25;
      const travel = Math.min(1, peak.elapsed / (duration * .78));
      const { from, to } = peak.route[peak.stage];
      peak.angle = from + (to - from) * (quietCabinet() ? 1 : 1 - (1 - travel) ** 2);
      if (peak.elapsed < duration) return;
      if (peak.stage + 1 === peak.route.length) return settlePeak();
      peak.stage++;
      peak.elapsed = 0;
      peak.angle = 0;
      msg = `UP！ ${decks[peak.stage].name}へ　${peak.stage >= 3 ? '最低 ' + peak.bet * decks[peak.stage].rate + '枚確定' : '次の金の穴を狙え'}`;
      cabinetCue('checker', 'pokerFlip');
    }

    function drawPeak(ctx) {
      const deck = decks[peak.stage];
      const finished = !peak.moving && peak.route.length > 0;
      const gold = '#ffdf94';
      const oval = (x, y, w, h, fill, edge) => {
        ctx.beginPath();
        ctx.ellipse(x, y, w, h, 0, 0, turn);
        ctx.fillStyle = fill;
        ctx.fill();
        if (edge) {
          ctx.strokeStyle = edge;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      };
      const label = (value, x, y, size, color = gold) => {
        ctx.font = `bold ${size}px sans-serif`;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(value, x, y);
      };
      ctx.save();
      bgGrad(ctx, '#100e1a', '#4c2019');
      const brass = ctx.createLinearGradient(12, 0, 348, 0);
      ['#603418','#f7c36d','#885025','#ffedb8','#b57837','#50271e'].forEach((c,i) => brass.addColorStop(i/5,c));
      const bed = ctx.createRadialGradient(180, 137, 8, 180, 150, 158);
      bed.addColorStop(0, '#ffba41');
      bed.addColorStop(.36, '#992e16');
      bed.addColorStop(.72, '#35151b');
      bed.addColorStop(1, '#120f17');
      label('噴 火 峰', 51, 21, 16);
      label(deck.name, 180, 21, 16, '#fff6e2');
      label('最大 ×300', 306, 21, 13);
      for (let i = 0; i < decks.length; i++) {
        const x = 42 + i * 46;
        ctx.fillStyle = i <= peak.stage ? '#ebac52' : '#46363a';
        ctx.fillRect(x - 20, 39, 40, 4);
        label(['1段','2段','3段','JP','紅蓮','白金','頂上'][i], x, 54, 10, i === peak.stage ? 'white' : '#e6b990');
      }
      ctx.save();
      ctx.translate(0, 16);
      ctx.scale(1, .94);
      oval(180, 165, 173, 97, brass, '#ffda8f');
      oval(180, 151, 171, 94, '#261827', gold);
      oval(180, 150, 164, 89, bed, brass);
      for (let i = 0; i < 48; i++) {
        const a = peak.angle + turn * i / 48;
        oval(180 + Math.sin(a) * 167, 150 + Math.cos(a) * 91, 1.7, 1.4, i % 3 ? '#cc843f' : '#fff6d2');
      }
      for (let i = 0; i < deck.holes; i++) {
        const a = peak.angle + turn * i / deck.holes;
        const x = 180 + Math.sin(a) * 114, y = 150 + Math.cos(a) * 60;
        const color = i ? '#87cdda' : '#ffe982';
        oval(x, y + 3, 39, 22, '#090811');
        oval(x, y, 38, 21, i ? '#305563' : '#c27720', color);
        oval(x, y, 33, 17, '#100f18', '#090508');
        const amount = Math.floor(peak.bet * deck.rate);
        label(i ? (amount ? amount + '枚' : 'OUT') : peak.stage === 6 ? '×300' : 'UP', x, y, 14, color);
      }
      oval(180, 150, 54, 31, brass);
      oval(180, 147, 50, 28, '#261319');
      label(finished ? '+' + peak.paid : '1 / ' + deck.holes, 180, 147, 20, '#fff4cc');
      const progress = peak.moving ? Math.min(1, peak.elapsed / 1.755) : 0;
      const orbit = quietCabinet() ? 0 : -turn * (1 - (1 - progress) ** 2);
      const x = 180 + Math.sin(orbit) * 114;
      const y = 150 + Math.cos(orbit) * 60;
      if (!finished) {
        const lift = quietCabinet() ? 0 : Math.abs(Math.sin(progress * Math.PI * 5)) * 32 * (1 - progress);
        const cy = peak.moving ? y - lift + 42 * (1 - progress) ** 8 : 250;
        oval(x, cy + 8 + lift, 12, 5, '#0009');
        const steel = ctx.createRadialGradient(x - 4, cy - 6, .6, x, cy, 12);
        ['#fff','#d6f9ff','#5181a2','#1c293f','#e0f9ff'].forEach((c,i) => steel.addColorStop(i/4,c));
        oval(x, cy, 12, 12, steel);
      }
      ctx.restore();
      if (finished) {
        const jackpot = peak.paid === peak.bet * 300;
        label(jackpot ? '大噴火 JP' : '獲得', 180, 177, 11);
        oval(180, 234, 5, 5, '#fffcde', '#deac54');
      }
      label('BET  ' + peak.bet, 58, 279, 15);
      label(finished ? '獲得  ' + peak.paid + ' 枚' : '最高  ' + peak.bet * 300 + ' 枚', 267, 279, 15);
      ctx.restore();
    }

    const stepAir = (dt) => {
      if (!ah || !ahActive || ah.over || tab !== 'air') return;
      if (ah.pause > 0) {
        ah.pause -= dt;
        return;
      }
      const p = ah.puck;
      const move = (pad, target, speed) => {
        const dx = target.x - pad.x, dy = target.y - pad.y;
        const fraction = Math.min(1, speed * dt / Math.max(.01, Math.hypot(dx, dy)));
        pad.x += dx * fraction;
        pad.y += dy * fraction;
      };
      move(ah.me, ah.target, 650);
      move(ah.cpu, { x: clamp(p.x, 48, 312), y: p.vy < 0 ? 58 : 40 }, 132);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const hit = (pad, dir) => {
        const dx = p.x - pad.x, dy = p.y - pad.y;
        if (Math.hypot(dx, dy) >= 32 || p.vy * dir >= 0 || dy * dir < -4) return;
        const angle = clamp(dx / 32, -.88, .88);
        const speed = clamp(Math.hypot(p.vx, p.vy) * 1.06, 215, 435);
        p.vx = speed * angle;
        p.vy = dir * speed * Math.sqrt(1 - angle * angle);
        p.y = pad.y + dir * Math.sqrt(32 ** 2 - dx ** 2);
        core.sfx.nailClink?.();
      };
      hit(ah.me, -1);
      hit(ah.cpu, 1);
      if (p.x < 35 || p.x > 325) {
        p.x = clamp(p.x, 35, 325);
        p.vx *= -1;
      }
      if (p.y < 23 || p.y > 277) {
        const top = p.y < 23;
        p.y = top ? 23 : 277;
        if (p.x <= 140 || p.x >= 220) {
          p.vy *= -1;
          return;
        }
        if (top) ah.my++;
        else ah.cpuScore++;
        msg = `${top ? 'ゴール！' : '失点'}　あなた ${ah.my} − ${ah.cpuScore} CPU`;
        if (ah.my < 5 && ah.cpuScore < 5) {
          ah.pause = .85;
          p.x = 180;
          p.y = 150;
          p.vx = rand(-95, 95);
          p.vy = top ? -165 : 165;
        }
        render();
      }
      if (ah.my >= 5 || ah.cpuScore >= 5) {
        ah.over = true; ahActive = false;
        const prize = ah.my >= 5 ? 45 : 10;
        const result = ah.my >= 5 ? '🏆 エアホッケー勝利！' : '🏒 敗北…参加賞';
        gainMedals(prize, `${result} ${ah.my} - ${ah.cpuScore} / +${prize}メダル`);
        render();
      }
    };

    /* ================= drawing ================= */
    const setupCanvas = (body) => {
      const cvs = body.querySelector('#centerCanvas');
      if (!cvs) return null;
      const dpr = tab === 'medal' ? 2 : Math.min(window.devicePixelRatio || 1, 2);
      if (cvs.width !== W * dpr) { cvs.width = W * dpr; cvs.height = H * dpr; }
      const ctx = cvs.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { cvs, ctx };
    };
    const bgGrad = (ctx, top, bot) => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, top); g.addColorStop(1, bot);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    };
    // Procedural orthographic medal meshes, cached as small sprites. Angle
    // selects a real face/edge ratio; the milled edge keeps its thickness at
    // ninety degrees instead of compressing the entire sprite into a line.
    const chips = new Map();
    const chipImage = (coin, facet, angle = 2, shadow = false) => {
      const material = coin.kind === 'red10' ? 2 : coin.silver ? 1 : 0;
      const key = ((angle * 8 + facet) * 3 + material) * 2 + Number(shadow);
      if (chips.has(key)) return chips.get(key);
      const image = document.createElement('canvas');
      image.width = 96; image.height = 84;
      const pen = image.getContext('2d', { alpha: true });
      const metal = [[176, 132, 72], [163, 171, 176], [155, 50, 33]][material];
      const [rim, bevel, floor] = [
        ['#d9a85e', '#ffe3ae', '#4f321c'],
        ['#bdc6ce', '#f8faf7', '#313b43'],
        ['#d97955', '#ffe0ba', '#492320']
      ][material];
      const rx = 40, ry = [3.2, 13, 22, 28, 34, 39][angle];
      const edge = Math.round(5.8 * Math.sqrt(1 - (ry / rx) ** 2) + 1.7);
      const cy = 36 - edge * .5;
      pen.translate(48, cy);
      const oval = (y, scale, fill) => {
        pen.beginPath(); pen.ellipse(0, y, rx * scale, ry * scale, 0, 0, Math.PI * 2);
        pen.fillStyle = fill; pen.fill();
      };
      const steel = pen.createLinearGradient(-rx, -4, rx, 4);
      for (const [at, col] of [[0, floor],[.13, rim],[.29, bevel],[.43, rim],[.65, floor],[.82, rim],[1, floor]]) {
        steel.addColorStop(at, col);
      }
      if (shadow) {
        pen.beginPath(); pen.ellipse(3.5, edge + 6, rx * .95, ry * .69, 0, 0, Math.PI * 2);
        pen.fillStyle = '#0f090866'; pen.fill();
      }
      oval(edge, 1, floor);
      for (let height = edge; height >= 0; height--) oval(height, .997, steel);
      // Tangential ridges are visible on the near half of the cylinder.
      pen.lineWidth = 1;
      for (let i = 1; i < 42; i++) {
        const a = i * Math.PI / 42;
        const x = Math.cos(a) * (rx - .6), y = Math.sin(a) * ry;
        const glint = (i + facet * 2) % 7 < 2;
        pen.strokeStyle = glint ? '#fff4d881' : '#170e0c80';
        pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x, y + edge * .82); pen.stroke();
      }
      oval(0, 1, bevel);
      oval(0, .967, floor);
      oval(0, .935, rim);

      // The reflection rolls across lathe marks on an unlettered solid face.
      // Generate only at a cache miss; no gameplay randomness or per-frame image reads.
      const face = document.createElement('canvas');
      face.width = face.height = 80;
      const brush = face.getContext('2d');
      const layer = brush.createImageData(80, 80);
      const theta = Math.PI * facet / 4;
      const cx = Math.cos(theta), sx = Math.sin(theta);
      for (let v = 0; v < 80; v++) for (let u = 0; u < 80; u++) {
        const x = (u - 39.5) / 39.5, y = (v - 39.5) / 39.5;
        const radius = Math.hypot(x, y);
        if (radius > 1) continue;
        const strip = cx * x + sx * y;
        const sweep = .49 * Math.exp(-((strip + .35) ** 2) / .043) +
          .24 * Math.exp(-((strip - .43) ** 2) / .095);
        const wear = (Math.imul(u + 1, 73417) ^ Math.imul(v + 1, 113147)) & 31;
        const turned = Math.cos(radius * 163 + wear * .025) * .034;
        const stamping = radius > .895 ? -.19 : radius > .865 ? .21 : radius > .84 ? -.13 : 0;
        const coloredInsert = material === 2 && radius < .76 ? -.12 : 0;
        const ambient = .65 - y * .14 + turned + stamping + coloredInsert;
        const index = (v * 80 + u) * 4;
        for (let c = 0; c < 3; c++) {
          const tint = material === 2 && radius < .76 ? [246, 160, 112][c] : 244;
          layer.data[index + c] = metal[c] * ambient + tint * sweep + wear * .31;
        }
        layer.data[index + 3] = Math.min(255, (1 - radius) * 6200);
      }
      brush.putImageData(layer, 0, 0);
      pen.drawImage(face, -rx * .921, -ry * .921, rx * 1.842, ry * 1.842);
      chips.set(key, image);
      return image;
    };
    const ballPaint = {
      ball: ['#ffa8cb', '#a80c57', '?'], orb: ['#7cecff', '#07549d', '灯'],
      jp: ['#ff9367', '#bf1829', 'JP'], fever: ['#e7a2ff', '#6917ba', '×2'],
      chain: ['#ffeb69', '#be5e00', '連']
    };
    const reelPaint = {
      '🍒': ['雨', '#9e3654'], '⭐': ['灯', '#0a5472'], '💎': ['JP', '#a11829'],
      '🔔': ['×2', '#6b279e'], '🪙': ['連', '#84400f']
    };
    const reelKeys = Object.keys(reelPaint);
    const drawMedal = (ctx) => {
      const now = performance.now(), quiet = quietCabinet();
      const spinning = now < slotSpinUntil, gateHit = now - lastGate < 430;
      const scene = show && now < show.until ? show : null;
      const fever = now < feverUntil;
      const gold = '#ffe09b', mint = '#8dfff1', pale = '#fff7e3', navy = '#211712';
      const gradient = (top, bottom, ...colors) => {
        const g = ctx.createLinearGradient(0, top, 0, bottom);
        colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
        return g;
      };
      const panel = (x, y, w, h, radius, fill, edge) => {
        ctx.beginPath(); ctx.roundRect(x, y, w, h, radius);
        ctx.fillStyle = fill; ctx.fill();
        if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.stroke(); }
      };
      const stroke = (x, y, x2, y2, color, width = 1) => {
        ctx.strokeStyle = color; ctx.lineWidth = width;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
      };
      const disc = (x, y, r, color) => {
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      };
      const type = (text, x, y, size, color, max = 330) => {
        ctx.fillStyle = color; ctx.font = '900 ' + size + 'px sans-serif';
        ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        ctx.fillText(text, x, y, max);
      };
      const deck = (left, right, back, front, color) => {
        const a = project(left, back), b = project(right, back);
        const c = project(right, front), d = project(left, front);
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
      };
      ctx.save();
      bgGrad(ctx, '#10090a', '#38261c');
      deck(26, 334, 56, 292, gradient(76, 263, '#24160e', '#604938', '#453426', '#302218'));
      for (let y = 120; y < 292; y += 7) deck(26, 334, y, y + .6, '#ffebca0c');
      for (const side of [1, -1]) {
        ctx.save(); ctx.translate(180, 0); ctx.scale(side, 1);
        stroke(115, 73, 168, 264, '#140b06', 18);
        stroke(115, 73, 168, 264, '#a67943', 14);
        stroke(115, 73, 168, 264, '#483327', 11);
        stroke(110, 73, 163, 264, '#ffdf9f', 1.5);
        stroke(115, 73, 168, 264, '#fbead436', 8);
        stroke(117, 73, 170, 264, '#f7eee1', 1.4);
        for (let i = 0; i < 5; i++) {
          const x = 117 + i * 12, y = 81 + i * 43;
          stroke(x, y, x - 2, y + 10, '#261812', 4);
          stroke(x, y, x - 2, y + 10, '#e7cfa8', 1.4);
          disc(x, y, 2, '#fff2dc');
        }
        ctx.restore();
      }
      // Pusher face uses the same sinusoidal displacement as stepMedal.
      const front = 104 + Math.sin(pusherT * 2.4) * 17;
      const left = project(28, front), right = project(332, front);
      deck(28, 332, 56, front, gradient(76, left.y, '#70604a', '#c7bda9', '#fff3d9', '#b19d80'));
      for (let i = 0; i < 5; i++) deck(30, 330, front - 6 - i * 5, front - 5 - i * 5, '#d1ffff48');
      for (const x of [left.x + 10, right.x - 10]) {
        disc(x, left.y - 10, 4, '#e3ece9'); disc(x, left.y - 10, 3.2, '#3a5869');
        stroke(x - 1.8, left.y - 8.2, x + 1.8, left.y - 11.8, '#c3d8d9', 1.5);
      }
      deck(28, 332, front + 5, front + 14, gradient(left.y + 5, left.y + 11, '#0009', '#0000'));
      panel(left.x, left.y - 4, right.x - left.x, 10, 2, gradient(left.y - 4, left.y + 6, '#ffeab0', '#9b5527', '#41201c'));
      for (let x = left.x + 7; x < right.x; x += 9) stroke(x, left.y, x + 2, left.y + 3, '#683317', 2);
      // The physical scoring zones are x=52…308; the smaller centre checker
      // above the pile only starts the existing reel draw, not a payout.
      deck(26, 52, 237, 292, '#e8393466'); deck(308, 334, 237, 292, '#e8393466');
      const gate = project(154, 112), gateEnd = project(206, 132);
      panel(gate.x - 1, gate.y, gateEnd.x - gate.x + 2, gateEnd.y - gate.y, 4, gateHit ? '#5befce' : '#06455c', mint);
      const chute = project(dropX, 60);
      const aim = project(dropX, 122);
      stroke(chute.x, chute.y, aim.x, aim.y, '#ffe7a35c', 5);
      stroke(chute.x, chute.y, aim.x, aim.y, '#ffffd6', 1);
      panel(chute.x - 13, 67, 26, 8, 3, '#080f1e', gold);
      type('▼', chute.x, 79, 12, gold);
      const sorted = [...coins].sort((a, b) => a.y - b.y);
      for (const c of sorted) {
        const p = project(c.x, c.y);
        const radius = c.r * p.scale;
        const progress = !quiet && c.launched ? clamp((now - c.launched) / 165, 0, 1) : 1;
        const x = p.x, y = 76 + (p.y - 76) * progress;
        const ball = ballPaint[c.kind];
        if (!ball) {
          const facet = quiet ? 0 : Math.round(c.spin * 4 / Math.PI) & 7;
          const tilt = Math.round(2 * progress + (1 - progress) * (.5 + 3 * Math.abs(Math.cos(progress * 5))));
          ctx.drawImage(chipImage(c, facet, tilt, progress > .82), x - radius * 1.17, y - radius * .90, radius * 2.34, radius * 2.05);
          continue;
        }
        const [light, shade, glyph] = ball;
        ctx.fillStyle = '#0008'; ctx.beginPath(); ctx.ellipse(x + 1, y + 4, radius, radius * .44, 0, 0, 6.29); ctx.fill();
        const cy = y - radius * .48;
        const glass = ctx.createRadialGradient(x - radius * .38, cy - radius * .55, 0, x, cy, radius);
        glass.addColorStop(0, '#fff'); glass.addColorStop(.3, light); glass.addColorStop(.8, shade); glass.addColorStop(1, '#281730');
        disc(x, cy, radius, glass);
        disc(x - radius * .4, cy - radius * .53, radius * .15, '#fff');
        disc(x, cy + 1, radius * .61, '#07142cca');
        type(glyph, x, cy + 1, Math.max(9, radius * .8), pale, radius * 1.2);
      }
      // Light over the checker remains visible even under a high pile.
      panel(153, gate.y - 11, 54, 14, 4, gateHit ? mint : '#082b3d', mint);
      type(gateHit ? '抽選受付' : '▼ 抽選 ▼', 180, gate.y - 4, 10, gateHit ? navy : mint);
      for (const x of [gate.x, gateEnd.x]) stroke(x, gate.y + 3, x, gateEnd.y, mint, 2);
      // Pay tray reports only credited medals, never the value of items in play.
      const edge = project(52, 292).x;
      panel(0, 263, W, 37, 0, gradient(263, 300, '#1d120e', '#5f4734', '#281a14'));
      for (const x of [0, W - edge]) {
        panel(x, 263, edge, 31, 4, '#461c26', '#f48361');
        type('×', x + edge / 2, 278, 20, '#ff9b81');
      }
      panel(edge, 263, W - 2 * edge, 5, 2, gold);
      panel(edge + 4, 271, W - 2 * edge - 8, 23, 5, navy, '#ab8352');
      type('投入  ' + dropTotal, 94, 283, 11, pale, 64);
      type('▼ 獲得 +' + collected + ' ▼', 180, 283, 13, gold, 105);
      type('両端 ×' + sideFalls, 267, 283, 11, '#ffae99', 62);
      // Recessed lip occludes falling pieces before they reach the counter.
      if (!quiet && lastFalls.length) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 238, W, 33);
        ctx.clip();
        for (const fall of lastFalls) {
          const seconds = (now - fall.start) / 1000;
          if (seconds < 0 || seconds > .32) continue;
          const depth = .28 * fall.vy * seconds + .5 * 780 * seconds ** 2;
          const radius = fall.radius * (1 - depth / 145);
          const x = fall.x + fall.vx * seconds;
          const ball = ballPaint[fall.kind];
          ctx.save();
          ctx.translate(x, 263 + depth - (ball ? radius * .48 : 0));
          if (ball) {
            const glass = ctx.createRadialGradient(-4, -6, 0, 0, 0, radius);
            glass.addColorStop(0, '#fff');
            glass.addColorStop(.28, ball[0]);
            glass.addColorStop(1, ball[1]);
            disc(0, 0, radius, glass);
          } else {
            const tilt = seconds * (7 + fall.vy / fall.radius);
            ctx.rotate(Math.atan2(fall.vx, 100) * seconds * 3);
            const angle = Math.round(5 * Math.abs(Math.cos(tilt)));
            const facet = Math.round((fall.spin + tilt * .74) * 4 / Math.PI) & 7;
            ctx.drawImage(chipImage(fall, facet, angle),
              -radius * 1.17, -radius * .9, radius * 2.34, radius * 2.05);
          }
          ctx.restore();
        }
        ctx.restore();
      }
      for (let i = lastFalls.length - 1; i >= 0; i--) {
        const f = lastFalls[i], age = (now - f.start) / 1050;
        if (age >= 1) { lastFalls.splice(i, 1); continue; }
        const width = 16 + f.label.length * 8;
        const x = clamp(f.x, width / 2 + 2, W - width / 2 - 2);
        const y = quiet ? 249 : 252 - age * 36;
        ctx.globalAlpha = quiet ? 1 : Math.min(1, (1 - age) * 3);
        panel(x - width / 2, y - 9, width, 18, 8, '#08111ef2', f.color);
        type(f.label, x, y, 12, f.color);
        ctx.globalAlpha = 1;
      }
      // Enamel marquee with a miniature sunset, ferry and harbour beacons.
      panel(1, 1, 358, 64, 9, gradient(0, 65, '#c48746', '#ffeaad', '#70401e', '#e2a657'));
      panel(4, 4, 352, 57, 7, gradient(4, 61, '#261312', '#48291e', '#190f0d'), navy);
      const horizon = (x, y, bright) => {
        disc(x, y - 5, 14, bright);
        for (let i = 0; i < 4; i++) stroke(x - 15, y - 6 + 3 * i, x + 15, y - 6 + 3 * i, '#78404c', .8);
        panel(x - 10, y - 4, 18, 5, 1, navy); panel(x - 6, y - 8, 9, 4, 1, navy);
        stroke(x + 4, y - 6, x + 4, y - 16, navy, 2);
        stroke(x + 4, y - 15, x + 9, y - 14, '#ffeeaa', 2);
        stroke(x - 14, y, x + 13, y, navy, 5); stroke(x - 11, y + 3, x + 10, y + 3, navy, 3);
        for (let i = 0; i < 4; i++) stroke(x - 16 + 3 * (i % 2), y + 6 + i * 3, x + 14 - 4 * (i % 3), y + 6 + i * 3, i ? '#36a2af' : gold, 1.4);
      };
      const lamps = (x, n, count, color, spacing) => {
        for (let i = 0; i < n; i++) {
          const px = x + (i - (n - 1) / 2) * spacing;
          disc(px, 48, 4.6, '#577082'); disc(px, 48, 3.7, i < count ? color : navy);
          if (i < count) disc(px - 1, 47, 1, pale);
        }
      };
      panel(8, 8, 85, 49, 5, '#270f22', '#ad7052');
      type('JP  ' + jpCount + ' / 7', 50, 18, 12, '#ffad98');
      type('プール ' + jpPool, 50, 33, 11, gold, 79);
      lamps(50, 7, jpCount, '#ff674a', 11);
      panel(267, 8, 85, 49, 5, '#2f1b14', '#917042');
      type('灯台 ' + orbCount + ' / 3', 309, 18, 12, mint);
      type(fever ? '金銀×2   ' + Math.ceil((feverUntil - now) / 1000) + '秒' : 'タワー点灯', 309, 33, 11, fever ? '#f7b9ff' : pale);
      lamps(309, 3, orbCount, mint, 16);
      if (scene) {
        const t = (now - scene.start) / (scene.until - scene.start);
        panel(97, 7, 166, 51, 6, '#07182d', scene.color);
        type(scene.title, 180, 24, 17, scene.color, 154);
        type(scene.detail, 180, 43, 11, pale, 152);
        if (!quiet && scene.priority > 1) {
          // A short harbour celebration confined to the outer rails.
          for (let i = 0; i < 32; i++) {
            const sign = i % 2 ? 1 : -1;
            const p = (t * 1.6 + i * .091) % 1;
            const x = 180 + sign * (123 + (i * 13) % 47 + 12 * Math.sin(p * 6.28));
            const y = 68 + p * 164;
            stroke(x, y, x + sign * 3, y + 4, i % 3 ? scene.color : pale, 2);
          }
        }
        if (scene.priority === 2) {
          for (const x of [22, 338]) {
            panel(x - 6, 99, 12, 42, 2, '#dd664a');
            for (let j = 0; j < 3; j++) panel(x - 6, 104 + j * 13, 12, 6, 0, pale);
            disc(x, 95, 8, mint); disc(x, 95, 4, pale);
          }
        } else if (scene.priority === 3) {
          horizon(27, 100, '#ff8f57'); horizon(333, 100, '#ff8f57');
        }
      } else {
        horizon(117, 37, '#ff9462');
        type(spinning ? 'ゲート抽選中' : '潮 鋼', 184, 16, 13, gold);
        for (let i = 0; i < 3; i++) {
          const x = 139 + i * 31;
          const key = spinning && !quiet ? reelKeys[(Math.floor(now / 144) + i * 2) % 5] : slotReels[i];
          const [symbol, color] = reelPaint[key];
          panel(x, 26, 28, 27, 4, gradient(26, 53, '#ceaa80', '#fff9de', '#fff5de', '#dbba8e'), '#e6ce98');
          type(spinning && quiet ? '·' : symbol, x + 14, 40, 15, color);
        }
        type('待ち', 248, 29, 9, mint);
        type(String(slotQueue), 248, 44, 13, pale, 27);
      }
      ctx.restore();
      const tally = bodyEl.querySelector('#gcTally');
      if (tally) {
        const text = `投入 ${dropTotal} 枚、獲得 ${collected} 枚、両端 ${sideFalls} 個。JP ${jpCount}/7、灯台 ${orbCount}/3。`;
        if (tally.textContent !== text) tally.textContent = text;
      }
    };
    const drawSmart = (ctx) => {
      const panel = (x,y,w,h,r,color) => {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
      };
      const fade = (top,bottom,...colors) => {
        const g = ctx.createLinearGradient(0,top,0,bottom);
        colors.forEach((c,i) => g.addColorStop(i/(colors.length-1),c));
        return g;
      };
      const pearl = (x,y,r,metal=false) => {
        const g = ctx.createRadialGradient(x-r*.35,y-r*.45,0,x,y,r);
        g.addColorStop(0,'white');
        g.addColorStop(.36,metal?'#ffdc78':'#fffcf3');
        g.addColorStop(.8,metal?'#a35318':'#b8bfbd');
        g.addColorStop(1,metal?'#49200d':'#475053');
        ctx.fillStyle = '#38170266';
        ctx.beginPath(); ctx.arc(x+1,y+2,r,0,7); ctx.fill();
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill();
      };
      const label = (text,x,y,size,color) => {
        ctx.fillStyle = color; ctx.textAlign = 'center';
        ctx.font = '900 '+size+'px serif'; ctx.fillText(text,x,y);
      };
      bgGrad(ctx,'#592415','#260e08');
      panel(5,3,350,294,14,fade(3,297,'#ffe1a0','#a75820','#ffe4a3','#834412'));
      panel(8,6,344,288,12,'#631912');
      panel(15,54,330,204,8,fade(54,258,'#bc7542','#f6ce89','#d38d50'));
      for (let i=0;i<96;i++) {
        const y = 58+i*2;
        ctx.strokeStyle = '#74301a16';
        ctx.beginPath(); ctx.moveTo(18,y);
        ctx.bezierCurveTo(90,y+Math.sin(i)*7,210,y-4,342,y); ctx.stroke();
      }
      label('尾 道 温 泉   ◆   玉 あ そ び',180,21,13,'#ffe6a7');
      panel(16,24,328,29,6,'#142a28');
      for (const t of sbTray) if (t.delay <= 0 || t.done) pearl(t.x,t.y,4.9);
      panel(18,25,324,6,3,'#ffffff18');
      for (const x of [17,343]) for (const y of [16,284]) pearl(x,y,4,true);
      for (const p of sbPins) pearl(p.x,p.y,4.4,true);
      const quiet = quietCabinet();
      sbPockets.forEach((pts,i) => {
        const x = 46 + i*44.6;
        const remaining = sbGate[i];
        const lit = remaining > 0;
        panel(x-20,257,40,23,5,lit?'#ffe591':pts===100?'#b82413':'#143939');
        label(String(pts),x,274,14,lit?'#652012':'#fff3ce');
        for (const sign of [-1,1]) {
          ctx.save(); ctx.translate(x+sign*18,257);
          ctx.rotate(sign*(lit && !quiet ? .68*Math.sin(remaining/.42*Math.PI) : -.32));
          panel(-2,-12,4,14,2,'#793513');
          panel(-1,-12,2,12,1,'#ffe59f');
          ctx.restore();
        }
      });
      label('残り '+sbLeft+' 球　　'+sbScore+' 点　　'+(sbActive ? '獲得予定 ' : '獲得 ')+sbTray.length+' 枚',180,292,11,'#ffeabf');
      for (const b of sbBalls) pearl(b.x,b.y,8.5);
    };

    const drawRhythm = (ctx, now) => {
      bgGrad(ctx, '#0b0620', '#1e1b4b');
      const laneW = 62, x0 = 56, judgeY = 252;
      const cols = ['#38bdf8', '#4ade80', '#facc15', '#f472b6'];
      for (let i = 0; i < 4; i++) {
        const x = x0 + i * laneW;
        ctx.fillStyle = now - rhHitFx[i] < 140 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.05)';
        ctx.fillRect(x, 18, laneW - 4, 264);
        ctx.strokeStyle = cols[i]; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x + laneW / 2 - 2, judgeY, 21, 0, 6.29); ctx.stroke();
        ctx.fillStyle = cols[i]; ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(['D', 'F', 'J', 'K'][i], x + laneW / 2 - 2, 292);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0 - 8, judgeY); ctx.lineTo(x0 + laneW * 4 - 4, judgeY); ctx.stroke();
      if (rhPlaying) {
        const t = (now - rhStart) / 1000;
        for (const n of rhNotes) {
          if (n.hit) continue;
          const dt = n.t - t;
          if (dt < -0.22 || dt > 1.7) continue;
          const y = judgeY - dt * 150;
          const x = x0 + n.lane * laneW + laneW / 2 - 2;
          ctx.save();
          ctx.shadowColor = cols[n.lane]; ctx.shadowBlur = 14;
          ctx.fillStyle = cols[n.lane];
          ctx.beginPath(); ctx.roundRect(x - 24, y - 9, 48, 18, 9); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x - 24, y - 9, 48, 7, 4); ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#fff'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(`SCORE ${rhScore.toLocaleString()}`, 14, 30);
        ctx.textAlign = 'right'; ctx.fillText(`${rhCombo} COMBO`, 346, 30);
        if (now - rhJudgeT < 650 && rhJudge) {
          ctx.textAlign = 'center';
          ctx.font = '900 24px sans-serif';
          ctx.fillStyle = rhJudge === 'PERFECT' ? '#fde047' : rhJudge === 'MISS' ? '#94a3b8' : '#5ef29d';
          ctx.fillText(rhJudge, 180, 92);
        }
      } else {
        ctx.fillStyle = '#e0e7ff'; ctx.font = '900 17px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('🎵 DOPA BEAT', 180, 128);
        ctx.font = '800 12px sans-serif'; ctx.fillStyle = '#a5b4fc';
        ctx.fillText('ノーツが判定ラインに来たらタップ / D F J K', 180, 154);
      }
    };

    const drawCrane = (ctx) => {
      bgGrad(ctx, '#2e1065', '#120626');
      ctx.strokeStyle = '#c4b5fd'; ctx.lineWidth = 3; ctx.strokeRect(22, 18, 316, 268);
      ctx.fillStyle = 'rgba(196,181,253,0.12)'; ctx.fillRect(22, 18, 316, 268);
      for (const p of plush) {
        if (p.got) continue;
        ctx.font = '34px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(p.ico, p.x, p.y);
      }
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(craneX, 20); ctx.lineTo(craneX, craneY); ctx.stroke();
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.roundRect(craneX - 17, craneY - 8, 34, 14, 5); ctx.fill();
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(craneX + dir * 12, craneY + 6);
        ctx.quadraticCurveTo(craneX + dir * 24, craneY + 24, craneX + dir * 8, craneY + 34);
        ctx.stroke();
      }
      ctx.fillStyle = '#ede9fe'; ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(craneMsg, 180, 40);
    };

    const drawAir = (ctx) => {
      bgGrad(ctx, '#082f49', '#020617');
      ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.roundRect(24, 12, 312, 276, 18); ctx.fill();
      ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(24, 150); ctx.lineTo(336, 150); ctx.stroke();
      ctx.beginPath(); ctx.arc(180, 150, 42, 0, 6.29); ctx.stroke();
      ctx.fillStyle = '#006495';
      ctx.fillRect(140, 10, 80, 8);
      ctx.fillStyle = '#c52b43';
      ctx.fillRect(140, 282, 80, 8);
      const pad = (p, color) => {
        const gloss = ctx.createRadialGradient(p.x - 6, p.y - 7, 1, p.x, p.y, 22);
        gloss.addColorStop(0, '#fff');
        gloss.addColorStop(.32, color);
        gloss.addColorStop(1, '#122436');
        ctx.fillStyle = gloss;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff99';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
        ctx.stroke();
      };
      pad(ah.cpu, '#0284c7');
      pad(ah.me, '#fc374a');
      ctx.fillStyle = '#0c4a6e';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CPU  ' + ah.cpuScore, 72, 36);
      ctx.fillText('YOU  ' + ah.my, 72, 272);
      if (ahActive && ah.pause > 0) ctx.fillText(ah.my + ah.cpuScore ? '次のサーブ' : 'READY', 180, 91);
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = '#ffbd26';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ah.puck.x, ah.puck.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    /* ================= shell ================= */
    let bodyEl = null, refreshFn = null;
    const trialApi = window.__JUN_SHIOGANE_TRIAL;
    const hasTrial = trialApi?.ready() === true, trialTab = 'shiogane-trial';
    let trialView = null, priorTrialTab = 'medal', priorTrialScroll = 0;
    const TABS = [
      ['medal', '🪙 メダル'], ['smart', '🎯 スマート'], ['rhythm', '🎵 音ゲー'],
      ['peak', '噴火峰'], ['crane', '🧸 クレーン'], ['air', '🏒 ホッケー']
    ];
    // Keep the canvas, selected button and live region mounted for the whole visit.
    const messages = {
      medal: msg, smart: '強さを調整して10球を発射。合計12点ごとにメダル1枚。',
      rhythm: '判定ラインに合わせて D・F・J・K キーかボタンを押そう。',
      crane: '左右で景品を狙ってアームを落とそう。獲得でメダル25枚。',
      peak: '金のUPで次の段へ。3段突破でJP抽選、さらに進むと最高300倍！',
      air: '下の赤があなた。指の少し上にパドルが追従。矢印キーでも移動。上の青いゴールを狙おう。'
    };
    const on = (id, fn) => {
      const el = bodyEl.querySelector(id);
      if (el) el.addEventListener('click', e => { if (tab !== trialTab) fn.call(el, e); });
    };
    function mountCenter() {
      bodyEl.innerHTML = `
        <div data-shiogane-legacy role="group" aria-label="ゲーム選択" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;">
          ${TABS.map(([id, label]) => `<button class="mg-btn ${tab === id ? 'gold' : 'dark'} gcTabBtn" data-tab="${id}" aria-pressed="${tab === id}" style="padding:7px 1px;font-size:10px;">${label}</button>`).join('')}
        </div>
        ${hasTrial ? '<button type="button" class="mg-btn dark" id="gcShioganeTrial" aria-controls="shioganeTrialHost">潮鋼タワー（お試し）</button><div id="shioganeTrialHost" hidden></div>' : ''}
        <div data-shiogane-legacy class="mg-card" style="padding:6px 10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;overflow-wrap:anywhere;font-size:12px;font-weight:900;">
            <span id="gcMedals" style="color:var(--ui-gold-strong);"></span>
            <span id="gcWallet" style="color:var(--ui-cyan);"></span>
          </div>
          <div class="mg-row2">
            <button class="mg-btn cyan" id="gcBuy">🪙 100メダル買う (-¥1,000)</button>
            <button class="mg-btn green" id="gcCash">🎁 景品交換 (10枚=¥50)</button>
          </div>
        </div>
        <canvas data-shiogane-legacy id="centerCanvas" class="race-canvas" width="720" height="600"
          aria-describedby="gcMsg" style="height:auto!important;min-height:0!important;aspect-ratio:6/5;max-width:420px;align-self:center;background:#0b0620;border-color:#a78bfa;"></canvas>
        <div data-shiogane-legacy class="race-log" id="gcMsg" tabindex="-1" role="status" aria-live="polite" aria-atomic="true" style="line-height:1.5;overflow-wrap:anywhere;"></div>
        <div data-shiogane-legacy id="gcControls" role="group" style="display:flex;flex-direction:column;gap:6px;"></div>
      `;
      bodyEl.querySelectorAll('.gcTabBtn').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.tab === tab || tab === trialTab) return;
        const guide = document.querySelector('.soft-guide[data-guide="center"]');
        if (guide) guide.open = false;
        stopDrops();
        messages[tab] = msg;
        tab = b.dataset.tab;
        msg = messages[tab];
        mountControls();
        if (tab === 'air' || tab === 'peak') {
          bodyEl.querySelector('#centerCanvas').scrollIntoView({ block: 'center' });
        }
      }));
      on('#gcShioganeTrial', openTrial);
      on('#gcBuy', () => {
        if (tab === trialTab) return;
        const cur = core.getSave();
        if (cur.walletYen < 1000) { msg = '💸 財布が足りない！'; render(); return; }
        cur.walletYen -= 1000; r.medals += 100; played = true;
        msg = '🪙 100メダル購入！'; core.persist(true); if (refreshFn) refreshFn(); render();
      });
      on('#gcCash', () => {
        if (tab === trialTab) return;
        const sets = Math.floor(r.medals / 10);
        if (!sets) { msg = '🎁 交換は10メダルから'; render(); return; }
        r.medals -= sets * 10;
        core.getSave().walletYen += sets * 50;
        msg = `🎁 ${sets * 10}メダル → ¥${(sets * 50).toLocaleString()} の景品と交換！`;
        core.persist(true); if (refreshFn) refreshFn(); render();
      });
      // canvas pointer: medal drop position / rhythm lanes / air hockey paddle
      const cvs = bodyEl.querySelector('#centerCanvas');
      if (cvs) {
        cvs.addEventListener('keydown', e => {
          if (tab !== 'air' || !ahActive) return;
          const delta = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] }[e.key];
          if (!delta) return;
          e.preventDefault();
          ah.target.x = clamp(ah.target.x + delta[0], 45, 315);
          ah.target.y = clamp(ah.target.y + delta[1], 172, 266);
        });
        const steer = (e, p) => {
          ah.target.x = clamp(p.x, 45, 315);
          ah.target.y = clamp(p.y - (e.pointerType === 'touch' ? 28 : 0), 172, 266);
        };
        const toLocal = (e) => {
          const rect = cvs.getBoundingClientRect();
          return { x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H };
        };
        cvs.addEventListener('pointerdown', (e) => {
          const p = toLocal(e);
          if (tab === 'medal') trackAim(p.x);
          else if (tab === 'rhythm') hitLane(clamp(Math.floor((p.x - 56) / 62), 0, 3));
          else if (tab === 'air' && ahActive) {
            cvs.setPointerCapture(e.pointerId);
            cvs.focus({ preventScroll: true });
            steer(e, p);
          }
        });
        cvs.addEventListener('pointermove', (e) => {
          if (e.buttons === 0) return;
          if (tab === 'medal') {
            trackAim(toLocal(e).x);
            return;
          }
          if (tab === 'air' && ahActive) steer(e, toLocal(e));
        });
      }
    }
    function setTrialSurface(active) {
      bodyEl.closest('#rpgSubView')?.classList.toggle('shiogane-trial-active', active);
      bodyEl.querySelectorAll('[data-shiogane-legacy]').forEach(el => {
        el.hidden = active;
        el.inert = active;
      });
      bodyEl.querySelector('#gcShioganeTrial').hidden = active;
      bodyEl.querySelector('#shioganeTrialHost').hidden = !active;
    }
    function finishTrial(restore = true) {
      const running = trialView;
      trialView = null;
      running?.dispose();
      if (!restore || tab !== trialTab) {
        if (tab === trialTab) bodyEl.closest('#rpgSubView')?.classList.remove('shiogane-trial-active');
        return;
      }
      tab = priorTrialTab;
      msg = messages[tab];
      setTrialSurface(false);
      render();
      bodyEl.scrollTop = priorTrialScroll;
      bodyEl.querySelector('#gcShioganeTrial').focus({ preventScroll: true });
    }
    function openTrial() {
      if (closed || !hasTrial || tab === trialTab || !trialApi.ready()) return;
      // Legacy rounds finish on their own tab. The trial cannot pause one
      // mid-result or make its ordinary payout look like a trial action.
      const inProgress = [
        (slotQueue > 0 || slotResult) && 'メダル台の抽選', sbActive && 'スマートボール',
        rhPlaying && '音ゲー', craneState !== 'move' && 'クレーン', peak.moving && '噴火峰', ahActive && 'ホッケー'
      ].find(Boolean);
      if (inProgress) {
        rpg.showToast?.(inProgress+'のプレイを終えてから、試遊台を開けます。');
        return;
      }
      priorTrialTab = tab;
      priorTrialScroll = bodyEl.scrollTop;
      messages[tab] = msg;
      stopDrops();
      const guide = document.querySelector('.soft-guide[data-guide="center"]');
      if (guide) guide.open = false;
      tab = trialTab;
      setTrialSurface(true);
      bodyEl.scrollTop = 0;
      try {
        trialView = trialApi.mount(bodyEl.querySelector('#shioganeTrialHost'), { onBack: finishTrial, quiet: quietCabinet,
          recoveryAudio: { play: amount => core.sfx.playShioganeRecovery?.(amount), stop: () => core.sfx.stopShioganeRecovery?.() } });
      } catch (_) {}
      if (!trialView) {
        finishTrial();
        rpg.showToast?.('試遊台を開けませんでした。');
      }
    }
    function mountControls() {
      const label = TABS.find(([id]) => id === tab)[1];
      bodyEl.querySelectorAll('.gcTabBtn').forEach(b => {
        const active = b.dataset.tab === tab;
        b.classList.toggle('gold', active);
        b.classList.toggle('dark', !active);
        b.setAttribute('aria-pressed', String(active));
      });
      const canvas = bodyEl.querySelector('#centerCanvas');
      canvas.setAttribute('aria-label', tab === 'medal' ? '潮鋼 メダルプッシャー' : tab === 'air' ? 'ホッケー盤面・矢印キーで移動' : label + 'の盤面');
      canvas.setAttribute('aria-describedby', tab === 'medal' ? 'gcTally gcMsg' : 'gcMsg');
      canvas.style.borderColor = tab === 'medal' ? '#d9a55c' : '#a78bfa';
      canvas.setAttribute('role', tab === 'air' ? 'group' : 'img');
      canvas.tabIndex = tab === 'air' ? 0 : -1;
      canvas.style.touchAction = ['medal', 'rhythm', 'air'].includes(tab) ? 'none' : 'pan-y';
      const controls = {
        medal: `
          <div style="display:flex;align-items:center;gap:10px;font-size:12px;font-weight:800;color:var(--ui-gold-strong);">
            <label for="gcAim">狙い</label>
            <input type="range" id="gcAim" aria-label="メダル投入位置" min="60" max="300" value="${Math.round(dropX)}" style="flex:1;min-width:0;min-height:44px;accent-color:var(--ui-cyan);">
            <button class="mg-btn dark" id="gcAimCenter" style="padding:5px 12px;font-size:12px;">中央へ</button>
          </div>
          <div class="mg-row2" style="grid-template-columns:1.35fr 1fr;">
            <button class="mg-btn gold" id="gcDrop" style="padding:7px 4px;font-size:14px;touch-action:none;user-select:none;">1 枚 投入 <small style="display:block;font-size:11px;">長押しで連続</small></button>
            <button class="mg-btn dark" id="gcAuto" aria-label="オート投入"></button>
          </div>
          <div id="gcTally" style="font-size:12px;color:var(--ui-text);font-variant-numeric:tabular-nums;line-height:1.6;"></div>
          <button class="mg-btn dark" id="gcCalm" aria-label="この来店中は演出を抑える" aria-pressed="${reduceEffects}">演出を抑える：${reduceEffects ? 'ON' : 'OFF'}</button>
          <details style="font-size:12px;color:var(--ui-muted);line-height:1.7;">
            <summary style="cursor:pointer;min-height:44px;line-height:44px;color:var(--ui-cyan);">潮鋼（しおがね）の遊び方・当たりの見方</summary>
            盤面をドラッグ、または「狙い」を矢印キーで調整。投入ボタンはタップ・Enter・Spaceで1枚。オートは別の筐体に移ると停止します。<br>
            <b>中央の抽選口（CHECKER）</b>を金・銀メダルが通ると抽選。雨＝メダル追加、灯＝灯台の玉、JP＝赤い玉、×2＝フィーバーの玉、連＝連鎖の玉。<br>
            手前の金色の口に落として獲得。金・銀各1枚、赤10枚、？はボーナス。両端の×は獲得なし。<br><b>灯台点灯（タワーチャンス）</b>：灯を3個集めると、赤メダル入りのタワーが出現。<br><b>大漁祭（JACKPOT）</b>：JPを7個集めると発動。プールの3分の1（切り捨て）を獲得し、別に3分の1（切り上げ、最大70枚）が盤面に降ります。<br>演出を抑える設定は今回の来店中のみ。端末の視差効果を減らす設定やゲームの光マイルド設定は常に優先します。
          </details>`,
        smart: `
          <div style="display:flex;align-items:center;gap:8px;font-size:11px;font-weight:900;color:#fde68a;">
            <span>強さ</span><input type="range" id="gcPower" aria-label="発射の強さ" min="30" max="100" value="${Math.round(sbPower * 100)}" style="flex:1;min-width:0;min-height:44px;">
            <span id="gcPowerVal">${Math.round(sbPower * 100)}%</span>
          </div>
          <div id="gcSpring" aria-hidden="true" style="position:relative;touch-action:none;user-select:none;cursor:grab;height:46px;border-radius:12px;background:linear-gradient(#251212,#643520 48%,#241310);border:2px solid #ca9955;display:grid;place-items:center;color:#ffe7b7;font-weight:900;font-size:13px">
            右に引いて離す ▶
            <span style="position:absolute;left:2%;width:36px;height:36px;border-radius:50%;background:radial-gradient(circle at 32% 23%,#fff,#fc4825 15%,#9d130e 50%,#350609 78%);box-shadow:0 2px 4px #000;border:2px solid #e0ae60"></span>
          </div>
          <div class="mg-row2">
            <button class="mg-btn gold" id="gcSbStart">🎯 10球スタート (-20)</button>
            <button class="mg-btn green" id="gcSbLaunch"></button>
          </div>`,
        rhythm: `
          <button class="mg-btn gold" id="gcRhStart">🎵 演奏スタート (-20メダル / 32秒)</button>
          <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;">
            ${['D', 'F', 'J', 'K'].map((k, i) => `<button class="mg-btn dark gcLaneBtn" data-lane="${i}" style="padding:13px 2px;font-size:15px;">${k}</button>`).join('')}
          </div>`,
        crane: `
          <div class="mg-row3" style="grid-template-columns:1fr 1.8fr 1fr;">
            <button class="mg-btn cyan" id="gcCraneL">◀ 左</button>
            <button class="mg-btn gold" id="gcCraneDrop">🧸 アーム落下 (-15)</button>
            <button class="mg-btn cyan" id="gcCraneR">右 ▶</button>
          </div>`,
        peak: `
          <div style="display:grid;grid-template-columns:48px 1fr 48px 1.4fr;gap:6px;align-items:center;text-align:center">
            <button class="mg-btn dark" id="peakMinus" aria-label="BETを1枚減らす">−</button>
            <output id="peakBet"></output>
            <button class="mg-btn dark" id="peakPlus" aria-label="BETを1枚増やす">＋</button>
            <button class="mg-btn gold" id="peakFire">発射</button>
          </div>
          <details><summary style="cursor:pointer;line-height:44px">噴火峰の遊び方・配当</summary>
            BETは1〜20枚。＋と−は長押し対応。発射時に各段の入賞先を抽選。金の穴が1つ、残りは表示枚数を獲得して終了。<br>
            山麓・溶岩洞・火口のUPは順に1/3、1/4、1/4。突破後の4段は各1/3。最後の金で300倍。<br>
            青い穴の倍率は順に0.2、0.7、2、6、18、54、100倍。小数点以下切り捨て、元のBETを含みます。退店時は残りを自動精算します。
          </details>`,
        air: `
          <button class="mg-btn gold" id="gcAirStart">🏒 対戦スタート (-20メダル / 5点先取)</button>`
      }[tab];
      const panel = bodyEl.querySelector('#gcControls');
      panel.setAttribute('aria-label', label + 'の操作');
      panel.innerHTML = controls;
      panel.querySelectorAll('button').forEach(b => { b.style.minHeight = '48px'; });
      render();

      // Pointer actions fire on press for low latency. Keyboard and assistive
      // activation dispatch a click with detail zero; never count both.
      const onActivate = (button, action) => button.addEventListener('click', e => {
        if (e.detail === 0) action();
      });
      // medal
      const dropCoin = () => {
        if (closed || tab !== 'medal' || dropCd > 0) return;
        if (r.medals < 1) stopDrops();
        if (!spendMedals(1)) return;
        dropCd = performance.now() < feverUntil ? 0.11 : 0.22;
        dropTotal += 1; if (dropTotal % 10 === 0) jpPool += 5;
        coins.push({ x: dropX + rand(-4, 4), y: 66, vx: rand(-14, 14), vy: 60, r: rand(11, 13.5), kind: 'medal', spin: 0, launched: performance.now() });
        cabinetCue('drop', 'cashCount');
        renderMedalCount();
      };
      const aim = bodyEl.querySelector('#gcAim');
      if (aim) aim.addEventListener('input', () => { dropX = Number(aim.value); });
      on('#gcAimCenter', () => trackAim(180));
      on('#gcCalm', event => {
        reduceEffects = !reduceEffects;
        event.currentTarget.setAttribute('aria-pressed', String(reduceEffects));
        event.currentTarget.textContent = '演出を抑える：' + (reduceEffects ? 'ON' : 'OFF');
      });
      const dropBtn = bodyEl.querySelector('#gcDrop');
      if (dropBtn) {
        const startHold = (e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          stopHold();
          holdTimer = setInterval(dropCoin, 240);
          dropCoin();
        };
        onActivate(dropBtn, dropCoin);
        dropBtn.addEventListener('pointerdown', startHold);
        dropBtn.addEventListener('pointerup', stopHold);
        dropBtn.addEventListener('pointerleave', stopHold);
        dropBtn.addEventListener('pointercancel', stopHold);
      }
      on('#gcAuto', () => {
        autoDrop = !autoDrop;
        clearInterval(autoTimer);
        if (autoDrop) autoTimer = setInterval(() => { if (!closed && tab === 'medal') dropCoin(); }, 300);
        render();
      });
      // smart ball
      const power = bodyEl.querySelector('#gcPower');
      if (power) power.addEventListener('input', () => {
        sbPower = Number(power.value) / 100;
        const v = bodyEl.querySelector('#gcPowerVal'); if (v) v.textContent = `${power.value}%`;
      });
      on('#gcSbStart', () => {
        if (sbActive || !spendMedals(20)) return;
        sbTray = []; sbGate.fill(0);
        sbLeft = 10; sbScore = 0; sbBalls = []; sbActive = true;
        msg = '🎯 強さを決めて発射！100点ポケットを狙え'; render();
      });
      const launchSmart = () => {
        if (closed || tab !== 'smart' || !sbActive || sbLeft <= 0) return;
        sbLeft -= 1;
        sbBalls.push({ x: 180 + rand(-26, 26), y: 52, vx: rand(-36, 36), vy: 40 + sbPower * 120 });
        render();
        core.sfx.tone?.(180, .075, 'triangle', .12, 62);
      };
      on('#gcSbLaunch', launchSmart);
      const spring = bodyEl.querySelector('#gcSpring');
      if (spring) {
        let pull = null;
        const reset = () => {
          spring.firstElementChild.style.transform = '';
          pull = null;
        };
        const drag = e => {
          if (pull?.id !== e.pointerId) return;
          const span = spring.clientWidth - 48;
          const dx = clamp(e.clientX - pull.x, 0, span);
          spring.firstElementChild.style.transform = 'translateX(' + dx + 'px)';
          pull.ready = dx >= 8;
          power.value = pull.ready ? Math.round(30 + 70 * dx / span) : pull.before;
          power.dispatchEvent(new Event('input'));
        };
        spring.onpointerdown = e => {
          if (!sbActive || !sbLeft || pull || e.button !== 0) return;
          spring.setPointerCapture(e.pointerId);
          pull = { id: e.pointerId, x: e.clientX, before: power.value };
        };
        spring.onpointermove = drag;
        spring.onpointerup = e => {
          if (pull?.id !== e.pointerId) return;
          drag(e);
          const fire = pull.ready;
          reset();
          if (fire) launchSmart();
        };
        spring.onlostpointercapture = spring.onpointercancel = e => {
          if (pull?.id !== e.pointerId) return;
          power.value = pull.before;
          power.dispatchEvent(new Event('input'));
          reset();
        };
      }
      // rhythm
      on('#gcRhStart', () => {
        if (rhPlaying || !spendMedals(20)) return;
        makeChart(); rhScore = 0; rhCombo = 0; rhMaxCombo = 0; rhJudge = '';
        rhPlaying = true; rhStart = performance.now() + 600;
        msg = '🎵 スタート！判定ラインでタップ！'; render();
      });
      bodyEl.querySelectorAll('.gcLaneBtn').forEach(b => {
        const hit = () => hitLane(Number(b.dataset.lane));
        onActivate(b, hit);
        b.addEventListener('pointerdown', e => { if (e.button === 0) { e.preventDefault(); hit(); } });
      });
      // crane
      on('#gcCraneL', () => { if (craneState === 'move') craneX = clamp(craneX - 26, 48, 312); });
      on('#gcCraneR', () => { if (craneState === 'move') craneX = clamp(craneX + 26, 48, 312); });
      on('#gcCraneDrop', () => {
        if (craneState !== 'move') return;
        if (plush.every(p => p.got)) {
          plush.forEach((p, i) => { p.got = false; p.x = 52 + i * 43; p.y = 252 + (i % 2) * 18; });
          craneMsg = '🧸 景品を補充したよ！'; msg = craneMsg; render(); return;
        }
        if (!spendMedals(15)) return;
        craneState = 'drop'; msg = craneMsg = '🧸 アーム降下中…'; render();
      });
      on('#peakFire', () => {
        stopHold();
        launchPeak();
        bodyEl.querySelector('#centerCanvas').scrollIntoView({ block: 'center' });
      });
      for (const delta of [-1, 1]) {
        const button = bodyEl.querySelector(delta > 0 ? '#peakPlus' : '#peakMinus');
        if (!button) continue;
        const adjust = () => {
          if (peak.moving || tab !== 'peak' || closed) return;
          peak.bet = clamp(peak.bet + delta, 1, 20);
          peak.route = [];
          peak.stage = 0;
          msg = '金のUPで昇段。青の数字は獲得枚数。';
          render();
          if (button.disabled) stopHold();
        };
        onActivate(button, adjust);
        button.style.touchAction = 'none';
        button.addEventListener('pointerdown', e => {
          if (e.button !== 0 || !e.isPrimary) return;
          e.preventDefault();
          button.setPointerCapture(e.pointerId);
          stopHold();
          holdTimer = setInterval(adjust, 180);
          adjust();
        });
        for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
          button.addEventListener(event, stopHold);
        }
      }
      // air hockey
      on('#gcAirStart', () => {
        if (ahActive || !spendMedals(20)) return;
        resetAirHockey();
        ahActive = true;
        msg = '赤をドラッグ・矢印で操作。パドルの端で打つと斜めに飛びます。';
        render();
        bodyEl.querySelector('#centerCanvas').scrollIntoView({ block: 'center' });
      });
    }
    // Only change state in place so keyboard focus and live announcements survive.
    function render() {
      renderMedalCount();
      bodyEl.querySelector('#gcWallet').textContent = '財布 ¥' + core.getSave().walletYen.toLocaleString();
      const status = bodyEl.querySelector('#gcMsg');
      if (status.textContent !== msg) status.textContent = msg;
      const focused = document.activeElement;
      let next = null;
      if (tab === 'medal') {
        const auto = bodyEl.querySelector('#gcAuto');
        auto.setAttribute('aria-pressed', String(autoDrop));
        auto.classList.toggle('green', autoDrop);
        auto.classList.toggle('dark', !autoDrop);
        auto.textContent = '🤖 オート ' + (autoDrop ? 'ON' : 'OFF');
      } else if (tab === 'smart') {
        const start = bodyEl.querySelector('#gcSbStart');
        const launch = bodyEl.querySelector('#gcSbLaunch');
        start.disabled = sbActive;
        launch.disabled = !sbActive || sbLeft <= 0;
        launch.textContent = sbActive && !sbLeft ? '集計中…' : '🚀 発射！ (残' + sbLeft + ')';
        if (focused === start && sbActive) next = launch;
        if (focused === launch && launch.disabled) next = status;
      } else if (tab === 'rhythm') {
        const start = bodyEl.querySelector('#gcRhStart');
        start.disabled = rhPlaying;
        if (focused === start && rhPlaying) next = bodyEl.querySelector('.gcLaneBtn');
      } else if (tab === 'crane') {
        bodyEl.querySelectorAll('#gcControls button').forEach(b => { b.disabled = craneState !== 'move'; });
        if (focused.id === 'gcCraneDrop' && craneState !== 'move') next = status;
      } else if (tab === 'peak') {
        const fire = bodyEl.querySelector('#peakFire');
        fire.disabled = peak.moving;
        fire.textContent = peak.moving ? '抽選中' : '発射';
        bodyEl.querySelector('#peakBet').textContent = 'BET ' + peak.bet;
        bodyEl.querySelector('#peakMinus').disabled = peak.moving || peak.bet === 1;
        bodyEl.querySelector('#peakPlus').disabled = peak.moving || peak.bet === 20;
      } else if (tab === 'air') {
        const start = bodyEl.querySelector('#gcAirStart');
        start.disabled = ahActive;
        start.style.opacity = '1';
        start.textContent = ahActive ? `あなた ${ah.my} − ${ah.cpuScore} CPU　5点先取` : '対戦スタート（20枚・5点先取）';
        if (focused === start && ahActive) next = bodyEl.querySelector('#centerCanvas');
      }
      if (next) next.focus();
    }

    function renderMedalCount() {
      // light-touch count refresh without rebuilding the canvas
      const el = bodyEl.querySelector('#gcMedals');
      const count = `🪙 ${r.medals.toLocaleString()} メダル`;
      if (el.textContent !== count) el.textContent = count;
    }

    const keyHandler = (e) => {
      if (tab !== 'rhythm') return;
      const lane = { d: 0, f: 1, j: 2, k: 3 }[String(e.key).toLowerCase()];
      if (lane != null) hitLane(lane);
    };
    window.addEventListener('keydown', keyHandler);
    window.addEventListener('blur', stopHold);

    rpg.openSubView('🕹️ ドパミンゲームセンター', (body, refreshMeta) => {
      bodyEl = body; refreshFn = refreshMeta;
      mountCenter();
      mountControls();
      lastT = performance.now();
      // Keep contact iterations per simulated second consistent on 30–120 Hz displays.
      const medalStep = 1 / 60;
      let accumulated = 0;
      const loop = (now) => {
        const elapsed = Math.max(0, (now - lastT) / 1000);
        const dt = Math.min(0.033, elapsed);
        lastT = now;
        if (tab === trialTab) trialView?.frame(now);
        else if (tab === 'medal') {
          accumulated += Math.min(elapsed, 4 * medalStep);
          while (accumulated >= medalStep) {
            stepMedal(medalStep);
            accumulated -= medalStep;
          }
        } else if (tab === 'smart') stepSmart(dt);
        else if (tab === 'rhythm') stepRhythm(now);
        else if (tab === 'crane') stepCrane(dt);
        else if (tab === 'peak') stepPeak(Math.min(elapsed, .15));
        else if (tab === 'air') {
          stepAir(dt / 2);
          stepAir(dt / 2);
        }
        const sc = tab === trialTab ? null : setupCanvas(body);
        if (sc) {
          if (tab === 'medal') drawMedal(sc.ctx);
          else if (tab === 'smart') drawSmart(sc.ctx);
          else if (tab === 'rhythm') drawRhythm(sc.ctx, now);
          else if (tab === 'crane') drawCrane(sc.ctx);
          else if (tab === 'peak') drawPeak(sc.ctx);
          else drawAir(sc.ctx);
          const m = body.querySelector('#gcMsg');
          if (m && m.textContent !== msg) m.textContent = msg;
          if (tab === 'medal') renderMedalCount();
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }, () => {
      closed = true;
      settlePeak();
      if (raf) cancelAnimationFrame(raf);
      finishTrial(false);
      window.removeEventListener('keydown', keyHandler);
      window.removeEventListener('blur', stopHold);
      stopDrops();
      rhPlaying = false;
      core.persist(true);
      if (played) {
        r.hp = rpg.clampHp(r.hp - 6);
        rpg.addDiary(`ゲームセンターで遊んだ (残り${r.medals}メダル)`);
        rpg.advanceTimeSlot(1);
      }
    });
  }

  window.__JUN_CENTER = { openCenter };
})();
