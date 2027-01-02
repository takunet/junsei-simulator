const fs = require('fs');
const path = require('path');

const SRC = __dirname;
// Production Free-life finance. Explicit build-time opt-out preserves the former bank/FX route.
const financeEnabled=process.env.JUN_FREE_FINANCE!=='0';
const ROOT = path.resolve(SRC, '..');

let html = fs.readFileSync(path.join(SRC, 'pachinko_base.html'), 'utf8');
const {createAssetReader}=require('./raiko_asset_catalog');
const readRaikoLow=createAssetReader(path.join(SRC,'art','raiko103-ordinary'),'webp');
const readRaikoLowFollowup=createAssetReader(path.join(SRC,'art','raiko103-ordinary-followup'),'webp',9);
const readRaikoStrong=createAssetReader(path.join(SRC,'art','raiko103-story'),'webp');
const readRaikoVoice=createAssetReader(path.join(SRC,'audio','raiko103-story'),'mp3');

const raikoLowArt = Object.fromEntries(["RK001-B","RK013-C","RK055-C","RK011-B","RK024-C","RK045-C","RK031-B","RK051-B","RK033-C","RK073-C","RK035-C","RK075-C","RK021-C","RK042-C","RK061-C","RK014-C","RK043-C","RK094-C","RK025-C","RK065-C","RK095-C","RK002-C","RK032-C","RK092-C","RK003-C","RK044-C","RK083-C","RK006-C","RK036-C","RK046-C","RK012-C","RK062-C","RK091-C","RK004-C","RK034-C","RK093-C","RK016-C","RK076-C","RK085-C","RK022-C","RK052-C","RK072-C","RK023-C","RK053-C","RK054-C","RK005-C","RK056-C","RK096-C","RK041-C","RK071-C","RK081-C","RK082-C","RK063-C","RK064-C","RK074-C","RK084-C","RK015-C","RK026-C","RK066-C","RK086-C"].flatMap(id => {
  const data=readRaikoLow(id);
  return data?[[id,data]]:[];
}));
// Append nine second cels after the unchanged sixty originals. No new family or RNG cue.
for(const id of ["RK001-B","RK013-C","RK055-C","RK011-B","RK024-C","RK045-C","RK031-B","RK033-C","RK035-C"]){
  const data=readRaikoLowFollowup(id);
  if(!data||!Object.hasOwn(raikoLowArt,id))throw new Error('missing follow-up or original scene '+id);
  raikoLowArt[id+'-followup']=data;
}
html=html.replace('{}; // @RAIKO103_LOW_CELS',()=>JSON.stringify(raikoLowArt)+';');
const raikoStoryArt = Object.fromEntries(["RK087-B","RK087-C","RK009-C","RK067-B","RK067-C","RK099-C","RK007-B","RK007-C","RK077-B","RK077-C","RK019-C","RK080-C","RK027-B","RK027-C","RK058-B","RK058-C","RK098-B","RK098-C","RK010-C","RK039-C","RK089-C","RK018-B","RK018-C","RK047-B","RK047-C","RK097-B","RK097-C","RK030-C","RK049-C","RK060-C","RK008-B","RK008-C","RK037-B","RK037-C","RK048-B","RK048-C","RK020-C","RK059-C","RK100-C","RK028-B","RK028-C","RK057-B","RK057-C","RK088-B","RK088-C","RK029-C","RK050-C","RK070-C","RK017-B","RK017-C","RK038-B","RK038-C","RK068-B","RK068-C","RK078-B","RK078-C","RK040-C","RK069-C","RK079-C","RK090-C"].flatMap(id => {
  const data=readRaikoStrong(id);
  return data ? [[id, data]] : [];
}));
const raikoStoryVoice = Object.fromEntries(Object.entries({"RK087-B":["勝負は後だ",725.33],"RK087-C":["同着でいい",693.33],"RK009-C":["二つ、見えた",746.67],"RK099-C":["海まで届いた",853.33],"RK067-B":["空を借りる",800.0],"RK067-C":["今夜だけの色",746.67],"RK007-B":["戻ってくるぞ",768.0],"RK007-C":["次は結んで",714.67],"RK077-B":["正面じゃ抜ける",832.0],"RK077-C":["荷役完了",736.0],"RK019-C":["読めた、渡そう",874.67],"RK080-C":["十艘、そろった",821.33],"RK027-B":["風にも角がある",810.67],"RK027-C":["坂が回った",725.33],"RK058-B":["影を起こして",842.67],"RK058-C":["つながった音だ",736.0],"RK098-B":["失くしたのは墨だ",842.67],"RK098-C":["この穴からどうぞ",725.33],"RK010-C":["海でまた会おう",842.67],"RK039-C":["潮がつながった",874.67],"RK089-C":["翔べ、からくり",842.67],"RK018-B":["尾は一息で",725.33],"RK018-C":["海の形だ",682.67],"RK047-B":["泳ぐ向きを変えろ",832.0],"RK047-C":["難所を抜けた",704.0],"RK097-B":["あと指一本、左",832.0],"RK097-C":["読めた、出よう",714.67],"RK030-C":["追い越したね",864.0],"RK049-C":["流れに乗った",810.67],"RK060-C":["同じ刻を撮れた",842.67],"RK008-B":["影をほどけ",821.33],"RK008-C":["俺の耳だ",661.33],"RK037-B":["傾いてるのは台だ",842.67],"RK037-C":["歩き出した",725.33],"RK048-B":["客席が見えるか",821.33],"RK048-C":["一番近い花だ",725.33],"RK020-C":["舟は沈まない",810.67],"RK059-C":["これで全員",842.67],"RK100-C":["おはよう、尾道",864.0],"RK028-B":["私の街、こっち",810.67],"RK028-C":["今のを描こう",682.67],"RK057-B":["今なら結べる",821.33],"RK057-C":["島まで持つよ",693.33],"RK088-B":["音を見て打つな",800.0],"RK088-C":["今のが返事だ",704.0],"RK029-C":["いま、重なった",853.33],"RK050-C":["この向きで行こう",842.67],"RK070-C":["おかえりなさい",832.0],"RK017-B":["次、そっちだ",832.0],"RK017-C":["今日も開いた",693.33],"RK038-B":["残す面を決めよう",842.67],"RK038-C":["これも船の名",693.33],"RK068-B":["坂を主役にしよう",832.0],"RK068-C":["そこで止めて",661.33],"RK078-B":["水にもう一本",842.67],"RK078-C":["合ってた",597.33],"RK040-C":["これがうちの音",853.33],"RK069-C":["今、羽ばたいた",842.67],"RK079-C":["昼に昇った",757.33],"RK090-C":["幕を上げよう",842.67]}).flatMap(([id, item]) => {
  const data=readRaikoVoice(id);
  return data ? [[id, [...item, data]]] : [];
}));
html = html.replace('{}; // @RAIKO103_STORY_PLATES', () => JSON.stringify(raikoStoryArt)+';');
const rpgCss = fs.readFileSync(path.join(SRC, 'rpg_styles.css'), 'utf8');
const designSystemCss = fs.readFileSync(path.join(SRC, 'design_system.css'), 'utf8');
const mapCss = fs.readFileSync(path.join(SRC, 'onomichi_map.css'), 'utf8');
const parlorSignFile = path.join(SRC, 'art', 'nikko-tokaichi-sign.jpg');
const parlorSignSrc = fs.existsSync(parlorSignFile)
  ? ' src="data:image/jpeg;base64,' + fs.readFileSync(parlorSignFile).toString('base64') + '"' : '';
