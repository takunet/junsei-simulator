// Offline browser QA: real title -> phone / town -> homes / furniture / foods.
// Test-only initial saves are written inside a fresh Playwright context.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const origin='http://localhost/';
const html=path.resolve(process.env.HOME_HTML||path.join(__dirname,'../index.html'));
const baseline=process.env.HOME_BASELINE;
const width=Number(process.env.HOME_WIDTH||360);
const shots=process.env.HOME_SHOTS;
const cases=(process.env.HOME_CASES||'housing,furniture,recipes,story').split(',');
const key='junchan_gamble_rpg_v7';
const freeKey=key+'::free_life_v1';
const baseStock=[1,1,1,2];
const oldDebt={version:5,day:7,walletYen:125000,junDebt:713000,balls:30,
  rpg:{career:'student',credits:52,timeSlot:0,hp:78,prologueSeen:true,
    portDays:{stock:[1,1,0,0],owned:[true,false,false,false],spots:[0,-1,-1],mealDay:7,spent:480}}};
const save=(extra={})=>({version:5,gameMode:'free',day:7,walletYen:5000000,junDebt:0,balls:0,lifeSavings:50000,
  rpg:{career:'regular',timeSlot:0,hp:56,prologueSeen:true,
    portDays:{stock:baseStock,mealDay:7,spent:0},onomichi:{basket:[0,5,1]}},...extra});
if(shots)fs.mkdirSync(shots,{recursive:true});

async function world(browser,{file=html,initial=save(),mode='free'}={}){
  const context=await browser.newContext({offline:true,reducedMotion:'reduce',
    viewport:{width,height:width<600?820:960},hasTouch:width<600,locale:'ja-JP'});
  await context.addInitScript(({freeKey,key,initial,oldDebt,noGl})=>{
    if(noGl){
      const old=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(t,...args){return /webgl/i.test(t)?null:old.call(this,t,...args)};
    }
    let seed=7837;
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    if(!localStorage.getItem(freeKey))localStorage.setItem(freeKey,JSON.stringify(initial));
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(oldDebt));
  },{freeKey,key,initial,oldDebt,noGl:process.env.HOME_WEBGL!=='1'});
  await context.route('**/*',r=>r.request().url().startsWith(origin)&&new URL(r.request().url()).pathname==='/'?
    r.fulfill({path:file,contentType:'text/html; charset=utf-8'}):r.abort());
  const p=await context.newPage(), errors=[];
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));
  const sel=id=>p.locator(id.startsWith('#')||id.startsWith('[')||id.startsWith('.')?id:'#'+id);
  const hit=id=>{const l=sel(id);return width<600?l.tap():l.click()};
  const show=id=>sel(id).waitFor({state:'visible'});
  const closeSub=async()=>{
    await p.press('#subViewBackBtn','Escape');
    await p.locator('#rpgSubView.open').waitFor({state:'detached'});
  };
  const ready=()=>p.waitForFunction(()=>window.__JUN_CORE && window.__JUN_RPG && window.__JUN_PORT);
  const openHome=async()=>{
    await hit('navWarpBtn');await hit('locHome');await show('.port-home');
  };
  const openHousing=async()=>{
    await hit('navPhoneBtn');
    const exact=sel('phoneHousingBtn');
    if(await exact.count())await hit('phoneHousingBtn');
    else{
      const app=p.locator('.om-phone button').filter({hasText:/住まい|住宅|引っ越し/}).first();
      if(width<600)await app.tap();else await app.click();
    }
    await show('housingListHeading');
  };
  const state=()=>p.evaluate(()=>{
    const c=__JUN_CORE,s=c.getSave(),r=s.rpg;
    return {day:s.day,clock:s.clockMin,slot:r.timeSlot,mode:c.mode,version:s.version,cash:s.walletYen,savings:s.lifeSavings||0,
      debt:c.getTotalDebt(),arrears:s.rentArrears||0,hp:r.hp,
      original:JSON.parse(localStorage.getItem('junchan_gamble_rpg_v7')||'null')?.junDebt,
      housing:window.__JUN_HOUSING?.state?.(s)||null,
      stock:r.portDays?.stock||[0,0,0,0],food:r.portDays?.food||null,
      kitchen:r.portKitchen||null, fish:r.onomichi?.basket||[],furniture:r.furnishingV1?.items||[],
      owned:r.portDays?.owned||[],spots:r.portDays?.spots||[]};
  });
  const next=async()=>{
    await p.evaluate(()=>__JUN_RPG.advanceTimeSlot(5,{skipHappening:true}));
    await hit('morningRiseBtn');
  };
  const doubleConfirm=async(id)=>{
    // A delayed second click can still target the detached old DOM element.
    // Both attempts use the real listener and no monetary model is mocked.
    await sel(id).evaluate(el=>{if(el.disabled)throw Error('Unexpected disabled '+el.id);el.click();el.click();});
  };
  const shot=async(label,selector='#rpgSubView')=>{
    const t=p.locator(selector);
    assert.ok(await t.evaluate(el=>el.scrollWidth<=el.clientWidth+2&&document.documentElement.scrollWidth<=innerWidth+2),label+' overflow');
    if(shots)await t.screenshot({path:path.join(shots,label+'-'+width+'.png'),animations:'disabled'});
  };
  try {
    await p.goto(origin);
    await ready();
    if(mode==='free'){await hit('modeFreeLink');await p.waitForURL('**/?mode=free');await ready();}
    await hit('titleContinueBtn');
    return {context,p,ready,hit,sel,show,state,closeSub,openHome,openHousing,next,doubleConfirm,shot,errors};
  }catch(e){await context.close();throw e}
}
const stats=s=>[s.day,s.slot,s.cash,s.savings,s.debt,s.hp,s.fish];
const tray=s=>(s.food?.lots||[]).map(lot=>({kind:lot.kind,qty:lot.qty,at:lot.at,mode:lot.mode,remaining:lot.remaining,bought:lot.bought}));

