/* Everyday life in Onomichi. Original dialogue and vector art, no external assets.
   Only explicit purchases debit the wallet. Meetings use the hub's existing
   clock; the optional calendar and residents never consume the game's RNG. */
(() => {
  'use strict';

  const pantry = [
    {id:'rice', name:'炊きたてご飯', unit:'一膳', price:120, color:'#fff3d1'},
    {id:'egg', name:'たまご', unit:'二個', price:90, color:'#ffc781'},
    {id:'lemon', name:'瀬戸田レモン', unit:'一個', price:150, color:'#fbe564'},
    {id:'greens', name:'わけぎ', unit:'一束', price:110, color:'#84d7ad'}
  ];
  const recipes = [
    {name:'ふわとろ玉子丼', needs:[0,1], hp:9, note:'湯気の向こうで、渡し船の汽笛が鳴った。'},
    {name:'わけぎの玉子焼き', needs:[1,3], hp:8, note:'刻んだわけぎの香りが、狭い台所に広がる。'},
    {name:'港のレモン焼き', needs:[2], fish:true, hp:19, note:'焼きたてにレモンをひと搾り。皮まで香ばしい。'},
    {name:'漁師のまかない飯', needs:[0,3], fish:true, hp:22, note:'身をほぐしてご飯に混ぜた。最後はお茶漬けに。'}
  ];
  const goods = [
    {name:'レモンの鉢植え', price:480, hint:'朝の光がよく似合う。'},
    {name:'硝子ランプ', price:780, hint:'夕方から橙色に灯る。'},
    {name:'古い木の本棚', price:980, hint:'本の背表紙を色順に並べよう。'},
    {name:'帆布の一人掛け', price:1450, hint:'船の帆で作った椅子。'}
  ];
  const zones = ['壁ぎわ','窓辺','入口側'];
  const rooms = { kitchen:'坂の上の自宅｜台所', room:'坂の上の自宅｜模様替え', contacts:'スマホ｜ご近所便り', store:'ハローズ｜食品売場' };
  const placeName = { locQuay:'海岸通り', locHalows:'ハローズ前', locHome:'坂の上', locUniv:'大学前' };
  const people = [
    {
      name:'澪', work:'渡船場の案内係', top:[.17,.52,.66], hair:[.19,.15,.13], tint:'#95dce3',
      route:['locQuay','locHalows','locQuay','locHome',null], gift:'渡し船の写真',
      hello:['渡し船の始発、今日はミカンも見送りに来たよ。','朝の港、船が通ると光がまっぷたつになるんよ。','今度、向島側から尾道の灯りを見に行こう。'],
      reply:['ミカン、元気にしてる？','いいな。どこから見える？','向島、行ってみたい！','毎日眺めてるよ。'],
      answer:['元気よ。白いひげに葉っぱが一枚、くっついとった。','駅の前のベンチに座ってみて。はっきり見えるよ。','あの小さな渡船で、すぐなんよ。','部屋に海がもう一つあるね。'], after:'じゃ、また港で。写真も飾ってくれた？',
      story:['ロープの結び方を教わった。ほどく方がむずかしい。','澪とミカンの足跡をたどった。行き先はいつものベンチ。','「これ、初めて一人で案内できた日の船よ」澪が写真をくれた。']
    },
    {
      name:'誠', work:'商店街の青果店主', top:[.65,.35,.17], hair:[.47,.45,.45], tint:'#ffc787',
      route:['locHalows','locHome','locQuay',null,null], gift:'レモン畑の絵はがき',
      hello:['気をつけてな。坂道にレモンをひとつ転がしてしもうた。','島のわけぎが届いたよ。細いのほど甘いんじゃ。','店先の木箱、今度はミカンの寝床になっとるよ。'],
      reply:['レモン、どう食べよう？','わけぎで何を作ろう？','あの木箱、譲ったの？','喜んで。何時に行こう？'],
      answer:['焼き魚に絞ってごらん。皮の香りもええよ。','刻んで玉子焼きに入れてみんさい。','片付けようとしたら、しっぽで叩かれたよ。','朝のお客さんが多い時間が助かるよ。'], after:'今度の店番も、一緒に頼むな。',
      story:['木箱を運ぶと、底の板に古い屋号が残っていた。','どっちが甘いか、レモンを半分ずつかじった。どっちも酸っぱい。','誠さんが、若い頃に描いた島の絵はがきをくれた。']
    },
    {
      name:'律', work:'写真部の学生', top:[.72,.37,.44], hair:[.31,.19,.14], tint:'#ffc2c9',
      route:['locUniv','locQuay','locHome','locHalows',null], gift:'坂道のスケッチ',
      hello:['駅裏の路地に猫の形をした影を見つけたよ。','夕日を撮るなら線路の向こう。坂の途中で待ってる。','写真部の展示、最後の一枚がやっと決まった！'],
      reply:['いい撮影場所、教えて。','線路を入れたいな。','どんな写真？','三脚、持っていくよ。'],
      answer:['電車がカーブにさしかかる陸橋がおすすめ！','黄色い電車がちょうど夕日に染まるんだ。','渡船で居眠りするおじいちゃん。父の友だちだったよ。','頼りになる！ その代わりカメラは任せて。'], after:'次は一緒に、夜の港も撮りたいな。',
      story:['律と使い捨てカメラを交代で構えた。坂に洗濯物の影が揺れる。','軒下で出来たての写真を見せ合った。どれにも猫が写っている。','「充電切れでさ」律が手描きの坂道をプレゼントしてくれた。']
    }
  ];
  const marketCapacity = 12;
  const sum = xs => xs.reduce((a,b)=>a+b,0);
  const money = value => '¥' + value.toLocaleString('ja-JP');
  const int = (value, cap) => Number.isSafeInteger(value) && value >= 0 ? Math.min(value,cap) : 0;
  const clock = (s) => (s.day-1)*5 + s.rpg.timeSlot + 1;
  const sky = ['晴れ','晴れ','雨','くもり','晴れ','くもり','晴れ','雨','晴れ','晴れ','くもり','晴れ','雨','くもり','晴れ'];
  function calendar(day=1) {
    const n = Math.max(1,int(day,1e8))-1;
    return {season:['春','夏','秋','冬'][Math.floor(n/15)%4], weekday:'月火水木金土日'[n%7],
      weather:sky[(n+Math.floor(n/15)*4)%sky.length]};
  }
  function neighbors(day=1,slot=0) {
    const {weekday,weather} = calendar(day);
    return people.map((p,i)=>{
      let loc = p.route[slot];
      if (loc==='locUniv' && (weekday==='日'||weekday==='土')) loc='locQuay';
      if (loc==='locQuay' && weather==='雨') loc=i===0?'locHome':'locHalows';
      return {name:p.name,top:p.top,hair:p.hair,loc};
    }).filter(p=>p.loc);
  }

  // Build a bounded copy every time the player enters or acts; legacy saves
  // are untouched just by looking. No save-provided strings become markup.
  function read(s) {
    const src = s.rpg?.portDays || {};
    let left = marketCapacity;
    const stock = pantry.map((_,i)=>{const n=int(src.stock?.[i],left);left-=n;return n});
    const owned = goods.map((_,i)=>src.owned?.[i]===true);
    const spots = zones.map((_,i)=>{
      const id=src.spots?.[i];
      return Number.isInteger(id) && owned[id] && Array.isArray(src.spots) &&
        src.spots.indexOf(id)===i ? id : -1;
    });
    const contacts = people.map((_,i)=>({
      talk:int(src.contacts?.[i]?.talk,s.day), visit:int(src.contacts?.[i]?.visit,s.day),
      trust:int(src.contacts?.[i]?.trust,3), lastStage:int(src.contacts?.[i]?.lastStage,3)
    }));
    return { stock,owned,spots,contacts, clean:int(src.clean,s.day), cooked:int(src.cooked,s.day),
      lastMeal:int(src.lastMeal,clock(s)), meals:src.mealDay===s.day?int(src.meals,99):0,
      mealDay:s.day, spent:int(src.spent,1e9) };
  }
  function feed(s,d=read(s)) {
    d.lastMeal=clock(s);
    d.meals++;
    s.rpg.portDays=d;
  }
  function describe(s,d) {
    const slot=s.rpg.timeSlot;
    const gap=d.lastMeal?clock(s)-d.lastMeal:slot+1;
    return {stock:sum(d.stock), meals:d.meals, unread:d.contacts.filter(c=>c.talk!==s.day).length,
      friends:d.contacts.filter(c=>c.trust>=2).length,
      hunger:gap===0?'満腹':gap<3?'腹八分':'空腹',
      cleanliness:d.clean===s.day?'掃除済み':s.day-(d.clean||1)<2?'整っている':'ほこり気味',
      fatigue:s.rpg.hp<30?'へとへと':s.rpg.hp<65?'ひと休み':'元気'};
  }
  function summary() {
    const s=window.__JUN_CORE.getSave();
    return describe(s,read(s));
  }

  const iconPaths = {
    kitchen:'M3 11h18v2a9 8 0 0 1-18 0z M7 10V8a5 5 0 0 1 10 0v2 M6 21h12',
    room:'M3 19v-7q0-3 3-2l1 4h10l1-4q3-1 3 2v7z M5 10V7q0-3 3-3h8q3 0 3 3v3 M6 19v2m12-2v2',
    contacts:'M3 6q0-2 2-2h14q2 0 2 2v10q0 2-2 2h-9l-5 4v-4q-2 0-2-2z M8 9h8 M8 13h5',
    store:'M3 9h18l-2 11H5z M8 9V7a4 4 0 0 1 8 0v2 M9 13v2m6-2v2'
  };
  function icon(id) {
    return `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${iconPaths[id]}"/></svg>`;
  }
  function nav(current) {
    return `<nav aria-label="暮らしの行き先" class="port-nav">${['kitchen','store','room','contacts'].map((id,i)=>
      `<button id="port-${id}" type="button" ${current===id?'aria-current="page"':''}>${icon(id)}${['台所','買い物','模様替え','ご近所'][i]}</button>`
    ).join('')}</nav>`;
  }
  function wire(el) {
    for (const id of Object.keys(rooms)) {
      const btn=el.querySelector('#port-'+id);
      btn.onclick=()=>open(id);
    }
  }
  function home(body) {
    const s=window.__JUN_CORE.getSave(), c=calendar(s.day), v=summary();
    const section=document.createElement('section');
    section.className='port-home';
    section.innerHTML=`<div><b>${c.season}・${c.weekday}曜　${c.weather}</b><span>冷蔵庫 ${v.stock}　／　便り ${v.unread}件</span></div>${nav()}`;
    wire(section);
    body.querySelector('.om-flat').after(section);
  }


  // The room is illustrated here rather than downloaded; its light changes
  // with the existing clock. Furniture silhouettes share a floor anchor.
  const sketches=[
    `<path d="M-11-21h22L8 0H-8z" fill="#c75e39"/><path d="M-13-22h26v5h-26" fill="#ee9f63"/>
      <path d="M0-21l1-35m-1 26-10-11m11 2 9-11" fill="none" stroke="#5a4930" stroke-width="2"/>
      <path d="M0-37Q-18-37-17-52Q-1-52 0-37M0-28Q13-27 17-42Q1-43 0-28M0-45Q-5-59 6-65Q13-49 0-45" fill="#39694f"/>
      <path d="M3-43Q9-63 21-57Q19-44 3-43M-2-30Q-17-29-17-39Q-10-41-2-30" fill="#75a958"/>
      <g fill="#f7de55"><circle cx="-8" cy="-45" r="4"/><circle cx="9" cy="-34" r="4"/></g>`,
    `<ellipse cy="-2" rx="15" ry="4" fill="#745449"/><path d="M0-3v-51" stroke="#725442" stroke-width="4"/>
      <path d="M-11-65h22l8 23h-38z" fill="#ffdea1"/><ellipse cy="-42" rx="19" ry="4" fill="#f8b75d"/>
      <path d="M10-42v12" stroke="#6e4928"/><circle cx="10" cy="-29" r="2" fill="#bd7a45"/>`,
    `<rect x="-26" y="-50" width="52" height="51" rx="1" fill="#81543a"/><rect x="-22" y="-46" width="44" height="43" fill="#513327"/>
      <path d="M-19-25v-17m9 17v-15M6-4v-13m9 13v-16" stroke="#b76543" stroke-width="6"/>
      <path d="M-2-25v-13m9 13 6-18M-12-4l-7-16" stroke="#79a6a4" stroke-width="7"/>
      <path d="M-26-23h52M-26-49h52" stroke="#d5a069" stroke-width="4"/>`,
    `<path d="M-22 0v-25m44 0V0" stroke="#684126" stroke-width="5"/>
      <rect x="-23" y="-47" width="46" height="39" rx="9" fill="#205459"/>
      <rect x="-19" y="-45" width="38" height="23" rx="6" fill="#528681"/>
      <rect x="-22" y="-20" width="44" height="10" rx="4" fill="#72a8a1"/>
      <path d="M-25-30v21h50v-21" stroke="#a86c3b" stroke-width="6" fill="none"/>`
  ];
  function studio(s,d) {
    const night=s.rpg.timeSlot>=3, dusk=s.rpg.timeSlot===2;
    const wet=calendar(s.day).weather==='雨';
    const light=night?'#26384d':wet?'#95b1bf':dusk?'#f3b682':'#a2dde9';
    const wall=night?'#665040':wet?'#b0b0a7':dusk?'#d7976e':'#d9c5a5';
    return `<svg class="port-scene" role="img" aria-label="部屋の様子。${zones.map((z,i)=>z+'：'+(goods[d.spots[i]]?.name||'空き')).join('、')}" viewBox="0 0 336 162" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="port-weave" patternUnits="userSpaceOnUse" width="4" height="3"><path d="M0 0h4M1 0v3" stroke="#5d3218" stroke-opacity=".11" stroke-width=".55"/></pattern>
        <linearGradient id="port-shade" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#2d1912" stop-opacity=".4"/><stop offset=".21" stop-color="#391916" stop-opacity="0"/><stop offset=".77" stop-color="#391916" stop-opacity="0"/><stop offset="1" stop-color="#2d1912" stop-opacity=".52"/></linearGradient>
        <linearGradient id="port-sky" x2="0" y2="1"><stop stop-color="${light}"/><stop offset="1" stop-color="${night?'#685771':'#fff4cc'}"/></linearGradient>
        <radialGradient id="port-glow"><stop stop-color="#fff5b4" stop-opacity=".8"/><stop offset="1" stop-color="#ffb241" stop-opacity="0"/></radialGradient>
      </defs>
      <path fill="${wall}" d="M0 0h336v162H0z"/>
      <path fill="#261909" opacity=".23" d="M0 0h36v109L0 160zM336 0h-36v109l36 51z"/>
      <path fill="${night?'#51413b':'#a87553'}" d="M0 159l36-53h264l36 53v3H0z"/>
      <path fill="${night?'#85735d':'#dfc38c'}" d="M36 113h264l23 46H13z"/>
      <path fill="url(#port-weave)" d="M36 113h264l23 46H13z"/>
      <path fill="none" stroke="#534b38" opacity=".7" stroke-width="2" d="M104 113l-10 46m138 0-10-46M24 135h288M160 113l-1 22"/>
      <path fill="url(#port-shade)" d="M0 0h336v162H0z"/>
      <path fill="url(#port-sky)" stroke="#63462c" stroke-width="6" d="M76 12h184v92H76z"/>
      <path fill="${night?'#1b2835':'#5c8577'}" d="M77 51q16-14 33-7t28 2q29-12 58 0t65-3v28H77z"/>
      <path d="M94 63v-7h13v7m15 0v-5h9v5m28 0v-8h10v8m4 0v-4h13v4m17 0v-6h15v6m3 0v-9h9v9" fill="${night?'#534755':'#adb599'}"/>
      <path d="M97 59h5m21 2h4m34-3h5m9 3h8m22-2h9m9-2h5" stroke="${night?'#fed78c':'#6f7675'}" stroke-width="2"/>
      <path fill="${night?'#143046':'#5497a0'}" d="M77 63h184v38H77z"/>
      <path d="M80 70h13m52 3h23m21 11h40m-132 9h44m32-17h28m0-10h38" stroke="#fff" stroke-opacity=".38"/>
      <path d="M182 70h23l-4 4h-17zM190 66h9v4h-9z" fill="#f9f1d8"/>
      <path d="M76 84h183M93 84v18m25-18v18m25-18v18m25-18v18m25-18v18m25-18v18m25-18v18" stroke="#4d4b46" stroke-width="1.5"/>
      <path d="M168 12v92M36 105h264M31 4h274" stroke="#69503d" stroke-width="5"/>
      <path d="M68 7h42l-17 58 11 45H66zm199 0h-40l17 58-11 45h35z" fill="${night?'#324944':'#729981'}"/>
      <path d="M71 10l3 93M85 10l-3 81m179-81-5 93m-10-93 4 84" stroke="#fff" stroke-width="5" opacity=".16"/>
      ${wet?'<path stroke="#fff9" stroke-width="1.5" d="M123 14l-5 13m25 4-5 13m84-20-5 13m-7 9-5 13m-14-30-4 11m-30 25-4 11"/>':''}
      ${!wet&&!night?'<path fill="#fff6bd" opacity=".28" d="M110 106h120l-69 56H37z"/>':''}
      ${d.contacts.map((c,i)=>c.trust>=3?`<g data-keepsake="${i}" transform="translate(276 ${17+i*23})"><rect width="18" height="15" fill="#f8eac8"/><rect x="2" y="2" width="14" height="10" fill="${people[i].tint}"/><path d="M2 12l6-6 4 4 4-4v6" fill="#436568"/></g>`:'').join('')}
      ${d.spots.map((id,i)=>id<0?'':`<g transform="translate(${[59,165,273][i]} ${[137,126,139][i]})"><ellipse cy="0" rx="32" ry="6" fill="#392713" opacity=".3"/>${id===1&&(night||dusk)?'<circle cy="-50" r="71" fill="url(#port-glow)"/>':''}${sketches[id]}</g>`).join('')}
      ${d.clean===s.day?'<path fill="#fffbdd" d="M126 120l1 6 5 1-5 1-1 6-1-6-6-1 6-1zM203 132l2 7 6 2-6 2-2 7-2-7-6-2 6-2z"/>':''}
    </svg>`;
  }

  const groceryArt = [
    '<path d="M6 21Q5 10 14 12Q20 5 27 11Q36 10 36 23" fill="#fff9e4"/><path d="M3 21Q5 38 21 37Q36 38 39 21" fill="#639294"/><path d="M5 24h32M15 37h12" stroke="#e8e6c8" stroke-width="2"/>',
    '<ellipse cx="14" cy="22" rx="10" ry="14" fill="#d88b54" transform="rotate(18 14 22)"/><ellipse cx="27" cy="23" rx="10" ry="14" fill="#f6c689" transform="rotate(-13 27 23)"/><ellipse cx="23" cy="17" rx="2" ry="4" fill="#ffefc6"/>',
    '<path d="M7 34C2 31 4 23 11 15Q24 5 34 8C41 20 31 31 22 33Q14 36 7 34" fill="#edc94e"/><path d="M25 11Q11 15 10 2Q22 1 25 11" fill="#6bb17f"/><path d="M12 23q4-7 12-8" fill="none" stroke="#ffec93" stroke-width="3"/>',
    '<path d="M10 35Q11 16 18 4M14 36Q20 14 26 6M18 38Q24 20 35 10" stroke="#70be83" stroke-width="5" fill="none"/><path d="M7 27l17 5" stroke="#e4ab64" stroke-width="4"/><path d="M10 34l-1 4m9-2-1 4" stroke="#e8e6c8" stroke-width="4"/>'
  ];
  const fishCount = s => Array.isArray(s.rpg.onomichi?.basket)?s.rpg.onomichi.basket.length:0;
  const canCook = (s,d,m) => d.cooked!==s.day && m.needs.every(i=>d.stock[i]>0) && (!m.fish||fishCount(s)>0);
  const available = (s,d,id) => id<pantry.length ? sum(d.stock)<marketCapacity : !d.owned[id-pantry.length];
  function panel(s,d,id) {
    const v=describe(s,d);
    switch (id) {
      case 'kitchen': return `
        <section class="port-board"><div class="port-title"><b>冷蔵庫　${v.stock}/${marketCapacity}</b><span>魚かご ${fishCount(s)}/6</span></div>
          <div class="port-shelf">${pantry.map((p,i)=>`<span style="--food:${p.color}">${['ご飯','たまご','レモン','わけぎ'][i]} <b>${d.stock[i]}</b></span>`).join('')}</div>
          ${v.stock===marketCapacity?`<p>冷蔵庫が満杯です。料理するか、食材を1点手放すと空きができます。</p>
            ${pantry.map((item,i)=>d.stock[i]?`<button id="port-drop-${i}">${item.name}を1点手放す（確認へ）</button>`:'').join('')}`
            :`<p>${v.stock?'足りないものは「買い物」へ。':'まずは「買い物」でご飯とたまごを選ぼう。'}魚は海岸通りで釣れます。</p>`}</section>
        <section class="port-board"><div class="port-title"><b>今日の一皿</b><span>HP ${int(s.rpg.hp,100)}　・　${v.hunger}</span></div>
          <p>${d.cooked===s.day?'今日はもう自炊しました。次は明日の朝。':'自炊は1日1回。時間はそのまま。魚はかごの先頭から使います。'}</p>
          ${recipes.map((m,i)=>`<div class="port-row">
            <div><b>${m.name}</b><small>${m.needs.map(n=>pantry[n].name).concat(m.fish?['魚1匹']:[]).join(' ＋ ')}</small></div>
            <button id="port-cook-${i}" ${canCook(s,d,m)?'':'disabled'} aria-label="${m.name}を作って食べる、HPプラス${m.hp}">作る ＋${m.hp}</button>
          </div>`).join('')}</section>
        <button id="port-fish">海岸通りに出かける　→</button>`;
      case 'store': return `
        <section class="port-board"><div class="port-title"><b>食品売場</b><span>冷蔵庫 ${v.stock}/${marketCapacity}</span></div>
          <p>お買い物は時間経過なし。翌朝の食費・雑費とは別のお支払いです。</p>
          ${pantry.map((p,i)=>`<div class="port-row">
            <svg class="port-produce" aria-hidden="true" viewBox="0 0 42 42">${groceryArt[i]}</svg>
            <div><b>${p.name}　${money(p.price)}</b><small>${p.unit}　／　冷蔵庫に${d.stock[i]}点</small></div>
            ${buyButton(s,d,i,p)}
          </div>`).join('')}</section>
        <button id="port-work">ハローズのシフト選択へ　→</button>`;
      case 'room':return `
        <section class="port-board port-flat">${studio(s,d)}
          <div class="port-title"><b>六畳一間</b><span>${v.cleanliness}　／　${v.fatigue}</span></div>
          <div class="port-zones">${zones.map((z,i)=>`<span>${z}<b>${goods[d.spots[i]]?.name||'空き'}</b></span>`).join('')}</div>
          <button id="port-clean" ${d.clean===s.day?'disabled':''}>${d.clean===s.day?'今日は掃除済み': '窓を拭いて畳を掃く　・　無料'}</button>
        </section>
        <section class="port-board"><div class="port-title"><b>商店街の古道具便</b><span>送料込み</span></div>
          <p>設置・移動・収納は無料。場所を入れ替えて自分らしい部屋に。</p>
          ${goods.map((g,i)=>`<div class="port-row">
            <div><b>${g.name}</b><small>${d.owned[i]?(zones[d.spots.indexOf(i)]||'収納中'):money(g.price)+'　'+g.hint}</small></div>
            ${d.owned[i]?`<button id="port-move-${i}">配置する</button>`:buyButton(s,d,i+pantry.length,g)}
          </div>`).join('')}</section>`;
      case 'contacts': return contacts(s,d);
    }
  }
  function buyButton(s,d,i,p) {
    const full=!available(s,d,i), tooMuch=s.walletYen<p.price;
    return `<button id="port-buy-${i}" aria-label="${p.name}の購入を確認する" ${full||tooMuch?'disabled':''}>${full?'満杯':tooMuch?'残高不足':'購入へ'}</button>`;
  }

  function contacts(s,d) {
    const now=neighbors(s.day,s.rpg.timeSlot);
    return '<p>ひとこと返信すると一緒に散歩できます。3日会うと、壁に飾れる思い出が届きます。</p>'+people.map((p,i)=>{
      const c=d.contacts[i], sent=c.talk===s.day, met=c.visit===s.day;
      const here=now.find(n=>n.name===p.name);
      const where=here?placeName[here.loc]:'帰宅済み';
      const stage=met?int(c.lastStage,3):c.trust;
      const msg=stage>=3?p.after:p.hello[stage];
      return `<section class="port-board" style="--friend:${p.tint}"><div class="port-title">
        <b class="port-person">${p.name}　<small>${p.work}</small></b><span>${where}</span></div>
        <p>${c.trust>=2?'友だち':c.trust===1?'顔なじみ':'知り合い'}　${c.trust}/3　${c.trust>=3?'壁に「'+p.gift+'」':met?'散歩済み':!here?'また明日':s.rpg.timeSlot===0?'朝の待ち合わせ':'今なら会えます'}</p>
        <div class="port-chat">${msg}</div>
        ${sent?`<div class="port-chat me">${p.reply[stage]}</div><div class="port-chat">${p.answer[stage]}</div>`:`<button id="port-reply-${i}">返信「${p.reply[stage]}」</button>`}
        ${met?`<p>今日は一緒に歩きました。また明日。</p>`:
          sent&&here?`<button id="port-walk-${i}">${where}で散歩　・　約4時間</button>`:''}
      </section>`;
    }).join('');
  }


  function open(id) {
    if (!Object.prototype.hasOwnProperty.call(rooms,id)) return;
    const core=window.__JUN_CORE, hub=window.__JUN_RPG;
    let live=true;
    hub.openSubView(rooms[id],(body,refresh)=>{
      const el=document.createElement('div');
      el.className='port-days';
      body.append(el);
      const paint=(status='', prompt=null, restoreId='')=>{
        if (!live || !el.isConnected) return;
        const s=core.getSave(), d=read(s), c=calendar(s.day), wallet=s.walletYen;
        const rent=7-((s.day-1)%7);
        const quote=prompt?.item;
        const move=prompt?.move;
        const drop=prompt?.drop;
        el.innerHTML=`
          ${nav(id)}
          <div class="port-date"><b>DAY ${int(s.day,1e8)}　${c.season}・${c.weekday}曜　${c.weather}</b><span>${hub.TIME_SLOTS[s.rpg.timeSlot].label}</span></div>
          <p id="port-result" role="status" tabindex="-1"></p>
          ${quote?`<section class="port-board port-confirm" aria-labelledby="port-quote">
            <h3 id="port-quote" tabindex="-1">${quote.name}を購入</h3><p>お支払い：${money(quote.price)}</p>
            <div>財布　${money(wallet)} → <b>${money(wallet-quote.price)}</b></div>
            <p>${quote.unit?'冷蔵庫に'+quote.unit+'分入ります。':'購入後に置く場所を選べます。'}購入後の返品はできません。</p>
            <button class="port-yes" id="port-confirm">${money(quote.price)}で購入する</button>
            <button id="port-cancel">やめる</button></section>`
            :drop!==undefined?`<section class="port-board port-confirm" aria-labelledby="port-quote">
              <h3 id="port-quote" tabindex="-1" aria-describedby="port-drop-warning">${pantry[drop].name}を1点手放しますか？</h3>
              <p id="port-drop-warning">残り${d.stock[drop]-1}点になります。元に戻せません。返金はありません。</p>
              <button id="port-cancel">やめる</button>
              <button id="port-drop-confirm" aria-describedby="port-drop-warning">1点手放す（返金なし）</button></section>`
            :move!==undefined?`<section class="port-board port-flat">${studio(s,d)}
              <h3 id="port-quote" tabindex="-1">${goods[move].name}をどこに置く？</h3>
              <p>先に置いていたものは収納に戻ります。</p>
              ${zones.map((z,i)=>`<button id="port-spot-${i}" ${d.spots[i]===move?'disabled':''}>${z}　／　${goods[d.spots[i]]?.name||'空き'}</button>`).join('')}
              <button id="port-pack" ${d.spots.includes(move)?'':'disabled'}>収納に戻す</button>
              <button id="port-cancel">あとで決める</button></section>`
            :panel(s,d,id)}
          <details class="port-ledger"><summary>家計メモ　／　家賃まであと${rent}日</summary>
          <p>家賃 ¥28,000 は DAY ${s.day+rent} の朝。今の財布だけで${wallet>=28000?'払えます。':money(28000-wallet)+'足りません。'}<br>
          ${s.rpg.momFoodDays>0?'実家のおかずであと'+int(s.rpg.momFoodDays,99)+'日分の食費が無料。':'朝の食費・雑費は別途 ¥1,000。'}<br>
          食材・家具の購入累計 ${money(d.spent)}。家賃滞納 ${money(s.rentArrears||0)}。</p></details>
          <button id="port-home">坂の上の自宅へ　→</button>`;
        wire(el);
        const result=el.querySelector('#port-result');
        result.textContent=status;
        if (restoreId && el.querySelector('#'+restoreId+':enabled')) el.querySelector('#'+restoreId).focus();
        else {
          body.scrollTop=0;
          if (prompt) el.querySelector('#port-quote').focus({preventScroll:true});
          else if (status) result.focus({preventScroll:true});
        }
        function bind(key,fn) {
          const btn=el.querySelector('#port-'+key);
          if (!btn) return;
          btn.onclick=()=>{
            if (!live || btn.disabled || !el.contains(btn)) return;
            if (core.getSave()!==s || wallet!==s.walletYen || d.mealDay!==s.day) {
              refresh();paint('所持金や日付が変わりました。もう一度確認してください。');return;
            }
            fn();
          };
        }
        function save(message,log='',next=null) {
          s.rpg.portDays=d;
          if (log) hub.addDiary(log);
          if (!core.persist(false)) message+='　保存できませんでした。';
          refresh();
          paint(message,next);
        }
        function go(loc) { hub.closeSubView(); document.getElementById(loc).click(); }
        bind('home',()=>go('locHome'));
        bind('fish',()=>go('locQuay'));
        bind('work',()=>window.__JUN_LIFE.openHalowsShift());
        bind('cancel',()=>paint('',null,prompt.origin));
        pantry.forEach((item,i)=>bind('drop-'+i,()=>{
          if (sum(d.stock)===marketCapacity && d.stock[i]) paint('',{drop:i,origin:'port-drop-'+i});
        }));
        bind('drop-confirm',()=>{
          if (sum(d.stock)!==marketCapacity || !d.stock[drop]) return;
          d.stock[drop]--;
          const note=pantry[drop].name+'を1点手放した。';
          save(note+'冷蔵庫に空きができました。',note);
        });
        const catalog=[...pantry,...goods];
        catalog.forEach((item,i)=>bind('buy-'+i,()=>{
          if (wallet>=item.price && available(s,d,i)) paint('',{item,i,origin:'port-buy-'+i});
        }));
        bind('confirm',()=>{
          const i=prompt.i;
          if (!available(s,d,i) || wallet<quote.price) {paint('所持金と空きを確認してください。');return}
          const furniture=i-pantry.length;
          s.walletYen-=quote.price;
          d.spent+=quote.price;
          if (furniture<0) d.stock[i]++;
          else d.owned[furniture]=true;
          const receipt=quote.name+'を購入。残高 '+money(s.walletYen);
          save(receipt,quote.name+'を購入（−'+money(quote.price)+'）',
            furniture<0?null:{move:furniture,origin:'port-move-'+furniture});
          core.sfx.cashCount();
        });
        recipes.forEach((m,i)=>bind('cook-'+i,()=>{
          if (!canCook(s,d,m)) return;
          for (const n of m.needs) d.stock[n]--;
          if (m.fish) s.rpg.onomichi.basket.shift();
          d.cooked=s.day;
          feed(s,d);
          const hp=s.rpg.hp;
          s.rpg.hp=hub.clampHp(hp+m.hp);
          const log=m.name+'を食べた。HP＋'+(s.rpg.hp-hp);
          save(log+'　'+m.note,log);
        }));
        bind('clean',()=>{
          if (d.clean===s.day) return;
          d.clean=s.day;
          save(c.weather==='雨'?'曇った窓を拭くと、雨粒の向こうに船が見えた。':'窓を開けたら、い草のにおいが戻ってきた。','畳を掃き、窓を拭いた。');
        });
        goods.forEach((g,i)=>bind('move-'+i,()=>{
          if (d.owned[i]) paint('',{move:i,origin:'port-move-'+i});
        }));
        function position(zone) {
          if (!d.owned[move]) return;
          d.spots=d.spots.map(i=>i===move?-1:i);
          if (zone>=0) d.spots[zone]=move;
          save(goods[move].name+'を'+(zone>=0?zones[zone]+'に置いた。':'しまった。'));
        }
        zones.forEach((z,i)=>bind('spot-'+i,()=>position(i)));
        bind('pack',()=>position(-1));
        people.forEach((p,i)=>{
          const rel=d.contacts[i];
          bind('reply-'+i,()=>{
            if (rel.talk===s.day) return;
            rel.talk=s.day;
            save(p.name+'に返信しました。');
            el.querySelector('#port-walk-'+i)?.focus();
          });
          bind('walk-'+i,()=>{
            if (rel.talk!==s.day || rel.visit===s.day) return;
            const here=neighbors(s.day,s.rpg.timeSlot).find(n=>n.name===p.name);
            if (!here) return;
            rel.visit=s.day;rel.lastStage=rel.trust;
            const story=p.story[rel.trust]||'今日は遠回り。いつもの道にも初めて見る景色があった。';
            rel.trust=Math.min(3,rel.trust+1);
            s.rpg.portDays=d;
            hub.addDiary(placeName[here.loc]+'で'+p.name+'と散歩。'+story);
            hub.advanceTimeSlot(1,{skipHappening:true});
            if (live) {refresh();paint(story)}
          });
        });
      };
      paint();
    },()=>{live=false});
  }
  window.__JUN_PORT={calendar,neighbors,summary,open,home,feed};
})();