const portCss = fs.readFileSync(path.join(SRC, 'port_days.css'), 'utf8');
const optionalSource = (name) => fs.existsSync(path.join(SRC, name)) ? fs.readFileSync(path.join(SRC, name), 'utf8') : '';
const bikeJs = optionalSource('onomichi_bicycle.js');
const bikeCss = optionalSource('onomichi_bicycle.css');
const apartmentCss = optionalSource('onomichi_apartment.css');
const marketCss = optionalSource('onomichi_market.css');
const apartmentJs = optionalSource('onomichi_apartment.js');
const marketJs = optionalSource('onomichi_market.js');
const fishingCss = ['onomichi_fishing_ui.css','onomichi_fishing_scene.css'].map(optionalSource).join('\n');
const fishingJs = ['onomichi_fishing.js','onomichi_fishing_scene.js','onomichi_fishing_audio.js','onomichi_fishing_ui.js'].map(optionalSource).join('\n');
const castAtlas = path.join(SRC, 'art', 'cabinet_cast.webp');
const freightGoldAtlas = path.join(SRC, 'art', 'raiko103_freight_gold_2d.webp');
const rivalCraneAtlas = path.join(SRC, 'art', 'raiko103_rival_crane_2d.webp');
const bridgeAtlas = path.join(SRC, 'art', 'raiko103_bridge_2d.webp');
const rushCrossingAtlas = path.join(SRC, 'art', 'raiko103_rush_crossing.webp');
const castSource = optionalSource('cabinet_show_cast.js');
const cabinetCastJs = castSource && fs.existsSync(castAtlas)
  ? castSource.replace('{{CABINET_CAST_WEBP}}', () => fs.readFileSync(castAtlas).toString('base64'))
    .replace('{{GENZO_ACTION_CEL_WEBP}}', () => fs.readFileSync(path.join(SRC, 'art', 'genzo_action_2d.webp')).toString('base64'))
    .replace('{{RAIKO103_FREIGHT_GOLD_2D_WEBP}}', () => fs.existsSync(freightGoldAtlas) ? fs.readFileSync(freightGoldAtlas).toString('base64') : '')
    .replace('{{RAIKO103_RIVAL_CRANE_2D_WEBP}}', () => fs.existsSync(rivalCraneAtlas) ? fs.readFileSync(rivalCraneAtlas).toString('base64') : '')
    .replace('{{RAIKO103_BRIDGE_2D_WEBP}}', () => fs.existsSync(bridgeAtlas) ? fs.readFileSync(bridgeAtlas).toString('base64') : '')
    .replace('{{RAIKO103_RUSH_CROSSING_WEBP}}', () => fs.existsSync(rushCrossingAtlas) ? fs.readFileSync(rushCrossingAtlas).toString('base64') : '') : '';
const cabinetShowCss = optionalSource('cabinet_show.css');
const cabinetIdleAtlas = path.join(SRC, 'art', 'genzo_idle_2d.webp');
const wharfHandAtlas = path.join(SRC, 'art', 'genzo_wharf_hand.webp');
const ordinaryStageAtlas = path.join(SRC, 'art', 'raiko103_ordinary_stages.webp');
const cabinetIdleJs = fs.existsSync(cabinetIdleAtlas)
  ? optionalSource('cabinet_idle_2d.js').replace('{{GENZO_IDLE_CEL_WEBP}}', () => fs.readFileSync(cabinetIdleAtlas).toString('base64'))
    .replace('{{GENZO_WHARF_HAND_WEBP}}', () => fs.existsSync(wharfHandAtlas) ? fs.readFileSync(wharfHandAtlas).toString('base64') : '')
    .replace('{{RAIKO103_ORDINARY_STAGES_WEBP}}', () => fs.existsSync(ordinaryStageAtlas) ? fs.readFileSync(ordinaryStageAtlas).toString('base64') : '') : '';
const cabinetShowJs = [optionalSource('reveal_voice.js').replace('{}; // @RAIKO103_STORY_VOICE', () => JSON.stringify(raikoStoryVoice)+';'), cabinetCastJs, optionalSource('cabinet_show_director.js'),
  optionalSource('onomichi_pachi_mechanism.js'), cabinetIdleJs].filter(Boolean).join('\n');
const mapJs = fs.readFileSync(path.join(SRC, 'onomichi_map.js'), 'utf8');
const gensanJs = fs.readFileSync(path.join(SRC, 'gensan_stage.js'), 'utf8');
const avatarJs = fs.readFileSync(path.join(SRC, 'avatar_studio.js'), 'utf8');
const portAvatarJs = fs.readFileSync(path.join(SRC, 'onomichi_avatar.js'), 'utf8');
// Redistributable recordings and original sounds; see audio/CREDITS.md for individual licenses.
const cabinetAudio = Object.fromEntries(['clink2', 'smart-pocket-bell', ...fs.readdirSync(path.join(SRC, 'audio')).filter(f => /^[MS]\d+\.mp3$/.test(f)).sort().map(f => f.slice(0,-4))].map(name =>
  [name, fs.readFileSync(path.join(SRC, 'audio', name + '.mp3'), 'base64')]));

const audioV2Js = fs.readFileSync(path.join(SRC, 'audio_studio_v2.js'), 'utf8');
const portSoundJs = fs.readFileSync(path.join(SRC, 'onomichi_soundscape.js'), 'utf8');
const engine3dJs = fs.readFileSync(path.join(SRC, 'engine_3d.js'), 'utf8');
// The card shop is the existing complete offline document, not a second card
// engine. Base64 keeps its closing script tags out of the enclosing runtime.
const setouchiCardDocument = fs.readFileSync(path.join(ROOT, 'docs', 'setouchi-legends', 'index.html')).toString('base64');
const setouchiCardLoader = fs.readFileSync(path.join(SRC, 'setouchi_card_pack.js'), 'utf8');
const rpgHubJs = fs.readFileSync(path.join(SRC, 'rpg_hub.js'), 'utf8')
  .replace('{{SETOUCHI_CARD_DOCUMENT_BASE64}}', () => setouchiCardDocument)
  .replace('{{JUN_TRADE_CONNECTED_HTML_BASE64}}',()=>financeEnabled?fs.readFileSync(path.join(SRC,'jun-trade-connected.html')).toString('base64'):'');
