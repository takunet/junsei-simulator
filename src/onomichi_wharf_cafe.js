/* Original visitor-side art for the existing fictional "波止場喫茶".
 * Shares the shop's name with the job board; not a purchase or a shift. */
(()=>{
  'use strict';
  const steps=Object.freeze({
    door:['波止場喫茶の入口','木の引き戸を開けると、豆を挽く香り。今日はお客として店内を見学できます。'],
    seat:['海側の窓辺','目の前は尾道水道。窓枠の向こうを、渡船がゆっくり横切ります。'],
    bar:['ドリップカウンター','店員の手元を眺めます。抽出は見学のみで、飲食や会計はありません。'],
    pour:['ドリップを見学中','細口ケトルから湯を落とし、サーバーに珈琲がたまります。'],
    done:['抽出を見学しました','サーバーの底に、飴色の珈琲がたまりました。窓側の席では渡船を眺められます。']
  });
  const E=(tag,cls,text)=>{const t=document.createElement(tag);if(cls)t.className=cls;if(text)t.textContent=text;return t;};
  const style=`
    .wc-shop{max-width:760px;margin:auto;border:1px solid #866d52;border-radius:15px;overflow:hidden;background:#29231d;color:#f6ead3}
    .wc-shop .wc-art{width:100%;height:clamp(166px,41vw,285px);display:block;background:#3a3329}
    .wc-shop .wc-body{padding:13px 15px 16px}.wc-shop h2{font-size:1.18rem;letter-spacing:.07em;margin:0 0 4px}
    .wc-shop p{font-size:.85rem;line-height:1.45;margin:4px 0 9px;color:#e5ceb0}
    .wc-shop .wc-status{font-weight:600;min-height:2em;color:#f9dfa2}
    .wc-shop .wc-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,136px),1fr));gap:8px}
    .wc-shop button{padding:7px 10px;min-height:46px;border-radius:8px;border:1px solid #a5885e;background:#495443;color:#fff0d2;font:inherit;font-size:.89rem;font-weight:700;cursor:pointer}
    .wc-shop button[data-quiet]{background:#4a3a2c}.wc-shop button:disabled{opacity:.67;cursor:default}
    .wc-shop button:focus-visible,.wc-shop h2:focus-visible{outline:3px solid #efd17e;outline-offset:3px}
    .wc-shop .wc-boat{animation:wc-boat 10s linear both}
    .wc-shop .wc-foam{animation:wc-foam 4s ease-in-out 2 alternate}
    .wc-shop .wc-kettle,.wc-shop .wc-water,.wc-shop .wc-slurp,.wc-shop .wc-server-fill,.wc-shop .wc-filled-cup{opacity:0}
    .wc-shop[data-wc-stage="pour"] .wc-kettle{animation:wc-kettle 1.8s ease-in-out both;transform-origin:459px 117px}
    .wc-shop[data-wc-stage="pour"] .wc-water{animation:wc-water 1.8s ease-in-out both;transform-origin:389px 139px}
    .wc-shop[data-wc-stage="pour"] .wc-slurp{animation:wc-slurp 1.8s ease-in-out both}
    .wc-shop[data-wc-stage="pour"] .wc-server-fill{animation:wc-fill 1.8s ease-in-out both}
    .wc-shop[data-wc-stage="done"] .wc-server-fill,.wc-shop[data-wc-stage="done"] .wc-filled-cup{opacity:1}
    @keyframes wc-boat{from{transform:translateX(-125px)}to{transform:translateX(245px)}}
    @keyframes wc-foam{to{opacity:.24}}
    @keyframes wc-kettle{0%{transform:translate(43px,-37px);opacity:0}20%{transform:translate(0);opacity:1}36%,76%{transform:translate(0,2px) rotate(-13deg);opacity:1}100%{transform:translate(24px,-21px);opacity:0}}
    @keyframes wc-water{0%,25%,90%,100%{transform:scaleY(.05);opacity:0}39%,75%{transform:scaleY(1);opacity:.96}}
    @keyframes wc-slurp{0%,33%,100%{opacity:0}50%,83%{opacity:.96}}
    @keyframes wc-fill{0%,44%{opacity:0}94%,100%{opacity:1}}
    .wc-shop[data-wc-mild] *{animation:none!important}
    .wc-shop[data-wc-mild][data-wc-stage="pour"] .wc-kettle,.wc-shop[data-wc-mild][data-wc-stage="pour"] .wc-water,.wc-shop[data-wc-mild][data-wc-stage="pour"] .wc-slurp{opacity:1}
    @media(prefers-reduced-motion:reduce){
      .wc-shop *{animation:none!important}
      .wc-shop[data-wc-stage="pour"] .wc-kettle,.wc-shop[data-wc-stage="pour"] .wc-water,.wc-shop[data-wc-stage="pour"] .wc-slurp{opacity:1}
    }
  `;
  const sceneDefs=(dark)=>`<defs>
    <linearGradient id="wcSky" x2="0" y2="1"><stop stop-color="${dark?'#32424d':'#94b6b8'}"/><stop offset="1" stop-color="${dark?'#dda671':'#f1d8ac'}"/></linearGradient>
    <linearGradient id="wcSea" x2="0" y2="1"><stop stop-color="${dark?'#a77962':'#9aafb1'}"/><stop offset="1" stop-color="${dark?'#45596a':'#496d72'}"/></linearGradient>
    <linearGradient id="wcOak" x2="0" y2="1"><stop stop-color="#a7794c"/><stop offset="1" stop-color="#543624"/></linearGradient>
    <linearGradient id="wcPane" x2="1" y2="1"><stop stop-color="#fff5d0" stop-opacity=".34"/><stop offset="1" stop-color="#e4ffc9" stop-opacity="0"/></linearGradient>
    <linearGradient id="wcCopper" x2="1" y2="0"><stop stop-color="#6f5441"/><stop offset=".4" stop-color="#c59c63"/><stop offset=".68" stop-color="#aa804f"/><stop offset="1" stop-color="#684935"/></linearGradient>
    <clipPath id="wcPaneClip"><path d="M114 27h453v153H114Z"/></clipPath>
    <radialGradient id="wcLamp"><stop stop-color="#edbd7a" stop-opacity=".5"/><stop offset="1" stop-color="#edbd7a" stop-opacity="0"/></radialGradient>
    </defs>`;
  function woodLines(){
    return '<path d="M0 228q200 8 680-1M0 250q380-14 680 10M0 280q370 12 680-3m-604 20 137-118m268 118-82-118" fill="none" stroke="#e8b478" stroke-width="1.8" opacity=".34"/>';
  }
  function windowView(){
    return `<g clip-path="url(#wcPaneClip)">
      <path d="M111 23h462v125H111Z" fill="url(#wcSky)"/>
      <path d="M112 103q37-25 74-16q41 17 79 7q47-42 88-32q24 5 53 34q54-30 83-6q35 7 83-20v109H110Z" fill="#536c69"/>
      <path d="M111 109h456v76H110Z" fill="url(#wcSea)"/>
      <g class="wc-foam" stroke="#f0d4a6" opacity=".69" fill="none" stroke-width="1.35">
        <path d="M120 122h110m26 1h96m52-2h78m32 8h49m-337 3h87m22 4h98m55 6h63m-416-1h97m5 11h131m57 9h134m-385 8h120m58-1h102"/>
      </g>
      <g class="wc-boat" fill="none">
        <path d="M253 144q-12 4-34 4m62-2q-6 4-26 5" stroke="#f5dbc1" stroke-width="1.8" opacity=".76"/>
        <path d="M246 137h86l-15 11h-56Z" fill="#366168" stroke="#284244" stroke-width="1.7"/>
        <path d="M257 127h59l7 9h-69Z" fill="#eee4ca" stroke="#79755f" stroke-width="1"/>
        <path d="M265 130h7v4h-7Zm13 0h7v4h-7Zm13 0h7v4h-7Zm13 0h7v4h-7Z" fill="#648583"/>
        <path d="M284 127v-9m-3 2h5" stroke="#62574a" stroke-width="1.4"/>
      </g>
      <path d="m137 27 67 152h46L186 27Zm274 0 68 152h24L446 27Z" fill="url(#wcPane)"/>
    </g>
    <path d="M109 24h461v157H109Z" fill="none" stroke="#593f2e" stroke-width="9"/>
    <path d="M226 26v152m113-152v152m114-152v152m-340-48h450" fill="none" stroke="#604536" stroke-width="4.5"/>
    <path d="M103 184h471" stroke="#241c18" stroke-width="9"/>`;
  }
  function counter(){
    return `<ellipse cx="357" cy="137" rx="245" ry="116" fill="url(#wcLamp)"/>
      <path d="M150 65h410m-417 52h428" stroke="#956c4c" stroke-width="8"/>
      <g stroke="#b9a587" stroke-width="2" fill="#6c6254">
        <path d="M183 65V43h28v22Zm38 0V38h31v27Zm39 0V45h22v20Z"/>
        <path d="M429 117V91h26v26Zm33 0V82h30v35Zm39 0V94h23v23Z"/>
      </g>
      <path d="M25 186h630l25 110H0Z" fill="url(#wcOak)" stroke="#815636" stroke-width="3"/>
      ${woodLines()}
      <path d="M265 224q18-14 37-12h147q24 0 35 16l15 27H240Z" fill="#65442b" stroke="#ba935d" stroke-width="2"/>
      <ellipse cx="362" cy="240" rx="73" ry="12" fill="#3d271b" opacity=".55"/>
      <path d="M339 188q-28 9-32 29q-4 21 25 23h66q18-1 19-16q1-23-24-34Z" fill="#d4c2a4" fill-opacity=".22" stroke="#d6c39b" stroke-width="2.8"/>
      <path d="M414 202q19 1 20 13t-17 18" fill="none" stroke="#d6c39b" stroke-width="3.1"/>
      <path class="wc-server-fill" d="M318 217q51 8 91-1q5 15-14 17h-61q-15-2-16-16Z" fill="#8f4c29"/>
      <path d="M332 153h69l-20 32h-28Z" fill="#cba571" stroke="#f2d0a0" stroke-width="2.5"/>
      <path d="M343 160l14 21m-5-23 12 24m-3-24 7 24m6-24-1 24m10-24-5 24" stroke="#8f684a" stroke-width="1.5"/>
      <ellipse cx="366" cy="153" rx="36" ry="5" fill="#735337" stroke="#e2bd8b" stroke-width="2"/>
      <path class="wc-slurp" d="M368 184q0 9 3 14" stroke="#d29b56" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <g class="wc-kettle">
        <path d="m526 100 121-51 21 26-128 46Z" fill="#576b60" stroke="#3a4d45" stroke-width="3"/>
        <path d="m536 101 15-6 8 13-17 8Z" fill="#8f986e" stroke="#49564a" stroke-width="2"/>
        <path d="M443 115q44-18 64 2q19 16 2 31q-19 14-55 9q-29-3-29-20q0-13 18-22Z" fill="url(#wcCopper)" stroke="#573926" stroke-width="3.2"/>
        <path d="M502 115q-4-25 16-31q21-3 26 18q3 11-11 23" fill="none" stroke="#4c392d" stroke-width="7" stroke-linecap="round"/>
        <path d="M438 131q-23 2-32-8q-7-14-26-9" fill="none" stroke="#ad8457" stroke-width="5" stroke-linecap="round"/>
        <path d="M447 113q10-6 40-8" fill="none" stroke="#ead39d" stroke-width="2"/>
        <path d="M515 92q-3 4 1 10l8 8q5 3 11-1l9-5-5-12q-2-5-7-4l-13 2Z" fill="#d3a678" stroke="#835e46" stroke-width="2"/>
        <path d="m518 94 9-3m-8 8 12-3" fill="none" stroke="#f1c397" stroke-width="1.5" stroke-linecap="round"/>
      </g>
      <path class="wc-water" d="M389 139q-12 8-18 16" fill="none" stroke="#f4dcb2" stroke-width="2.5" stroke-linecap="round"/>
      <g class="wc-filled-cup">
        <ellipse cx="494" cy="238" rx="33" ry="9" fill="#f1ca94" stroke="#c6976b" stroke-width="2"/>
        <path d="M472 217q3 22 21 23q19-1 24-23Z" fill="#e7d5a6" stroke="#a3835c" stroke-width="2"/>
        <ellipse cx="494" cy="217" rx="23" ry="6" fill="#5d301b" stroke="#e6cd9f" stroke-width="2.4"/>
        <path d="M515 219q10-4 12 3q1 6-13 9" fill="none" stroke="#ddc393" stroke-width="2.9"/>
      </g>`;
  }
  function art(stage,dark){
    const windowScene=stage==='door'||stage==='seat';
    return `<svg class="wc-art" viewBox="0 0 680 300" role="img" aria-label="${windowScene?'木の窓枠から尾道水道と渡船が見える席':'木のカウンターとハンドドリップ用のケトル、ドリッパーとサーバー'}" preserveAspectRatio="xMidYMid slice">
      ${sceneDefs(dark)}<path d="M0 0h680v300H0Z" fill="#3a3027"/>
      ${windowScene?windowView():counter()}
      ${windowScene?`<path d="M0 232 198 181h292l190 48v72H0Z" fill="url(#wcOak)"/>
        ${woodLines()}
        <path d="m88 207 56-20h51l-44 24Z" fill="#c39871" stroke="#4d392a" stroke-width="2"/>
        <ellipse cx="513" cy="215" rx="35" ry="10" fill="#402b20" opacity=".48"/>
        <path d="M491 184h41l-5 28q-18 12-29 0Z" fill="#a3b3ac" fill-opacity=".66" stroke="#d8dcc3" stroke-width="2.1"/>
        <ellipse cx="511" cy="185" rx="20" ry="5" fill="#b3d1c1" fill-opacity=".68" stroke="#d8dcc3" stroke-width="1.7"/>
        ${stage==='door'?'<path d="M244 200q0-7 9-7h180q7 0 7 7v28H244Z" fill="#6f5439" stroke="#d8aa71" stroke-width="2"/><text x="342" y="218" font-size="17" font-weight="700" fill="#f4dab0" text-anchor="middle">波止場喫茶</text>':''}`:''}
    </svg>`;
  }
  function mount(host,{dusk,mild}){
    const card=E('section','wc-shop');
    if(mild)card.dataset.wcMild='';
    card.insertAdjacentHTML('afterbegin',`<style>${style}</style>`);
    const picture=E('div'),body=E('div','wc-body'),title=E('h2'),detail=E('p'),status=E('p','wc-status');
    const actions=E('div','wc-actions');
    title.id='wharfCafeHeading';title.tabIndex=-1;
    status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    body.append(title,detail,status,actions);card.append(picture,body);host.append(card);
    let stage='door',timer=0,disposed=false;
    const set=n=>{clearTimeout(timer);stage=n;paint();};
    const control=(id,label,action,quiet=false)=>{
      const b=E('button','',label);b.id=id;b.type='button';
      if(quiet)b.dataset.quiet='';
      b.onclick=()=>{if(!disposed&&card.isConnected)action();};
      return b;
    };
    function watch(){
      set('pour');
      timer=setTimeout(()=>{if(!disposed&&card.isConnected)set('done');},
        mild||matchMedia('(prefers-reduced-motion: reduce)').matches?240:1800);
    }
    function paint(){
      card.dataset.wcStage=stage;title.textContent=steps[stage][0];detail.textContent=steps[stage][1];
      picture.innerHTML=art(stage,dusk);
      status.textContent=stage==='pour'?'抽出を見学しています。':stage==='done'?'見学のみ。財布や時刻は変わりません。':'無料見学 ｜ 時計は進みません';
      const seat=()=>control('wharfCafeSeatBtn','海側の席に座る',()=>set('seat'));
      const bar=()=>control('wharfCafeBarBtn','カウンターへ',()=>set('bar'));
      const door=()=>control('wharfCafeDoorBtn','店の入口へ',()=>set('door'),true);
      if(stage==='door')actions.replaceChildren(seat(),bar());
      else if(stage==='seat')actions.replaceChildren(bar(),door());
      else if(stage==='bar')actions.replaceChildren(control('wharfCafePourBtn','ドリップを見学する',watch),seat(),door());
      else if(stage==='pour')actions.replaceChildren(seat(),door());
      else actions.replaceChildren(control('wharfCafePourBtn','もう一度見学する',watch),seat(),door());
      title.focus({preventScroll:true});
    }
    paint();
    return {dispose(){disposed=true;clearTimeout(timer);}};
  }
  globalThis.__JUN_WHARF_CAFE=Object.freeze({mount});
})();
