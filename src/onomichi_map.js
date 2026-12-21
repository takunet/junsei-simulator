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
            <div class="om-parlor-sign-frame" hidden><img class="om-parlor-sign" alt="NIKKO十日市店の看板"></div>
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
