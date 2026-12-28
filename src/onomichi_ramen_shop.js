/* Shiosuji is fictional. Bowl cues: Onomichi Tourism Association/official
 * https://www.gov-online.go.jp/hlj/ja/november_2024/november_2024-03.html
 * Original vector artwork; no shared assets or external requests. */
(()=>{
  'use strict';
  const PRICE=720, MINUTES=15, HP=24;
  function bowl(){
    const noodles=Array.from({length:15},(_,i)=>{
      const y=185+i*3.1;
      return `<path d="M270 ${y}q23 -23 53 -6t47 0q38 -16 67 10" stroke="${i%3===0?'#f7d993':'#dbaa51'}" stroke-width="2.4"/>`;
    }).join('');
    let seed=637;
    const next=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
    const fat=Array.from({length:104},()=>{
      const angle=next()*Math.PI*2, r=Math.sqrt(next()), x=360+122*r*Math.cos(angle),y=203+42*r*Math.sin(angle);
      return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(1+next()*3.2).toFixed(1)}" ry="${(0.6+next()*1.5).toFixed(1)}" fill="${next()<.33?'#dfad7a':'#f6d7a0'}" opacity="${(.30+next()*.46).toFixed(2)}"/>`;
    }).join('');
    const greens=Array.from({length:26},()=>{
      const x=425+next()*52,y=189+next()*34;
      return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(1.5+next()*3).toFixed(1)}" ry="1.5" fill="${next()<.4?'#aeb765':'#5b7941'}"/>`;
    }).join('');
    return `<g class="rs-bowl"><ellipse cx="360" cy="264" rx="156" ry="23" fill="#220e09" opacity=".4"/>
      <path d="M215 203q11 46 61 58q82 29 168 0q51 -14 61 -58Z" fill="url(#rsPorcelain)" stroke="#e4c395" stroke-width="2"/>
      <path d="M235 231q90 68 251 1m-223 16q92 40 196 1" fill="none" stroke="#8d4638" stroke-width="2" opacity=".75"/>
      <ellipse cx="360" cy="203" rx="146" ry="55" fill="#f3dfb8" stroke="#722d27" stroke-width="5"/>
      <ellipse cx="360" cy="203" rx="126" ry="44" fill="url(#rsSoup)" stroke="#a96228" stroke-width="2"/>
      <g class="rs-toppings" fill="none">${noodles}${fat}
        <g transform="rotate(-13 284 194)"><ellipse cx="284" cy="194" rx="36" ry="21" fill="#9b5238" stroke="#6e3022" stroke-width="3"/><path d="M256 193q20-18 52-7q10 8 1 17q-12 9-30 2" stroke="#e9b58c" stroke-width="2.4" opacity=".85"/></g>
        <g transform="rotate(13 327 208)"><ellipse cx="327" cy="208" rx="31" ry="17" fill="#a26043" stroke="#763b29" stroke-width="3"/><path d="M307 210q4-18 29-12t14 14q-6 5-16 5" stroke="#edc397" stroke-width="2" opacity=".86"/></g>
        <path d="m376 175 43 18m-38-25 36 16m-18-21 28 14m-30 4 28 13" stroke="#ae7140" stroke-width="5.8" stroke-linecap="round"/>${greens}
      </g>
      <g class="rs-aftermeal" aria-hidden="true">
        <ellipse cx="360" cy="203" rx="126" ry="44" fill="url(#rsEmptyGlaze)" stroke="#af895e" stroke-width="1.6"/>
        <path d="M251 210q31 30 109 33q72-1 110-31" fill="none" stroke="#ad8265" stroke-width="1.7" opacity=".6"/>
        <path d="M261 193q34-22 100-23q55 1 94 20" fill="none" stroke="#fff3d5" stroke-width="2.2" opacity=".66"/>
        <ellipse cx="360" cy="222" rx="74" ry="14.5" fill="url(#rsSoup)" opacity=".88"/>
        <path d="M301 219q40-11 94-4l21 5m-89 6 27 2" fill="none" stroke="#e2ab70" opacity=".7" stroke-width="1.3" stroke-linecap="round"/>
        <g fill="#f0c894" opacity=".7"><ellipse cx="321" cy="221" rx="3" ry="1.4"/><ellipse cx="361" cy="226" rx="2.2" ry="1.3"/><ellipse cx="399" cy="218" rx="3.1" ry="1.4"/><ellipse cx="385" cy="229" rx="1.8" ry="1.1"/></g>
      </g>
      <g class="rs-steam" fill="none" stroke="#fff3d4" stroke-linecap="round"><path d="M303 175c-27-39 34-36 10-77" opacity=".62" stroke-width="5"/><path d="M357 164c22-24-22-38 1-73" opacity=".47" stroke-width="6"/><path d="M411 174c30-34-24-44 4-73" opacity=".54" stroke-width="3.5"/></g>
      <g class="rs-lift" fill="none" stroke-linecap="round"><path d="M550 93 407 153m144-48-137 47" stroke="#c88750" stroke-width="4"/><path d="M415 153c-9 19 6 35-19 65m16-63c-17 19 4 40-19 59m29-65c-10 16 0 35-23 61" stroke="#f0c577" stroke-width="2.7"/></g>
      <g class="rs-rest" aria-hidden="true" fill="none" stroke-linecap="round"><path d="M448 242l146 10m-145-5 147 11" stroke="#301b12" stroke-width="4.5" opacity=".45"/><path d="M446 239l148 10m-147-6 149 11" stroke="#8f482b" stroke-width="3.8"/><path d="M448 238l144 10m-143-6 145 11" stroke="#dfb27c" stroke-width="1.3"/><path d="M552 246l41 3m-40 1 42 4" stroke="#3d2520" stroke-width="3.1"/></g>
    </g>`;
  }
  function kitchen(){
    return `<g class="rs-kitchen" aria-hidden="true">
      <g class="rs-prep-bowl">
        <ellipse cx="391" cy="214" rx="61" ry="8" fill="#24150d" opacity=".43"/>
        <path d="M342 189q6 24 49 26q44-2 51-26Z" fill="url(#rsPorcelain)" stroke="#a16f4c" stroke-width="2"/>
        <ellipse cx="392" cy="190" rx="50" ry="13" fill="#f2d1a0" stroke="#ac7b56" stroke-width="2.4"/>
        <path d="M357 191q17-13 36 1q13 8 24-2m-52 3q18-11 42 0" fill="none" stroke="#a57b45" stroke-width="1.8"/>
        <ellipse class="rs-stock-pool" cx="391" cy="191" rx="37" ry="8" fill="url(#rsSoup)"/>
      </g>
      <g class="rs-strainer">
        <path d="M375 130l71-42" stroke="#6b655a" stroke-width="7" stroke-linecap="round"/>
        <path d="M375 128l69-41" stroke="#ead8b8" stroke-width="2.7" stroke-linecap="round"/>
        <path d="M319 133q7 31 29 31q24 0 34-31Z" fill="#8d8b78" stroke="#5c554a" stroke-width="3"/>
        <path d="M326 141h49m-43 6h38m-32 6h25m-30-16 7 20m4-21 2 24m8-24-1 23m12-23-6 20" fill="none" stroke="#ddd1ac" stroke-width="1" opacity=".8"/>
        <ellipse cx="350" cy="133" rx="34" ry="9" fill="#626051" stroke="#e3c79f" stroke-width="2.8"/>
        <path d="M328 134q12-10 23-3t19 0m-40 6q11-8 26-2t12 0m-32-5q14-6 26 1" fill="none" stroke="#e7bd74" stroke-width="2.3" stroke-linecap="round"/>
        <path d="M439 90q-3-5 2-9l16-9q5-2 9 3l5 7q2 5-3 8l-14 8q-8 2-15-8Z" fill="#c69a72" stroke="#80583e" stroke-width="2"/>
        <path d="m462 74 72-47h29l-90 65Z" fill="#3c5354" stroke="#253b3a" stroke-width="3"/>
        <path d="m468 83 14-8-7-11-12 9Z" fill="#728183" stroke="#263938" stroke-width="1.7"/>
        <path d="m443 85 12-7m-11 11 12-7" stroke="#f2c398" stroke-width="1.5" stroke-linecap="round"/>
      </g>
      <path class="rs-drainwater" d="M332 165l-4 11m17-11-1 13m12-14 4 12m8-13 3 8"
        fill="none" stroke="#eed5ab" stroke-width="1.6" stroke-linecap="round"/>
      <g class="rs-ladle">
        <path d="M378 140l81-40" stroke="#875d41" stroke-width="8" stroke-linecap="round"/>
        <path d="M380 139l78-40" stroke="#e7bc8c" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M360 144q16 28 44 3l-6-7Z" fill="#7c7b6b" stroke="#524c41" stroke-width="2.5"/>
        <ellipse cx="382" cy="143" rx="22" ry="7" fill="#974d28" stroke="#e2c7a3" stroke-width="2.4"/>
        <path d="M457 104q-5-3-3-7q3-5 14-11q8-4 12 3l4 5q2 7-5 10l-14 5q-3 1-8-5Z" fill="#d2a67f" stroke="#856046" stroke-width="2"/>
        <path d="m475 87 49-31 44-5-18 16-67 37Z" fill="#3c5354" stroke="#253b3a" stroke-width="3"/>
        <path d="m478 90 9-6 6 9-9 8Z" fill="#71888a"/>
      </g>
      <path class="rs-pour" d="M394 153q-10 16-7 29l5 9" fill="none" stroke="#e79f53" stroke-width="4.4" stroke-linecap="round"/>
    </g>`;
  }
  function scene(){
    return `<svg class="rs-art" viewBox="0 0 720 295" role="img" aria-label="尾道ラーメン店の木のカウンター。醤油色のスープに平打ち麺と背脂が浮かぶ一杯。" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="rsWall" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#211c19"/><stop offset="1" stop-color="#514031"/></linearGradient>
        <linearGradient id="rsWood" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#8c5a36"/><stop offset="1" stop-color="#402819"/></linearGradient>
        <linearGradient id="rsPorcelain" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f4dfbb"/><stop offset=".6" stop-color="#c2a281"/><stop offset="1" stop-color="#7c573e"/></linearGradient>
        <radialGradient id="rsSoup" cx=".42" cy=".31" r=".7"><stop stop-color="#b66d2b"/><stop offset=".74" stop-color="#8b481a"/><stop offset="1" stop-color="#572b13"/></radialGradient>
        <radialGradient id="rsEmptyGlaze" cx=".5" cy=".8" r=".86"><stop stop-color="#f7e6c6"/><stop offset=".58" stop-color="#e6cda6"/><stop offset="1" stop-color="#9d795c"/></radialGradient>
        <linearGradient id="rsNoren" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#a34335"/><stop offset="1" stop-color="#562820"/></linearGradient>
        <radialGradient id="rsGlow"><stop stop-color="#fbd89b" stop-opacity=".26"/><stop offset="1" stop-color="#fbd89b" stop-opacity="0"/></radialGradient>
      </defs>
      <path d="M0 0h720v195H0Z" fill="url(#rsWall)"/>
      <g fill="#2e3538" stroke="#7b624b" stroke-width="3"><path d="M19 30h154v116H19Z"/><path d="M545 31h155v123H545Z"/></g>
      <path d="M19 113q49-68 150-39v67H21Z" fill="#272c34"/><path d="M19 122q60-13 151-10v29H21Z" fill="#4e5558"/>
      <path d="M22 124h147m-110 10h43m26-5h33" stroke="#c2986e" stroke-width="2" opacity=".64"/><path d="M73 31v117m43-116v116" stroke="#614d42" stroke-width="5"/>
      <path d="M547 119h148m-142 17h148" stroke="#978072" stroke-width="2"/><path d="M554 116q18-17 39 0m9-10q27-23 49 0m-84 26q19-14 38 0m21 0q30-17 58 0" fill="#a7866b"/>
      <path d="M198 30h321v70q-77-6-157 4q-95-10-164-2Z" fill="url(#rsNoren)"/><path d="M196 29h326m-245 1v69m83-70v73m80-73v68" fill="none" stroke="#c47757" stroke-width="2"/>
      <text x="360" y="77" text-anchor="middle" fill="#f1dcaa" font-size="27" font-weight="700" letter-spacing="7">中華そば</text>
      <ellipse cx="363" cy="135" rx="246" ry="137" fill="url(#rsGlow)"/>
      <path d="M287 152h137v24H287Z" fill="#22211d" stroke="#6c6051" stroke-width="4"/>
      <path d="M310 140h96l-10 33h-77Z" fill="#7a7267" stroke="#b5a476" stroke-width="3"/><path d="M305 139q49-12 105 0" fill="none" stroke="#c2a878" stroke-width="3"/>
      <path d="M0 161h720v134H0Z" fill="url(#rsWood)"/><path d="M0 164h720m-720 17 720 6m-720 45 720 5m-720 41 720-3" stroke="#c38c63" stroke-width="2" opacity=".32"/>
      <path d="M80 295 219 164m370 131L499 164" stroke="#4c2f20" stroke-width="2" opacity=".42"/>
      <rect x="91" y="167" width="30" height="25" rx="5" fill="#b3a689"/><ellipse cx="106" cy="169" rx="13" ry="5" fill="#e0d6b7"/>
      <path class="rs-counter-chopsticks" d="M573 182l46 63m-41-63 50 63" stroke="#e6b488" stroke-width="2.5" stroke-linecap="round"/>
      <g class="rs-work" fill="none" stroke="#f9e3bc" stroke-linecap="round"><path d="M334 160q-14-17 1-35m25 35q17-17 0-37m25 34q16-19 2-34" stroke-width="3.5" opacity=".65"/></g>
      ${kitchen()}
      ${bowl()}
    </svg>`;
  }
  function mount(host,{availability,settle,mild}){
    const section=document.createElement('section');
    section.className='rs-shop';
    section.dataset.stage='menu';
    if(mild) section.dataset.mild='';
    section.innerHTML=`<style>
      .rs-shop{max-width:780px;margin:0 auto;color:#fbeed6;background:#251a15;border:1px solid #936b4c;border-radius:16px;overflow:hidden}
      .rs-shop .rs-art{display:block;width:100%;height:clamp(155px,37vw,295px);background:#261d17}
      .rs-shop .rs-head{margin:0;padding:12px 16px 2px;font-size:clamp(1.02rem,4vw,1.45rem);letter-spacing:.08em}
      .rs-shop .rs-content{padding:0 16px 14px}.rs-shop p{margin:4px 0 8px;color:#f1d8b7;font-size:.88rem;line-height:1.5}
      .rs-shop .rs-status{font-weight:700;min-height:2.75em;color:#ffe9b9}
      .rs-shop .rs-action{width:100%;min-height:46px;border:1px solid #edc183;border-radius:8px;background:#9b392e;color:#fff3d5;font:inherit;font-weight:700;cursor:pointer}
      .rs-shop .rs-action:disabled{background:#352823;cursor:default}
      .rs-shop .rs-action:focus-visible{outline:3px solid #ffd178;outline-offset:3px}
      .rs-shop .rs-bowl,.rs-shop .rs-work,.rs-shop .rs-lift,.rs-shop .rs-aftermeal,.rs-shop .rs-rest{opacity:0}
      .rs-shop[data-stage="work"] .rs-work{opacity:1;animation:rs-steam 1s ease-in-out infinite alternate}
      .rs-shop .rs-kitchen,.rs-shop .rs-ladle,.rs-shop .rs-pour,.rs-shop .rs-drainwater,.rs-shop .rs-stock-pool{opacity:0}
      .rs-shop[data-stage="work"] .rs-kitchen{opacity:1}
      .rs-shop[data-stage="work"] .rs-strainer{transform-origin:352px 128px;animation:rs-drain-action 1.4s ease-in-out both}
      .rs-shop[data-stage="work"] .rs-drainwater{animation:rs-drips 1.4s linear both}
      .rs-shop[data-stage="work"] .rs-ladle{transform-origin:383px 143px;animation:rs-ladle-action 1.4s ease-in-out both}
      .rs-shop[data-stage="work"] .rs-pour{transform-origin:394px 153px;animation:rs-pour-action 1.4s ease-out both}
      .rs-shop[data-stage="work"] .rs-stock-pool{animation:rs-fill-stock 1.4s linear both}
      @keyframes rs-drain-action{
        0%{transform:translate(8px,22px);opacity:1}
        13%{transform:translate(0,-13px) rotate(-6deg);opacity:1}
        23%{transform:translate(0,1px) rotate(9deg);opacity:1}
        32%{transform:translate(22px,-14px) rotate(-10deg);opacity:1}
        44%{transform:translate(75px,-27px) rotate(13deg);opacity:.6}
        47%,100%{transform:translate(98px,-32px) rotate(15deg);opacity:0}
      }
      @keyframes rs-drips{0%,9%,41%,100%{opacity:0}14%,25%,32%{opacity:.85}19%,28%{opacity:.33}}
      @keyframes rs-ladle-action{
        0%,44%{transform:translate(75px,-20px);opacity:0}
        54%{transform:translate(11px,-9px) rotate(-8deg);opacity:1}
        63%,80%{transform:translate(0,0) rotate(15deg);opacity:1}
        91%{transform:translate(46px,-14px) rotate(-7deg);opacity:1}
        100%{transform:translate(74px,-18px) rotate(-10deg);opacity:0}
      }
      @keyframes rs-pour-action{0%,61%,92%,100%{opacity:0;transform:scaleY(.08)}67%,78%{opacity:.95;transform:scaleY(1)}87%{opacity:.32;transform:scaleY(.9)}}
      @keyframes rs-fill-stock{0%,62%{opacity:0}86%,100%{opacity:.87}}
      .rs-shop[data-stage="ready"] .rs-bowl{opacity:1;animation:rs-serve .45s ease-out both}
      .rs-shop[data-stage="ready"] .rs-steam{animation:rs-steam 1.5s ease-in-out infinite alternate}
      /* The paid state is already settled: show a bite and the finished bowl,
         without re-serving the dish or delaying the receipt/back control. */
      .rs-shop[data-stage="paid"] .rs-bowl{opacity:1}
      .rs-shop[data-stage="paid"] .rs-counter-chopsticks{opacity:0}
      .rs-shop[data-stage="paid"] .rs-lift{animation:rs-bite 1.08s ease-in-out both}
      .rs-shop[data-stage="paid"] .rs-aftermeal{opacity:1;animation:rs-finished 1.08s ease-in-out both}
      .rs-shop[data-stage="paid"] .rs-rest{opacity:1;animation:rs-rest 1.08s ease-out both}
      .rs-shop[data-stage="paid"] .rs-steam{opacity:.09;animation:rs-cooling 1.08s ease-out both}
      .rs-shop[data-stage="paid"] .rs-toppings{opacity:0;animation:rs-ate 1.08s ease-in-out both}
      @keyframes rs-steam{from{transform:translateY(4px);opacity:.38}to{transform:translateY(-4px);opacity:.83}}
      @keyframes rs-serve{from{transform:translateY(-12px);opacity:.25}to{transform:translateY(0);opacity:1}}
      @keyframes rs-bite{
        0%{transform:translate(4px,14px);opacity:0}
        15%{transform:translate(0,10px);opacity:1}
        43%{transform:translate(15px,-32px);opacity:1}
        63%{transform:translate(38px,-63px);opacity:0}
        100%{transform:translate(38px,-63px);opacity:0}
      }
      @keyframes rs-ate{0%,42%{opacity:1}76%,100%{opacity:0}}
      @keyframes rs-finished{0%,42%{opacity:0}76%,100%{opacity:1}}
      @keyframes rs-rest{0%,80%{transform:translate(12px,-4px);opacity:0}100%{transform:translate(0,0);opacity:1}}
      @keyframes rs-cooling{0%{opacity:.47}80%,100%{opacity:.09}}
      .rs-shop[data-mild] *{animation:none!important}
      @media(prefers-reduced-motion:reduce){.rs-shop *{animation:none!important}}
    </style>
    ${scene()}
    <h2 class="rs-head">中華そば 潮路</h2>
    <div class="rs-content">
      <p>尾道ラーメン一杯 ¥${PRICE} ／ いりこ醤油・平打ち麺・背脂</p>
      <p class="rs-status" role="status" aria-live="polite"></p>
      <button type="button" class="rs-action" id="ramenShopAction"></button>
    </div>`;
    host.append(section);
    const status=section.querySelector('.rs-status'),button=section.querySelector('button');
    let stage='menu', timer=0, disposed=false;
    const render=(label,message,disabled=false)=>{
      section.dataset.stage=stage;
      section.querySelector('.rs-art').setAttribute('aria-label',stage==='paid'
        ?'食べ終えた丼に少し醤油だしが残り、箸が木のカウンターに置かれている。'
        :stage==='ready'?'木のカウンターに、醤油色のスープ、平打ち麺と背脂を盛った丼。'
        :stage==='work'?'店員が網で麺の湯を切り、おたまで丼に醤油だしを注ぐカウンター。'
        :'暖簾の掛かった中華そば屋の木のカウンター。');
      button.textContent=label;
      button.disabled=disabled;
      status.textContent=message;
    };
    const check=availability();
    render('注文する',check||'カウンターに腰掛けた。食事は15分（時刻の区切りまで）。',!!check);
    button.onclick=()=>{
      if(disposed||!section.isConnected||!section.closest('#rpgSubView.open'))return;
      if(stage==='menu'){
        const reason=availability();
        if(reason){render('注文する',reason,true);return;}
        stage='work';
        render('調理中…','湯切りのあと、醤油だしを丼に注いでいる。',true);
        timer=setTimeout(()=>{
          if(disposed||!section.isConnected)return;
          stage='ready';
          render(`¥${PRICE}を払って食べる`,'湯気の向こうに、背脂と平打ち麺。');
          if(document.activeElement===document.body||section.contains(document.activeElement))button.focus({preventScroll:true});
        },mild||matchMedia('(prefers-reduced-motion: reduce)').matches?200:1400);
      }else if(stage==='ready'){
        // Lock before settling (including synchronous rerenders and fast taps).
        stage='paying';
        button.disabled=true;
        const result=settle();
        stage=result.ok?'paid':'ready';
        const receipt=result.ok?`ごちそうさま。¥${PRICE} ／ HP+${result.hp} ／ ${result.time}${result.saved?'':'（保存は未確認）'}`:result.message;
        render(result.ok?'完食':`¥${PRICE}を払って食べる`,receipt,true);
      }
    };
    return {dispose(){disposed=true;clearTimeout(timer);button.onclick=null;}};
  }
  window.__JUN_RAMEN_SHOP=Object.freeze({mount,price:PRICE,minutes:MINUTES,hp:HP});
})();