async function homes(browser){
  const w=await world(browser);
  const {p,hit,show,sel,state,openHousing,closeSub,openHome,shot,doubleConfirm}=w;
  try{
    const catalog=await p.evaluate(()=>{
      const h=__JUN_HOUSING;return typeof h.catalog==='function'?h.catalog():h.catalog;
    });
    assert.equal(catalog.length,7);
    await openHousing();
    assert.equal(await sel('[id^="housingPreview-"]').count(),7);
    await shot('seven-homes');
    const order=[...catalog.filter(p=>p.kind!=='original'),catalog.find(p=>p.kind==='original')];
    const results=[];
    for(const [i,home] of order.entries()){
      const before=await state(), quote=await p.evaluate(id=>{
        const h=__JUN_HOUSING,q=h.quote(__JUN_CORE.getSave(),id);
        return {debit:q.debit,refund:q.refund,balance:q.balance,weekly:q.weekly};
      },home.id);
      await hit('housingPreview-'+home.id);
      await show('housingReviewBtn');
      if(i===0)await shot('rent-preview');
      assert.deepEqual(await state(),before,home.id+' preview is free and read-only');
      await hit('housingReviewBtn');
      await show('housingCommitBtn');
      if(i===0){
        await shot('rent-confirm');
        await hit('housingCancelBtn');
        assert.deepEqual(await state(),before,'cancel does not move nor pay');
        await hit('housingReviewBtn');
      }
      await doubleConfirm('housingCommitBtn');
      await show('housingHomeBtn');
      await p.waitForFunction(id=>__JUN_HOUSING.current(__JUN_CORE.getSave()).id===id,home.id);
      const after=await state();
      assert.equal(after.cash,quote.balance,home.id+' charge occurs exactly once');
      assert.equal(after.cash,before.cash-quote.debit+quote.refund);
      assert.equal(quote.refund,before.housing.deposit,'the outgoing deposit is returned once');
      assert.equal(after.housing.deposit,home.deposit);
      assert.deepEqual([after.day,after.slot,after.savings,after.debt,after.hp,after.fish],
        [before.day,before.slot,before.savings,before.debt,before.hp,before.fish]);
      assert.deepEqual(after.stock,before.stock);
      assert.deepEqual(after.furniture,before.furniture);
      results.push({id:home.id,paid:quote.debit,refund:quote.refund,wallet:after.cash});
      if(i===0 || i===order.length-1){
        await hit('housingHomeBtn');await show('.apt-host');
        if(process.env.HOME_REQUIRE_RENDER==='0')assert.match(await sel('subViewTitle').innerText(),home.kind==='original'?/六畳一間/:new RegExp(home.title));
        else assert.equal(await sel('.apt-host').getAttribute('data-property'),home.id,'actual home matches the contract, not just the inspector');
        await shot('residence-'+home.id,'.apt-host');
        await closeSub();
        if(i===0&&process.env.HOME_CHECK_ANCHOR==='1'){
          // Use the ordinary town warp, not the immediate confirmation shortcut.
          await openHome();
          assert.equal(await sel('.apt-host').getAttribute('data-property'),home.id);
          const front=await p.evaluate(()=>{
            const st=__JUN_3D.getTownState(), home=__JUN_3D.getTownMap().find(b=>b.id==='locHome');
            return {x:st?.junX,z:st?.junZ,home,door:st?.homeDoor};
          });
          assert.ok(front.home && front.door && Math.abs(front.x-home.anchor.x)<.22 && Math.abs(front.z-home.anchor.z)<.22,
            'normal town return must end at the new front door: '+JSON.stringify(front));
          await closeSub();
        }
        await openHousing();
      }else await hit('housingBackBtn');
    }
    assert.equal(results.at(-1).paid,0,'old home return is free');
    assert.equal((await state()).original,oldDebt.junDebt);
    assert.deepEqual(w.errors,[]);
    console.log('HOME_OFFERS_ENTRY_OK',width,JSON.stringify(results));
  }finally{await w.context.close();}
}