const slotHarborAtlas=path.join(SRC,'art','slot_cz_at_harbor.webp');
const normalSlotVisuals=['aim-junchan-motion.js','aim-junchan-view.js','aim-junchan-foley.js','aim-junchan-ui.js'].map(file=>fs.readFileSync(path.join(SRC,file),'utf8')).join('\n');
const normalSlotCss=fs.readFileSync(path.join(SRC,'aim-junchan-ui.css'),'utf8');
const gambleJs=fs.readFileSync(path.join(SRC,'game_gambling.js'),'utf8')
  .replace('{{SLOT_CZ_AT_HARBOR_WEBP}}',()=>fs.existsSync(slotHarborAtlas)?fs.readFileSync(slotHarborAtlas).toString('base64'):'');
// The local Shiogane trial is bundled before the game-center entry point.
const shioganeTrialCss = optionalSource('onomichi_shiogane_trial.css');
const shioganeTrialJs = [
  'shiogane/same-width/equal-orbs.js',
  'shiogane/same-width/equal-core.js',
  'shiogane/same-width/floor-rise.js',
  'shiogane/same-width/strata-spill.js',
  'shiogane/same-width/lift-space.js',
  'shiogane/same-width/center-lift-board.js',
  'shiogane/same-width/scene-seed.js',
  'shiogane/same-width/rising-award.js',
  'shiogane/same-width/checker-slot.js',
  'shiogane/same-width/tower-w-rules.js',
  'shiogane/same-width/onomichi_shiogane_checker_link.js',
  'shiogane/same-width/onomichi_shiogane_supply_link.js',
  'shiogane/same-width/onomichi_shiogane_rise_link.js',
  'shiogane/same-width/onomichi_shiogane_provider.js',
  'shiogane/same-width/render/tower-view.js',
  'shiogane/same-width/render/shiogane_cabinet_frame.js',
  'shiogane/same-width/render/onomichi_tower_medal_art.js',
  'shiogane/same-width/render/floor-lift-view.js',
  'shiogane/same-width/render/single-carriage-draw.js',
  'shiogane/same-width/shiogane-reel-show.js',
  'shiogane/same-width/supply-flap.js',
  'shiogane/same-width/integrated-view.js',
  'shiogane/same-width/trial-policy.js',
  'onomichi_shiogane_trial.js'
].map(optionalSource).filter(Boolean).join('\n');
// Bundle the same isolated scratch trial used by the standalone HTML, without fetch.
const scratchPath = path.join(ROOT, 'docs', 'scratch-lab', 'index.html');
const scratchDoc = fs.readFileSync(scratchPath, 'utf8');
const scratchMatch = scratchDoc.match(/<script data-jun-scratch-runtime>([\s\S]*?)<\/script>/);
if (!scratchMatch) throw new Error('Missing scratch trial runtime');
const scratchJs = scratchMatch[1];
const centerCss = optionalSource('onomichi_crane_practice.css') + '\n' + fs.readFileSync(path.join(SRC, 'harbor_pinball.css'), 'utf8');
const craneTrialJs = ['onomichi_crane_physics.js', 'onomichi_crane_view.js', 'onomichi_crane_practice.js']
  .map(optionalSource).filter(Boolean).join('\n');
const centerJs = ['harbor_pinball_core.js', 'harbor_pinball_art.js', 'harbor_pinball.js', 'game_center.js']
  .map(file => fs.readFileSync(path.join(SRC, file), 'utf8')).join('\n');
const lifeJs = fs.readFileSync(path.join(SRC, 'game_life.js'), 'utf8');
const careerJs = optionalSource('onomichi_career.js');
const campusJs = optionalSource('onomichi_campus.js');
const campusStudyJs = optionalSource('onomichi_campus_study.js');
const campusPhotoClubJs = optionalSource('onomichi_campus_photo_club.js');
const lettersJs = optionalSource('onomichi_letters.js');
const lettersCss = optionalSource('onomichi_letters.css');
const housingJs = optionalSource('onomichi_housing.js');
const furnitureJs = optionalSource('onomichi_furniture.js');
const furnitureCss = optionalSource('onomichi_furniture.css');
const lifeCalendarJs = optionalSource('onomichi_calendar.js');
const townClockJs = optionalSource('onomichi_town_clock.js');
const fireworksJs = optionalSource('onomichi_fireworks.js');
const fireworksCss = optionalSource('onomichi_fireworks.css');
const kitchenJs=optionalSource('onomichi_recipes.js');
const kitchenCss=optionalSource('onomichi_recipes.css');
const portDaysJs = fs.readFileSync(path.join(SRC, 'port_days.js'), 'utf8');
const portUiJs = optionalSource('onomichi_ledger.js')+'\n'+fs.readFileSync(path.join(SRC, 'onomichi_ui.js'), 'utf8');

// 1. Page title (unified to Junsei Simulator)
html = html.replace(
  /<title>[\s\S]*?<\/title>/,
  '<title>Junsei Simulator</title>'
);

// 2. Inject RPG styles + modal z-index layering
const extraZCss = `
.drawer-backdrop { z-index: 132 !important; }
.story-modal { z-index: 136 !important; }
#blackoutOverlay { z-index: 138 !important; }
`;
html = html.replace('</style>', `\n${rpgCss}\n${extraZCss}\n${designSystemCss}\n${mapCss}\n${portCss}\n${fireworksCss}\n${kitchenCss}\n${furnitureCss}\n${lettersCss}\n${apartmentCss}\n${bikeCss}\n${marketCss}\n${shioganeTrialCss}\n${centerCss}\n${normalSlotCss}\n${fishingCss}${cabinetShowCss ? "\n" + cabinetShowCss : ""}\n</style>`);

