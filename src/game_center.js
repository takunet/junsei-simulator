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
    let msg = '🕹️ ようこそ！メダルを買って筐体を選んでね（遊んで退店すると約4時間）';

    /* ---------- medal pusher state ---------- */
    const coins = [];
    let pusherT = 0, dropX = 180, dropCd = 0, medalWon = 0, ballBonus = 0;
    // reference-grade systems: checker slot, orbs/tower, JP balls, fever
    let orbCount = 0, jpCount = 0, jpPool = 120, feverUntil = 0, dropTotal = 0;
    let slotQueue = 0, slotSpinUntil = 0, slotReels = ['🍒', '⭐', '🪙'], slotResult = '';
    let banner = '', bannerUntil = 0, autoDrop = false, holdTimer = null, autoTimer = null;
    const stopHold = () => { clearInterval(holdTimer); holdTimer = null; };
    const stopDrops = () => {
      stopHold();
      clearInterval(autoTimer);
      autoTimer = null; autoDrop = false;
    };
    const floaters = []; // {x,y,text,t0,col}
    const sparkles = [];
    const showBanner = (text) => { banner = text; bannerUntil = performance.now() + 2600; };
    const showerCoins = (n, kind = 'medal') => {
      for (let i = 0; i < n; i++) {
        coins.push({ x: rand(70, 290), y: rand(64, 96), vx: rand(-30, 30), vy: rand(20, 90),
          r: kind === 'medal' ? rand(11, 12.5) : 15, kind, spin: rand(0, 6.28) });
      }
    };
    const spawnSpecial = (kind) => {
      coins.push({ x: rand(90, 270), y: 72, vx: rand(-16, 16), vy: 40, r: 15, kind, spin: 0 });
      sparkles.push({ x: 180, y: 90, t0: performance.now() });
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
            r: rand(11, 12.5), kind: 'medal', spin: rand(0, 6.28)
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
      ah = { puck: { x: 180, y: 150, vx: rand(-90, 90), vy: 150 }, me: { x: 180, y: 262 }, cpu: { x: 180, y: 38 }, my: 0, cpuScore: 0, over: false };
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
          if (!side) {
            const fx = (text, col) => floaters.push({ x: c.x, y: 282, text, col: col || '#fde047', t0: performance.now() });
            if (c.kind === 'orb') {
              orbCount += 1; fx(`オーブ ${orbCount}/3`, '#67e8f9');
              msg = `🔵 オーブ獲得！ ${orbCount}/3`;
              if (orbCount >= 3) {
                orbCount = 0; showBanner('🗼 タワーチャンス！');
                msg = '🗼 オーブ3個！メダルタワーが盤面に登場！崩して落とせ！';
                for (let row = 0; row < 5; row++) for (let col = 0; col < 5 - (row > 2 ? 1 : 0); col++) {
                  coins.push({ x: 132 + col * 24 + row * 5, y: 196 + row * 17, vx: 0, vy: 0,
                    r: 12.5, kind: row % 2 ? 'red10' : 'medal', spin: 0 });
                }
                if (core.sfx.jackpotFanfare) core.sfx.jackpotFanfare();
              }
            } else if (c.kind === 'jp') {
              jpCount += 1; fx(`JP ${jpCount}/7`, '#fca5a5');
              msg = `🔴 JPボール獲得！ ${jpCount}/7（プール${jpPool}枚）`;
              if (jpCount >= 7) {
                jpCount = 0; showBanner(`🏆 JACKPOT ${jpPool}枚！`);
                msg = `🏆 ジャックポット！${jpPool}枚が盤面に降り注ぐ！`;
                showerCoins(Math.min(70, Math.ceil(jpPool / 3)));
                gainMedals(Math.floor(jpPool / 3));
                jpPool = 120;
                if (core.sfx.jackpotFanfare) core.sfx.jackpotFanfare();
              }
            } else if (c.kind === 'fever') {
              feverUntil = performance.now() + 20000;
              showBanner('🟣 FEVER TIME!');
              msg = '🟣 フィーバー！20秒間、投入が速く金メダル払い出し2倍！';
            } else if (c.kind === 'chain') {
              showBanner('🟡 連鎖ボール！');
              msg = '🟡 連鎖ボール！次のボールとメダルシャワー！';
              showerCoins(14); spawnSpecial(['orb', 'jp', 'fever', 'ball'][Math.floor(Math.random() * 4)]);
            } else if (c.kind === 'ball') {
              const bonus = [15, 25, 40, 60, 100][Math.floor(Math.random() * 5)];
              ballBonus += bonus; gainMedals(bonus); fx(`+${bonus}`);
              msg = `🎱 ボール落下！ルーレットで +${bonus}メダル！`;
              if (core.sfx.jackpotFanfare) core.sfx.jackpotFanfare();
            } else {
              const val = c.kind === 'red10' ? 10 : (performance.now() < feverUntil ? 2 : 1);
              medalWon += val; gainMedals(val);
              if (val > 1) fx(`+${val}`, c.kind === 'red10' ? '#fca5a5' : '#fde047');
              if (core.sfx.cashCount && Math.random() < 0.3) core.sfx.cashCount();
            }
          }
        }
      }
      // checker gate: dropped coins passing the center gate spin the slot
      for (const c of coins) {
        if (c.kind === 'medal' && !c.checked && c.y > 112 && c.y < 132 && Math.abs(c.x - 180) < 26) {
          c.checked = true; slotQueue += 1;
        }
      }
      const nowMs = performance.now();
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
        if (core.sfx.pokerFlip) core.sfx.pokerFlip();
      }
      if (slotResult && nowMs > slotSpinUntil) {
        if (slotResult === 'shower') { showerCoins(12); msg = '🎰 スロット当たり！メダルシャワー！'; showBanner('🎰 メダルシャワー！'); }
        else if (slotResult === 'orb') { spawnSpecial('orb'); msg = '🎰 オーブ出現！手前に落として集めよう'; }
        else if (slotResult === 'jp') { spawnSpecial('jp'); msg = '🎰 JPボール出現！7個集めるとジャックポット'; }
        else if (slotResult === 'fever') { spawnSpecial('fever'); msg = '🎰 フィーバーボール出現！'; }
        else if (slotResult === 'chain') { spawnSpecial('chain'); msg = '🎰 連鎖ボール出現！'; }
        slotResult = '';
      }
      if (coins.length < 52) { // attendant tops up the back rows
        for (let i = 0; i < 12; i++) coins.push({ x: 52 + i * 24 + rand(-3, 3), y: 140 + rand(-3, 3), vx: 0, vy: 0, r: rand(11, 12.5), kind: 'medal', spin: 0 });
      }
    };

    const stepSmart = (dt) => {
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

    const stepAir = (dt) => {
      if (!ah || !ahActive || ah.over || tab !== 'air') return;
      const p = ah.puck;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 34) { p.x = 34; p.vx = Math.abs(p.vx); }
      if (p.x > 326) { p.x = 326; p.vx = -Math.abs(p.vx); }
      ah.cpu.x += clamp(p.x - ah.cpu.x, -190 * dt, 190 * dt);
      ah.cpu.y = 38 + clamp(p.y - 90, 0, 46) * 0.35;
      const hit = (pad, dir) => {
        const d = Math.hypot(p.x - pad.x, p.y - pad.y);
        if (d < 30) {
          p.vy = dir * Math.max(210, Math.abs(p.vy) * 1.04);
          p.vx += (p.x - pad.x) * 7;
          if (core.sfx.nailClink) core.sfx.nailClink();
        }
      };
      hit(ah.me, -1); hit(ah.cpu, 1);
      if (p.y < 14) {
        if (p.x > 140 && p.x < 220) { ah.my += 1; msg = `🏒 ゴール！ ${ah.my} - ${ah.cpuScore}`; }
        p.x = 180; p.y = 150; p.vx = rand(-80, 80); p.vy = 160;
      }
      if (p.y > 286) {
        if (p.x > 140 && p.x < 220) { ah.cpuScore += 1; msg = `💦 失点… ${ah.my} - ${ah.cpuScore}`; }
        p.x = 180; p.y = 150; p.vx = rand(-80, 80); p.vy = -160;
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
    const drawMedal = (ctx) => {
      const now = performance.now();
      // dark casino backdrop with warm glow
      bgGrad(ctx, '#241016', '#07040f');
      const glow = ctx.createRadialGradient(180, 120, 20, 180, 150, 230);
      glow.addColorStop(0, 'rgba(251,191,36,0.20)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
      // perspective projection: physics (x,y) -> trapezoid screen space
      const proj = (x, y) => {
        const tt = clamp((y - 56) / 238, 0, 1);
        const sx = 180 + (x - 180) * (0.70 + 0.42 * tt);
        const sy = 86 + Math.pow(tt, 1.10) * 202;
        return { x: sx, y: sy, t: tt, sc: 0.58 + 0.62 * tt };
      };
      const quad = (pts, fill) => {
        ctx.beginPath();
        pts.forEach(([x, y], i) => { const q = proj(x, y); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
        ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
      };
      // back wall: slot reels + JP pill (kept clear of each other)
      ctx.fillStyle = 'rgba(10,6,18,0.88)';
      ctx.beginPath(); ctx.roundRect(58, 6, 244, 52, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(250,204,21,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
      const spinning = now < slotSpinUntil;
      const reelSyms = ['🍒', '⭐', '🪙', '🔔', '💎'];
      for (let i = 0; i < 3; i++) {
        const rx = 128 + i * 38;
        ctx.fillStyle = '#fffbeb'; ctx.beginPath(); ctx.roundRect(rx, 12, 32, 34, 6); ctx.fill();
        ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.font = '19px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(spinning ? reelSyms[Math.floor(now / 90 + i * 2) % 5] : slotReels[i], rx + 16, 30);
      }
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#fde047'; ctx.font = '900 10px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`JP ${jpPool}枚`, 66, 24);
      for (let i = 0; i < 7; i++) {
        ctx.beginPath(); ctx.arc(70 + i * 9, 38, 3.6, 0, 6.29);
        ctx.fillStyle = i < jpCount ? '#ef4444' : 'rgba(255,255,255,0.22)'; ctx.fill();
      }
      ctx.textAlign = 'right'; ctx.fillStyle = '#67e8f9';
      ctx.fillText(`オーブ ${orbCount}/3`, 294, 24);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.arc(294 - i * 11, 38, 4.2, 0, 6.29);
        ctx.fillStyle = i < orbCount ? '#22d3ee' : 'rgba(255,255,255,0.22)'; ctx.fill();
      }
      if (now < feverUntil) {
        ctx.fillStyle = '#e9d5ff'; ctx.font = '900 11px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`🟣 FEVER ${Math.ceil((feverUntil - now) / 1000)}秒`, 180, 72);
      }
      // two-tier field: white pusher shelf (back) + black main field (front)
      quad([[24, 58], [336, 58], [336, 128], [24, 128]], '#e8e4da');
      const fg = ctx.createLinearGradient(0, 130, 0, 292);
      fg.addColorStop(0, '#1c1917'); fg.addColorStop(1, '#000000');
      quad([[24, 128], [336, 128], [336, 294], [24, 294]], fg);
      // metallic side rails
      for (const side of [24, 336]) {
        const a = proj(side, 56), b = proj(side, 294);
        const rg = ctx.createLinearGradient(a.x - 7, 0, a.x + 7, 0);
        rg.addColorStop(0, '#57534e'); rg.addColorStop(0.5, '#e7e5e4'); rg.addColorStop(1, '#44403c');
        ctx.strokeStyle = rg; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      // checker gate (cyan) at center of the shelf edge
      const cg1 = proj(152, 112), cg2 = proj(208, 132);
      ctx.fillStyle = 'rgba(34,211,238,0.30)';
      ctx.beginPath(); ctx.roundRect(cg1.x, cg1.y, cg2.x - cg1.x, cg2.y - cg1.y, 5); ctx.fill();
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#a5f3fc'; ctx.font = '900 9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('CHECKER', 180, cg1.y - 3);
      // pusher plate with brushed-metal sheen
      const plateY = 104 + Math.sin(pusherT * 2.4) * 17;
      const pp1 = proj(28, plateY - 36), pp2 = proj(332, plateY);
      const pg = ctx.createLinearGradient(0, pp1.y, 0, pp2.y);
      pg.addColorStop(0, '#fafaf9'); pg.addColorStop(0.55, '#d6d3d1'); pg.addColorStop(1, '#78716c');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(pp1.x, pp1.y); ctx.lineTo(pp2.x, pp1.y); ctx.lineTo(pp2.x, pp2.y); ctx.lineTo(pp1.x, pp2.y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(250,204,21,0.85)'; ctx.fillRect(pp1.x, pp2.y - 3, pp2.x - pp1.x, 3);
      // drop chute marker
      const dp = proj(dropX, 60);
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(dp.x - 15, 60, 30, 9, 3); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.moveTo(dp.x - 6, 71); ctx.lineTo(dp.x + 6, 71); ctx.lineTo(dp.x, 80); ctx.fill();
      // coins & balls, depth-sorted, elliptical with thickness + shadow
      const sorted = [...coins].sort((a, b) => a.y - b.y);
      const ballCols = {
        ball: ['#fff', '#f472b6', '#9d174d'], orb: ['#fff', '#22d3ee', '#155e75'],
        jp: ['#fff', '#ef4444', '#7f1d1d'], fever: ['#fff', '#a855f7', '#581c87'],
        chain: ['#fff', '#facc15', '#a16207']
      };
      for (const c of sorted) {
        const q = proj(c.x, c.y);
        const r = c.r * q.sc;
        ctx.save(); ctx.translate(q.x, q.y);
        ctx.beginPath(); ctx.ellipse(1.5, r * 0.34, r * 0.98, r * 0.42, 0, 0, 6.29);
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
        if (ballCols[c.kind]) {
          // light pillar for special balls
          if (c.kind !== 'ball') {
            const lg = ctx.createLinearGradient(0, -120, 0, 0);
            lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(255,255,255,0.28)');
            ctx.fillStyle = lg; ctx.fillRect(-r * 0.55, -120, r * 1.1, 120);
          }
          const [hi, mid, lo] = ballCols[c.kind];
          const bg = ctx.createRadialGradient(-r * 0.35, -r * 0.4, 1, 0, 0, r);
          bg.addColorStop(0, hi); bg.addColorStop(0.45, mid); bg.addColorStop(1, lo);
          ctx.fillStyle = bg;
          ctx.beginPath(); ctx.arc(0, -r * 0.25, r * 0.92, 0, 6.29); ctx.fill();
          if (c.kind === 'jp') { ctx.fillStyle = '#fde047'; ctx.fillRect(-r * 0.92, -r * 0.38, r * 1.84, r * 0.24); }
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.beginPath(); ctx.arc(-r * 0.34, -r * 0.62, r * 0.18, 0, 6.29); ctx.fill();
        } else {
          const red = c.kind === 'red10';
          // thickness edge
          ctx.beginPath(); ctx.ellipse(0, r * 0.16, r, r * 0.60, 0, 0, Math.PI); ctx.fillStyle = red ? '#7f1d1d' : '#92400e'; ctx.fill();
          const cg = ctx.createRadialGradient(-r * 0.35, -r * 0.3, 1, 0, 0, r);
          if (red) { cg.addColorStop(0, '#fecaca'); cg.addColorStop(0.5, '#ef4444'); cg.addColorStop(1, '#991b1b'); }
          else { cg.addColorStop(0, '#fffbe6'); cg.addColorStop(0.45, '#fde047'); cg.addColorStop(1, '#b45309'); }
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.62, 0, 0, 6.29); ctx.fill();
          ctx.strokeStyle = red ? '#fecaca' : '#92400e'; ctx.lineWidth = 1.1; ctx.stroke();
          ctx.beginPath(); ctx.ellipse(0, 0, r * 0.72, r * 0.44, 0, 0, 6.29);
          ctx.strokeStyle = red ? 'rgba(255,255,255,0.55)' : 'rgba(146,64,14,0.55)'; ctx.stroke();
          ctx.fillStyle = red ? '#fff' : '#92400e';
          ctx.font = `900 ${Math.max(7, r * 0.72)}px sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(red ? '10' : '源', 0, 0.5);
          ctx.textBaseline = 'alphabetic';
        }
        ctx.restore();
      }
      // payout edge
      const e1 = proj(52, 294), e2 = proj(308, 294);
      ctx.fillStyle = '#facc15'; ctx.fillRect(e1.x, e1.y - 2, e2.x - e1.x, 4);
      ctx.fillStyle = '#fff7cc'; ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('▼ PAYOUT ▼', 180, 298);
      // floating payout numbers
      for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i], age = (now - f.t0) / 1000;
        if (age > 1.4) { floaters.splice(i, 1); continue; }
        const q = proj(f.x, f.y);
        ctx.globalAlpha = 1 - age / 1.4;
        ctx.fillStyle = f.col; ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(f.text, q.x, q.y - age * 34);
        ctx.globalAlpha = 1;
      }
      // event banner (top, does not cover the field center)
      if (banner && now < bannerUntil) {
        ctx.save();
        ctx.fillStyle = 'rgba(30,16,2,0.92)';
        ctx.beginPath(); ctx.roundRect(58, 60, 244, 30, 9); ctx.fill();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#fde047'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(banner, 180, 80);
        ctx.restore();
      }
    };

    const drawSmart = (ctx) => {
      bgGrad(ctx, '#3b1d0a', '#170a02');
      ctx.fillStyle = '#7c4a21'; ctx.beginPath(); ctx.roundRect(16, 10, 328, 282, 16); ctx.fill();
      const fg = ctx.createRadialGradient(180, 130, 30, 180, 160, 240);
      fg.addColorStop(0, '#fef3c7'); fg.addColorStop(1, '#f59e0b');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.roundRect(24, 18, 312, 266, 12); ctx.fill();
      ctx.fillStyle = '#78350f'; ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🎯 SMART BALL', 180, 42);
      ctx.fillStyle = '#92400e';
      for (const p of sbPins) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(p.x - 1, p.y - 1, 1.2, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#92400e';
      }
      sbPockets.forEach((pts, i) => {
        const x = 24 + i * 44.6;
        ctx.fillStyle = pts >= 100 ? '#dc2626' : pts >= 30 ? '#ea580c' : '#334155';
        ctx.beginPath(); ctx.roundRect(x + 3, 258, 38, 24, 6); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '900 12px sans-serif';
        ctx.fillText(String(pts), x + 22, 274);
      });
      for (const b of sbBalls) {
        const bg = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, 9);
        bg.addColorStop(0, '#fff'); bg.addColorStop(0.5, '#cbd5e1'); bg.addColorStop(1, '#475569');
        ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(b.x, b.y, 8.5, 0, 6.29); ctx.fill();
      }
      ctx.fillStyle = '#78350f'; ctx.font = '900 11px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`残り ${sbLeft}球 / ${sbScore}点`, 30, 62);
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
      ctx.fillStyle = '#dc2626'; ctx.fillRect(140, 12, 80, 8); ctx.fillRect(140, 280, 80, 8);
      if (!ah) return;
      const pad = (p, col) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, 21, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, 6.29); ctx.fill();
      };
      pad(ah.cpu, '#334155'); pad(ah.me, '#dc2626');
      ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(ah.puck.x, ah.puck.y, 11, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#0c4a6e'; ctx.font = '900 17px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${ah.my} - ${ah.cpuScore}`, 180, 142);
      ctx.font = '800 10.5px sans-serif'; ctx.fillText('ドラッグでパドル移動 / 5点先取', 180, 268);
    };

    /* ================= shell ================= */
    let bodyEl = null, refreshFn = null;
    const TABS = [
      ['medal', '🪙 メダル'], ['smart', '🎯 スマート'], ['rhythm', '🎵 音ゲー'],
      ['crane', '🧸 クレーン'], ['air', '🏒 ホッケー']
    ];
    // Keep the canvas, selected button and live region mounted for the whole visit.
    const messages = {
      medal: msg, smart: '強さを調整して10球を発射。合計12点ごとにメダル1枚。',
      rhythm: '判定ラインに合わせて D・F・J・K キーかボタンを押そう。',
      crane: '左右で景品を狙ってアームを落とそう。獲得でメダル25枚。',
      air: '自分のパドルをドラッグ、または盤面にフォーカスして矢印キーで操作。5点先取。'
    };
    const on = (id, fn) => {
      const el = bodyEl.querySelector(id);
      if (el) el.addEventListener('click', fn);
    };
    function mountCenter() {
      bodyEl.innerHTML = `
        <div role="group" aria-label="ゲーム選択" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;">
          ${TABS.map(([id, label]) => `<button class="mg-btn ${tab === id ? 'gold' : 'dark'} gcTabBtn" data-tab="${id}" aria-pressed="${tab === id}" style="padding:7px 1px;font-size:10px;">${label}</button>`).join('')}
        </div>
        <div class="mg-card" style="padding:6px 10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;overflow-wrap:anywhere;font-size:12px;font-weight:900;">
            <span id="gcMedals" style="color:var(--ui-gold-strong);"></span>
            <span id="gcWallet" style="color:var(--ui-cyan);"></span>
          </div>
          <div class="mg-row2">
            <button class="mg-btn cyan" id="gcBuy">🪙 100メダル買う (-¥1,000)</button>
            <button class="mg-btn green" id="gcCash">🎁 景品交換 (10枚=¥50)</button>
          </div>
        </div>
        <canvas id="centerCanvas" class="race-canvas" width="720" height="600"
          aria-describedby="gcMsg" style="height:auto!important;min-height:0!important;aspect-ratio:6/5;max-width:420px;align-self:center;background:#0b0620;border-color:#a78bfa;"></canvas>
        <div class="race-log" id="gcMsg" tabindex="-1" role="status" aria-live="polite" aria-atomic="true" style="line-height:1.5;overflow-wrap:anywhere;"></div>
        <div id="gcControls" role="group" style="display:flex;flex-direction:column;gap:6px;"></div>
      `;
      bodyEl.querySelectorAll('.gcTabBtn').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.tab === tab) return;
        stopDrops();
        messages[tab] = msg;
        tab = b.dataset.tab;
        msg = messages[tab];
        mountControls();
      }));
      on('#gcBuy', () => {
        const cur = core.getSave();
        if (cur.walletYen < 1000) { msg = '💸 財布が足りない！'; render(); return; }
        cur.walletYen -= 1000; r.medals += 100; played = true;
        msg = '🪙 100メダル購入！'; core.persist(true); if (refreshFn) refreshFn(); render();
      });
      on('#gcCash', () => {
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
          ah.me.x = clamp(ah.me.x + delta[0], 45, 315);
          ah.me.y = clamp(ah.me.y + delta[1], 168, 272);
        });
        const toLocal = (e) => {
          const rect = cvs.getBoundingClientRect();
          return { x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H };
        };
        cvs.addEventListener('pointerdown', (e) => {
          const p = toLocal(e);
          if (tab === 'medal') { dropX = clamp(180 + (p.x - 180) / 0.85, 60, 300); const a = bodyEl.querySelector('#gcAim'); if (a) a.value = Math.round(dropX); }
          else if (tab === 'rhythm') hitLane(clamp(Math.floor((p.x - 56) / 62), 0, 3));
          else if (tab === 'air' && ah) { ah.me.x = clamp(p.x, 45, 315); ah.me.y = clamp(p.y, 168, 272); }
        });
        cvs.addEventListener('pointermove', (e) => {
          if (e.buttons === 0) return;
          if (tab === 'medal') {
            const p = toLocal(e);
            dropX = clamp(180 + (p.x - 180) / 0.85, 60, 300);
            const a = bodyEl.querySelector('#gcAim'); if (a) a.value = Math.round(dropX);
            return;
          }
          if (tab !== 'air' || !ah) return;
          const p = toLocal(e);
          ah.me.x = clamp(p.x, 45, 315); ah.me.y = clamp(p.y, 168, 272);
        });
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
      canvas.setAttribute('aria-label', tab === 'air' ? 'ホッケー盤面・矢印キーで移動' : label + 'の盤面');
      canvas.setAttribute('role', tab === 'air' ? 'group' : 'img');
      canvas.tabIndex = tab === 'air' ? 0 : -1;
      canvas.style.touchAction = ['medal', 'rhythm', 'air'].includes(tab) ? 'none' : 'pan-y';
      const controls = {
        medal: `
          <div style="display:flex;align-items:center;gap:8px;font-size:11px;font-weight:900;color:#fde68a;">
            <span>◀ 狙い</span><input type="range" id="gcAim" aria-label="メダル投入位置" min="60" max="300" value="${Math.round(dropX)}" style="flex:1;min-width:0;min-height:44px;"><span>▶</span>
          </div>
          <div class="mg-row2">
            <button class="mg-btn gold" id="gcDrop" style="padding:14px 4px;font-size:14px;">🪙 1枚投入（長押しで連続）</button>
            <button class="mg-btn dark" id="gcAuto" aria-label="オート投入"></button>
          </div>
          <div style="font-size:10px;color:#cbd5e1;text-align:center;">盤面ドラッグでも狙える / 中央チェッカーでスロット抽選</div>`,
        smart: `
          <div style="display:flex;align-items:center;gap:8px;font-size:11px;font-weight:900;color:#fde68a;">
            <span>強さ</span><input type="range" id="gcPower" aria-label="発射の強さ" min="30" max="100" value="${Math.round(sbPower * 100)}" style="flex:1;min-width:0;min-height:44px;">
            <span id="gcPowerVal">${Math.round(sbPower * 100)}%</span>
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
        coins.push({ x: dropX + rand(-4, 4), y: 66, vx: rand(-14, 14), vy: 60, r: rand(11, 13.5), kind: 'medal', spin: 0 });
        if (core.sfx.cashCount) core.sfx.cashCount();
        renderMedalCount();
      };
      const aim = bodyEl.querySelector('#gcAim');
      if (aim) aim.addEventListener('input', () => { dropX = Number(aim.value); });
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
        sbLeft = 10; sbScore = 0; sbBalls = []; sbActive = true;
        msg = '🎯 強さを決めて発射！100点ポケットを狙え'; render();
      });
      on('#gcSbLaunch', () => {
        if (!sbActive || sbLeft <= 0) return;
        sbLeft -= 1;
        sbBalls.push({ x: 180 + rand(-26, 26), y: 52, vx: rand(-36, 36), vy: 40 + sbPower * 120 });
        render();
      });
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
      // air hockey
      on('#gcAirStart', () => {
        if (ahActive || !spendMedals(20)) return;
        resetAirHockey(); ahActive = true; msg = '🏒 対戦開始！ドラッグで守って攻めろ'; render();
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
      } else if (tab === 'air') {
        const start = bodyEl.querySelector('#gcAirStart');
        start.disabled = ahActive;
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
      const loop = (now) => {
        const dt = Math.min(0.033, (now - lastT) / 1000);
        lastT = now;
        if (tab === 'medal') stepMedal(dt);
        else if (tab === 'smart') stepSmart(dt);
        else if (tab === 'rhythm') stepRhythm(now);
        else if (tab === 'crane') stepCrane(dt);
        else if (tab === 'air') stepAir(dt);
        const sc = setupCanvas(body);
        if (sc) {
          if (tab === 'medal') drawMedal(sc.ctx);
          else if (tab === 'smart') drawSmart(sc.ctx);
          else if (tab === 'rhythm') drawRhythm(sc.ctx, now);
          else if (tab === 'crane') drawCrane(sc.ctx);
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
      if (raf) cancelAnimationFrame(raf);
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
