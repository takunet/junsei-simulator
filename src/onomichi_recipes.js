/* Onomichi's original Free Life kitchen. Catalog, read-only rules and views.
 * This module does not debit cash, mutate stock, advance time, or write saves. */
(() => {
  'use strict';
  const byId = rows => Object.freeze(Object.fromEntries(rows.map(row=>[row.id,row])));
  const freezeRows = rows => Object.freeze(rows.map(Object.freeze));
  const foods=freezeRows([
    {id:'noodles',name:'中華麺',unit:'一玉',price:130,color:'#e6c878',shelf:Object.freeze({room:1,chill:3,freeze:14}),group:'grain'},
    {id:'broth',name:'だし',unit:'一袋',price:100,color:'#bd874e',shelf:Object.freeze({room:7,chill:9,freeze:18}),group:'other'},
    {id:'pork',name:'豚肉',unit:'一包',price:260,color:'#df9389',shelf:Object.freeze({room:1,chill:2,freeze:14}),group:'other'},
    {id:'tofu',name:'豆腐',unit:'一丁',price:130,color:'#e8ddba',shelf:Object.freeze({room:1,chill:3,freeze:12}),group:'other'},
    {id:'miso',name:'合わせ味噌',unit:'一包',price:110,color:'#af8359',shelf:Object.freeze({room:4,chill:9,freeze:18}),group:'other'},
    {id:'ginger',name:'しょうが',unit:'一片',price:95,color:'#d6a77e',shelf:Object.freeze({room:3,chill:7,freeze:18}),group:'produce'},
    {id:'cabbage',name:'キャベツ',unit:'四分の一玉',price:125,color:'#91b47f',shelf:Object.freeze({room:2,chill:6,freeze:12}),group:'produce'},
    {id:'rawrice',name:'お米',unit:'一合',price:175,color:'#f2e5c4',shelf:Object.freeze({room:14,chill:18,freeze:28}),group:'grain'},
    {id:'mushroom',name:'しめじ',unit:'一袋',price:155,color:'#c0a183',shelf:Object.freeze({room:1,chill:4,freeze:12}),group:'produce'},
    {id:'seaweed',name:'焼きのり',unit:'一包',price:90,color:'#779389',shelf:Object.freeze({room:7,chill:9,freeze:18}),group:'other'},
    {id:'soy',name:'醤油だれ',unit:'一包',price:80,color:'#bc8054',shelf:Object.freeze({room:7,chill:9,freeze:18}),group:'other'},
    {id:'bread',name:'食パン',unit:'二枚',price:115,color:'#e2b067',shelf:Object.freeze({room:2,chill:3,freeze:14}),group:'grain'}
  ]);
  const utensils=freezeRows([
    {id:'pan',name:'鉄のフライパン',price:900,icon:'pan',note:'焼き目をつける料理や、汁気を飛ばす炒めものに。'},
    {id:'pot',name:'ふた付き小鍋',price:1200,icon:'pot',note:'麺をゆで、だしを温める。夜の汁ものにも。'},
    {id:'grill',name:'魚焼きグリル',price:1700,icon:'grill',note:'海岸で手に入れた魚に、熱を当てて香りを立てる。'},
    {id:'ricepot',name:'小さな土鍋',price:1600,icon:'ricepot',note:'お米をだしごと炊き、炊き込みご飯の献立を増やす。'},
    {id:'steamer',name:'竹せいろ',price:1400,icon:'steamer',note:'豆腐・葉物・魚を、だしや香味と蒸し上げる。'}
  ]);
  const tabs=freezeRows([
    {id:'morning',label:'朝・小皿'},
    {id:'noodles',label:'麺・汁物'},
    {id:'onrice',label:'ご飯もの'},
    {id:'seto',label:'瀬戸内の魚'},
    {id:'supper',label:'おかず'}
  ]);
  const fishNames=Object.freeze(['アジ','シロギス','カサゴ','メバル','アナゴ','マダイ']);
  const ingredients=Object.freeze({...byId(foods),
    rice:{name:'炊きたてご飯'},egg:{name:'たまご'},lemon:{name:'瀬戸田レモン'},greens:{name:'わけぎ'}});
  const gear=byId(utensils);
  const raw=[
    // id, name, group, minutes, HP, ingredients, tools (optional), fish index or any, serving note
    ['lemon-toast','レモントースト','morning',10,8,'bread lemon','',null,'朝日で透けたレモンを、焼いたパンに重ねた。'],
    ['nori-rice','海苔むすび','morning',10,9,'rice seaweed','',null,'切り立ての海苔が、小さく鳴って折れた。'],
    ['ginger-chilled-tofu','しょうが冷ややっこ','morning',8,7,'tofu ginger greens','',null,'硝子の小鉢がしばらく冷たかった。'],
    ['green-lemon-salad','わけぎとレモンの和えもの','morning',12,7,'greens lemon soy','',null,'薄く切ったレモンの香りが食卓までついてきた。'],
    ['egg-sand','坂道のたまごサンド','morning',20,14,'bread egg cabbage','pot',null,'包み紙に、トーストの温かさが残る。'],
    ['mushroom-toast','しめじの焼きトースト','morning',18,12,'bread mushroom soy','pan',null,'端が少しこんがりして、味が締まった。'],
    ['lemon-cabbage','キャベツのレモン浅漬け','morning',14,8,'cabbage lemon','',null,'歯切れのいい葉に、やわらかな酸味が残る。'],
    ['onomichi-ramen','尾道ラーメン','noodles',30,24,'noodles broth pork greens soy','pot',null,'醤油色の汁に背脂が浮き、尾道らしい一杯になった。'],
    ['lemon-noodles','瀬戸田レモンそば','noodles',22,16,'noodles broth lemon greens','pot',null,'だしの熱で、皮の香りがふっとほどける。'],
    ['onion-noodles','わけぎたっぷり中華そば','noodles',20,15,'noodles broth greens:2','pot',null,'丼の縁まで、刻みわけぎが広がった。'],
    ['miso-tofu-soup','豆腐とわけぎの味噌汁','noodles',18,11,'tofu greens miso','pot',null,'お椀の湯気で、眼鏡が少し曇った。'],
    ['mushroom-soup','しめじと海苔のお吸い物','noodles',15,11,'mushroom seaweed broth','pot',null,'海苔の香りが、汁の最後のひと口まで残る。'],
    ['pork-miso-noodles','豚味噌まぜ麺','noodles',28,21,'noodles pork miso ginger','pot pan',null,'麺のあいだに豚味噌がよくからんだ。'],
    ['steamed-cabbage-soup','蒸しキャベツのだし椀','noodles',25,13,'cabbage broth greens','steamer pot',null,'葉の甘みが淡いだしに溶けた。'],
    ['tai-rice','鯛めし','onrice',55,31,'rawrice broth ginger greens','ricepot',5,'土鍋のふたを開けると、鯛の香りが立ちのぼった。'],
    ['mushroom-rice','しめじの炊き込みご飯','onrice',48,19,'rawrice broth mushroom soy','ricepot',null,'ふたの隙間から、だしの匂いが台所に広がった。'],
    ['island-fried-rice','島レモンの焼き飯','onrice',20,17,'rice egg lemon greens','pan',null,'仕上げの酸味で、焼き飯が軽くなった。'],
    ['pork-rice','焦がし醤油の豚丼','onrice',24,23,'rice pork soy cabbage','pan',null,'先に茶碗が温まるほど、焼きたての肉をのせた。'],
    ['miso-egg-rice','味噌たまご茶漬け','onrice',14,13,'rice miso egg broth','pot',null,'味噌をだしへ少しずつ溶いて食べた。'],
    ['tofu-ginger-rice','しょうが豆腐のあんかけ丼','onrice',27,18,'rice tofu ginger soy','pan',null,'とろみを切るしょうがの香りが強い。'],
    ['pork-nori-rice','豚とのりの混ぜご飯','onrice',30,21,'rice pork seaweed soy','pan',null,'海苔は最後にちぎって、香りを残した。'],
    ['anago-bowl','あなご飯','onrice',42,28,'rice soy ginger','grill',4,'だれの焦げた縁ごと、温かいご飯にのせた。'],
    ['shirogisu-grill','シロギスのレモン焼き','seto',20,20,'lemon greens','grill',1,'小ぶりな魚に、皮の香りがよく合う。'],
    ['aji-nanban','アジのレモン南蛮','seto',28,23,'lemon soy cabbage','pan',0,'キャベツまで、さっぱりしただれに染まった。'],
    ['kasago-stew','カサゴのしょうが煮','seto',27,25,'ginger soy broth','pot',2,'煮汁をひと匙、ご飯に落としてみたくなる。'],
    ['mebaru-miso','メバルの味噌蒸し','seto',32,24,'miso greens cabbage','steamer',3,'蒸し上がった味噌の香りで、箸が止まらない。'],
    ['tai-grill','真鯛の港焼き','seto',30,27,'lemon seaweed soy','grill',5,'焼けた尾を崩さず、そっと皿に移した。'],
    ['seto-fish-steam','瀬戸内風の魚とわけぎ蒸し','seto',28,23,'greens lemon broth','steamer','any','湯気の立つ窓から、渡船が向きを変えるのが見えた。'],
    ['fisher-soup','船番のあら汁','seto',35,22,'miso tofu ginger','pot','any','器を両手で持つと、夜の冷えが指からほどけた。'],
    ['pork-ginger','豚のしょうが焼き','supper',25,20,'pork ginger soy cabbage','pan',null,'少し濃い味にしたので、千切りの葉がよく進む。'],
    ['tofu-steam','だし豆腐のせいろ蒸し','supper',22,15,'tofu broth mushroom','steamer',null,'豆腐としめじが、だしを吸って温まった。'],
    ['egg-custard','しめじの茶碗蒸し','supper',32,19,'egg mushroom broth','steamer',null,'揺らすと表面が小さく震えるくらいに仕上がった。'],
    ['cabbage-pork-steam','豚とキャベツの重ね蒸し','supper',35,22,'pork cabbage:2 miso','steamer',null,'せいろを運ぶ間も、葉の甘い匂いがした。'],
    ['tofu-pan','豆腐の味噌田楽','supper',22,14,'tofu miso greens','grill',null,'田楽味噌に少し焼き目がついた。'],
    ['greens-egg','わけぎと海苔の卵とじ','supper',16,14,'greens seaweed egg','pan',null,'外側を固め過ぎず、ふんわり巻けた。'],
    ['cabbage-mushroom-fry','キャベツとしめじの香ばし炒め','supper',20,15,'cabbage mushroom soy','pan',null,'しめじの焼けた香りで、部屋が一段あたたかい。']
  ];
  const recipes=freezeRows(raw.map(([id,name,group,minutes,hp,need,tools,fish,note])=>({
    id,name,group,minutes,hp,fish,note,
    need:Object.freeze(need.split(' ').map(entry=>{
      const [id,take]=entry.split(':');
      return Object.freeze({id,qty:take?Number(take):1});
    })),
    tools:Object.freeze(tools?tools.split(' '):[])
  })));
  const recipeById=byId(recipes);
  function lookup(id) { return typeof id==='string' && Object.hasOwn(recipeById,id) ? recipeById[id] : null; }
  function read(save,day) {
    const owned=Object.create(null), made=Object.create(null);
    for (const u of utensils) if (save?.owned?.[u.id]===true) owned[u.id]=true;
    for (const {id} of recipes) {
      const n=save?.made?.[id];
      if (Number.isSafeInteger(n)&&n>0&&n<=day) made[id]=n;
    }
    return {version:1,owned,made,memo:lookup(save?.memo)?.id||null};
  }
  const amount=(data,id)=>Number.isSafeInteger(data?.stock?.[id]) ? Math.max(0,data.stock[id]) : 0;
  function fishIndex(recipe,basket) {
    if (recipe.fish===null || !Array.isArray(basket)) return -1;
    return basket.findIndex(id=>Number.isInteger(id)&&id>=0&&id<fishNames.length&&(recipe.fish==='any'||id===recipe.fish));
  }
  function evaluate(v,r) {
    if (typeof r==='string') r=lookup(r);
    if (!r) return null;
    const foods=r.need.map(n=>({...n,have:amount(v,n.id),missing:Math.max(0,n.qty-amount(v,n.id))}));
    const missing=foods.filter(n=>n.missing), tools=r.tools.filter(id=>v.state?.owned?.[id]!==true);
    const fish=fishIndex(r,v.basket);
    const needFish=r.fish!==null&&fish<0;
    return {foods,missing,tools,fish,needFish,ready:!v.cooked&&!missing.length&&!tools.length&&!needFish};
  }
  const fishLabel=r=>r.fish==='any'?'魚1匹':fishNames[r.fish]+'1匹';
  const yen=n=>'¥'+n.toLocaleString('ja-JP');
  const filterGroup=id=>tabs.some(t=>t.id===id)?id:tabs[0].id;
  function board(v,group) {
    group=filterGroup(group);
    const completed=Object.keys(v.state.made).length;
    const ready=recipes.filter(r=>evaluate(v,r).ready).length;
    return `<section class="port-board port-cookbook" aria-label="尾道の献立帳">
      <header class="port-title"><b>尾道の献立帳</b><span>作った料理 ${completed}/${recipes.length}　・　作れる ${ready}品</span></header>
      <p>器具で広がる、尾道の台所。食材と器具は作る前に確認できます。</p>
      <nav class="port-cook-tabs" aria-label="献立の分類">${tabs.map(t=>`<button id="port-cbook-${t.id}" aria-pressed="${group===t.id}">${t.label}</button>`).join('')}</nav>
      <div class="port-cook-list">${recipes.filter(r=>r.group===group).map(r=>{
        const a=evaluate(v,r), labelled=v.cooked?(v.cookStatus||'本日は調理済み'):a.tools.length?'器具が必要':a.missing.length||a.needFish?'材料をそろえる':'作れる';
        return `<button class="port-cook-card" id="port-recipe-${r.id}" data-ready="${a.ready}">
          <span><b>${r.name}</b><small>${r.minutes}分目安 ／ HP＋${r.hp}${v.state.made[r.id]?' ／ 記録済':''}</small></span>
          <small>${labelled}</small></button>`;
      }).join('')}</div>
      <div class="port-cook-actions"><button id="port-recipe-memo">${v.state.memo?'買い物メモを見る':'買い物メモ'}</button>
        <button id="port-recipe-tools">調理器具を見る</button></div>
    </section>`;
  }
  function detail(v,r) {
    const a=evaluate(v,r), memo=v.state.memo===r.id;
    return `<section class="port-board port-confirm port-recipe-detail" aria-labelledby="port-quote">
      <h3 id="port-quote" tabindex="-1">${r.name}</h3>
      <div class="port-title"><b>調理の目安 ${r.minutes}分</b><span>HP＋${r.hp} ／ 時間枠は進みません</span></div>
      <p>${r.note}</p>
      <ul class="port-cook-lines">${a.foods.map(n=>`<li><b>${ingredients[n.id].name}×${n.qty}</b><span>${n.missing?'不足 '+n.missing+'点':'在庫あり（'+n.have+'点）'}</span></li>`).join('')}
      ${r.fish===null?'':`<li><b>${fishLabel(r)}</b><span>${a.needFish?'魚かごにありません':'魚かごから1匹使います'}</span></li>`}</ul>
      <p>器具：${r.tools.length?r.tools.map(id=>gear[id].name+(v.state.owned[id]?'（所持）':'（未購入）')).join('、'):'家にある道具で作れます。'}</p>
      <p>${v.cookHint?(v.cooked?'':'食材は期限が近い順に使います。')+v.cookHint
        :v.cooked?'今日の自炊は済んでいます。明日以降に調理できます。':'食材は期限が近い順に使います。自炊は1日1回です。'}</p>
      <div class="port-cook-actions"><button id="port-memo-save">${memo?'買い物メモから外す':'この献立を買い物メモへ'}</button>
        <button id="port-cook-plan" class="port-yes" ${a.ready?'':'disabled'}>作って食べる</button>
        <button id="port-cancel">献立帳へ戻る</button></div>
    </section>`;
  }
  function memo(v,where) {
    const r=lookup(v.state.memo), a=r?evaluate(v,r):null;
    return `<section class="port-board port-confirm port-cook-memo" aria-labelledby="port-quote">
      <h3 id="port-quote" tabindex="-1">買い物メモ${r?' ｜ '+r.name:''}</h3>
      ${r?`<p>足りない分だけ現在の在庫から計算します。購入は別途確認します。</p>
        ${a.missing.length?`<ul class="port-cook-lines">${a.missing.map(n=>`<li><b>${ingredients[n.id].name} × ${n.missing}</b>${where==='store'?`<button id="port-memo-food-${n.id}">購入へ</button>`:''}</li>`).join('')}</ul>`:'<p>売場の食材は すべてそろっています。</p>'}
        ${a.tools.length?`<p>必要な器具：${a.tools.map(id=>gear[id].name).join('、')}</p>`:''}
        ${a.needFish?`<p>魚かごに ${fishLabel(r)} が必要です。魚は海岸通りで釣れます。</p>`:''}
        <div class="port-cook-actions">${where==='store'?'':'<button id="port-memo-shop">メモを持って買い物へ</button>'}
          ${a.tools.length?'<button id="port-recipe-tools">器具売場へ</button>':''}
          <button id="port-memo-clear">メモから外す</button><button id="port-cancel">戻る</button></div>`
        :'<p>献立を選んで「この献立を買い物メモへ」を押すと、足りない食材がここに並びます。</p><div class="port-cook-actions"><button id="port-memo-kitchen">台所を開く</button><button id="port-cancel">戻る</button></div>'}
      </section>`;
  }
  const iconInk={
    pan:'M8 31h24c7 0 13-5 13-11H3c0 6 2 8 5 11zm34-11 12-7m-46 9h32',
    pot:'M10 16h30l-3 22H13zm-4 1h38M20 15v-5h10v5m-24 8h5m30 0h5',
    grill:'M6 18h38v18H6zm3 5h32M13 28h24M14 34h2m3 0h2',
    ricepot:'M8 22q1 16 17 17 15-1 17-17H8zm2-3q4-7 15-8 13 1 15 8zm11-8V7h8v4',
    steamer:'M8 17q1 5 17 5t18-5v17q-2 6-18 6T8 34zm0 7q3 6 17 6t18-6M8 17q1-6 17-6 15 0 18 6'
  };
  const toolIcon=id=>`<svg class="port-tool-icon" viewBox="0 0 58 46" aria-hidden="true"><path d="${iconInk[id]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function toolShop(v,wallet) {
    return `<section class="port-board port-confirm port-recipe-detail" aria-labelledby="port-quote"><h3 id="port-quote" tabindex="-1">調理器具売場</h3>
      <p>一度買えば自由生活のセーブに残ります。買い物は時間消費なし。</p>
      ${utensils.map(u=>`<div class="port-row">${toolIcon(u.id)}<div><b>${u.name}　${yen(u.price)}</b>
        <small>${u.note}　対応 ${recipes.filter(r=>r.tools.includes(u.id)).length}品</small></div>
        <button id="port-tool-${u.id}" ${v.state.owned[u.id]||wallet<u.price?'disabled':''}>${v.state.owned[u.id]?'所持済':wallet<u.price?'残高不足':'確認へ'}</button></div>`).join('')}
      <button id="port-cancel">買い物に戻る</button></section>`;
  }
  function toolQuote(u,wallet) {
    return `<section class="port-board port-confirm" aria-labelledby="port-quote"><h3 id="port-quote" tabindex="-1">${u.name}を購入</h3>
      <div>お支払い：${yen(u.price)}<br>財布　${yen(wallet)} → <b>${yen(wallet-u.price)}</b></div>
      <p>${u.note} 購入後の返品はできません。</p><button id="port-tool-confirm" class="port-yes">${yen(u.price)}で購入する</button>
      <button id="port-cancel">やめる</button></section>`;
  }
  window.__JUN_KITCHEN=Object.freeze({foods,utensils,tabs,recipes,lookup,read,evaluate,filterGroup,
    board,detail,memo,toolShop,toolQuote});
})();
