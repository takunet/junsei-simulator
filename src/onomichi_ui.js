/* Onomichi pocket guide. Presentation only: all transactions stay with their owning screens. */
(() => {
  'use strict';
  const core = window.__JUN_CORE;
  const rpg = window.__JUN_RPG;
  const byId = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const paths = {
    port: 'M2 20q2 2 5 0t5 0 5 0 5 0M4 16l-2-5h20l-3 5M5 11l2-5h10l2 5M12 6V2l4 1.5M10 8.5h4M9 14h6',
    home: 'M2 11L12 3l10 8m-17-2v12h5v-7h4v7h5V9',
    shop: 'M3 4h18l1 6a3.4 3.4 0 0 1-6.7 0 3.3 3.3 0 0 1-6.6 0A3.4 3.4 0 0 1 2 10ZM4 13v8h16v-8M10 21v-5h4v5',
    handset: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 5h4m-3 14h2',
    message: 'M7 4h10a5 5 0 0 1 5 5v4a5 5 0 0 1-5 5h-6l-6 4v-4q-3-1-3-5V9a5 5 0 0 1 5-5ZM7 10h10m-10 4h6',
    bag: 'M5 8h14l2 13H3ZM9 10V6a3 3 0 1 1 6 0v4m-6 4q3 3 6 0',
    kitchen: 'M4 10h16v6q0 4-4 4H8q-4 0-4-4ZM2 10h20M7 6l1-3m3 3 1-3m3 3 1-3M2 13h2m16 0h2',
    map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16M15 5v16',
    bank: 'M2 9l10-6 10 6H2Zm4 3v6m6-6v6m6-6v6M3 21h18',
    log: 'M6 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M8 3v18M11 8h6M11 12h4',
    save: 'M4 3h12l5 5v13H3V3ZM8 3v6h7V3m-8 18v-8h10v8',
    sliders: 'M3 6h4m5 0h9M3 12h10m5 0h3M3 18h3m5 0h10M7 4h5v4H7ZM13 10h5v4h-5ZM6 16h5v4H6Z',
    casino: 'M12 2l9 10-9 10-9-10Zm0 6 3 4-3 4-3-4Z',
    game: 'M6 7h12q2 0 3 4l1 7q-1 4-4 1l-3-3H9l-3 3q-3 3-4-1l1-7q1-4 3-4ZM5 12h5M7.5 9.5v5M15 13h.1m2.9-3h.1M12 7V3h4',
    hall: 'M4 4h16v16H4ZM4 9h16M7 13l2 3h6l2-3M12 13v2',
    flag: 'M5 22V3c5-3 9 3 15 0v10c-6 3-10-3-15 0',
    school: 'M2 8l10-5 10 5-10 5ZM6 11v6q6 4 12 0v-6m4-3v8',
    job: 'M3 7h18v13H3Zm5 0V4h8v3M3 11q9 4 18 0m-9 1v3',
    shield: 'M12 2l8 3v6q0 6-8 11-8-5-8-11V5ZM9 11l2 2 4-4',
    mute: 'M3 9h4l6-5v16l-6-5H3ZM17 10l5 5m-5 0 5-5',
    volume: 'M3 9h4l6-5v16l-6-5H3ZM16 9q3 3 0 6m3-9q6 6 0 12',
    menu: 'M4 6h16M4 12h16M4 18h16',
    weather: 'M6 16h12a3 3 0 0 0 .7-6 5 5 0 0 0-9.4-2.3A4 4 0 1 0 6 16M8 19l-1 3m6-3-1 3m6-3-1 3',
    calendar: 'M3 6h18v15H3ZM3 10h18M7 3v6m10-6v6M7 14h3m4 0h3m-10 4h3',
    photo: 'M3 7h4l2-3h6l2 3h4v13H3Zm9 3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7Z',
    ledger: 'M4 4h16v17H4Zm4 4h8m-8 4h8m-8 5h3m3 0h2',
    lock: 'M6 10h12v11H6Zm2 0V7a4 4 0 1 1 8 0v3m-4 5v2',
  };
  function icon(name, size = 22) {
    // Only local, authored geometry goes into the SVG.
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'om-symbol');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', paths[name]);
    svg.append(path);
    return svg;
  }
  const button = (id, label, click, cls) => {
    const b = el('button', cls, label);
    b.id = id;
    b.type = 'button';
    b.addEventListener('click', click);
    return b;
  };
  const money = n => '¥' + Number(n || 0).toLocaleString('ja-JP');
  function statement(pairs) {
    const list = el('dl', 'om-statement');
    for (const [label, value] of pairs) list.append(el('dt', '', label), el('dd', '', value));
    return list;
  }

  function showBag(main) {
    const s = core.getSave();
    const r = s.rpg;
    const prizes = s.heldPrizes || {};
    const basket = r.onomichi?.basket || [];
    const fish = ['アジ', 'シロギス', 'カサゴ', 'メバル', 'アナゴ', 'マダイ'];
    const summary = window.__JUN_PORT?.summary?.();
    const panel = el('section', 'om-inventory');
    const back = button('phoneHomeBtn', '← スマホに戻る', () => {
      panel.remove();
      main.hidden = false;
      byId('phoneBagBtn').focus();
    }, 'om-back');
    panel.append(back, el('h2', '', '持ち物'));
    const goods = [['ティッシュ', r.tissues + ' 箱'], ['魚かご', basket.length + ' / 6 匹']];
    if (summary) goods.push(['冷蔵庫の食材', summary.stock + ' / 12 個']);
    if (r.momFoodDays > 0) goods.push(['実家の仕送り', '食費無料 あと' + r.momFoodDays + '日']);
    panel.append(statement(goods));
    const ferry = window.__JUN_FERRY;
    if (core.mode==='free' && ferry?.hasSoda(s)) {
      const drink = button('phoneSodaDrink','島レモンのソーダを飲む',async()=>{
        if(drink.disabled)return;
        drink.disabled=true;
        const result=await ferry.settleSoda(core,'bag',()=>panel.isConnected);
        if(result.ok)core.syncAll();
        if(!panel.isConnected)return;
        note.textContent=result.ok?'ソーダを飲みました。HP＋'+result.recovered+'。':result.reason;
        if(result.ok){drink.hidden=true;back.focus();}
        else drink.disabled=false;
      },'om-back');
      const note=el('p','','持ち物に1本 ・ 飲むとHP最大＋'+ferry.SODA.hp);
      note.setAttribute('role','status');
      panel.append(drink,note);
    }
    panel.append(el('p', '', basket.length ? '釣った魚：' + basket.map(i => fish[i]).join('、') : '渡船乗り場で釣った魚を、自宅で料理できる。'));
    panel.append(el('h3', '', '遊技の残高'), statement([
      ['メダル', r.medals == null ? '未利用' : r.medals.toLocaleString() + ' 枚'],
      ['持ち玉', Number(s.balls || 0).toLocaleString() + ' 発'], ['サンド残高', money(s.sandCreditYen)],
      ['大景品（5,000円）', (prizes.gold5000 || 0) + ' 個'], ['中景品（1,000円）', (prizes.silver1000 || 0) + ' 個'], ['小景品（200円）', (prizes.bronze200 || 0) + ' 個']
    ]));
    main.hidden = true;
    main.after(panel);
    back.focus();
  }

  function annualMonth(target, model, day, tagsFor) {
    const now=model.date(day);
    let monthKey=(now.year-1)*12+now.month-1;
    const shell=el('section','om-pocket-card om-annual-month');
    const nav=el('div','');
    Object.assign(nav.style,{display:'flex',gap:'.4rem',margin:'.55rem 0',flexWrap:'wrap'});
    const head=el('h3','','');
    head.setAttribute('aria-live','polite');
    const grid=el('table','');
    Object.assign(grid.style,{width:'100%',tableLayout:'fixed',borderSpacing:'2px',textAlign:'center',fontVariantNumeric:'tabular-nums'});
    const marks=el('small','','季＝季節の一景 ／ ・＝予定あり');
    marks.style.display='block';
    const prev=button('phoneCalendarPrev','← 前月',()=>{if(monthKey>0){monthKey--; paint()}},'om-back');
    const next=button('phoneCalendarNext','次月 →',()=>{monthKey++;paint()},'om-back');
    const today=button('phoneCalendarToday','今月',()=>{
      monthKey=(now.year-1)*12+now.month-1;paint();
    },'om-back');
    nav.append(prev,next,today);
    shell.append(head,nav,grid,marks);
    target.append(shell);
    function paint() {
      const year=Math.floor(monthKey/12)+1, month=monthKey%12+1;
      const first=model.monthStart(year,month);
      if (first===null) return;
      const start=model.date(first);
      const days=model.daysInMonth[month-1];
      shell.dataset.calendarMonth=month;
      shell.dataset.calendarYear=year;
      head.textContent=year+'年目 '+month+'月';
      grid.setAttribute('aria-label',head.textContent);
      prev.disabled=monthKey===0;
      next.disabled=first>=100000000;
      const headRow=el('tr','');
      for (const weekday of '月火水木金土日') {
        const th=el('th','',weekday);
        th.scope='col';headRow.append(th);
      }
      const tbody=el('tbody','');
      for (let pos=0;pos<start.weekdayIndex+days; ) {
        const row=el('tr','');
        for (let week=0;week<7;week++,pos++) {
          const cell=el('td','');
          const n=pos-start.weekdayIndex+1;
          if (n>=1 && n<=days) {
            const index=first+n-1, selected=index===day;
            const event=model.event(index);
            const tags=tagsFor(index);
            cell.dataset.day=index;
            cell.textContent=String(n)+(event?' 季':tags.length?' ・':'');
            cell.setAttribute('title',[model.date(index).label,event?.title,...tags].filter(Boolean).join(' ／ '));
            Object.assign(cell.style,{padding:'3px 0',fontSize:'11px',lineHeight:'1.35',background:selected?'#226575':'#14243a',borderRadius:'4px'});
            if (selected) cell.setAttribute('aria-current','date');
          }
          row.append(cell);
        }
        tbody.append(row);
      }
      const thead=el('thead','');
      thead.append(headRow);
      grid.replaceChildren(thead,tbody);
    }
    paint();
  }

  function openPhone(options) {
    const calendarReturn=typeof options?.returnTo==='function' ? options.returnTo : null;
    const calendarBack=options?.backLabel || '← 大学の時間割へ';
    rpg.openSubView('順ちゃんのスマホ', body => {
      const s = core.getSave();
      const port = window.__JUN_PORT;
      const date = port?.calendar?.(s.day);
      const annual=core.mode==='free'?window.__JUN_LIFE_CALENDAR:null;
      const summary = port?.summary?.();
      const slot = s.rpg.timeSlot;
      const main = el('div', 'om-phone');
      main.dataset.wallpaper = ['bay','dusk','night'].includes(s.rpg.phoneWallpaper) ? s.rpg.phoneWallpaper : 'bay';
      const clock = el('header', 'om-watch om-' + slot);
      const townClock=core.mode==='free'?window.__JUN_TOWN_CLOCK?.read(s):null;
      clock.append(el('small', '', '尾道市　／　'+(date?.date ? date.date.label : 'DAY '+s.day+(date?'（'+date.weekday+'）':''))),
        el('strong', '', townClock?.label??rpg.TIME_SLOTS[slot].label.split(' ').pop()),
        el('span', '', date ? date.season+'　'+(date.weatherLabel || date.weather) : '坂の上から、尾道水道を望む'));
      const apps = el('div', 'om-apps');
      const app = (id, name, label, click, count) => {
        const key = button('phone' + id + 'Btn', '', click, 'om-app');
        const art = el('span', 'om-app-icon');
        art.append(icon(name, 25));
        key.append(art, el('span', 'om-app-label', label));
        if (count > 0) key.append(el('b', 'om-count', count + '件'));
        apps.append(key);
      };
      if (port?.open) app('Contacts', 'message', 'メッセージ', () => port.open('contacts'), (summary?.unread||0)+(summary?.letterUnread||0));
      app('Bag', 'bag', '持ち物', () => showBag(main));
      if (window.__JUN_MAP?.open) app('Map', 'map', '地図', () => window.__JUN_MAP.open());
      if (port?.open) {
        app('Store', 'shop', '買い物', () => port.open('store'));
        app('Kitchen', 'kitchen', '台所', () => port.open('kitchen'));
        app('Room', 'home', '部屋', () => port.open('room'));
      }
      if (core.mode==='free' && window.__JUN_HOUSING?.open) {
        app('Housing','home','住まい',()=>window.__JUN_HOUSING.open());
      }
      app('Finance', 'bank', '返済・金融', () => byId('navFinanceBtn').click());
      if(core.mode==='free'&&rpg.canOpenJunTrade?.())app('JunTrade','bank','JUN TRADE',()=>rpg.openJunTrade(()=>openPhone(options),'← スマホに戻る'));
      app('Diary', 'log', '日記', () => byId('navDiaryBtn').click());
      function panel(trigger, title, fill) {
        const detail = el('section','om-pocket-sheet');
        const back = button('pocketBack',calendarReturn?calendarBack:'← スマホに戻る',()=>{
          if(calendarReturn){calendarReturn();return;}
          detail.remove();main.hidden=false;byId(trigger)?.focus();
        },'om-back');
        detail.append(back,el('h2','',title));
        fill(detail);
        main.hidden=true;
        main.after(detail);
        byId('subViewBody').scrollTop=0;
        back.focus();
      }
      const fact = (host, heading, text) => {
        const card = el('div','om-pocket-card');
        card.append(el('h3','',heading),el('p','',text));host.append(card);
        return card;
      };
      const launch = id => {
        // An explicit trip still uses the original destination action, not the contextual return.
        rpg.closeSubView(!calendarReturn);
        setTimeout(() => byId(id)?.click(), 35);
      };
      const dayTags=day=>{
        const tags=[];
        if(day>1 && (day-1)%7===0)tags.push('家賃');
        if(day>1 && (day-1)%15===0)tags.push('給料日');
        if(day%10===7)tags.push('パーラー特定日');
        if(core.mode!=='free' && day===60)tags.push('返済期限');
        return tags;
      };
      const openCalendar=()=>panel('phoneCalendarBtn','尾道の予定表',detail=>{
        const campus=window.__JUN_CAMPUS;
        const enrollment=core.mode==='free' ? campus?.status(s) : null;
        if(enrollment?.mode==='active'){
          const tomorrow=enrollment.day+1;
          const dateLabel=annual?.date(tomorrow)?.label || 'DAY '+tomorrow;
          const lessons=campus.schedule(tomorrow).filter(row=>row.courseId);
          const agenda=fact(detail,'明日の大学 ｜ '+dateLabel,'');
          agenda.id='phoneCampusTomorrow';
          agenda.dataset.campusDay=String(tomorrow);
          const description=agenda.querySelector('p');
          if(lessons.length){
            description.textContent='時限と教室を確認できます。';
            const list=el('ul','');
            for(const row of lessons){
              const period=row.slot+1+'限 '+row.time;
              const item=el('li','');item.dataset.course=row.courseId;
              item.append(el('strong','',period+'　'),el('span','',row.title+' ｜ '+row.room));
              list.append(item);
            }
            agenda.append(list);
          }else description.textContent='明日は時間割に載っている講義がありません。';
          if(!calendarReturn||options?.allowRoute){
            const directions=button('phoneCampusRouteBtn','移動メニューへ',()=>launch('navWarpBtn'),'om-back');
            directions.style.minHeight='44px';
            agenda.append(directions);
          }
        }
        if(annual) annualMonth(detail,annual,s.day,dayTags);
        const rows=[];
        for(let offset=0;offset<8;offset++){
          const day=s.day+offset, d=port?.calendar?.(day);
          const tags=dayTags(day);
          const seasonEvent=d?.event;
          if(d?.date?.holiday)tags.unshift(d.date.holiday);
          if(seasonEvent)tags.push(seasonEvent.title);
          const label=d?.date ? d.date.shortLabel+' · DAY '+day : 'DAY '+day+(d?'・'+d.weekday+'曜':'');
          rows.push([(offset===0?'今日 · ':'')+label,tags.join(' ／ ')||'予定なし']);
        }
        if(annual)detail.append(el('h3','','これから8日間'));
        detail.append(statement(rows));
        if(date?.event) {
          const event=date.event;
          const card=fact(detail,'季節の一景｜'+event.title,
            event.description+' 見ごろ '+event.slots.map(i=>rpg.TIME_SLOTS[i].label.split(' ').pop()).join('・'));
          card.append(button('phoneCalendarVisitBtn',event.locId==='locQuay'?'尾道駅前・海岸通りへ':'自宅の窓辺へ',()=>launch(event.locId),'om-back'));
        }
      });
      app('Calendar','calendar','予定',openCalendar);
      app('Weather','weather','天気',()=>panel('phoneWeatherBtn','尾道の天気予報',detail=>{
        if(annual) {
          detail.append(el('p','','ゲーム内の日別予報です。同じ日の天気は時刻や再開で変わりません。'));
          for(const [offset,d] of annual.forecast(s.day,4).entries()){
            const card=fact(detail,(offset===0?'今日 · ':'')+d.date.shortLabel+'　'+d.weather.label,
              d.date.season+'　'+d.weather.description);
            card.dataset.forecastDay=d.day;
            card.dataset.weatherId=d.weather.id;
          }
          return;
        }
        for(let offset=0;offset<4;offset++){
          const d=port?.calendar?.(s.day+offset);
          fact(detail,offset===0?'今日':'DAY '+(s.day+offset),
            d ? d.season+'・'+d.weekday+'曜日　'+d.weather : '予報はありません');
        }
      }));
      app('Ledger','ledger','家計簿',()=>panel('phoneLedgerBtn','財布の入出金',detail=>{
        const journal=Array.isArray(s.cashLedger)?s.cashLedger.slice(-24):[];
        const since=journal.filter(row=>row.day>=s.day-6);
        const income=since.reduce((sum,row)=>sum+Math.max(0,row.delta),0);
        const expense=since.reduce((sum,row)=>sum-Math.min(0,row.delta),0);
        detail.append(statement([['現在の財布',money(s.walletYen)],['直近7日：入金',money(income)],['直近7日：出金',money(expense)]]));
        if(core.mode==='free'){
          const source=window.__JUN_LEDGER_READ?.livingOutlook, housing=window.__JUN_HOUSING;
          const choices={basket:false,arrears:false};
          const preview=()=>{
            const current=core.getSave();
            return source?.(current,housing?.current(current),housing?.dueDay(current.day),port?.catalog?.(),choices);
          };
          if(preview()){
            const sheet=el('details','om-pocket-card');
            sheet.id='pocketLivingOutlook';
            const summary=el('summary','om-back','くらしの見通し');
            summary.style.minHeight='44px';
            const text=el('p','','今の財布から、選んだ分を引く試算です。積立・給料・他の出費は含めません。支払い・予約・時刻の変更は起きません。');
            const rows=el('div','');rows.id='livingOutlookRows';
            const outcome=el('p','');outcome.id='livingOutlookResult';outcome.role='status';
            const controls=el('fieldset','');controls.style.cssText='min-width:0;border:0;padding:0;margin:0';
            controls.append(el('legend','','見積もりに足す'));
            const appendOption=(key,id)=>{
              const label=el('label','om-back');
              label.style.display='flex';label.style.alignItems='center';label.style.gap='.45em';label.style.minHeight='44px';
              const option=el('input','');option.type='checkbox';option.id=id;
              const description=el('span','');
              label.append(option,description);
              option.addEventListener('change',()=>{choices[key]=option.checked;refresh()});
              controls.append(label);
              return {label,description,option};
            };
            const food=appendOption('basket','livingOutlookFood'), past=appendOption('arrears','livingOutlookPast');
            const refresh=()=>{
              const plan=preview();
              if(!plan){
                rows.replaceChildren();food.option.disabled=past.option.disabled=true;
                outcome.textContent='現在の家計を読み取れません。';return;
              }
              const bill=plan.kind==='sale'?'維持費':'家賃';
              food.label.style.display=plan.basket===null?'none':'flex';
              food.option.disabled=plan.basket===null;
              past.option.disabled=plan.arrears===0;
              food.description.textContent='店頭のご飯（1膳）とたまご（2個） '+money(plan.basket);
              past.description.textContent='家賃滞納分 '+money(plan.arrears);
              rows.replaceChildren(statement([['DAY '+plan.due+' 朝の'+bill,money(plan.weekly)],
                ['この試算の合計',money(plan.total)]]));
              outcome.textContent=plan.balance<0?'今の財布では '+money(-plan.balance)+' 足りません。':
                '今の財布から '+money(plan.balance)+' 残る見込みです。';
            };
            sheet.addEventListener('toggle',()=>{if(sheet.open)refresh()});
            sheet.append(summary,text,rows,outcome,controls,
              el('p','','ゲーム内の選択肢：スマホの「台所」で手持ちの食材、「求人」で仕事を確認できます。家族に相談する場面は「ワンタッチ移動 → 実家へ帰省」にあります。'));
            refresh();detail.append(sheet);
          }
          const dawn=window.__JUN_LEDGER_READ?.latestDawn(s.rpg?.diary,s.day);
          if(dawn){
            const note=fact(detail,'直近の朝の内訳｜DAY '+dawn.day,'起床時に記録された内訳です。下の合計に足し直す必要はありません。');
            const lines=el('ul','om-ledger-dawn-list');
            lines.id='pocketLedgerDawn';
            for(const item of dawn.items)lines.append(el('li','',item));
            note.append(lines);
          }
        }
        fact(detail,'決済履歴','保存に反映された財布の増減。複数の操作が1件にまとまる場合があります。');
        detail.append(statement(journal.slice().reverse().map(row=>['DAY '+row.day+' · 残高 '+money(row.balance),
          (row.delta>=0?'+':'−')+money(Math.abs(row.delta))])));
      }));
      app('Jobs','job','求人',()=>panel('phoneJobsBtn','近所の仕事',detail=>{
        if (window.__JUN_CORE?.mode==='free') window.__JUN_CAREER?.appendEntry(detail,{compact:true});
        const shop=fact(detail,'ハローズ','店内でシフトを選び、品出しやレジなどの仕事へ。');
        shop.append(button('pocketJobMarket','ハローズへ移動',()=>launch('locHalows'),'om-back'));
        const desk=fact(detail,'面接センター','働き方を変えたいときは、面接センターで応募条件を確認できます。');
        desk.append(button('pocketJobInterview','面接センターへ移動',()=>launch('locCareer'),'om-back'));
      }));
      app('Photos','photo','写真',()=>panel('phonePhotosBtn','尾道の写真帖',detail=>{
        detail.append(el('p','','街で撮った写真を6枚まで保存します。実際のカメラは使いません。'));
        const images=Array.isArray(s.rpg.townPhotos)?s.rpg.townPhotos.slice(-6).reverse():[];
        for(const item of images){
          if(typeof item?.image!=='string'||item.image.length>60000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(item.image))continue;
          const fig=el('figure','om-pocket-photo');
          const pic=el('img','');pic.src=item.image;pic.alt='街で撮影した写真';
          fig.append(pic,el('figcaption','',String(item.caption||'尾道').slice(0,64)));
          detail.append(fig);
        }
        detail.append(button('pocketSnapTown','街に戻って撮影',async()=>{
          rpg.closeSubView();
          const camera=window.__JUN_3D?.takeTownPhoto;
          const image=await camera?.();
          if(!image||image.length>60000){rpg.showToast?.('街の3D画面から撮影できます。');return;}
          const save=core.getSave();
          if(!Array.isArray(save.rpg.townPhotos))save.rpg.townPhotos=[];
          save.rpg.townPhotos.push({image,caption:'尾道 · DAY '+save.day+' · '+rpg.TIME_SLOTS[save.rpg.timeSlot].label});
          save.rpg.townPhotos=save.rpg.townPhotos.slice(-6);
          core.persist(true);
          rpg.showToast?.('写真帖に追加しました。');
        },'om-back'));
      }));
      app('Lock','lock','ロック',()=>panel('phoneLockBtn','ロック画面',detail=>{
        detail.classList.add('om-pocket-lock');
        detail.insertBefore(clock.cloneNode(true),detail.children[2]||null);
        const themes=[['bay','海辺'],['dusk','薄暮'],['night','夜の街']];
        const controls=el('div','om-pocket-themes');
        for (const [mode,name] of themes) {
          const key=button('pocketTheme-'+mode,name,()=>{
            s.rpg.phoneWallpaper=mode;
            main.dataset.wallpaper=mode;
            detail.dataset.wallpaper=mode;
            for(const b of controls.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===key));
            core.persist(false);
          },'om-back');
          key.setAttribute('aria-pressed',String((s.rpg.phoneWallpaper||'bay')===mode));
          controls.append(key);
        }
        detail.dataset.wallpaper=main.dataset.wallpaper||'bay';
        detail.append(controls);
      }));
      // Close the phone before the system sheet, including when exporting the standalone HTML.
      const sheet = tab => {
        rpg.closeSubView();
        core.openDrawer(tab);
      };
      app('Settings', 'sliders', '設定・音', () => sheet('custom'));
      app('Save', 'save', 'セーブ', () => sheet('codex'));
      const notices = el('section', 'om-notices');
      const dates = el('p', 'om-dates');
      for (const detail of byId('debtGoalSub').textContent.replace(/🚨|🍱/g, '').split('｜')) dates.append(el('span', '', detail.trim()));
      notices.append(el('h3', '', '今後の予定'), dates);
      if (summary) notices.append(el('h3', '', '今日の調子'), el('p', '', '体調：' + summary.fatigue + '　食事：' + summary.hunger + '　部屋：' + summary.cleanliness));
      notices.append(el('h3', '', 'ひとこと'), el('p', '', byId('nextActionHint').textContent.replace(/^💡\s*/, '')));
      main.append(clock, apps, notices);
      body.append(main);
      if(calendarReturn)openCalendar();
    },null,calendarReturn?{returnTo:calendarReturn,backLabel:calendarBack}:null);
  }

  function showDiary(body, gallery) {
    const [profile, endings, log] = body.querySelectorAll(':scope > .mg-card');
    if (!profile || !endings || !log) return;
    const menu = el('div', 'om-pages');
    menu.role = 'group';
    menu.setAttribute('aria-label', '日記のページ');
    const pages = [[log, '生活ログ', 'log'], [profile, '成績・収支', 'profile'], [endings, '結末図鑑', 'endings']];
    const select = page => {
      for (const [card, , id] of pages) {
        card.hidden = card !== page;
        byId('diary-' + id).setAttribute('aria-pressed', String(!card.hidden));
      }
      body.scrollTop = 0;
    };
    for (const [card, label, id] of pages) {
      card.classList.add('om-journal', 'om-' + id);
      card.id = 'journal-' + id;
      const b = button('diary-' + id, label, () => select(card));
      b.setAttribute('aria-controls', card.id);
      menu.append(b);
    }
    if (!log.lastElementChild.childElementCount) log.lastElementChild.append(el('p', '', 'まだ記録はありません。街に出て、最初の一日を始めよう。'));
    body.prepend(menu);
    select(gallery ? endings : log);
  }

  function syncSound() {
    const sound = byId('rpgSoundBtn');
    const on = Boolean(core.getSave().settings.sound);
    sound.setAttribute('aria-pressed', String(on));
    sound.replaceChildren(icon(on ? 'volume' : 'mute'));
  }

  const drawer = byId('drawerBackdrop');
  let lastDrawerTab, returnTo;
  const tabNames = { data: '遊技記録', finance: '換金・金融', custom: '設定・音', codex: '保存・図鑑' };
  function syncDrawer(tab) {
    const body = byId('drawerBody');
    if (tab !== lastDrawerTab) body.scrollTop = 0;
    lastDrawerTab = tab;
    byId('drawerTitle').textContent = ({data: 'ホールデータ', finance: '換金・金融窓口', custom: '設定とサウンド', codex: 'セーブと図鑑'})[tab];
    drawer.querySelectorAll('.dtab').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
    if (!drawer.contains(document.activeElement)) drawer.querySelector('.dtab.active')?.focus({preventScroll:true});
    const control = body.contains(document.activeElement) ? document.activeElement.id : null;
    // A settings adjustment redraws its group. Restore the same control after that redraw.
    queueMicrotask(() => {
      if (!drawer.classList.contains('open')) return;
      body.querySelectorAll('.settings-group .seg-btn').forEach(b => b.setAttribute('aria-pressed', String(b.classList.contains('active'))));
      if (document.activeElement === document.body) {
        const target = control && byId(control);
        (target && !target.disabled ? target : drawer.querySelector('.dtab.active'))?.focus({preventScroll:true});
      }
    });
  }
  function drawerOpen() {
    returnTo = document.activeElement;
    if (byId('hamburgerBackdrop').contains(returnTo)) returnTo = byId('hamburgerOpenBtn');
    lastDrawerTab = null;
  }
  function drawerClosed() {
    syncSound();
    if (returnTo?.isConnected) returnTo.focus({preventScroll:true});
    returnTo = null;
  }
  function containFocus(box, event) {
    if (event.key !== 'Tab') return;
    const choices = [...box.querySelectorAll('button:not([disabled]),textarea,input:not([disabled]),select,summary,a[href],[tabindex="0"]')].filter(b => b.getClientRects().length);
    const first = choices[0], last = choices.at(-1);
    if (!first) return;
    if (event.shiftKey && (document.activeElement === first || !choices.includes(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  function focusOpening(box) {
    const clock = box.querySelector('#wakeupRoomCanvas');
    if (clock) clock.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) clock.click();
      }
    };
    const first = clock || box.querySelector('#cancelResetBtn');
    byId('rpgEventModal').setAttribute('aria-label', box.querySelector('.rpg-ev-title')?.textContent || 'お知らせ');
    first?.focus({preventScroll:true});
  }
  function setupNavigation() {
    const badge = byId('rpgDayBadge');
    const shell = byId('rpgShell');
    badge.role = 'button';
    badge.tabIndex = 0;
    badge.title = '能力と順ちゃんのひとことを表示・非表示';
    badge.setAttribute('aria-expanded', 'false');
    badge.setAttribute('aria-controls', 'omStats omSpeech');
    shell.querySelector('.rpg-bars-row').id = 'omStats';
    shell.querySelector('.town-float-speech').id = 'omSpeech';
    shell.classList.remove('om-expanded');
    badge.onclick = () => badge.setAttribute('aria-expanded', String(shell.classList.toggle('om-expanded')));
    badge.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) badge.click(); }
    };
    shell.querySelector('.rpg-bottom-nav').setAttribute('aria-label', '街のメニュー');
    const phone = byId('navPhoneBtn') || el('button', 'rpg-nav-btn');
    phone.id = 'navPhoneBtn';
    phone.type = 'button';
    phone.onclick = openPhone;
    phone.replaceChildren(icon('handset'), el('span', '', 'スマホ'));
    byId('navFinanceBtn').before(phone);
    byId('navWarpBtn').querySelector('span').textContent = '移動';
    byId('navWarpBtn').setAttribute('aria-label', '移動・ワンタッチ移動');
    byId('navDiaryBtn').querySelector('span').textContent = '日記';
    byId('navFinanceBtn').querySelector('span').textContent = '返済・金融';
    byId('navSaveBtn').textContent = '設定・保存';
    byId('hamburgerOpenBtn').replaceChildren(icon('menu'));
    byId('rpgSoundBtn').addEventListener('click', syncSound);
    syncSound();
    const credit = document.querySelector('#titleScreen .opening-credit div');
    if (!credit.querySelector('svg')) credit.prepend(icon('port', 27));
    const destinations = {
      locQuay: ['port', '海釣り・三毛猫のミカン・釣り手帳'], locHome: ['home', '着替え・料理・休息'],
      locCenter: ['game', 'メダル・音楽・体感ゲーム'], locPachinko: ['hall', '実店舗とは無関係のゲーム内施設です。'],
      locCasino: ['casino', 'カード・ルーレット'], locBoat: ['port', 'ボートレース'], locHorse: ['flag', 'レース観戦'],
      locHalows: ['shop', '食料品・日用品・アルバイト'], locUniv: ['school', '講義・友人・レポート'],
      locCareer: ['job', '面接・進路相談'], locKoban: ['shield', '前科・出禁の確認']
    };
    for (const [id, [art, desc]] of Object.entries(destinations)) {
      const card = byId(id);
      card.querySelector('.loc-desc').textContent = desc;
      card.querySelector('.loc-ico').replaceChildren(icon(art));
    }
    const ham = byId('hamburgerBackdrop');
    let origin;
    for (const id of ['navWarpBtn', 'hamburgerOpenBtn']) byId(id).addEventListener('click', e => { origin = e.currentTarget; });
    ham.addEventListener('click', e => {
      if (e.target === ham || e.target.closest('#hamburgerCloseBtn')) origin?.focus({preventScroll:true});
    });
    for (const box of [ham, byId('titleScreen'), byId('rpgEventModal'), drawer]) {
      box.addEventListener('keydown', e => {
        containFocus(box, e);
        if (box.id === 'rpgEventModal' && e.key === 'Escape') byId('cancelResetBtn')?.click();
        if (box === drawer && e.key === 'Escape') { e.preventDefault(); byId('drawerCloseBtn').click(); }
        // Do not let cabinet or map shortcuts also activate an underlying control.
        if (box !== ham || e.key !== 'Escape' && e.code !== 'KeyM') e.stopPropagation();
      });
    }
    shell.addEventListener('keydown', e => {
      if (e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) e.stopPropagation();
    });
    byId('rpgSubView').addEventListener('keydown', e => {
      if (e.key === 'Tab' && byId('subViewBody').querySelector('.om-phone,.om-pages,#repayAllBtn,.port-days,.onomichi-map')) containFocus(byId('rpgSubView'), e);
    });
    drawer.querySelector('.drawer').setAttribute('aria-labelledby', 'drawerTitle');
    drawer.querySelectorAll('.dtab').forEach(b => { b.textContent = tabNames[b.dataset.tab]; });
  }
  window.__JUN_UI = { focusOpening, showDiary, syncSound, syncDrawer, drawerOpen, drawerClosed,
    openCampusCalendar:(returnTo,backLabel,allowRoute=false)=>openPhone({returnTo,backLabel,allowRoute}) };
  setupNavigation();
})();