// 3. Inject Cinematic 3D Title Screen + Animal-Crossing Full-3D Town + Hamburger One-Touch Warp Menu
const rpgMarkup = `
<!-- =========================================================
     CINEMATIC 3D TITLE SCREEN (LIVE 3D TOWN + FULL-BODY AVATAR!)
========================================================= -->
<div id="titleScreen">
  <canvas id="title3dCanvas"></canvas>

  <img class="title-street" alt="" src="data:image/webp;base64,${fs.readFileSync(path.join(SRC, 'onomichi.webp')).toString('base64')}">
  <div class="opening-credit">
    <div>広島県 尾道市　／　ONOMICHI</div>
    <h1>順ちゃん<br><span>シミュレーター</span></h1>
    <p id="titleModeIntro">海と坂の町で暮らす、返済までの60日。</p>
    <small style="display:block;margin-top:5px;color:#edf2ff;font-size:11px;">一部の遊技演出は非公式のファン制作です。<br>音声合成：VOICEVOX Nemo</small>
  </div>

  <div class="title-btn-stack">
    <nav class="life-mode-switch" aria-label="ゲームモード">
      <a id="modeStoryLink" href="?mode=story">返済ストーリー</a>
      <a id="modeFreeLink" href="?mode=free">自由生活</a>
    </nav>
    <div id="lifeSetup" class="life-setup" hidden>
      <label>最初の資金
        <select id="lifeStartCash"><option value="30000">3万円</option><option value="100000">10万円</option><option value="300000">30万円</option></select>
      </label>
      <label>最初の仕事
        <select id="lifeStartCareer"><option value="student">大学生</option><option value="freeter">フリーター</option><option value="regular">正社員</option><option value="halows_mgr">ハローズ副店長</option></select>
      </label>
    </div>
    <button class="title-btn cont font-pop" id="titleContinueBtn" style="display:none;">📂 つづきから</button>
    <button class="title-btn start font-pop" id="titleNewGameBtn">尾道で暮らし始める</button>
    <div class="mg-row2">
      <button class="title-btn font-pop" id="titleWardrobeBtn" style="padding:10px 8px;font-size:12.5px;background:rgba(56,189,248,0.24);border-color:#7dd3fc;">キャラメイク</button>
      <button class="title-btn font-pop" id="titleEndingsBtn" style="padding:10px 8px;font-size:12.5px;">エンディング</button>
    </div>
  </div>
</div>

<!-- =========================================================
     ANIMAL-CROSSING FULL-SCREEN 3D TOWN + JOYSTICK + HAMBURGER
========================================================= -->
<div id="rpgShell">
  <header class="rpg-topbar">
    <div class="rpg-top-row1">
      <div class="rpg-day-badge font-pop" id="rpgDayBadge">🌅 DAY1/60 朝 09:00</div>
      <div class="rpg-money-box">
        <span class="rpg-cash" id="rpgCashVal">¥3,500</span>
        <span class="rpg-debt" id="rpgDebtVal">借¥1,000k</span>
        <button id="rpgSoundBtn" aria-label="サウンド切替" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.24);border-radius:7px;color:#fff;font-size:11px;padding:3px 6px;cursor:pointer;">🔊</button>
        <button id="hamburgerOpenBtn" aria-label="メニュー・ワープ" style="background:linear-gradient(180deg,#f59e0b,#b45309);border:1px solid #fef08a;border-radius:7px;color:#111;font-size:13px;font-weight:900;padding:2px 8px;cursor:pointer;">☰</button>
      </div>
    </div>
    <div class="rpg-bars-row">
      <div class="rpg-stat-chip">
        <div class="rpg-stat-head"><span>体力</span><span id="rpgHpTxt">82</span></div>
        <div class="rpg-bar-track"><div class="rpg-bar-fill" id="rpgHpBar" style="width:82%;background:#4ade80;"></div></div>
      </div>
      <div class="rpg-stat-chip">
        <div class="rpg-stat-head"><span>正気</span><span id="rpgSanityTxt">100%</span></div>
        <div class="rpg-bar-track"><div class="rpg-bar-fill" id="rpgSanityBar" style="width:100%;background:#38bdf8;"></div></div>
      </div>
      <div class="rpg-stat-chip">
        <div class="rpg-stat-head"><span>依存</span><span id="rpgAddictTxt">10%</span></div>
        <div class="rpg-bar-track"><div class="rpg-bar-fill" id="rpgAddictBar" style="width:10%;background:#ff2a85;"></div></div>
      </div>
      <div class="rpg-stat-chip">
        <div class="rpg-stat-head"><span>コミュ</span><span id="rpgCommuTxt">12</span></div>
        <div class="rpg-bar-track"><div class="rpg-bar-fill" id="rpgCommuBar" style="width:12%;background:#fbbf24;"></div></div>
      </div>
      <div class="rpg-stat-chip">
        <div class="rpg-stat-head"><span>適応</span><span id="rpgSocialTxt">15</span></div>
        <div class="rpg-bar-track"><div class="rpg-bar-fill" id="rpgSocialBar" style="width:15%;background:#60a5fa;"></div></div>
      </div>
      <div class="rpg-stat-chip">
        <div class="rpg-stat-head"><span id="rpgCreditLbl">単位</span><span id="rpgCreditTxt">38/50</span></div>
        <div class="rpg-bar-track"><div class="rpg-bar-fill" id="rpgCreditBar" style="width:76%;background:#a78bfa;"></div></div>
      </div>
    </div>
  </header>

  <!-- FULL-SCREEN INTERACTIVE ANIMAL-CROSSING 3D TOWN -->
  <main class="town-full-stage">
    <canvas id="town3dCanvas"></canvas>
    <img id="parlorSignSource" alt="" hidden${parlorSignSrc}>
    <div id="omTownFallback" class="om-town-fallback">
      <div><strong>坂と海の尾道</strong><p>この端末では3Dを表示できません。地図とワンタッチ移動で引き続き遊べます。</p>
      <button id="omFallbackMapBtn" type="button">街の地図を開く</button></div>
    </div>
    <div id="town3dLabels"></div>

    <!-- Cute Floating Speech & Status Strip -->
    <div class="town-float-speech">
      <div class="town-float-av" id="junAvatarBox"></div>
      <div style="flex:1;min-width:0;">
        <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:900;color:#b45309;">
          <span id="junNameTxt" class="font-pop" style="text-shadow:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">順ちゃん｜🎓 ほぼ休学大学生</span>
          <span id="junSubBadges" style="white-space:nowrap;color:#0284c7;">月収10万 ⏳残59日</span>
        </div>
        <div id="junSpeechText" style="font-size:10px;line-height:1.3;color:#1e293b;font-weight:800;">読み込み中…</div>
      </div>
    </div>

    <!-- Virtual 360° Joystick (Mobile & Touch Tablet!) -->
    <div class="joy-base" id="joyBase" aria-label="移動ジョイスティック">
      <div class="joy-knob" id="joyKnob"></div>
    </div>

    <!-- PC Keyboard & Mouse Controls Guide Pill (auto-shown on PC/wide screens) -->
    <div id="pcTownControlsHint" class="pc-ctrl-hint">⌨️ <b>WASD / 矢印</b>:移動 ｜ <b>Shift</b>:ダッシュ ｜ <b>E / Enter</b>:入る ｜ <b>右ドラッグ / ホイール</b>:カメラ ｜ <b>M</b>:ワープ</div>

    <!-- Dynamic Proximity "🚪 Enter [Building]!" Action Button -->
    <button id="townEnterDoorBtn" class="font-pop">🚪 施設に入る!</button>
  </main>

  <nav class="rpg-bottom-nav">
    <button class="rpg-nav-btn repay font-pop" id="navWarpBtn"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16M15 5v16"/></svg><span>ワンタッチ移動</span></button>
    <button class="rpg-nav-btn font-pop" id="navWardrobeBtn"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M9 5a3 3 0 1 1 3 3v3L2 18v2h20v-2l-10-7"/></svg><span>着せ替え</span></button>
    <button class="rpg-nav-btn font-pop" id="navFinanceBtn"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M20 8V5H5a2 2 0 0 0 0 4h16v12H5a2 2 0 0 1-2-2V7M21 13h-6v4h6"/></svg><span>返済/金融</span></button>
    <button class="rpg-nav-btn font-pop" id="navDiaryBtn"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M6 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M8 3v18M11 8h6M11 12h4"/></svg><span>日記/ED</span></button>
  </nav>
</div>

<!-- HAMBURGER SLIDE-IN QUICK-WARP & FULL TOWN DIRECTORY -->
<div id="hamburgerBackdrop" aria-label="ワンタッチ移動" role="dialog" aria-modal="true">
  <div class="ham-panel">
    <div class="ham-head">
      <div class="town-heading"><small>ONOMICHI　／　尾道</small>行き先を選ぶ</div>
      <button class="sub-back-btn" id="hamburgerCloseBtn">✕ 閉じる</button>
    </div>
    <div class="ham-body">
      <div class="town-filters" role="group" aria-label="行き先の絞り込み">
        <button aria-pressed="true">すべて</button><button aria-pressed="false">暮らし</button><button aria-pressed="false">遊び</button><button aria-pressed="false">仕事・学校</button>
      </div>
      <section class="town-grid" data-group="1 3">
        <button class="loc-card loc-halows" id="locHalows">
          <div class="loc-head"><span class="loc-ico">🛒</span><span class="loc-tag open">24時間営業</span></div>
          <div class="loc-title">スーパー ハローズ</div>
          <div class="loc-desc">食料品・日用品・アルバイト</div>
        </button>
      </section>
      <section class="town-grid" data-group="1 2">
        <button class="loc-card" id="locQuay" style="grid-column:1/-1">
          <div class="loc-head"><span class="loc-ico">⛴</span><span class="loc-tag open">海岸通り</span></div>
          <div class="loc-title">尾道駅前・海岸通り</div>
          <div class="loc-desc">海釣り・渡船 ／ 三毛猫のミカン ／ 釣り手帳</div>
        </button>
      </section>
      <section class="town-grid" data-group="1">
        <button class="loc-card loc-parents" id="locParents">
          <div class="loc-head"><span class="loc-ico">🏡</span><span class="loc-tag hot">お小遣い/借入</span></div>
          <div class="loc-title">実家へ帰省</div>
          <div class="loc-desc">尾道駅 → 岡山駅 → 南区</div>
        </button>
        <button class="loc-card loc-home" id="locHome" style="grid-column:1/-1;">
          <div class="loc-head"><span class="loc-ico">🏠</span><span class="loc-tag open">👗着替 🧻×4</span></div>
          <div class="loc-title">坂の上の自宅</div>
          <div class="loc-desc">ドパロワ3D・着せ替え・賢者タイム・爆睡</div>
        </button>
      </section>
      <section class="town-grid" data-group="2">
        <button class="loc-card" id="locCenter" style="border-color:rgba(167,139,250,0.55);">
          <div class="loc-head"><span class="loc-ico">🕹️🪙</span><span class="loc-tag open">営業中</span></div>
          <div class="loc-title">ドパミンゲームセンター</div>
          <div class="loc-desc">メダル/スマートボール/音ゲー/クレーン/ホッケー</div>
        </button>
        <button class="loc-card" id="locSetouchiCards" hidden style="display:none">
          <div class="loc-head"><span class="loc-ico" aria-hidden="true">🎴</span><span class="loc-tag open">独立コイン</span></div>
          <div class="loc-title">潮風カード店</div>
          <div class="loc-desc">原画・パック開封・収集・査定</div>
        </button>
        <button class="loc-card" id="locScratchTrial" hidden style="display:none">
          <div class="loc-head"><span class="loc-ico" aria-hidden="true">⚓</span><span class="loc-tag open">独立試遊</span></div>
          <div class="loc-title">尾道港のくじ売り場</div>
          <div class="loc-desc">銀はがし・本編の財布と連動しません</div>
        </button>
        <button class="loc-card loc-pachi" id="locPachinko" style="grid-column:1/-1;">
          <div class="loc-head"><span class="loc-ico">🎰🍒</span><span class="loc-tag open">ゲーム内施設</span></div>
          <div class="loc-title">NIKKO十日市店</div>
          <div class="loc-desc">実店舗とは無関係のゲーム内施設です。</div>
        </button>
        <button class="loc-card loc-casino" id="locCasino">
          <div class="loc-head"><span class="loc-ico">🃏</span><span class="loc-tag open">🍄3Dポーカー</span></div>
          <div class="loc-title">裏カジノ『黒薔薇』</div>
          <div class="loc-desc">3D絵合わせポーカー/BJ</div>
        </button>
        <button class="loc-card loc-horse" id="locHorse">
          <div class="loc-head"><span class="loc-ico">🏇</span><span class="loc-tag open">G1発走中</span></div>
          <div class="loc-title">3D競馬 WINS</div>
          <div class="loc-desc">ゲーセン3D観戦</div>
        </button>
        <button class="loc-card loc-boat" id="locBoat">
          <div class="loc-head"><span class="loc-ico">🚤</span><span class="loc-tag open">開催中</span></div>
          <div class="loc-title">3D競艇</div>
          <div class="loc-desc">3D水上万舟券</div>
        </button>
      </section>
      <section class="town-grid" data-group="3">
        <button class="loc-card" id="locFurniture" hidden style="display:none">
          <div class="loc-head"><span class="loc-ico" aria-hidden="true">椅</span><span class="loc-tag open">自由生活</span></div>
          <div class="loc-title">家具と中古品の店</div>
          <div class="loc-desc">購入・中古・持ち物の配置</div>
        </button>
        <button class="loc-card loc-univ" id="locUniv">
          <div class="loc-head"><span class="loc-ico">🏫</span><span class="loc-tag open">単位38/50</span></div>
          <div class="loc-title">大学キャンパス</div>
          <div class="loc-desc">講義/ケンジ</div>
        </button>
        <button class="loc-card loc-career" id="locCareer">
          <div class="loc-head"><span class="loc-ico">👔</span><span class="loc-tag open">面接/中退</span></div>
          <div class="loc-title">面接センター</div>
          <div class="loc-desc">正社員＆中退</div>
        </button>
        <button class="loc-card" id="locKoban" style="border-color:rgba(248,113,113,0.45);">
          <div class="loc-head"><span class="loc-ico">🚔</span><span class="loc-tag open">24時間警戒</span></div>
          <div class="loc-title">ドパ交番</div>
          <div class="loc-desc">前科・出禁確認</div>
        </button>
      </section>
      <section class="debt-goal-card">
        <div class="debt-goal-row">
          <span style="color:#ffe285;">🎯 借金100万円完済目標</span>
          <span id="debtGoalPct" style="color:#ff8fa3;">残 ¥1,000,000 (0%)</span>
        </div>
        <div class="rpg-bar-track" style="height:6px;">
          <div class="rpg-bar-fill" id="debtGoalFill" style="width:0%;background:linear-gradient(90deg,#ff2a85,#ffd24c,#4ade80);"></div>
        </div>
        <div style="font-size:10px;color:#bae6fd;line-height:1.45;" id="nextActionHint">💡 次の一手を確認中…</div>
        <div style="font-size:9.5px;color:#94a3b8;" id="debtGoalSub">🚨取り立てあと9日 ｜ 給料日あと15日 ｜ 家賃あと7日</div>
      </section>

    </div>
      <div class="mg-row3">
        <button class="mg-btn cyan" id="hamWardrobeBtn" style="padding:7px 3px;font-size:10.5px;">着せ替え</button>
        <button class="mg-btn dark" id="navSkipBtn" style="padding:7px 3px;font-size:10.5px;">4時間進める</button>
        <button class="mg-btn dark" id="navSaveBtn" style="padding:7px 3px;font-size:10.5px;">保存・音源</button>
      </div>

  </div>
</div>

<!-- FULL-SCREEN SUB-ACTIVITY VIEW -->
<div class="rpg-subview" id="rpgSubView" role="dialog" aria-modal="true" aria-labelledby="subViewTitle">
  <header class="sub-header">
    <div class="sub-title font-pop" id="subViewTitle" role="heading" aria-level="1" tabindex="-1">施設</div>
    <div class="sub-header-actions" style="display:flex;align-items:center;gap:6px;">
      <span class="sub-meta" id="subViewMeta" aria-label="所持金">¥3,500</span>
      <button class="sub-back-btn" id="subViewBackBtn" type="button">← 街へ戻る</button>
    </div>
  </header>
  <div id="subGuideSlot"></div>
  <div class="sub-body" id="subViewBody"></div>
</div>

<div id="rpgEventModal" role="dialog" aria-modal="true">
  <div class="rpg-ev-box" id="rpgEventBox"></div>
</div>

<div id="travelOverlay">
  <div class="travel-ico">🚶</div>
  <div class="travel-txt font-pop">移動中…</div>
</div>

<div id="rpgToast" role="status" aria-live="polite" title="タップで閉じる"></div>
`;

