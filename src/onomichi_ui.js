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

  function openPhone() {
    rpg.openSubView('順ちゃんのスマホ', body => {
      const s = core.getSave();
      const port = window.__JUN_PORT;
      const date = port?.calendar?.(s.day);
      const summary = port?.summary?.();
      const slot = s.rpg.timeSlot;
      const main = el('div', 'om-phone');
      const clock = el('header', 'om-watch om-' + slot);
      clock.append(el('small', '', '尾道市　／　DAY ' + s.day + (date ? '（' + date.weekday + '）' : '')),
        el('strong', '', rpg.TIME_SLOTS[slot].label.split(' ').pop()),
        el('span', '', date ? date.season + '　' + date.weather : '坂の上から、尾道水道を望む'));
      const apps = el('div', 'om-apps');
      const app = (id, name, label, click, count) => {
        const key = button('phone' + id + 'Btn', '', click, 'om-app');
        const art = el('span', 'om-app-icon');
        art.append(icon(name, 25));
        key.append(art, el('span', 'om-app-label', label));
        if (count > 0) key.append(el('b', 'om-count', count + '件'));
        apps.append(key);
      };
      if (port?.open) app('Contacts', 'message', 'メッセージ', () => port.open('contacts'), summary?.unread);
      app('Bag', 'bag', '持ち物', () => showBag(main));
      if (window.__JUN_MAP?.open) app('Map', 'map', '地図', () => window.__JUN_MAP.open());
      if (port?.open) {
        app('Store', 'shop', '買い物', () => port.open('store'));
        app('Kitchen', 'kitchen', '台所', () => port.open('kitchen'));
        app('Room', 'home', '部屋', () => port.open('room'));
      }
      app('Finance', 'bank', '返済・金融', () => byId('navFinanceBtn').click());
      app('Diary', 'log', '日記', () => byId('navDiaryBtn').click());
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
    });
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
      locCenter: ['game', 'メダル・音楽・体感ゲーム'], locPachinko: ['hall', 'パチンコ・スロット・台選び'],
      locCasino: ['casino', 'カード・ルーレット'], locBoat: ['port', 'ボートレース'], locHorse: ['flag', 'レース観戦'],
      locHalows: ['shop', 'スーパーで働く'], locUniv: ['school', '講義・友人・レポート'],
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
  window.__JUN_UI = { focusOpening, showDiary, syncSound, syncDrawer, drawerOpen, drawerClosed };
  setupNavigation();
})();
