/* =========================================================
   JUNCHAN AAA DAILY LIFE PLAYABLE MINI-GAMES
   1. ⚔️ 『ドパロワ』(2.5D Isometric-Shaded Towers + Projectiles + Screen Shake + Hit FX)
   2. 🛒 スーパー『ハローズ』夜勤 (Mario-DS-grade 60fps Conveyor Belt Sorting + Pitch-Rising Combo + FEVER!)
========================================================= */
(() => {
  'use strict';

  function getCtx() {
    return { core: window.__JUN_CORE, rpg: window.__JUN_RPG };
  }

  // Mario-style rising scale chime on consecutive combos!
  function playComboScale(sfx, combo) {
    if (!sfx || !sfx.tone) return;
    const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];
    const freq = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    sfx.tone(freq, 0.11, 'triangle', 0.28, freq * 1.04);
    if (combo >= 8) sfx.tone(freq * 1.5, 0.12, 'sine', 0.16);
  }

  // =========================================================
  // 1. ⚔️ 『ドパロワ 3D』— CLASH-ROYALE-GRADE WEBGL 3D BATTLE + MULTI-DECK + SWIPE!
  // =========================================================
  function openDopaRoyale() {
    const { core, rpg } = getCtx();
    const s = core.getSave();
    const r = rpg.ensureRpgState(s);

    // 14 Unique Clash-Royale-Grade Cards (Units, Air, Buildings, Spells!)
    const CARD_DB = [
      { id: 'knight',   name: 'ナイト順',   ico: '⚔️', cost: 3, rar: 'N',  hp: 210, dmg: 26, spd: 3.1, range: 1.4, count: 1, r: 0.72, hitAir: false, sfx: 'normal', desc: '堅実な盾役ナイト' },
      { id: 'archer',   name: '弓ギャル',   ico: '🏹', cost: 3, rar: 'N',  hp: 82,  dmg: 18, spd: 3.0, range: 5.4, count: 2, r: 0.56, hitAir: true,  proj: 'arrow', sfx: 'normal', desc: '2体同時・対空遠距離' },
      { id: 'hog',      name: '暴走ホグ',   ico: '🐗', cost: 4, rar: 'R',  hp: 260, dmg: 44, spd: 4.9, range: 1.5, count: 1, r: 0.80, towerOnly: true, riverJump: true, sfx: 'hog', desc: '川ジャンプ・建物直行!' },
      { id: 'fireball', name: 'ファイボ',   ico: '🔥', cost: 4, rar: 'R',  spell: true, spellKind: 'fireball', dmg: 155, radius: 3.1, desc: '3D巨大火球で範囲爆撃!' },
      { id: 'skarmy',   name: 'スケ軍団',   ico: '💀', cost: 3, rar: 'SR', hp: 32,  dmg: 11, spd: 4.0, range: 1.2, count: 6, r: 0.44, hitAir: false, sfx: 'swarm', desc: '6体群れで大型を瞬殺' },
      { id: 'pekka',    name: '借金ペッカ', ico: '🤖', cost: 7, rar: 'SR', hp: 620, dmg: 92, spd: 2.2, range: 1.7, count: 1, r: 1.05, hitAir: false, sfx: 'heavy', desc: '超高火力ロボット剣士!' },
      { id: 'dragon',   name: 'ドパ竜',     ico: '🐉', cost: 4, rar: 'SR', hp: 230, dmg: 28, spd: 3.3, range: 4.0, count: 1, r: 0.82, flying: true, splash: 1.8, hitAir: true, proj: 'orb', sfx: 'air', desc: '飛行＋範囲火炎ブレス' },
      { id: 'zap',      name: 'ザップ',     ico: '⚡', cost: 2, rar: 'N',  spell: true, spellKind: 'zap', dmg: 68, radius: 2.8, stun: 0.9, desc: '即時落雷＋0.9秒スタン' },
      { id: 'golem',    name: 'ゴーレム',   ico: '🛡️', cost: 8, rar: 'SR', hp: 820, dmg: 48, spd: 1.7, range: 1.6, count: 1, r: 1.15, towerOnly: true, splitOnDeath: true, sfx: 'heavy', desc: '超巨体＆撃破時2体分裂' },
      { id: 'wizard',   name: '炎魔導士',   ico: '🧙', cost: 5, rar: 'R',  hp: 135, dmg: 42, spd: 2.9, range: 5.2, count: 1, r: 0.68, splash: 2.0, hitAir: true, proj: 'orb', sfx: 'normal', desc: '対空＆範囲火炎弾!' },
      { id: 'barrel',   name: 'ゴブ樽',     ico: '👺', cost: 3, rar: 'SR', spell: true, spellKind: 'barrel', dmg: 20, radius: 2.2, desc: '敵陣どこでも3体投下!' },
      { id: 'cannon',   name: 'ハローズ砲', ico: '🏰', cost: 4, rar: 'N',  hp: 250, dmg: 32, spd: 0,   range: 5.8, count: 1, r: 0.95, building: true, hitAir: false, proj: 'arrow', sfx: 'normal', desc: '防衛大砲(28秒稼働)' },
      { id: 'arrows',   name: '矢の雨',     ico: '🌧️', cost: 3, rar: 'N',  spell: true, spellKind: 'arrows', dmg: 92, radius: 4.4, desc: '超広範囲の矢シャワー!' },
      { id: 'prince',   name: '鬼頭プリンス', ico: '⚡', cost: 5, rar: 'UR', hp: 310, dmg: 54, spd: 3.8, range: 1.6, count: 1, r: 0.84, charge: true, hitAir: false, sfx: 'hog', desc: '突撃チャージ2倍ダメ!!' }
    ];
    const CARD_MAP = Object.fromEntries(CARD_DB.map(c => [c.id, c]));
    const RAR_COL = { N: '#94a3b8', R: '#fb923c', SR: '#c084fc', UR: '#38bdf8' };

    // Persistent 3-slot Deck System (Deck 1: Hog Rush / Deck 2: Golem Beatdown / Deck 3: Spell & Air)
    if (!Array.isArray(r.dopaDecks) || r.dopaDecks.length < 3) {
      r.dopaDecks = [
        ['knight', 'archer', 'hog', 'fireball', 'skarmy', 'zap', 'cannon', 'dragon'],
        ['golem', 'wizard', 'prince', 'dragon', 'skarmy', 'zap', 'arrows', 'knight'],
        ['pekka', 'barrel', 'hog', 'fireball', 'arrows', 'wizard', 'archer', 'zap']
      ];
    }
    if (typeof r.activeDeckIdx !== 'number' || r.activeDeckIdx < 0 || r.activeDeckIdx > 2) r.activeDeckIdx = 0;

    let activeTab = 'battle'; // 'battle' | 'deck'
    let deckEditSlot = 0;
    let rafId = null;
    let running = false;
    let selectedHandSlot = 0;
    let keyAim = null;
    let hand = [];
    let nextQueue = [];
    let elixir = 5.5;
    let enemyElixir = 4.5;
    let timeLeft = 90.0;
    let doubleElixirTriggered = false;
    let bannerMsg = '';
    let bannerTimer = 0;
    let units = [];
    let projectiles = [];
    let fx3d = [];
    let floatNums = [];
    let towers = [];
    let shake = 0;
    let dragState = null; // { slot, card, x, z, valid, moved, pointerId }
    let royale3d = null;
    let postBgmTimer = null;
    let subviewAlive = true;

    const avgElixir = (deckIds) => (deckIds.reduce((acc, id) => acc + (CARD_MAP[id] ? CARD_MAP[id].cost : 3), 0) / deckIds.length).toFixed(1);

    const canDeployAt = (card, x, z) => {
      if (card.spell) return true;
      if (z >= 1.5) return true;
      const eLDead = towers.find(t => t.id === 'eL' && t.hp <= 0);
      const eRDead = towers.find(t => t.id === 'eR' && t.hp <= 0);
      if (eLDead && x < 0 && z >= -5.2) return true;
      if (eRDead && x >= 0 && z >= -5.2) return true;
      return false;
    };

    const resetArena = () => {
      const lvMult = 1 + (r.royaleDeckLevel - 1) * 0.14;
      const eMult = 1 + Math.max(0, (r.royaleTrophies - 1100) / 1400);
      towers = [
        { id: 'eL', side: 'enemy',  x: -5.2, z: -9.2,  hp: Math.round(420 * eMult),  maxHp: Math.round(420 * eMult),  r: 1.5, king: false, awake: true,  cd: 0, flash: 0 },
        { id: 'eR', side: 'enemy',  x:  5.2, z: -9.2,  hp: Math.round(420 * eMult),  maxHp: Math.round(420 * eMult),  r: 1.5, king: false, awake: true,  cd: 0, flash: 0 },
        { id: 'eK', side: 'enemy',  x:  0.0, z: -12.6, hp: Math.round(720 * eMult),  maxHp: Math.round(720 * eMult),  r: 2.0, king: true,  awake: false, cd: 0, flash: 0 },
        { id: 'pL', side: 'player', x: -5.2, z:  9.2,  hp: Math.round(440 * lvMult), maxHp: Math.round(440 * lvMult), r: 1.5, king: false, awake: true,  cd: 0, flash: 0 },
        { id: 'pR', side: 'player', x:  5.2, z:  9.2,  hp: Math.round(440 * lvMult), maxHp: Math.round(440 * lvMult), r: 1.5, king: false, awake: true,  cd: 0, flash: 0 },
        { id: 'pK', side: 'player', x:  0.0, z:  12.6, hp: Math.round(750 * lvMult), maxHp: Math.round(750 * lvMult), r: 2.0, king: true,  awake: false, cd: 0, flash: 0 }
      ];
      units = []; projectiles = []; fx3d = []; floatNums = [];
      elixir = 5.5; enemyElixir = 4.5; timeLeft = 90.0; shake = 0;
      doubleElixirTriggered = false; bannerMsg = ''; bannerTimer = 0; dragState = null; keyAim = null;
      const shuffled = [...r.dopaDecks[r.activeDeckIdx]].sort(() => Math.random() - 0.5);
      hand = shuffled.slice(0, 4);
      nextQueue = shuffled.slice(4, 8);
      selectedHandSlot = 0;
    };

    const spawnParticles = (x, y, z, col, cnt = 10) => {
      for (let i = 0; i < cnt; i++) {
        fx3d.push({
          type: 'particle', x, y, z,
          vx: (Math.random() - 0.5) * 6.5, vy: 2.2 + Math.random() * 4.2, vz: (Math.random() - 0.5) * 6.5,
          col, life: 0.45 + Math.random() * 0.25, maxLife: 0.7
        });
      }
    };

    const spawnUnitEntity = (card, side, x, z, lvMult, overrideKind) => {
      const kind = overrideKind || card.id;
      const isMini = kind === 'golemite';
      const isGob = kind === 'goblin';
      const hp = isMini ? Math.round(180 * lvMult) : isGob ? Math.round(62 * lvMult) : Math.round(card.hp * lvMult);
      const dmg = isMini ? Math.round(18 * lvMult) : isGob ? Math.round(19 * lvMult) : Math.round(card.dmg * lvMult);
      units.push({
        side, kind, x, z, hp, maxHp: hp, dmg,
        spd: isMini ? 2.1 : isGob ? 4.4 : card.spd,
        range: isMini ? 1.3 : isGob ? 1.2 : card.range,
        r: isMini ? 0.65 : isGob ? 0.48 : card.r,
        flying: !!card.flying,
        hitAir: !!card.hitAir,
        towerOnly: !!card.towerOnly,
        riverJump: !!card.riverJump,
        splash: card.splash || 0,
        proj: card.proj || null,
        building: !!card.building,
        splitOnDeath: !!card.splitOnDeath && !isMini,
        charge: !!card.charge,
        chargeTime: 0, charged: false,
        lifeTimer: card.building ? 28.0 : 999,
        yaw: side === 'player' ? Math.PI * 0.5 : -Math.PI * 0.5,
        cd: 0.35, anim: Math.random() * 6, atkAnim: 0, hitFlash: 0, stun: 0, jumpY: 0
      });
    };

    const damageTower = (t, dmg) => {
      if (t.hp <= 0) return;
      t.hp = Math.max(0, t.hp - dmg);
      t.flash = 0.16;
      if (t.king) t.awake = true;
      floatNums.push({ x: t.x, y: 4.5, z: t.z, txt: `-${dmg}`, col: '#fde047', life: 0.75 });
      if (t.hp <= 0) {
        shake = 12;
        fx3d.push({ type: 'boom', x: t.x, z: t.z, r: 3.4, col: [1.0, 0.68, 0.16], life: 0.65, maxLife: 0.65 });
        spawnParticles(t.x, 1.6, t.z, [0.76, 0.72, 0.66], 18);
        if (core.sfx.royaleTowerDown) core.sfx.royaleTowerDown();
        const king = towers.find(k => k.side === t.side && k.king);
        if (king) king.awake = true;
        bannerMsg = t.side === 'enemy' ? '👑 敵タワー破壊!! クラウン獲得!!' : '💥 自陣タワー陥落!!';
        bannerTimer = 1.6;
      }
    };

    const applyAreaDamage = (side, x, z, radius, dmg, stunSec = 0, towerScale = 0.45) => {
      for (const u of units) {
        if (u.side !== side && u.hp > 0 && Math.hypot(u.x - x, u.z - z) <= radius + u.r) {
          u.hp -= dmg; u.hitFlash = 0.2;
          if (stunSec > 0) { u.stun = Math.max(u.stun, stunSec); u.charged = false; u.chargeTime = 0; }
          floatNums.push({ x: u.x, y: u.flying ? 3.8 : 2.0, z: u.z, txt: `-${dmg}`, col: stunSec > 0 ? '#7dd3fc' : '#fde047', life: 0.65 });
        }
      }
      for (const t of towers) {
        if (t.side !== side && t.hp > 0 && Math.hypot(t.x - x, t.z - z) <= radius + t.r) {
          damageTower(t, Math.round(dmg * towerScale));
        }
      }
    };

    const deployCard = (card, side, x, z) => {
      const lvMult = side === 'player'
        ? (1 + (r.royaleDeckLevel - 1) * 0.14)
        : (1 + Math.max(0, (r.royaleTrophies - 1100) / 1450));
      const kingZ = side === 'player' ? 12.2 : -12.2;

      if (card.spell) {
        if (card.spellKind === 'zap') {
          const dmg = Math.round(card.dmg * lvMult);
          shake = 6;
          fx3d.push({ type: 'zap', x, z, r: card.radius, life: 0.38, maxLife: 0.38 });
          if (core.sfx.royaleZap) core.sfx.royaleZap();
          applyAreaDamage(side, x, z, card.radius, dmg, card.stun || 0.9, 0.4);
        } else if (card.spellKind === 'arrows') {
          const dmg = Math.round(card.dmg * lvMult);
          if (core.sfx.royaleArrows) core.sfx.royaleArrows();
          for (let k = 0; k < 12; k++) {
            const ox = x + (Math.random() - 0.5) * card.radius * 1.4;
            const oz = z + (Math.random() - 0.5) * card.radius * 1.4;
            projectiles.push({
              kind: 'arrow', side, sx: ox, sz: oz - (side === 'player' ? -6 : 6),
              tx: ox, tz: oz, x: ox, y: 8.5, z: oz, t: 0, dur: 0.32 + Math.random() * 0.16,
              dmg: k === 0 ? dmg : 0, radius: card.radius, onHit: k === 0 ? 'arrows' : null
            });
          }
        } else if (card.spellKind === 'fireball') {
          const dmg = Math.round(card.dmg * lvMult);
          if (core.sfx.royaleDeploy) core.sfx.royaleDeploy('air');
          projectiles.push({
            kind: 'fireball', side, sx: 0, sz: kingZ, tx: x, tz: z,
            x: 0, y: 3.5, z: kingZ, t: 0, dur: 0.62,
            dmg, radius: card.radius, onHit: 'fireball'
          });
        } else if (card.spellKind === 'barrel') {
          if (core.sfx.royaleDeploy) core.sfx.royaleDeploy('air');
          projectiles.push({
            kind: 'barrel', side, sx: 0, sz: kingZ, tx: x, tz: z,
            x: 0, y: 3.5, z: kingZ, t: 0, dur: 0.72,
            dmg: Math.round(card.dmg * lvMult), radius: card.radius, lvMult, onHit: 'barrel'
          });
        }
        return;
      }

      if (core.sfx.royaleDeploy) core.sfx.royaleDeploy(card.sfx || 'normal');
      fx3d.push({
        type: 'summon', x, z,
        col: side === 'player' ? [0.22, 0.78, 1.0] : [1.0, 0.28, 0.32],
        life: 0.36, maxLife: 0.36
      });
      const cnt = card.count || 1;
      for (let i = 0; i < cnt; i++) {
        const ang = (i / cnt) * Math.PI * 2;
        const spread = cnt > 1 ? (cnt >= 5 ? 1.15 : 0.75) : 0;
        const ux = Math.max(-8.2, Math.min(8.2, x + Math.cos(ang) * spread));
        const uz = Math.max(-13.2, Math.min(13.2, z + Math.sin(ang) * spread));
        spawnUnitEntity(card, side, ux, uz, lvMult);
      }
    };

    rpg.openSubView('⚔️ 『ドパロワ 3D』コロシアム対戦', (body, refreshMeta) => {
      const renderShell = () => {
        body.innerHTML = `
          <!-- 上部タブ＆ステータスバー -->
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <div style="display:flex;gap:4px;">
              <button class="mg-btn ${activeTab === 'battle' ? 'gold' : 'dark'}" id="drTabBattle" aria-pressed="${activeTab === 'battle'}" style="padding:5px 10px;font-size:11px;">⚔️ 3Dバトル</button>
              <button class="mg-btn ${activeTab === 'deck' ? 'cyan' : 'dark'}" id="drTabDeck" aria-pressed="${activeTab === 'deck'}" style="padding:5px 10px;font-size:11px;">🃏 デッキ編成</button>
            </div>
            <div style="font-size:11px;font-weight:900;color:#ffd24c;">🏆 ${r.royaleTrophies} (Lv.${r.royaleDeckLevel})</div>
          </div>

          <!-- バトルビュー -->
          <div id="drBattlePanel" class="pc-split-layout" style="${activeTab === 'battle' ? '' : 'display:none;'}">
            <div class="pc-split-main">
              <!-- フル3D WebGLコロシアム＋投影2D HUDオーバーレイ -->
              <div id="drArenaWrap" style="position:relative;flex:0 0 auto;flex-shrink:0;width:100%;height:300px;min-height:280px;border-radius:12px;overflow:hidden;border:2px solid #fbbf24;background:#0b1322;touch-action:none;">
                <canvas id="royaleCanvas" tabindex="-1" aria-label="出撃位置：矢印で移動、Enterで出撃" width="350" height="310" style="width:100%;height:100%;display:block;cursor:crosshair;"></canvas>
                <canvas id="drHudCanvas" aria-hidden="true" width="350" height="310" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;"></canvas>
                <div id="drDragChip" style="display:none;position:fixed;z-index:9999;pointer-events:none;background:rgba(15,23,42,0.92);border:2px solid #38bdf8;border-radius:10px;padding:4px 8px;font-size:12px;font-weight:900;color:#fff;transform:translate(-50%,-125%);box-shadow:0 8px 20px rgba(0,0,0,0.6);"></div>
              </div>
              <div class="pc-hotkey-bar">
                <span><kbd>1</kbd>-<kbd>4</kbd> 手札選択</span>
                <span><kbd>↑↓←→</kbd> 配置位置　<kbd>Enter</kbd> 出撃</span>
              </div>
            </div>

            <div class="pc-split-side">
              <div style="display:flex;justify-content:space-between;align-items:center;background:#0a1020;border:1px solid #334155;border-radius:8px;padding:6px 10px;font-size:11.5px;font-weight:900;">
                <span style="color:#93c5fd;">デッキ${r.activeDeckIdx + 1} (平均💧${avgElixir(r.dopaDecks[r.activeDeckIdx])})</span>
                <span id="royaleTimer" class="font-arcade" style="color:#7dd3fc;">⏱ 01:30</span>
                <span id="royaleCrown" style="color:#fde047;">👑 0 - 0</span>
              </div>

              <!-- エリクサーバー -->
              <div class="elixir-bar">
                <div class="elixir-fill" id="elixirFill" style="width:55%;"></div>
                <div class="elixir-txt" id="elixirTxt">💧 エリクサー 5.5 / 10</div>
              </div>

              <!-- 手札4枚＋NEXTプレビュー（スワイプ＆クリック＆1-4キー対応！） -->
              <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) 40px;gap:4px;align-items:stretch;" id="royaleHandRow" role="group" aria-label="手札"></div>

              <div class="race-log" id="royaleMsg" role="status" aria-live="polite" style="font-size:10.5px;">手札を選び、アリーナをタップ。または1〜4で選択、矢印で移動、Enterで出撃。</div>

              <div class="mg-row2">
                <button class="mg-btn gold" id="royaleStartBtn" ${running ? 'disabled' : ''}>⚔️ 3D対戦スタート!!</button>
                <button class="mg-btn red" id="royaleGachaBtn">💎 課金ガチャ LvUP (-¥3,000)</button>
              </div>
            </div>
          </div>

          <!-- マルチデッキ編成ビュー (デッキ1〜3 × 8枚 / 全14種カード) -->
          <div id="drDeckPanel" style="display:${activeTab === 'deck' ? 'flex' : 'none'};flex-direction:column;gap:8px;">
            <div class="mg-row3" id="drDeckSlotBtns"></div>
            <div class="mg-card" style="padding:8px;">
              <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:900;margin-bottom:4px;">
                <span style="color:#fde047;" id="drDeckTitle">🃏 現在のデッキ${r.activeDeckIdx + 1} (入替スロットをタップ)</span>
                <span style="color:#f0abfc;" id="drAvgCost">平均コスト 💧${avgElixir(r.dopaDecks[r.activeDeckIdx])}</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;" id="drCurrentDeckGrid"></div>
            </div>
            <div class="mg-card" style="padding:8px;">
              <div style="font-size:11px;font-weight:900;color:#7dd3fc;margin-bottom:5px;">📦 カードコレクション (全14種 — タップで選択枠にセット!)</div>
              <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;" id="drCollectionGrid"></div>
            </div>
          </div>
        `;

        body.querySelector('#drTabBattle').addEventListener('click', () => {
          if (activeTab === 'battle') return;
          activeTab = 'battle'; renderShell();
          body.querySelector('#drTabBattle').focus();
        });
        body.querySelector('#drTabDeck').addEventListener('click', () => {
          if (running) { rpg.showToast('⚔️ バトル中はデッキ変更できません！'); return; }
          if (activeTab === 'deck') return;
          activeTab = 'deck'; renderShell();
          body.querySelector('#drTabDeck').focus();
        });

        if (activeTab === 'deck') {
          renderDeckBuilder();
          return;
        }

        if (royale3d && royale3d.destroy) { royale3d.destroy(); royale3d = null; }
        const cvs = body.querySelector('#royaleCanvas');
        royale3d = (cvs && window.__JUN_3D && window.__JUN_3D.createDopaRoyale3DRenderer)
          ? window.__JUN_3D.createDopaRoyale3DRenderer(cvs) : null;

        cvs.tabIndex = running ? 0 : -1;
        // Keep the same arena coordinates, rules and spending path for every input.
        const moveAim = (dx, dz) => {
          const { x, z } = keyAim || { x: 0, z: 6 };
          keyAim = { x: Math.max(-8, Math.min(8, x + dx)), z: Math.max(-13, Math.min(13, z + dz)) };
          const card = CARD_MAP[hand[selectedHandSlot]];
          const side = keyAim.x < 0 ? '左' : keyAim.x > 0 ? '右' : '中央';
          const line = keyAim.z < 0 ? '敵陣' : keyAim.z > 0 ? '自陣' : '中央線';
          const state = canDeployAt(card, keyAim.x, keyAim.z) ? 'Enterで出撃' : '配置不可';
          body.querySelector('#royaleMsg').textContent =
            `${card.name}｜${side}${Math.abs(keyAim.x) || ''}・${line}${Math.abs(keyAim.z) || ''}｜${state}`;
        };
        cvs.addEventListener('blur', () => { keyAim = null; });
        cvs.addEventListener('keydown', e => {
          if (!running || !royale3d || dragState || e.altKey || e.ctrlKey || e.metaKey) return;
          const step = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
          if (step) {
            e.preventDefault();
            moveAim(...step);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            if (e.repeat) return;
            if (!keyAim) moveAim(0, 0);
            else tryPlayHandSlot(selectedHandSlot, keyAim.x, keyAim.z);
          }
        });
        cvs.addEventListener('pointerdown', (e) => {
          if (!running || !royale3d || dragState) return;
          keyAim = null;
          const rect = cvs.getBoundingClientRect();
          const pt = royale3d.screenToArena((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
          tryPlayHandSlot(selectedHandSlot, pt.x, pt.z);
        });

        body.querySelector('#royaleStartBtn').addEventListener('click', (e) => {
          if (postBgmTimer) { clearTimeout(postBgmTimer); postBgmTimer = null; }
          core.sfx.init(); resetArena(); running = true;
          if (core.sfx.royaleStart) core.sfx.royaleStart();
          if (core.sfx.playSceneBgm) core.sfx.playSceneBgm('royale');
          document.getElementById('royaleStartBtn').disabled = true;
          cvs.tabIndex = 0;
          document.getElementById('royaleMsg').textContent = '手札をスワイプ、または1〜4で選択 → 矢印で移動 → Enterで出撃';
          bannerMsg = '⚔️ BATTLE START!!'; bannerTimer = 1.4;
          renderHand();
          if (!e.detail) body.querySelector('#royaleHandRow button').focus();
        });

        // A virtual click covers native keyboard activation and the hub's 1–4 shortcuts.
        body.querySelector('#royaleHandRow').addEventListener('click', (e) => {
          const button = e.target.closest('button[data-slot]');
          if (!button || e.detail || dragState) return;
          selectedHandSlot = Number(button.dataset.slot);
          renderHand();
          if (running && royale3d) {
            cvs.focus();
            moveAim(0, 0);
          }
        });

        body.querySelector('#royaleGachaBtn').addEventListener('click', () => {
          const cur = core.getSave();
          if (cur.walletYen < 3000) { rpg.showToast('💸 課金する¥3,000すらない…'); return; }
          cur.walletYen -= 3000; r.royaleDeckLevel += 1;
          core.sfx.jackpotFanfare(); core.shiftPsyche(5, 8);
          rpg.addDiary(`『ドパロワ3D』魔の課金ガチャ (-¥3,000 / デッキLv.${r.royaleDeckLevel})`);
          rpg.showToast(`💎 UR排出!! デッキLv.${r.royaleDeckLevel}に強化!!`);
          core.persist(true); refreshMeta(); renderShell();
        });

        renderHand();
      };

      const renderDeckBuilder = () => {
        const slotBar = body.querySelector('#drDeckSlotBtns');
        slotBar.innerHTML = [0, 1, 2].map(idx => `
          <button class="mg-btn ${r.activeDeckIdx === idx ? 'gold' : 'dark'} drSlotPick" aria-pressed="${r.activeDeckIdx === idx}" data-i="${idx}">
            デッキ ${idx + 1} (${avgElixir(r.dopaDecks[idx])})
          </button>
        `).join('');
        slotBar.querySelectorAll('.drSlotPick').forEach(b => b.addEventListener('click', () => {
          r.activeDeckIdx = Number(b.dataset.i);
          deckEditSlot = 0;
          core.persist(false);
          resetArena();
          renderDeckBuilder();
          slotBar.querySelector('[aria-pressed="true"]').focus();
        }));

        const curDeck = r.dopaDecks[r.activeDeckIdx];
        const titleEl = body.querySelector('#drDeckTitle');
        if (titleEl) titleEl.textContent = `🃏 現在のデッキ${r.activeDeckIdx + 1} (入替スロットをタップ)`;
        const avgEl = body.querySelector('#drAvgCost');
        if (avgEl) avgEl.textContent = `平均コスト 💧${avgElixir(curDeck)}`;

        const curGrid = body.querySelector('#drCurrentDeckGrid');
        curGrid.innerHTML = '';
        curDeck.forEach((cid, idx) => {
          const c = CARD_MAP[cid] || CARD_DB[0];
          const btn = document.createElement('button');
          btn.className = 'royale-card' + (deckEditSlot === idx ? ' selected' : '');
          btn.style.minWidth = '0';
          btn.setAttribute('aria-pressed', String(deckEditSlot === idx));
          btn.setAttribute('aria-label', `入替枠${idx + 1}：${c.name}、コスト${c.cost}`);
          btn.style.borderColor = deckEditSlot === idx ? '#fde047' : RAR_COL[c.rar];
          btn.innerHTML = `
            <div style="font-size:17px;">${c.ico}</div>
            <div style="font-size:9.5px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${c.name}</div>
            <div style="color:#f0abfc;font-size:10px;">💧${c.cost}</div>
          `;
          btn.addEventListener('click', () => {
            deckEditSlot = idx;
            renderDeckBuilder();
            curGrid.children[idx].focus();
          });
          curGrid.appendChild(btn);
        });

        const colGrid = body.querySelector('#drCollectionGrid');
        colGrid.innerHTML = '';
        CARD_DB.forEach(c => {
          const inDeck = curDeck.includes(c.id);
          const btn = document.createElement('button');
          btn.className = 'royale-card' + (inDeck ? ' cant' : '');
          btn.style.minWidth = '0';
          btn.dataset.card = c.id;
          btn.setAttribute('aria-label', `${c.name}、コスト${c.cost}、${inDeck ? '編成済み' : '入替可能'}`);
          btn.style.borderColor = RAR_COL[c.rar];
          btn.innerHTML = `
            <div style="font-size:16px;">${c.ico}</div>
            <div style="font-size:9px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${c.name}</div>
            <div style="color:#f0abfc;font-size:9.5px;">💧${c.cost} ${inDeck ? '✓' : ''}</div>
          `;
          btn.title = c.desc;
          btn.addEventListener('click', () => {
            if (inDeck) { rpg.showToast(`「${c.name}」は既にデッキに入っています`); return; }
            curDeck[deckEditSlot] = c.id;
            deckEditSlot = (deckEditSlot + 1) % 8;
            core.sfx.init(); core.sfx.nailClink();
            core.persist(false);
            resetArena();
            renderDeckBuilder();
            colGrid.querySelector(`[data-card="${c.id}"]`).focus();
          });
          colGrid.appendChild(btn);
        });
      };

      const tryPlayHandSlot = (slot, x, z) => {
        if (!running) return false;
        const cid = hand[slot];
        const card = CARD_MAP[cid];
        if (!card) return false;
        const msgEl = document.getElementById('royaleMsg');
        if (elixir < card.cost) {
          if (msgEl) msgEl.textContent = `💧 エリクサー不足！(${card.name}は💧${card.cost}必要)`;
          return false;
        }
        if (!canDeployAt(card, x, z)) {
          if (msgEl) msgEl.textContent = '⚠️ ユニットは自陣（青いラインより手前）に配置！スペルはどこでもOK！';
          return false;
        }
        elixir -= card.cost;
        deployCard(card, 'player', x, z);
        const used = hand[slot];
        hand[slot] = nextQueue.shift();
        nextQueue.push(used);
        if (msgEl) msgEl.textContent = `⚔️ ${card.ico} ${card.name} 出撃!!`;
        renderHand();
        return true;
      };

      const renderHand = () => {
        const wrap = document.getElementById('royaleHandRow');
        if (!wrap) return;
        // Keep button nodes stable across the 160ms elixir refresh and card rotation.
        hand.forEach((cid, slot) => {
          const card = CARD_MAP[cid] || CARD_DB[0];
          const cant = elixir < card.cost;
          const selected = selectedHandSlot === slot;
          const btn = wrap.children[slot] || document.createElement('button');
          const state = `${cid}:${selected}:${cant}`;
          if (btn.dataset.state === state) return;
          btn.dataset.state = state;
          btn.className = 'royale-card' + (selected ? ' selected' : '') + (cant ? ' cant' : '');
          btn.style.borderColor = selected ? '#fde047' : RAR_COL[card.rar];
          btn.setAttribute('aria-pressed', String(selected));
          btn.setAttribute('aria-label', `手札${slot + 1}：${card.name}、コスト${card.cost}${cant ? '、エリクサー不足' : ''}`);
          if (btn.dataset.card !== cid) {
            btn.dataset.card = cid;
            btn.innerHTML = `
              <div style="font-size:17px;line-height:1.1;">${card.ico}</div>
              <div style="font-size:9.5px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${card.name}</div>
              <div style="color:#f0abfc;font-size:10px;font-weight:900;">💧${card.cost}</div>
            `;
          }
          if (btn.parentNode) return;
          btn.dataset.slot = slot;
          btn.style.touchAction = 'none';
          btn.style.minWidth = '0';
          btn.addEventListener('pointerdown', (e) => {
            if (dragState || e.button !== 0) return;
            const card = CARD_MAP[hand[slot]] || CARD_DB[0];
            keyAim = null;
            selectedHandSlot = slot;
            renderHand();
            if (!running) return;
            e.preventDefault();
            btn.setPointerCapture(e.pointerId);
            const startX = e.clientX, startY = e.clientY;
            dragState = { slot, card, x: 0, z: 6, valid: true, moved: false, pointerId: e.pointerId, startX, startY };
            const chip = document.getElementById('drDragChip');
            const onMove = (ev) => {
              if (!dragState || ev.pointerId !== dragState.pointerId) return;
              if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) dragState.moved = true;
              const cvs = document.getElementById('royaleCanvas');
              if (!cvs || !royale3d) return;
              const rect = cvs.getBoundingClientRect();
              const overArena = ev.clientX >= rect.left - 12 && ev.clientX <= rect.right + 12 && ev.clientY >= rect.top - 12 && ev.clientY <= rect.bottom + 12;
              if (dragState.moved && chip) {
                chip.style.display = 'block';
                chip.style.left = ev.clientX + 'px';
                chip.style.top = ev.clientY + 'px';
                chip.textContent = `${card.ico} ${card.name} 💧${card.cost}`;
              }
              if (overArena) {
                const pt = royale3d.screenToArena((ev.clientX - rect.left) / rect.width, (ev.clientY - rect.top) / rect.height);
                dragState.x = pt.x; dragState.z = pt.z;
                dragState.valid = elixir >= card.cost && canDeployAt(card, pt.x, pt.z);
                dragState.overArena = true;
              } else {
                dragState.overArena = false;
              }
            };
            const onUp = (ev) => {
              if (ev.pointerId !== e.pointerId) return;
              btn.removeEventListener('pointermove', onMove);
              btn.removeEventListener('pointerup', onUp);
              btn.removeEventListener('pointercancel', onUp);
              btn.removeEventListener('lostpointercapture', onUp);
              if (chip) chip.style.display = 'none';
              if (!dragState || ev.pointerId !== dragState.pointerId) return;
              const ds = dragState; dragState = null;
              if (ev.type === 'pointerup' && ds.moved && ds.overArena) {
                tryPlayHandSlot(ds.slot, ds.x, ds.z);
              } else {
                renderHand();
              }
            };
            btn.addEventListener('pointermove', onMove);
            btn.addEventListener('pointerup', onUp);
            btn.addEventListener('pointercancel', onUp);
            btn.addEventListener('lostpointercapture', onUp);
          });
          wrap.appendChild(btn);
        });

        const nextCard = CARD_MAP[nextQueue[0]] || CARD_DB[0];
        const nextBox = wrap.children[hand.length] || document.createElement('div');
        if (nextBox.dataset.card === nextCard.id) return;
        nextBox.dataset.card = nextCard.id;
        nextBox.setAttribute('role', 'img');
        nextBox.setAttribute('aria-label', `次の手札：${nextCard.name}、コスト${nextCard.cost}`);
        nextBox.style.cssText = 'background:rgba(15,23,42,0.85);border:1px solid #475569;border-radius:9px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px;font-size:9px;color:#94a3b8;font-weight:900;';
        nextBox.innerHTML = `<div style="font-size:8px;">NEXT</div><div style="font-size:15px;">${nextCard.ico}</div><div style="color:#f0abfc;">💧${nextCard.cost}</div>`;
        if (!nextBox.parentNode) wrap.appendChild(nextBox);
      };

      const finishMatch = () => {
        running = false; dragState = null; keyAim = null;
        body.querySelector('#royaleCanvas').tabIndex = -1;
        body.querySelector('#drDragChip').style.display = 'none';
        if (postBgmTimer) { clearTimeout(postBgmTimer); postBgmTimer = null; }
        if (core.sfx.stopSceneBgm) core.sfx.stopSceneBgm();
        const pCrowns = towers.filter(t => t.side === 'enemy' && t.hp <= 0).length;
        const eCrowns = towers.filter(t => t.side === 'player' && t.hp <= 0).length;
        const eKingDead = towers.find(t => t.id === 'eK').hp <= 0;
        const pKingDead = towers.find(t => t.id === 'pK').hp <= 0;
        const win = eKingDead || (!pKingDead && pCrowns > eCrowns);
        const draw = !eKingDead && !pKingDead && pCrowns === eCrowns;
        const msgEl = document.getElementById('royaleMsg');
        if (win) {
          r.royaleTrophies += 30; r.royaleWins += 1;
          core.shiftPsyche(16, -5);
          if (core.sfx.royaleVictory) core.sfx.royaleVictory(); else core.sfx.jackpotFanfare();
          postBgmTimer = setTimeout(() => {
            if (subviewAlive && !running && core.sfx.playSceneBgm) core.sfx.playSceneBgm('royale_victory');
          }, 1350);
          bannerMsg = `🏆 VICTORY!! ${pCrowns} - ${eCrowns}`; bannerTimer = 3.0;
          if (msgEl) msgEl.textContent = `🏆 勝利!! (${pCrowns}-${eCrowns}) トロフィー+30 (計${r.royaleTrophies})!!`;
          rpg.addDiary(`『ドパロワ3D』ランクマ勝利!! 🏆${r.royaleTrophies} (正気+16%)`);
          rpg.showToast('🏆 ドパロワ3D 勝利!! トロフィー+30!!');
        } else if (draw) {
          core.shiftPsyche(4, 0);
          bannerMsg = `🤝 DRAW ${pCrowns} - ${eCrowns}`; bannerTimer = 2.5;
          if (msgEl) msgEl.textContent = `🤝 ドロー (${pCrowns}-${eCrowns}) 激戦だった…`;
        } else {
          r.royaleTrophies = Math.max(0, r.royaleTrophies - 24); r.royaleLosses += 1;
          core.shiftPsyche(-12, 6);
          if (core.sfx.royaleDefeat) core.sfx.royaleDefeat(); else core.sfx.puchun();
          postBgmTimer = setTimeout(() => {
            if (subviewAlive && !running && core.sfx.playSceneBgm) core.sfx.playSceneBgm('royale_defeat');
          }, 1550);
          bannerMsg = `💢 DEFEAT… ${pCrowns} - ${eCrowns}`; bannerTimer = 3.0;
          if (msgEl) msgEl.textContent = `💢 敗北 (${pCrowns}-${eCrowns})… 煽りスタンプに発狂!! (正気-12%)`;
          rpg.addDiary('『ドパロワ3D』敗北で台パン発狂 (正気-12%)');
          rpg.showToast('💢 煽りスタンプ食らって台パン!! 正気-12%');
        }
        r.hp = rpg.clampHp(r.hp - 10);
        const sb = document.getElementById('royaleStartBtn');
        if (sb) sb.disabled = false;
        rpg.advanceTimeSlot(1);
        refreshMeta();
      };

      const drawHudOverlay = () => {
        const hudCvs = document.getElementById('drHudCanvas');
        if (!hudCvs || !royale3d) return;
        const rect = hudCvs.getBoundingClientRect();
        const cw = Math.max(300, Math.round(rect.width || 350));
        const ch = Math.max(240, Math.round(rect.height || 310));
        if (hudCvs.width !== cw || hudCvs.height !== ch) { hudCvs.width = cw; hudCvs.height = ch; }
        const hc = hudCvs.getContext('2d');
        hc.clearRect(0, 0, cw, ch);

        for (const t of towers) {
          if (t.hp <= 0) continue;
          const pt = royale3d.project(t.x, t.king ? 5.2 : 4.2, t.z, cw, ch);
          if (!pt) continue;
          const bw = t.king ? 46 : 36;
          hc.fillStyle = 'rgba(0,0,0,0.72)';
          hc.fillRect(pt.x - bw / 2 - 1, pt.y - 5, bw + 2, 7);
          hc.fillStyle = t.side === 'player' ? '#38bdf8' : '#f43f5e';
          hc.fillRect(pt.x - bw / 2, pt.y - 4, bw * Math.max(0, t.hp / t.maxHp), 5);
          hc.fillStyle = '#fff'; hc.font = '900 8.5px sans-serif'; hc.textAlign = 'center';
          hc.fillText(`${Math.ceil(t.hp)}`, pt.x, pt.y - 7);
        }

        for (const u of units) {
          if (u.hp <= 0) continue;
          if (u.hp >= u.maxHp && u.maxHp < 200) continue;
          const pt = royale3d.project(u.x, (u.flying ? 3.8 : 2.3) + (u.jumpY || 0), u.z, cw, ch);
          if (!pt) continue;
          const bw = u.maxHp >= 500 ? 28 : 20;
          hc.fillStyle = 'rgba(0,0,0,0.68)';
          hc.fillRect(pt.x - bw / 2 - 1, pt.y - 3, bw + 2, 5);
          hc.fillStyle = u.side === 'player' ? '#60a5fa' : '#fb7185';
          hc.fillRect(pt.x - bw / 2, pt.y - 2, bw * Math.max(0, u.hp / u.maxHp), 3);
        }

        for (const fn of floatNums) {
          const pt = royale3d.project(fn.x, fn.y, fn.z, cw, ch);
          if (!pt) continue;
          hc.save(); hc.globalAlpha = Math.min(1, fn.life * 2);
          hc.font = '900 12px sans-serif'; hc.textAlign = 'center';
          hc.strokeStyle = '#000'; hc.lineWidth = 3; hc.strokeText(fn.txt, pt.x, pt.y);
          hc.fillStyle = fn.col; hc.fillText(fn.txt, pt.x, pt.y);
          hc.restore();
        }

        if (running && keyAim) {
          const pt = royale3d.project(keyAim.x, 0, keyAim.z, cw, ch);
          if (pt) {
            const card = CARD_MAP[hand[selectedHandSlot]];
            const valid = elixir >= card.cost && canDeployAt(card, keyAim.x, keyAim.z);
            hc.save();
            hc.fillStyle = 'rgba(0,0,0,0.8)';
            hc.strokeStyle = valid ? '#fde047' : '#fb7185';
            hc.lineWidth = 2;
            hc.beginPath(); hc.arc(pt.x, pt.y, 11, 0, 2 * Math.PI); hc.fill(); hc.stroke();
            hc.fillStyle = '#fff'; hc.font = 'bold 16px sans-serif'; hc.textAlign = 'center';
            hc.fillText(valid ? '+' : '×', pt.x, pt.y + 5);
            hc.restore();
          }
        }

        if (bannerTimer > 0 && bannerMsg) {
          hc.save();
          hc.globalAlpha = Math.min(1, bannerTimer * 1.4);
          hc.fillStyle = 'rgba(8, 12, 26, 0.78)';
          hc.fillRect(24, ch * 0.42 - 18, cw - 48, 36);
          hc.strokeStyle = '#fde047'; hc.lineWidth = 2;
          hc.strokeRect(24, ch * 0.42 - 18, cw - 48, 36);
          hc.fillStyle = '#fde047'; hc.font = '900 15px sans-serif'; hc.textAlign = 'center';
          hc.fillText(bannerMsg, cw / 2, ch * 0.42 + 6);
          hc.restore();
        }
      };

      let lastNow = performance.now();
      let handSyncAcc = 0;
      const tickRoyale = (now) => {
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        if (shake > 0) shake = Math.max(0, shake - dt * 18);
        if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);

        if (running) {
          timeLeft = Math.max(0, timeLeft - dt);
          const doubleElixir = timeLeft <= 30;
          if (doubleElixir && !doubleElixirTriggered) {
            doubleElixirTriggered = true;
            bannerMsg = '⚡ 2x ELIXIR TIME!! ⚡'; bannerTimer = 2.2;
            if (core.sfx.royaleDoubleElixir) core.sfx.royaleDoubleElixir();
            if (core.sfx.playSceneBgm) core.sfx.playSceneBgm('royale_overtime');
          }
          const rate = doubleElixir ? 1.25 : 0.68;
          elixir = Math.min(10, elixir + rate * dt);
          enemyElixir = Math.min(10, enemyElixir + rate * 0.94 * dt);

          if (enemyElixir >= 4.0 && Math.random() < (doubleElixir ? 0.055 : 0.032)) {
            const pSwarm = units.filter(u => u.side === 'player' && u.hp < 90);
            let pick;
            if (pSwarm.length >= 3 && enemyElixir >= 3) pick = CARD_MAP.arrows;
            else {
              const aiPool = ['knight', 'archer', 'hog', 'dragon', 'skarmy', 'wizard', 'prince', 'pekka', 'fireball'];
              pick = CARD_MAP[aiPool[Math.floor(Math.random() * aiPool.length)]];
            }
            if (pick && enemyElixir >= pick.cost) {
              enemyElixir -= pick.cost;
              if (pick.spell) {
                const target = pSwarm[0] || units.find(u => u.side === 'player') || towers.find(t => t.side === 'player' && t.hp > 0);
                if (target) deployCard(pick, 'enemy', target.x, target.z);
              } else {
                const laneX = Math.random() < 0.5 ? -5.2 : 5.2;
                deployCard(pick, 'enemy', laneX + (Math.random() - 0.5) * 1.4, -7.2);
              }
            }
          }

          for (const t of towers) {
            if (t.flash > 0) t.flash -= dt;
            if (t.hp <= 0 || !t.awake) continue;
            if (t.cd > 0) { t.cd -= dt; continue; }
            const target = units.find(u => u.side !== t.side && u.hp > 0 && Math.hypot(u.x - t.x, u.z - t.z) <= 7.8);
            if (target) {
              t.cd = t.king ? 0.95 : 0.78;
              const dmg = t.king ? 26 : 20;
              projectiles.push({
                kind: 'arrow', side: t.side, sx: t.x, sz: t.z, tx: target.x, tz: target.z,
                x: t.x, y: t.king ? 4.4 : 3.5, z: t.z, t: 0, dur: 0.22,
                targetUnit: target, dmg
              });
            }
          }

          for (const u of units) {
            if (u.hp <= 0) continue;
            u.anim += dt;
            if (u.hitFlash > 0) u.hitFlash -= dt;
            if (u.atkAnim > 0) u.atkAnim -= dt;
            if (u.building) {
              u.lifeTimer -= dt;
              if (u.lifeTimer <= 0) { u.hp = 0; continue; }
            }
            if (u.stun > 0) { u.stun -= dt; continue; }
            if (u.cd > 0) u.cd -= dt;

            let best = null, bestD = 9999;
            if (!u.towerOnly) {
              for (const o of units) {
                if (o.side === u.side || o.hp <= 0) continue;
                if (o.flying && !u.hitAir) continue;
                const d = Math.hypot(o.x - u.x, o.z - u.z);
                if (d < 6.8 && d < bestD) { best = o; bestD = d; }
              }
            }
            if (!best) {
              for (const t of towers) {
                if (t.side === u.side || t.hp <= 0) continue;
                const d = Math.hypot(t.x - u.x, t.z - u.z);
                if (d < bestD) { best = t; bestD = d; }
              }
            }

            if (best) {
              const hitDist = u.range + (best.r || 0.7);
              u.yaw = Math.atan2(-(best.z - u.z), best.x - u.x);
              if (bestD <= hitDist) {
                if (u.cd <= 0) {
                  const hitDmg = u.charged ? u.dmg * 2 : u.dmg;
                  u.charged = false; u.chargeTime = 0;
                  u.cd = u.kind === 'pekka' ? 1.45 : u.kind === 'golem' ? 1.8 : 0.92;
                  u.atkAnim = 0.25;
                  if (u.proj) {
                    projectiles.push({
                      kind: u.proj, side: u.side, sx: u.x, sz: u.z, tx: best.x, tz: best.z,
                      x: u.x, y: u.flying ? 2.6 : 1.3, z: u.z, t: 0, dur: 0.24,
                      targetUnit: best.king === undefined ? best : null,
                      targetTower: best.king !== undefined ? best : null,
                      dmg: hitDmg, splash: u.splash || 0
                    });
                  } else {
                    if (best.king !== undefined) damageTower(best, hitDmg);
                    else {
                      best.hp -= hitDmg; best.hitFlash = 0.16;
                      floatNums.push({ x: best.x, y: 2.0, z: best.z, txt: `-${hitDmg}`, col: '#fff', life: 0.55 });
                    }
                    if (core.sfx.royaleHit) core.sfx.royaleHit(u.kind === 'pekka' || u.kind === 'prince');
                    if (u.kind === 'pekka') shake = Math.max(shake, 4);
                  }
                }
              } else if (u.spd > 0) {
                let tx = best.x, tz = best.z;
                const crossRiver = (u.z > 1.35 && best.z < -1.35) || (u.z < -1.35 && best.z > 1.35);
                if (crossRiver && !u.flying && !u.riverJump) {
                  tx = u.x < 0 ? -5.2 : 5.2; tz = 0;
                }
                if (u.charge) {
                  u.chargeTime += dt;
                  if (u.chargeTime > 2.2) u.charged = true;
                }
                const moveSpd = u.charged ? u.spd * 1.45 : u.spd;
                const ang = Math.atan2(tz - u.z, tx - u.x);
                u.yaw = Math.atan2(-(tz - u.z), tx - u.x);
                u.x += Math.cos(ang) * moveSpd * dt;
                u.z += Math.sin(ang) * moveSpd * dt;
                u.jumpY = (u.riverJump && Math.abs(u.z) < 1.6) ? Math.cos((u.z / 1.6) * Math.PI * 0.5) * 2.4 : 0;
              }
            }
          }

          const lvPlayer = 1 + (r.royaleDeckLevel - 1) * 0.14;
          const lvEnemy = 1 + Math.max(0, (r.royaleTrophies - 1100) / 1450);
          const deadList = units.filter(u => u.hp <= 0);
          for (const d of deadList) {
            spawnParticles(d.x, d.flying ? 2.4 : 0.9, d.z, [0.88, 0.35, 0.98], 7);
            if (d.splitOnDeath) {
              shake = Math.max(shake, 6);
              fx3d.push({ type: 'boom', x: d.x, z: d.z, r: 2.2, col: [0.82, 0.32, 0.98], life: 0.45, maxLife: 0.45 });
              applyAreaDamage(d.side, d.x, d.z, 2.2, 48, 0, 0.5);
              const lm = d.side === 'player' ? lvPlayer : lvEnemy;
              spawnUnitEntity(CARD_MAP.golem, d.side, d.x - 0.8, d.z, lm, 'golemite');
              spawnUnitEntity(CARD_MAP.golem, d.side, d.x + 0.8, d.z, lm, 'golemite');
            }
          }
          units = units.filter(u => u.hp > 0);

          for (let i = projectiles.length - 1; i >= 0; i--) {
            const pr = projectiles[i];
            pr.t += dt / pr.dur;
            const p = Math.min(1, pr.t);
            pr.x = pr.sx + (pr.tx - pr.sx) * p;
            pr.z = pr.sz + (pr.tz - pr.sz) * p;
            const arcH = pr.kind === 'fireball' || pr.kind === 'barrel' ? 7.5 : 1.6;
            pr.y = (pr.kind === 'arrow' && pr.onHit === 'arrows')
              ? 8.5 * (1 - p) + 0.2
              : 1.4 * (1 - p) + 0.4 * p + Math.sin(p * Math.PI) * arcH;
            pr.yaw = Math.atan2(-(pr.tz - pr.sz), pr.tx - pr.sx);

            if (pr.t >= 1) {
              if (pr.onHit === 'fireball') {
                shake = 10;
                fx3d.push({ type: 'boom', x: pr.tx, z: pr.tz, r: pr.radius, col: [1.0, 0.42, 0.08], life: 0.55, maxLife: 0.55 });
                spawnParticles(pr.tx, 0.8, pr.tz, [1.0, 0.52, 0.12], 16);
                if (core.sfx.royaleFireball) core.sfx.royaleFireball();
                applyAreaDamage(pr.side, pr.tx, pr.tz, pr.radius, pr.dmg, 0, 0.42);
              } else if (pr.onHit === 'arrows') {
                fx3d.push({ type: 'boom', x: pr.tx, z: pr.tz, r: pr.radius * 0.7, col: [0.98, 0.88, 0.45], life: 0.35, maxLife: 0.35 });
                applyAreaDamage(pr.side, pr.tx, pr.tz, pr.radius, pr.dmg, 0, 0.35);
              } else if (pr.onHit === 'barrel') {
                shake = 5;
                spawnParticles(pr.tx, 0.6, pr.tz, [0.58, 0.36, 0.16], 10);
                if (core.sfx.royaleDeploy) core.sfx.royaleDeploy('swarm');
                for (let g = 0; g < 3; g++) {
                  const a = (g / 3) * Math.PI * 2;
                  spawnUnitEntity(CARD_MAP.knight, pr.side, pr.tx + Math.cos(a) * 1.1, pr.tz + Math.sin(a) * 1.1, pr.lvMult || 1, 'goblin');
                }
              } else if (pr.splash > 0) {
                fx3d.push({ type: 'boom', x: pr.tx, z: pr.tz, r: pr.splash, col: [1.0, 0.50, 0.14], life: 0.25, maxLife: 0.25 });
                applyAreaDamage(pr.side, pr.tx, pr.tz, pr.splash, pr.dmg, 0, 1.0);
              } else if (pr.targetTower && pr.targetTower.hp > 0) {
                damageTower(pr.targetTower, pr.dmg);
              } else if (pr.targetUnit && pr.targetUnit.hp > 0) {
                pr.targetUnit.hp -= pr.dmg; pr.targetUnit.hitFlash = 0.14;
              }
              projectiles.splice(i, 1);
            }
          }

          for (const fx of fx3d) {
            fx.life -= dt;
            if (fx.type === 'particle') { fx.x += fx.vx * dt; fx.y += fx.vy * dt; fx.z += fx.vz * dt; fx.vy -= 12 * dt; }
          }
          fx3d = fx3d.filter(fx => fx.life > 0);
          for (const fn of floatNums) { fn.y += 1.6 * dt; fn.life -= dt; }
          floatNums = floatNums.filter(fn => fn.life > 0);

          const sec = Math.ceil(timeLeft);
          const tEl = document.getElementById('royaleTimer');
          if (tEl) {
            tEl.textContent = `${doubleElixir ? '⚡2x ' : '⏱ '}0${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
            tEl.style.color = doubleElixir ? '#fde047' : '#7dd3fc';
          }
          const pC = towers.filter(t => t.side === 'enemy' && t.hp <= 0).length;
          const eC = towers.filter(t => t.side === 'player' && t.hp <= 0).length;
          const cEl = document.getElementById('royaleCrown');
          if (cEl) cEl.textContent = `👑 ${pC} - ${eC}`;
          const ef = document.getElementById('elixirFill');
          const et = document.getElementById('elixirTxt');
          if (ef) ef.style.width = `${(elixir / 10) * 100}%`;
          if (et) et.textContent = `${doubleElixir ? '⚡2x ' : '💧 '}エリクサー ${elixir.toFixed(1)} / 10`;

          handSyncAcc += dt;
          if (handSyncAcc >= 0.16 && !dragState) { handSyncAcc = 0; renderHand(); }

          if (timeLeft <= 0 || towers.find(t => t.id === 'eK').hp <= 0 || towers.find(t => t.id === 'pK').hp <= 0) finishMatch();
        }

        if (activeTab === 'battle' && royale3d) {
          royale3d.render({
            towers, units, projectiles, fx3d, shake,
            doubleElixir: running && timeLeft <= 30,
            dragPreview: (dragState && dragState.moved && dragState.overArena) ? {
              x: dragState.x, z: dragState.z, spell: !!dragState.card.spell,
              radius: dragState.card.radius || 1.25, valid: dragState.valid
            } : null
          });
          drawHudOverlay();
        }
        rafId = requestAnimationFrame(tickRoyale);
      };

      resetArena();
      renderShell();
      rafId = requestAnimationFrame(tickRoyale);
    }, () => {
      subviewAlive = false;
      if (postBgmTimer) { clearTimeout(postBgmTimer); postBgmTimer = null; }
      if (rafId) cancelAnimationFrame(rafId);
      if (royale3d && royale3d.destroy) { royale3d.destroy(); royale3d = null; }
      const chip = document.getElementById('drDragChip');
      if (chip) chip.style.display = 'none';
    });
  }

  // =========================================================
  // 2. 🛒 スーパー『ハローズ』バイト体験シミュレーター (4種のスーパーあるあるシフト!)
  //    ① 🏷️ 半額シール攻防戦 (おばちゃん包囲網との心理戦!)
  //    ② 📠 ピッ！爆速レジ打ち＆袋・ポイントカードあるある
  //    ③ 📦 棚の前出し(フェイスアップ)＆期限切れ撤去
  //    ④ 📢 スーパーあるある4連発 (売場案内・タイムセール・店長巡回・カート回収)
  // =========================================================
  function openHalowsShift(department, marketStation) {
    const { core, rpg } = getCtx();
    const s = core.getSave();
    const r = rpg.ensureRpgState(s);
    const isNight = r.timeSlot >= 3;

    const MODES = [
      { id: 'seal',   ico: '🏷️', name: '半額シール攻防', sub: 'おばちゃんのスキを突け!' },
      { id: 'regi',   ico: '📠', name: 'レジ＆袋あるある', sub: 'ピッ！＋袋＆ポイント対応' },
      { id: 'shelf',  ico: '📦', name: '前出し＆期限チェック', sub: '棚を綺麗に＆💀廃棄!' },
      { id: 'aruaru', ico: '📢', name: 'あるある4連発', sub: '売場案内・呼び込み・巡回' }
    ];

    let mode = MODES.some(m => m.id === department) ? department : 'seal';
    let active = false;
    let workBackdrop = null;
    let timeLeft = 35.0;
    let fever = false;
    let actionCd = 0;
    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    let miss = 0;
    let shake = 0;
    let rafId = null;
    let particles = [];
    let stamps = [];

    // --- Mode 1: 半額シール攻防戦 State ---
    const BENTOS = [
      { ico: '🍱', name: '唐揚げ弁当', price: 498 },
      { ico: '🍣', name: '特上握り',   price: 698 },
      { ico: '🍤', name: '大エビ天丼', price: 548 },
      { ico: '🥩', name: 'ロースカツ', price: 458 },
      { ico: '🍝', name: 'ナポリタン', price: 398 }
    ];
    let sealTrays = [];
    let oba = { state: 'away', timer: 1.8, x: 180, moodTxt: '「他の棚も見てこよ〜♪」', anger: 0 };

    // --- Mode 2: レジ＆袋あるある State ---
    const REGI_ITEMS = [
      { ico: '🍙', name: 'ツナマヨ', price: 118 },
      { ico: '🥛', name: '特売牛乳', price: 198 },
      { ico: '🥚', name: 'たまご10個', price: 248, fragile: true },
      { ico: '🍖', name: '豚バラ肉', price: 398 },
      { ico: '🍺', name: 'ストロング', price: 158 },
      { ico: '🥬', name: 'キャベツ', price: 148 }
    ];
    const REGI_PROMPTS = [
      { q: '👵「マイバッグあるから袋いらないわよ！」', ok: 'nobag', a: '🛍️ 袋なし (+スマイル)', b: '🛍️ 大袋を追加' },
      { q: '👨「レジ袋、大サイズ1枚お願いします！」', ok: 'bag', a: '🛍️ 袋なし', b: '🛍️ 大袋1枚 (+¥5)' },
      { q: '👩「あ〜！ハローズカード忘れちゃった！」', ok: 'smile', a: '😊 次回お持ち下さい!', b: '💢 じゃあ無理です' },
      { q: '👴「卵パック割れないように頼むよ〜」', ok: 'gentle', a: '🤲 そっと一番上へ!', b: '💥 ポイッと投げる' }
    ];
    let regiItem = null;
    let regiX = -30;
    let regiPrompt = null;
    let regiPromptTimer = 0;

    // --- Mode 3: 棚の前出し＆期限チェック State ---
    const SHELF_ICONS = ['🥛', '🧃', '🍜', '🥫', '🍞', '🍦', '🧋', '🧀'];
    let shelfCells = [];

    // --- Mode 4: スーパーあるある4連発 State ---
    const ARUARU_Q = [
      { kind: 'quiz', title: '👵「あの〜、みりんって何番通路？」', ans: 0, opts: ['🧂 調味料コーナー', '🥬 青果コーナー', '🧻 日用品コーナー'] },
      { kind: 'quiz', title: '👨「もやし38円のやつどこにあんの？」', ans: 1, opts: ['🐟 鮮魚コーナー', '🥬 青果・野菜売場', '🍱 惣菜コーナー'] },
      { kind: 'quiz', title: '👩「トイレットペーパー売り切れ!?」', ans: 2, opts: ['🥩 精肉コーナー', '🍰 パン・菓子売場', '🧻 日用品＆バック確認!'] },
      { kind: 'mash', title: '📢 タイムセールだ!!「いらっしゃいませー!!」連打!', goal: 5, cur: 0, btn: '📢 いらっしゃいませー!! (連打!)' },
      { kind: 'mash', title: '🛒 駐車場の放置カートを5台回収しろ!!', goal: 5, cur: 0, btn: '🛒 カートをガチャンと回収!!' },
      { kind: 'quiz', title: '👨‍🍳 店長が巡回に来た!! 順ちゃんどうする!?', ans: 0, opts: ['✨ さりげなく棚を整頓!', '📱 スマホでパチンコ動画', '💤 ダンボール陰で昼寝'] }
    ];
    let curAruaru = null;

    rpg.openSubView(isNight ? '🛒 ハローズ夜勤 (1.35倍)' : '🛒 スーパー『ハローズ』バイト体験', (body, refreshMeta) => {
      const rankName = rpg.HALOWS_RANKS[Math.min(4, r.halowsRank - 1)];

      const spawnBurst = (x, y, col, cnt = 14) => {
        for (let i = 0; i < cnt; i++) {
          const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 130;
          particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 35, col, life: 0.45, sz: 2.5 + Math.random() * 3 });
        }
      };

      const addHit = (pts, txt, x, y, col = '#fde047') => {
        combo += 1; if (combo > maxCombo) maxCombo = combo;
        if (combo >= 8 && !fever) {
          fever = true;
          stamps.push({ x: 180, y: 58, txt: '🔥 FEVER!! スコア2倍!!', col: '#ff9500', life: 1.4 });
          if (core.sfx.jackpotFanfare) core.sfx.jackpotFanfare();
        }
        score += (pts + (combo >= 5 ? 1 : 0)) * (fever ? 2 : 1);
        playComboScale(core.sfx, combo);
        spawnBurst(x, y, col, 14);
        stamps.push({ x, y, txt, col, life: 0.85 });
      };

      const addMistake = (txt, x, y) => {
        miss += 1; combo = 0; fever = false; shake = 7;
        core.sfx.puchun();
        spawnBurst(x, y, '#ef4444', 10);
        stamps.push({ x, y, txt, col: '#ff4d6d', life: 0.9 });
      };

      const refillSealTrays = () => {
        sealTrays = [0, 1, 2].map(i => {
          const b = BENTOS[Math.floor(Math.random() * BENTOS.length)];
          return { ...b, x: 64 + i * 116, y: 82, stage: 0 }; // 0:定価 -> 1:20%OFF -> 2:半額50%OFF!
        });
      };

      const refillShelf = () => {
        shelfCells = Array.from({ length: 6 }, () => {
          const rVal = Math.random();
          return {
            ico: SHELF_ICONS[Math.floor(Math.random() * SHELF_ICONS.length)],
            state: rVal < 0.28 ? 'expired' : 'back' // 'back' (前出し) | 'expired' (廃棄) | 'done'
          };
        });
      };

      const nextAruaru = () => {
        const q = ARUARU_Q[Math.floor(Math.random() * ARUARU_Q.length)];
        curAruaru = { ...q, cur: 0 };
        renderControls();
      };

      const finishShift = () => {
        active = false;
        const scorePay = score * 180, comboPay = maxCombo * 90;
        const rankPay = (r.halowsRank - 1) * 500, missCut = miss * 100;
        const basePay = 5200 + scorePay + comboPay + rankPay - missCut;
        const pay = Math.max(4500, Math.round(basePay * (isNight ? 1.35 : 1.0)));
        const grade = score >= 26 ? 'S' : score >= 17 ? 'A' : score >= 10 ? 'B' : 'C';

        const cur = core.getSave();
        cur.walletYen += pay;
        r.halowsShifts += 1;
        r.halowsScoreSum += score;
        if (r.halowsShifts >= 10 && r.halowsRank < 5) r.halowsRank = 5;
        else if (r.halowsShifts >= 6 && r.halowsRank < 4) r.halowsRank = 4;
        else if (r.halowsShifts >= 4 && r.halowsRank < 3) r.halowsRank = 3;
        else if (r.halowsShifts >= 2 && r.halowsRank < 2) r.halowsRank = 2;

        r.hp = rpg.clampHp(r.hp - 18);
        const commuGain = grade === 'S' ? 5 : grade === 'A' ? 4 : 3;
        const socGain = grade === 'S' ? 6 : grade === 'A' ? 5 : 3;
        rpg.shiftSocialStats(commuGain, socGain);
        let bentoNote = '';
        if (grade === 'S' || grade === 'A') {
          r.momFoodDays = Math.max(r.momFoodDays || 0, 1);
          bentoNote = ' ＋ 🍱半額余り弁当GET(明日食費¥0)!';
        }
        core.shiftPsyche(grade === 'S' ? 10 : 2, -6);
        if (core.sfx.halowsRegister) core.sfx.halowsRegister(); else core.sfx.jackpotFanfare();
        core.persist(true);

        const modeName = (MODES.find(m => m.id === mode) || MODES[0]).name;
        const logEl = document.getElementById('hLog');
        if (logEl) logEl.textContent = `💵 評価【${grade}】給料 +¥${pay.toLocaleString()} (基本¥5,200+スコア¥${scorePay.toLocaleString()}+コンボ¥${comboPay.toLocaleString()}${rankPay ? `+ランク¥${rankPay.toLocaleString()}` : ''}${missCut ? `-ミス¥${missCut.toLocaleString()}` : ''}${isNight ? ' ×夜勤1.35' : ''} / コミュ+${commuGain})${bentoNote}`;
        rpg.addDiary(`ハローズ『${modeName}』(評価${grade} / +¥${pay.toLocaleString()} / コミュ+${commuGain})`);
        rpg.showToast(`🛒 評価【${grade}】+¥${pay.toLocaleString()}!!${bentoNote}`);
        rpg.advanceTimeSlot(1);
        refreshMeta();
        renderControls();
      };

      const renderShell = () => {
        workBackdrop = window.__JUN_MARKET?.shiftView?.(mode, isNight) || null;
        body.innerHTML = `
          ${marketStation != null && window.__JUN_MARKET ? '<button type="button" class="mg-btn dark" id="hMarketBack">← 売場に戻る</button>' : ''}
          <!-- 4種のバイト体験モード切替タブ -->
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;" id="hModeTabs">
            ${MODES.map(m => `
              <button class="mg-btn ${mode === m.id ? 'gold' : 'dark'} hModeBtn" aria-pressed="${mode === m.id}" data-m="${m.id}" ${active ? 'disabled' : ''} style="padding:6px 6px;font-size:10.5px;text-align:left;line-height:1.25;">
                <div>${m.ico} <strong>${m.name}</strong></div>
                <div style="font-size:9px;opacity:0.82;">${m.sub}</div>
              </button>
            `).join('')}
          </div>

          <div class="mg-card" style="border-color:rgba(251,146,60,0.45);padding:6px 10px;">
            <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:900;">
              <span style="color:#fdba74;">🏷️ ${rankName} (Lv.${r.halowsRank})</span>
              <span id="hTimer" style="color:#fde68a;">${active ? '⏱ 35.0s' : '⏱ 開始前（35秒）'}</span>
              <span id="hCombo" style="color:#7dd3fc;">SCORE 0 / 0連</span>
            </div>
          </div>

          <canvas id="halowsCanvas" role="img" aria-label="${MODES.find(m => m.id === mode).name}の作業画面" class="race-canvas" width="720" height="392" style="height:196px;background:#1a1528;border-color:#fb923c;"></canvas>

          <div class="race-log font-flyer" id="hLog" role="status" aria-live="polite" style="text-align:center;font-size:11px;">🛒 好きなバイト部門を選んで「タイムカード打刻」でスタート!!</div>

          <div id="hControlsBox" style="display:flex;flex-direction:column;gap:6px;"></div>
        `;

        body.querySelector('#hMarketBack')?.addEventListener('click', () => { if (!active) window.__JUN_MARKET.open(marketStation); });
        body.querySelectorAll('.hModeBtn').forEach(btn => btn.addEventListener('click', () => {
          if (active) return;
          mode = btn.dataset.m;
          renderShell();
          body.querySelector('.hModeBtn[aria-pressed="true"]').focus();
        }));

        // Allow direct tapping on the 2.5D Halows canvas for Seal Battle & Shelf!
        const cvs = body.querySelector('#halowsCanvas');
        cvs.addEventListener('pointerdown', (e) => {
          if (!active) return;
          const rect = cvs.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 360;
          const y = ((e.clientY - rect.top) / rect.height) * 196;
          if (mode === 'seal') {
            triggerSealStick(x < 120 ? 0 : x < 240 ? 1 : 2);
            renderControls();
          } else if (mode === 'regi') {
            const b = document.getElementById('hScanBtn'); if (b) b.click();
          } else if (mode === 'shelf') {
            const idx = Math.min(2, Math.floor(x / 120)) + (y > 104 ? 3 : 0);
            const b = body.querySelector(`.hShelfBtn[data-i="${idx}"]`); if (b) b.click();
          }
        });

        renderControls();
      };

      const triggerSealStick = (trayIdx) => {
        if (!active || mode !== 'seal' || actionCd > 0) return;
        actionCd = 0.30;
        const t = sealTrays[trayIdx];
        if (!t) return;
        if (oba.state === 'stare') {
          addMistake('💢 「まだ半額じゃないの!?」', t.x, t.y + 30);
          oba.anger = 0.8;
          document.getElementById('hLog').textContent = '👵「ちょっとあんた！睨んでる前で何してんのよ!!」よそ見を待て!';
          return;
        }
        const clutch = oba.state === 'peek';
        if (core.sfx.halowsSeal) core.sfx.halowsSeal(t.stage >= 1);
        t.stage += 1;
        const lbl = t.stage === 1 ? '20%OFF!' : '🔥半額50%!!';
        addHit(clutch ? 3 : 2, clutch ? `⚡スレスレ ${lbl}` : `🏷️ ${lbl}`, t.x, t.y - 10, clutch ? '#fde047' : '#fb923c');
        document.getElementById('hLog').textContent = clutch
          ? `🔥 神速スレスレ貼付!! ${t.name}に${lbl} (2倍ボーナス!!)`
          : `🏷️ ペタッ!! ${t.name}に${lbl} (${combo}連続コンボ!!)`;
        if (t.stage >= 2) {
          // Sold immediately to happy bargain hunter & restock new bento!
          const nb = BENTOS[Math.floor(Math.random() * BENTOS.length)];
          sealTrays[trayIdx] = { ...nb, x: t.x, y: t.y, stage: 0 };
        }
      };

      const renderControls = () => {
        const marketBack = body.querySelector('#hMarketBack');
        if (marketBack) marketBack.disabled = active;
        const box = body.querySelector('#hControlsBox');
        if (!box) return;
        // Preserve the player's current action, but never steal focus from another panel.
        const index = Array.from(box.querySelectorAll('button')).indexOf(document.activeElement);
        paintControls(box);
        if (index >= 0) {
          const buttons = Array.from(box.querySelectorAll('button'));
          const next = buttons.slice(index).find(b => !b.disabled) || buttons.find(b => !b.disabled);
          next?.focus();
        }
      };

      const paintControls = (box) => {
        if (!active) {
          body.querySelectorAll('.hModeBtn').forEach(b => b.disabled = false);
          const curM = MODES.find(m => m.id === mode) || MODES[0];
          box.innerHTML = `<button class="mg-btn gold font-flyer" id="hStartBtn">🔥 タイムカード打刻 → 『${curM.name}』開始!!<br><small style="opacity:0.88;">35秒 / 終了時に⏰約4時間・HP-18 / 基本給¥5,200+スコア連動（8連でFEVER2倍）</small></button>`;
          box.querySelector('#hStartBtn').addEventListener('click', startShift);
          if (window.__JUN_PORT) {
            const aisle = document.createElement('button');
            aisle.id = 'port-aisle';
            aisle.className = 'mg-btn dark';
            aisle.textContent = '食品売場で買い物をする →';
            aisle.onclick = () => { if (!active) window.__JUN_PORT.open('store'); };
            box.append(aisle);
          }
          return;
        }

        if (mode === 'seal') {
          box.innerHTML = `
            <div class="mg-row3">
              ${sealTrays.map((t, i) => `
                <button class="mg-btn ${oba.state === 'stare' ? 'red' : oba.state === 'peek' ? 'gold' : 'green'} hSealBtn" aria-describedby="hSealState" data-i="${i}" style="padding:10px 4px;font-size:11px;">
                  ${t.ico} ${t.stage === 0 ? '20%貼る' : '半額貼る!'}
                </button>
              `).join('')}
            </div>
            <div id="hSealState" style="font-size:12px;font-weight:900;text-align:center;color:#fde68a;">${oba.state === 'stare' ? '🔴 ガン見中：今は待つ！' : oba.state === 'peek' ? '🟡 チラ見中：ボーナス2倍' : '🟢 よそ見中：今がチャンス'}</div>
          `;
          box.querySelectorAll('.hSealBtn').forEach(b => b.addEventListener('click', () => {
            triggerSealStick(Number(b.dataset.i));
            renderControls();
          }));
        } else if (mode === 'regi') {
          if (regiPrompt) {
            box.innerHTML = `
              <div style="background:rgba(251,146,60,0.18);border:1px solid #fb923c;border-radius:9px;padding:6px 8px;font-size:11px;font-weight:900;color:#fde68a;text-align:center;">${regiPrompt.q}</div>
              <div class="mg-row2">
                <button class="mg-btn cyan" id="hRegiOptA">${regiPrompt.a}</button>
                <button class="mg-btn gold" id="hRegiOptB">${regiPrompt.b}</button>
              </div>
            `;
            const answerRegi = (pickedA) => {
              const isOk = (pickedA && (regiPrompt.ok === 'nobag' || regiPrompt.ok === 'smile' || regiPrompt.ok === 'gentle'))
                || (!pickedA && regiPrompt.ok === 'bag');
              if (isOk) {
                addHit(3, '🌟 神接客!! +3', 180, 95, '#4ade80');
                document.getElementById('hLog').textContent = '✨ お客「ありがとうねお兄ちゃん!!」神接客ボーナス!!';
              } else {
                addMistake('💦 「えっ違うわよ！」', 180, 95);
                document.getElementById('hLog').textContent = '😅 お客の要望と逆だった…ドンマイ！次いこう！';
              }
              regiPrompt = null;
              renderControls();
            };
            box.querySelector('#hRegiOptA').addEventListener('click', () => answerRegi(true));
            box.querySelector('#hRegiOptB').addEventListener('click', () => answerRegi(false));
          } else {
            box.innerHTML = `
              <button class="mg-btn gold" id="hScanBtn" style="padding:14px;font-size:14px;">📟 ピッ!! バーコードスキャン!!</button>
            `;
            box.querySelector('#hScanBtn').addEventListener('click', () => {
              if (!active || !regiItem) return;
              const dist = Math.abs(regiX - 180);
              if (dist < 94) {
                const perf = dist < 46;
                if (core.sfx.halowsScan) core.sfx.halowsScan(perf);
                addHit(perf ? 2 : 1, perf ? '✨ ピッ! 神速!!' : '📟 ピッ! OK!', regiX, 112, perf ? '#fde047' : '#38bdf8');
                document.getElementById('hLog').textContent = `📟 ピッ!! ${regiItem.name} ¥${regiItem.price} (${combo}連続スキャン!!)`;
                regiItem = null;
                if (Math.random() < 0.36) {
                  regiPrompt = REGI_PROMPTS[Math.floor(Math.random() * REGI_PROMPTS.length)];
                  regiPromptTimer = 4.5;
                  renderControls();
                }
              } else {
                addMistake('💨 空振り!', 180, 112);
                document.getElementById('hLog').textContent = '🎯 中央の赤いレーザー枠に商品が来たらタップ！';
              }
            });
          }
        } else if (mode === 'shelf') {
          box.innerHTML = `
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
              ${shelfCells.map((cell, i) => `
                <button class="mg-btn ${cell.state === 'done' ? 'dark' : cell.state === 'expired' ? 'red' : 'cyan'} hShelfBtn" data-i="${i}" ${cell.state === 'done' ? 'disabled' : ''} style="padding:9px 4px;font-size:11px;">
                  ${cell.state === 'done' ? '✨ 完璧!' : cell.state === 'expired' ? `💀 ${cell.ico} 廃棄!` : `📦 ${cell.ico} 前出し`}
                </button>
              `).join('')}
            </div>
            <div style="font-size:10px;text-align:center;color:#93c5fd;">📦 青＝タップで前出し ／ 💀 赤＝期限切れを即廃棄！全6マスで棚コンプボーナス!</div>
          `;
          box.querySelectorAll('.hShelfBtn').forEach(b => b.addEventListener('click', () => {
            const idx = Number(b.dataset.i);
            const cell = shelfCells[idx];
            if (!cell || cell.state === 'done') return;
            const cx = 66 + (idx % 3) * 114, cy = idx < 3 ? 72 : 138;
            const wasExp = cell.state === 'expired';
            cell.state = 'done';
            addHit(1, wasExp ? '🗑️ 期限切れ撤去!' : '✨ シュッ! 前出し!', cx, cy, wasExp ? '#fb923c' : '#4ade80');
            if (shelfCells.every(x => x.state === 'done')) {
              addHit(3, '🌟 棚コンプリート!! +3', 180, 100, '#fde047');
              document.getElementById('hLog').textContent = '🌟 美しいフェイスアップ!! 次の棚へGO!!';
              refillShelf();
            } else {
              document.getElementById('hLog').textContent = wasExp ? '🗑️ 危ない賞味期限切れを撤去！ナイス!!' : '✨ 商品をピシッと最前列に前出し！';
            }
            renderControls();
          }));
        } else if (mode === 'aruaru' && curAruaru) {
          if (curAruaru.kind === 'mash') {
            box.innerHTML = `
              <div style="font-size:11.5px;font-weight:900;color:#fde047;text-align:center;">${curAruaru.title} (${curAruaru.cur}/${curAruaru.goal})</div>
              <button class="mg-btn gold" id="hMashBtn" style="padding:14px;font-size:13.5px;">${curAruaru.btn}</button>
            `;
            box.querySelector('#hMashBtn').addEventListener('click', () => {
              curAruaru.cur += 1;
              playComboScale(core.sfx, curAruaru.cur + 2);
              spawnBurst(180, 100, '#fde047', 10);
              if (curAruaru.cur >= curAruaru.goal) {
                addHit(3, '🌟 クリア!! +3', 180, 90, '#4ade80');
                document.getElementById('hLog').textContent = '🔥 完璧な対応!! 次のお客さんが来たぞ!!';
                nextAruaru();
              } else {
                renderControls();
              }
            });
          } else {
            box.innerHTML = `
              <div style="font-size:11.5px;font-weight:900;color:#fde047;text-align:center;">${curAruaru.title}</div>
              <div class="mg-row3">
                ${curAruaru.opts.map((opt, oi) => `<button class="mg-btn cyan hQuizBtn" data-o="${oi}" style="padding:9px 4px;font-size:10px;">${opt}</button>`).join('')}
              </div>
            `;
            box.querySelectorAll('.hQuizBtn').forEach(b => b.addEventListener('click', () => {
              const oi = Number(b.dataset.o);
              if (oi === curAruaru.ans) {
                addHit(3, '✨ 神対応!! +3', 180, 95, '#4ade80');
                document.getElementById('hLog').textContent = '😊 「助かったわ〜ありがとう!!」評判UP!!';
              } else {
                addMistake('💦 案内ミス…', 180, 95);
                document.getElementById('hLog').textContent = '😅 「えっそこ違うわよ〜」ドンマイ次いこう!';
              }
              nextAruaru();
            }));
          }
        }
      };

      const startShift = () => {
        if (r.hp < 15) { rpg.showToast('🚑 体力限界！アパートで寝て回復しよう…'); return; }
        core.sfx.init();
        active = true; score = 0; combo = 0; maxCombo = 0; miss = 0; timeLeft = 35.0; fever = false; actionCd = 0;
        particles = []; stamps = []; regiItem = null; regiPrompt = null;
        if (mode === 'seal') {
          refillSealTrays();
          oba = { state: 'away', timer: 1.9, x: 180, moodTxt: '「他の棚も見てこよ〜♪」', anger: 0 };
          document.getElementById('hLog').textContent = '🏷️ おばちゃんがよそ見してるスキに半額シールを貼れ!!';
        } else if (mode === 'regi') {
          regiItem = REGI_ITEMS[Math.floor(Math.random() * REGI_ITEMS.length)];
          regiX = -25;
          document.getElementById('hLog').textContent = '📠 赤いレーザーゾーンに来たら「ピッ！」とスキャン!!';
        } else if (mode === 'shelf') {
          refillShelf();
          document.getElementById('hLog').textContent = '📦 青は前出し、赤の💀期限切れは即廃棄!!';
        } else {
          nextAruaru();
          document.getElementById('hLog').textContent = '📢 スーパーあるあるお題をテンポよく捌け!!';
        }
        body.querySelectorAll('.hModeBtn').forEach(b => b.disabled = true);
        renderControls();
      };

      let lastT = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;

        if (active) {
          timeLeft = Math.max(0, timeLeft - dt);
          if (actionCd > 0) actionCd = Math.max(0, actionCd - dt);
          if (mode === 'seal') {
            oba.timer -= dt;
            if (oba.anger > 0) oba.anger = Math.max(0, oba.anger - dt);
            if (oba.timer <= 0) {
              // Generous readable state machine: away (2.1s) -> peek (1.1s) -> stare (1.4s) -> away!
              if (oba.state === 'away') {
                oba.state = 'peek'; oba.timer = 1.15;
                oba.moodTxt = '👀「あれ、半額シールの人来た…!?」';
              } else if (oba.state === 'peek') {
                oba.state = 'stare'; oba.timer = 1.35;
                oba.moodTxt = '💢「半額まだぁ!? じーーーっ!!」';
                core.sfx.nailClink();
              } else {
                oba.state = 'away'; oba.timer = 1.9 + Math.random() * 0.7;
                oba.moodTxt = '😊「特売キャベツも見てこよ〜♪」';
              }
              renderControls();
            }
          } else if (mode === 'regi') {
            if (regiPrompt) {
              regiPromptTimer -= dt;
              if (regiPromptTimer <= 0) { regiPrompt = null; renderControls(); }
            } else {
              if (!regiItem) {
                regiItem = REGI_ITEMS[Math.floor(Math.random() * REGI_ITEMS.length)];
                regiX = -24;
              }
              regiX += (128 + Math.min(60, combo * 4)) * dt;
              if (regiX > 360) {
                regiItem = null; // Gently wrap without harsh punishment!
                document.getElementById('hLog').textContent = '😅 通り過ぎちゃった！次の商品をピッしよう!';
              }
            }
          }

          const tEl = document.getElementById('hTimer');
          const cEl = document.getElementById('hCombo');
          if (tEl) tEl.textContent = `⏱ ${timeLeft.toFixed(1)}s`;
          if (cEl) cEl.textContent = `${fever ? '🔥FEVER ' : ''}SCORE ${score} / ${combo}連`;
          if (timeLeft <= 0) finishShift();
        }

        particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt; });
        particles = particles.filter(p => p.life > 0);
        stamps.forEach(st => { st.y -= 26 * dt; st.life -= dt; });
        stamps = stamps.filter(st => st.life > 0);

        const cvs = document.getElementById('halowsCanvas');
        if (cvs) {
          const c = cvs.getContext('2d');
          c.setTransform(2, 0, 0, 2, 0, 0);
          c.save();
          if (shake > 0.2) { c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.84; }
          c.clearRect(-12, -12, 384, 220);

          // Department backdrop is sampled once from the walkable floor.
          // The timing windows and touch regions are independent of the art.
          const bg = c.createLinearGradient(0, 0, 0, 196);
          if (workBackdrop) {
            c.drawImage(workBackdrop, 0, 0, 360, 196);
            bg.addColorStop(0, 'rgba(17,45,38,.34)'); bg.addColorStop(1, 'rgba(11,34,30,.55)');
          } else {
            bg.addColorStop(0, '#283c35'); bg.addColorStop(1, '#142a27');
          }
          c.fillStyle = bg; c.fillRect(0, 0, 360, 196);
          c.fillStyle = '#244f42'; c.fillRect(0, 0, 360, 24);
          c.fillStyle = '#ffe8b6'; c.font = '900 11px sans-serif'; c.textAlign = 'center';
          const headerTxt = mode === 'seal' ? '🏷️ 19:00 惣菜コーナー — 半額シール攻防戦!!'
            : mode === 'regi' ? '📠 ハローズ1番レジ — 爆速スキャン＆あるある接客'
              : mode === 'shelf' ? '📦 乳製品・飲料コーナー — 前出し＆賞味期限チェック'
                : '📢 スーパーハローズ — バイトあるある4連発シフト!';
          c.fillText(headerTxt, 180, 16);

          if (mode === 'seal') {
            // 3 Refrigerated Deli Shelf Trays!
            const caseTint = c.createLinearGradient(0, 36, 0, 118);
            caseTint.addColorStop(0, '#293d38'); caseTint.addColorStop(1, '#526860');
            c.fillStyle = caseTint; c.fillRect(10, 36, 340, 82);
            c.strokeStyle = '#c3d5cc'; c.lineWidth = 2; c.strokeRect(10, 36, 340, 82);
            (sealTrays.length ? sealTrays : BENTOS.slice(0, 3).map((b, i) => ({ ...b, x: 64 + i * 116, y: 82, stage: 0 }))).forEach(t => {
              c.fillStyle = '#f8fafc'; c.beginPath(); c.roundRect(t.x - 42, 46, 84, 62, 8); c.fill();
              c.font = '28px sans-serif'; c.textAlign = 'center'; c.fillText(t.ico, t.x, 78);
              c.fillStyle = '#1e293b'; c.font = '900 9px sans-serif'; c.fillText(`${t.name} ¥${t.price}`, t.x, 99);
              if (t.stage >= 1) {
                c.fillStyle = t.stage === 1 ? '#facc15' : '#ef4444';
                c.beginPath(); c.arc(t.x + 26, 56, 15, 0, Math.PI * 2); c.fill();
                c.fillStyle = t.stage === 1 ? '#111' : '#fff'; c.font = '900 8.5px sans-serif';
                c.fillText(t.stage === 1 ? '20%引' : '半額!', t.x + 26, 59);
              }
            });
            // Bargain Hunter Oba-chan character & Sight Indicator!
            const col = oba.state === 'stare' ? '#ef4444' : oba.state === 'peek' ? '#facc15' : '#22c55e';
            const oy = oba.state === 'stare' ? 148 : oba.state === 'peek' ? 160 : 172;
            c.fillStyle = 'rgba(0,0,0,0.55)'; c.beginPath(); c.roundRect(14, 126, 332, 60, 10); c.fill();
            c.strokeStyle = col; c.lineWidth = 2.5; c.stroke();
            c.font = '32px sans-serif'; c.textAlign = 'center';
            c.fillText(oba.state === 'stare' ? '👵💢' : oba.state === 'peek' ? '👵👀' : '👵🛒', 58, oy + 4);
            c.fillStyle = col; c.font = '900 12px sans-serif'; c.textAlign = 'left';
            c.fillText(oba.state === 'stare' ? '🔴 ガン見中!! 手を止めろ!!' : oba.state === 'peek' ? '🟡 チラ見中!! スレスレ2倍!!' : '🟢 よそ見中!! 今だ貼れ!!', 102, 148);
            c.fillStyle = '#f8fafc'; c.font = '800 10.5px sans-serif';
            c.fillText(oba.moodTxt, 102, 170);
          } else if (mode === 'regi') {
            // Register Counter & Red Barcode Laser Scanner!
            const belt = c.createLinearGradient(0, 75, 0, 145);
            belt.addColorStop(0, '#142420'); belt.addColorStop(.99, '#424e44'); belt.addColorStop(1, '#9dab9f');
            c.fillStyle = belt; c.fillRect(0, 76, 360, 68);
            c.fillStyle = '#cbdbd2'; c.fillRect(0, 75, 360, 2); c.fillRect(0, 143, 360, 2);
            c.fillStyle = 'rgba(239,68,68,0.22)'; c.fillRect(136, 58, 88, 102);
            c.strokeStyle = '#ef4444'; c.lineWidth = 2.5; c.strokeRect(136, 58, 88, 102);
            c.fillStyle = '#fca5a5'; c.font = '900 10px sans-serif'; c.textAlign = 'center';
            c.fillText('▼ バーコードレーザー ▼', 180, 52);
            if (regiItem) {
              c.fillStyle = '#f8fafc'; c.beginPath(); c.roundRect(regiX - 28, 84, 56, 52, 10); c.fill();
              c.font = '30px sans-serif'; c.textAlign = 'center'; c.fillText(regiItem.ico, regiX, 118);
              c.fillStyle = '#fde68a'; c.font = '900 10px sans-serif'; c.fillText(`${regiItem.name} ¥${regiItem.price}`, regiX, 152);
            }
          } else if (mode === 'shelf') {
            // 3x2 Supermarket Shelf Display!
            const list = shelfCells.length ? shelfCells : Array.from({ length: 6 }, (_, i) => ({ ico: SHELF_ICONS[i], state: i === 2 ? 'expired' : 'back' }));
            list.forEach((cell, i) => {
              const cx = 66 + (i % 3) * 114, cy = i < 3 ? 68 : 140;
              c.fillStyle = cell.state === 'done' ? '#14532d' : cell.state === 'expired' ? '#450a0a' : '#1e293b';
              c.strokeStyle = cell.state === 'done' ? '#4ade80' : cell.state === 'expired' ? '#ef4444' : '#38bdf8';
              c.lineWidth = 2; c.beginPath(); c.roundRect(cx - 48, cy - 28, 96, 56, 8); c.fill(); c.stroke();
              c.font = cell.state === 'back' ? '22px sans-serif' : '28px sans-serif';
              c.textAlign = 'center';
              c.fillText(cell.ico, cx, cy + (cell.state === 'back' ? 2 : 8));
              c.fillStyle = cell.state === 'expired' ? '#fca5a5' : '#fde68a';
              c.font = '900 9px sans-serif';
              c.fillText(cell.state === 'done' ? '✨前出し済' : cell.state === 'expired' ? '💀期限切れ!' : '奥に引っ込み中', cx, cy + 23);
            });
          } else {
            // Supermarket Aruaru Stage!
            c.fillStyle = 'rgba(255,255,255,0.06)'; c.beginPath(); c.roundRect(16, 40, 328, 138, 12); c.fill();
            c.font = '46px sans-serif'; c.textAlign = 'center';
            c.fillText(curAruaru && curAruaru.kind === 'mash' ? '📢🛒' : '👵🛍️', 180, 108);
            c.fillStyle = '#fde68a'; c.font = '900 12px sans-serif';
            c.fillText(curAruaru ? curAruaru.title : 'スーパーあるある4連発シフト!!', 180, 152);
          }

          for (const p of particles) {
            c.save(); c.globalAlpha = Math.max(0, p.life * 2);
            c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.sz, 0, Math.PI * 2); c.fill();
            c.restore();
          }
          for (const st of stamps) {
            c.save(); c.globalAlpha = Math.max(0, st.life * 1.4);
            c.font = '900 14px sans-serif'; c.textAlign = 'center';
            c.strokeStyle = '#000'; c.lineWidth = 4; c.strokeText(st.txt, st.x, st.y);
            c.fillStyle = st.col; c.fillText(st.txt, st.x, st.y);
            c.restore();
          }
          c.restore();
        }
        rafId = requestAnimationFrame(loop);
      };

      refillSealTrays();
      renderShell();
      rafId = requestAnimationFrame(loop);
    }, () => { if (rafId) cancelAnimationFrame(rafId); });
  }

  window.__JUN_LIFE = {
    openDopaRoyale,
    openHalowsShift
  };
})();
