/* The west-side Student Building is referenced from Onomichi City University:
 * https://www.onomichi-u.ac.jp/daigakugaiyou/campus_map.html
 * https://www.onomichi-u.ac.jp/english_page/Campus_life/campusmap.html
 * The illustrations, prices and opening hours below are fictional. */
(()=>{
  'use strict';
  const menu=Object.freeze([
    Object.freeze({id:'udon',label:'かけうどん',price:230,hp:12,minutes:20}),
    Object.freeze({id:'curry',label:'カレーライス',price:350,hp:20,minutes:20}),
    Object.freeze({id:'chicken',label:'チキン南蛮定食',price:480,hp:24,minutes:20})
  ]);
  const E=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
  const scenes={
    entrance:['学生会館 ｜ 学食入口','ガラス戸の向こうに、食券のメニューとトレー棚が見えます。'],
    tray:['トレー棚','トレーを持ってカウンターへ。'],
    menu:['メニュー','今日は何にしよう。食べるときに会計します。'],
    pickup:['受け取り口','トレーを出すと、温かい料理が載ります。'],
    seating:['食堂 ｜ 窓側のテーブル','窓の向こうには久山田の緑。空いている席に座れます。'],
    meal:['窓側の席','いただきます。食事は20分（時刻の区切りまで）。'],
    return:['食器返却口','箸と器をトレーに戻して、返却棚へ。'],
    done:['返却完了','食器を返しました。次の授業へ。']
  };
  const style=`
      #rpgSubView:has(#campusCafeteriaHeading) #subGuideSlot{display:none}
      .cf-room{max-width:720px;margin:auto;background:#f3eddd;color:#37382d;border:1px solid #9c9779;border-radius:15px;overflow:hidden}
      .cf-room .cf-scene{display:block;width:100%;height:clamp(154px,39vw,275px);background:#dfd8ba}
      .cf-room .cf-text{padding:10px 13px 13px}.cf-room h3{margin:0;color:#263f33;font-size:1.15rem}.cf-room p{margin:4px 0 8px;line-height:1.4;font-size:.87rem}
      .cf-room .cf-info{color:#4a5c42;font-size:.79rem}.cf-room .cf-note{font-weight:700;color:#3f301a}
      .cf-room .cf-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,142px),1fr));gap:7px}
      .cf-room button{border-radius:8px;min-height:44px;text-align:left;font:inherit;font-size:.89rem;font-weight:700;padding:7px 10px;background:#376350;color:white;border:1px solid #245541;cursor:pointer}
      .cf-room button[data-back]{background:#e0d9c4;color:#315044;border-color:#999676}.cf-room button:disabled{opacity:.64;cursor:default}
      .cf-room button:focus-visible,.cf-room h3:focus-visible{outline:3px solid #d58626;outline-offset:2px}
      .cf-room .cf-steam{animation:cf-steam 1.6s ease-in-out 2 alternate}
      @keyframes cf-steam{to{transform:translateY(-5px);opacity:.45}}
      .cf-room .cf-breeze{transform-origin:640px 65px;animation:cf-leaves 2.2s ease-in-out 2 alternate}
      .cf-room[data-mild] *{animation:none!important}@media(prefers-reduced-motion:reduce){.cf-room *{animation:none!important}}
      @keyframes cf-leaves{to{transform:translateX(4px) skewX(-1deg)}}
  `;
  const defs=`<defs>
    <linearGradient id="cfSun" x2="0" y2="1"><stop stop-color="#fff9dc"/><stop offset="1" stop-color="#e5d5ae"/></linearGradient>
    <linearGradient id="cfWood" x2="0" y2="1"><stop stop-color="#ca9967"/><stop offset="1" stop-color="#916445"/></linearGradient>
    <linearGradient id="cfGlass" x2="0" y2="1"><stop stop-color="#acd4d7"/><stop offset="1" stop-color="#edf0c4"/></linearGradient>
    <linearGradient id="cfSteel" x2="0" y2="1"><stop stop-color="#f1eddb"/><stop offset=".51" stop-color="#9a9d8c"/><stop offset="1" stop-color="#777a6d"/></linearGradient>
    <radialGradient id="cfDish"><stop stop-color="#f8efda"/><stop offset=".8" stop-color="#e5d3a9"/><stop offset="1" stop-color="#a08c68"/></radialGradient>
    </defs>`;
  function dish(item,empty){
    if(!item)return '';
    const bowl=`<ellipse cx="350" cy="226" rx="91" ry="46" fill="url(#cfDish)" stroke="#829984" stroke-width="4"/>`;
    if(empty)return bowl+`<ellipse cx="350" cy="226" rx="63" ry="24" fill="#e3cfa8" opacity=".72"/><path d="m435 203 54 42m-47-46 53 40" stroke="#76563d" stroke-width="4" stroke-linecap="round"/>`;
    if(item.id==='udon'){
      const strand=Array.from({length:8},(_,i)=>`<path d="M301 ${210+3*i}q14-17 35-6t38 5q12 3 22-4"/>`).join('');
      return bowl+`<ellipse cx="350" cy="226" rx="70" ry="32" fill="#ad7643"/><g fill="none" stroke="#f6de9d" stroke-width="3.5" stroke-linecap="round">${strand}</g><path d="m369 226 6-8m-3 12 8-6m-1 7 7-2m-3-5 7-4" stroke="#6f7c40" stroke-width="3.4"/>`;
    }
    if(item.id==='curry'){
      const grains=Array.from({length:27},(_,i)=>{
        const a=i*2.39,r=Math.sqrt(i/28),x=326+26*r*Math.cos(a),y=220+18*r*Math.sin(a);
        return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.2" ry=".93" fill="${i%3?'#fff3d0':'#dab888'}" opacity=".74"/>`;
      }).join('');
      return bowl+`<path d="M294 218q19-32 51-22q22 7 31 26q-6 23-37 24q-27 2-45-28" fill="#f5e8c0"/><path d="M363 204q33-15 52 13q5 20-31 27q-24 6-30-10t9-30" fill="#73432a"/><path d="m380 215 13-4 7 9-12 7z" fill="#b2783b"/><path d="m376 227 8 6m19-20-4 7" stroke="#dd8a50" stroke-width="6"/>${grains}`;
    }
    return bowl+`<path d="M297 218q12-17 49-20l6 27-39 17Z" fill="#698955"/><path d="m308 229 31-18m-26 24 33-17" stroke="#8fad70" stroke-width="3"/><g fill="#ad6836" stroke="#794b32" stroke-width="3"><ellipse cx="364" cy="219" rx="21" ry="13"/><ellipse cx="382" cy="236" rx="28" ry="13"/><ellipse cx="410" cy="219" rx="15" ry="12"/></g><path d="M361 216q8-10 25-5l10 25q-24 5-35-20" fill="#eadeaa"/><ellipse cx="479" cy="206" rx="36" ry="21" fill="#d8bda0" stroke="#8f7b5d" stroke-width="3"/><ellipse cx="479" cy="207" rx="26" ry="13" fill="#f9efce"/>`;
  }
  function art(stage,item){
    const table=['seating','meal','return','done'].includes(stage),hasMeal=table||stage==='pickup';
    return `<svg class="cf-scene" viewBox="0 0 700 295" role="img" aria-label="${table?'窓側の席とトレー':'学生会館のトレー棚とカウンター'}" preserveAspectRatio="xMidYMid slice">${defs}
     <path d="M0 0h700v295H0Z" fill="url(#cfSun)"/>
     <path d="M0 175h700v120H0Z" fill="#a19676"/><path d="M150 295l113-120m265 120L436 175M0 220h700m-700 42h700" stroke="#d0c1a2" stroke-width="2"/>
     <path d="M35 24h632v144H35Z" fill="url(#cfGlass)" stroke="#6a7769" stroke-width="7"/>
     <g class="cf-breeze"><path d="M38 132q66-58 152-56q87 8 147 44q117-57 183-47q83 10 144 46v45H38Z" fill="#779876"/><path d="M38 145q113-68 264-23t364-14v55H38Z" fill="#536b4b"/><path d="M41 153q155-18 228 1t396-10v19H41Z" fill="#9d9f63"/></g>
     <path d="M122 29v136m154-136v136m147-136v136m150-136v136" stroke="#6a7769" stroke-width="4"/><path d="M39 55h625" stroke="#fcf6d5" stroke-width="3" opacity=".55"/>
     <path d="m150 29 87 136h32L185 29Zm299 0 88 136h20L477 29Z" fill="#fffde3" opacity=".21"/>
     <path d="M29 165h643v7H29Z" fill="#7b705b"/>
     <path d="m40 177 65 29h268l-98-29m122 0 149 30h154l-43-30" fill="#fff2bb" opacity=".22"/>
     ${table?`<path d="m593 144 47 9 47-11-38-15Z" fill="#bd8c65"/><path d="m613 147-4 32m57-40 1 39" stroke="#624936" stroke-width="5"/><path d="M81 183h538l77 112H4Z" fill="url(#cfWood)" stroke="#865c41" stroke-width="3"/><path d="M92 207h513m-540 27h571m-611 37h655" stroke="#e2b17d" opacity=".55" stroke-width="2"/>`:
      `<path d="M175 18h350v91H175Z" fill="#345c4a" stroke="#a9946b" stroke-width="5"/><path d="M192 43h315m-213-18v72m113-74v74" stroke="#dccd99" stroke-width="2" opacity=".45"/><g fill="#f7e8bf" font-size="18" font-weight="700" text-anchor="middle"><text x="236" y="74">うどん</text><text x="350" y="74">カレー</text><text x="465" y="74">定食</text></g><path d="M0 167h700v52H0Z" fill="url(#cfSteel)"/><path d="M0 167h700m-700 48h700" stroke="#777a64" stroke-width="5"/><path d="m86 177 22-62 68 6 11 61Z" fill="#7a7152"/><path d="M99 144h70m-72 10h76m-78 10h84m-87 10h87" stroke="#ba986b" stroke-width="4"/><path d="m544 168 8-48h61l18 48Z" fill="#e7ded1" stroke="#96917d" stroke-width="2"/>`}
     ${hasMeal?`<path d="M224 193q0-11 21-11h248q18 0 29 11l38 65q7 16-18 16H188q-22 0-12-15Z" fill="#764a33" opacity=".46"/><path d="M220 186h285l41 66q7 11-10 11H185q-14 0-8-11Z" fill="#a06940" stroke="#65422d" stroke-width="3"/><path d="M214 197h296l25 48H190Z" fill="#bc8961" stroke="#cf9b67" stroke-width="2"/><g transform="${table?'translate(350 228) scale(1.2) translate(-350 -228)':''}">${dish(item,stage==='return'||stage==='done')}</g>
     ${item&&!['return','done'].includes(stage)?'<g class="cf-steam" fill="none" stroke="#fff3cb" stroke-linecap="round" opacity=".72"><path d="M324 204q-15-17 1-26t7-19m25 35q15-20 3-34m24 39q15-21 3-31" stroke-width="2.8"/></g>':''}`:''}
     </svg>`;
  }
  function mount(shell,{counter,onExit,mild,exitLabel}){
    const root=E('section','cf-room');
    if(mild)root.dataset.mild='';
    root.insertAdjacentHTML('afterbegin',`<style>${style}</style>`);
    const picture=E('div'), box=E('div','cf-text'), title=E('h3');
    title.id='campusCafeteriaHeading';title.tabIndex=-1;
    const desc=E('p'),caption=E('p','cf-info','ゲーム内の学食 ｜ 営業 11:00–15:00 ｜ 価格・内観は架空');
    const note=E('p','cf-note');note.setAttribute('role','status');note.setAttribute('aria-live','polite');
    const actions=E('div','cf-actions');
    box.append(title,desc,caption,note,actions);root.append(picture,box);shell.append(root);
    let phase='entrance',item=null,message='',receipt='',dead=false,paying=false;
    const set=next=>{phase=next;message='';paint();};
    const current=()=>!dead&&root.isConnected;
    const leave=()=>{if(dead)return;dead=true;onExit();};
    const make=(id,label,action,{disabled=false,back=false}={})=>{
      const b=E('button','',label);b.id=id;b.type='button';b.disabled=disabled;
      if(back)b.dataset.back='';
      b.onclick=()=>{if(current()&&!paying)action();};return b;
    };
    async function pay(){
      if(phase!=='meal'||paying||!item)return;
      paying=true;
      for(const b of actions.querySelectorAll('button'))b.disabled=true;
      const doPay=()=>current()&&phase==='meal'?counter.settle(item):null;
      let result;
      try{
        // This facility serializes competing checkouts where Web Locks is
        // available. The existing save guard still runs inside the lock.
        result=navigator.locks?.request
          ?await navigator.locks.request('junsei-free-campus-cafeteria',doPay):doPay();
      }catch(_){result={ok:false,message:'会計を続けられません。'};}
      paying=false;if(!current()||!result)return;
      if(!result.ok){message=result.message;paint();return;}
      receipt=`${item.label} ¥${item.price} ／ HP+${result.hp} ／ ${result.time}${result.saved?'':'（保存は未確認）'}`;
      set('return');
    }
    function paint(){
      const [label,help]=scenes[phase];
      root.dataset.cafeteriaStage=phase;
      title.textContent=label;desc.textContent=help;
      picture.innerHTML=art(phase,item);
      const controls=[];
      const next=(tail,label,phase)=>make('campusCafeteria'+tail+'Btn',label,()=>set(phase));
      const open=counter.availability();
      if(phase==='entrance')controls.push(make('campusCafeteriaEnterBtn','学食に入る',()=>set('tray'),{disabled:!!open}));
      if(phase==='tray')controls.push(next('Tray','トレーを取る','menu'));
      if(phase==='menu')for(const m of menu)controls.push(make('campusCafeteria-'+m.id,m.label+' ¥'+m.price,()=>{
        item=m;set('pickup');
      },{disabled:!!counter.availability(m)}));
      if(phase==='pickup'){
        controls.push(next('Pickup','料理を受け取る','seating'),next('Menu','メニューに戻る','menu'));
      }
      if(phase==='seating')controls.push(next('Seat','窓側の席に座る','meal'));
      if(phase==='meal')controls.push(make('campusCafeteriaEatBtn','¥'+item.price+'を払って食べる',pay,{disabled:!!counter.availability(item)}));
      if(phase==='return')controls.push(next('Return','食器を返す','done'));
      controls.push(make('campusCafeteriaExitBtn',exitLabel||(phase==='done'?'大学に戻る':'学食を出る'),leave,{back:true}));
      actions.replaceChildren(...controls);
      note.textContent=message||((phase==='return'||phase==='done')?receipt:(phase==='entrance'&&open)?open:phase==='menu'?(open||counter.availability(menu[0])||'食べなければ、支払いはありません。'):phase==='meal'?(counter.availability(item)||''):phase==='pickup'?item.label+'を受け取ります。':'');
      title.focus({preventScroll:true});
    }
    paint();
    return ()=>{dead=true;};
  }
  globalThis.__JUN_CAFETERIA=Object.freeze({mount});
})();