function foodCount(s,kind){
  return tray(s).filter(row=>row.kind===kind).reduce((a,r)=>a+r.qty,0);
}
async function cooking(browser){
  const w=await world(browser);
  const {p,hit,show,sel,state,openHome,closeSub,next,doubleConfirm,shot}=w;
  try{
    await openHome();await hit('port-kitchen');await show('.port-cookbook');
    const menu=await p.evaluate(()=>__JUN_KITCHEN.recipes.map(r=>({id:r.id,hp:r.hp,need:r.need,tools:r.tools,fish:r.fish})));
    assert.ok(menu.length>=30);
    for(const group of ['morning','noodles','onrice','seto','supper']){
      await hit('port-cbook-'+group);
      assert.ok(await sel('[id^="port-recipe-"]').count()>3,group+' has a meaningful tab');
    }
    await hit('port-cbook-noodles');await hit('port-recipe-onomichi-ramen');
    assert.equal(await sel('port-cook-plan').isDisabled(),true);
    assert.match(await sel('.port-recipe-detail').innerText(),/不足|未購入/);
    const initial=await state();
    await hit('port-memo-save');
    const booked=await state();
    assert.deepEqual(stats(booked),stats(initial));
    assert.equal(booked.kitchen.memo,'onomichi-ramen');
    await shot('ramen-missing');
    await hit('port-cancel');await hit('port-recipe-memo');await hit('port-memo-shop');
    await show('port-memo-food-noodles');
    await hit('port-memo-food-noodles');
    await hit('port-cancel');
    assert.deepEqual(stats(await state()),stats(booked));
    const costs=await p.evaluate(()=>Object.fromEntries(__JUN_KITCHEN.foods.map(f=>[f.id,f.price])));
    const bought=['noodles','broth','pork','soy'];
    for(const id of bought){
      await hit('port-memo-food-'+id);await doubleConfirm('port-confirm');
      await sel('port-memo-food-'+id).waitFor({state:'detached'});
    }
    const foodBill=bought.reduce((a,k)=>a+costs[k],0);
    assert.equal((await state()).cash,initial.cash-foodBill);
    await hit('port-recipe-tools');await hit('port-tool-pot');
    await hit('port-cancel');
    assert.equal((await state()).cash,initial.cash-foodBill);
    await hit('port-tool-pot');await doubleConfirm('port-tool-confirm');
    await show('port-tool-pot');
    assert.equal(await sel('port-tool-pot').isDisabled(),true,'owned equipment is not charged twice');
    const pot=await state();assert.equal(pot.kitchen.owned.pot,true);
    assert.equal(pot.cash,initial.cash-foodBill-1200);
    await hit('port-kitchen');await hit('port-cbook-noodles');await hit('port-recipe-onomichi-ramen');
    assert.equal(await sel('port-cook-plan').isEnabled(),true);
    await doubleConfirm('port-cook-plan');
    await p.waitForFunction(()=>__JUN_CORE.getSave().rpg.portKitchen?.made?.['onomichi-ramen']===7);
    const ate=await state();
    assert.equal(ate.hp,Math.min(100,pot.hp+24));
    assert.equal(ate.clock,pot.clock);
    assert.equal(ate.slot,pot.slot);assert.equal(ate.day,pot.day);assert.equal(ate.cash,pot.cash);
    assert.equal(ate.stock[3],pot.stock[3]-1);
    assert.deepEqual(ate.fish,pot.fish,'ramen cannot consume a fish');
    assert.equal(await sel('port-cook-plan').isDisabled(),true,'once per day even with a second click');
    await shot('ramen-served');
    await closeSub();await next();
    const fishDay=await state();
    assert.equal(fishDay.kitchen.owned.pot,true);
    await openHome();await hit('port-kitchen');await hit('port-cbook-onrice');await hit('port-recipe-tai-rice');
    assert.equal(await sel('port-cook-plan').isDisabled(),true,'species present but tools/food missing');
    await hit('port-memo-save');await hit('port-cancel');await hit('port-recipe-memo');await hit('port-memo-shop');
    for(const id of ['rawrice','broth','ginger']){
      await hit('port-memo-food-'+id);await doubleConfirm('port-confirm');
    }
    await hit('port-recipe-tools');await hit('port-tool-ricepot');await doubleConfirm('port-tool-confirm');await show('port-tool-ricepot');
    await hit('port-kitchen');await hit('port-cbook-onrice');await hit('port-recipe-tai-rice');
    assert.equal(await sel('port-cook-plan').isEnabled(),true);
    const fishBefore=await state();
    assert.deepEqual(fishBefore.fish,[0,5,1]);
    await doubleConfirm('port-cook-plan');
    const fishAfter=await state();
    assert.deepEqual(fishAfter.fish,[0,1],'select the required species, not simply the first fish');
    assert.equal(fishAfter.kitchen.made['tai-rice'],8);
    assert.equal(fishAfter.cash,fishBefore.cash);assert.equal(fishAfter.slot,fishBefore.slot);
    assert.equal(fishAfter.hp,Math.min(100,fishBefore.hp+31));
    await p.reload();await w.ready();await hit('titleContinueBtn');
    assert.deepEqual(await state(),fishAfter,'equipment, cooked history and species consumption persist');
    assert.deepEqual(w.errors,[]);
    console.log('COOKBOOK_ENTRY_OK',width,JSON.stringify({menuSize:menu.length,ramenBill:foodBill,ramenHp:ate.hp,fishLeft:fishAfter.fish}));
  }finally{await w.context.close();}
}

