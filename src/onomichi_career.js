/* Optional Free Life neighbourhood work: local, deterministic and self-contained.
 * Integration: bundle this module, then call appendEntry(body) from the career
 * centre, or appendEntry(detail,{compact:true}) from the pocket jobs app.
 * Primary careers, tuition, scheduled salary and the Story save are not ours.
 */
(() => {
  'use strict';
  const KEY='neighborhoodWork';
  const CLOCK=['09:00','13:00','17:00','21:00','01:00'];
  const LIMIT=1000000;
  const yen=n=>'¥'+n.toLocaleString('ja-JP');
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const int=(x,min=0,max=LIMIT)=>Number.isSafeInteger(x)?Math.max(min,Math.min(max,x)):min;
  const shops=Object.freeze({
    corner:{
      name:'坂道コンビニ', lane:'コンビニ', motif:'窓口・レジ', ink:'#16685d',
      slots:[0,2,3], pay:4200, hp:14, note:'個数をレジに通し、釣銭を渡してから、温めた商品を分けて袋に入れる。',
      quiz:[
        ['同じおにぎりが2個。バーコードを1個しか通していないときは？',
          ['袋に入れてから伝えずに金額を足す','2個目をスキャンし、個数と合計をお客様に確認する','1個分で精算してあとで修正する'],1],
        ['冷たい飲み物と温めた弁当。袋分けを頼まれたら？',
          ['袋を分け、向きを安定させて渡す','先に飲み物の袋へ温かい弁当を入れる','袋を閉じてからどちらか分からなくする'],0],
        ['受け取った現金が商品の合計より少ないときは？',
          ['先に釣銭を出す','そのままレシートを確定する','不足額を読み上げ、残りの支払いを待つ'],2]
      ]
    },
    cafe:{
      name:'波止場喫茶', lane:'喫茶店', motif:'カウンター・配膳', ink:'#7d492f',
      slots:[0,1], pay:4600, hp:16, note:'席と注文を照合し、店の抽出手順を守り、別卓への取り違えをせずに運ぶ。',
      quiz:[
        ['違う席から同じタイミングで注文が入った。最初に何をする？',
          ['席番号と注文を伝票で一組にする','空いているトレーに適当に載せる','一番近い席に両方の飲み物を運ぶ'],0],
        ['温かい飲み物を運ぶ準備。安全な渡し方は？',
          ['カップの縁をつかむ','受け皿を添え、自分で倒れないことを確かめてから運ぶ','ソーサーを使わずに2品を片手で積む'],1],
        ['アレルギーを聞かれたが、自分では原材料を確かめられない。どうする？',
          ['入っていないと思うと伝える','注文を受けてから考える','店長と原材料表で確認するまで提供しない'],2]
      ]
    }
  });
  const keys=Object.keys(shops);
  const validShop=id=>Object.prototype.hasOwnProperty.call(shops,id);
  const slotText=i=>CLOCK[i]+'〜'+(CLOCK[i+1]||'09:00');
  const point=(day,slot)=>day*5+slot;
  const shiftText=b=>'DAY '+b.day+'　'+slotText(b.slot);
  const rank=n=>n>=7?'時間帯担当':n>=3?'ひとり立ち':'研修中';
  const ok=v=>({ok:true,value:v});
  const no=message=>({ok:false,message});

  function context() {
    const core=window.__JUN_CORE, hub=window.__JUN_RPG;
    if(core?.mode!=='free'||!hub?.openSubView)return null;
    const save=core.getSave();
    if(!obj(save)||!obj(save.rpg))return null;
    const rpg=save.rpg,raw=rpg[KEY];
    if(core.canReplaceSave?.()===false)return {error:'新しい形式のセーブを保護中です。求人を変更できません。'};
    if(obj(raw)&&Number.isSafeInteger(raw.v)&&raw.v>1)return {error:'求人の保存形式が新しいため、既存の記録を保護しています。'};
    const day=int(save.day,1),slot=int(rpg.timeSlot,0,4);
    // An old or malformed record is never mutated just by opening the board.
    const record={v:1,next:int(raw?.next,0,Number.MAX_SAFE_INTEGER-8),lastDay:int(raw?.lastDay,0,day),shops:{},booking:null,recent:[]};
    keys.forEach(k=>{
      const entry=raw?.shops?.[k];
      record.shops[k]={hired:entry?.hired===true,attemptDay:int(entry?.attemptDay,0,day),shifts:int(entry?.shifts),
        earnings:int(entry?.earnings,0,1e12)};
    });
    const b=raw?.booking;
    if(obj(b)&&validShop(b.id)&&record.shops[b.id].hired&&Number.isSafeInteger(b.day)&&b.day>0&&b.day<=Math.min(LIMIT,day+1)
      &&shops[b.id].slots.includes(b.slot)&&Number.isSafeInteger(b.n)&&b.n>0&&b.n<=record.next) {
      record.booking={id:b.id,day:b.day,slot:b.slot,n:b.n};
    }
    if(Array.isArray(raw?.recent))record.recent=raw.recent.filter(e=>obj(e)&&validShop(e.id)&&Number.isSafeInteger(e.day)
      &&e.day>0&&e.day<=day&&shops[e.id].slots.includes(e.slot)).slice(0,12).map(e=>({
      id:e.id,day:e.day,slot:e.slot,earned:int(e.earned,0,6000),grade:int(e.grade,0,3)
    }));
    const nowLabel=window.__JUN_TOWN_CLOCK?.read(save)?.label??CLOCK[slot];
    return {core,hub,save,rpg,record,day,slot,nowLabel};
  }
  const isPast=(c,b)=>b&&point(b.day,b.slot)<point(c.day,c.slot);
  function options(c,id) {
    const times=[];
    for(const day of [c.day,c.day+1]) {
      if(day>LIMIT||day===c.record.lastDay)continue;
      for(const slot of shops[id].slots) {
        if(point(day,slot)>=point(c.day,c.slot))times.push({id,day,slot});
      }
    }
    return times.slice(0,3);
  }
  function put(c) {
    const previous=c.rpg[KEY];
    c.rpg[KEY]=c.record;
    if(c.core.persist(false)!==false)return ok(null);
    if(previous===undefined)delete c.rpg[KEY];else c.rpg[KEY]=previous;
    return no('保存先に書き込めません。記録を変更していません。');
  }
  function same(booking,b) {
    return booking?.id===b?.id&&booking?.n===b?.n&&booking?.day===b?.day&&booking?.slot===b?.slot;
  }
  function begin(c,id) {
    const b=c.record.booking,job=shops[id];
    if(!b||b.id!==id||b.day!==c.day||b.slot!==c.slot)return no('予約した時刻に出勤してください。');
    if(c.record.lastDay===c.day)return no('本日の短時間勤務は終了しました。');
    if(Number(c.rpg.hp)<=job.hp)return no('体力が不足しています。先に休んでください。');
    return ok({b,save:c.save,id,steps:createTasks(id,c.day,c.slot)});
  }
  function settle(work,points) {
    const c=context();
    if(!c||c.error||c.save!==work.save||!same(c.record.booking,work.b)||c.day!==work.b.day||c.slot!==work.b.slot
       ||c.record.lastDay===c.day||Number(c.rpg.hp)<=shops[work.id].hp) {
      return no('予約・体力・時刻が変わったため、この勤務は精算できません。');
    }
    const job=shops[work.id],entry=c.record.shops[work.id];
    const score=int(points,0,3),wage=job.pay+score*200;
    // Update booking and payment together before advancing one existing slot.
    // No random events or extra salary entry are added for this local job.
    c.record.booking=null;c.record.lastDay=c.day;
    entry.shifts=int(entry.shifts+1);entry.earnings=int(entry.earnings+wage,0,1e12);
    c.record.recent.unshift({id:work.id,day:c.day,slot:c.slot,earned:wage,grade:score});
    c.record.recent=c.record.recent.slice(0,12);
    c.rpg[KEY]=c.record;
    c.rpg.hp=c.hub.clampHp(c.rpg.hp-job.hp);
    c.save.walletYen+=wage;
    c.hub.addDiary(job.name+'で勤務／確認 '+score+'/3（+'+yen(wage)+'）');
    c.hub.advanceTimeSlot(1,{skipHappening:true});
    return ok({job,score,wage,cash:c.save.walletYen,day:c.save.day,slot:c.rpg.timeSlot,shifts:entry.shifts});
  }

  const SKU={
    rice:{name:'鮭おにぎり',mark:'△',price:160,color:'#dcac86'},
    tea:{name:'無糖茶',mark:'茶',price:138,color:'#93b291'},
    cake:{name:'米粉どら焼き',mark:'○',price:218,color:'#c99469'},
    bento:{name:'温めた弁当',mark:'□',price:530,color:'#cc8a71'},
    water:{name:'冷たい水',mark:'水',price:108,color:'#88b5c1'}
  };
  const carts=[{rice:2,tea:1,cake:1},{bento:1,water:1,rice:1},{rice:1,tea:2,bento:1}];
  const tips=[
    {drink:'ハンドドリップ',spec:'粉16g・湯240ml',first:'B席',side:'バタートースト'},
    {drink:'濃いめのドリップ',spec:'粉18g・湯210ml',first:'A席',side:'はちみつトースト'},
    {drink:'軽めのドリップ',spec:'粉14g・湯260ml',first:'B席',side:'チーズトースト'}
  ];
  function createTasks(id,day,slot) {
    const seed=(day+slot)%3;
    if(id==='corner'){
      const list=carts[seed],total=Object.keys(list).reduce((a,k)=>a+SKU[k].price*list[k],0);
      const tender=1000,change=tender-total;
      const changeAnswers=[change,change+30,Math.max(0,change-18)];
      const order=[1,0,2].map(i=>changeAnswers[(i+seed)%3]);
      return [
        {title:'01　レジに商品を通す',type:'scan',text:'伝票の個数どおり、商品を一つずつスキャンします。',
          list,total,caption:'伝票：'+Object.entries(list).map(([k,n])=>SKU[k].name+' × '+n).join(' ／ '),
          good:'商品・個数・合計が一致しました。',bad:'伝票とスキャンが一致しなかったため、先輩が数量を訂正しました。'},
        {title:'02　釣銭を渡す',type:'choose',text:'お預かり '+yen(tender)+' ／ 伝票の合計 '+yen(total)+'。釣銭を選んでレシートを渡します。',
          answers:order.map(yen),correct:order.indexOf(change),good:'不足なく釣銭を渡せました。',bad:'先輩が釣銭 '+yen(change)+' を確認して渡しました。'},
        {title:'03　袋を分ける',type:'choose',text:'次のお客様は、温めた弁当と冷たい飲み物を別の袋に入れてほしいそうです。',
          answers:['弁当と飲み物を別の袋に入れる','飲み物の上に弁当を重ねて一つの袋へ','温めた弁当だけ渡す'],correct:0,
          good:'温度の違う商品を分けて、向きも確かめました。',bad:'先輩が袋を分け直しました。'}
      ];
    }
    const ticket=tips[seed], other=ticket.first==='A席'?'B席':'A席';
    const recipes=tips.map(x=>x.spec);
    return [
      {title:'01　注文伝票を通す',type:'choose',text:ticket.first+'のお客様から「'+ticket.drink+'と'+ticket.side+'」のご注文です。',
        answers:[other+'：'+ticket.drink+'と'+ticket.side,ticket.first+'：'+ticket.drink+'と'+ticket.side,ticket.first+'：アイスティーと'+ticket.side],
        correct:1,good:'席と注文を一組にして厨房に伝えました。',bad:'先輩が席番号と注文を確認し直しました。'},
      {title:'02　抽出する',type:'choose',text:'店の抽出カード：'+ticket.drink+'は '+ticket.spec+'。カードと同じ計量セットを選びます。',
        answers:recipes,correct:recipes.indexOf(ticket.spec),good:'計量を確認してから蒸らし、ゆっくり抽出しました。',bad:'先輩が計量を調整し直しました。'},
      {title:'03　トレーで順に運ぶ',type:'serve',text:'先にお冷を渡してから、温かいコーヒーと焼きたてのトーストを '+ticket.first+' へ運びます。',
        answers:['お冷','コーヒー','トースト'],correct:[0,1,2],good:'お冷から順に、受け皿と伝票を確認して提供しました。',bad:'先輩が伝票を見直し、出す順番を整えました。'}
    ];
  }

  const node=(type,text,css)=>{
    const n=document.createElement(type);
    if(text!==undefined)n.textContent=text;
    if(css)n.style.cssText=css;
    return n;
  };
  const grid='display:grid;gap:10px;min-width:0;';
  const notes='font-size:13px;line-height:1.55;margin:0;color:#cbd8df;overflow-wrap:anywhere;';
  const heading='margin:0;font-size:17px;line-height:1.3;color:#f7faf0;letter-spacing:.025em;';
  const chip='font-size:11px;font-weight:750;letter-spacing:.09em;border-radius:4px;align-self:flex-start;padding:4px 7px;';
  const panel=(title,detail,accent='#34ab9b')=>{
    const e=node('section',undefined,grid+'padding:14px;border:1px solid #304653;border-top:3px solid '+accent+
      ';border-radius:11px;background:linear-gradient(142deg,#182d35,#122029 75%);box-shadow:inset 0 1px #ffffff10;');
    if(title)e.append(node('h3',title,heading));
    if(detail)e.append(node('p',detail,notes));
    return e;
  };
  function button(text,fn,primary=false,disabled=false,attr) {
    const b=node('button',text,'display:block;min-height:44px;min-width:44px;max-width:100%;padding:8px 10px;'+
      'border-radius:8px;border:1px solid '+(primary?'#7ce0c6':'#5a7180')+';'+
      'background:'+(primary?'#a7e9d7':'#233d49')+';color:'+(primary?'#102524':'#eff4f3')+
      ';text-align:left;line-height:1.32;font-size:14px;font-weight:730;white-space:normal;overflow-wrap:anywhere;');
    b.type='button';b.disabled=disabled;
    if(disabled)b.style.opacity='.48';else b.style.cursor='pointer';
    if(attr)b.dataset.careerAction=attr;
    if(fn)b.addEventListener('click',()=>{if(!b.disabled&&b.isConnected)fn();});
    return b;
  }
  const formGrid=(min=108)=>node('div',undefined,'display:grid;gap:7px;min-width:0;grid-template-columns:repeat(auto-fit,minmax(min(100%,'+min+'px),1fr));');
  const headline=(text)=>node('p',text,notes+'font-weight:760;color:#f8e1ae;');
  function appendEntry(target,{compact=false}={}) {
    if(window.__JUN_CORE?.mode!=='free'||!target?.append||target.querySelector('[data-career-entry]'))return false;
    const e=compact?node('div',undefined,grid):panel('まちの短時間求人','坂道コンビニと波止場喫茶。面談からシフト予約、仕事まで、自由生活専用の窓口です。');
    e.dataset.careerEntry='';
    e.append(button('近所の求人・シフトを開く',openBoard,true,false,'board'));
    target.append(e);
    return true;
  }

  function openBoard() {
    const first=context();
    if(!first)return false;
    window.__JUN_RPG.openSubView('尾道｜まちの短時間求人',(body,refreshMeta)=>{
      let view='board',shop=null,interview=null,work=null,feedback='',result=null,step=0,score=0,selection={};
      const clearEntry=()=>{
        interview=null;work=null;result=null;step=0;score=0;selection={};
      };
      const focus=()=>{
        body.scrollTop=0;
        body.querySelector('[data-career-heading]')?.focus({preventScroll:true});
      };
      const go=(dest,id=shop,message='')=>{
        clearEntry();view=dest;shop=id;feedback=message;render(true);
      };
      // Re-use the normal per-slot transition. Never auto-cross midnight
      // or roll past a same-day message, appointment, or town event.
      function letterCheckpoint(c,through,checkMail=true) {
        const letters=window.__JUN_LETTERS, calendar=window.__JUN_PORT?.calendar;
        if(!letters||typeof calendar!=='function')return false;
        const state=letters.read(c.rpg.portLetters,c.day);
        const now={day:c.day,slot:c.slot,calendar,state}, wx=calendar(c.day)||{};
        return letters.threads.some(person=>{
          const status=letters.phase(person,now);
          if(checkMail&&status==='new'&&person.firstDay===c.day&&person.firstSlot===c.slot)return true;
          if(status!=='invited'||person.closed===wx.weekday)return false;
          const weather=String(wx.weatherKey||'');
          const slots=(['drizzle','rain','thunder'].includes(weather)?person.rain:person.dry).slots;
          return c.slot<through&&slots.includes(c.slot);
        });
      }
      function waitForShift(expected){
        const live=context();
        if(!live||live.error||live.day!==expected.day||!same(live.record.booking,expected)||live.slot>=expected.slot)return;
        if(live.rpg.hp<=0){feedback='先に休息を取ってください。';render(true);return;}
        if(letterCheckpoint(live,expected.slot,false)){
          feedback='いま確認できる地域の便りや待ち合わせがあります。見落とさないよう、まずスマホを確認してください。';
          render(true);return;
        }
        let current=live;
        for(let i=0;i<expected.slot-live.slot;i++){
          const before=current.rpg.diary?.[0], beforeWallet=current.save.walletYen;
          const beforeHp=current.rpg.hp, beforeSanity=current.save.sanity;
          window.__JUN_RPG.advanceTimeSlot(1);
          current=context();
          if(!current||current.error||current.save!==live.save||current.day!==expected.day||
            !same(current.record.booking,expected))return;
          const townEvent=before!==current.rpg.diary?.[0]||beforeWallet!==current.save.walletYen||
            beforeHp!==current.rpg.hp||beforeSanity!==current.save.sanity;
          const modal=document.querySelector('#rpgEventModal.open,#rpgEventModal.show');
          if(townEvent||modal||letterCheckpoint(current,expected.slot)){
            feedback='途中で街の出来事や予定がありました。ここで時間を止めました。';
            refreshMeta();render(true);return;
          }
          if(current.slot===expected.slot)break;
        }
        feedback='勤務の時間です。この画面から出勤できます。';refreshMeta();render(true);
      }
      function render(moveFocus=false) {
        const c=context();
        if(!c)return;
        const top=node('div',undefined,grid+'width:100%;max-width:780px;margin-inline:auto;');
        let title='まちの短時間求人';
        if(view==='job'||view==='interview'||view==='work')title=shops[shop].name;
        if(view==='done')title='勤務の精算';
        const h=node('h2',title,heading+'font-size:20px;');h.tabIndex=-1;h.dataset.careerHeading='';
        const hero=panel();hero.append(node('span','ONOMICHI  /  FREE LIFE',chip+'background:#29474e;color:#dbf4e8;'),h);
        if(!c.error)hero.append(node('p','DAY '+c.day+'　'+c.nowLabel+'／ 体力 '+c.rpg.hp+' ／ 財布 '+yen(c.save.walletYen),notes));
        const status=node('p',feedback,notes+'color:#e8d5ab;');status.setAttribute('role','status');
        status.hidden=!feedback;
        hero.append(status);top.append(hero);
        if(c.error){
          top.append(panel('求人は読み取り専用',c.error));body.replaceChildren(top);if(moveFocus)focus();return;
        }
        const job=shop?shops[shop]:null;
        if(view==='board') {
          const entry=c.record.booking;
          const summary=panel('出勤予定',entry
            ? shops[entry.id].name+' ／ '+shiftText(entry)+(isPast(c,entry)?'（時刻を過ぎました）':'')
            : c.record.lastDay===c.day?'今日は勤務済み。次は明日以降に働けます。':'予約はまだありません。短時間の仕事は1日1回まで。');
          summary.append(node('p','面接センターが閉まったあとは、スマホの「求人」から予約の確認・出勤ができます。',notes));
          if(entry&&!isPast(c,entry))summary.append(button('予約した店を開く',()=>go('job',entry.id),true,false,'reserved'));
          top.append(summary);
          const cards=formGrid(244);
          for(const id of keys) {
            const place=shops[id], p=c.record.shops[id];
            const e=panel(place.name,place.note,place.ink);
            e.append(headline('基本 '+yen(place.pay)+' ＋ 確認手当 最大¥600'),
              node('p',p.hired?rank(p.shifts)+' ｜ 勤務 '+p.shifts+'回・累計 '+yen(p.earnings):'未採用 ｜ 無料の面談から',notes),
              button(place.name+'の求人を見る',()=>go('job',id),true,false,'open-'+id));
            cards.append(e);
          }
          top.append(cards);
          const archive=panel('この窓口での給与明細','月給・ハローズとは別枠です。給与は完了時に財布へ入ります。');
          if(c.record.recent.length){
            const list=node('ul',undefined,'margin:0;padding-left:20px;color:#e2eaec;font-size:13px;line-height:1.5;');
            for(const row of c.record.recent)list.append(node('li',shiftText(row)+'　'+shops[row.id].name+' ＋'+yen(row.earned)+'（確認 '+row.grade+'/3）'));
            archive.append(list);
          }
          top.append(archive);
          if(c.rpg.career==='student'){
            const school=panel('大学との両立','取得単位 '+c.rpg.credits+'。短時間の仕事は1枠（約4時間）を使い、大学の単位や既存給与は変わりません。');
            school.append(button('大学キャンパスへ',()=>document.getElementById('locUniv')?.click(),false,false,'university'));
            top.append(school);
          }
        } else if(view==='job') {
          const p=c.record.shops[shop],b=c.record.booking,due=b?.id===shop&&b.day===c.day&&b.slot===c.slot;
          const card=panel('求人票｜'+job.motif,job.note,job.ink);
          card.append(headline('基本 '+yen(job.pay)+' ＋ 確認手当（0〜¥600）／ 体力 −'+job.hp+' ／ 1枠（約4時間）'),
            node('p','勤務枠：'+job.slots.map(slotText).join('・'),notes));
          if(!p.hired){
            const again=p.attemptDay===c.day;
            card.append(node('p',again?'本日の面談は終了しました。明日もう一度受けられます。':'3問のうち2問で採用。面談では時間・体力・お金を消費しません。',notes),
              button('面談を受ける',()=>{interview={save:c.save,day:c.day,index:0,good:0};view='interview';feedback='';render(true);},true,again,'interview'));
          }else{
            card.append(node('p','採用済み｜'+rank(p.shifts)+'（勤務 '+p.shifts+'回）',notes));
            if(b&&!isPast(c,b)){
              const canWork=due&&c.record.lastDay!==c.day&&Number(c.rpg.hp)>job.hp;
              card.append(headline('予約：'+shops[b.id].name+' ／ '+shiftText(b)),
                node('p',due?(canWork?'この時間枠に出勤できます。':'出勤には体力 '+(job.hp+1)+' 以上が必要です。'):'今 '+c.nowLabel+' ／ 予約 '+shiftText(b)+'。予約は同時に1件です。',notes));
              if(b.id===shop&&b.day===c.day&&b.slot>c.slot){
                card.append(button(CLOCK[b.slot]+' の勤務まで待つ',()=>waitForShift(b),true,false,'wait-shift'));
                card.append(node('p','街の出来事や新しい便り、待ち合わせの時間には一度止まります。',notes));
              }
              if(due)card.append(button('出勤する',()=>{
                const live=context(),started=live&&!live.error?begin(live,shop):no('出勤できません。');
                if(started.ok){work=started.value;view='work';feedback='';step=score=0;selection={};render(true);}
                else{feedback=started.message;render();}
              },true,!canWork,'start'));
              card.append(button('予約を取り消す',()=>{
                const live=context();
                if(!live||live.error||!same(live.record.booking,b))return;
                live.record.booking=null;const saved=put(live);
                feedback=saved.ok?'予約を取り消しました。費用はかかりません。':saved.message;render(true);
              },false,false,'cancel'));
            }else{
              if(b)card.append(node('p','前回の予約は時刻を過ぎています。無断勤務・給与は発生しません。',notes));
              const choices=options(c,shop);
              if(!choices.length)card.append(node('p','現在選べる枠はありません。',notes));
              for(const t of choices)card.append(button(shiftText(t)+' を予約する',()=>{
                const live=context();
                if(!live||live.error||!live.record.shops[t.id].hired||(live.record.booking&&!isPast(live,live.record.booking))
                   ||!options(live,t.id).some(s=>s.slot===t.slot&&s.day===t.day))return;
                live.record.booking={...t,n:++live.record.next};
                const res=put(live);feedback=res.ok?'予約しました。勤務枠になったら、スマホの「求人」でも出勤できます。':res.message;render(true);
              },true,false,'reserve-'+t.day+'-'+t.slot));
            }
          }
          top.append(card,button('求人一覧へ戻る',()=>go('board')));
        } else if(view==='interview') {
          const q=job.quiz[interview.index],card=panel('面談　'+(interview.index+1)+' / '+job.quiz.length,q[0],job.ink);
          card.append(node('p','合格ライン：2問正解。当日の再受験はできません。',notes));
          q[1].forEach((answer,i)=>card.append(button(answer,()=>{
            const live=context();
            if(!live||live.error||live.save!==interview.save||live.day!==interview.day
              ||live.record.shops[shop].hired||live.record.shops[shop].attemptDay===live.day) {
              go('job',shop,'時刻・保存状態が変わったため、面談を終了しました。');return;
            }
            const right=i===q[2];
            interview.good+=+right;interview.index++;
            if(interview.index===job.quiz.length){
              const p=live.record.shops[shop];p.attemptDay=live.day;p.hired=interview.good>=2;
              const saved=put(live), detail='（'+interview.good+' / '+job.quiz.length+'問）';
              go('job',shop,saved.ok?(p.hired?'採用されました '+detail+'。勤務枠を予約できます。':'今回は不採用 '+detail+'。次の日に再応募できます。'):saved.message);
            } else {
              feedback=right?'現場の手順と合っています。':'この店では「'+q[1][q[2]]+'」が手順です。';
              render(true);
            }
          },false,false,'answer-'+i)));
          top.append(card,button('面談を中止する',()=>go('job',shop,'面談を中止しました。記録は残りません。')));
        } else if(view==='work') {
          const task=work.steps[step],card=panel(task.title,task.text,job.ink);
          card.append(node('p','勤務中　'+(step+1)+' / '+work.steps.length+'　｜　確認 '+score+'/3',notes));
          function complete(right){
            score+=+right;feedback=right?task.good:task.bad;
            step++;selection={};
            if(step<work.steps.length)render(true);
            else{
              const done=settle(work,score);
              if(!done.ok){go('job',shop,done.message);return;}
              work=null;result=done.value;view='done';render(true);refreshMeta?.();
            }
          }
          if(task.type==='scan'){
            card.append(headline(task.caption));
            const retail=formGrid(102);
            for(const [id,item] of Object.entries(SKU)){
              const qty=selection[id]||0;
              const add=button(item.mark+'　'+item.name+'　×'+qty+
                ' ／ '+yen(item.price),()=>{selection[id]=Math.min(8,qty+1);render();
                body.querySelector(selection[id]>=8?'[data-career-action="scan-done"]':'[data-career-action="scan-'+id+'"]')?.focus({preventScroll:true});},false,qty>=8,'scan-'+id);
              add.style.borderTopColor=item.color;retail.append(add);
            }
            card.append(retail,headline('レジの合計　'+yen(Object.keys(selection).reduce((sum,k)=>sum+selection[k]*SKU[k].price,0))),
              button('スキャンを取り消して最初から',()=>{selection={};render(true);}),
              button('商品を確定する',()=>complete(Object.keys(SKU).every(k=>(selection[k]||0)===(task.list[k]||0))),true,!Object.keys(selection).length,'scan-done'));
          } else if(task.type==='serve'){
            const tray=selection.tray||[];
            const grid=formGrid(92);
            task.answers.forEach((food,i)=>grid.append(button(food,()=>{
              if(tray.includes(i))return;
              selection.tray=[...tray,i];render();
              body.querySelector(selection.tray.length===3?'[data-career-action="serve-next"]':'[data-career-action^="tray-"]:not(:disabled)')?.focus({preventScroll:true});
            },false,tray.includes(i),'tray-'+i)));
            card.append(grid,headline('トレー：'+(tray.map(i=>task.answers[i]).join(' → ')||'空')),
              button('トレーを組み直す',()=>{selection={};render(true);}),
              button('選んだ順に運ぶ',()=>complete(tray.every((answer,i)=>answer===task.correct[i])),true,tray.length!==3,'serve-next'));
          } else task.answers.forEach((answer,i)=>card.append(button(answer,()=>complete(i===task.correct),false,false,'task-'+i)));
          top.append(card,button('仕事を中止する（給与なし）',()=>go('job',shop,'途中で中止しました。予約と時刻はそのままです。')));
        } else if(view==='done') {
          const d=result,card=panel('お疲れさまでした',d.job.name+' ／ '+rank(d.shifts)+' ／ 確認 '+d.score+' / 3',d.job.ink);
          card.append(headline('給与 ＋'+yen(d.wage)+'（基本 '+yen(d.job.pay)+' ＋ 確認手当 '+yen(d.score*200)+'）'),
            node('p','財布残高 '+yen(d.cash)+' ・ 体力 −'+d.job.hp+' ・ 終了 DAY '+d.day+' '+CLOCK[d.slot],notes),
            button('求人一覧へ戻る',()=>go('board'),true,false,'finished'));
          top.append(card);
        }
        body.replaceChildren(top);
        if(moveFocus)focus();
      }
      render(true);
    });
    return true;
  }
  window.__JUN_CAREER=Object.freeze({appendEntry,openBoard});
})();
