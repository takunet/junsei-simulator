/* =========================================================
   JUNCHAN GAMBLE-CASU UNIVERSITY LIFE SIMULATOR — RPG HUB v3
   - Title Screen (New Game / Continue / Endings Gallery)
   - Morning Wake-up Prologue -> Starts in Apartment -> Travel to Town
   - 60-Day Debt Deadline (¥1,000,000) + Every-10-Days Collector Threats
   - Parents' Home: Pocket Money + Formal Parent Loan (Succeed / Refused!)
   - Social Misfit & Commu Stats + Dropout Freeter / Regular Employee Interview
========================================================= */
(() => {
  'use strict';

  const INITIAL_DEBT = 1000000;
  const DEADLINE_DAY = 60;
  const freeLife = () => core?.mode === 'free';
  const setouchiCardDocument = '{{SETOUCHI_CARD_DOCUMENT_BASE64}}';
  const setouchiCardPack = null; // @SETOUCHI_CARD_PACK
  const setouchiCardAvailable = () => setouchiCardDocument.length > 1024 || !!setouchiCardPack;
  const junTradeConnectedDocument = '{{JUN_TRADE_CONNECTED_HTML_BASE64}}';
  const lifeCareers = ['student', 'freeter', 'regular', 'halows_mgr'];

  const TIME_SLOTS = [
    { id: 0, label: '朝 09:00', icon: '🌅' },
    { id: 1, label: '昼 13:00', icon: '☀️' },
    { id: 2, label: '夕 17:00', icon: '🌇' },
    { id: 3, label: '夜 21:00', icon: '🌙' },
    { id: 4, label: '深夜 01:00', icon: '🌃' }
  ];

  const HALOWS_RANKS = [
    '見習い夜勤バイト',
    '深夜品出し職人',
    '半額シールの魔術師',
    '深夜フロアリーダー',
    'ハローズ副店長候補'
  ];

  const CAREERS = {
    student:    { label: '🎓 ほぼ休学大学生', monthly: 100000, desc: 'ハローズ夜勤で月収10万円。単位と借金100万に追われる日々。' },
    freeter:    { label: '🧢 大学中退フリーター', monthly: 120000, desc: '大学を中退しフルタイムシフトへ。月収12万円、正社員を目指す！' },
    regular:    { label: '👔 中小企業・正社員', monthly: 220000, desc: 'コミュ障と社会不適合を克服し念願の正社員！月収22万円!!' },
    halows_mgr: { label: '🛒 ハローズ正社員副店長', monthly: 240000, desc: '深夜スーパーの守護神として正社員登用！月収24万円!!' }
  };

  const ROOM_TREASURES = [
    { id: 'card', name: '✨ 初期ホロ仕様の激レアトレカ', yen: 14000, sanity: 6, msg: '押し入れの缶から初期レアカード発掘！カドショで¥14,000で売れた!!' },
    { id: 'otoshidama', name: '🧧 高校時代のお年玉ポチ袋', yen: 8000, sanity: 5, msg: '学習机の奥から未開封のポチ袋を発見！お婆ちゃんありがとう…+¥8,000！' },
    { id: 'retro', name: '🎮 レトロ携帯ゲーム機＆名作ソフト', yen: 6500, sanity: 4, msg: 'クローゼットから懐かしのゲーム機を発掘！ハードオフで¥6,500になった！' },
    { id: 'poem', name: '📓 黒歴史ノート＆500円玉貯金', yen: 3500, sanity: -5, msg: 'ベッド下から中二病ポエムノートと500円玉7枚発見…恥ずかしさで正気-5%、+¥3,500！' }
  ];

  const EXTRA_ENDINGS = [
    { id: 'end_debt_free', name: '👑 END 12: 借金100万円完済!! 人生逆転の第一歩（TRUE END）', desc: '60日以内に貯金ゼロ・借金100万円の地獄から完全生還！' },
    { id: 'end_social_reborn', name: '👔 END 6: コミュ障克服!! 正社員＆社会復帰END', desc: 'コミュ力＆社会適応を鍛え上げ、圧迫面接を突破して正社員へ成り上がった！' },
    { id: 'end_pro_gambler', name: '🃏 END 7: 裏カジノ＆万舟の帝王（ギャンブル王END）', desc: '借金100万完済の上で資産¥2,000,000超＆依存度90%以上の伝説へ…' },
    { id: 'end_halows_boss', name: '🛒 END 8: ハローズ深夜の守護神（正社員副店長END）', desc: 'ハローズ夜勤で圧倒的実績を上げ正社員副店長へ昇格！' },
    { id: 'end_expelled', name: '🎓 END 9: 単位不足で大学除籍（中退バッドEND）', desc: '大学生のままDAY 30までに50単位へ届かず除籍通知が届いた…' },
    { id: 'end_parents_bailout', name: '🏡 END 10: 両親の愛・肩代わり＆実家軟禁（ビターEND）', desc: '期限DAY 60に返済できず、両親が涙ながらに残債を肩代わりしてくれた…一生頭が上がらない。' },
    { id: 'end_prison_goto', name: '⛓️ END 11: 鉄格子の向こう側（ゴト師・器物損壊の末路）', desc: '尾道パーラーでの台パン・ゴト行為を繰り返して再逮捕され、実刑判決で留置場へ…' }
  ];

  let core = null;
  let activeSubCleanup = null;
  let activeSubReturn = null;
  let subViewReturnFocus = null;
  let toastTimer = null;
  let seatNoticeTimer = null;

  function ensureRpgState(s) {
    if (!s.rpg) {
      s.rpg = {
        prologueSeen: false,
        timeSlot: 0,
        hp: 82,
        commu: 12,
        social: 15,
        career: freeLife() && lifeCareers.includes(s.startCareer) ? s.startCareer : 'student',
        credits: 38,
        gpa: 1.15,
        univAttended: 0,
        halowsShifts: 0,
        halowsScoreSum: 0,
        halowsRank: 1,
        workDays: 0,
        interviewsFailed: 0,
        momTrust: 75,
        pocketCooldown: 0,
        parentsBanDays: 0,
        parentLoansTaken: 0,
        parentLoanCooldown: 0,
        momFoodDays: 0,
        roomLootFound: {},
        collectorVisits: 0,
        royaleTrophies: 1200,
        royaleWins: 0,
        royaleLosses: 0,
        royaleDeckLevel: 1,
        tissues: 4,
        selfReliefCount: 0,
        mirrorTrainDay: 0,
        mirrorTrainCount: 0,
        debtMilestones: {},
        slotSpins: 0,
        slotProfit: 0,
        horseRaces: 0,
        horseProfit: 0,
        boatRaces: 0,
        boatProfit: 0,
        casinoHands: 0,
        casinoProfit: 0,
        kenjiTip: '',
        parlorHeat: 0,
        parlorBanUntilDay: 0,
        arrestCount: 0,
        expelledByCrime: false,
        kobanPrayDay: 0,
        parlorFloor: null,
        diary: [
          freeLife() ? 'DAY 1: 尾道で期限のない暮らしが始まった。朝ごはんのあと、海辺を歩いてみよう。' : 'DAY 1: 貯金¥0・財布¥3,500・借金¥1,000,000（返済期限60日）。月収10万円のハローズ夜勤とほぼ休学状態の大学生活が始まった。'
        ]
      };
    }
    if (typeof s.rpg.prologueSeen !== 'boolean') s.rpg.prologueSeen = false;
    if (typeof s.rpg.commu !== 'number') s.rpg.commu = 12;
    if (typeof s.rpg.social !== 'number') s.rpg.social = 15;
    if (!s.rpg.career) s.rpg.career = 'student';
    if (typeof s.rpg.momTrust !== 'number') s.rpg.momTrust = 75;
    if (typeof s.rpg.pocketCooldown !== 'number') s.rpg.pocketCooldown = 0;
    if (typeof s.rpg.parentsBanDays !== 'number') s.rpg.parentsBanDays = 0;
    if (typeof s.rpg.parentLoansTaken !== 'number') s.rpg.parentLoansTaken = 0;
    if (typeof s.rpg.parentLoanCooldown !== 'number') s.rpg.parentLoanCooldown = 0;
    if (typeof s.rpg.momFoodDays !== 'number') s.rpg.momFoodDays = 0;
    if (!s.rpg.roomLootFound) s.rpg.roomLootFound = {};
    if (typeof s.rpg.collectorVisits !== 'number') s.rpg.collectorVisits = 0;
    if (typeof s.rpg.workDays !== 'number') s.rpg.workDays = 0;
    if (typeof s.rpg.interviewsFailed !== 'number') s.rpg.interviewsFailed = 0;
    if (typeof s.rpg.parlorHeat !== 'number') s.rpg.parlorHeat = 0;
    if (typeof s.rpg.parlorBanUntilDay !== 'number') s.rpg.parlorBanUntilDay = 0;
    if (typeof s.rpg.arrestCount !== 'number') s.rpg.arrestCount = 0;
    if (typeof s.rpg.expelledByCrime !== 'boolean') s.rpg.expelledByCrime = false;
    if (typeof s.rpg.kobanPrayDay !== 'number') s.rpg.kobanPrayDay = 0;
    if (typeof s.rpg.mirrorTrainDay !== 'number') s.rpg.mirrorTrainDay = 0;
    if (typeof s.rpg.mirrorTrainCount !== 'number') s.rpg.mirrorTrainCount = 0;
    if (!s.rpg.debtMilestones) s.rpg.debtMilestones = {};
    if (!Array.isArray(s.rpg.diary)) s.rpg.diary = [];
    if (typeof s.junDebt !== 'number') s.junDebt = INITIAL_DEBT;
    return s.rpg;
  }

  function toastDuration(msg) {
    return Math.max(2400, Math.min(5200, 1500 + msg.length * 55));
  }
  const toastQueue = [];
  let toastShowing = false;
  function showToast(msg) {
    // Queue instead of overwriting: back-to-back results stay readable.
    if (toastQueue.length < 4 && toastQueue[toastQueue.length - 1] !== msg) toastQueue.push(msg);
    if (!toastShowing) nextToast();
  }
  function nextToast() {
    const el = document.getElementById('rpgToast');
    if (!el || !toastQueue.length) { toastShowing = false; return; }
    toastShowing = true;
    const msg = toastQueue.shift();
    el.textContent = msg;
    el.classList.add('show');
    el.onclick = () => { clearTimeout(toastTimer); el.classList.remove('show'); setTimeout(nextToast, 120); };
    clearTimeout(toastTimer);
    const ms = toastDuration(msg);
    toastTimer = setTimeout(() => { el.classList.remove('show'); setTimeout(nextToast, 160); }, ms);
  }

  function stageDiary(s,text) {
    const rpg = ensureRpgState(s);
    const slot = TIME_SLOTS[rpg.timeSlot] || TIME_SLOTS[0];
    rpg.diary.unshift(`DAY${s.day} ${slot.icon} ${text}`);
    if (rpg.diary.length > 42) rpg.diary.pop();
  }

  function addDiary(text) {stageDiary(core.getSave(),text);}

  function clamp100(val) { return Math.max(0, Math.min(100, Math.round(val))); }
  function clampHp(val) { return clamp100(val); }

  function shiftSocialStats(commuDelta, socialDelta) {
    const rpg = ensureRpgState(core.getSave());
    rpg.commu = clamp100(rpg.commu + commuDelta);
    rpg.social = clamp100(rpg.social + socialDelta);
    core.persist(false);
  }

  function changeMoney(delta, reason = '') {
    const s = core.getSave();
    s.walletYen = Math.max(0, Math.round(s.walletYen + delta));
    if (reason) addDiary(`${reason} (${delta >= 0 ? '+' : '-'}¥${Math.abs(delta).toLocaleString()})`);
    core.persist(false);
    renderHub();
  }

  function getMonthlyIncome(rpg) {
    return (CAREERS[rpg.career] || CAREERS.student).monthly;
  }

  // Smooth RPG town movement: 3D Junchan actually runs to the target building!
  function travelTo(icon, destName, callback, locId = null) {
    const runWithOverlay = () => {
      const ov = document.getElementById('travelOverlay');
      if (!ov) { callback(); return; }
      ov.querySelector('.travel-ico').textContent = icon;
      ov.querySelector('.travel-txt').textContent = `🚶 ${destName} へ移動中…`;
      ov.classList.add('show');
      setTimeout(() => {
        ov.classList.remove('show');
        callback();
      }, 240);
    };
    if (locId && window.__JUN_3D && window.__JUN_3D.walkAndEnter) {
      window.__JUN_3D.walkAndEnter(locId, runWithOverlay);
    } else {
      runWithOverlay();
    }
  }

  // Generic Event Modal helper (Wake-up / Prologue / Collector Threats / DAY 60 Judgment)
  function openEventModal(modeClass, htmlContent, bindFn) {
    const modal = document.getElementById('rpgEventModal');
    const box = document.getElementById('rpgEventBox');
    box.className = `rpg-ev-box ${modeClass || ''}`;
    box.innerHTML = htmlContent;
    modal.classList.add('open');
    if (bindFn) bindFn(box, () => modal.classList.remove('open'));
    window.__JUN_UI?.focusOpening(box);
  }

  function closeEventModal() {
    const modal = document.getElementById('rpgEventModal');
    if (modal) modal.classList.remove('open');
  }

  function hasExistingAutoSave(s, rpg) {
    return !!(
      rpg.prologueSeen || s.day > 1 || rpg.timeSlot > 0 || s.totalSpins > 0 ||
      rpg.halowsShifts > 0 || rpg.royaleWins > 0 || rpg.royaleLosses > 0 ||
      rpg.slotSpins > 0 || rpg.horseRaces > 0 || rpg.boatRaces > 0 ||
      (!freeLife() && s.walletYen !== 3500)
    );
  }

  // =========================================================
  // TITLE SCREEN & INTERACTIVE 2.5D MORNING WAKE-UP PROLOGUE
  // =========================================================
  function renderTitleScreen() {
    const ts = document.getElementById('titleScreen');
    if (!ts) return;
    const s = core.getSave();
    const rpg = ensureRpgState(s);
    const recoveringSmart=!!core.hasActiveSmartPhysical?.(),hasProgress = recoveringSmart||hasExistingAutoSave(s,rpg);
    const totalDebt = core.getTotalDebt();
    const allEds = [...core.getBaseEndings(), ...EXTRA_ENDINGS];
    const edCnt = allEds.filter(e => s.unlockedEndings && s.unlockedEndings[e.id]).length;

    const contBtn = document.getElementById('titleContinueBtn');
    const newBtn = document.getElementById('titleNewGameBtn');
    if (contBtn && newBtn) {
      if (hasProgress) {
        contBtn.style.display = 'block';
        contBtn.textContent = recoveringSmart?'瀬戸の鈴のつづき（保存した遊技）':freeLife() ? `自由生活のつづき (DAY${s.day} / ¥${s.walletYen.toLocaleString()})` : `つづきから (DAY${s.day} / ¥${s.walletYen.toLocaleString()} / 残債¥${Math.round(totalDebt / 1000)}k)`;
        newBtn.className = 'title-btn font-pop';
        newBtn.style.padding = '8px 10px';
        newBtn.style.fontSize = '11px';
        newBtn.style.opacity = '0.82';
        newBtn.textContent = 'データを初期化して最初から';
      } else {
        contBtn.style.display = 'none';
        newBtn.className = 'title-btn start font-pop';
        newBtn.style.padding = '';
        newBtn.style.fontSize = '';
        newBtn.style.opacity = '1';
        newBtn.textContent = freeLife() ? '尾道の朝をはじめる　→' : 'はじめから　→';
      }
    }
    if(newBtn)newBtn.disabled=recoveringSmart;for(const id of ['titleWardrobeBtn','titleEndingsBtn']){const el=document.getElementById(id);if(el)el.disabled=recoveringSmart;}
    const intro = document.getElementById('titleModeIntro');
    if (intro) intro.textContent = freeLife()
      ? (hasProgress ? '期限なし。仕事、散歩、人との出会いを自分のペースで。'
        : '好きな姿で、尾道の朝へ。期限のない暮らしを始めよう。')
      : '海と坂の町で暮らす、返済までの60日。';
    const setup = document.getElementById('lifeSetup');
    if (setup) setup.hidden = !freeLife() || hasProgress;
    for (const [id,mode] of [['modeStoryLink','story'],['modeFreeLink','free']]) {
      const link = document.getElementById(id);
      if (!link) continue;
      const url = new URL(location.href);
      if (mode === 'free') url.searchParams.set('mode','free'); else url.searchParams.delete('mode');
      url.hash = '';
      link.href = url.href;
      if (mode === core.mode) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
    }
    if (newBtn) newBtn.disabled = core.canReplaceSave?.() === false;
    const edBtn = document.getElementById('titleEndingsBtn');
    if (edBtn) edBtn.textContent = `エンディング (${edCnt}/${allEds.length})`;
  }

  function showTitleScreen() {
    renderTitleScreen();
    const ts = document.getElementById('titleScreen');
    if (ts) ts.classList.remove('hidden');
  }

  function hideTitleScreen() {
    const ts = document.getElementById('titleScreen');
    if (ts) ts.classList.add('hidden');
  }

  function showOpeningPrologue(firstFree = false) {
    const s = core.getSave();
    const rpg = ensureRpgState(s);
    rpg.prologueSeen = true;
    core.persist(true);
    renderHub();

    let alarmStopped = false;
    let roomRaf = null;
    let primary;
    const quiet = firstFree && (s.settings?.flashLevel==='mild'
      || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

    openEventModal('morning', `
      <div class="rpg-ev-kicker">尾道駅裏 ・ 坂の上のアパート　09:00</div>
      <div class="rpg-ev-title">渡し船の汽笛で目が覚めた。</div>
      <canvas id="wakeupRoomCanvas" width="320" height="132" role="button" aria-label="目覚ましを止める" tabindex="0"></canvas>
      <div class="rpg-ev-body">
        ${firstFree ? `カーテンの向こうに、尾道水道の朝の光。今日は、何から始めよう。
        <div class="phone-notif cyan"><strong>自宅から</strong>　台所で朝の支度。玄関から外へ出られます。</div>
        <div class="phone-notif gold"><strong>街から</strong>　画面下の「移動」で港や店を、「スマホ」で予定を開けます。</div>
        <small>自由生活は返済ストーリーとは別に保存します。</small>`
        : freeLife() ? `俺は<strong>順ちゃん</strong>。尾道でひとり暮らし。今日は自分の予定で過ごせる。
        <div class="phone-notif cyan"><strong>暮らしのメモ</strong>　朝食の準備、海沿いの散歩、仕事。好きなところから始めよう。</div>
        <div class="phone-notif gold"><strong>自由生活</strong>　期限はありません。返済ストーリーのデータとは別に保存します。</div>`
        : `俺は<strong>順ちゃん</strong>。尾道駅の近くで一人暮らし。大学を休みがちで、近所のハローズで夜勤をしている。<br>
        枕元で、またスマホが鳴った。
        <div class="phone-notif"><strong>鬼頭からの督促</strong>　借金100万円は60日目まで。10日ごとに取り立てに行く。</div>
        <div class="phone-notif gold"><strong>ハローズ店長</strong>　今夜も夜勤シフトよろしくね！</div>
        <div class="phone-notif cyan"><strong>教務課</strong>　取得済み38単位。30日目までに50単位に満たない場合、除籍対象です。</div>`}
      </div>
      ${firstFree ? `<div style="display:grid;gap:7px">
        <button type="button" class="mg-btn gold" id="wakeUpStartBtn">起きて自宅へ</button>
        <button type="button" class="mg-btn dark" id="wakeUpSkipBtn" style="min-height:44px;border:1px solid #65818b;
          background:#203b45;color:#f0f8f4;text-shadow:none;font:700 13px/1.4 system-ui">案内をスキップして街へ</button>
      </div>` : '<button class="mg-btn gold" id="wakeUpStartBtn">目覚ましを止めて起きる</button>'}
    `, (box, close) => {
      const rCvs = box.querySelector('#wakeupRoomCanvas');
      const rc = rCvs.getContext('2d');
      const motes = Array.from({ length: 24 }, () => ({ x: Math.random() * 320, y: Math.random() * 132, sp: 4 + Math.random() * 10, r: 1 + Math.random() * 1.8 }));

      const drawRoom = (now) => {
        if (!rc) return;
        const t = now * 0.001;
        // The same sunlit flat as the first scene, behind the live alarm.
        rc.clearRect(0, 0, 320, 132);
        rc.fillStyle = 'rgba(7,28,34,.78)';
        rc.beginPath(); rc.roundRect(200, 52, 96, 69, 10); rc.fill();
        // Vibrating Alarm Clock (tap to stop!)
        const vib = alarmStopped || quiet ? 0 : Math.sin(t * 55) * 3.5;
        rc.save(); rc.translate(248 + vib, 90);
        rc.fillStyle = alarmStopped ? '#64748b' : '#ef4444';
        rc.beginPath(); rc.arc(0, 0, 16, 0, Math.PI * 2); rc.fill();
        rc.fillStyle = '#fff'; rc.beginPath(); rc.arc(0, 0, 12, 0, Math.PI * 2); rc.fill();
        rc.strokeStyle = '#111'; rc.lineWidth = 2;
        rc.beginPath(); rc.moveTo(0, 0); rc.lineTo(0, -8); rc.moveTo(0, 0); rc.lineTo(6, 2); rc.stroke();
        rc.restore();
        rc.fillStyle = alarmStopped ? '#6ee7b7' : '#fde047';
        rc.font = '900 10px sans-serif'; rc.textAlign = 'center';
        rc.fillText(alarmStopped ? '09:00　停止' : '09:00　アラーム', 248, 66);
        // Floating sunlit dust motes
        rc.fillStyle = 'rgba(255,250,210,0.65)';
        for (const m of motes) {
          m.y -= m.sp * 0.016; if (m.y < 0) m.y = 132;
          rc.beginPath(); rc.arc(m.x + Math.sin(t + m.x) * 3, m.y, m.r, 0, Math.PI * 2); rc.fill();
        }
        if (!quiet) roomRaf = requestAnimationFrame(drawRoom);
      };
      if (quiet) drawRoom(0);
      else if (rc) roomRaf = requestAnimationFrame(drawRoom);

      const wake = box.querySelector('#wakeUpStartBtn');
      if (firstFree) primary = wake;
      rCvs.addEventListener('click', () => {
        if (!alarmStopped) {
          alarmStopped = true;
          rCvs.setAttribute('aria-label', '目覚まし停止中');
          rCvs.setAttribute('aria-disabled', 'true');
          core.sfx.init(); core.sfx.chucker();
          if (!firstFree) wake.textContent = '布団から起き上がる';
          if (quiet) drawRoom(0);
        }
      });

      let left=false;
      const finish = home => {
        if (left) return;
        left=true;
        if (roomRaf !== null) cancelAnimationFrame(roomRaf);
        box.removeEventListener('keydown', onKey);
        core.sfx.init(); core.sfx.chucker();
        close();
        if (home) openHomeView(true);
        else {
          // Same arrival as Continue, without a hidden wait or a time change.
          renderHub(); syncTownBgm();
          document.getElementById('navWarpBtn')?.focus({preventScroll:true});
        }
      };
      const onKey = event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        finish(false);
      };
      wake.addEventListener('click', () => finish(true));
      if (firstFree) {
        box.querySelector('#wakeUpSkipBtn').addEventListener('click', () => finish(false));
        box.addEventListener('keydown', onKey);
      }
    });
    primary?.focus({preventScroll:true});
  }

  function showMorningWakeup(notes, onDone) {
    const s = core.getSave();
    const rpg = ensureRpgState(s);
    const totalDebt = core.getTotalDebt();
    const daysLeft = Math.max(0, DEADLINE_DAY - s.day);
    const isEv7 = s.day % 10 === 7;
    const isCollectorDay = !freeLife() && totalDebt > 0 && s.day < DEADLINE_DAY && s.day % 10 === 0;

    const morningSky=freeLife()?window.__JUN_PORT?.calendar(s.day):null;
    openEventModal('morning', `
      <div class="rpg-ev-kicker">🌅 MORNING WAKE-UP ／ 午前 09:00</div>
      <div class="rpg-ev-title">DAY ${s.day} の朝、布団から目を覚ました</div>
      ${morningSky?.date?'<div class="shore-morning-window"><i aria-hidden="true"></i><span class="shore-morning-date"></span></div>':''}
      <div class="rpg-ev-body">
        <div style="display:flex;justify-content:space-between;font-weight:900;margin-bottom:6px;">
          <span style="color:#5ef29d;">👛 財布 ¥${s.walletYen.toLocaleString()}</span>
          <span style="color:${!freeLife() && daysLeft <= 10 ? '#ff4d6d' : '#ffe285'};">${freeLife() ? '自由生活' : `⏳ 期限あと${daysLeft}日`}</span>
        </div>
        ${notes.map(n => `<div class="phone-notif ${n.includes('給料') || n.includes('7のつく日') ? 'gold' : n.includes('食費無料') ? 'cyan' : ''}">${n}</div>`).join('')}
        ${isEv7 ? '<div class="phone-notif gold">🔥 <strong>【速報】本日は7のつく日!!</strong> 尾道パーラー『P大工の順ちゃん』が激アツ特定日!!</div>' : ''}
        ${isCollectorDay ? '<div class="phone-notif">⚠️ <strong>玄関の外から重い足音とノックの音が聞こえる…!!</strong></div>' : ''}
      </div>
      <button class="mg-btn gold" id="morningRiseBtn">${isCollectorDay ? '🚪 震えながら玄関を開ける…' : '🌅 布団から起き上がる'}</button>
    `, (box, close) => {
      const windowView=box.querySelector('.shore-morning-window');
      if(windowView && morningSky?.date){
        windowView.dataset.season=morningSky.season;
        windowView.dataset.weather=morningSky.weatherKey||'clear';
        windowView.dataset.still=s.settings?.flashLevel==='mild'?'1':'0';
        const d=morningSky.date;
        windowView.lastElementChild.textContent=
          d.month+'月'+d.date+'日　'+(d.weekdayLabel||morningSky.weekday)+'　'+(morningSky.weatherLabel||morningSky.weather);
      }
      box.querySelector('#morningRiseBtn').addEventListener('click', () => {
        close();
        if (onDone) onDone();
      });
    });
  }

  // =========================================================
  // 🚪 EVERY-10-DAYS DEBT COLLECTOR THREAT EVENT (鬼頭襲来!)
  // =========================================================
  function openCollectorThreatModal() {
    const s = core.getSave();
    const rpg = ensureRpgState(s);
    const totalDebt = core.getTotalDebt();
    if (totalDebt <= 0) return;

    rpg.collectorVisits += 1;
    const demand = Math.min(totalDebt, s.day >= 30 ? 40000 : 25000);
    core.sfx.init();
    core.sfx.doorKnock();
    if (core.sfx.playSceneBgm) core.sfx.playSceneBgm('threat');

    openEventModal('threat', `
      <div class="rpg-ev-kicker">⚠️ 定期取り立て襲来 — DAY ${s.day} (返済期限あと${Math.max(0, DEADLINE_DAY - s.day)}日)</div>
      <div class="rpg-ev-title">🚪 ドン！ドン！ドン!!「おい順ちゃん、居るんだろ開けろコラ!!」</div>
      <div class="rpg-ev-body">
        黒スーツの取り立て屋・<strong>鬼頭（きとう）</strong>がドアチェーン越しに顔を覗かせた。<br><br>
        「10日ごとの最低返済日だぞ。今すぐ <strong>¥${demand.toLocaleString()}</strong> 出せや。<br>
        払えねぇなら、お前が夜勤してるスーパー<strong>『ハローズ』</strong>にも、大学にも、<strong>実家の両親</strong>にも全部電話してやろうか？」<br><br>
        👛 現在の財布: <strong>¥${s.walletYen.toLocaleString()}</strong> ／ 残債: <strong style="color:#ff6b81;">¥${totalDebt.toLocaleString()}</strong>
      </div>
      <button class="mg-btn green" id="colPayBtn" ${s.walletYen < demand ? 'disabled' : ''}>💴 ¥${demand.toLocaleString()} を払って追い返す（残債減少）</button>
      <button class="mg-btn gold" id="colAskParentBtn">📞 親に泣きついて ¥${demand.toLocaleString()} を借りて払う（信用度 ${rpg.momTrust}%）</button>
      <button class="mg-btn dark" id="colDogezaBtn">🙇 土下座して先延ばしを頼む（正気-18% / 遅延利息+¥30,000）</button>
      <button class="mg-btn red" id="colBankruptBtn">⚖️ もう無理だ…自己破産を申し立てる</button>
    `, (box, close) => {
      box.querySelector('#colPayBtn').addEventListener('click', () => {
        s.walletYen -= demand;
        let rem = demand;
        for (const key of ['yamikinDebt', 'rentArrears', 'consumer1Debt', 'consumer2Debt', 'junDebt', 'settledDebt']) {
          if (rem <= 0) break;
          const d = Math.min(s[key] || 0, rem);
          s[key] = (s[key] || 0) - d;
          rem -= d;
        }
        core.sfx.cashCount();
        addDiary(`借金取り・鬼頭に ¥${demand.toLocaleString()} を支払い追い返した`);
        showToast(`💴 鬼頭「チッ…次は遅れるなよ」(残債 -¥${demand.toLocaleString()})`);
        core.persist(true);
        renderHub();
        close();
        checkSpecialEndings();
      });

      box.querySelector('#colAskParentBtn').addEventListener('click', () => {
        const okChance = (rpg.momTrust / 100) * 0.85 - rpg.parentLoansTaken * 0.18 + (rpg.commu / 300);
        if (rpg.parentsBanDays <= 0 && Math.random() < okChance) {
          rpg.momTrust = clamp100(rpg.momTrust - 25);
          rpg.parentLoansTaken += 1;
          let rem = demand;
          for (const key of ['yamikinDebt', 'rentArrears', 'consumer1Debt', 'consumer2Debt', 'junDebt', 'settledDebt']) {
            if (rem <= 0) break;
            const d = Math.min(s[key] || 0, rem);
            s[key] = (s[key] || 0) - d;
            rem -= d;
          }
          core.sfx.cashCount();
          core.shiftPsyche(-6, -4);
          addDiary(`鬼頭の取り立てで親に泣きつき、¥${demand.toLocaleString()}を借りて凌いだ…(親の信用-25)`);
          showToast(`📞 母「これで最後よ順ちゃん…」 ¥${demand.toLocaleString()}送金で危機回避！`);
          core.persist(true);
          renderHub();
          close();
          checkSpecialEndings();
        } else {
          rpg.momTrust = clamp100(rpg.momTrust - 12);
          rpg.parentsBanDays = Math.max(rpg.parentsBanDays, 5);
          s.junDebt += 30000;
          core.shiftPsyche(-22, 6);
          core.sfx.puchun();
          addDiary('📞 取り立て時に親へ電話したが「もう1円も貸せない！」と断られた…遅延利息+¥30,000');
          showToast('💢 父「自業自得だ！一円も貸さん！」→ 鬼頭に胸ぐらを掴まれ遅延利息+¥30,000!!');
          core.persist(true);
          renderHub();
          close();
        }
      });

      box.querySelector('#colDogezaBtn').addEventListener('click', () => {
        s.junDebt += 30000;
        core.shiftPsyche(-18, 5);
        shiftSocialStats(0, -4);
        core.sfx.puchun();
        addDiary('借金取りに玄関で土下座…遅延利息 +¥30,000＆正気-18%');
        showToast('🙇 鬼頭「次払えねぇとハローズに乗り込むぞ！」(遅延利息 +¥30,000)');
        core.persist(true);
        renderHub();
        close();
      });

      box.querySelector('#colBankruptBtn').addEventListener('click', () => {
        close();
        closeSubView();
        core.doBankruptcy();
      });
    });
  }

  // =========================================================
  // ⚖️ DAY 60 FINAL DEADLINE JUDGMENT!
  // =========================================================
  function openDeadlineJudgmentModal() {
    const s = core.getSave();
    const rpg = ensureRpgState(s);
    const totalDebt = core.getTotalDebt();
    if (totalDebt <= 0) return;

    const canParentBailout = rpg.momTrust >= 70 && totalDebt <= 500000 && rpg.parentsBanDays <= 0;
    core.sfx.init();
    core.sfx.doorKnock();

    openEventModal('threat', `
      <div class="rpg-ev-kicker">🚨 DAY ${DEADLINE_DAY} — 最終返済期限タイムアップ!!</div>
      <div class="rpg-ev-title">⚖️ 60日経過…借金を返し終えられなかった</div>
      <div class="rpg-ev-body">
        約束の60日目が訪れた。だが順ちゃんの借金はまだ <strong style="color:#ff4d6d;">¥${totalDebt.toLocaleString()}</strong> 残っている。<br><br>
        玄関の前には取り立て屋・鬼頭と、黒いワンボックスカーが停まっている。<br>
        「時間切れだ順ちゃん。さぁ、どうやってケジメをつけるんだ？」
      </div>
      <button class="mg-btn gold" id="dlParentBtn">📞 最後の頼み…両親に頭を下げて肩代わりを頼む<br><small style="opacity:0.85;">${canParentBailout ? '親の信用OK＆残債50万以下！助けてもらえるかも…' : '信用不足or残債過多…断られる可能性大!!'}</small></button>
      <button class="mg-btn cyan" id="dlBankruptBtn">⚖️ 観念して「自己破産」を申し立てる<br><small style="opacity:0.85;">全借金免責 → 30日後の運命の帰り道へ</small></button>
      <button class="mg-btn red" id="dlNumaBtn">🕳️ 黒服に連行され裏パチンコ『沼』で一発逆転に賭ける<br><small style="opacity:0.85;">300万円制覇で生還 ／ 玉切れで地下強制労働END</small></button>
    `, (box, close) => {
      box.querySelector('#dlParentBtn').addEventListener('click', () => {
        if (canParentBailout) {
          s.junDebt = 0; s.consumer1Debt = 0; s.consumer2Debt = 0; s.yamikinDebt = 0; s.settledDebt = 0; s.rentArrears = 0;
          close();
          core.unlockEnding(
            'end_parents_bailout',
            '🏡 両親の愛・肩代わり＆実家軟禁（ビターEND）',
            `期限のDAY 60、泣きついた順ちゃんの前で父は無言で通帳を差し出し、母は涙を流した。<br>残債 <strong>¥${totalDebt.toLocaleString()}</strong> は両親が肩代わりして完済してくれた。スマホは解約され、実家の部屋で一生頭が上がらない生活が始まるが……もう一度やり直すチャンスをもらえたのだ。`,
            'bitter-box',
            true
          );
        } else {
          core.sfx.puchun();
          box.querySelector('#dlParentBtn').disabled = true;
          box.querySelector('#dlParentBtn').innerHTML = '❌ 父「ふざけるな!! もうお前には1円も貸せん!! 自分で責任を取れ!!」';
          showToast('💔 両親に完全に突き放された…自己破産か『沼』しかない!!');
        }
      });

      box.querySelector('#dlBankruptBtn').addEventListener('click', () => {
        close();
        closeSubView();
        core.doBankruptcy();
      });

      box.querySelector('#dlNumaBtn').addEventListener('click', () => {
        close();
        closeSubView();
        if (s.walletYen < 2500) s.walletYen = 2500;
        core.openNuma();
      });
    });
  }

  // Playful random street happenings!
  function maybeTriggerRandomHappening() {
    if (Math.random() > 0.22) return;
    const s = core.getSave();
    const rpg = ensureRpgState(s);
    const r = Math.random();
    if (r < 0.16) {
      s.walletYen += 100;
      addDiary('🪙 自販機の下で100円玉を拾った!! (+¥100)');
      showToast('🪙 自販機の下で¥100拾った！「うまい棒が買える…」');
    } else if (r < 0.32) {
      if (rpg.commu >= 45) {
        core.shiftPsyche(8, -2);
        shiftSocialStats(2, 2);
        addDiary('👋 大手内定の元同級生と遭遇！堂々と挨拶できて自信がついた！(コミュ+2)');
        showToast('👋 リア充同級生と遭遇したが普通に挨拶できた！自信UP！');
      } else {
        core.shiftPsyche(-9, 3);
        addDiary('😰 リア充の同級生とすれ違い、目を逸らして早歩きで逃げた…(正気-9%)');
        showToast('😰 陽キャ同級生とすれ違い目を逸らして逃亡…(正気-9%)');
      }
    } else if (r < 0.48) {
      const umbrella = Math.min(s.walletYen, 500);
      s.walletYen -= umbrella;
      addDiary(`☔ 突然のゲリラ豪雨！ビニール傘代 (-¥${umbrella})`);
      showToast(`☔ 突然の雨！ビニール傘代 -¥${umbrella}…`);
    } else if (r < 0.64) {
      s.heldPrizes.bronze200 = (s.heldPrizes.bronze200 || 0) + 1;
      addDiary('✨ パーカーのポケットから換金し忘れた特殊景品(銅¥200)を発見！');
      showToast('✨ ポケットから忘れた銅景品(¥200)が出てきた！');
    } else if (r < 0.80) {
      rpg.hp = clampHp(rpg.hp + 10);
      addDiary('🍱 スーパーの半額弁当タイムに奇跡の勝利！(HP+10)');
      showToast('🍱 半額シール弁当争奪戦に勝利！HP+10！');
    } else if (r < 0.88) {
      const coupon = 300 + Math.floor(Math.random() * 5) * 100;
      s.walletYen += coupon;
      addDiary(`🎟️ コンビニのレシートクーポンが当たった！ (+¥${coupon})`);
      showToast(`🎟️ レシートクーポン当選！ +¥${coupon}「地味に嬉しい…」`);
    } else if (r < 0.95) {
      rpg.hp = clampHp(rpg.hp + 8);
      core.shiftPsyche(6, -2);
      addDiary('🍙 隣のおばあちゃんがおにぎりをくれた（HP+8 / 正気+6%）');
      showToast('🍙 隣のおばあちゃん「痩せたねぇ」おにぎりGET！HP+8');
    } else {
      core.shiftPsyche(-4, 6);
      addDiary('📱 SNSで他人の「1kでLT5万発出たw」を見て脳が焼かれた(依存+6%)');
      showToast('📱 SNSで他人の5万発報告を見てしまい脳が焼かれた…(依存+6%)');
    }
  }

  function checkSpecialEndings() {
    if (freeLife()) return false;
    const s = core.getSave();
    const rpg = ensureRpgState(s);
    const totalDebt = core.getTotalDebt();

    // One-time repayment milestones: progress should feel rewarding long
    // before the ¥1,000,000 finish line.
    if (totalDebt > 0) {
      const milestones = [
        { at: 750000, label: '残債75万円以下', sanity: 8, commu: 2 },
        { at: 500000, label: '残債50万円以下（折り返し！）', sanity: 12, commu: 3 },
        { at: 250000, label: '残債25万円以下', sanity: 14, commu: 3 },
        { at: 100000, label: '残債10万円以下（あと少し！）', sanity: 16, commu: 4 }
      ];
      for (const m of milestones) {
        if (totalDebt <= m.at && !rpg.debtMilestones[m.at]) {
          rpg.debtMilestones[m.at] = true;
          core.shiftPsyche(m.sanity, -4);
          shiftSocialStats(m.commu, 2);
          addDiary(`🎉 返済マイルストーン達成：${m.label}（正気+${m.sanity}% / コミュ+${m.commu}）`);
          showToast(`🎉 ${m.label}！よくここまで来た！正気+${m.sanity}%`);
          core.persist(true);
          break;
        }
      }
    }

    if (totalDebt <= 0 && s.walletYen >= 2000000 && s.addiction >= 90 && !s.unlockedEndings.end_pro_gambler) {
      core.unlockEnding(
        'end_pro_gambler',
        '🃏 裏カジノ＆万舟の帝王',
        '借金100万円を完済してもなお、順ちゃんのギャンブルは止まらなかった。<br>パチンコ・スロット・万舟・裏カジノで資産¥2,000,000を突破。社会不適合のまま裏社会で「伝説のドパ王」として君臨した。',
        'gold-box',
        true
      );
      return true;
    }

    if (totalDebt <= 0 && !s.unlockedEndings.end_debt_free) {
      const careerLabel = (CAREERS[rpg.career] || CAREERS.student).label;
      core.unlockEnding(
        'end_debt_free',
        '👑 借金100万円 完済達成!!',
        `60日間の期限内に、貯金ゼロ・借金100万円・コミュ障のどん底から完全生還した!!<br>到達日数: <strong>DAY ${s.day}</strong> ／ 現在の身分: <strong>${careerLabel}</strong>（コミュ力 ${rpg.commu} / 社会適応 ${rpg.social}）。<br>……もっとも、完済祝いに「1kだけパチ屋行くか」と呟いたのはご愛嬌だ。`,
        'gold-box',
        true
      );
      return true;
    }

    if (rpg.career === 'regular' && !s.unlockedEndings.end_social_reborn) {
      core.unlockEnding(
        'end_social_reborn',
        '👔 コミュ障克服!! 念願の正社員昇格!!',
        '重度のコミュ障・社会不適合者だった順ちゃんが、鏡の前での練習とハローズ夜勤を乗り越え、ついに正社員面接を突破した!!<br>月収は<strong>¥220,000</strong>へ大幅アップ！このまま借金100万円完済を目指せ！（※続行プレイ可能）',
        'gold-box',
        true
      );
      return true;
    }

    if (rpg.career === 'halows_mgr' && !s.unlockedEndings.end_halows_boss) {
      core.unlockEnding(
        'end_halows_boss',
        '🛒 ハローズ深夜の守護神（正社員副店長）',
        '大学ではなく深夜スーパーの現場で才能を開花させた順ちゃん！<br>ハローズ正社員副店長へ昇格し月収¥240,000に！安定した収入で借金100万円完済が現実味を帯びてきた！（※続行プレイ可能）',
        'bitter-box',
        true
      );
      return true;
    }

    if (rpg.career === 'student' && s.day >= 30 && rpg.credits < 50 && !s.unlockedEndings.end_expelled) {
      rpg.career = 'freeter';
      core.unlockEnding(
        'end_expelled',
        '🎓 単位不足・大学除籍（フリーター転落）',
        `DAY 30の単位審査で取得単位が ${rpg.credits}単位（必要50単位）に届かず除籍処分に…<br>だが人生は終わらない！今後は「大学中退フリーター（月収12万円）」として、コミュ障を克服し正社員や借金100万完済を目指せる！`,
        'blood-box',
        true
      );
      return true;
    }
    return false;
  }

  function housingRent(s) {
    return freeLife() ? (window.__JUN_HOUSING?.weeklyRent(s) ?? 28000) : 28000;
  }

  // The optional town stamp describes the Free-life town only. The
  // cabinet's clockMin still belongs to its existing session/settlement.
  const TOWN_SHORT_WAIT=15;
  const TOWN_WAIT_CHOICES=Object.freeze([15,30,60]);
  const TOWN_MINUTE_BOUNDARY=Symbol('free-life town boundary');
  const TOWN_BOUNDARY_MEAL=Symbol('restaurant meal at a town boundary');
  const readTownClock=s=>freeLife()?window.__JUN_TOWN_CLOCK?.read(s):null;

  function waitTownMinutes(request=TOWN_SHORT_WAIT) {
    if (!TOWN_WAIT_CHOICES.includes(request)) return false;
    if (!freeLife() || core.canReplaceSave?.()===false) return false;
    const s=core.getSave(), now=readTownClock(s);
    if (!now) return false;
    const minutes=Math.min(request,now.minutesToNextBoundary);
    const route=window.__JUN_TOWN_CLOCK.plan(s,minutes);
    if (!route) {
      showToast('これ以上、生活の時刻を進められません。');
      return false;
    }
    // A timed wait always stops at the *first* boundary. Its one
    // transition already handles the morning and any existing town event.
    if (route.boundaries.length) {
      advanceTimeSlot(1,{[TOWN_MINUTE_BOUNDARY]:route.boundaries[0]});
    } else {
      s.rpg.townClockAt=route.to.stamp;
      const saved=core.persist(false);
      renderHub();
      showToast(saved===false
        ? '時刻は '+route.to.label+'。保存を確認できませんでした。'
        : minutes+'分待ちました。'+route.to.label);
    }
    return true;
  }

  // Exact wait is deliberately a separate, intra-slot action. Never call the
  // legacy transition from here, even when handed an invalid/stale target.
  function commitExactTownWait(expected,stamp,wallMinute) {
    if (!freeLife()||core.canReplaceSave?.()===false) return null;
    const s=core.getSave();
    if (s!==expected) return null;
    const route=window.__JUN_TOWN_CLOCK?.planInSlot?.(s,wallMinute);
    if (!route||route.from.stamp!==stamp||route.boundaries.length||
        route.to.day!==route.from.day||route.to.slot!==route.from.slot) return null;
    s.rpg.townClockAt=route.to.stamp;
    return {label:route.to.label,saved:core.persist(false)!==false};
  }

  function exactWaitOverlayOpen() {
    return document.querySelector('#rpgEventModal.open,#rpgEventModal.show,#drawerBackdrop.open,'+
      '#travelOverlay.show,#rpgShell.hidden,#titleScreen:not(.hidden),#blackoutOverlay.active');
  }

  function openExactTownWait() {
    if (!freeLife()||core.canReplaceSave?.()===false||exactWaitOverlayOpen()||
        document.querySelector('#rpgSubView.open')) return;
    const save=core.getSave(), now=readTownClock(save);
    if (!now) return;
    openSubView('時刻を指定して待つ',body=>{
      body.innerHTML='<form class="mg-card" id="townWaitExactForm">'+
        '<p id="townWaitExactRange"></p>'+
        '<p>今の時間帯だけ指定できます。生活DAYは00:00ではなく、朝09:00に切り替わります。</p>'+
        '<div class="mg-row2"><label>時 <select id="townWaitExactHour" aria-label="待つ時刻の時" aria-describedby="townWaitExactRange"></select></label>'+
        '<label>分 <select id="townWaitExactMinute" aria-label="待つ時刻の分" aria-describedby="townWaitExactRange"></select></label></div>'+
        '<p id="townWaitExactStatus" role="status" aria-atomic="true"></p>'+
        '<button type="submit" class="mg-btn cyan" id="townWaitExactConfirm" disabled>待つ</button></form>';
      const $=id=>body.querySelector('#townWaitExact'+id);
      const form=$('Form'), range=$('Range'), hours=$('Hour'), minutes=$('Minute');
      const status=$('Status'), go=$('Confirm');
      for (const select of [hours,minutes]) {
        select.style.cssText='display:block;width:100%;min-height:44px;padding:5px;border:1px solid #657189;'+
          'border-radius:7px;background:#151b2b;color:#f1f5f9;color-scheme:dark';
      }
      go.style.minHeight='44px';
      const options=new Map(), pad=n=>String(n).padStart(2,'0'), day='DAY '+now.day;
      for(let delta=1;delta<now.minutesToNextBoundary;delta++) {
        const wall=(now.wallMinute+delta)%1440, hour=Math.floor(wall/60);
        if(!options.has(hour)) options.set(hour,[]);
        options.get(hour).push(wall%60);
      }
      const add=(node,value,suffix)=>node.add(new Option(pad(value)+suffix,String(value)));
      const format=wall=>pad(Math.floor(wall/60))+':'+pad(wall%60);
      const first=(now.wallMinute+1)%1440,last=(now.wallMinute+now.minutesToNextBoundary-1)%1440;
      range.textContent=day+' '+now.label+' 現在。'+(options.size
        ? '指定範囲 '+format(first)+'〜'+format(last)+(first>last?'（00:00以降も同じ'+day+'）':'')+'。'
        : 'この時間帯には、もう指定できる時刻がありません。');
      for(const hour of options.keys()) add(hours,hour,'時');
      hours.disabled=minutes.disabled=!options.size;
      const chosen=()=>hours.value!==''&&minutes.value!=='' ? Number(hours.value)*60+Number(minutes.value) : null;
      const refresh=()=>{
        const wall=chosen();
        const valid=wall!==null&&!!window.__JUN_TOWN_CLOCK.planInSlot(save,wall);
        go.disabled=!valid;
        status.textContent=valid?'選択：'+day+' '+format(wall):'';
      };
      const hourChanged=()=>{
        const prev=minutes.value;
        minutes.replaceChildren();
        for(const m of options.get(Number(hours.value))||[]) add(minutes,m,'分');
        if(Array.from(minutes.options).some(o=>o.value===prev))minutes.value=prev;
        refresh();
      };
      hours.addEventListener('change',hourChanged);
      minutes.addEventListener('change',refresh);
      hourChanged();
      if(options.size) hours.focus({preventScroll:true});
      form.addEventListener('submit',event=>{
        event.preventDefault();
        if(go.disabled||exactWaitOverlayOpen()||!form.isConnected||
            !form.closest('#rpgSubView.open')||document.querySelector('#hamburgerBackdrop.open')) return;
        const result=commitExactTownWait(save,now.stamp,chosen());
        if(!result){
          go.disabled=true;
          status.textContent='時刻かセーブが変わりました。画面を開き直してください。';
          return;
        }
        go.disabled=true;
        closeSubView();
        showToast(result.saved?day+' '+result.label+'まで待ちました。'
          :day+' '+result.label+'。保存を確認できませんでした。');
      });
    });
  }

  function advanceTimeSlot(steps = 1, options = {}) {
    const s = core.getSave();
    const rpg = ensureRpgState(s);
    const { skipHospitalCheck = false, skipHappening = false, wakeAtHome = false } = options;
    const minuteBoundary=freeLife()&&steps===1?options[TOWN_MINUTE_BOUNDARY]:null;
    let dayRolled = false;
    let morningNotes = [];

    for (let i = 0; i < steps; i++) {
      rpg.timeSlot += 1;
      if (rpg.timeSlot >= TIME_SLOTS.length) {
        rpg.timeSlot = 0;
        s.day += 1;
        if (!minuteBoundary) s.clockMin = 540;
        s.todayBallsDelta = 0;
        dayRolled = true;
        if (s.blacklistDaysLeft > 0) s.blacklistDaysLeft -= 1;
        if (rpg.pocketCooldown > 0) rpg.pocketCooldown -= 1;
        if (rpg.parentLoanCooldown > 0) rpg.parentLoanCooldown -= 1;
        if (rpg.parentsBanDays > 0) rpg.parentsBanDays -= 1;
        if (rpg.parlorHeat > 0) rpg.parlorHeat = Math.max(0, rpg.parlorHeat - 6);

        morningNotes = [];
        if (freeLife()) {
          const foodNotice = window.__JUN_PORT?.syncFood?.(s);
          if (foodNotice) morningNotes.push(foodNotice);
        }
        if (rpg.momFoodDays > 0) {
          rpg.momFoodDays -= 1;
          rpg.hp = clampHp(rpg.hp + 8);
          morningNotes.push(`🍱 実家のタッパーおかずで食費¥0! (残${rpg.momFoodDays}日)`);
        } else {
          const living = 1000;
          if (s.walletYen >= living) {
            s.walletYen -= living;
            morningNotes.push(`🍜 食費・雑費 -¥${living.toLocaleString()}`);
          } else {
            s.sanity = Math.max(0, s.sanity - 8);
            rpg.hp = clampHp(rpg.hp - 12);
            morningNotes.push('⚠️ 食費不足で空腹…(HP-12 / 正気-8%)');
          }
        }

        if (s.day > 1 && (s.day - 1) % 15 === 0) {
          const halfPay = Math.round(getMonthlyIncome(rpg) / 2);
          s.walletYen += halfPay;
          core.sfx.cashCount();
          morningNotes.push(`💵 給料日(半月分) +¥${halfPay.toLocaleString()} 振込!!`);
        }

        if (s.day > 1 && (s.day - 1) % 7 === 0) {
          const rent = housingRent(s);
          const home=freeLife()?window.__JUN_HOUSING?.current(s):null;
          if (s.walletYen >= rent) {
            s.walletYen -= rent;
            morningNotes.push(home && home.id!=='original'
              ? `🏠 ${home.title} ${home.kind==='sale'?'維持費':'家賃'} -¥${rent.toLocaleString()}`
              : `🏠 ボロアパート家賃支払い -¥${rent.toLocaleString()}`);
          } else {
            const lack = rent - s.walletYen;
            s.walletYen = 0;
            s.rentArrears += lack;
            s.sanity = Math.max(0, s.sanity - 14);
            morningNotes.push(`⚠️ 家賃滞納 +¥${lack.toLocaleString()}!! 大家から督促`);
          }
          if (s.junDebt > 0) {
            const intr = Math.round(s.junDebt * 0.006);
            s.junDebt += intr;
            morningNotes.push(`💳 借金週利(0.6%) +¥${intr.toLocaleString()}`);
          }
        }

        if (s.yamikinDebt > 0 && s.day % 3 === 0) {
          const yInt = Math.round(s.yamikinDebt * 0.10);
          s.yamikinDebt += yInt;
          s.sanity = Math.max(0, s.sanity - 12);
          morningNotes.push(`👹 ヤミ金トイチ利息 +¥${yInt.toLocaleString()}!!`);
        }

        rpg.hp = clampHp(rpg.hp + 14);
        addDiary(`DAY${s.day} 朝起床 (${morningNotes.join(' / ')})`);
      }
    }

    // Existing whole-slot actions retain their cabinet-clock behavior.
    // A new short wait, including one that crosses a slot, never uses it.
    if (!minuteBoundary) s.clockMin = [540, 780, 1020, 1260, 60][rpg.timeSlot] ?? 540;
    if (freeLife() && steps>0 && window.__JUN_TOWN_CLOCK && core.canReplaceSave?.()!==false &&
      (minuteBoundary || Object.hasOwn(rpg,'townClockAt'))) {
      const next=window.__JUN_TOWN_CLOCK.read({gameMode:'free',day:s.day,rpg:{timeSlot:rpg.timeSlot}});
      if (next) rpg.townClockAt=next.stamp;
    }
    if (minuteBoundary && !dayRolled) options[TOWN_BOUNDARY_MEAL]?.();
    if (!dayRolled && !skipHappening) maybeTriggerRandomHappening();

    if (!skipHospitalCheck && rpg.hp <= 0) {
      rpg.hp = 45;
      const med = Math.min(s.walletYen, 6000);
      s.walletYen -= med;
      s.sanity = Math.max(0, s.sanity - 10);
      addDiary(`過労で倒れた！診療代 -¥${med.toLocaleString()}`);
      showToast(`🚑 体力0で倒れた！病院代 -¥${med.toLocaleString()}…`);
    }

    const saved=core.persist(true);
    core.syncAll();
    renderHub();

    if (checkSpecialEndings()) return saved;

    if (dayRolled) {
      const totalDebt = core.getTotalDebt();
      if (!freeLife() && s.day >= DEADLINE_DAY && totalDebt > 0) {
        closeSubView();
        openDeadlineJudgmentModal();
      } else {
        showMorningWakeup(morningNotes, () => {
          if (!freeLife() && totalDebt > 0 && s.day % 10 === 0 && s.day < DEADLINE_DAY) {
            openCollectorThreatModal();
          } else if (freeLife() && wakeAtHome) {
            openHomeView();
          }
        });
      }
    }
    return saved;
  }

  function getJunAvatarSVG(s, rpg, size = 52) {
    let eyeMode = 'normal';
    let mouth = 'M 22 38 Q 27 40 32 38';
    let sweat = false;
    let glow = '#60a5fa';
    const isSuit = rpg.career === 'regular' || rpg.career === 'halows_mgr';

    if (s.addiction >= 75) {
      eyeMode = 'dopa';
      mouth = 'M 21 37 Q 27 44 33 37';
      glow = '#ff2a85';
    } else if (s.sanity <= 35 || rpg.hp <= 25 || rpg.commu < 20) {
      eyeMode = 'tired';
      mouth = 'M 22 40 Q 27 36 32 40';
      sweat = true;
      glow = '#f97316';
    } else if (core.getTotalDebt() <= 0 || isSuit) {
      eyeMode = 'happy';
      mouth = 'M 21 36 Q 27 43 33 36';
      glow = '#ffd24c';
    }

    const eyes = eyeMode === 'dopa'
      ? `<circle cx="20" cy="27" r="4" fill="#fff"/><circle cx="20" cy="27" r="2.1" fill="#ff1e42"/><circle cx="34" cy="27" r="4" fill="#fff"/><circle cx="34" cy="27" r="2.1" fill="#ff1e42"/>`
      : eyeMode === 'tired'
      ? `<circle cx="19" cy="28" r="2" fill="#1e293b"/><circle cx="33" cy="28" r="2" fill="#1e293b"/><path d="M16 32 Q20 34 23 32" stroke="#64748b" stroke-width="1.2" fill="none"/><path d="M30 32 Q34 34 37 32" stroke="#64748b" stroke-width="1.2" fill="none"/>`
      : eyeMode === 'happy'
      ? `<path d="M16 28 Q20 23 24 28" stroke="#1e293b" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M30 28 Q34 23 38 28" stroke="#1e293b" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
      : `<circle cx="20" cy="27" r="2.4" fill="#1e293b"/><circle cx="34" cy="27" r="2.4" fill="#1e293b"/>`;

    const outfit = isSuit
      ? `<path d="M9 54 C11 43 18 40 27 40 C36 40 43 43 45 54 Z" fill="#1e293b"/><path d="M23 41 L27 52 L31 41 Z" fill="#fff"/><path d="M26 43 L28 43 L27.5 52 L26.5 52 Z" fill="#ef4444"/>`
      : `<path d="M9 54 C11 43 18 40 27 40 C36 40 43 43 45 54 Z" fill="#334155"/><path d="M21 41 L27 48 L33 41" fill="none" stroke="#94a3b8" stroke-width="1.6"/>`;

    return `
      <svg viewBox="0 0 54 54" width="${size}" height="${size}" aria-hidden="true">
        <defs><radialGradient id="jg${size}" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="${glow}" stop-opacity="0.38"/><stop offset="100%" stop-color="#0d0a1a" stop-opacity="0"/></radialGradient></defs>
        <rect width="54" height="54" fill="url(#jg${size})"/>
        ${outfit}
        <circle cx="27" cy="28" r="13.5" fill="#fde2c4"/>
        <path d="M12 27 C12 13 20 9 28 9 C37 9 42 15 42 27 C39 20 35 18 31 20 C27 16 21 17 17 22 Z" fill="#1e1b2e"/>
        ${eyes}
        <path d="${mouth}" stroke="#7c2d12" stroke-width="2" fill="none" stroke-linecap="round"/>
        ${sweat ? '<path d="M40 19 Q43 24 40 26 Q37 24 40 19 Z" fill="#38bdf8"/>' : ''}
      </svg>`;
  }

  function getJunSpeech(s, rpg) {
    if (freeLife()) {
      if (rpg.hp <= 25) return '「少し休んで、元気になったら外へ出よう。」';
      const parts = ['「朝ごはんを作ってから出かけよう。」','「海沿いを少し歩いてみようかな。」','「夕飯の食材を買って帰ろう。」','「今日は部屋でゆっくりしよう。」','「眠くなってきた。朝まで寝よう。」'];
      return parts[rpg.timeSlot] || parts[0];
    }
    const debt = core.getTotalDebt();
    const daysLeft = Math.max(0, DEADLINE_DAY - s.day);
    if (debt <= 0) return '「借金100万円完済した!! 60日間の地獄をよく生き延びた俺…！」';
    if (daysLeft <= 10) return `「ヤバい…最終返済期限まであと${daysLeft}日しかない!! 親に借りるか、大勝負に出るか、破産か…」`;
    if (s.walletYen < 1000) return '「貯金ゼロ、財布もスッカラカン…実家で親に頼るか、ハローズ夜勤に入るしかねぇ…」';
    if (rpg.commu < 20 && rpg.social < 25) return '「月収10万・借金100万・期限60日。コミュ障を克服して正社員を目指すか、ギャンブルで一発返すか…」';
    if (rpg.career === 'regular' || rpg.career === 'halows_mgr') return `「正社員で月収¥${(getMonthlyIncome(rpg) / 1000).toFixed(0)}万!! だが給料が入るとパチ屋のネオンが眩しく見える…」`;
    if (s.day % 10 === 7) return '「今日7のつく日だぞ!! 期限まであと' + daysLeft + '日、尾道パーラーで極源LT引いて一発逆転するか!?」';
    return `「返済期限あと${daysLeft}日（10日ごとに鬼頭の取り立てあり）。まずは街のどこへ移動しようか…」`;
  }

  function updateTownWaitControl(button,select,clock) {
    const request=Number(select?.value||TOWN_SHORT_WAIT);
    const canWait=!!clock&&core.canReplaceSave?.()!==false;
    const effective=clock?Math.min(request,clock.minutesToNextBoundary):request;
    button.disabled=!canWait;
    if (select) select.disabled=!canWait;
    button.textContent=effective+'分待つ';
    button.title=effective<request?'次の時間帯で止まります':'';
  }

  function renderHub() {
    if (!core) return;
    const s = core.getSave();
    const rpg = ensureRpgState(s);
    const slot = TIME_SLOTS[rpg.timeSlot] || TIME_SLOTS[0];
    const totalDebt = core.getTotalDebt();
    const isEv7 = s.day % 10 === 7;
    const careerObj = CAREERS[rpg.career] || CAREERS.student;
    const daysLeft = Math.max(0, DEADLINE_DAY - s.day);
    const nextCollector = 10 - (s.day % 10);

    const dayBadge = document.getElementById('rpgDayBadge');
    const townClock=readTownClock(s);
    const nowLabel=townClock ? slot.label.split(' ')[0]+' '+townClock.label : slot.label;
    dayBadge.textContent = `DAY ${s.day}${freeLife() ? '' : '/'+DEADLINE_DAY}　${nowLabel}${isEv7 ? '  7の日' : ''}`;
    const shortWait=document.getElementById('navTownWaitBtn');
    if (shortWait) updateTownWaitControl(shortWait,document.getElementById('navTownWaitDuration'),townClock);
    const exactWait=document.getElementById('navTownWaitExactBtn');
    if (exactWait) exactWait.disabled=!townClock||core.canReplaceSave?.()===false;
    dayBadge.className = 'rpg-day-badge' + (isEv7 ? ' event7' : '');

    document.getElementById('rpgCashVal').textContent = `¥${s.walletYen.toLocaleString()}`;
    const debtEl = document.getElementById('rpgDebtVal');
    debtEl.textContent = totalDebt <= 0 ? (freeLife() ? '自由生活' : '完済🎉') : `借入 ¥${totalDebt.toLocaleString()}`;
    debtEl.className = 'rpg-debt' + (totalDebt <= 0 ? ' zero' : '');

    document.getElementById('rpgHpTxt').textContent = `${rpg.hp}`;
    document.getElementById('rpgHpBar').style.width = `${rpg.hp}%`;
    document.getElementById('rpgHpBar').style.background = rpg.hp <= 25 ? '#ef4444' : rpg.hp <= 45 ? '#f59e0b' : '#4ade80';
    document.getElementById('rpgHpTxt').style.color = rpg.hp <= 25 ? '#fca5a5' : '';
    document.getElementById('rpgSanityTxt').textContent = `${s.sanity}%`;
    document.getElementById('rpgSanityBar').style.width = `${s.sanity}%`;
    document.getElementById('rpgAddictTxt').textContent = `${s.addiction}%`;
    document.getElementById('rpgAddictBar').style.width = `${s.addiction}%`;
    document.getElementById('rpgCommuTxt').textContent = `${rpg.commu}`;
    document.getElementById('rpgCommuBar').style.width = `${rpg.commu}%`;
    document.getElementById('rpgSocialTxt').textContent = `${rpg.social}`;
    document.getElementById('rpgSocialBar').style.width = `${rpg.social}%`;

    const credHead = document.getElementById('rpgCreditLbl');
    if (rpg.career === 'student') {
      credHead.textContent = '単位';
      document.getElementById('rpgCreditTxt').textContent = `${rpg.credits}/50`;
      document.getElementById('rpgCreditBar').style.width = `${Math.min(100, (rpg.credits / 50) * 100)}%`;
    } else {
      credHead.textContent = '月収';
      document.getElementById('rpgCreditTxt').textContent = `¥${Math.round(careerObj.monthly / 10000)}万`;
      document.getElementById('rpgCreditBar').style.width = `${Math.min(100, (careerObj.monthly / 250000) * 100)}%`;
    }

    const avEl = document.getElementById('junAvatarBox');
    if (avEl) {
      const mood = s.addiction >= 75 ? 'dopa' : (s.sanity <= 35 || rpg.hp <= 25) ? 'tired' : 'normal';
      avEl.innerHTML = window.__JUN_AVATAR
        ? window.__JUN_AVATAR.renderFullBodySVG(window.__JUN_AVATAR.getAvatar(s), mood, 36, 44)
        : getJunAvatarSVG(s, rpg, 40);
    }
    document.getElementById('junNameTxt').textContent = `順ちゃん｜${careerObj.label}`;
    document.getElementById('junSubBadges').textContent = `月収${Math.round(careerObj.monthly / 10000)}万${freeLife() ? ' ・自由生活' : ` ⏳残${daysLeft}日`}`;
    document.getElementById('junSpeechText').textContent = getJunSpeech(s, rpg);

    const paidRatio = Math.max(0, Math.min(100, Math.round(((INITIAL_DEBT - totalDebt) / INITIAL_DEBT) * 100)));
    const dgPct = document.getElementById('debtGoalPct');
    if (dgPct) dgPct.textContent = totalDebt <= 0 ? (freeLife() ? '借入なし' : '100% 完済!!') : `残 ¥${totalDebt.toLocaleString()} (${paidRatio}%)`;
    const dgFill = document.getElementById('debtGoalFill');
    if (dgFill) dgFill.style.width = `${paidRatio}%`;
    const daysRent = 7 - ((s.day - 1) % 7);
    const homeDue=housingRent(s);
    const activeHome=freeLife()?window.__JUN_HOUSING?.current(s):null;
    const daysPay = 15 - ((s.day - 1) % 15);
    const dgSub = document.getElementById('debtGoalSub');
    if (dgSub) dgSub.textContent = `${freeLife() ? '' : `🚨取り立てあと${nextCollector}日 ｜ `}給料日あと${daysPay}日 ｜ ${activeHome?.kind==='sale'?'住居維持費':'家賃'}あと${daysRent}日${rpg.momFoodDays > 0 ? ` ｜ 🍱食費無料${rpg.momFoodDays}日` : ''}`;
    const hintEl = document.getElementById('nextActionHint');
    if (hintEl) {
      const demandSoon = s.day >= 30 ? 40000 : 25000;
      let hint;
      if (freeLife() && rpg.hp > 25) hint = activeHome?.id!=='original' && daysRent<=2 && s.walletYen<homeDue
        ? `💡 住居費¥${homeDue.toLocaleString()}まで${daysRent}日。財布が足りません。`
        : '💡 部屋を整えたり、街を歩いたり。今日は何をしようか。';
      else if (!freeLife() && totalDebt <= 0) hint = '💡 借金完済！あとは好きな人生をどうぞ。';
      else if (rpg.hp <= 25) hint = '💡 体力が危険域。自宅で寝るか実家で手料理を食べよう。';
      else if (nextCollector <= 2 && s.walletYen < demandSoon) hint = `💡 取り立てまで${nextCollector}日。最低返済¥${demandSoon.toLocaleString()}を確保しよう（バイト／実家）。`;
      else if (daysRent <= 2 && s.walletYen < 28000) hint = `💡 家賃¥28,000まで${daysRent}日。財布が足りないので稼ぎに行こう。`;
      else if (rpg.career === 'student' && s.day >= 20 && rpg.credits < 50) hint = `💡 DAY30の単位審査まで残り${50 - rpg.credits}単位。大学へ行こう。`;
      else if (rpg.career !== 'regular' && rpg.career !== 'halows_mgr' && rpg.commu >= 45 && rpg.social >= 40 && rpg.timeSlot <= 2) hint = '💡 面接に挑めるステータス！面接センターで正社員を目指そう。';
      else if (s.walletYen < 1000) hint = '💡 財布がピンチ。ハローズ夜勤か実家が安全策。';
      else if (s.walletYen >= 50000) hint = '💡 財布に余裕あり。返済／金融でまとめて返済すると利息が減る。';
      else hint = '💡 バイトで稼ぐ、特訓でステータスを上げる、勝負に出る。選ぶのは順ちゃん。';
      hintEl.textContent = hint;
    }

    const pachiOpen = rpg.timeSlot <= 3;
    const campus=freeLife()?window.__JUN_CAMPUS:null;
    const univOpen = campus ? campus.canVisit(s) : rpg.timeSlot <= 2 && rpg.career === 'student';
    const horseOpen = rpg.timeSlot <= 2;
    const boatOpen = rpg.timeSlot <= 3;
    const casinoOpen = rpg.timeSlot >= 3;
    const halowsNight = rpg.timeSlot >= 3;
    const parentsOpen = rpg.timeSlot <= 3 && rpg.parentsBanDays <= 0;
    const careerOpen = rpg.timeSlot <= 2;

    const bannedDays = Math.max(0, (rpg.parlorBanUntilDay || 0) - s.day);
    const pachiTitle = document.querySelector('#locPachinko .loc-title');
    const pachiCardName = bannedDays > 0 ? '尾道パーラー' : 'NIKKO十日市店';
    if (pachiTitle && pachiTitle.textContent !== pachiCardName) pachiTitle.textContent = pachiCardName;
    const pachiTag = bannedDays > 0 ? `🚫 出禁(残${bannedDays}日)` : pachiOpen ? 'ゲーム内施設' : 'ゲーム内・入店不可';
    const pachiCls = pachiOpen && bannedDays === 0 ? 'open' : 'off';
    setLocCard('locPachinko', pachiOpen && bannedDays === 0, pachiTag, pachiCls);
    setLocCard('locKoban', true, rpg.arrestCount > 0 ? `🚔 前科${rpg.arrestCount}犯/警戒${rpg.parlorHeat}%` : (rpg.parlorHeat >= 40 ? `⚠️ 警戒度${rpg.parlorHeat}%` : '24h 地域パトロール'), rpg.parlorHeat >= 50 || rpg.arrestCount > 0 ? 'hot' : 'open');
    setLocCard('locHorse', horseOpen, horseOpen ? 'G1発走中' : 'レース終了', horseOpen ? 'open' : 'off');
    setLocCard('locBoat', boatOpen, boatOpen ? (rpg.timeSlot === 3 ? 'ナイター開催' : '開催中') : 'ナイター終了', boatOpen ? 'open' : 'off');
    setLocCard('locCasino', true, casinoOpen ? '🔥裏営業中' : '🍄3Dポーカー営業', casinoOpen ? 'hot' : 'open');
    const cardStore = document.getElementById('locSetouchiCards');
    if (cardStore) {
      const showStore = freeLife() && setouchiCardAvailable();
      cardStore.hidden = !showStore;
      cardStore.style.display = showStore ? '' : 'none';
    }
    const scratchCard = document.getElementById('locScratchTrial');
    if (scratchCard) {
      const showScratch = freeLife() && typeof window.__JUN_SCRATCH_LAB?.mount === 'function';
      scratchCard.hidden = !showScratch;
      scratchCard.style.display = showScratch ? '' : 'none';
    }
    const furnitureCard=document.getElementById('locFurniture');
    if(furnitureCard){
      const showFurniture=freeLife()&&!!window.__JUN_FURNITURE;
      furnitureCard.hidden=!showFurniture;
      furnitureCard.style.display=showFurniture?'':'none';
    }
    setLocCard('locHalows', true, freeLife()?'24時間営業':halowsNight?'🔥夜勤1.3倍!':'早出シフト', !freeLife()&&halowsNight?'hot':'open');
    setLocCard('locParents', parentsOpen, rpg.parentsBanDays > 0 ? `出禁あと${rpg.parentsBanDays}日` : (parentsOpen ? '岡山行き' : '就寝中'), parentsOpen ? 'open' : 'off');
    setLocCard('locCareer', careerOpen, careerOpen ? (rpg.career === 'regular' || rpg.career === 'halows_mgr' ? '🏢本業出勤' : '👔面接/中退') : '受付終了(夜)', careerOpen ? 'open' : 'off');
    if (campus) setLocCard('locUniv', true, campus.label(s), univOpen?'open':'off');
    else setLocCard('locUniv', univOpen, rpg.expelledByCrime ? '🚨懲戒除籍済' : (rpg.career !== 'student' ? '中退済' : (univOpen ? `単位${rpg.credits}/50` : '閉門(夜)')), univOpen ? 'open' : 'off');
    setLocCard('locHome', true, `👗着替 🧻×${rpg.tissues}`, 'open');
  }

  function setLocCard(id, enabled, tagText, tagClass) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('closed', !enabled);
    const tag = el.querySelector('.loc-tag');
    if (tag) { tag.textContent = tagText; tag.className = `loc-tag ${tagClass}`; }
  }


  // Gentle first-time guides: open once, then stay as a quiet "遊び方" fold.
  const SOFT_GUIDES = [
    [/黒薔薇|カジノ/, 'casino', '🃏 裏カジノの遊び方',
      '絵合わせポーカーは同じ絵柄をそろえるゲーム。配られた5枚から<b>交換したいカードをタップ</b>して勝負します。ペアになっている絵柄は残すのが基本。迷ったら「おすすめ交換」をどうぞ。BJは21に近づける、バカラは9に近い方に賭けます。ルーレットは色・奇偶・数字を選んで回します。遊んで退店すると約4時間進みます。'],
    [/ゲームセンター/, 'center', '🕹️ ゲームセンターの遊び方',
      'メダルは100枚¥1,000で購入、景品交換は10枚=¥50。<b>メダルプッシャー</b>は画面をタップした場所にメダルが落ち、プッシャーが山を押して手前に落ちた分が払い出し。ボールが落ちるとルーレットボーナス。噴火峰はBETを選んで発射し、金のUPを3段通過するとJP抽選、ホッケーは赤いパドルをドラッグ。スマートボールは強さを決めて発射、音ゲーは判定ラインでタップ（D/F/J/K）。遊んで退店すると約4時間進みます。'],
    [/競馬/, 'horse', '🏇 競馬の遊び方',
      'まず券種（単勝＝1着当てが一番シンプル）と金額を選び、馬をタップして購入＆発走。◎は本命、○は対抗の印です。倍率が高いほど当たりにくく、配当は大きい。レースは右上の⏩で最大8倍速にできます。'],
    [/競艇/, 'boat', '🚤 競艇の遊び方',
      '券種と金額を選び、艇をタップして購入＆発走。展示タイムが速い艇・モーター％が高い艇が好調の目安です。1周目の第1ターンマークが勝負どころ。⏩で最大8倍速にできます。'],
    [/ハローズ(?!｜食品売場)/, 'halows', '🛒 ハローズバイトの遊び方',
      '35秒のミニゲームです。部門を選んでタイムカード打刻。画面を直接タップしてもOK。8コンボでFEVER（スコア2倍）。給料は基本給＋スコア連動で、夜は1.35倍。終わると約4時間進みます。'],
    [/ドパロワ/, 'royale', '⚔️ ドパロワの遊び方',
      '手札のユニットを選んで、自陣側に配置して出撃させます。エリクサーがたまるのを待って、敵の進軍に合わせて出すのがコツ。相手タワーを落とせば勝ちです。'],
    [/尾道パーラー|順源/, 'parlor', '🎰 ホールの歩き方',
      '台を選んで着席。パチンコは左打ちが基本で、RUSH中だけ右打ち。スロットはMAX BET→レバー→ストップの順です。データランプで回転数や大当り履歴を確認できます。'],
    [/返済|金融/, 'finance', '🏦 返済・金融の使い方',
      '財布に余裕があるときに返済すると利息が減ります。返済ボタンは2回タップで確定（1回目は残高の確認）。借入は便利ですが、利息と取り立てに注意。'],
    [/大学/, 'univ', '🏫 大学の使い方',
      '講義で単位を集めます。DAY30までに50単位が目標。単位が足りないと進級審査で不利になります。友達との交流でコミュも上がります。'],
    [/面接|キャリア/, 'career', '👔 面接の使い方',
      'コミュと社会適応が目安ラインを超えると合格しやすくなります。鏡特訓やバイト、実家での会話で上げてから挑むのがおすすめ。'],
    [/実家/, 'parents', '🏡 実家の使い方',
      '手料理で体力回復、お小遣いや相談もできます。移動費と時間に注意。困ったときの安全地帯です。'],
    [/アパート/, 'home', '🏠 アパートの使い方',
      '寝て体力を回復したり、鏡特訓でコミュを上げたりできます。1日の時間は約4時間×5コマ。夜更かししすぎに注意。'],
  ];
  function renderSoftGuide(title) {
    const slot = document.getElementById('subGuideSlot');
    if (!slot) return;
    const hit = SOFT_GUIDES.find(([re]) => re.test(title));
    if (!hit) { slot.innerHTML = ''; return; }
    const [, id, head, legacyGuide] = hit;
    const bodyHtml = id==='univ' && freeLife() && window.__JUN_CAMPUS
      ? '時間割を確認して講義に2回出席し、課題に合格すると2単位。50単位で卒業を申請できます。自由生活の除籍期限はありません。'
      : legacyGuide;
    let seen = {};
    if(core.canUseSharedStorage?.()!==false)try { seen = JSON.parse(localStorage.getItem('jun_guide_seen') || '{}'); } catch (_) {}
    const first = !seen[id];
    slot.innerHTML = `<details class="soft-guide" ${first ? 'open' : ''} data-guide="${id}">
      <summary>${head}${first ? '<span class="soft-guide-new">はじめての方へ</span>' : ''}</summary>
      <div class="soft-guide-body">${bodyHtml}</div>
    </details>`;
    const det = slot.querySelector('details');
    det.addEventListener('toggle', () => {
      if (!det.open&&core.canUseSharedStorage?.()!==false) {
        try {
          const s2 = JSON.parse(localStorage.getItem('jun_guide_seen') || '{}');
          s2[id] = 1; localStorage.setItem('jun_guide_seen', JSON.stringify(s2));
        } catch (_) {}
      }
    });
  }

  function openSubView(title, renderFn, cleanupFn = null, navigation = null) {
    const view = document.getElementById('rpgSubView');
    if((core.hasActiveSmartPhysical?.()||core.normalSlotStatus?.().active&&!core.normalSlotStatus?.().pendingTime)&&view?.classList.contains('open')){showToast('遊技を精算してから移動してください');activeSubReturn?.();return;}
    const titleEl = document.getElementById('subViewTitle');
    const metaEl = document.getElementById('subViewMeta');
    const bodyEl = document.getElementById('subViewBody');
    const wasOpen = !!(view && view.classList.contains('open'));
    const returnFocus = wasOpen ? subViewReturnFocus : document.activeElement;
    // An in-room wardrobe and its parent room are a single browser-history
    // entry. The rest of the facility navigation keeps its existing behavior.
    const backAction = typeof navigation?.returnTo === 'function' ? navigation.returnTo : null;
    const retainEntry = wasOpen && Boolean(activeSubReturn || backAction);
    closeSubView(false, retainEntry, false);
    const s = core.getSave();

    // Auto-select custom game typography per scene!
    let fontCls = 'font-pop';
    if (/スロット|競馬|競艇|ドパロワ|3D|パチスロ|尾道パーラー|大工の順源/.test(title)) fontCls = 'font-arcade';
    else if (/ハローズ/.test(title)) fontCls = 'font-flyer';
    else if (/黒薔薇|カジノ/.test(title)) fontCls = 'font-luxury';
    else if (/返済|金融|日記|交番/.test(title)) fontCls = 'font-drama';

    // Resolve before rendering, so special actions can deliberately take over
    // afterward (races, Dopa Royale, etc.). Furniture shopping is not the home.
    const music = [
      [/アパート|自宅|台所|模様替え|着替え/, 'apartment'], [/尾道駅.*帰省/, 'station'],
      [/実家/, 'family'], [/大学キャンパス/, 'campus'], [/面接センター|短時間求人/, 'interview'],
      [/交番/, 'police'], [/金融/, 'finance'], [/ゲームセンター/, 'arcade'], [/ハローズ/, 'halows'],
      [/競馬/, 'race'], [/競艇/, 'boat'], [/中華そば 潮路/, 'island_shop'], [/尾道駅前|尾道水道/, 'harbor'], [/黒薔薇/, 'casino_poker'],
      [/番台 S/, 'slot'], [/尾道パーラー.*\(1[23]台\)$/, 'parlor_floor'], [/尾道パーラー/, 'parlor'], [/生活家具|古道具/, 'furniture'],
      [/住まいの窓口/, 'housing'], [/くじ売り場/, 'lottery'], [/コロシアム/, 'colosseum']
    ].find(([pattern]) => pattern.test(title));
    if (/207番台 アイムジュンチャン/.test(title)) core.sfx.stopSceneBgm?.();
    else if (music) core.sfx.playSceneBgm?.(music[1]);
    else syncTownBgm();

    titleEl.className = `sub-title ${fontCls}`;
    titleEl.textContent = title;
    metaEl.textContent = `¥${s.walletYen.toLocaleString()}`;
    bodyEl.innerHTML = '';
    bodyEl.scrollTop = 0;
    subViewReturnFocus = returnFocus && returnFocus !== document.body ? returnFocus : null;
    activeSubCleanup = cleanupFn;
    activeSubReturn = backAction;
    const backBtn = document.getElementById('subViewBackBtn');
    if (backBtn) backBtn.textContent = backAction ? navigation.backLabel : '← 街へ戻る';
    if (!wasOpen || (retainEntry && !history.state?.junSub)) {
      try { history.pushState({ junSub: true }, ''); } catch (_) {}
    }

    // Facility views behave as labeled modal workspaces: predictable focus in,
    // Escape to return, and focus restored to the control that opened the view.
    if (!view.dataset.keyboardDismissBound) {
      view.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        const target = event.target;
        if (target && target.closest && target.closest('input, textarea, select, [contenteditable="true"]')) return;
        const eventModal = document.getElementById('rpgEventModal');
        if (eventModal && eventModal.classList.contains('open')) return;
        event.preventDefault();
        // A contextual return opens its parent immediately. Do not let the
        // window shortcut handle the same Escape and close the parent again.
        if (activeSubReturn) event.stopPropagation();
        closeSubView();
      });
      view.dataset.keyboardDismissBound = 'true';
    }

    view.classList.add('open');
    renderSoftGuide(title);
    renderFn(bodyEl, () => {
      metaEl.textContent = `¥${core.getSave().walletYen.toLocaleString()}`;
      renderHub();
    });
    requestAnimationFrame(() => {
      // A fast keyboard action may have already moved focus into the new facility.
      if (view.classList.contains('open') && !bodyEl.contains(document.activeElement)) {
        try { titleEl.focus({ preventScroll: true }); } catch (_) { titleEl.focus(); }
      }
    });
  }

  function mountSetouchiDocument(host,signal,ready) {
    if (!setouchiCardPack) {
      ready(new TextDecoder().decode(Uint8Array.from(atob(setouchiCardDocument), c => c.charCodeAt(0))));
      return;
    }
    const pane=document.createElement('div'),status=document.createElement('p'),retry=document.createElement('button');
    pane.style.cssText='margin:auto;padding:20px;text-align:center;color:#efd8ae;';
    status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    retry.type='button';retry.className='mg-btn dark';retry.style.minHeight='44px';retry.textContent='カード原画を再読み込み';
    pane.append(status,retry);host.append(pane);
    async function start(refresh) {
      if (signal.aborted) return;
      retry.hidden=true;retry.disabled=true;status.textContent='カード原画を準備中…';
      try {
        const raw=await window.__JUN_CARD_PACK_LOADER.load(setouchiCardPack,{
          baseURL:document.baseURI,signal,refresh,
          onProgress:(done,total)=>{if(!signal.aborted)status.textContent='カード原画を準備中… '+Math.floor(done*100/total)+'%';}
        });
        if(signal.aborted||!pane.isConnected)return;
        ready(raw);pane.remove();
      } catch (_) {
        if(signal.aborted||!pane.isConnected)return;
        status.textContent='カード原画を読み込めませんでした。再読み込みしてください。';
        retry.hidden=false;retry.disabled=false;
      }
    }
    retry.onclick=()=>start(true);
    start(false);
  }

  function openSetouchiCards() {
    if (!freeLife() || !setouchiCardAvailable()) return;
    const settings = core.getSave().settings || {};
    const quiet = settings.flashLevel === 'mild' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const muted = settings.sound === false;
    // Only the embedded shop's player-facing wording changes. Its standalone
    // document and its original card ledger remain exactly as before.
    const guard = '<style>button,summary,select{min-height:44px!important}body{overscroll-behavior:contain}'
      + (quiet ? '*{animation:none!important;transition:none!important}.front.tide-ur>.tide-foil{opacity:.24;background:radial-gradient(ellipse at 46% 40%,#e7fff154,transparent 58%);mask-image:none}' : '')
      + '</style><scr'+'ipt>(()=>{'
      + (quiet ? "const media=window.matchMedia.bind(window);window.matchMedia=q=>media(q==='(prefers-reduced-motion: reduce)'?'(min-width:0px)':q);" : '')
      + (muted ? "window.AudioContext=undefined;window.webkitAudioContext=undefined;" : '')
      + '})();</scr'+'ipt>';
    const opener = document.getElementById('navWarpBtn');
    opener?.focus({preventScroll:true});
    let frame=null, body=null, oldBodyStyle='', meta=null, oldMetaLabel=null, live=true;
    const lifetime=new AbortController();
    openSubView('潮風カード店', host => {
      body=host;
      oldBodyStyle=body.style.cssText;
      body.style.cssText=oldBodyStyle+';padding:0;overflow:hidden;display:flex;min-height:0;';
      meta=document.getElementById('subViewMeta');oldMetaLabel=meta.getAttribute('aria-label');
      meta.textContent='店内コイン';meta.setAttribute('aria-label','店内専用コイン、本編財布とは別');
      mountSetouchiDocument(body,lifetime.signal,raw=>{
        const source = raw
          .replace('<h1>Setouchi Legends</h1>', '<h1>潮風カード店</h1>')
          .replace('BOX開封<br>独立試遊', '店内専用コイン<br>（本編財布とは別）')
          .replace('開封結果と残高は従来どおり試遊専用です。','開封結果と残高は店内専用コインで管理します。')
          .replace('試遊専用。実際のお金・換金・本編セーブとの連動はありません。','店内専用コイン（本編財布とは別）。実際のお金・換金・本編セーブとの連動はありません。')
          .replaceAll('試遊コイン','店内専用コイン')
          .replace('単品試遊','単品購入')
          .replace('試遊受付','店内受付')
          .replace('試遊内でのみ','店内でのみ')
          .replaceAll('試遊購入','購入')
          .replaceAll('試遊の受取棚','店内の受取棚')
          .replace('試遊状態','店内状態')
          .replace("'試遊 '","'店内専用 '")
          .replace('試遊の固定見積','店内の固定見積')
          .replaceAll('仮価格','店内価格');
        const html = source.replace(/<head(?:\s[^>]*)?>/i, head => head+guard);
      frame=document.createElement('iframe');frame.id='setouchiCardFrame';
      frame.title='潮風カード店 ｜ 店内専用コイン';
      frame.style.cssText='display:block;border:0;width:100%;height:100%;flex:1 1 auto;min-height:0;background:#10242a';
      frame.setAttribute('referrerpolicy','no-referrer');
      frame.addEventListener('load', () => {
        if (!live||!frame?.isConnected) return;
        const doc=frame.contentDocument;
        if (!doc?.getElementById('card')) return;
        if (muted) {
          const sound=doc.getElementById('mute');
          if (sound) { if (sound.getAttribute('aria-pressed')!=='true') sound.click();sound.disabled=true;sound.textContent='開封音：本編設定でオフ'; }
        }
        doc.addEventListener('keydown', e => {
          if (!live||e.key!=='Escape'||e.defaultPrevented||doc.querySelector('dialog[open]')||
              e.target?.closest?.('input, textarea, select, [contenteditable="true"]'))return;
          e.preventDefault();e.stopPropagation();closeSubView();
        });
      });
      frame.srcdoc=html;body.append(frame);
      });
    }, () => {
      live=false;lifetime.abort();
      const sound=frame?.contentDocument?.getElementById('mute');
      if (sound&&sound.getAttribute('aria-pressed')!=='true')sound.click();
      if(frame)frame.remove();
      frame=null;
      if(body)body.style.cssText=oldBodyStyle;
      if(meta){if(oldMetaLabel===null)meta.removeAttribute('aria-label');else meta.setAttribute('aria-label',oldMetaLabel);}
    });
  }

  function openSetouchiHome(returnTo) {
    if (!freeLife() || !setouchiCardAvailable()) return;
    const quiet = core.getSave().settings?.flashLevel === 'mild' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const guard = '<style>button,summary,select{min-height:44px!important}body{overscroll-behavior:contain}body:not(.card-home){visibility:hidden!important}'
      + (quiet ? '*{animation:none!important;transition:none!important}.front.tide-ur>.tide-foil{opacity:.24;background:radial-gradient(ellipse at 46% 40%,#e7fff154,transparent 58%);mask-image:none}' : '')
      + '</style><scr'+'ipt>window.__SETOUCHI_HOME_MODE=true;</scr'+'ipt>';
    let frame=null, body=null, oldStyle='', meta=null, oldMetaLabel=null, live=true;
    const lifetime=new AbortController();
    openSubView('自宅 ｜ カード展示棚', host => {
      body=host;oldStyle=host.style.cssText;
      host.style.cssText=oldStyle+';padding:0;overflow:hidden;display:flex;min-height:0;';
      meta=document.getElementById('subViewMeta');oldMetaLabel=meta.getAttribute('aria-label');meta.textContent='鑑賞専用';meta.setAttribute('aria-label','所持カード鑑賞専用');
      mountSetouchiDocument(host,lifetime.signal,raw=>{
        const html = raw.replace(/<head(?:\s[^>]*)?>/i, head => head+guard);
      frame=document.createElement('iframe');frame.id='setouchiHomeFrame';frame.title='自宅の所持カード展示棚';
      frame.style.cssText='display:block;border:0;width:100%;height:100%;flex:1 1 auto;min-height:0;background:#10242a';
      frame.setAttribute('referrerpolicy','no-referrer');
      frame.addEventListener('load',()=>{
        if(!live||!frame?.isConnected)return;
        const doc=frame.contentDocument;
        doc?.addEventListener('keydown',e=>{
          if(!live||e.key!=='Escape'||e.defaultPrevented||doc.querySelector('dialog[open]')||
            e.target?.closest?.('input, textarea, select, [contenteditable="true"]'))return;
          e.preventDefault();e.stopPropagation();closeSubView();
        });
      });
      frame.srcdoc=html;host.append(frame);
      });
    },()=>{
      live=false;lifetime.abort();frame?.remove();frame=null;
      if(body)body.style.cssText=oldStyle;
      if(meta){if(oldMetaLabel===null)meta.removeAttribute('aria-label');else meta.setAttribute('aria-label',oldMetaLabel);}
    },{returnTo,backLabel:'← 自宅に戻る'});
  }

  function syncTownBgm() {
    if (!core || !core.sfx || !core.sfx.playSceneBgm) return;
    const slot = ensureRpgState(core.getSave()).timeSlot || 0;
    core.sfx.playSceneBgm(slot >= 2 ? 'town_night' : 'town_day');
  }

  function setSubViewReturn(action,label='← 街へ戻る'){activeSubReturn=typeof action==='function'?action:null;const b=document.getElementById('subViewBackBtn');if(b)b.textContent=label;}
  function closeSubView(restoreFocus = true, retainEntry = false, restoreTownScore = true) {
    if((core.hasActiveSmartPhysical?.()||core.normalSlotStatus?.().active&&!core.normalSlotStatus?.().pendingTime&&activeSubReturn)&&document.getElementById('rpgSubView')?.classList.contains('open')){activeSubReturn?.();return;}
    if (restoreFocus && activeSubReturn) {
      activeSubReturn();
      return;
    }
    activeSubReturn = null;
    if (typeof activeSubCleanup === 'function') {
      try { activeSubCleanup(); } catch (_) {}
      activeSubCleanup = null;
    }
    const view = document.getElementById('rpgSubView');
    if (view) view.classList.remove('open');
    const returnFocus = subViewReturnFocus;
    subViewReturnFocus = null;
    try { if (!retainEntry && history.state?.junSub) history.replaceState(null, ''); } catch (_) {}
    renderHub();
    if (restoreTownScore) syncTownBgm();
    if (restoreFocus && returnFocus && returnFocus.isConnected && !returnFocus.disabled) {
      try { returnFocus.focus({ preventScroll: true }); } catch (_) { returnFocus.focus(); }
    }
  }

  function enterPachinkoCabinet(machine) {
    const rpg = ensureRpgState(core.getSave());
    if (rpg.timeSlot > 3) { showToast('🌙 尾道パーラーは22:45で閉店中！'); return; }
    const busy=core.raikoSwitchBlocker?.(machine?.no);
    if(busy) {
      showToast(busy.rush
        ? `${busy.no}番台はRUSH・LT中です。同じ台に戻って続きを遊べます。`
        : `${busy.no}番台の玉・保留・変動を処理中です。終了後に別の台へ移れます。`);
      return;
    }
    core.getSave().clockMin = [600, 780, 1020, 1260][rpg.timeSlot] ?? 600;
    window.__JUN_PACHI_MACHINE = machine || null;
    core.buildPegs();
    core.sfx.seated = true;
    if (machine && core.setCurrentSpinCount) core.setCurrentSpinCount(machine.curSpin || 0);
    closeSubView();
    core.sfx.init();
    if (core.sfx.stopSceneBgm) core.sfx.stopSceneBgm();
    document.getElementById('rpgShell').classList.add('hidden');
    core.resizeCanvas();
    core.syncAll();
    core.sfx.resumeCabinet();
    const label = machine ? `${machine.no}番台(${machine.name})` : 'パチンコ台';
    addDiary(`尾道パーラー ${label} に着席！`);
    // A cabinet-local notice must not cover bill, loan or floor controls.
    const notice = document.getElementById('pachiSeatNotice');
    clearTimeout(seatNoticeTimer);
    notice.textContent = `💺 ${label} に着席！`;
    notice.onclick = () => { notice.textContent = ''; };
    seatNoticeTimer = setTimeout(notice.onclick, toastDuration(notice.textContent));
  }

  function detachPachinkoSeatAudio() {
    core.sfx.seated = false;
    core.sfx.stopPachinkoFoley?.();
    core.sfx.stopCabinetSamples();
  }

  function returnFromPachinkoHall() {
    detachPachinkoSeatAudio();
    core.stopAllAuto();
    core.sfx.setBgm('none');
    travelTo('🗺️', '街マップ', () => {
      document.getElementById('rpgShell').classList.remove('hidden');
      advanceTimeSlot(1);
      syncTownBgm();
      showToast('🚪 尾道パーラーを退店し、街へ戻った');
    });
  }

  // =========================================================
  // 🚔 ドパ交番 (防犯警戒度・前科・更生相談)
  // =========================================================
  function openKobanView() {
    openSubView('🚔 ドパ交番 (防犯・生活安全課)', (body, refreshMeta) => {
      const render = () => {
        const s = core.getSave();
        const r = ensureRpgState(s);
        const banLeft = Math.max(0, (r.parlorBanUntilDay || 0) - s.day);
        const prayedToday = r.kobanPrayDay === s.day;
        body.innerHTML = `
          <div class="mg-card" style="border-color:rgba(96,165,250,0.55);background:linear-gradient(180deg,#0f172a,#1e293b);">
            <div style="font-size:13px;font-weight:900;color:#93c5fd;">👮 巡査「おい順ちゃん、パチ屋で変なマネしてないだろうな？」</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:4px;">
              <div style="background:rgba(0,0,0,0.35);border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:8px;text-align:center;">
                <div style="font-size:10px;color:#94a3b8;">👁️ パチ屋 防犯警戒度</div>
                <div style="font-size:18px;font-weight:900;color:${r.parlorHeat >= 60 ? '#ff6b81' : r.parlorHeat >= 30 ? '#fbbf24' : '#5ef29d'};">${r.parlorHeat}%</div>
              </div>
              <div style="background:rgba(0,0,0,0.35);border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:8px;text-align:center;">
                <div style="font-size:10px;color:#94a3b8;">🚨 逮捕歴 (2犯で実刑ED!)</div>
                <div style="font-size:18px;font-weight:900;color:${r.arrestCount > 0 ? '#ff6b81' : '#5ef29d'};">${r.arrestCount}犯</div>
              </div>
            </div>
            <div style="font-size:11px;color:#cbd5e1;line-height:1.55;margin-top:4px;">
              ・尾道パーラー 出禁状況：<strong>${banLeft > 0 ? `🚫 出禁中（あと${banLeft}日）` : '✅ 入店可能'}</strong><br>
              ・大学懲戒処分歴：<strong>${r.expelledByCrime ? '🚨 ゴト/器物損壊で懲戒除籍済' : 'なし'}</strong><br>
              <span style="color:#fda4af;font-size:10.5px;">※台パン・磁石ゴト・体感器ゴトが発覚すると、所持金・玉・メダル・景品全没収＋損害賠償¥30万＋大学即時除籍＋10日間出禁となります！</span>
            </div>
          </div>

          <div class="mg-card">
            <button class="mg-btn cyan" id="kobanRehabBtn" ${prayedToday ? 'disabled' : ''}>
              🙇 お巡りさんに更生を誓い、街のゴミ拾いをする<br>
              <small style="opacity:0.88;">${prayedToday ? '本日は実施済み（また明日！）' : '防犯警戒度 -25% / 社会適応 +3 / 体力 -10'}</small>
            </button>
          </div>
        `;
        const btn = body.querySelector('#kobanRehabBtn');
        if (btn && !prayedToday) {
          btn.addEventListener('click', () => {
            core.sfx.init();
            core.sfx.chucker();
            r.kobanPrayDay = s.day;
            r.parlorHeat = Math.max(0, r.parlorHeat - 25);
            r.hp = clampHp(r.hp - 10);
            shiftSocialStats(1, 3);
            addDiary('🚔 ドパ交番でゴミ拾い奉仕！防犯警戒度が低下した (-25%)');
            showToast('👮 巡査「よし、真面目に生きろよ！」警戒度 -25%！');
            core.persist(false);
            refreshMeta();
            render();
          });
        }
      };
      render();
    });
  }

  // =========================================================
  // 🏡 PARENTS' HOME (お小遣い + 親にお金を借りる/借りられない!)
  // =========================================================
  function openParentsView() {
    const s = core.getSave();
    const rpg = ensureRpgState(s);
    if (rpg.parentsBanDays > 0) { showToast(`💢 お父さんに怒られて実家出禁中！（あと${rpg.parentsBanDays}日）`); return; }
    if (rpg.timeSlot > 3) { showToast('🌙 深夜の実家は両親が寝ている！朝〜夜に帰ろう。'); return; }

    let timer, boarding=false;
    openSubView('尾道駅 ｜ 実家へ帰省', (body, refreshMeta) => {
      let arrived = false;
      const render = () => {
        const cur = core.getSave();
        const r = ensureRpgState(cur);
        const remainingLoots = ROOM_TREASURES.filter(t => !r.roomLootFound[t.id]);

        if (!arrived) {
          body.innerHTML = `
            <div class="rail-room">
              <div class="om-view om-platform om-${r.timeSlot}">
                <small>ONOMICHI　／　山陽本線</small>
                <strong>尾道駅</strong><span>福山・倉敷・岡山方面</span>
              </div>
              <section class="rail-ticket">
                <small>帰省きっぷ　／　普通列車</small>
                <div>尾道 <i>→</i> 岡山</div>
                <p>岡山駅からは家族の車で岡山市南区の実家へ。</p>
                <button class="mg-btn gold" id="goParentsTrain" ${cur.walletYen < 800 ? 'disabled' : ''}>乗車券を買う　¥800${cur.walletYen < 800 ? '（残高不足）' : ''}</button>
                <button class="mg-btn dark" id="helpAtStation">駅で手伝って乗車券をもらう　HP −26</button>
              </section>
            </div>`;
          const board = help => {
            if (boarding || (!help && cur.walletYen < 800)) return;
            boarding = true;
            const mild = cur.settings?.flashLevel === 'mild' || matchMedia('(prefers-reduced-motion: reduce)').matches;
            const stops = ['尾道', '福山', '笠岡', '倉敷', '岡山'];
            body.innerHTML = `<div class="rail-room ${mild?'quiet':''}">
              <div class="rail-window om-${r.timeSlot}" aria-hidden="true">
                <div class="rail-land"></div><div class="rail-posts"></div>
                <div class="rail-sign">岡山<small>OKAYAMA</small></div>
              </div>
              <section class="rail-ticket">
                <small>山陽本線　／　岡山行き</small>
                <div class="rail-stops">${stops.map(name=>'<span>'+name+'</span>').join('')}</div>
                <p id="railMessage" role="status"></p>
                <button id="skipRail" class="mg-btn dark">到着までスキップ</button>
              </section></div>`;
            body.scrollTop = 0;
            const skip = body.querySelector('#skipRail');
            skip.focus({preventScroll:true});
            const room = body.querySelector('.rail-room');
            const messages = ['尾道駅を出発。海沿いの線路を東へ。','福山駅。ホームの向こうに福山城が見える。','岡山県に入った。笠岡を過ぎて田園風景が続く。','倉敷駅。お母さんから「駅まで迎えに行くよ」と連絡が来た。','岡山駅に到着。改札を出て、迎えの車で南区へ。'];
            const finish = () => {
              if (!boarding || arrived) return;
              clearTimeout(timer);
              arrived = true;
              // Commit the cost only at arrival so backing out never loses a fare.
              if (help) r.hp = clampHp(r.hp - 26);
              else cur.walletYen -= 800;
              addDiary('尾道駅から岡山駅へ。岡山市南区の実家に帰省。'+(help?'駅で手伝い HP−26':'乗車券 ¥800'));
              core.persist(false);
              refreshMeta();
              document.getElementById('subViewTitle').textContent='実家 ｜ 岡山市南区';
              render();
              body.scrollTop=0;
              document.getElementById('subViewTitle').focus({preventScroll:true});
            };
            skip.onclick = finish;
            core.sfx.init();
            const visit = i => {
              if (!boarding || arrived) return;
              room.querySelectorAll('.rail-stops span').forEach((el,j)=>el.classList.toggle('passed',j<=i));
              room.querySelector('#railMessage').textContent=messages[i];
              document.getElementById('subViewTitle').textContent=i===4?'岡山駅 ｜ 到着':'山陽本線 ｜ 岡山行き';
              if (i===4) room.classList.add('at-station');
              if (i===0 || i===4) {
                (i===0?[523,659,784]:[784,659,523]).forEach((f,j)=>core.sfx.tone(f,.32,'sine',.065,null,j*.14));
              }
              timer=setTimeout(i===4?finish:()=>visit(i+1),mild?650:i===4?2100:1450);
            };
            visit(0);
          };
          body.querySelector('#goParentsTrain').onclick=()=>board(false);
          body.querySelector('#helpAtStation').onclick=()=>board(true);
          return;
        }

        const loan50Prob = Math.max(5, Math.min(95, Math.round(r.momTrust * 0.95 - r.parentLoansTaken * 22 + r.commu * 0.25 - cur.addiction * 0.2)));
        const loan150Prob = Math.max(5, Math.min(85, Math.round(r.momTrust * 0.80 - r.parentLoansTaken * 28 + r.social * 0.30 - cur.addiction * 0.35 - 15)));

        body.innerHTML = `
          <div class="om-view om-minami om-${r.timeSlot}"><small>OKAYAMA　／　岡山市南区</small><strong>ただいま。</strong><span>実家に到着</span></div>
          <div class="mg-card" style="border-color:rgba(253,186,116,0.5);">
            <div style="font-size:12.5px;font-weight:900;color:#fdba74;">🏡 居間 — お母さん「あら順ちゃん！ちゃんと食べてるの？」</div>
            <div style="font-size:11px;color:#cbd5e1;">
              親の信用度: <strong style="color:${r.momTrust >= 45 ? '#5ef29d' : '#ff6b81'};">${r.momTrust}%</strong> ／ 親借入歴: <strong>${r.parentLoansTaken}回</strong>
            </div>
          </div>

          <div class="mg-card">
            <button class="mg-btn green" id="momDinnerBtn">手料理を食べて、おかずを持ち帰る<br><small style="opacity:0.85;">HP+55 / 正気+22% / 3日間食費無料!! / 親の信用+8 / ⏰約4時間</small></button>
            <button class="mg-btn gold" id="askPocketBtn" ${r.pocketCooldown > 0 ? 'disabled' : ''}>💴 「教科書代が…」とお小遣いをねだる (+¥5k〜20k / ⏰約4時間)</button>
            <button class="mg-btn cyan" id="talkParentsBtn">両親と近況を話す (コミュ+5 / 適応+5 / 信用+15 / ⏰約4時間)</button>
            <button class="mg-btn dark" id="searchOldRoomBtn" ${remainingLoots.length === 0 ? 'disabled' : ''}>🔍 昔の自分の部屋を漁る (残お宝 ${remainingLoots.length}/${ROOM_TREASURES.length} / ⏰約4時間)</button>
          </div>
          <div class="mg-card" style="border-color:rgba(255,210,76,0.45);">
            <div style="font-size:12px;font-weight:900;color:#ffe285;">両親に借り入れを相談する</div>
            <div class="mg-row2">
              <button class="mg-btn gold" id="borrowParent50" ${r.parentLoanCooldown > 0 ? 'disabled' : ''}>🙏 ¥50,000借りる<br><small style="opacity:0.85;">成功率 約${loan50Prob}% / ⏰約4時間</small></button>
              <button class="mg-btn red" id="borrowParent150" ${r.parentLoanCooldown > 0 ? 'disabled' : ''}>🙇 ¥150,000借りる<br><small style="opacity:0.85;">成功率 約${loan150Prob}% / ⏰約4時間</small></button>
            </div>
            <div style="font-size:10px;color:#94a3b8;">
              ${r.parentLoanCooldown > 0 ? `※次の借入相談はあと ${r.parentLoanCooldown}日後` : '※断られると父が激怒し5日間実家出禁＋正気ダウン！成功しても信用が大きく低下します。'}
            </div>
          </div>

        `;

        const tryParentLoan = (amount, probPct) => {
          core.sfx.init();
          if (Math.random() * 100 < probPct) {
            cur.walletYen += amount;
            r.parentLoansTaken += 1;
            r.parentLoanCooldown = 7;
            r.momTrust = clamp100(r.momTrust - (amount >= 150000 ? 35 : 22));
            core.sfx.cashCount();
            core.shiftPsyche(-5, -4);
            addDiary(`🙏 両親に頭を下げて ¥${amount.toLocaleString()} を無利子で借りた…(親の信用低下)`);
            showToast(`🙏 父「これが最後だぞ…必ず立て直せ」 +¥${amount.toLocaleString()}借りた！`);
          } else {
            r.parentsBanDays = 5;
            r.momTrust = clamp100(r.momTrust - 18);
            core.shiftPsyche(-16, 4);
            core.sfx.puchun();
            addDiary(`💔 両親に ¥${amount.toLocaleString()} の借入を頼んだが激怒され門前払い(5日出禁)`);
            showToast('💢 父「お前の目を見ればわかる！どうせギャンブルだろ！一円も貸さん!!」(5日間出禁)');
          }
          advanceTimeSlot(1);
          closeSubView();
        };

        body.querySelector('#borrowParent50').addEventListener('click', () => tryParentLoan(50000, loan50Prob));
        body.querySelector('#borrowParent150').addEventListener('click', () => tryParentLoan(150000, loan150Prob));

        core.sfx.playSceneBgm?.('family');
        body.querySelector('#momDinnerBtn').addEventListener('click', () => {
          window.__JUN_PORT?.feed(cur);
          r.hp = clampHp(r.hp + 55); r.momFoodDays = Math.max(r.momFoodDays, 3); r.momTrust = clamp100(r.momTrust + 8);
          core.shiftPsyche(22, -6); core.sfx.chucker();
          addDiary('実家でお母さんの手料理を爆食い！タッパーおかず3日分ゲット');
          showToast('🍛 お母さんの手料理うますぎる…！(HP+55 / 3日食費無料)');
          advanceTimeSlot(1); closeSubView();
        });

        body.querySelector('#askPocketBtn').addEventListener('click', () => {
          core.sfx.init();
          if (r.momTrust < 38 && Math.random() < 0.72) {
            r.parentsBanDays = 5; r.momTrust = clamp100(r.momTrust - 15);
            core.shiftPsyche(-15, 4); core.sfx.puchun();
            addDiary('💢 実家でお小遣いをねだりお父さんにバレて5日間出禁!!');
            showToast('💢 父「またパチンコ行っただろ!! 帰れ!!」(5日間出禁)');
            advanceTimeSlot(1); closeSubView(); return;
          }
          const amt = r.momTrust >= 75 ? 15000 + Math.floor(Math.random() * 6) * 1000 : r.momTrust >= 50 ? 8000 + Math.floor(Math.random() * 5) * 1000 : 5000;
          cur.walletYen += amt; r.momTrust = clamp100(r.momTrust - 20); r.pocketCooldown = 5;
          core.sfx.cashCount(); core.shiftPsyche(-4, 5);
          addDiary(`実家でお母さんから「内緒よ」とお小遣い +¥${amt.toLocaleString()} をもらった…`);
          showToast(`💴 お母さん「お父さんには内緒よ…」 +¥${amt.toLocaleString()}!!`);
          advanceTimeSlot(1); closeSubView();
        });

        body.querySelector('#talkParentsBtn').addEventListener('click', () => {
          shiftSocialStats(5, 5); r.momTrust = clamp100(r.momTrust + 15);
          core.shiftPsyche(10, -4); core.sfx.chucker();
          addDiary('実家で両親とちゃんと会話した（コミュ力+5 / 社会適応+5 / 信用+15）');
          showToast('💬 ぎこちないが親と目を見て話せた！コミュ+5 / 適応+5 / 信用+15！');
          advanceTimeSlot(1); closeSubView();
        });

        body.querySelector('#searchOldRoomBtn').addEventListener('click', () => {
          const pick = remainingLoots[0]; if (!pick) return;
          r.roomLootFound[pick.id] = true; cur.walletYen += pick.yen;
          core.shiftPsyche(pick.sanity, 0); core.sfx.jackpotFanfare();
          addDiary(`実家の部屋発掘: ${pick.name} (+¥${pick.yen.toLocaleString()})`);
          showToast(`🔍 ${pick.msg}`);
          advanceTimeSlot(1); closeSubView();
        });
      };
      render();
    }, () => { boarding=false; clearTimeout(timer); });
  }

  // =========================================================
  // 👔 CAREER & INTERVIEW BATTLE
  // =========================================================
  function openCareerView() {
    const rpg = ensureRpgState(core.getSave());
    if (rpg.timeSlot > 2) { showToast('🏢 ハローワーク＆面接センターは夕方で終了！朝〜夕に来よう。'); return; }

    openSubView('👔 キャリア・面接センター', (body, refreshMeta) => {
      let interview = null;
      const QUESTIONS = [
        {
          q: '面接官「履歴書を見ると大学がほぼ休学・空白期間ですね。何をされていましたか？」',
          opts: [
            { text: '「えっ、あ、その…家でドパロワとか…パチンコを少し…」', reqCommu: 0, reqSocial: 0, pts: 0, fb: '面接官の目が凍りついた…' },
            { text: '「生活費を稼ぐため深夜スーパーでシフトに入っていました」', reqCommu: 22, reqSocial: 20, pts: 2, fb: '面接官「なるほど、生活力はありそうですね」' },
            { text: '「経済的事情でハローズ夜勤を軸に現場業務を学び、再起の計画を立てていました！」', reqCommu: 45, reqSocial: 40, pts: 4, fb: '面接官「おお、しっかりした受け答えですね!!」' }
          ]
        },
        {
          q: '面接官「スーパー『ハローズ』の夜勤で身についた強みはありますか？」',
          opts: [
            { text: '「ボソボソ…半額シールを貼るのが早いです…（目を逸らす）」', reqCommu: 0, reqSocial: 0, pts: 0, fb: '面接官「もう少し大きい声でお願いできますか…」' },
            { text: '「深夜帯の品出しと時間管理、基本的な接客対応ができます」', reqCommu: 28, reqSocial: 28, pts: 2, fb: '面接官「地道な継続力は評価できますね」' },
            { text: '「限られた人員で売場改善と深夜クレーマー対応まで回せるストレス耐性です！」', reqCommu: 52, reqSocial: 48, pts: 4, fb: '面接官「素晴らしい!! 即戦力になりそうです！」' }
          ]
        },
        {
          q: '面接官（圧迫）「正直、君は社会経験が浅いよね。本当にうちで続けられるの？」',
          opts: [
            { text: '「す、すみません…やっぱり無理かもです…」', reqCommu: 0, reqSocial: 0, pts: 0, fb: '面接官「自信がない方はちょっと…」' },
            { text: '「未熟ですが、まずは遅刻せず毎日出社して仕事を覚えます」', reqCommu: 32, reqSocial: 34, pts: 2, fb: '面接官「誠実さは伝わりました」' },
            { text: '「はい！背水の陣で借金返済と自立を目指しており、誰より粘り強く食らいつきます!!」', reqCommu: 55, reqSocial: 55, pts: 4, fb: '面接官「その覚悟、買いました!!」' }
          ]
        }
      ];

      const render = () => {
        const cur = core.getSave();
        const r = ensureRpgState(cur);
        const car = CAREERS[r.career] || CAREERS.student;

        if (interview) {
          const qObj = QUESTIONS[interview.step];
          body.innerHTML = `
            <div class="mg-card" style="border-color:#60a5fa;">
              <div style="font-size:11px;font-weight:900;color:#93c5fd;">👔 ${interview.target === 'halows_mgr' ? 'ハローズ正社員登用面接' : '中小企業・正社員採用面接'} (${interview.step + 1} / 3問目)</div>
              <div style="font-size:12.5px;font-weight:900;line-height:1.5;color:#fff;">${qObj.q}</div>
              <div style="font-size:10.5px;color:#fde68a;">💬コミュ力 ${r.commu} ／ 👔社会適応 ${r.social} ／ 獲得点 ${interview.score}</div>
            </div>
            <div class="mg-card" id="ivOpts"></div>
          `;
          const optBox = body.querySelector('#ivOpts');
          qObj.opts.forEach((op, idx) => {
            const locked = r.commu < op.reqCommu || r.social < op.reqSocial;
            const btn = document.createElement('button');
            btn.className = 'mg-btn ' + (idx === 2 ? 'gold' : idx === 1 ? 'cyan' : 'dark');
            btn.disabled = locked; btn.style.textAlign = 'left';
            btn.innerHTML = `${locked ? `🔒 [要 コミュ${op.reqCommu}/適応${op.reqSocial}] ` : ''}${op.text}`;
            btn.addEventListener('click', () => {
              interview.score += op.pts;
              showToast(op.fb); core.sfx.init(); core.sfx.nailClink();
              interview.step += 1;
              if (interview.step >= QUESTIONS.length) {
                const needScore = interview.target === 'halows_mgr' ? 7 : 8;
                if (interview.score >= needScore) {
                  r.career = interview.target;
                  shiftSocialStats(8, 10); core.shiftPsyche(20, -10); core.sfx.jackpotFanfare();
                  addDiary(`🎉 面接合格!! ${CAREERS[r.career].label} (月収¥${(CAREERS[r.career].monthly / 10000)}万) へ昇格!!`);
                  showToast(`🎉 採用内定!! 月収¥${CAREERS[r.career].monthly.toLocaleString()}へ昇格!!`);
                } else {
                  r.interviewsFailed += 1;
                  shiftSocialStats(4, 5); core.shiftPsyche(-10, 2); core.sfx.puchun();
                  addDiary(`📩 お祈りメール…だが場数でコミュ+4/適応+5 (${interview.score}/${needScore})`);
                  showToast(`📩 お祈りメール…(${interview.score}/${needScore}) 場数でコミュ+4/適応+5！`);
                }
                r.hp = clampHp(r.hp - 18); interview = null;
                advanceTimeSlot(1); closeSubView();
              } else render();
            });
            optBox.appendChild(btn);
          });
          return;
        }

        const isRegular = r.career === 'regular' || r.career === 'halows_mgr';
        body.innerHTML = `
          <div class="mg-card" style="border-color:rgba(96,165,250,0.45);">
            <div style="font-size:12.5px;font-weight:900;color:#93c5fd;">👔 現在の身分: ${car.label}</div>
            <div style="font-size:11px;line-height:1.55;color:#cbd5e1;">
              ${car.desc}<br>
              💬 コミュ力: <strong>${r.commu}/100</strong> ／ 👔 社会適応: <strong>${r.social}/100</strong>
            </div>
          </div>

          ${isRegular ? `
          <div class="mg-card" style="border-color:#4ade80;">
            <div style="font-size:12px;font-weight:900;color:#6ee7b7;">🏢 正社員・本業出勤</div>
            <button class="mg-btn green" id="regularWorkBtn">💼 本業へ出勤してバリバリ働く<br><small style="opacity:0.85;">残業手当 +¥5,500〜¥8,000 / コミュ+3 / 適応+4 / HP-24 / ⏰約4時間</small></button>
          </div>` : `
          <div class="mg-card">
            <div style="font-size:12px;font-weight:900;color:#ffe285;">🎯 キャリアチェンジ＆面接チャレンジ</div>
            <button class="mg-btn gold" id="tryRegularIv">👔 中小企業の正社員面接を受ける (月収22万円!!)<br><small style="opacity:0.88;">合格ライン 8点 / 推奨 コミュ45・適応40以上 / ⏰約4時間</small></button>
            <button class="mg-btn cyan" id="tryHalowsIv" ${r.halowsShifts < 3 ? 'disabled' : ''}>🛒 ハローズ正社員副店長試験 (月収24万円!! / 要夜勤${r.halowsShifts}/3回)<br><small style="opacity:0.88;">合格ライン 7点 / 推奨 コミュ45・適応40以上 / ⏰約4時間</small></button>
            ${r.career === 'student' && !(freeLife() && window.__JUN_CAMPUS?.status(cur).mode==='graduated') ? `<button class="mg-btn red" id="dropoutBtn">📝 大学を自主中退してフリーターになる (月収10万→12万)<br><small style="opacity:0.88;">⚠️ 取り消し不可。もう一度押すと確定</small></button>` : ''}
          </div>`}

          <div class="mg-card">
            <button class="mg-btn dark" id="helloWorkSeminar">📖 ハローワーク模擬面接＆マナー講座 (無料 / コミュ+6・適応+7 / HP-15 / ⏰約4時間)</button>
          </div>
        `;

        const rw = body.querySelector('#regularWorkBtn');
        if (rw) rw.addEventListener('click', () => {
          const bonus = 5500 + Math.floor(Math.random() * 26) * 100;
          cur.walletYen += bonus; r.workDays += 1; r.hp = clampHp(r.hp - 24);
          shiftSocialStats(3, 4); core.shiftPsyche(-5, 3); core.sfx.cashCount();
          addDiary(`正社員の本業出勤！残業手当 +¥${bonus.toLocaleString()}`);
          showToast(`💼 お疲れ様！残業手当 +¥${bonus.toLocaleString()}!!`);
          advanceTimeSlot(1); closeSubView();
        });
        const iv1 = body.querySelector('#tryRegularIv');
        if (iv1) iv1.addEventListener('click', () => { interview = { target: 'regular', step: 0, score: 0 }; render(); });
        const iv2 = body.querySelector('#tryHalowsIv');
        if (iv2) iv2.addEventListener('click', () => { interview = { target: 'halows_mgr', step: 0, score: 0 }; render(); });
        const drop = body.querySelector('#dropoutBtn');
        let dropoutArmed = false;
        if (drop) drop.addEventListener('click', () => {
          if (!dropoutArmed) {
            dropoutArmed = true;
            drop.innerHTML = '⚠️ 本当に大学を中退する？<br><small>取り消し不可。確定するならもう一度押す</small>';
            return;
          }
          r.career = 'freeter'; core.shiftPsyche(-12, 4); shiftSocialStats(0, 6); core.sfx.gavelSlam();
          addDiary('📝 大学へ退学届を提出！『大学中退フリーター(月収12万)』へ転身した！');
          showToast('🧢 大学を中退してフリーターに！月収12万円へUP！');
          core.persist(true); refreshMeta(); render();
        });
        if (freeLife()) window.__JUN_CAREER?.appendEntry(body);
        body.querySelector('#helloWorkSeminar').addEventListener('click', () => {
          r.hp = clampHp(r.hp - 15); shiftSocialStats(6, 7); core.shiftPsyche(4, -5); core.sfx.chucker();
          addDiary('ハローワーク模擬面接＆マナー講座に参加（コミュ+6 / 適応+7）');
          showToast('📖 挨拶とお辞儀が上達した！コミュ力+6 / 社会適応+7!!');
          advanceTimeSlot(1); closeSubView();
        });
      };
      render();
    });
  }

  // =========================================================
  // 🏠 HOME (ボロアパート — 起床後の出発拠点!)
  // =========================================================
  // Onomichi station square. Keep the catch and journal inside the existing RPG save.
  const shoreFish = ['アジ','シロギス','カサゴ','メバル','アナゴ','マダイ'];
  function shoreLife(r) {
    if (!r.onomichi) r.onomichi = {basket:[], album:[], visits:0};
    return r.onomichi;
  }

  function openShoreFishing() {
    let session;
    openSubView('尾道駅前 ｜ 岸壁釣り', (body, refresh) => {
      const save=core.getSave(), rpg=ensureRpgState(save), life=shoreLife(rpg);
      const slot=rpg.timeSlot, day=save.day;
      const fresh=()=>core.getSave()===save&&save.day===day&&rpg.timeSlot===slot;
      const host=document.createElement('section');
      body.append(host);
      const sky=window.__JUN_PORT?.calendar(day);
      session=window.__JUN_SHORE_UI.mount(host,{
        core,slot,weather:sky?.weather||'晴れ',weatherKey:sky?.weatherKey,weatherLabel:sky?.weatherLabel,
        season:freeLife()?sky?.season:null,
        timeLabel:TIME_SLOTS[slot].label,fishNames:shoreFish,
        canCast:()=>fresh()&&life.basket.length<6,
        onBack:openQuay,onAgain:openShoreFishing,
        onFinish(outcome,message){
          if(!outcome.started||!fresh())return '釣行をやり直してください。魚かごと時間は変更されませんでした。';
          const id=outcome.fishId;
          if(outcome.phase==='landed'&&Number.isInteger(id)&&shoreFish[id]){
            if(life.basket.length<6){
              life.basket.push(id);
              if(!life.album.includes(id))life.album.push(id);
              message=shoreFish[id]+'をタモ網で取り込み、魚かごに入れました。';
            }else message='魚かごが満杯だったため、魚は海に戻しました。';
          }
          addDiary('尾道水道で岸壁釣り。'+message);
          advanceTimeSlot(1);
          refresh();
          return message+'　魚かご '+life.basket.length+'/6';
        }
      });
    },()=>session?.dispose());
  }

  function openChannelFireworks() {
    const fireworks=window.__JUN_CHANNEL_FIREWORKS, calendar=window.__JUN_LIFE_CALENDAR;
    if(!fireworks?.availability(core,calendar)?.ready)return;
    let session;
    openSubView('尾道駅前 ｜ 尾道水道の花火大会',body=>{
      const host=document.createElement('section');body.append(host);
      session=fireworks.mount(host,{core,calendar,onBack:()=>{
        openQuay();
        document.getElementById('quayFireworks')?.focus({preventScroll:true});
      }});
    },()=>session?.dispose());
  }

  function openQuayFerry(fromTsuchido = false) {
    if (!freeLife() || !window.__JUN_FERRY) return;
    let scene;
    openSubView('尾道水道 ｜ 向島への渡船', (body) => {
      const save = core.getSave(), slot = ensureRpgState(save).timeSlot;
      const sky = window.__JUN_PORT?.calendar(save.day);
      const host = document.createElement('section');
      body.append(host);
      scene = window.__JUN_FERRY.mount(host, {
        slot, timeLabel:TIME_SLOTS[slot]?.label, weather:sky?.weather, weatherKey:sky?.weatherKey,
        weatherLabel:sky?.weatherLabel, mild:save.settings?.flashLevel==='mild', fromTsuchido:fromTsuchido===true,
        onShopChange:shop=>core.sfx.playSceneBgm?.(shop?'island_shop':'harbor'),
        onBack:()=>{openQuay();(document.getElementById(fromTsuchido===true?'quayFerryKenkichi':'quayFerry')||document.getElementById('quayFerry'))?.focus({preventScroll:true});}
      });
    }, ()=>scene?.dispose());
  }

  function createTownMealCounter(expected, venue, closed) {
    let settled=false;
    const availability=(meal)=>{
      const s=core.getSave(), now=readTownClock(s);
      if(!freeLife()||s!==expected||!now||!window.__JUN_PORT?.feed||
          core.canReplaceSave?.()===false) return 'このタブでは会計できません。再読み込みしてください。';
      return closed(now)||(meal&&s.walletYen<meal.price?`財布に¥${meal.price}ありません。注文はできません。`:'');
    };
    const settle=(meal)=>{
      const reason=availability(meal);
      if(settled||reason) return {ok:false,message:reason||'支払い済みです。'};
      const s=expected,r=ensureRpgState(s),now=readTownClock(s);
      const route=window.__JUN_TOWN_CLOCK.plan(s,Math.min(meal.minutes,now.minutesToNextBoundary));
      if(!route) return {ok:false,message:'時刻が進められません。料金はかかりません。'};
      settled=true;
      const before=r.hp;
      const eat=()=>{
        s.walletYen-=meal.price;
        window.__JUN_PORT.feed(s);
        r.hp=clampHp(before+meal.hp);
        addDiary(`${venue}で${meal.label}を食べた（−¥${meal.price}）`);
      };
      let saved;
      if(route.boundaries.length){
        saved=advanceTimeSlot(1,{[TOWN_MINUTE_BOUNDARY]:route.boundaries[0],
          [TOWN_BOUNDARY_MEAL]:eat,skipHappening:true})!==false;
      }else{
        r.townClockAt=route.to.stamp;
        eat();
        saved=core.persist(false)!==false;
        core.syncAll();
      }
      return {ok:true,hp:r.hp-before,time:route.to.label,saved};
    };
    return {availability,settle};
  }

  function openRamenShop() {
    const shop=window.__JUN_RAMEN_SHOP;
    if(!freeLife()||!shop||!window.__JUN_PORT?.feed)return;
    const expected=core.getSave(),meal={label:'尾道ラーメン',price:shop.price,hp:shop.hp,minutes:shop.minutes};
    const counter=createTownMealCounter(expected,'中華そば 潮路',now=>now.slot===4?'閉店しました。9:00から開店します。':'');
    let scene;
    openSubView('尾道駅前 ｜ 中華そば 潮路',(body,refresh)=>{
      const host=document.createElement('div');
      body.append(host);
      scene=shop.mount(host,{
        availability:()=>counter.availability(meal),mild:expected.settings?.flashLevel==='mild',
        settle:()=>{
          const result=counter.settle(meal);
          if(result.ok)refresh();
          return result;
        }
      });
    },()=>scene?.dispose(),{
      backLabel:'← 海岸通りへ戻る',
      returnTo:()=>{openQuay();document.getElementById('quayRamen')?.focus({preventScroll:true});}
    });
  }

  function openQuayCafe() {
    const cafe=window.__JUN_WHARF_CAFE;
    if(!freeLife()||!cafe?.mount)return;
    let scene;
    openSubView('尾道駅前 ｜ 波止場喫茶',body=>{
      const s=core.getSave(),host=document.createElement('section');
      body.append(host);
      scene=cafe.mount(host,{dusk:ensureRpgState(s).timeSlot>=2,mild:s.settings?.flashLevel==='mild'});
    },()=>scene?.dispose(),{
      backLabel:'← 海岸通りへ戻る',
      returnTo:()=>{openQuay();document.getElementById('quayCafe')?.focus({preventScroll:true});}
    });
  }

  function openQuay() {
    let frame = 0, live = true;
    openSubView('尾道駅前 ｜ 海岸通り', (body, refresh) => {
      const s = core.getSave(), r = ensureRpgState(s), life = shoreLife(r);
      const render = (message = '') => {
        if (!live) return;
        const slot = r.timeSlot, fish = shoreFish[slot], n = life.visits;
        const quickOpen=body.querySelector('#quayQuick')?.open;
        body.innerHTML = `
          <div class="om-view om-sea om-${slot}">
            <i class="om-float" hidden aria-hidden="true"></i>
            <small>ONOMICHI　／　尾道水道</small>
            <strong>${['朝の渡し船','昼下がりの桟橋','夕凪の向島','対岸の灯り','波音だけの岸壁'][slot]}</strong>
            <span>${TIME_SLOTS[slot].label}　·　${fish}の時間</span>
          </div>
          <section class="om-panel">
            <button class="mg-btn dark" id="stationRail">山陽本線　岡山行き　／　実家に帰る →</button>
          </section>
          ${freeLife() && (window.__JUN_RAMEN_SHOP || window.__JUN_WHARF_CAFE) ? `<section class="om-panel" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:6px">
            ${window.__JUN_RAMEN_SHOP ? '<button class="mg-btn dark" id="quayRamen" type="button">中華そば 潮路　／　尾道ラーメン →</button>' : ''}
            ${window.__JUN_WHARF_CAFE ? '<button class="mg-btn dark" id="quayCafe" type="button">波止場喫茶　／　店内の見学 →</button>' : ''}
          </section>` : ''}
          ${freeLife() && window.__JUN_FERRY ? `<section class="shore-quay-card">
            <h3>渡船で向島へ</h3>
            ${r.kenkichiArrival==='kenkichi'||r.kenkichiArrival==='tomihama'?
              '<p>向島の最後に下船した桟橋から再開します。</p><button class="mg-btn cyan" type="button" id="quayFerry">向島の桟橋に戻る</button>':
              '<p>駅前からは富浜へ。土堂からは兼吉へ渡れます。</p><button class="mg-btn cyan" type="button" id="quayFerry">駅前→富浜の桟橋へ（無料体験）</button><button class="mg-btn dark" type="button" id="quayFerryKenkichi">土堂→兼吉の桟橋へ（徒歩 ¥100・自転車込み ¥110）</button>'}
          </section>` : ''}
          <section class="shore-quay-card">
            <h3>岸壁で竿を出す</h3>
            <p>座った目線で潮を見て、仕掛け選びからタモ網での取り込みまで。</p>
            <button class="mg-btn cyan" type="button" id="quayFishing">岸壁に腰掛けて釣る</button>
          </section>
          <details class="om-panel shore-quay-old" id="quayQuick" ${quickOpen?'open':''}>
            <summary>簡易釣り（従来の操作）</summary>
            <p id="shoreNote" role="status">${message || '針を落とし、白い目印が水色の帯に入ったら引こう。中央の金色でマダイ。'}</p>
            <div class="om-track"><i></i><em id="shoreLine"></em></div>
            <button class="mg-btn cyan" id="castLine">竿を出す　·　約4時間</button>
            <p>魚かご ${life.basket.length}/6　·　釣った魚は自宅で料理できます。</p>
          </details>
          <section class="om-panel">
            <b>三毛猫のミカン　${'♥'.repeat(Math.min(5,n))}${'♡'.repeat(Math.max(0,5-n))}</b>
            <p>${n>=5?'足元にすり寄って、帰り道を一緒に歩きたがっている。':n>=2?'ベンチに座ると、膝の上で丸くなった。':n?'今日は少し近くまで来てくれた。':'渡船乗り場の日陰から、じっとこちらを見ている。'}</p>
            <button class="mg-btn dark" id="shareFish" ${!life.basket.length||life.fed===s.day?'disabled':''}>${life.fed===s.day?'今日はおなかいっぱい':'魚を一匹分ける　·　1日1回'}</button>
          </section>
          <section class="om-panel"><b>尾道の釣り手帳　${life.album.length}/6</b>
          <div class="om-book">${shoreFish.map((name,i)=>`<span class="${life.album.includes(i)?'caught':''}">${life.album.includes(i)?name:'？'}<small>${i===5?'金色':TIME_SLOTS[i].label}</small></span>`).join('')}</div></section>`;
        if (freeLife()) window.__JUN_CHANNEL_FIREWORKS?.install(body.querySelector('.om-sea'),{
          core,calendar:window.__JUN_LIFE_CALENDAR,onEnter:openChannelFireworks
        });
        body.querySelector('#stationRail').onclick=openParentsView;
        body.querySelector('#quayRamen')?.addEventListener('click',openRamenShop);
        body.querySelector('#quayCafe')?.addEventListener('click',openQuayCafe);
        body.querySelector('#quayFishing').onclick=openShoreFishing;
        body.querySelector('#quayFerry')?.addEventListener('click',openQuayFerry);
        body.querySelector('#quayFerryKenkichi')?.addEventListener('click',()=>openQuayFerry(true));
        const btn=body.querySelector('#castLine'), line=body.querySelector('#shoreLine'), note=body.querySelector('#shoreNote');
        let start=null, pos=0;
        const move=now=>{
          pos=1-Math.abs(((now-start)/1350)%2-1);
          line.style.left=(pos*100)+'%';
          frame=requestAnimationFrame(move);
        };
        btn.onclick=()=>{
          if(life.basket.length>=6){note.textContent='魚かごが満杯。自宅で料理するか、ミカンに分けよう。';return}
          if(start===null){
            body.querySelector('.om-float').hidden=false;
            start=performance.now(); move(start);
            note.textContent='水色の帯に合わせて引こう。金色ならマダイ！';
            btn.textContent='引き上げる！';return;
          }
          cancelAnimationFrame(frame);
          btn.disabled=true;
          const diff=Math.abs(pos-.5), id=diff<.04?5:slot;
          let result='魚に逃げられた。次はもう少し待ってみよう。';
          if(diff<=.19){
            life.basket.push(id);
            if(!life.album.includes(id)) life.album.push(id);
            result=shoreFish[id]+'を釣った！ 魚かごに入れた。';
            core.sfx.chucker();
          }
          addDiary('尾道水道で釣り。'+result);
          advanceTimeSlot(1);
          if(live){refresh();render(result)}
        };
        body.querySelector('#shareFish').onclick=()=>{
          if(!life.basket.length||life.fed===s.day)return;
          cancelAnimationFrame(frame);
          life.basket.shift();life.fed=s.day;life.visits++;
          s.sanity=clamp100(s.sanity+5);
          addDiary('駅前でミカンに魚を分けた。');
          core.persist(false);render('ミカンが喉を鳴らした。正気が5回復。');
        };
      };
      render();
    },()=>{live=false;cancelAnimationFrame(frame)});
  }

  function openHomeView(fromPrologue = false, resume = null) {
    let apartment, roomView = resume?.roomView;
    const home=freeLife()?window.__JUN_HOUSING?.current(core.getSave()):null;
    const property=home?.id!=='original'?home:null;
    openSubView(property ? '自宅 ｜ '+property.title : '坂の上の自宅 ｜ 六畳一間', (body, refreshMeta) => {
      const render = () => {
        if (apartment) {
          roomView = apartment.snapshot();
          apartment.dispose();
          apartment = null;
        }
        const quickOpen = body.querySelector('.apt-quick')?.open ?? resume?.quickOpen;
        const s = core.getSave();
        const rpg = ensureRpgState(s);
        const slot = TIME_SLOTS[rpg.timeSlot];
        const life=shoreLife(rpg);
        const canPlanCampus=freeLife()&&window.__JUN_UI?.openCampusCalendar&&window.__JUN_CAMPUS?.status(s).mode==='active';
        body.innerHTML = `
          <section class="apt-first-actions" aria-label="自宅からすぐにできること">
            ${fromPrologue ? '<p>朝食を作るなら「台所」、外出するなら「玄関から街へ」。</p>' : ''}
            <div>
              <button class="mg-btn green" id="homeCookingQuickBtn" type="button">台所</button>
              <button class="mg-btn gold" id="leaveRoomToTownBtn" type="button">玄関から街へ</button>
              <button class="mg-btn cyan" id="homeQuay" type="button">駅前の海釣り</button>
            </div>
          </section>
          <section class="apt-host" aria-label="坂の上のアパート"></section>
          ${freeLife()&&setouchiCardAvailable()?'<section class="mg-card" style="border-color:#b48b5b80"><b style="color:#efd8ae">自宅のコレクション</b><button class="mg-btn dark" id="homeCardDisplayBtn" type="button" style="min-height:44px;width:100%;margin-top:6px">所持カードの展示棚</button></section>':''}
          <details class="apt-quick" open>
          <summary>クイックメニュー（料理・休養・着替え）</summary>
          ${canOpenJunTrade()?'<button class="mg-btn dark" id="homeJunTradeBtn" type="button" style="min-height:44px">自宅PCでJUN TRADE</button>':''}
          ${canPlanCampus?'<button class="mg-btn dark" id="homeCampusAgendaBtn" type="button" style="min-height:44px">スマホで明日の大学を確認</button>':''}
          <div class="om-view om-flat om-${rpg.timeSlot}"><small>ONOMICHI　／　駅裏の坂道</small>
          <strong>${property?.title || ['汽笛の聞こえる朝','窓辺の昼休み','西日の差す六畳','夜勤前のひと息','静かな坂の上'][rpg.timeSlot]}</strong>
          <span>DAY ${s.day}　·　${slot.label}</span></div>
          <div class="om-panel">
            <b>尾道水道の魚かご　${life.basket.length}/6</b>
            <p>坂を下ればハローズとゲーセン。駅前で魚を釣って、今夜のおかずにしよう。</p>
            <div class="mg-row2"><button class="mg-btn dark" id="cookFish" ${life.basket.length?'':'disabled'}>${life.basket.length?shoreFish[life.basket[0]]+'を料理 ・ HP+15':'魚かごは空'}</button></div>
          </div>
          <div class="mg-card">
            <div style="font-size:12px;font-weight:900;color:#c4b5fd;">${slot.icon} ${property?.title || '坂の上のアパート'}</div>
            <div style="font-size:11px;color:#cbd5e1;line-height:1.55;">
              ティッシュ残 <strong>${rpg.tissues}箱</strong> ／ HP <strong>${rpg.hp}</strong> ／ 正気 <strong>${s.sanity}%</strong> ／ コミュ力 <strong>${rpg.commu}</strong>
            </div>
            <div class="mg-row2">
              <button class="mg-btn cyan" id="homeWardrobeBtn">👗 髪〜靴下を着替える</button>
            </div>
          </div>

          <div class="mg-card" style="border-color:rgba(167,139,250,0.45);">
            <div style="font-size:12px;font-weight:900;color:#ffd24c;">⚔️ 戦略ゲーム『ドパロワ』(クラロワ風)</div>
            <div style="font-size:11px;color:#cbd5e1;">🏆 ${rpg.royaleTrophies} (${rpg.royaleWins}勝${rpg.royaleLosses}敗 / デッキLv.${rpg.royaleDeckLevel})</div>
            <button class="mg-btn gold" id="launchRoyaleBtn">⚔️ 『ドパロワ』ランクマッチ開始</button>
          </div>

          <div class="mg-card" style="border-color:rgba(96,165,250,0.45);">
            <div style="font-size:12px;font-weight:900;color:#93c5fd;">🪞 コミュ障克服・自宅こっそり特訓 (無料)</div>
            <button class="mg-btn cyan" id="mirrorTrainBtn">🪞 鏡の前で笑顔＆発声トレーニング<br><small style="opacity:0.88;">コミュ+4 / 適応+3 / HP-8 / ⏰約4時間（同日3回目から効果低下）</small></button>
          </div>

          <div class="mg-card" style="border-color:rgba(244,114,182,0.42);">
            <div style="font-size:12px;font-weight:900;color:#f9a8d4;">🧻 深夜の自己発散・賢者タイム (累計 ${rpg.selfReliefCount}回)</div>
            <div class="mg-row2">
              <button class="mg-btn" id="selfReliefBtn" ${rpg.tissues <= 0 ? 'disabled' : ''}>🧻 ひとりで発散<br><small style="opacity:0.85;">正気+20% / HP-12 / ⏰約4時間</small></button>
              <button class="mg-btn dark" id="buyTissueBtn">🛒 ティッシュ5箱<br><small style="opacity:0.85;">-¥400</small></button>
            </div>
          </div>

          <div class="mg-card">
            <div style="font-size:12px;font-weight:900;color:#6ee7b7;">🍜 生活＆休養</div>
            <div class="mg-row2">
              <button class="mg-btn green" id="ramenSleepBtn">🍜 カップ麺＆爆睡<br><small style="opacity:0.85;">HP+45 / -¥300 / ⏰約4時間</small></button>
              <button class="mg-btn dark" id="stayBrokeSleepBtn">🛌 水飲んで寝る<br><small style="opacity:0.85;">HP+28 / 無料 / ⏰約4時間</small></button>
            </div>
            <button class="mg-btn cyan" id="sleepNextDayBtn">🌙 朝まで一気に寝て翌日へ (HP+65 / ⏰翌朝まで)</button>
          </div>
          </details>
        `;

        window.__JUN_PORT?.home(body);
        if(freeLife())window.__JUN_FURNITURE?.mountNav(body);
        body.querySelector('#homeQuay').onclick=()=>{closeSubView();document.getElementById('locQuay').click()};
        body.querySelector('#homeCookingQuickBtn').onclick=()=>window.__JUN_PORT?.open('kitchen');
        body.querySelector('#cookFish').onclick=()=>{
          if(!life.basket.length)return;
          const name=shoreFish[life.basket.shift()];
          window.__JUN_PORT?.feed(s);
          rpg.hp=clampHp(rpg.hp+15);
          addDiary(name+'を焼いて食べた。');core.persist(false);refreshMeta();render();
          showToast(name+'の塩焼き。ごちそうさま！');
        };
        body.querySelector('#leaveRoomToTownBtn').addEventListener('click', () => {
          travelTo('🗺️', '尾道駅前', () => closeSubView());
        });
        const openRoomWardrobe = focus => {
          if (!freeLife()) {
            window.__JUN_AVATAR?.openAvatarStudio();
            return;
          }
          const previous = { roomView: apartment?.snapshot() ?? roomView, quickOpen: body.querySelector('.apt-quick')?.open,
            scroll: body.scrollTop, focus };
          window.__JUN_AVATAR?.openAvatarStudio(null, () => openHomeView(fromPrologue, previous));
        };
        body.querySelector('#homeWardrobeBtn').addEventListener('click', () => openRoomWardrobe('#homeWardrobeBtn'));
        body.querySelector('#homeCardDisplayBtn')?.addEventListener('click',()=>{
          const previous={roomView:apartment?.snapshot()??roomView,quickOpen:body.querySelector('.apt-quick')?.open,
            scroll:body.scrollTop,focus:'#homeCardDisplayBtn'};
          openSetouchiHome(()=>openHomeView(fromPrologue,previous));
        });
        body.querySelector('#homeJunTradeBtn')?.addEventListener('click',()=>{
          const previous={roomView:apartment?.snapshot()??roomView,quickOpen:body.querySelector('.apt-quick')?.open,
            scroll:body.scrollTop,focus:'#homeJunTradeBtn'};
          openJunTrade(()=>openHomeView(fromPrologue,previous),'← 自宅へ戻る');
        });
        body.querySelector('#homeCampusAgendaBtn')?.addEventListener('click',()=>{
          const previous={roomView:apartment?.snapshot()??roomView,quickOpen:body.querySelector('.apt-quick')?.open,
            scroll:body.scrollTop,focus:'#homeCampusAgendaBtn'};
          window.__JUN_UI?.openCampusCalendar(()=>openHomeView(fromPrologue,previous),'← 自宅に戻る',true);
        });
        body.querySelector('#launchRoyaleBtn').addEventListener('click', () => {
          closeSubView();
          if (window.__JUN_LIFE) window.__JUN_LIFE.openDopaRoyale();
        });
        body.querySelector('#mirrorTrainBtn').addEventListener('click', () => {
          if (rpg.mirrorTrainDay !== s.day) { rpg.mirrorTrainDay = s.day; rpg.mirrorTrainCount = 0; }
          rpg.mirrorTrainCount += 1;
          const decayed = rpg.mirrorTrainCount >= 3;
          const commuGain = decayed ? 1 : 4;
          const socialGain = decayed ? 1 : 3;
          rpg.hp = clampHp(rpg.hp - 8); shiftSocialStats(commuGain, socialGain); core.sfx.chucker();
          addDiary(`鏡の前で「いらっしゃいませ！」「御社が第一志望です！」と発声練習（コミュ+${commuGain}/適応+${socialGain}${decayed ? '・同日特訓の逓減' : ''}）`);
          showToast(decayed ? '🪞 今日はもう声が枯れてきた…コミュ力+1 / 社会適応+1' : '🪞 発声練習！コミュ力+4 / 社会適応+3！');
          advanceTimeSlot(1); refreshMeta(); render();
        });
        body.querySelector('#selfReliefBtn').addEventListener('click', () => {
          if (rpg.tissues <= 0) return;
          core.sfx.init(); rpg.tissues -= 1; rpg.selfReliefCount += 1;
          rpg.hp = clampHp(rpg.hp - 12); core.shiftPsyche(20, -5);
          const lines = [
            '「……ふぅ。賢者タイム入った。借金100万あるのに俺は何やってんだ…」',
            '「……天井のシミが鬼頭（取り立て屋）に見えてきた。明日はちゃんと生きよう…」',
            '「……頭が澄み渡った。面接の自己PR思いついたかもしれん」'
          ];
          addDiary('ボロアパートで自己発散→賢者タイム（正気+20% / HP-12）');
          showToast(`🧻 賢者タイム… ${lines[Math.floor(Math.random() * lines.length)]}`);
          advanceTimeSlot(1); refreshMeta(); render();
        });
        body.querySelector('#buyTissueBtn').addEventListener('click', () => {
          if (s.walletYen < 400) { showToast('💸 ¥400すら足りない！'); return; }
          s.walletYen -= 400; rpg.tissues += 5; core.sfx.cashCount();
          showToast('🧻 ティッシュ5箱補充！'); core.persist(true); refreshMeta(); render();
        });
        body.querySelector('#ramenSleepBtn').addEventListener('click', () => {
          if (s.walletYen < 300) { showToast('💸 ¥300がない！'); return; }
          window.__JUN_PORT?.feed(s);
          s.walletYen -= 300; rpg.hp = clampHp(rpg.hp + 45); core.shiftPsyche(8, -2);
          addDiary('カップ麺を食べて爆睡（HP+45）'); showToast('🍜 カップ麺＆爆睡で体力回復！');
          advanceTimeSlot(1); refreshMeta(); render();
        });
        body.querySelector('#stayBrokeSleepBtn').addEventListener('click', () => {
          rpg.hp = clampHp(rpg.hp + 28); addDiary('水道水を飲んで仮眠（HP+28）');
          showToast('🛌 空腹をごまかして仮眠…'); advanceTimeSlot(1); refreshMeta(); render();
        });
        body.querySelector('#sleepNextDayBtn').addEventListener('click', () => {
          const left = TIME_SLOTS.length - rpg.timeSlot;
          rpg.hp = clampHp(rpg.hp + 65); core.shiftPsyche(10, -4);
          addDiary('布団にこもって翌朝まで熟睡');
          closeSubView();
          advanceTimeSlot(left, { wakeAtHome: true });
        });

        const direct = {
          rest:'stayBrokeSleepBtn', next:'sleepNextDayBtn',
          mirror:'mirrorTrainBtn', town:'leaveRoomToTownBtn', ramen:'ramenSleepBtn', royale:'launchRoyaleBtn'
        };
        apartment = window.__JUN_APARTMENT?.mount(body.querySelector('.apt-host'), {
          read:core.getSave, snapshot:roomView, property:property || undefined,
          onAction(action) {
            if (action === 'dress') openRoomWardrobe('[data-apt-action="dress"]');
            else if (Object.hasOwn(direct, action)) body.querySelector('#' + direct[action])?.click();
            else if (action === 'phone') window.__JUN_PORT?.open('contacts');
            else if (action === 'kitchen' || action === 'room') window.__JUN_PORT?.open(action);
          }
        });
        if (apartment) body.querySelector('.apt-quick').open = quickOpen ?? true;
      };
      render();
      // Ordinary arrival starts at the top; from the wardrobe resume at the
      // same object and camera, with the prior WebGL renderer already disposed.
      body.scrollTop = resume?.scroll ?? 0;
      if (resume?.focus) body.querySelector(resume.focus)?.focus({ preventScroll: true });
    }, () => {
      apartment?.dispose();
      apartment = null;
    });
  }

  // =========================================================
  // 🏫 UNIVERSITY CAMPUS
  // =========================================================
  function openUnivView() {
    if (freeLife() && window.__JUN_CAMPUS?.open()) return;
    const rpg = ensureRpgState(core.getSave());
    if (rpg.career !== 'student') { showToast('🎓 大学はすでに中退済み！'); return; }
    if (rpg.timeSlot > 2) { showToast('🏫 夜の大学は閉門中！朝〜夕方に登校しよう。'); return; }

    openSubView('🏫 大学キャンパス (ほぼ休学状態)', (body, refreshMeta) => {
      const render = () => {
        const cur = core.getSave();
        const r = ensureRpgState(cur);
        const need = Math.max(0, 50 - r.credits);
        body.innerHTML = `
          <div class="mg-card" style="border-color:rgba(129,140,248,0.45);">
            <div style="font-size:12.5px;font-weight:900;color:#a5b4fc;">🎓 履修状況 (除籍までDAY30)</div>
            <div style="font-size:11.5px;line-height:1.6;">
              取得単位: <strong>${r.credits}単位</strong> ／ 必要: <strong>50単位</strong>（あと <strong style="color:${need > 0 ? '#ff6b81' : '#5ef29d'};">${need === 0 ? 'クリア済🎉' : need + '単位'}</strong>）<br>
              💬 コミュ力: <strong>${r.commu}</strong> ／ GPA: <strong>${r.gpa.toFixed(2)}</strong>
              ${r.kenjiTip ? `<div style="margin-top:4px;padding:5px;border-radius:7px;background:rgba(255,210,76,0.12);color:#fde68a;">💬 ケンジ: ${r.kenjiTip}</div>` : ''}
            </div>
          </div>

          <div class="mg-card">
            <button class="mg-btn cyan" id="attendClassBtn">📖 久しぶりに講義に出席 (単位+2〜4 / 適応+3 / HP-18 / ⏰約4時間)</button>
            <button class="mg-btn green" id="chatClassmateBtn">💬 勇気を出して隣の席の学生に話しかける (HP-10 / ⏰約4時間)</button>
            <button class="mg-btn gold" id="talkKenjiBtn">🗣️ 悪友・ケンジと学食へ (-¥500 / コミュ+3 / ⏰約4時間)</button>
            <button class="mg-btn dark" id="profOfficeBtn">🧑‍🏫 ゼミ教授に頭を下げて追試課題をもらう (単位+4〜5 / HP-22 / ⏰約4時間)</button>
          </div>
        `;

        body.querySelector('#attendClassBtn').addEventListener('click', () => {
          const gain = Math.random() < 0.35 ? 4 : Math.random() < 0.7 ? 3 : 2;
          r.credits += gain; r.univAttended += 1; r.gpa = Math.min(4.0, +(r.gpa + 0.08).toFixed(2));
          r.hp = clampHp(r.hp - 18); shiftSocialStats(1, 3); core.shiftPsyche(5, -6);
          addDiary(`大学講義に出席（単位+${gain} / 適応+3）`); showToast(`🎓 単位+${gain}獲得！`);
          advanceTimeSlot(1); if (r.timeSlot > 2) closeSubView(); else { refreshMeta(); render(); }
        });
        body.querySelector('#chatClassmateBtn').addEventListener('click', () => {
          const ok = Math.random() < (0.35 + r.commu / 130);
          r.hp = clampHp(r.hp - 10);
          if (ok) {
            shiftSocialStats(7, 4); r.credits += 2; core.shiftPsyche(10, -4); core.sfx.chucker();
            addDiary('隣の学生に話しかけ大成功！（コミュ+7/単位+2）');
            showToast('💬 「レジュメ見ます？」会話成功!! コミュ+7 / 単位+2!!');
          } else {
            shiftSocialStats(3, 1); core.shiftPsyche(-8, 2); core.sfx.puchun();
            addDiary('隣の学生に噛みまくって撃沈。でも勇気でコミュ+3');
            showToast('😰 声が裏返って撃沈…(正気-8%) でも勇気でコミュ+3！');
          }
          advanceTimeSlot(1); if (r.timeSlot > 2) closeSubView(); else { refreshMeta(); render(); }
        });
        body.querySelector('#talkKenjiBtn').addEventListener('click', () => {
          if (cur.walletYen < 500) { showToast('💸 学食代¥500がない…'); return; }
          cur.walletYen -= 500; r.hp = clampHp(r.hp + 12); shiftSocialStats(3, 1);
          const roll = Math.random();
          if (roll < 0.35) { r.credits += 3; r.kenjiTip = '「過去問送ったぞ！」'; showToast('📄 過去問ゲット！単位+3!!'); }
          else if (roll < 0.70) { r.kenjiTip = '「7のつく日のパチ屋と競艇1号艇A1は鉄板！」'; core.shiftPsyche(4, 8); showToast('🗣️ ギャンブル談義！（コミュ+3/依存+8%）'); }
          else { cur.walletYen += 2500; r.kenjiTip = '「借りてた¥2,500返すわ！」'; core.sfx.cashCount(); showToast('💵 ケンジが¥2,500返してくれた！'); }
          advanceTimeSlot(1); if (r.timeSlot > 2) closeSubView(); else { refreshMeta(); render(); }
        });
        body.querySelector('#profOfficeBtn').addEventListener('click', () => {
          const gain = Math.random() < 0.4 ? 5 : 4;
          r.credits += gain; r.hp = clampHp(r.hp - 22); shiftSocialStats(2, 4); core.shiftPsyche(-12, -8);
          addDiary(`ゼミ教授から追試レポート獲得（単位+${gain}）`); showToast(`🧑‍🏫 説教されたが単位+${gain}確保!!`);
          advanceTimeSlot(1); if (r.timeSlot > 2) closeSubView(); else { refreshMeta(); render(); }
        });
      };
      render();
    });
  }

  // =========================================================
  // 🏦 UNIFIED DEBT REPAYMENT / FINANCE HUB
  // =========================================================
  function openFinanceHub() {
    openSubView('返済・金融窓口', (body, refreshMeta) => {
      let pendingFunds = '',pendingFundsQuote=null;
      const render = () => {
        const s = core.getSave();
        const totalDebt = core.getTotalDebt();
        const daysLeft = Math.max(0, DEADLINE_DAY - s.day);
        body.innerHTML = `
          <div class="mg-card om-bank">
            <div class="om-bank-title">返済状況　<small>${freeLife() ? '自由生活・期限なし' : `期限：${DEADLINE_DAY}日目（あと${daysLeft}日）`}</small></div>
            <dl class="om-statement">
              <dt>手持ちの現金</dt><dd>¥${s.walletYen.toLocaleString()}</dd>
              <dt>元の借金</dt><dd>¥${(s.junDebt || 0).toLocaleString()}</dd>
              <dt>消費者金融（2社）</dt><dd>¥${((s.consumer1Debt || 0) + (s.consumer2Debt || 0)).toLocaleString()}</dd>
              <dt>ヤミ金（トイチ）</dt><dd>¥${(s.yamikinDebt || 0).toLocaleString()}</dd>
              <dt>家賃滞納・任意整理</dt><dd>¥${((s.rentArrears || 0) + (s.settledDebt || 0)).toLocaleString()}</dd>
              <dt>残債合計</dt><dd class="${totalDebt <= 0 ? 'paid' : 'due'}">¥${totalDebt.toLocaleString()}</dd>
            </dl>
            <div class="mg-row2">
              <button class="mg-btn green" id="repay10kBtn" ${s.walletYen < 10000 || totalDebt <= 0 ? 'disabled' : ''}>¥10,000 返済<br><small style="opacity:0.88;">返済後の財布 ¥${Math.max(0, s.walletYen - 10000).toLocaleString()}</small></button>
              <button class="mg-btn gold" id="repay50kBtn" ${s.walletYen < 50000 || totalDebt <= 0 ? 'disabled' : ''}>¥50,000 返済<br><small style="opacity:0.88;">返済後の財布 ¥${Math.max(0, s.walletYen - 50000).toLocaleString()}</small></button>
            </div>
            <button class="mg-btn gold" id="repayAllBtn" ${s.walletYen <= 0 || totalDebt <= 0 ? 'disabled' : ''}>払える額をすべて返済<br><small style="opacity:0.88;">¥${Math.min(s.walletYen, totalDebt).toLocaleString()}返済 / 返済後の財布 ¥${Math.max(0, s.walletYen - Math.min(s.walletYen, totalDebt)).toLocaleString()}</small></button>
          </div>

          ${freeLife() ? `
          <section class="mg-card om-bank" aria-labelledby="lifeSavingsHeading">
            <div class="om-bank-title" id="lifeSavingsHeading" tabindex="-1">生活積立　<small>現金と分けて保管</small></div>
            <p>積立残高 ¥${(s.lifeSavings || 0).toLocaleString()}。利息はつきません。</p>
            <div class="mg-row2">
              <button type="button" class="mg-btn cyan" id="lifeDepositBtn" ${s.walletYen >= 5000 ? '' : 'disabled'}>¥5,000を積立へ</button>
              <button type="button" class="mg-btn dark" id="lifeWithdrawBtn" ${s.lifeSavings >= 5000 ? '' : 'disabled'}>¥5,000を財布へ</button>
            </div>
            <p id="lifeFundsQuote" role="status"></p>
            <div class="mg-row2" id="lifeFundsConfirmation" hidden>
              <button type="button" class="mg-btn gold" id="lifeFundsCommitBtn">振替を確定</button>
              <button type="button" class="mg-btn dark" id="lifeFundsCancelBtn">やめる</button>
            </div>
          </section>` : ''}
          ${canOpenJunTrade()?`
          <section class="mg-card om-bank" aria-labelledby="junTradeFinanceHeading">
            <div class="om-bank-title" id="junTradeFinanceHeading">JUN TRADE <small>自由生活の資産で取引</small></div>
            <p style="font-size:12px">財布・普通預金（生活積立）と同じ保存に、為替の入出金・取引を確定します。現実のお金は使いません。</p>
            <button type="button" class="mg-btn cyan" id="openJunTradeBtn" style="min-height:44px">JUN TRADEを開く</button>
          </section>`:''}
          ${window.__JUN_ISLAND_MARKET ? `
          <section class="mg-card om-bank" aria-labelledby="islandMarketHeading">
            <div class="om-bank-title" id="islandMarketHeading">島通貨の架空取引 <small>専用仮想口座</small></div>
            <p style="font-size:12px">架空の1週間を、証拠金管理と建玉の決済で体験できます。本編の財布・借金とは無関係です。</p>
            <button type="button" class="mg-btn cyan" id="openIslandTradeBtn" style="min-height:44px">架空市場へ</button>
          </section>` : ''}
          <div class="mg-card">
            <div style="font-size:12px;font-weight:900;color:#fca5a5;">その他の窓口</div>
            <div class="mg-row2">
              <button class="mg-btn red" id="openDeepFinanceBtn">金融・質屋・破産</button>
              <button class="mg-btn dark" id="openNumaFromHubBtn">裏パチンコ「沼」</button>
            </div>
          </div>
        `;

        if (freeLife()) {
          const el = id => body.querySelector('#' + id);
          const showQuote = dir => {
            pendingFunds = dir;pendingFundsQuote={wallet:s.walletYen,bank:s.lifeSavings||0};
            const delta = dir === 'deposit' ? 5000 : -5000;
            el('lifeFundsConfirmation').hidden = false;
            el('lifeFundsQuote').textContent =
              `振替後：財布 ¥${(s.walletYen - delta).toLocaleString()} ／ 積立 ¥${((s.lifeSavings || 0) + delta).toLocaleString()}`;
            el('lifeFundsCommitBtn').focus();
          };
          el('lifeDepositBtn').onclick = () => showQuote('deposit');
          el('lifeWithdrawBtn').onclick = () => showQuote('withdraw');
          el('lifeFundsCancelBtn').onclick = () => {
            const focus = pendingFunds === 'deposit' ? 'lifeDepositBtn' : 'lifeWithdrawBtn';
            pendingFunds = '';
            el('lifeFundsConfirmation').hidden = true;
            el('lifeFundsQuote').textContent = '';
            el(focus).focus();
          };
          el('lifeFundsCommitBtn').onclick = () => {
            const dir = pendingFunds;
            pendingFunds = '';
            if (!dir) return;
            const delta = dir === 'deposit' ? 5000 : -5000;
            const current = core.getSave();
            if (current !== s || current.walletYen - delta < 0 || current.walletYen - delta > 1e12 || (current.lifeSavings || 0) + delta < 0 || (current.lifeSavings || 0) + delta > 1e12) return;
            const msg=dir==='deposit'?'財布から生活積立へ¥5,000。':'生活積立から財布へ¥5,000。';
            if(core.getFreeWriterCapability?.().exclusive===true){
              if(!pendingFundsQuote||pendingFundsQuote.wallet!==current.walletYen||pendingFundsQuote.bank!==(current.lifeSavings||0)){showToast('残高が変わりました。もう一度確認してください。');render();return;}
              const next={...current,walletYen:current.walletYen-delta,lifeSavings:(current.lifeSavings||0)+delta,rpg:current.rpg?{...current.rpg,diary:Array.isArray(current.rpg.diary)?current.rpg.diary.slice():[]}:undefined};
              stageDiary(next,msg);
              if(!core.persistFreeEconomicReplacement(current,next)){showToast(core.getFreeWriterCapability?.().writable===false?'保存結果を再読み込みして確認してください。':'保存できません。振替を確定していません。');render();return;}
            }else{
              current.walletYen -= delta;
              current.lifeSavings = (current.lifeSavings || 0) + delta;
              addDiary(msg);
              core.persist(true);
            }
            core.syncAll();
            refreshMeta();
            render();
            (el(dir === 'deposit' ? 'lifeDepositBtn' : 'lifeWithdrawBtn').disabled
              ? el('lifeSavingsHeading') : el(dir === 'deposit' ? 'lifeDepositBtn' : 'lifeWithdrawBtn')).focus();
          };
        }
        const payAmount = (want) => {
          let pay = Math.min(want, s.walletYen, core.getTotalDebt());
          if (pay <= 0) return;
          if(core.getFreeWriterCapability?.().exclusive===true){
            const current=core.getSave();if(current!==s)return;
            const next={...current,walletYen:current.walletYen-pay,rpg:current.rpg?{...current.rpg,diary:Array.isArray(current.rpg.diary)?current.rpg.diary.slice():[]}:undefined};
            let remaining=pay;
            for(const name of ['yamikinDebt','rentArrears','consumer1Debt','consumer2Debt','junDebt','settledDebt']){if(remaining<=0)break;const d=Math.min(next[name]||0,remaining);next[name]=(next[name]||0)-d;remaining-=d;}
            next.sanity=Math.max(0,Math.min(100,next.sanity+6));next.addiction=Math.max(0,Math.min(100,next.addiction-3));
            const due=Math.round(['yamikinDebt','rentArrears','consumer1Debt','consumer2Debt','junDebt','settledDebt'].reduce((sum,key)=>sum+(next[key]||0),0));
            stageDiary(next,`借金を ¥${pay.toLocaleString()} 返済！（残債 ¥${due.toLocaleString()}）`);
            if(!core.persistFreeEconomicReplacement(current,next)){showToast(core.getFreeWriterCapability?.().writable===false?'保存結果を再読み込みして確認してください。':'保存できません。返済を確定していません。');render();return;}
            core.sfx.init();core.sfx.cashCount();showToast(`💸 ¥${pay.toLocaleString()} 返済完了！`);refreshMeta();render();checkSpecialEndings();return;
          }
          s.walletYen -= pay;
          let rem = pay;
          for (const key of ['yamikinDebt', 'rentArrears', 'consumer1Debt', 'consumer2Debt', 'junDebt', 'settledDebt']) {
            if (rem <= 0) break;
            const d = Math.min(s[key] || 0, rem);
            s[key] = (s[key] || 0) - d; rem -= d;
          }
          core.sfx.init(); core.sfx.cashCount(); core.shiftPsyche(6, -3);
          addDiary(`借金を ¥${pay.toLocaleString()} 返済！（残債 ¥${core.getTotalDebt().toLocaleString()}）`);
          showToast(`💸 ¥${pay.toLocaleString()} 返済完了！`);
          core.persist(true); refreshMeta(); render(); checkSpecialEndings();
        };

        const armRepay = (btn, want) => {
          if (!btn || btn.disabled) return;
          let armed = false,review=null;
          const original = btn.innerHTML;
          btn.addEventListener('click', () => {
            const current=core.getSave(),pay=Math.min(want(),current.walletYen,core.getTotalDebt());
            if(pay<=0)return;
            const strict=core.getFreeWriterCapability?.().exclusive===true;
            const signature=JSON.stringify([pay,current.walletYen,...['yamikinDebt','rentArrears','consumer1Debt','consumer2Debt','junDebt','settledDebt'].map(k=>current[k]||0)]);
            if(!armed||(strict&&review?.signature!==signature)){
              armed=true;const ticket={signature};review=ticket;
              btn.innerHTML=`⚠️ ¥${pay.toLocaleString()}を本当に返済する？<br><small>返済後の財布 ¥${(current.walletYen-pay).toLocaleString()} / もう一度押すと確定</small>`;
              setTimeout(()=>{if(armed&&review===ticket&&document.body.contains(btn)){armed=false;review=null;btn.innerHTML=original;}},5000);
              return;
            }
            if(strict){armed=false;review=null;payAmount(pay);}else payAmount(pay);
          });
        };
        armRepay(body.querySelector('#repay10kBtn'), () => 10000);
        armRepay(body.querySelector('#repay50kBtn'), () => 50000);
        armRepay(body.querySelector('#repayAllBtn'), () => core.getSave().walletYen);
        body.querySelector('#openJunTradeBtn')?.addEventListener('click',()=>openJunTrade());
        body.querySelector('#openIslandTradeBtn')?.addEventListener('click', openIslandTrade);
        body.querySelector('#openDeepFinanceBtn').addEventListener('click', () => { closeSubView(); core.openDrawer('finance'); });
        body.querySelector('#openNumaFromHubBtn').addEventListener('click', () => {
          if (s.walletYen < 1000 && s.yamikinDebt < 50000) { showToast('🕳️ 『沼』は軍資金¥1,000以上、またはヤミ金ルートで利用可能！'); return; }
          closeSubView(); core.openNuma();
        });
      };
      render();
    });
  }

  function canOpenJunTrade(){
    return freeLife()&&junTradeConnectedDocument.length>1024&&!!window.__JUN_FINANCE_CHANNEL&&core?.getFreeWriterCapability?.().finance===true;
  }
  function openJunTrade(returnTo=openFinanceHub,backLabel='← 金融窓口へ'){
    if(!canOpenJunTrade())return false;
    let participant=null,host=null,beforeStyle='';
    const fail=message=>{if(!host)return;host.replaceChildren();const p=document.createElement('p');p.textContent=message;p.style.cssText='padding:16px;color:inherit';host.append(p);};
    openSubView('JUN TRADE ｜ 金融取引',body=>{
      host=body;beforeStyle=body.style.cssText;
      body.style.cssText=beforeStyle+';padding:0;overflow:hidden;display:flex;min-height:0;';
      let session=null;try{
        const source=new TextDecoder().decode(Uint8Array.from(atob(junTradeConnectedDocument),c=>c.charCodeAt(0)));
        const enter=opened=>{if(host!==body){opened.close();return}session=opened;
        const meta=document.getElementById('subViewMeta');
        participant=window.__JUN_FINANCE_CHANNEL.mount(window,body,session,source,{
          onState:state=>{if(meta)meta.textContent='財布 ¥'+state.walletYen.toLocaleString();},
          onExit:()=>closeSubView(),
          onFault:fail
        });};
        const opened=core.openFinanceSession(()=>host===body);
        if(opened&&typeof opened.then==='function'){opened.then(enter).catch(e=>{session?.close();fail(String(e?.message||'金融口座を開けません'))})}else enter(opened);
      }catch(e){session?.close();fail(String(e?.message||'金融口座を開けません'));}
    },()=>{participant?.dispose();if(host)host.style.cssText=beforeStyle;participant=null;host=null;},{returnTo,backLabel});
    return true;
  }

  function openIslandTrade() {
    const market=window.__JUN_ISLAND_MARKET;
    if(!market)return;
    let participant=null;
    openSubView('島通貨の架空取引', body=>{
      const meta=document.getElementById('subViewMeta');
      if(meta)meta.textContent='専用仮想口座';
      participant=market.mount(body);
    },()=>participant?.dispose(),{returnTo:openFinanceHub,backLabel:'← 金融窓口へ'});
  }

  // =========================================================
  // 📋 DIARY, STATS & ALL 10 ENDINGS GALLERY
  // =========================================================
  function openDiaryEndingsView(gallery = false) {
    const back = document.getElementById('subViewBackBtn');
    const label = back.textContent;
    const leaveGallery = () => {
      back.textContent = label;
      showTitleScreen();
    };
    openSubView(`尾道の生活日記`, (body) => {
      const s = core.getSave();
      const rpg = ensureRpgState(s);
      const car = CAREERS[rpg.career] || CAREERS.student;
      const allEndings = [...core.getBaseEndings(), ...EXTRA_ENDINGS];
      const unlockedCnt = allEndings.filter(e => s.unlockedEndings && s.unlockedEndings[e.id]).length;

      body.innerHTML = `
        <div class="mg-card">
          <div style="font-size:12px;font-weight:900;color:#ffe285;">順ちゃんのプロフィールと収支</div>
          <div style="font-size:11px;line-height:1.7;display:grid;grid-template-columns:1fr 1fr;gap:4px;">
            <div>👔 身分: <strong>${car.label}</strong></div>
            <div>💴 月収: <strong>¥${car.monthly.toLocaleString()}</strong></div>
            <div>💬 コミュ力: <strong>${rpg.commu}/100</strong></div>
            <div>🧠 社会適応: <strong>${rpg.social}/100</strong></div>
            <div>🎰 パチ回転: <strong>${s.totalSpins}回</strong></div>
            <div>🍒 スロ収支: <strong style="color:${rpg.slotProfit >= 0 ? '#5ef29d' : '#ff6b81'};">${rpg.slotProfit >= 0 ? '+' : ''}¥${rpg.slotProfit.toLocaleString()}</strong></div>
            <div>🏇 競馬収支: <strong style="color:${rpg.horseProfit >= 0 ? '#5ef29d' : '#ff6b81'};">${rpg.horseProfit >= 0 ? '+' : ''}¥${rpg.horseProfit.toLocaleString()}</strong></div>
            <div>🚤 競艇収支: <strong style="color:${rpg.boatProfit >= 0 ? '#5ef29d' : '#ff6b81'};">${rpg.boatProfit >= 0 ? '+' : ''}¥${rpg.boatProfit.toLocaleString()}</strong></div>
            <div>🃏 カジノ収支: <strong style="color:${rpg.casinoProfit >= 0 ? '#5ef29d' : '#ff6b81'};">${rpg.casinoProfit >= 0 ? '+' : ''}¥${rpg.casinoProfit.toLocaleString()}</strong></div>
            <div>🛒 ハローズ: <strong>${rpg.halowsShifts}回</strong></div>
            <div>🏡 親の信用: <strong>${rpg.momTrust}% (借${rpg.parentLoansTaken}回)</strong></div>
            <div>🚪 鬼頭襲来: <strong>${rpg.collectorVisits}回</strong></div>
          </div>
          <button class="mg-btn dark" id="backToTitleBtn" style="margin-top:4px;">タイトル画面へ戻る</button>
        </div>

        <div class="mg-card">
          <div style="font-size:12px;font-weight:900;color:#ffd24c;">エンディング (${unlockedCnt} / ${allEndings.length})</div>
          ${allEndings.map(e => {
            const ok = s.unlockedEndings && s.unlockedEndings[e.id];
            return `<div style="padding:5px 7px;border-radius:8px;background:${ok ? 'rgba(255,210,76,0.12)' : 'rgba(255,255,255,0.03)'};border:1px solid ${ok ? 'rgba(255,210,76,0.45)' : 'rgba(255,255,255,0.08)'};font-size:10.5px;">
              <div style="font-weight:900;color:${ok ? '#ffe285' : '#94a3b8'};">${ok ? '✅ ' : '🔒 '}${e.name}</div>
              <div style="color:#cbd5e1;font-size:10px;">${e.desc}</div>
            </div>`;
          }).join('')}
        </div>

        <div class="mg-card">
          <div style="font-size:12px;font-weight:900;color:#93c5fd;">街での出来事</div>
          <div style="font-size:10.5px;line-height:1.55;color:#cbd5e1;max-height:180px;overflow-y:auto;">
            ${rpg.diary.map(line => `<div style="padding:2px 0;border-bottom:1px solid rgba(255,255,255,0.06);">${String(line).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</div>`).join('')}
          </div>
        </div>
      `;

      if (gallery) back.textContent = '← タイトル';
      window.__JUN_UI?.showDiary(body, gallery);
      body.querySelector('#backToTitleBtn').addEventListener('click', () => {
        closeSubView();
        if (!gallery) showTitleScreen();
      });
    }, gallery ? leaveGallery : null);
  }

  function initHub() {
    core = window.__JUN_CORE;
    if (!core) return;
    ensureRpgState(core.getSave());

    // Title Screen buttons
    const tCont = document.getElementById('titleContinueBtn');
    const tNew = document.getElementById('titleNewGameBtn');
    const tWard = document.getElementById('titleWardrobeBtn');
    const tEd = document.getElementById('titleEndingsBtn');
    if (tCont) tCont.addEventListener('click', () => {
      core.sfx.init(); core.sfx.chucker();
      hideTitleScreen(); renderHub(); syncTownBgm();
      if(core.hasActiveSmartPhysical?.())window.__JUN_CENTER?.openCenter();
      else if(core.normalSlotStatus?.().pendingTime)core.finishNormalExitTime?.();
      else if(core.normalSlotStatus?.().active)window.__JUN_GAMBLE?.openAimNormalSlot();
    });
    if (tNew) tNew.addEventListener('click', () => {
      core.sfx.init(); core.sfx.chucker();
      const s = core.getSave();
      const rpg = ensureRpgState(s);
      const existing = hasExistingAutoSave(s,rpg);
      const startFresh = () => {
        const setup = freeLife() ? {
          cash: Number(document.getElementById('lifeStartCash')?.value),
          career: document.getElementById('lifeStartCareer')?.value
        } : undefined;
        if (core.resetKeepMeta(setup) === false) return;
        ensureRpgState(core.getSave());
        core.persist(false);
        hideTitleScreen();
        showOpeningPrologue(freeLife()&&!existing);
      };
      if (existing) {
        openEventModal('threat', `
          <div class="rpg-ev-kicker">⚠️ オートセーブ保護確認</div>
          <div class="rpg-ev-title">本当にDAY 1からやり直しますか？</div>
          <div class="rpg-ev-body">
            現在のオートセーブ（<strong>DAY ${s.day} / 所持金 ¥${s.walletYen.toLocaleString()}</strong>）が初期化されます。<br>
            ※解放済みのED図鑑・図鑑実績は引き継がれます。
          </div>
          <div class="mg-row2">
            <button class="mg-btn dark" id="cancelResetBtn">キャンセル（そのまま遊ぶ）</button>
            <button class="mg-btn red" id="confirmResetBtn">🔄 初期化してDAY1へ</button>
          </div>
        `, (box, close) => {
          box.querySelector('#cancelResetBtn').addEventListener('click', close);
          box.querySelector('#confirmResetBtn').addEventListener('click', () => { close(); startFresh(); });
        });
      } else {
        startFresh();
      }
    });
    if (tWard) tWard.addEventListener('click', () => {
      core.sfx.init(); core.sfx.chucker();
      hideTitleScreen();
      if (window.__JUN_AVATAR) window.__JUN_AVATAR.openAvatarStudio(() => showTitleScreen());
    });
    if (tEd) tEd.addEventListener('click', () => {
      hideTitleScreen();
      openDiaryEndingsView(true);
    });

    // Hamburger One-Touch Quick-Warp Menu controls
    const hamBack = document.getElementById('hamburgerBackdrop');
    const filters = hamBack.querySelectorAll('.town-filters button');
    const filterTown = index => {
      filters.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)));
      hamBack.querySelectorAll('[data-group]').forEach(group=>{
        group.hidden = index!==0 && !group.dataset.group.split(/\s+/).includes(String(index));
      });
      hamBack.querySelector('.ham-body').scrollTop=0;
    };
    filters.forEach((btn,i)=>btn.onclick=()=>filterTown(i));
    const openHam = () => {
      renderHub();
      hamBack.classList.add('open');
      filterTown(0);
      filters[0].focus({preventScroll:true});
    };
    const closeHam = () => { if (hamBack) hamBack.classList.remove('open'); };
    const hamBtn = document.getElementById('hamburgerOpenBtn');
    const hamClose = document.getElementById('hamburgerCloseBtn');
    const navWarp = document.getElementById('navWarpBtn');
    const hamWard = document.getElementById('hamWardrobeBtn');
    if (hamBtn) hamBtn.addEventListener('click', openHam);
    if (navWarp) navWarp.addEventListener('click', openHam);
    if (hamClose) hamClose.addEventListener('click', closeHam);
    if (hamBack) hamBack.addEventListener('click', (e) => { if (e.target === hamBack) closeHam(); });
    if (hamWard) hamWard.addEventListener('click', () => {
      closeHam();
      if (window.__JUN_AVATAR) window.__JUN_AVATAR.openAvatarStudio();
    });

    // 3D World Proximity "🚪 Enter Building!" Button
    const doorBtn = document.getElementById('townEnterDoorBtn');
    if (doorBtn) doorBtn.addEventListener('click', () => {
      const targetId = doorBtn.dataset.locId;
      if (targetId) {
        const el = document.getElementById(targetId);
        if (el) el.click();
      }
    });

    document.getElementById('locQuay').onclick=()=>{
      closeHam();travelTo('⛴','尾道駅前・海岸通り',openQuay,'locQuay');
    };
    // Town Map locations (used both by Hamburger One-Touch Warp & 3D Floating Pins & Door Enter!)
    document.getElementById('locPachinko').addEventListener('click', () => {
      closeHam();
      const s = core.getSave();
      const r = ensureRpgState(s);
      if (r.timeSlot > 3) { showToast('🌙 尾道パーラーは22:45で閉店中！'); return; }
      core.sfx.init();
      travelTo('🎰', '尾道パーラー', () => {
        if (window.__JUN_GAMBLE && window.__JUN_GAMBLE.openParlorHall) {
          window.__JUN_GAMBLE.openParlorHall('pachi');
        }
      }, 'locPachinko');
    });
    const locKoban = document.getElementById('locKoban');
    if (locKoban) locKoban.addEventListener('click', () => {
      closeHam();
      travelTo('🚔', 'ドパ交番', openKobanView, 'locKoban');
    });
    document.getElementById('locHorse').addEventListener('click', () => {
      closeHam();
      if (ensureRpgState(core.getSave()).timeSlot > 2) { showToast('🏇 本日の競馬は終了！朝〜夕に来よう。'); return; }
      travelTo('🏇', 'STAR DOPA 3D 競馬', () => { if (window.__JUN_GAMBLE) window.__JUN_GAMBLE.openHorse(); }, 'locHorse');
    });
    document.getElementById('locBoat').addEventListener('click', () => {
      closeHam();
      if (ensureRpgState(core.getSave()).timeSlot > 3) { showToast('🚤 ナイター競艇も終了！'); return; }
      travelTo('🚤', 'HYDRO DOPA 3D 競艇', () => { if (window.__JUN_GAMBLE) window.__JUN_GAMBLE.openBoat(); }, 'locBoat');
    });
    document.getElementById('locCasino').addEventListener('click', () => {
      closeHam();
      travelTo('🃏', '裏カジノ『黒薔薇』', () => { if (window.__JUN_GAMBLE) window.__JUN_GAMBLE.openCasino(); }, 'locCasino');
    });
    const locCenter = document.getElementById('locCenter');
    if (locCenter) locCenter.addEventListener('click', () => {
      closeHam();
      travelTo('🕹️', 'ドパミンゲームセンター', () => { if (window.__JUN_CENTER) window.__JUN_CENTER.openCenter(); }, 'locCenter');
    });
    document.getElementById('locSetouchiCards')?.addEventListener('click', () => {
      if (!freeLife() || !setouchiCardAvailable()) return;
      closeHam();
      openSetouchiCards();
    });
    document.getElementById('locScratchTrial')?.addEventListener('click', () => {
      const scratch = window.__JUN_SCRATCH_LAB;
      if (!freeLife() || typeof scratch?.mount !== 'function') return;
      // This is a standalone trial, not a town action: no travel, clock,
      // diary, game money or save mutations from opening it or playing.
      closeHam();
      const opener = navWarp || hamBtn;
      opener?.focus({ preventScroll: true });
      let stall = null, touch = null, exiting = false, denyTouchClick = false, exitTimer = null;
      let back = null, savedTouchAction = '';
      const lifetime = new AbortController();
      const cancelExitWait = () => {
        clearTimeout(exitTimer);
        exitTimer = null;
      };
      const exit = () => {
        if (exiting) return;
        exiting = true;
        cancelExitWait();
        if (history.state?.junSub) history.back();
        else closeSubView();
      };
      openSubView('尾道港のくじ売り場', body => {
        const host = document.createElement('div');
        host.id = 'scratchTrialHost';
        body.append(host);
        document.getElementById('subViewMeta').textContent = '独立試遊';
        stall = scratch.mount(host);
        stall.focus();
        back = document.getElementById('subViewBackBtn');
        savedTouchAction = back.style.touchAction;
        back.style.touchAction = 'manipulation';
        const opts = { signal: lifetime.signal };
        window.addEventListener('pointerdown', cancelExitWait, { ...opts, capture:true });
        window.addEventListener('focusin', e => {
          if (!back.contains(e.target)) cancelExitWait();
        }, { ...opts, capture:true });
        // Mobile Chrome can deliver a clean touch release after a foil swipe
        // without synthesizing the click. Accept that same small primary tap.
        back.addEventListener('pointerdown', e => {
          if (e.isTrusted && e.pointerType === 'touch' && e.isPrimary && e.button === 0) {
            denyTouchClick = false;
            touch = { id:e.pointerId, x:e.clientX, y:e.clientY, moved:false };
          }
        }, opts);
        const slipped = e => touch.moved || Math.hypot(e.clientX-touch.x,e.clientY-touch.y) > 12;
        back.addEventListener('pointermove', e => {
          if (touch?.id === e.pointerId) touch.moved = slipped(e);
        }, opts);
        back.addEventListener('pointercancel', e => {
          if (touch?.id === e.pointerId) { touch = null; denyTouchClick = true; }
        }, opts);
        back.addEventListener('pointerup', e => {
          if (touch?.id !== e.pointerId) return;
          const at = document.elementFromPoint(e.clientX,e.clientY);
          const tapped = e.isTrusted && !slipped(e) && back.contains(at);
          touch = null;
          denyTouchClick = !tapped;
          // Do not remove the target on pointerup: the compatibility click
          // could land on the town menu at the same screen coordinates.
          // Accept the normal click first; only bypass it if none arrives.
          if (tapped && exitTimer===null) exitTimer = setTimeout(exit,350);
        }, opts);
        back.addEventListener('click', e => {
          e.stopImmediatePropagation();
          if (exitTimer!==null && !e.isTrusted) return;
          if (e.pointerType!=='touch'||!denyTouchClick) exit();
        }, { ...opts, capture:true });
      }, () => {
        lifetime.abort();
        cancelExitWait();
        if (back) back.style.touchAction = savedTouchAction;
        stall?.dispose();
        // A compatibility touch event may clear focus as the dialog hides.
        // Restore it only if nothing else received focus in the meantime.
        requestAnimationFrame(() => {
          const focused = document.activeElement;
          if (!document.getElementById('rpgSubView')?.classList.contains('open') &&
              (!focused || focused===document.body || focused===document.documentElement || focused.id==='subViewBackBtn'))
            opener?.focus({ preventScroll: true });
        });
      });
    });
    document.getElementById('locFurniture')?.addEventListener('click', () => {
      if(!freeLife()||!window.__JUN_FURNITURE)return;
      closeHam();
      window.__JUN_FURNITURE.open('shop');
    });
    document.getElementById('locHalows').addEventListener('click', () => {
      closeHam();
      travelTo('🛒', 'スーパー『ハローズ』', () => {
        if (window.__JUN_MARKET?.open) window.__JUN_MARKET.open();
        else window.__JUN_LIFE?.openHalowsShift();
      }, 'locHalows');
    });
    document.getElementById('locParents').addEventListener('click', () => {
      closeHam();
      const r = ensureRpgState(core.getSave());
      if (r.parentsBanDays > 0 || r.timeSlot > 3) { openParentsView(); return; }
      travelTo('🚃', '尾道駅', openParentsView, 'locQuay');
    });
    document.getElementById('locCareer').addEventListener('click', () => {
      closeHam();
      if (ensureRpgState(core.getSave()).timeSlot > 2) { openCareerView(); return; }
      travelTo('👔', 'キャリア・面接センター', openCareerView, 'locCareer');
    });
    document.getElementById('locUniv').addEventListener('click', () => {
      closeHam();
      const r = ensureRpgState(core.getSave());
      if (freeLife() && window.__JUN_CAMPUS) {
        if (window.__JUN_CAMPUS.canVisit(core.getSave())) travelTo('🏫', '大学キャンパス', openUnivView, 'locUniv');
        else openUnivView();
        return;
      }
      if (r.career !== 'student' || r.timeSlot > 2) { openUnivView(); return; }
      travelTo('🏫', '大学キャンパス', openUnivView, 'locUniv');
    });
    document.getElementById('locHome').addEventListener('click', () => {
      closeHam();
      travelTo('🏠', '坂の上の自宅', () => openHomeView(false), 'locHome');
    });

    document.getElementById('navFinanceBtn').addEventListener('click', () => { closeHam(); openFinanceHub(); });
    document.getElementById('navDiaryBtn').addEventListener('click', () => { closeHam(); openDiaryEndingsView(); });
    document.getElementById('navWardrobeBtn').addEventListener('click', () => {
      closeHam();
      if (window.__JUN_AVATAR) window.__JUN_AVATAR.openAvatarStudio();
    });
    const navSkip = document.getElementById('navSkipBtn');
    if (navSkip && freeLife() && window.__JUN_TOWN_CLOCK) {
      navSkip.textContent='次の時間帯へ';
      const shortWait=document.createElement('button');
      shortWait.type='button';shortWait.id='navTownWaitBtn';shortWait.className='mg-btn dark';
      const controls=document.createElement('div');
      controls.style.cssText='display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px;min-width:0';
      const duration=document.createElement('select');
      duration.id='navTownWaitDuration';
      duration.setAttribute('aria-label','待つ長さ');
      duration.title='選んだ長さを上限に、次の時間帯で止まります';
      duration.style.cssText='min-height:44px;min-width:0;font-size:12px;padding:3px;color:#f1f5f9;background:#151b2b;border:1px solid #657189;border-radius:7px;color-scheme:dark';
      for (const minutes of TOWN_WAIT_CHOICES) {
        const option=document.createElement('option');
        option.value=minutes;option.textContent=minutes+'分';duration.append(option);
      }
      shortWait.style.cssText='min-height:44px;font-size:11px;padding:4px 1px;white-space:nowrap';
      // Keep the existing sticky footer and safe-area padding.
      navSkip.parentElement.style.gridTemplateColumns='repeat(2,minmax(0,1fr))';
      controls.append(duration,shortWait);
      navSkip.after(controls);
      const exactWait=document.createElement('button');
      exactWait.type='button';exactWait.id='navTownWaitExactBtn';exactWait.className='mg-btn dark';
      exactWait.textContent='時刻を指定';
      exactWait.style.cssText='grid-column:1/-1;min-height:44px;padding:4px';
      exactWait.addEventListener('click',()=>{
        if(!hamBack.classList.contains('open')) return;
        closeHam();
        // The legacy subview restores this stable street control on close.
        navWarp?.focus({preventScroll:true});
        openExactTownWait();
      });
      navSkip.parentElement.append(exactWait);
      const refresh=()=>updateTownWaitControl(shortWait,duration,readTownClock(core.getSave()));
      duration.addEventListener('change',refresh);
      shortWait.addEventListener('click',()=>{
        if (!hamBack.classList.contains('open')) return;
        closeHam();
        waitTownMinutes(Number(duration.value));
      });
      refresh();
    }
    if (navSkip) navSkip.addEventListener('click', () => {
      if (freeLife() && !hamBack.classList.contains('open')) return;
      closeHam(); addDiary('街をブラついて時間を潰した…'); showToast('⏰ 時間を1スロット進めた'); advanceTimeSlot(1);
    });
    const navSave = document.getElementById('navSaveBtn');
    if (navSave) navSave.addEventListener('click', () => { closeHam(); core.openDrawer('custom'); });

    const rpgSoundBtn = document.getElementById('rpgSoundBtn');
    if (rpgSoundBtn) {
      const syncBtn = () => { rpgSoundBtn.textContent = core.getSave().settings.sound ? '🔊' : '🔇'; };
      syncBtn();
      rpgSoundBtn.addEventListener('click', () => {
        const s = core.getSave();
        s.settings.sound = !s.settings.sound;
        core.persist(false);
        core.syncAll();
        syncBtn();
      });
    }

    document.getElementById('subViewBackBtn').addEventListener('click', () => {
      if (!document.getElementById('rpgSubView')?.classList.contains('open')) return;
      if (activeSubReturn) closeSubView();
      else if (history.state && history.state.junSub) history.back();
      else closeSubView();
    });
    if (!window.__JUN_POP_BOUND) {
      window.__JUN_POP_BOUND = true;
      window.addEventListener('popstate', () => {
        const sub = document.getElementById('rpgSubView');
        if (sub && sub.classList.contains('open')) closeSubView();
      });
    }
    const retBtn = document.getElementById('returnTownBtn');
    if (retBtn) retBtn.addEventListener('click', returnFromPachinkoHall);

    // Pachinko Cabinet Floor Switcher & Illegal Actions (台選 / 台パン / 磁石ゴト)
    const pFloorBtn = document.getElementById('pachiFloorBtn');
    if (pFloorBtn) pFloorBtn.addEventListener('click', () => {
      detachPachinkoSeatAudio();
      core.stopAllAuto();
      core.sfx.setBgm('none');
      document.getElementById('rpgShell').classList.remove('hidden');
      if (window.__JUN_GAMBLE && window.__JUN_GAMBLE.openParlorHall) {
        window.__JUN_GAMBLE.openParlorHall('pachi', window.__JUN_PACHI_MACHINE?.no);
      }
    });
    const pDaipanBtn = document.getElementById('pachiDaipanBtn');
    if (pDaipanBtn) pDaipanBtn.addEventListener('click', () => {
      if (window.__JUN_GAMBLE && window.__JUN_GAMBLE.triggerParlorCrime) {
        window.__JUN_GAMBLE.triggerParlorCrime('daipan', 'pachi');
      }
    });
    const pMagnetBtn = document.getElementById('pachiMagnetBtn');
    if (pMagnetBtn) pMagnetBtn.addEventListener('click', () => {
      if (window.__JUN_GAMBLE && window.__JUN_GAMBLE.triggerParlorCrime) {
        window.__JUN_GAMBLE.triggerParlorCrime('magnet', 'pachi');
      }
    });

    if (window.__JUN_AUDIO_V2 && window.__JUN_AUDIO_V2.upgradeStudioAudio) {
      window.__JUN_AUDIO_V2.upgradeStudioAudio();
    }
    renderHub();
    showTitleScreen();
    if (window.__JUN_3D && window.__JUN_3D.boot3D) window.__JUN_3D.boot3D();

    // Centralized PC Keyboard Shortcut Router (never fires while typing in <input>/<textarea>)
    if (!window.__JUN_PC_KEYS_BOUND) {
      window.__JUN_PC_KEYS_BOUND = true;
      window.addEventListener('keydown', (e) => {
        const ae = document.activeElement;
        if (ae && (['INPUT','TEXTAREA','SELECT'].includes(ae.tagName) || ae.isContentEditable)) return;
        const clickIf = (sel) => {
          const el = document.querySelector(sel);
          if (!el || el.disabled) return false;
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) { el.click(); return true; }
          return false;
        };
        const ts = document.getElementById('titleScreen');
        const shell = document.getElementById('rpgShell');
        const sub = document.getElementById('rpgSubView');
        const ham = document.getElementById('hamburgerBackdrop');

        // 1. Escape closes hamburger drawer -> subview -> returns from Pachinko to Town
        if (e.code === 'Escape') {
          if (ham && ham.classList.contains('open')) { e.preventDefault(); clickIf('#hamburgerCloseBtn'); return; }
          if (sub && sub.classList.contains('open')) { e.preventDefault(); clickIf('#subViewBackBtn'); return; }
          if (shell && shell.classList.contains('hidden')) { e.preventDefault(); clickIf('#returnTownBtn'); return; }
          return;
        }

        // 2. Title screen Enter / Space
        if (ts && !ts.classList.contains('hidden')) {
          if (ae?.closest('.life-mode-switch, .life-setup')) return;
          if (e.code === 'Enter' || e.code === 'Space') {
            e.preventDefault();
            if (!clickIf('#titleContinueBtn')) clickIf('#titleNewGameBtn');
          }
          return;
        }

        // 3. Town M key toggles Quick-Warp Drawer
        if (shell && !shell.classList.contains('hidden') && (!sub || !sub.classList.contains('open'))) {
          if (e.code === 'KeyM') {
            e.preventDefault();
            if (ham && ham.classList.contains('open')) clickIf('#hamburgerCloseBtn');
            else clickIf('#hamburgerOpenBtn');
          }
          return;
        }

        // 4. Open Subview Controls (Slot / Horse / Boat / 3D Poker / DopaRoyale)
        if (sub && sub.classList.contains('open')) {
          // 4a. Slot『S大工の順源』
          if (document.getElementById('sLeverBtn')) {
            if (e.code === 'KeyB' || e.code === 'ArrowUp') { e.preventDefault(); clickIf('#sMaxBetBtn'); }
            else if (e.code === 'Space' || e.code === 'KeyW') { e.preventDefault(); clickIf('#sLeverBtn'); }
            else if (e.code === 'KeyA' || e.code === 'ArrowLeft' || e.code === 'Digit1') { e.preventDefault(); clickIf('#sStop0'); }
            else if (e.code === 'KeyS' || e.code === 'ArrowDown' || e.code === 'Digit2') { e.preventDefault(); clickIf('#sStop1'); }
            else if (e.code === 'KeyD' || e.code === 'ArrowRight' || e.code === 'Digit3') { e.preventDefault(); clickIf('#sStop2'); }
            return;
          }
          // 4b. 3D Horse Racing
          if (document.getElementById('horseCanvas')) {
            if (e.code === 'KeyV') { e.preventDefault(); clickIf('#hVoiceBtn'); }
            else if (e.code === 'KeyC') { e.preventDefault(); clickIf('#hCamBtn'); }
            else if (e.code === 'Space') { e.preventDefault(); clickIf('#hSpdBtn'); }
            else if (/^Digit[1-6]$/.test(e.code)) {
              const idx = Number(e.code.slice(5)) - 1;
              if (clickIf(`[data-hyaji="${idx}"]`)) e.preventDefault();
            }
            return;
          }
          // 4c. 3D Boat Racing
          if (document.getElementById('boatCanvas')) {
            if (e.code === 'KeyV') { e.preventDefault(); clickIf('#bVoiceBtn'); }
            else if (e.code === 'KeyC') { e.preventDefault(); clickIf('#bCamBtn'); }
            else if (e.code === 'Space') { e.preventDefault(); clickIf('#bSpdBtn'); }
            else if (/^Digit[1-6]$/.test(e.code)) {
              const idx = Number(e.code.slice(5)) - 1;
              if (clickIf(`[data-byaji="${idx}"]`)) e.preventDefault();
            }
            return;
          }
          // 4d. 3D Picture Poker
          if (document.getElementById('poker3dCanvas')) {
            if (/^Digit[1-5]$/.test(e.code)) {
              const idx = Number(e.code.slice(5)) - 1;
              if (clickIf(`.pkCardChip[data-idx="${idx}"]`)) e.preventDefault();
            } else if (e.code === 'KeyR') {
              if (clickIf('#pkRaiseBtn')) e.preventDefault();
            } else if (e.code === 'Space' || e.code === 'Enter') {
              if (clickIf('#pkDrawBtn') || clickIf('#pkDealBtn')) e.preventDefault();
            }
            return;
          }
          // 4e. DopaRoyale 3D
          if (document.getElementById('royaleCanvas')) {
            if (/^Digit[1-4]$/.test(e.code)) {
              const idx = Number(e.code.slice(5)) - 1;
              const cards = document.querySelectorAll('#royaleHandRow .royale-card');
              if (cards[idx]) { e.preventDefault(); cards[idx].click(); }
            }
            return;
          }
          return;
        }

        // 5. Pachinko Cabinet (#app visible when #rpgShell is hidden)
        if (shell && shell.classList.contains('hidden')) {
          if (e.code === 'Space') { e.preventDefault(); clickIf('#autoBtn'); }
          else if (e.code === 'Enter') { e.preventDefault(); clickIf('#pushBtn'); }
          else if (e.code === 'KeyA' || e.code === 'ArrowLeft' || e.code === 'KeyD' || e.code === 'ArrowRight') {
            const sl = document.getElementById('powerSlider');
            if (sl) {
              e.preventDefault();
              const delta = (e.code === 'KeyD' || e.code === 'ArrowRight') ? 5 : -5;
              sl.value = String(Math.max(Number(sl.min || 35), Math.min(Number(sl.max || 100), Number(sl.value) + delta)));
              sl.dispatchEvent(new Event('input', { bubbles: true }));
            }
          }
        }
      });
    }
  }

  window.__JUN_RPG = {
    initHub,
    ensureRpgState,
    renderHub,
    renderTitleScreen,
    showTitleScreen,
    openSubView,
    closeSubView,setSubViewReturn,
    canOpenJunTrade,
    openJunTrade,
    openEventModal,
    closeEventModal,
    enterPachinkoCabinet,
    showToast,
    addDiary,
    clampHp,
    shiftSocialStats,
    changeMoney,
    createCampusMealCounter:expected=>createTownMealCounter(expected,'大学の学食',
      now=>now.wallMinute>=11*60&&now.wallMinute<15*60?'':'閉店中です。11:00〜15:00に注文できます。'),
    advanceTimeSlot,
    checkSpecialEndings,
    TIME_SLOTS,
    HALOWS_RANKS,
    CAREERS,
    EXTRA_ENDINGS
  };
})();