html = html.replace('<div id="app">', `${rpgMarkup}\n<div id="app">`);

// 4. Add Return to Town button in top HUD + dedicated compact Parlor Floor / Daipan / Magnet Goto strip below sand-bar (zero HUD collision at 390px!)
html = html.replace(
  '<button class="icon-btn" id="retreatBtn" title="退店・1日を終える" aria-label="退店・1日を終える">🚪</button>',
  '<button id="returnTownBtn" title="街マップへ戻る">🗺️街</button>\n      <button class="icon-btn" id="retreatBtn" title="退店・1日を終える" aria-label="退店・1日を終える">🚪</button>'
);
html = html.replace(
  '  <!-- 3. MAIN PACHINKO STAGE -->',
  '  <div class="pachi-crime-bar" style="display:grid;grid-template-columns:1.15fr 1fr 1fr;gap:4px;padding:3px 6px;background:rgba(10,14,28,0.92);border-bottom:1px solid rgba(255,210,76,0.22);flex-shrink:0;">\n    <button id="pachiFloorBtn" title="台選び・スロ移動" style="background:linear-gradient(180deg,#0284c7,#0369a1);border:1px solid #7dd3fc;color:#fff;border-radius:7px;font-size:10.5px;font-weight:900;padding:4px 4px;cursor:pointer;">💺 台移動 / スロ</button>\n    <button id="pachiDaipanBtn" title="台パン(危険!)" style="background:linear-gradient(180deg,#dc2626,#7f1d1d);border:1px solid #fca5a5;color:#fff;border-radius:7px;font-size:10.5px;font-weight:900;padding:4px 4px;cursor:pointer;">👊 台パン</button>\n    <button id="pachiMagnetBtn" title="磁石ゴト(違法!)" style="background:linear-gradient(180deg,#7e22ce,#4c1d95);border:1px solid #e879f9;color:#fff;border-radius:7px;font-size:10.5px;font-weight:900;padding:4px 4px;cursor:pointer;">🧲 磁石ゴト</button>\n  </div>\n\n  <!-- 3. MAIN PACHINKO STAGE -->'
);