// R3c: observe all actual save mirrors using native reads, then arm the old
// fault and invoke its real duplicate-click listener in the same task. No
// synthetic storage events, nor time-based substitution for the paid result.
async function observeBlockedHousing({profile,arm}){
  const back=profile+'::backup',lock='junsei.free.save.v1:'+profile,ls=window.localStorage,ss=window.sessionStorage;
  const st=Storage.prototype,nativeSet=st.setItem,nativeGet=st.getItem,store=IDBObjectStore.prototype,nativePut=store.put,nativeGetIDB=store.get;
  const factory=window.indexedDB,nativeOpen=IDBFactory.prototype.open,nativeTx=IDBDatabase.prototype.transaction;
  const body=raw=>{const x=typeof raw==='string'?JSON.parse(raw):JSON.parse(JSON.stringify(raw));delete x.lastSavedAt;return JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)};
  const idb=()=>new Promise((yes,no)=>{
    const q=nativeOpen.call(factory,'JunchanAutoSaveDB',1);
    q.onupgradeneeded=()=>{q.transaction.abort();no(Error('existing save database missing'))};q.onerror=q.onblocked=()=>no(Error('native save database unavailable'));
    q.onsuccess=()=>{const db=q.result,t=nativeTx.call(db,'saves','readonly'),s=t.objectStore('saves'),h=nativeGetIDB.call(s,profile),b=nativeGetIDB.call(s,back);
      t.oncomplete=e=>{db.close();if(!e.isTrusted)no(Error('native IDB completion required'));else yes([h.result??null,b.result??null])};t.onabort=t.onerror=()=>{db.close();no(Error('native read failed'))}};
  });
  const snap=async()=>{
    const held=(await navigator.locks.query()).held.filter(x=>x.name===lock),d=await idb(),name=window.name,pre='__JUN_PROFILES_V1__:';
    const n=name.startsWith(pre)?JSON.parse(name.slice(pre.length)).free:null;
    const heads=[nativeGet.call(ls,profile),nativeGet.call(ss,profile),n?.latest??null,d[0]],backs=[nativeGet.call(ls,back),nativeGet.call(ss,back),n?.backup??null,d[1]];
    const c=window.__JUN_CORE,live=JSON.parse(JSON.stringify(c.getSave()));
    return {heads,backs,name,story:nativeGet.call(ls,'junchan_gamble_rpg_v7'),live,held,documentStart:performance.timeOrigin,navigationType:performance.getEntriesByType('navigation')[0]?.type,needsReload:c.saveNeedsReload(),writable:c.canReplaceSave()};
  };
  const same=xs=>typeof xs[0]==='string'&&xs.every(x=>x===xs[0]);
  const deadline=performance.now()+10000;let before;
  // Wait only for legitimate shared mirror readiness; payment fault and its
  // first receipt/no-receipt observation remain immediate after actual click.
  while(performance.now()<deadline){before=await snap();if(same(before.heads)&&same(before.backs)&&body(before.live)===body(before.heads[0])&&before.held.length===1&&before.held[0].mode==='exclusive')break;await new Promise(r=>setTimeout(r,80))}
  if(!before||!same(before.heads)||!same(before.backs)||body(before.live)!==body(before.heads[0])||before.held.length!==1||before.held[0].mode!=='exclusive'||before.needsReload||!before.writable)throw Error('authoritative 8-mirror baseline or native owner unavailable');
  if(!arm)return before;
  const trace=[],rawName=before.name;
  st.setItem=function(k,v){if(String(k).startsWith(profile)){trace.push({op:'storage-fault',side:this===ls?'local':this===ss?'session':'other',key:String(k),raw:v});throw Error('test: active host storage blocked')}return nativeSet.call(this,k,v)};
  store.put=function(v,k){if(String(k).startsWith(profile)){trace.push({op:'idb-fault',key:String(k),raw:v});throw Error('test: active host IndexedDB blocked')}return nativePut.call(this,v,k)};
  Object.defineProperty(window,'name',{configurable:true,get:()=>rawName,set:v=>{trace.push({op:'name-fault',raw:v});throw Error('test: tab fallback blocked')}});
  window.__homeBlockedProbe={observe:snap,trace};
  const el=document.getElementById('housingCommitBtn');if(!el||el.disabled)throw Error('Unexpected disabled housingCommitBtn');el.click();el.click();
  return before;
}
async function blockedHousing(browser){
  const w=await world(browser);
  try{
    await w.openHousing();await w.hit('housingPreview-harbor-studio');await w.hit('housingReviewBtn');
    const before=await w.state();
    const raw=await w.p.evaluate(observeBlockedHousing,{profile:freeKey,arm:true});
    const gate=w.p.locator('#junFreeSaveBlocked');await gate.waitFor({state:'visible'});
    assert.equal(await gate.locator('h2').textContent(),'バックアップの確定結果を再読み込みしてください');
    await w.p.waitForFunction(()=>document.getElementById('housingStatus')?.textContent==='契約結果を確認できません。再読み込みして住まいと財布を確認してください。');
    assert.equal(await w.p.getByText('入居完了',{exact:true}).count(),0);assert.equal(await w.p.locator('#housingHomeBtn').count(),0);
    const stopped=await w.p.evaluate(async()=>({raw:await window.__homeBlockedProbe.observe(),trace:window.__homeBlockedProbe.trace.slice()}));
    assert.deepEqual(await w.state(),before,'provisional quote cannot debit or move when all durable storage is blocked');
    assert.deepEqual(stopped.raw.heads,raw.heads);assert.deepEqual(stopped.raw.backs,raw.backs);assert.deepEqual(stopped.raw.live,raw.live);assert.equal(stopped.raw.name,raw.name);assert.equal(stopped.raw.story,raw.story);
    assert.equal(stopped.raw.needsReload,true);assert.equal(stopped.raw.writable,false);
    assert.deepEqual(stopped.raw.held,raw.held,'faulted native owner is frozen and holds its lease until pagehide');
    assert.equal(stopped.trace.length,1,'one injected shared backup attempt; no private/IDB/head attempt or second charge');
    assert.equal(stopped.trace[0].op,'storage-fault');assert.equal(stopped.trace[0].side,'local');assert.equal(stopped.trace[0].key,freeKey+'::backup');
    const proof=JSON.parse(stopped.trace[0].raw);assert.equal(proof.version,6);assert.equal(proof.format,'junsei:linked-free:previous-v5:1');assert.equal(proof.previousFreeV5,raw.heads[0]);
    // Real visible reload button: old lease must be gone, new document owns
    // exactly one lease and recovers the full committed save (root stamp only).
    await gate.getByRole('button',{name:'再読み込み',exact:true}).click();await w.ready();
    const restored=await w.p.evaluate(observeBlockedHousing,{profile:freeKey,arm:false});
    assert.equal(restored.held.length,1);assert.notEqual(restored.held[0].clientId,raw.held[0].clientId);assert.equal(restored.needsReload,false);assert.equal(restored.writable,true);assert.notEqual(restored.documentStart,raw.documentStart);assert.equal(restored.navigationType,'reload');
    const norm=v=>{const x=JSON.parse(JSON.stringify(v));delete x.lastSavedAt;return JSON.stringify(x,(_k,y)=>y&&typeof y==='object'&&!Array.isArray(y)?Object.fromEntries(Object.keys(y).sort().map(k=>[k,y[k]])):y)};
    assert.equal(norm(restored.live),norm(raw.live));assert.equal(restored.story,raw.story);
    assert.deepEqual(w.errors,[]);
    console.log('HOUSE_STORAGE_BLOCKED_OK',width,JSON.stringify({actualBackupFault:stopped.trace.length,rawEightUnchanged:true,oldOwnerStopped:true,reloadedNewOwner:true,receipt:false,cash:before.cash}));
  }finally{await w.context.close();}
}

