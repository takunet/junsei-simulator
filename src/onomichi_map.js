/* Original offline schematic for the fictional Onomichi neighborhood. */
(() => {
  'use strict';

  const places = {
    locQuay: ['暮らし・遊び','海釣り、渡船乗り場、釣り手帳。駅から岡山方面へも出られる。'],
    locHome: ['暮らし','坂の途中にある六畳一間。休息と衣食の拠点。'],
    locHalows: ['暮らし','近所のスーパー。生活の買い物や仕事に立ち寄れる。'],
    locKoban: ['暮らし','防犯や生活の相談窓口。'],
    navFinanceBtn: ['暮らし','借入残高の確認、返済と質入れ。'],
    locUniv: ['仕事・学校','講義、単位、キャンパスでの交流。'],
    locCareer: ['仕事・学校','仕事を探すときの面接窓口。'],
    locCenter: ['遊び','メダルゲームやエアホッケーを楽しめる。'],
    locPachinko: ['遊び','実店舗とは無関係のゲーム内施設です。'],
    locHorse: ['遊び','競馬の場外発売所。発走時刻に注意。'],
    locBoat: ['遊び','ボートレースの場外発売所。'],
    locCasino: ['遊び','裏路地に隠れた遊び場。']
  };
  // The renderer supplies authoritative positions when initialized. This small
  // offline fallback keeps directions available without a WebGL context.
  const fallback = [['locQuay','尾道駅・海岸通り',0,-11.6],['locHome','坂の上の自宅',-7.5,4.5],
    ['locHalows','ハローズ',7.5,4.5],['locKoban','ドパ交番',-2.6,-7],['navFinanceBtn','金融・質屋',8,12.1],
    ['locUniv','大学',-2.8,9.2],['locCareer','面接センター',8.2,-8.2],['locCenter','ドパミンゲームセンター',-8.1,12.1],
    ['locPachinko','NIKKO十日市店',-7.5,-2.2],['locHorse','WINS競馬',2.8,-7],['locBoat','ボートピア',7.8,-2.2],
    ['locCasino','裏カジノ',-8.2,-8.2]].map(([id,label,x,z])=>({id,label,x,z}));
  const bounds = (n, l, h) => Math.max(l, Math.min(n, h));
  const anchor = (el,x,z) => {
    el.style.left = bounds(50 + x * 4.15, 6, 94) + '%';
    el.style.top = bounds(50 - z * 3.10, 7, 92) + '%';
  };
  const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };

  // Original two-dimensional facade for the already registered map location.
  // The facade materials stay still: only the light passing through the
  // diffuser glass, fascia and wet pavement moves.
  const parlorFacade = `<div class="om-parlor-sign-frame" hidden>
    <svg class="om-parlor-facade" viewBox="0 0 480 300" width="480" height="300" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="om-facade-sky" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stop-color="#182a44"/><stop offset=".60" stop-color="#37506a"/><stop offset="1" stop-color="#63566d"/>
        </linearGradient>
        <linearGradient id="om-facade-metal" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stop-color="#67727a"/><stop offset=".095" stop-color="#44525a"/><stop offset=".51" stop-color="#28323d"/><stop offset=".76" stop-color="#434a53"/><stop offset="1" stop-color="#1c252d"/>
        </linearGradient>
        <linearGradient id="om-facade-glass" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stop-color="#273c49"/><stop offset=".31" stop-color="#547079"/><stop offset=".57" stop-color="#3b505b"/><stop offset=".73" stop-color="#222f3b"/><stop offset="1" stop-color="#142433"/>
        </linearGradient>
        <linearGradient id="om-facade-asphalt" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stop-color="#2b343e"/><stop offset=".45" stop-color="#263640"/><stop offset="1" stop-color="#142531"/>
        </linearGradient>
        <linearGradient id="om-facade-spectrum" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="480" y2="0" spreadMethod="repeat">
          <stop stop-color="#d2876d"/><stop offset=".11" stop-color="#deb67a"/><stop offset=".22" stop-color="#d6c487"/><stop offset=".34" stop-color="#9bcaa0"/><stop offset=".46" stop-color="#7bc5bf"/><stop offset=".57" stop-color="#83adc8"/><stop offset=".68" stop-color="#9d9bc9"/><stop offset=".79" stop-color="#b49ac3"/><stop offset=".89" stop-color="#d08eac"/><stop offset="1" stop-color="#d2876d"/>
        </linearGradient>
        <linearGradient id="om-facade-spill" gradientUnits="userSpaceOnUse" x1="0" y1="234" x2="0" y2="298"><stop stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <pattern id="om-facade-diffuser" width="6" height="4" patternUnits="userSpaceOnUse"><path d="M0 0h6v1H0zM3 2h1v1H3z" fill="#12242c" opacity=".22"/></pattern>
        <clipPath id="om-facade-light-fascia"><path d="M24 63 49 58H453L459 65v18H31L24 78zM44 88h404v3H44z"/></clipPath>
        <clipPath id="om-facade-light-piers"><path d="M46 99h15v139H46zM414 99h16v139h-16zM78 121h4v104h-4zM397 121h4v104h-4z"/></clipPath>
        <clipPath id="om-facade-light-windows"><path d="M89 129h72v83H89zM319 129h73v83h-73zM177 135h13v44h-13zM292 135h12v44h-12z"/></clipPath>
        <clipPath id="om-facade-light-paving"><path d="m27 246 35-2 10 21-69 10zm80-3 63-2 21 9-82 7zm77 7 45-4 41 16-143 20-53-7zm65 12 63-14 53 7 14 16-132 10zm124-20 54 2 37 18-90-4zm36 25 44-2 27 12v20zM17 284l78-12 49 9-27 7-117 10v-8z"/></clipPath>
        <mask id="om-facade-paving-mask" maskUnits="userSpaceOnUse" x="0" y="230" width="480" height="70"><path d="M0 230h480v70H0z" fill="url(#om-facade-spill)"/></mask>
      </defs>

      <path d="M0 0h480v252H0z" fill="url(#om-facade-sky)"/>
      <path d="M0 51 25 40 64 47 88 35 115 43l33-14 29 6 23-11 22 18 39 9 24-6 35 7 33-13 49 3 27 9 51-14v79H0z" fill="#26394c"/>
      <path d="M0 51 34 46 55 48v110H0zm457-12 23 4v145h-24z" fill="#263543"/>
      <path d="M0 59h17v2H0zm457 3h23v2h-23zm-455 24h18v4H2zm454-5h24v4h-24z" fill="#d8b796" opacity=".28"/>
      <path d="M11 5 14 8v139h-3zM0 22l31 8 30 4 46-2M0 27l33 8 28 3 46-2" fill="#1b2834" stroke="#263241" stroke-width="1.2"/>
      <path d="M0 224 480 220v80H0z" fill="url(#om-facade-asphalt)"/>
      <path d="M0 252l480-9v12L0 261z" fill="#5c6a71"/>
      <path d="M0 250l480-9v2L0 253z" fill="#a0a09a"/>
      <path d="m0 271 98-9 20 3-118 10zm152-5 98-8h42l-72 3 33 2-87 5zm138 2 122-8 68 7v4l-102-3-85 5zm-120 23 66-8 73-1-17 4-145 9zM0 289l42-3-8 4-34 4z" fill="#8ba4ab" opacity=".32"/>
      <path d="m0 272 480-14m-480 34 480-11" fill="none" stroke="#111b25" opacity=".7"/>

      <path d="M58 43 441 44l22 15-427 4z" fill="#3c4c55"/>
      <path d="M51 47 439 48l16 8H43z" fill="#52606a"/>
      <path d="M24 63 49 58H453l11 8v177L29 245 22 79z" fill="url(#om-facade-metal)" stroke="#1b2530" stroke-width="2"/>
      <path d="M24 64 50 59H453l8 5m-437 17 436 2m-425 10h418m-411 2v143m399-144v145" fill="none" stroke="#a6afb0" opacity=".57"/>
      <path d="m36 97 415-2v15l-414 6zm1 120 411-2v21l-414 5z" fill="#1b2733"/>
      <path d="M66 109h348v124H66z" fill="#2d3c47"/>
      <path d="M79 120h325v104H79z" fill="#162837"/>
      <path d="M85 123h80v96H85zm230 0h81v96h-81z" fill="#849096"/>
      <path d="M88 128h75v86H88zm229 0h76v86h-76z" fill="url(#om-facade-glass)"/>
      <path d="M91 130h70v17H91zm229 0h70v17h-70z" fill="#95adb1" opacity=".25"/>
      <path d="m88 158 74-27v7l-74 36zm229 8 75-29v6l-75 34zm-229 14 74-29v5l-74 35zm229 7 75-30v5l-75 36z" fill="#c0ccbd" opacity=".21"/>
      <path d="M92 188h67v14H92zm231 0h65v14h-65z" fill="#a08268" opacity=".53"/>
      <path d="M96 190h20v2H96zm29 1h25v2h-25zm198-1h23v2h-23zm31 0h27v2h-27z" fill="#f1d3a3" opacity=".63"/>
      <path d="M110 129v86m29-86v86m203-86v86m27-86v86M87 178h75m157 0h74" fill="none" stroke="#172632" stroke-width="2.9"/>
      <path d="M111 130v84m30-84v84m201-84v84m29-84v84m-282-34h72m159 0h71" fill="none" stroke="#a1a7a6" stroke-width=".8" opacity=".76"/>

      <path d="M159 123h162v119H159z" fill="#23303e"/>
      <path d="M169 109h141v121H169z" fill="#40515a"/>
      <path d="M175 123h22v93h-22zm109 0h21v93h-21z" fill="url(#om-facade-glass)"/>
      <path d="M185 126v88m108-88v88" fill="none" stroke="#abb8b7" opacity=".50"/>
      <path d="M197 166h87v66h-87z" fill="#090e16" stroke="#8d9897" stroke-width="2.9"/>
      <path d="M204 172h73v60h-73z" fill="url(#om-facade-glass)"/>
      <path d="M208 177h64v3h-64zm32-5h2v57h-2zm-13 27h3v16h-3zm22 0h3v16h-3z" fill="#9eaaa7"/>
      <path d="M194 226h92v3h-92zm-4 5h101v3H190zm-5 5h112v4H185z" fill="#808990"/>
      <path d="M168 75h144v99H168z" fill="#161f29" stroke="#77858b" stroke-width="2"/>
      <path d="M171 78h139v93H171z" fill="#313d46"/>
      <path d="M176 159h128v9H176z" fill="#5e6870" opacity=".38"/>

      <path d="M43 101h20v137H43zM411 100h22v137h-22z" fill="#263741" stroke="#7c838a" stroke-width="1.2"/>
      <path d="M45 104h2v131h-2zM429 104h2v133h-2z" fill="#b5b2a7" opacity=".5"/>
      <path d="M59 99h4v138h-4zM414 99h4v141h-4z" fill="#141e2a"/>
      <path d="M29 82h434v11H29z" fill="#151e27"/>
      <path d="M43 88h408v2H43z" fill="#b0a190" opacity=".58"/>
      <path d="M74 106h329v8H74z" fill="#131e28"/>
      <path d="M78 111h24m42 0h22m137 0h21m45 0h24" fill="none" stroke="#d9c6a4" opacity=".78" stroke-width="1.5"/>
      <path d="M36 239 451 235v3L34 243zM29 244l439-6" fill="#80817e" stroke="#354650" stroke-width="1"/>
      <path d="M12 263v-36m3 28 7-36m433 23v-29m3 31 5-26" stroke="#384c57" stroke-width="2" fill="none"/>
      <path d="M6 236h17v3H6zm451-12h18v3h-18z" fill="#bcb29a" opacity=".55"/>

      <g mask="url(#om-facade-paving-mask)" clip-path="url(#om-facade-light-paving)" opacity=".47"><rect class="om-facade-flow om-facade-reflection" x="0" width="970" height="300" fill="url(#om-facade-spectrum)"/></g>
      <g clip-path="url(#om-facade-light-windows)" opacity=".44"><rect class="om-facade-flow om-facade-window-flow" x="0" width="970" height="300" fill="url(#om-facade-spectrum)"/></g>
      <g clip-path="url(#om-facade-light-piers)" opacity=".83"><rect class="om-facade-flow om-facade-pier-flow" x="0" width="970" height="300" fill="url(#om-facade-spectrum)"/><path d="M50 99h2v140h-2zM421 99h2v140h-2z" fill="#edded2" opacity=".44"/></g>
      <g clip-path="url(#om-facade-light-fascia)"><rect class="om-facade-flow" x="0" width="970" height="300" fill="url(#om-facade-spectrum)"/><path d="M23 56h442v37H23z" fill="url(#om-facade-diffuser)"/><path d="M25 65h438v2H25zM28 78h432v1H28z" fill="#f9f4dc" opacity=".43"/></g>
    </svg>
    <img class="om-parlor-sign" alt="NIKKO十日市店の看板">
  </div>`;

  function open() {
    let locations = window.__JUN_3D?.getTownMap?.();
    if (!Array.isArray(locations) || !locations.length) locations = fallback;
    const rank = Object.keys(places);
    const list = Array.from(locations)
      .filter(p => rank.includes(p.id) && Number.isFinite(p.x) && Number.isFinite(p.z))
      .sort((a,b) => rank.indexOf(a.id) - rank.indexOf(b.id));
    const state = window.__JUN_3D?.getTownState?.();
    const x = state?.junX;
    const z = state?.junZ;
    const located = Number.isFinite(x) && Number.isFinite(z) && document.getElementById('town3dCanvas')?.dataset.townWebgl !== 'fallback';
    const current = located && list.reduce((best,p) =>
      !best || Math.hypot(p.x-x,p.z-z) < Math.hypot(best.x-x,best.z-z) ? p : best, null);
    const rpg = window.__JUN_RPG;
    if (!rpg || !list.length) return;

    rpg.openSubView('街の地図', body => {
      body.innerHTML = `<section class="onomichi-map">
        <header class="om-intro"><p>ONOMICHI / AREA GUIDE</p><h2>坂と海のあいだ</h2>
          <div>尾道をモデルにしたゲーム内地図です。</div></header>
        <div class="om-layout"><div>
          <div class="om-board" aria-label="施設の位置図">
            <svg viewBox="0 0 290 320" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <pattern id="om-wave" width="13" height="8" patternUnits="userSpaceOnUse">
                  <path d="M0 4q3-2 6 0t7 0" stroke="#d5f3ee" opacity=".34" fill="none"/>
                </pattern>
                <pattern id="om-rail" width="9" height="8" patternUnits="userSpaceOnUse">
                  <path d="M3 0v8" stroke="#7d7368" opacity=".45"/>
                </pattern>
              </defs>
              <path fill="#cad4b6" d="M0 0H290V278H0z"/>
              <path stroke="#8c9b78" stroke-width="1" opacity=".44" fill="none" d="M0 26Q36 7 76 21T168 22M0 34Q33 15 75 30t94 1m56 44q31 10 65-7m-65 17q31 10 65-7M1 138l34-9 40 6m-74 8l34-9 38 7m158 62l34 7 25-9"/>
              <path fill="#d9d8bd" d="M0 76l94 1 16 111-110 7zm195 39l95-15v155l-94-5zm-187 86l99-6v51l-103 4z"/>
              <path fill="#99c6ba" d="M0 274L76 272l40 5 62-2 37-7 75 6v50H0z"/>
              <path fill="url(#om-wave)" d="M0 274L76 272l40 5 62-2 37-7 75 6v50H0z"/>
              <path stroke="#9b9788" stroke-width="20" fill="none" d="M147 7V267M0 109h290M0 183h290M1 231h290"/>
              <path stroke="#f2edda" stroke-width="16" fill="none" d="M147 7V267M0 109h290M0 183h290M1 231h290"/>
              <path stroke="#b1a784" stroke-width="1.5" stroke-dasharray="5 5" fill="none" d="M147 0V267M0 109h290M0 183h290"/>
              <path fill="url(#om-rail)" d="M0 250h290v9H0z"/>
              <path stroke="#686354" stroke-width="1.4" d="M0 252h290m-290 5h290M0 274l76-2 40 5 62-2 37-7 75 6" fill="none"/>
            </svg>
            <span class="om-north" aria-hidden="true">↑ 山側</span><span class="om-water" aria-hidden="true">尾道水道</span>
          </div>
          <p class="om-legend">番号は下の施設リストに対応。<span></span></p>
        </div>
        <div class="om-planner">
          <section class="om-selected" aria-label="選択した施設">
            <p class="om-kind"></p><h3 class="om-name"></h3><p class="om-copy"></p>
            ${parlorFacade}
            <button type="button" class="om-route">ここへ移動</button>
          </section>
          <section class="om-index" aria-label="施設リスト"><ul></ul></section>
        </div></div>
      </section>`;
      const shell = body.querySelector('.onomichi-map');
      const board = shell.querySelector('.om-board');
      const index = shell.querySelector('.om-index ul');
      const route = shell.querySelector('.om-route');
      const buttons = [];
      let chosen = null;
      const signSource=document.getElementById('parlorSignSource');
      const sign=shell.querySelector('.om-parlor-sign');
      const signFrame=sign.parentElement;
      signFrame.classList.toggle('om-sign-still',window.__JUN_CORE?.getSave()?.settings?.flashLevel==='mild');
      const updateParlorSign=()=>{
        const show=chosen?.id==='locPachinko' && signSource?.complete && signSource.naturalWidth>0;
        if(show && !sign.hasAttribute('src'))sign.src=signSource.src;
        signFrame.hidden=!show;
      };
      if(signSource && !signSource.complete)signSource.addEventListener('load',updateParlorSign,{once:true});

      const select = p => {
        chosen = p;
        updateParlorSign();
        set(shell.querySelector('.om-kind'), places[p.id][0]);
        set(shell.querySelector('.om-name'), p.label);
        set(shell.querySelector('.om-copy'), places[p.id][1]);
        route.setAttribute('aria-label', p.label + 'へ移動');
        route.disabled = !document.getElementById(p.id);
        for (const [id, pin, row] of buttons) {
          const on = String(id === p.id);
          pin.setAttribute('aria-pressed', on);
          row.setAttribute('aria-pressed', on);
        }
      };
      if (located) {
        const dot = document.createElement('span');
        dot.className = 'om-current'; dot.setAttribute('title','現在地');
        dot.setAttribute('aria-hidden','true'); anchor(dot,x,z); board.append(dot);
        set(shell.querySelector('.om-legend span'), current ? '現在地：'+current.label+'の近く（青緑）' : '青緑の点：現在地');
      }
      list.forEach((p, i) => {
        const pin = document.createElement('button');
        pin.type = 'button';
        pin.className = 'om-pin';
        pin.dataset.place = p.id;
        pin.textContent = i+1;
        pin.setAttribute('aria-label', p.label + 'を選ぶ');
        anchor(pin,p.x,p.z);
        const li = document.createElement('li');
        const row = document.createElement('button');
        row.type = 'button';
        row.dataset.place = p.id;
        const number = document.createElement('span');
        number.textContent = i+1; number.setAttribute('aria-hidden','true');
        row.append(number, document.createTextNode(p.label));
        pin.addEventListener('click', () => select(p));
        row.addEventListener('click', () => select(p));
        board.append(pin); li.append(row); index.append(li);
        buttons.push([p.id,pin,row]);
      });
      select(current || list[0]);
      route.addEventListener('click', () => {
        const target = chosen && document.getElementById(chosen.id);
        if (!target) return;
        rpg.closeSubView(false);
        target.click(); // Original travel, opening hours and mode rules.
      });
    });
  }
  const cover = document.querySelector('#titleScreen img.title-street');
  const still = document.getElementById('omTownFallback');
  const canvas = document.getElementById('town3dCanvas');
  if (still && cover && canvas) {
    // Do not duplicate the still's data string for players with working WebGL.
    const prepareStill = () => {
      if (canvas.dataset.townWebgl !== 'fallback') return;
      if (cover.src) still.style.setProperty('--om-town-view', 'url("' + cover.src + '")');
      waitForFallback.disconnect();
    };
    const waitForFallback = new MutationObserver(prepareStill);
    waitForFallback.observe(canvas, {attributes:true, attributeFilter:['data-town-webgl']});
    prepareStill();
  }
  document.getElementById('omFallbackMapBtn')?.addEventListener('click', open);
  window.__JUN_MAP = Object.freeze({ open });
})();