// 5. Economy & save hooks
html = html.replace("const SAVE_KEY = 'dopamine_pachinko_debt_hell_v4';", "const SAVE_KEY = 'junchan_gamble_rpg_v7';");
html = html.replace(
  "walletYen: 19000,\n      sandCreditYen: 1000,\n      balls: 250,",
  "walletYen: 3500,\n      sandCreditYen: 0,\n      balls: 0,\n      junDebt: 1000000,"
);
html = html.replace(
  "return Math.round((s.consumer1Debt || 0) + (s.consumer2Debt || 0) + (s.yamikinDebt || 0) + (s.settledDebt || 0) + (s.rentArrears || 0));",
  "return Math.round((s.junDebt || 0) + (s.consumer1Debt || 0) + (s.consumer2Debt || 0) + (s.yamikinDebt || 0) + (s.settledDebt || 0) + (s.rentArrears || 0));"
);
html = html.replace(
  "saveData.consumer1Debt = 0; saveData.consumer2Debt = 0; saveData.yamikinDebt = 0;",
  "saveData.junDebt = 0; saveData.consumer1Debt = 0; saveData.consumer2Debt = 0; saveData.yamikinDebt = 0;"
);
html = html.replace(
  "const edDef = ENDINGS.find(e => e.id === endId);",
  "const allEds = ENDINGS.concat((window.__JUN_RPG && window.__JUN_RPG.EXTRA_ENDINGS) || []);\n    const edDef = allEds.find(e => e.id === endId);"
);
html = html.replace("ENDING UNLOCKED (${unlockedCnt}/${ENDINGS.length})", "ENDING UNLOCKED (${unlockedCnt}/${allEds.length})");
html = html.replace(
  "function syncAllUI() {",
  "function syncAllUI() {\n    if (window.__JUN_RPG && window.__JUN_RPG.renderHub) { try { window.__JUN_RPG.renderHub(); } catch(_){} }"
);