async function expiredRecipe(browser){
  // Supply fresh seaweed but only expired rice. The expired lot remains in
  // the imported snapshot to catch a phantom inventory match in the real
  // recipe detail, not a mocked gate.
  const fixture=save();
  fixture.rpg.portDays={
    stock:[1,0,0,0],mealDay:7,
    // Legacy numbers remain the four original ingredient indexes.
    food:{version:1,lots:[
      {kind:0,qty:1,bought:4,at:4,mode:'chill',remaining:2520},
      {kind:13,qty:1,bought:7,at:7,mode:'chill',remaining:2520},
    ],waste:null}
  };
  const w=await world(browser,{initial:fixture});
  try{
    await w.openHome();await w.hit('port-kitchen');await w.hit('port-cbook-morning');await w.hit('port-recipe-nori-rice');
    assert.match(await w.sel('.port-recipe-detail').innerText(),/炊きたてご飯×1\s*不足/);
    assert.match(await w.sel('.port-recipe-detail').innerText(),/焼きのり×1\s*在庫あり/);
    assert.equal(await w.sel('port-cook-plan').isDisabled(),true);
    const s=await w.state();assert.equal(s.stock[0],0);
    assert.equal(s.cash,fixture.walletYen);assert.equal(s.hp,fixture.rpg.hp);
    assert.deepEqual(w.errors,[]);
    console.log('EXPIRED_RECIPE_BLOCKED_OK',width);
  }finally{await w.context.close();}
}

async function story(browser,file=html){
  const w=await world(browser,{file,mode:'story'});
  const {p,hit,sel,state,openHome,closeSub,next}=w;
  try{
    const before=await state();
    assert.equal(before.mode,'story');assert.equal(before.debt,oldDebt.junDebt);
    await hit('navPhoneBtn');
    assert.equal(await sel('phoneHousingBtn').count(),0,'Story has no housing debit path');
    await closeSub();
    await openHome();await hit('port-kitchen');
    assert.equal(await sel('.port-cookbook').count(),0);
    assert.equal(await sel('port-cook-0').isEnabled(),true,'Story still has the original egg rice');
    await hit('port-cook-0');
    const cooked=await state();
    assert.deepEqual(cooked.stock,[0,0,0,0]);
    assert.equal(cooked.hp,before.hp+9);
    assert.deepEqual(cooked.owned,before.owned);assert.deepEqual(cooked.spots,before.spots);
    await hit('port-room');
    assert.equal(await sel('openFurniture-shop').count(),0);
    await closeSub();await next();
    const after=await state();
    assert.equal(after.day,8);
    assert.equal(after.cash,before.cash-29000,'unchanged ¥28,000 rent and ¥1,000 living fee');
    assert.equal(after.debt,before.debt+Math.round(oldDebt.junDebt*.006),'old Story weekly debt still applies');
    assert.equal(after.kitchen,null);
    assert.deepEqual(w.errors,[]);
    console.log('STORY_HOME_COMPAT_OK',width,JSON.stringify({cash:after.cash,debt:after.debt,day:after.day}));
    return {cash:after.cash,debt:after.debt,day:after.day,hp:after.hp};
  }finally{await w.context.close();}
}

