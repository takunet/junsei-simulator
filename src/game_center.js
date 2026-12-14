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
            if (c.kind === 'ball') {
              const bonus = [15, 25, 40, 60, 100][Math.floor(Math.random() * 5)];
              ballBonus += bonus; gainMedals(bonus);
              msg = `🎱 ボール落下！ルーレットで +${bonus}メダル！`;
              if (core.sfx.jackpotFanfare) core.sfx.jackpotFanfare();
              coins.push({ x: rand(80, 280), y: 70, vx: 0, vy: 30, r: 16, kind: 'ball', spin: 0 });
            } else {
              medalWon += 1; gainMedals(1);
              if (core.sfx.cashCount && Math.random() < 0.3) core.sfx.cashCount();
            }
          }
        }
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
            gainMedals(25, `🧸 ${cranePrize.ico} GET！景品交換 +25メダル`);
            cranePrize = null;
          }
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
        gainMedals(prize, ah.my >= 5 ? `🏆 エアホッケー勝利！ +${prize}メダル` : `🏒 敗北…参加賞 +${prize}メダル`);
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
      bgGrad(ctx, '#1b1035', '#07040f');
      // cabinet arch + lights
      ctx.fillStyle = '#2a1650'; ctx.fillRect(14, 8, 332, 284);
      for (let i = 0; i < 12; i++) {
        ctx.beginPath(); ctx.arc(30 + i * 27, 20, 5, 0, 6.29);
        ctx.fillStyle = (Math.floor(pusherT * 3) + i) % 2 ? '#fde047' : '#f472b6'; ctx.fill();
      }
      ctx.fillStyle = '#fff7cc'; ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🪙 MEDAL PUSHER', 180, 44);
      // field with perspective sheen
      const fg = ctx.createLinearGradient(0, 60, 0, 292);
      fg.addColorStop(0, '#134e4a'); fg.addColorStop(1, '#042f2e');
      ctx.fillStyle = fg; ctx.fillRect(24, 58, 312, 234);
      ctx.strokeStyle = 'rgba(253,224,71,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(24, 58, 312, 234);
      // drop slot
      ctx.fillStyle = '#0f172a'; ctx.fillRect(dropX - 17, 50, 34, 10);
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(dropX - 6, 62); ctx.lineTo(dropX + 6, 62); ctx.lineTo(dropX, 72); ctx.fill();
      // pusher plate
      const plateY = 104 + Math.sin(pusherT * 2.4) * 17;
      const pg = ctx.createLinearGradient(0, plateY - 34, 0, plateY);
      pg.addColorStop(0, '#94a3b8'); pg.addColorStop(0.5, '#e2e8f0'); pg.addColorStop(1, '#64748b');
      ctx.fillStyle = pg; ctx.fillRect(30, plateY - 34, 300, 34);
      ctx.fillStyle = 'rgba(15,23,42,0.55)'; ctx.font = '900 10px sans-serif';
      ctx.fillText('P U S H E R', 180, plateY - 13);
      // coins sorted by y for fake depth
      const sorted = [...coins].sort((a, b) => a.y - b.y);
      for (const c of sorted) {
        const sc = 0.82 + (c.y / H) * 0.34;
        ctx.save(); ctx.translate(c.x, c.y); ctx.scale(sc, sc * 0.92);
        ctx.beginPath(); ctx.ellipse(2, 3, c.r, c.r * 0.9, 0, 0, 6.29);
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
        if (c.kind === 'ball') {
          const bg = ctx.createRadialGradient(-5, -6, 2, 0, 0, c.r);
          bg.addColorStop(0, '#fff'); bg.addColorStop(0.4, '#f472b6'); bg.addColorStop(1, '#9d174d');
          ctx.fillStyle = bg;
        } else {
          const cg = ctx.createRadialGradient(-4, -5, 1, 0, 0, c.r);
          cg.addColorStop(0, '#fffbe6'); cg.addColorStop(0.45, '#fde047'); cg.addColorStop(1, '#b45309');
          ctx.fillStyle = cg;
        }
        ctx.beginPath(); ctx.arc(0, 0, c.r, 0, 6.29); ctx.fill();
        ctx.strokeStyle = c.kind === 'ball' ? '#fbcfe8' : '#92400e'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = c.kind === 'ball' ? '#fff' : '#92400e';
        ctx.font = `900 ${c.kind === 'ball' ? 13 : 11}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(c.kind === 'ball' ? '🎱' : '源', 0, 1);
        ctx.restore();
      }
      ctx.textBaseline = 'alphabetic';
      // payout edge + side gutters
      ctx.fillStyle = '#facc15'; ctx.fillRect(52, 288, 256, 5);
      ctx.fillStyle = '#7f1d1d'; ctx.fillRect(24, 288, 28, 5); ctx.fillRect(308, 288, 28, 5);
      ctx.fillStyle = '#fff7cc'; ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('▼ PAYOUT ▼', 180, 286);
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
    function render() {
      if (!bodyEl) return;
      const controls = {
        medal: `
          <div class="mg-row3">
            <button class="mg-btn cyan" id="gcDropL">◀ 投入口</button>
            <button class="mg-btn gold" id="gcDrop">🪙 メダル投入 (-1)</button>
            <button class="mg-btn cyan" id="gcDropR">投入口 ▶</button>
          </div>
          <button class="mg-btn dark" id="gcDrop10">🪙×10 まとめて投入 (-10)</button>`,
        smart: `
          <div style="display:flex;align-items:center;gap:8px;font-size:11px;font-weight:900;color:#fde68a;">
            <span>強さ</span><input type="range" id="gcPower" min="30" max="100" value="${Math.round(sbPower * 100)}" style="flex:1;">
            <span id="gcPowerVal">${Math.round(sbPower * 100)}%</span>
          </div>
          <div class="mg-row2">
            <button class="mg-btn gold" id="gcSbStart">🎯 10球スタート (-20)</button>
            <button class="mg-btn green" id="gcSbLaunch" ${sbActive && sbLeft > 0 ? '' : 'disabled'}>🚀 発射！ (残${sbLeft})</button>
          </div>`,
        rhythm: `
          <button class="mg-btn gold" id="gcRhStart" ${rhPlaying ? 'disabled' : ''}>🎵 演奏スタート (-20メダル / 32秒)</button>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">
            ${['D', 'F', 'J', 'K'].map((k, i) => `<button class="mg-btn dark gcLaneBtn" data-lane="${i}" style="padding:13px 2px;font-size:15px;">${k}</button>`).join('')}
          </div>`,
        crane: `
          <div class="mg-row3">
            <button class="mg-btn cyan" id="gcCraneL">◀ 左</button>
            <button class="mg-btn gold" id="gcCraneDrop">🧸 アーム落下 (-15)</button>
            <button class="mg-btn cyan" id="gcCraneR">右 ▶</button>
          </div>`,
        air: `
          <button class="mg-btn gold" id="gcAirStart">🏒 対戦スタート (-20メダル / 5点先取)</button>`
      }[tab];
      bodyEl.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;">
          ${TABS.map(([id, label]) => `<button class="mg-btn ${tab === id ? 'gold' : 'dark'} gcTabBtn" data-tab="${id}" style="padding:7px 1px;font-size:10px;">${label}</button>`).join('')}
        </div>
        <div class="mg-card" style="padding:6px 10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:900;">
            <span style="color:#fde047;">🪙 ${r.medals.toLocaleString()} メダル</span>
            <span style="color:#bae6fd;">財布 ¥${core.getSave().walletYen.toLocaleString()}</span>
          </div>
          <div class="mg-row2">
            <button class="mg-btn cyan" id="gcBuy">🪙 100メダル買う (-¥1,000)</button>
            <button class="mg-btn green" id="gcCash">🎁 景品交換 (10枚=¥50)</button>
          </div>
        </div>
        <canvas id="centerCanvas" class="race-canvas" width="720" height="600"
          style="height:300px;background:#0b0620;border-color:#a78bfa;touch-action:none;"></canvas>
        <div class="race-log" id="gcMsg">${msg}</div>
        <div style="display:flex;flex-direction:column;gap:6px;">${controls}</div>
      `;
      const on = (id, fn) => { const el = bodyEl.querySelector(id); if (el) el.addEventListener('click', fn); };
      bodyEl.querySelectorAll('.gcTabBtn').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; render(); }));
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
      // medal
      on('#gcDropL', () => { dropX = clamp(dropX - 34, 60, 300); });
      on('#gcDropR', () => { dropX = clamp(dropX + 34, 60, 300); });
      const dropCoin = () => {
        if (closed || tab !== 'medal' || dropCd > 0 || !spendMedals(1)) return;
        dropCd = 0.22;
        coins.push({ x: dropX + rand(-4, 4), y: 66, vx: rand(-14, 14), vy: 60, r: rand(11, 13.5), kind: 'medal', spin: 0 });
        if (core.sfx.cashCount) core.sfx.cashCount();
        const m = bodyEl.querySelector('#gcMsg'); if (m) m.textContent = msg;
        renderMedalCount();
      };
      on('#gcDrop', dropCoin);
      on('#gcDrop10', () => { for (let i = 0; i < 10; i++) setTimeout(dropCoin, i * 245); });
      // smart ball
      const power = bodyEl.querySelector('#gcPower');
      if (power) power.addEventListener('input', () => {
        sbPower = Number(power.value) / 100;
        const v = bodyEl.querySelector('#gcPowerVal'); if (v) v.textContent = `${power.value}%`;
      });
      on('#gcSbStart', () => {
        if (!spendMedals(20)) return;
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
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); hitLane(Number(b.dataset.lane)); });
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
        craneState = 'drop'; craneMsg = '🧸 アーム降下中…'; render();
      });
      // air hockey
      on('#gcAirStart', () => {
        if (!spendMedals(20)) return;
        resetAirHockey(); ahActive = true; msg = '🏒 対戦開始！ドラッグで守って攻めろ'; render();
      });
      // canvas pointer: medal drop position / rhythm lanes / air hockey paddle
      const cvs = bodyEl.querySelector('#centerCanvas');
      if (cvs) {
        const toLocal = (e) => {
          const rect = cvs.getBoundingClientRect();
          return { x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H };
        };
        cvs.addEventListener('pointerdown', (e) => {
          const p = toLocal(e);
          if (tab === 'medal') { dropX = clamp(p.x, 60, 300); dropCoin(); }
          else if (tab === 'rhythm') hitLane(clamp(Math.floor((p.x - 56) / 62), 0, 3));
          else if (tab === 'air' && ah) { ah.me.x = clamp(p.x, 45, 315); ah.me.y = clamp(p.y, 168, 272); }
        });
        cvs.addEventListener('pointermove', (e) => {
          if (tab !== 'air' || !ah || e.buttons === 0) return;
          const p = toLocal(e);
          ah.me.x = clamp(p.x, 45, 315); ah.me.y = clamp(p.y, 168, 272);
        });
      }
    }
    function renderMedalCount() {
      // light-touch count refresh without rebuilding the canvas
      const el = bodyEl && bodyEl.querySelector('.mg-card span');
      if (el) el.textContent = `🪙 ${r.medals.toLocaleString()} メダル`;
    }

    const keyHandler = (e) => {
      if (tab !== 'rhythm') return;
      const lane = { d: 0, f: 1, j: 2, k: 3 }[String(e.key).toLowerCase()];
      if (lane != null) hitLane(lane);
    };
    window.addEventListener('keydown', keyHandler);

    rpg.openSubView('🕹️ ドパミンゲームセンター', (body, refreshMeta) => {
      bodyEl = body; refreshFn = refreshMeta;
      render();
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