// 6. Core bridge + bundle all 6 modules into ONE self-contained offline HTML!
const bridgeSnippet = `
  window.__JUN_CORE = {
    buildPegs, isRaikoSisterNumber, raikoSwitchBlocker,
    mode: PLAY_MODE,
    canReplaceSave: () => !futureSaveBlocked && canSaveAgainstShared(),
    saveNeedsReload,
    canUseSharedStorage:()=>!FREE_LIFE||(canSaveAgainstShared()&&!freeGate?.offline),
    getSave: () => FREE_LIFE&&(saveNeedsReload()||strictPendingReceipt?.phase==='observe')?JSON.parse(JSON.stringify(saveData)):saveData,
    setSave: (s) => { if(FREE_LIFE&&!canSaveAgainstShared())return false;if(hasIntegratedFinance(saveData)||hasIntegratedFinance(s)||normalSlotRecord(saveData)||normalSlotRecord(s))return false;if(freeGate?.strict)return persistFreeReplacement(saveData,s);saveData = s; ledgerBaseline = Number(s?.walletYen); },
    getFreeWriterCapability: () => FREE_LIFE ? {exclusive:!!freeGate?.strict,writable:!!freeGate?.strict&&freeGate.alive&&freeActionAllowed(),finance:!!(freeGate?.canTrade||freeGate?.canOfferFinance)} : {exclusive:false,finance:false},
    persist: (showToastFlag = false) => persistSave(showToastFlag),
    persistHousingReplacement,
    persistFreeEconomicReplacement: (expected,next,scope)=>{if(!freeGate?.strict||(scope&&!financialLifecycleAllowed(scope)))return false;if(scope==='confiscate'&&hasIntegratedFinance(expected)){try{next=JunTradeV5Host.stageLifecycle(JunTrade,{...expected,cashLedger:stagedCashLedger(expected)},next,scope).next;}catch(_){return false;}}if(scope==='confiscate'&&NormalSlotAuthority?.active(normalSlotRecord(expected))){next=NormalSlotAuthority.confiscate(expected,next);if(!next)return false;return persistFreeReplacement(expected,next,()=>true,'in-place',null,{kind:'aim-confiscate'});}return persistFreeReplacement(expected,next,()=>true,'in-place');},
    openFinanceSession,
    normalSlotStatus,openNormalSlotSession,finishNormalExitTime,
    smartPhysicalStatus,startSmartPhysical,checkpointSmartPhysical,settleSmartPhysical,hasActiveSmartPhysical:()=>!!smartRecord()?.active,
    getFinanceDebtOverview: () => FREE_LIFE&&hasIntegratedFinance(saveData)?JunTradeV5Host.overview(saveData):null,
    ejectAfterArrest: ()=>{ejectPachinkoCabinet();syncAllUI();},
    getSaveSlots: () => getManualSaveSlots(),
    saveToSlot: (slotId) => saveToSlot(slotId),
    loadFromSlot: (slotId) => loadFromSlot(slotId),
    deleteSaveSlot: (slotId) => deleteSaveSlot(slotId),
    getDiagnostics: () => getDiagnostics(),
    clearDiagnostics: () => clearDiagnostics(),
    syncAll: () => syncAllUI(),
    getTotalDebt: () => getTotalDebt(),
    shiftPsyche: (sanD, addD) => freeActionAllowed()&&shiftPsyche(sanD, addD),
    openDrawer: (tab) => openDrawer(tab),
    closeDrawer: () => closeDrawer(),
    openNuma: () => freeActionAllowed()&&openNumaMiniGame(),
    doBankruptcy: () => freeActionAllowed()&&doBankruptcy(),
    resetKeepMeta: (setup) => {
      if(!financialLifecycleAllowed('reset'))return false;
      if (futureSaveBlocked || !canSaveAgainstShared()) return false;
      const meta = { seenEffects: saveData.seenEffects, unlockedEndings: saveData.unlockedEndings };
      const keptAv = saveData.avatar ? { ...saveData.avatar } : null;
      if(freeGate?.strict){const next=createDefaultSave(meta,setup);if(keptAv)next.avatar=keptAv;if(!persistFreeReplacement(saveData,next,()=>true,'reset'))return false;resetRuntimeMachine();syncAllUI();return true;}
      saveData = createDefaultSave(meta, setup);
      ledgerBaseline = saveData.walletYen;
      if (keptAv) saveData.avatar = keptAv;
      resetRuntimeMachine();
      persistSave(false);
      syncAllUI();
      return true;
    },
    unlockEnding: (id, head, text, cls, cont) => freeActionAllowed()&&unlockEnding(id, head, text, cls, cont),
    getBaseEndings: () => ENDINGS,
    resizeCanvas: () => resizeCanvas(),
    stopAllAuto: () => stopAllAuto(),
    activateMagnet: (sec = 8) => {
      if(!freeActionAllowed())return false;
      game.magnetTimer = sec;
      spawnShockwave(HESO.x, HESO.y, '#38bdf8', 140, 6);
      sfx.sakibare();
    },
    triggerDaipan: () => {
      if(!freeActionAllowed())return false;
      game.shake = Math.max(game.shake || 0, 22);
      for (const b of balls) {
        if (!b.inLane) {
          b.vy -= 260 + Math.random() * 140;
          b.vx += (HESO.x - b.x) * 1.45 + (Math.random() - 0.5) * 140;
        }
      }
      spawnShockwave(225, 420, '#ff1e42', 220, 8);
      spawnParticles(225, 420, 22, '#ff4d6d', 90, 260, 2, 5, 160);
      sfx.gimmickDrop();
    },
    setCurrentSpinCount: (n) => {
      if(!freeActionAllowed())return false;
      saveData.currentSpinCount = Math.max(0, Math.round(n || 0));
      syncAllUI();
    },
    confiscateAllAssets: () => {
      if(!freeActionAllowed())return false;
      if(!financialLifecycleAllowed('confiscate'))return false;
      if(freeGate?.strict){let next={...saveData,walletYen:0,sandCreditYen:0,balls:0,heldPrizes:{gold5000:0,silver1000:0,bronze200:0}};if(hasIntegratedFinance(saveData)){try{next=JunTradeV5Host.stageLifecycle(JunTrade,{...saveData,cashLedger:stagedCashLedger(saveData)},next,'confiscate').next;}catch(_){return false;}}if(!persistFreeReplacement(saveData,next,()=>true,'in-place'))return false;ejectPachinkoCabinet();syncAllUI();return true;}
      ejectPachinkoCabinet();
      saveData.walletYen = 0;
      saveData.sandCreditYen = 0;
      saveData.balls = 0;
      saveData.heldPrizes = { gold5000: 0, silver1000: 0, bronze200: 0 };
      persistSave(false);
      syncAllUI();
    },
    sfx
  };
`;