async function furniture(browser){
  const w=await world(browser);
  const {p,hit,sel,show,state,openHome,openHousing,closeSub,doubleConfirm,shot}=w;
  // Each actual furniture mutation adopts its body before the bounded R3c
  // receipt. Keep every original state/action assertion, but require that
  // mutation's own visible success and exact authoritative state before the
  // next input. Read-only observations; no action replay or fixed delay.
  const confirmFurnitureReceipt=async(label,success,expected)=>{
    const previous=await p.evaluate(k=>{
      window.__furnitureBoundaryObservation=()=>{
        const c=__JUN_CORE;return {at:performance.now(),busy:document.querySelector('.furn-ui')?.getAttribute('aria-busy'),status:document.getElementById('furn-status')?.textContent,writable:c.canReplaceSave(),needsReload:c.saveNeedsReload(),raw:localStorage.getItem(k),live:JSON.parse(JSON.stringify(c.getSave()))};
      };
      return window.__furnitureBoundaryObservation();
    },freeKey);
    const body=v=>{const x=typeof v==='string'?JSON.parse(v):JSON.parse(JSON.stringify(v));delete x.lastSavedAt;return x};
    assert.equal(previous.needsReload,false,label);assert.ok(typeof previous.raw==='string');
    assert.ok(previous.busy==='true'||previous.busy==='false');
    if(previous.busy==='true'){assert.equal(previous.status,'保存を確認しています…',label);assert.equal(previous.writable,false,label)}
    else {assert.equal(previous.status,success,label);assert.equal(previous.writable,true,label)}
    const stamp=JSON.parse(previous.raw).lastSavedAt;assert.ok(Number.isSafeInteger(stamp)&&stamp>0);assert.equal(previous.live.lastSavedAt,stamp);
    assert.deepEqual(body(previous.raw),body(previous.live),label+' authoritative body');
    assert.equal(previous.live.walletYen,expected.cash);assert.equal(previous.live.day,expected.day);assert.equal(previous.live.rpg.timeSlot,expected.slot);assert.deepEqual(previous.live.rpg.furnishingV1.items,expected.furniture);
    const ready=await p.waitForFunction(({raw,success,cash,items,day,slot})=>{
      const x=window.__furnitureBoundaryObservation();
      if(x.needsReload||x.busy!=='false'||x.status!==success||!x.writable||typeof x.raw!=='string')return false;
      const norm=v=>{const y=typeof v==='string'?JSON.parse(v):JSON.parse(JSON.stringify(v));delete y.lastSavedAt;return JSON.stringify(y,(_k,z)=>z&&typeof z==='object'&&!Array.isArray(z)?Object.fromEntries(Object.keys(z).sort().map(k=>[k,z[k]])):z)};
      const h=JSON.parse(x.raw),prior=JSON.parse(raw);
      if(norm(x.raw)!==norm(raw)||norm(x.live)!==norm(raw)||!Number.isSafeInteger(h.lastSavedAt)||h.lastSavedAt<prior.lastSavedAt||h.lastSavedAt!==x.live.lastSavedAt||h.walletYen!==cash||h.day!==day||h.rpg.timeSlot!==slot||JSON.stringify(h.rpg.furnishingV1.items)!==JSON.stringify(items))return false;
      return x;
    },{raw:previous.raw,success,cash:expected.cash,items:expected.furniture,day:expected.day,slot:expected.slot},{timeout:16000});
    const confirmed=await ready.jsonValue();await ready.dispose();
    assert.equal(confirmed.status,success,label);assert.equal(confirmed.busy,'false');assert.equal(confirmed.writable,true);assert.equal(confirmed.needsReload,false);assert.ok(confirmed.at>=previous.at);
    assert.deepEqual(body(confirmed.raw),body(previous.raw));assert.deepEqual(body(confirmed.live),body(previous.live));assert.deepEqual(await state(),expected,label+' actual confirmed state');
    console.log('FURNITURE_RECEIPT_BOUNDARY',JSON.stringify({label,before:{at:previous.at,busy:previous.busy,status:previous.status,writable:previous.writable,raw:previous.raw},confirmed:{at:confirmed.at,busy:confirmed.busy,status:confirmed.status,writable:confirmed.writable,raw:confirmed.raw},elapsedMs:confirmed.at-previous.at,pendingObserved:previous.busy==='true',exactRawUnchanged:previous.raw===confirmed.raw}));
  };
  const find=uid=>sel('[data-furn-item="'+uid+'"]');
  const choose=async uid=>{await hit('[data-furn-item="'+uid+'"]')};
  const placeAt=async(x,z)=>{
    const plan=sel('furn-plan');
    await plan.scrollIntoViewIfNeeded();
    const point=await plan.evaluate((svg,[x,z])=>{
      const {bounds:b}=__JUN_HOUSING.layout(__JUN_CORE.getSave());
      const room=[...svg.children].find(e=>e.tagName.toLowerCase()==='rect').getBBox();
      const pt=svg.createSVGPoint();
      pt.x=room.x+(x-b[0])/(b[2]-b[0])*room.width;
      pt.y=room.y+(z-b[1])/(b[3]-b[1])*room.height;
      const screen=pt.matrixTransform(svg.getScreenCTM());
      return [screen.x,screen.y];
    },[x,z]);
    if(width<600)await p.touchscreen.tap(...point);else await p.mouse.click(...point);
  };
  const furnishedNav=async tab=>{
    const id='openFurniture-'+tab;
    if(!await sel(id).count())await hit('port-room');
    await hit(id);
  };
  const showLayout=async()=>{
    await openHome();await furnishedNav('layout');
    await show('furn-plan');
  };
  const move=async target=>{
    await closeSub();await openHousing();await hit('housingPreview-'+target);
    await hit('housingReviewBtn');await doubleConfirm('housingCommitBtn');
    await show('housingHomeBtn');await hit('housingHomeBtn');await show('.apt-host');
    await furnishedNav('layout');
  };
  try{
    await openHome();await furnishedNav('shop');
    const product='doormat',meta=await p.evaluate(id=>__JUN_FURNITURE.catalogue.find(x=>x.id===id),product);
    assert.ok(meta?.price>0);
    const before=await state();
    async function inspectProduct(){
      const filter=sel('furn-filter');
      if(await filter.count())await filter.fill(meta.name);
      await hit('[data-furn-buy="'+product+'"]');
    }
    await inspectProduct();await hit('furn-cancel');
    assert.deepEqual(await state(),before);
    await inspectProduct();await doubleConfirm('furn-confirm');
    await p.waitForFunction(()=>__JUN_CORE.getSave().rpg.furnishingV1?.items.length===1);
    const one=await state();
    assert.equal(one.cash,before.cash-meta.price);
    await confirmFurnitureReceipt('purchase-1',meta.name+'を収納に入れました。配置画面から取り出せます。',one);
    await inspectProduct();await doubleConfirm('furn-confirm');
    await p.waitForFunction(()=>__JUN_CORE.getSave().rpg.furnishingV1?.items.length===2);
    const two=await state();
    const [a,b]=two.furniture.map(o=>o.uid);
    assert.notEqual(a,b,'separate explicit purchases each get exactly one unique item');
    assert.equal(two.cash,before.cash-2*meta.price);
    assert.equal(two.day,before.day);assert.equal(two.slot,before.slot);
    await confirmFurnitureReceipt('purchase-2',meta.name+'を収納に入れました。配置画面から取り出せます。',two);
    await hit('furn-tab-layout');await choose(a);await hit('furn-edit');
    assert.equal(await sel('furn-place').isEnabled(),true,'a small rug can fit in the starter room');
    const door=await p.evaluate(()=>{
      const d=__JUN_HOUSING.layout(__JUN_CORE.getSave()).entry;
      return [(d[0]+d[2])/2,(d[1]+d[3])/2];
    });
    await placeAt(...door);
    assert.equal(await sel('furn-place').isDisabled(),true,'cannot obstruct the entrance');
    assert.match(await sel('furn-fit').innerText(),/玄関|通路/);
    assert.deepEqual(await state(),two,'rejected preview leaves actual inventory and cash unchanged');
    await shot('door-placement-rejected');
    await hit('furn-discard');await hit('furn-edit');await doubleConfirm('furn-place');
    let snap=await state();
    const at=snap.furniture.find(x=>x.uid===a).where;
    assert.ok(at,'confirmed placement records a position');
    assert.equal(at.roomId,'original');
    assert.deepEqual(snap.furniture.map(x=>x.uid),[a,b]);
    await confirmFurnitureReceipt('first-placement','配置を保存しました。',snap);
    await choose(b);await hit('furn-edit');
    await placeAt(at.x,at.z);
    assert.equal(await sel('furn-place').isDisabled(),true,'cannot overlap another item');
    assert.match(await sel('furn-fit').innerText(),/別の家具/);
    await hit('furn-discard');await hit('furn-edit');await doubleConfirm('furn-place');
    snap=await state();
    assert.notDeepEqual(snap.furniture[1].where,snap.furniture[0].where);
    assert.equal(await p.evaluate(()=>__JUN_FURNITURE.scene(__JUN_CORE.getSave()).length),2);
    await shot('two-furnishings-placed');
    // A placement is adopted before R3c's bounded authoritative-readback
    // receipt finishes. The player cannot issue another action while this
    // receipt is pending. Observe the actual UI/guard and the exact shared
    // raw without writing or trying the slot early; then require the real
    // confirmed same-placement receipt before the original first slot call.
    await p.evaluate(k=>{
      window.__furnitureReceiptObservation=()=>{
        const c=__JUN_CORE,raw=localStorage.getItem(k),live=JSON.parse(JSON.stringify(c.getSave()));
        return {at:performance.now(),busy:document.querySelector('.furn-ui')?.getAttribute('aria-busy'),status:document.getElementById('furn-status')?.textContent,writable:c.canReplaceSave(),needsReload:c.saveNeedsReload(),raw,live};
      };
    },freeKey);
    const receiptBefore=await p.evaluate(()=>window.__furnitureReceiptObservation());
    assert.equal(receiptBefore.needsReload,false);assert.ok(typeof receiptBefore.raw==='string');
    assert.ok(receiptBefore.busy==='true'||receiptBefore.busy==='false');
    if(receiptBefore.busy==='true'){assert.equal(receiptBefore.status,'保存を確認しています…');assert.equal(receiptBefore.writable,false)}
    else {assert.equal(receiptBefore.status,'配置を保存しました。');assert.equal(receiptBefore.writable,true)}
    const bodyWithoutStamp=v=>{const x=typeof v==='string'?JSON.parse(v):JSON.parse(JSON.stringify(v));delete x.lastSavedAt;return x};
    assert.deepEqual(bodyWithoutStamp(receiptBefore.raw),bodyWithoutStamp(receiptBefore.live));
    const beforeStamp=JSON.parse(receiptBefore.raw).lastSavedAt;assert.ok(Number.isSafeInteger(beforeStamp)&&beforeStamp>0);assert.equal(receiptBefore.live.lastSavedAt,beforeStamp);
    assert.equal(receiptBefore.live.walletYen,snap.cash);assert.deepEqual(receiptBefore.live.rpg.furnishingV1.items,snap.furniture);
    const confirmed=await p.waitForFunction(({expected,cash,items})=>{
      const x=window.__furnitureReceiptObservation();
      if(x.needsReload||x.busy!=='false'||x.status!=='配置を保存しました。'||!x.writable||typeof x.raw!=='string')return false;
      const norm=v=>{const y=typeof v==='string'?JSON.parse(v):JSON.parse(JSON.stringify(v));delete y.lastSavedAt;return JSON.stringify(y,(_k,z)=>z&&typeof z==='object'&&!Array.isArray(z)?Object.fromEntries(Object.keys(z).sort().map(k=>[k,z[k]])):z)};
      const h=JSON.parse(x.raw),initial=JSON.parse(expected);
      // An ordinary heartbeat may update only the root stamp; every other
      // field must be exactly the already-observed authoritative body.
      if(norm(x.raw)!==norm(expected)||norm(x.live)!==norm(expected)||!Number.isSafeInteger(h.lastSavedAt)||h.lastSavedAt<initial.lastSavedAt||h.lastSavedAt!==x.live.lastSavedAt||h.walletYen!==cash||JSON.stringify(h.rpg.furnishingV1.items)!==JSON.stringify(items))return false;
      return x;
    },{expected:receiptBefore.raw,cash:snap.cash,items:snap.furniture},{timeout:16000});
    const receiptAfter=await confirmed.jsonValue();await confirmed.dispose();
    assert.equal(receiptAfter.status,'配置を保存しました。');assert.equal(receiptAfter.busy,'false');assert.equal(receiptAfter.writable,true);assert.equal(receiptAfter.needsReload,false);assert.ok(receiptAfter.at>=receiptBefore.at);
    assert.deepEqual(bodyWithoutStamp(receiptAfter.raw),bodyWithoutStamp(receiptBefore.raw));assert.deepEqual(bodyWithoutStamp(receiptAfter.live),bodyWithoutStamp(receiptBefore.live));
    assert.deepEqual(await state(),snap,'same two placements and account after actual confirmed receipt');
    console.log('FURNITURE_RECEIPT_PRE_SLOT',JSON.stringify({before:{at:receiptBefore.at,busy:receiptBefore.busy,status:receiptBefore.status,writable:receiptBefore.writable,raw:receiptBefore.raw},confirmed:{at:receiptAfter.at,busy:receiptAfter.busy,status:receiptAfter.status,writable:receiptAfter.writable,raw:receiptAfter.raw},elapsedMs:receiptAfter.at-receiptBefore.at,pendingObserved:receiptBefore.busy==='true',exactRawUnchanged:receiptBefore.raw===receiptAfter.raw}));
    assert.ok(await p.evaluate(()=>__JUN_CORE.saveToSlot(3)));
    const slot3=await p.evaluate(()=>JSON.parse(localStorage.getItem('junsei_manual_save_slots_v1::free_life')).slots[2].data);
    assert.equal(slot3.gameMode,'free');assert.equal(slot3.walletYen,snap.cash);assert.deepEqual(slot3.rpg.furnishingV1.items,snap.furniture);
    await choose(a);await hit('furn-edit');
    // Try an actual rotate operation. If the changed footprint would
    // intersect anything, the reason remains visible instead of saving it.
    await hit('furn-turn');
    if(await sel('furn-place').isEnabled()){
      await hit('furn-place');
      assert.notDeepEqual((await state()).furniture[0].where,at);
      await confirmFurnitureReceipt('rotate-placement','配置を保存しました。',await state());
      await hit('furn-restore');assert.deepEqual((await state()).furniture[0].where,at);
      await confirmFurnitureReceipt('restore-placement','配置を保存しました。',await state());
    }else await hit('furn-discard');
    await hit('furn-store');
    assert.equal((await state()).furniture[0].where,null);
    await confirmFurnitureReceipt('storage','収納しました。空きがあれば元の位置に戻せます。',await state());
    await move('harbor-studio');await find(a).waitFor();
    await choose(a);await hit('furn-edit');await hit('furn-place');
    const moved=await state();
    assert.equal(moved.furniture.find(x=>x.uid===a).where.roomId,'harbor-studio');
    assert.equal(moved.furniture.find(x=>x.uid===b).where.roomId,'original');
    assert.deepEqual(await p.evaluate(()=>__JUN_FURNITURE.scene(__JUN_CORE.getSave()).map(x=>x.uid)),[a]);
    await confirmFurnitureReceipt('after-move-placement','配置を保存しました。',moved);
    await move('original');
    assert.deepEqual(await p.evaluate(()=>__JUN_FURNITURE.scene(__JUN_CORE.getSave()).map(x=>x.uid)),[b]);
    await closeSub();
    assert.ok(await p.evaluate(()=>__JUN_CORE.loadFromSlot(3)));
    const restored=await state();
    assert.deepEqual(restored.furniture,snap.furniture);
    assert.equal(restored.cash,snap.cash);assert.equal(restored.housing.active,'original');
    await showLayout();assert.equal(await sel('[data-plan-item]').count(),2);
    assert.deepEqual(w.errors,[]);
    console.log('FURNISHING_ENTRY_OK',width,JSON.stringify({price:meta.price,items:[a,b],
      rejected:['door','overlap'],moved:moved.furniture.map(x=>x.where.roomId),manualSaveRestored:true}));
  }finally{await w.context.close();}
}

(async()=>{
 const browser=await chromium.launch({args:['--disable-accelerated-2d-canvas']});
 try{
  if(cases.includes('housing'))await homes(browser);
  if(cases.includes('storage'))await blockedHousing(browser);
  if(cases.includes('furniture'))await furniture(browser);
  if(cases.includes('recipes')){await cooking(browser);await expiredRecipe(browser);}
  if(cases.includes('expired'))await expiredRecipe(browser);
  if(cases.includes('story')){
    const before=baseline?await story(browser,path.resolve(baseline)):null;
    const after=await story(browser);
    if(before)assert.deepEqual(after,before,'legacy balances did not change');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