html = html.replace(
  "  resizeCanvas();\n  syncAllUI();\n  requestAnimationFrame(tick);\n})();",
  () => `${bridgeSnippet}\n  resizeCanvas();\n  syncAllUI();\n  requestAnimationFrame(tick);\n})();\nif(__junFreeGate&&__junFreeGate.alive===false)return;\n\n${gensanJs}\n\n${avatarJs}\n\n${portAvatarJs}\n\n${portSoundJs}\n\n${audioV2Js}\n\n${engine3dJs}\n\n${bikeJs}\n\n${setouchiCardLoader}\n\n${townClockJs}\n\n${rpgHubJs}\n\n${normalSlotVisuals}\n\n${gambleJs}\n\n${shioganeTrialJs}\n\n${scratchJs}\n\n${craneTrialJs}\n\n${centerJs}\n\n${lifeJs}\n\n${lifeCalendarJs ? lifeCalendarJs + "\n\n" : ""}${kitchenJs ? kitchenJs + "\n\n" : ""}${lettersJs ? lettersJs + "\n\n" : ""}${portDaysJs}\n\n${fireworksJs}\n\n${housingJs}\n\n${careerJs}\n\n${campusJs}\n\n${campusStudyJs}\n\n${campusPhotoClubJs}\n\n${furnitureJs}\n\n${mapJs}\n\n${apartmentJs}\n\n${marketJs}\n\n${fishingJs}${cabinetShowJs ? "\n\n" + cabinetShowJs : ""}\n\nwindow.__JUN_RPG.initHub();\n\n${portUiJs}`
);

html = html.replace('/*CABINET_AUDIO*/{}', () => JSON.stringify(cabinetAudio));

// Independent Ferry facility; add after town/vehicle and cabinet assembly.
const ferryCss = optionalSource('onomichi_ferry.css');
const ferryJs = optionalSource('onomichi_ferry.js');
if (ferryCss) html = html.replace('</style>', () => ferryCss + '\n</style>');
if (ferryJs) html = html.replace('\nwindow.__JUN_RPG.initHub();', () => '\n' + ferryJs + '\n\nwindow.__JUN_RPG.initHub();');
const cafeteriaJs=optionalSource('onomichi_cafeteria.js');
if(cafeteriaJs) html=html.replace('\nwindow.__JUN_RPG.initHub();',()=> '\n'+cafeteriaJs+'\n\nwindow.__JUN_RPG.initHub();');
const ramenShopJs = optionalSource('onomichi_ramen_shop.js');
if (ramenShopJs) html = html.replace('\nwindow.__JUN_RPG.initHub();', () => '\n' + ramenShopJs + '\n\nwindow.__JUN_RPG.initHub();');
const wharfCafeJs = optionalSource('onomichi_wharf_cafe.js');
if (wharfCafeJs) html = html.replace('\nwindow.__JUN_RPG.initHub();', () => '\n' + wharfCafeJs + '\n\nwindow.__JUN_RPG.initHub();');
const islandTradePath=path.join(ROOT,'docs','island-market-lab','trade-runtime.js');
if(fs.existsSync(islandTradePath)) html=html.replace('\nwindow.__JUN_RPG.initHub();',()=> '\n'+fs.readFileSync(islandTradePath,'utf8')+'\n\nwindow.__JUN_RPG.initHub();');
for (const scene of ['channel', 'flat', 'minami', 'platform', 'sanyo']) {
  const art = fs.readFileSync(path.join(SRC, scene + '.webp')).toString('base64');
  html = html.replace('ONOMICHI_' + scene, () => 'data:image/webp;base64,' + art);
}
// TEST-ONLY flag. Default build NEVER accepts or creates linked finance records.
const financeEngine=fs.readFileSync(path.join(SRC,'jun-finance-lifecycle-engine.js'),'utf8');
const financeHostModule=fs.readFileSync(path.join(SRC,'v5-finance-host.js'),'utf8');
const configureFinance=financeEnabled?'\n;globalThis.__JUN_FREE_WRITER_V1=globalThis.__JUN_FREE_WRITER_V1.withFinance(s=>{JunTradeV5Host.validateIntegrated(JunTrade,s);return true});\n':'';
const financeChannel=financeEnabled?fs.readFileSync(path.join(SRC,'jun-finance-channel.js'),'utf8'):'';
const smartPhysicalModule=fs.readFileSync(path.join(SRC,'smart-physical-v1.js'),'utf8');
const configurePhysical='\n;globalThis.__JUN_FREE_WRITER_V1=globalThis.__JUN_FREE_WRITER_V1.withPhysical(__JUN_SMART_PHYSICAL_V1.validator(JunTrade,JunTradeV5Host));\n';
const normalSlotAuthority=['aim-junchan-core.js','aim-junchan-authority.js'].map(file=>fs.readFileSync(path.join(SRC,file),'utf8')).join('\n');
const configureNormalSlot='\n;globalThis.__JUN_FREE_WRITER_V1=globalThis.__JUN_FREE_WRITER_V1.withNormalSlot(globalThis.JunseiAimAuthority);\n';
const freeWriterCode=normalSlotAuthority+'\n'+financeEngine+'\n'+financeHostModule+'\n'+smartPhysicalModule+'\n'+fs.readFileSync(path.join(SRC,'free-save-gate.js'),'utf8')+configurePhysical+configureFinance+configureNormalSlot+'\n'+financeChannel;
html=html.replace('<script>',()=>'<script>'+freeWriterCode+'\n;(function(){const boot=(__junFreeGate)=>{\n');
html=html.replace('</script>',()=> '\n};if(new URLSearchParams(location.search).get("mode")==="free"){globalThis.__JUN_FREE_WRITER_V1.bootstrap(window,"junchan_gamble_rpg_v7::free_life_v1",boot);}else boot(null);})();\n</script>');
const outPath = path.join(ROOT, 'index.html');
const namedOutPath = path.join(ROOT, 'junsei-simulator.html');
fs.writeFileSync(outPath, html, 'utf8');
fs.writeFileSync(namedOutPath, html, 'utf8');

const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error('No <script> block'); process.exit(1); }
new Function(m[1]);
console.log('BUILD_OK! Single offline HTML:', outPath, 'and', namedOutPath, 'size:', html.length, 'bytes, lines:', html.split('\n').length);
