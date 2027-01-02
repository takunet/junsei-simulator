const waitForSaveCore=require('./save-admission-ready.cjs');
/* Production navigation, transactional storage and legacy housing regressions.
 * Run after node src/build.js; optional HOUSING_HTML, HOUSING_SHOTS, HOUSING_WIDTH.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const html=process.env.HOUSING_HTML||path.join(__dirname,'../index.html');
const out=process.env.HOUSING_SHOTS;
if(out)fs.mkdirSync(out,{recursive:true});
const origin='http://localhost/';
const width=Number(process.env.HOUSING_WIDTH||360);
const KEY='junchan_gamble_rpg_v7';
const oldFree={version:5,gameMode:'free',day:7,walletYen:2200000,lifeSavings:8300,
  rpg:{career:'regular',timeSlot:0,diary:['旧宅の日記'],prologueSeen:true,onomichi:{basket:[1],album:[1],visits:0}}};
const oldStory={version:5,day:7,walletYen:420000,junDebt:645000,rpg:{career:'student',timeSlot:4,prologueSeen:true}};

async function make(browser,mode='free',future=false,offline='') {
  const ctx=await browser.newContext({offline:true,viewport:{width,height:800},hasTouch:width<600,reducedMotion:'reduce'});
  const seed={...oldFree,lastSavedAt:100},prior={...oldFree,lastSavedAt:90};
  await ctx.addInitScript(({KEY,oldFree,oldStory,future,offline,seed,prior})=>{
    if(location.origin!=='http://localhost'||location.pathname==='/__housing-seed/')return;
    const nativeSet=Storage.prototype.setItem,nativeGet=Storage.prototype.getItem,localRef=window.localStorage,privateRef=window.sessionStorage,key=KEY+'::free_life_v1',back=key+'::backup';
    const offlineMode=new URLSearchParams(location.search).get('housingOffline')===offline?offline:'';
    const factory=window.indexedDB,open=IDBFactory.prototype.open,nativeTx=IDBDatabase.prototype.transaction,nativeGetIDB=IDBObjectStore.prototype.get,nativePut=IDBObjectStore.prototype.put;
    if(!offlineMode){if(!nativeGet.call(localRef,key))nativeSet.call(localRef,key,JSON.stringify(future?{...oldFree,version:99}:oldFree));if(!nativeGet.call(localRef,KEY))nativeSet.call(localRef,KEY,JSON.stringify(oldStory));}
    if(offlineMode==='private'){
      nativeSet.call(privateRef,key,JSON.stringify(seed));nativeSet.call(privateRef,back,JSON.stringify(prior));
      window.name='__JUN_PROFILES_V1__:'+JSON.stringify({story:{},free:{latest:JSON.stringify(seed),backup:JSON.stringify(prior)}});
    }
    const trace=[],txIDs=new WeakMap();let serial=0,requestSerial=0;
    const emit=(kind,data={})=>trace.push({kind,at:performance.timeOrigin+performance.now(),...data});
    window.__housingStorage={local:false,session:false,name:false,idb:false,drift:false,trace,offlineMode};
    Storage.prototype.setItem=function(k,value){
      const side=this===localRef?'local':this===privateRef?'session':'other',watch=[key,back].includes(k);
      if(watch)emit('storage-attempt',{side,key:k,raw:value});
      if(String(k).includes('gamble_rpg')&&((side==='local'&&__housingStorage.local)||(side==='session'&&__housingStorage.session))){if(watch)emit('storage-fault',{side,key:k,raw:value});throw Error('Fixture blocked write')}
      if(offlineMode&&side==='local'){emit('unexpected-offline-local-attempt',{key:k});throw Error('Fixture shared LS unavailable')}
      const result=nativeSet.call(this,k,value);if(watch)emit('storage-success',{side,key:k,raw:value,readback:nativeGet.call(this,k)});return result;
    };
    const rawName=Object.getOwnPropertyDescriptor(window,'name');let name=window.name;
    const nameHead=v=>{try{return String(v).startsWith('__JUN_PROFILES_V1__:')?JSON.parse(String(v).slice('__JUN_PROFILES_V1__:'.length)).free.latest??null:null}catch{return null}};
    Object.defineProperty(window,'name',{configurable:true,get:()=>name,set(value){
      emit('name-attempt',{raw:nameHead(value)});
      if(__housingStorage.name){emit('name-fault',{raw:nameHead(value)});throw Error('Fixture blocked window.name')}
      name=String(value);rawName?.set?.call(window,name);emit('name-success',{raw:nameHead(name)});
    }});
    const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...rest){return /webgl/i.test(kind)?null:old.call(this,kind,...rest)};
    IDBFactory.prototype.open=function(name,...args){emit('idb-app-open',{name});return open.call(this,name,...args)};
    IDBDatabase.prototype.transaction=function(names,type,...rest){
      if(type==='readwrite'&&__housingStorage.idb)throw Error('Fixture blocked IDB tx');
      const tx=nativeTx.call(this,names,type,...rest),id=++serial,mode=type||'readonly',db=this.name;txIDs.set(tx,id);emit('idb-tx',{id,mode,db});
      for(const event of ['complete','abort','error'])tx.addEventListener(event,e=>emit('idb-'+event,{id,mode,db,trusted:e.isTrusted}),{once:true});return tx;
    };
    IDBObjectStore.prototype.get=function(k,...rest){const z=nativeGetIDB.call(this,k,...rest);if([key,back].includes(k)){const e={id:txIDs.get(this.transaction),request:++requestSerial,key:k,db:this.transaction.db.name};emit('idb-get',e);z.addEventListener('success',x=>emit('idb-get-success',{...e,trusted:x.isTrusted,raw:z.result??null}),{once:true})}return z};
    IDBObjectStore.prototype.put=function(value,k){
      const request=nativePut.call(this,value,k);
      if([key,back].includes(k)){const e={id:txIDs.get(this.transaction),request:++requestSerial,db:this.transaction.db.name,key:k,raw:value};emit('idb-put',e);request.addEventListener('success',x=>emit('idb-put-success',{...e,trusted:x.isTrusted,resultKey:request.result}),{once:true})}
      // The historical IDB-only drift fault remains armed. It must not be
      // reached when accessible authoritative localStorage refuses a commit.
      if(__housingStorage.drift&&String(k).endsWith('::free_life_v1')&&typeof value==='string'&&value.includes('"active":"market-flat"')){__housingStorage.drift=false;__JUN_CORE.getSave().walletYen-=321}
      return request;
    };
    const observeDB=()=>new Promise(resolve=>{const q=open.call(factory,'JunchanAutoSaveDB',1);q.onupgradeneeded=()=>{try{q.transaction.abort()}catch{}};q.onerror=q.onblocked=()=>resolve([null,null]);q.onsuccess=()=>{const d=q.result;if(!d.objectStoreNames.contains('saves')){d.close();resolve([null,null]);return}const t=nativeTx.call(d,'saves','readonly'),s=t.objectStore('saves'),a=nativeGetIDB.call(s,key),b=nativeGetIDB.call(s,back);t.oncomplete=()=>{d.close();resolve([a.result??null,b.result??null])};t.onabort=t.onerror=()=>{d.close();resolve([null,null])}}});
    window.__housingStorage.observe=async()=>{let w=null,wb=null;if(name.startsWith('__JUN_PROFILES_V1__:')){const p=JSON.parse(name.slice('__JUN_PROFILES_V1__:'.length)).free;w=p?.latest??null;wb=p?.backup??null}const d=offlineMode==='private'?[null,null]:await observeDB();return {ls:nativeGet.call(localRef,key),lb:nativeGet.call(localRef,back),ss:nativeGet.call(privateRef,key),sb:nativeGet.call(privateRef,back),w,wb,idb:d[0],idbBackup:d[1]}};
    if(offlineMode){Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('all shared localStorage denied','SecurityError')}});if(offlineMode==='private'){Object.defineProperty(navigator,'locks',{configurable:true,value:undefined});Object.defineProperty(window,'indexedDB',{configurable:true,value:undefined})}}
  },{KEY,oldFree,oldStory,future,offline,seed,prior});
  await ctx.route(/^http:\/\/localhost\//,r=>new URL(r.request().url()).pathname==='/__housing-seed/'?r.fulfill({body:'<!doctype html>isolated fixture seed',contentType:'text/html'}):r.fulfill({path:html,contentType:'text/html; charset=utf-8'}));
  const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
  if(offline==='idb'){
    await p.goto(origin+'__housing-seed/');await p.evaluate(({key,seed,prior})=>new Promise((resolve,reject)=>{const q=indexedDB.open('JunchanAutoSaveDB',1);q.onupgradeneeded=()=>q.result.createObjectStore('saves');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction('saves','readwrite'),s=t.objectStore('saves');s.put(JSON.stringify(seed),key);s.put(JSON.stringify(prior),key+'::backup');t.oncomplete=()=>{d.close();resolve()};t.onabort=t.onerror=()=>{d.close();reject(t.error)}}}),{key:KEY+'::free_life_v1',seed,prior});
  }
  await p.goto(origin+(mode==='free'?'?mode=free'+(offline?'&housingOffline='+offline:''):''));
  const get=async()=>{await waitForSaveCore(p);return p.evaluate(()=>{
    const c=window.__JUN_CORE,s=c.getSave(),h=window.__JUN_HOUSING;
    return {mode:c.mode,wallet:s.walletYen,day:s.day,slot:s.rpg.timeSlot,property:h.current(s).id,
      weekly:h.weeklyRent(s),ledger:s.cashLedger.length,deposit:h.state(s).deposit,diary:s.rpg.diary,
      savings:s.lifeSavings,basket:s.rpg.onomichi?.basket,owned:h.state(s).owned};
  })};
  const tap=id=>p.locator('#'+id).click();
  const close=async()=>{
    if(await p.locator('#rpgSubView.open').count()){
      await tap('subViewBackBtn');
      await p.locator('#rpgSubView.open').waitFor({state:'detached'});
    }
  };
  const shot=async name=>{if(out)await p.screenshot({path:path.join(out,name+'-'+width+'.png')})};
  return {ctx,p,errors,get,tap,close,shot};
}

(async()=>{
  const b=await chromium.launch();
  try{
    const a=await make(b);
    const {p,get,tap,close,shot}=a;
    assert.equal((await get()).property,'original');
    assert.equal((await get()).weekly,28000);
    assert.equal((await get()).wallet,oldFree.walletYen);
    await tap('titleContinueBtn');
    if(await p.locator('#wakeUpStartBtn').isVisible())await tap('wakeUpStartBtn');
    await close();await tap('navPhoneBtn');await tap('phoneHousingBtn');
    assert.equal(await p.locator('section[data-property]').count(),7);
    await shot('seven-properties');
    await tap('housingPreview-harbor-studio');await tap('housingReviewBtn');
    await shot('confirmed-price');
    assert.match(await p.locator('.om-housing').textContent(),/¥18,000/);
    await tap('housingCancelBtn');
    assert.equal((await get()).wallet,oldFree.walletYen);
    await tap('housingReviewBtn');
    // Two events delivered with no frame between them: one mutation only.
    await p.locator('#housingCommitBtn').evaluate(btn=>{btn.click();btn.click()});
    await p.locator('#housingHomeBtn').waitFor({state:'visible'});
    const rented=await get();
    assert.equal(rented.wallet,oldFree.walletYen-30000);
    assert.equal(rented.property,'harbor-studio');
    assert.equal(rented.deposit,18000);
    assert.equal(rented.weekly,24000);
    assert.equal(rented.savings,oldFree.lifeSavings);
    assert.deepEqual(rented.basket,[1]);
    assert.equal(rented.ledger,1);
    assert.equal(rented.day,7);
    await tap('housingHomeBtn');
    await p.locator('#subViewTitle').filter({hasText:'渡船場のワンルーム'}).waitFor({state:'visible'});
    await shot('new-home');
    await tap('homeHousingBtn');
    await tap('housingPreview-original');await tap('housingReviewBtn');await tap('housingCommitBtn');
    await p.locator('#housingHomeBtn').waitFor({state:'visible'});
    assert.equal((await get()).wallet,oldFree.walletYen-12000);
    assert.equal((await get()).property,'original');
    assert.equal((await get()).deposit,0);
    await close();
    // Buy via the ordinary multi-step radio-less quote again, not a save edit.
    await tap('navPhoneBtn');await tap('phoneHousingBtn');
    await tap('housingPreview-cedar-townhouse');await tap('housingReviewBtn');await tap('housingCommitBtn');
    await p.locator('#housingHomeBtn').waitFor({state:'visible'});
    const purchased=await get();
    assert.equal(purchased.wallet,oldFree.walletYen-12000-668000);
    assert.deepEqual(purchased.owned,['cedar-townhouse']);
    assert.equal(purchased.weekly,6200);
    await p.reload();
    assert.equal((await get()).property,'cedar-townhouse');
    const morning=await p.evaluate(()=>{
      const c=__JUN_CORE,s=c.getSave();s.rpg.timeSlot=4;s.rpg.momFoodDays=0;
      const wallet=s.walletYen;
      __JUN_RPG.advanceTimeSlot(1,{skipHappening:true,skipHospitalCheck:true});
      return {day:s.day,paid:wallet-s.walletYen};
    });
    assert.deepEqual(morning,{day:8,paid:7200});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    assert.deepEqual(a.errors,[]);
    await a.ctx.close();

    // Storage variants use real browser Storage and IndexedDB. Each
    // context isolates previous IDB/profile records and failure injection.
    for(const variant of ['local','session','idb','all','drift','future','story','offline-private','offline-idb']){
      const offline=variant==='offline-private'?'private':variant==='offline-idb'?'idb':'';
      const app=await make(b,variant==='story'?'story':'free',variant==='future',offline);
      if(variant==='future'){
        // New Free admission protects the invalid record before exposing any
        // Core. The historical canReplace=false expectation becomes no Core.
        await app.p.locator('#junFreeSaveBlocked').waitFor();
        const protectedRaw=await app.p.evaluate(()=>({core:typeof window.__JUN_CORE,raw:localStorage.getItem('junchan_gamble_rpg_v7::free_life_v1'),trace:__housingStorage.trace}));
        assert.equal(protectedRaw.core,'undefined');assert.equal(protectedRaw.raw,JSON.stringify({...oldFree,version:99}));assert.equal(protectedRaw.trace.filter(e=>e.kind==='storage-attempt'||e.kind==='idb-put').length,0);
        await app.p.waitForTimeout(2700);assert.equal(await app.p.evaluate(()=>localStorage.getItem('junchan_gamble_rpg_v7::free_life_v1')),protectedRaw.raw);
        assert.deepEqual(app.errors,[]);console.log('HOUSING_STORAGE_OK',variant,{blockedBeforeCore:true,unchanged:true});await app.ctx.close();continue;
      }
      await waitForSaveCore(app.p);
      if(!offline&&variant!=='story'){
        // Migration is a real shared commit; do not inject the storage fault
        // until all legitimate starting mirrors actually agree.
        await app.p.waitForFunction(async()=>{const m=await __housingStorage.observe();return typeof m.ls==='string'&&[m.ss,m.w,m.idb].every(x=>x===m.ls)&&typeof m.lb==='string'&&[m.sb,m.wb,m.idbBackup].every(x=>x===m.lb)},null,{timeout:10000});
      }
      const result=await app.p.evaluate(async variant=>{
        const beforeRaw=await __housingStorage.observe(),traceStart=__housingStorage.trace.length;
        Object.assign(__housingStorage,{
          local:['session','idb','all','drift'].includes(variant),
          session:['local','idb','all','drift'].includes(variant),
          name:['local','session','idb','all','drift'].includes(variant),
          idb:['local','session','all'].includes(variant),
          drift:variant==='drift'
        });
        const c=__JUN_CORE,h=__JUN_HOUSING,initial=c.getSave(),before=initial.walletYen,oldHome=h.current(initial).id;
        const q=h.quote(initial,'market-flat'),concurrent=h.quote(initial,'hill-duplex');
        const [first,second]=await Promise.all([h.commit(c,q),h.commit(c,concurrent)]);
        const receiptAt=performance.timeOrigin+performance.now();
        const final=c.getSave(),afterRaw=await __housingStorage.observe();
        return {before,after:final.walletYen,oldHome,newHome:h.current(final).id,first:first.ok,second:second.ok,beforeRaw,afterRaw,receiptAt,
          trace:__housingStorage.trace.slice(traceStart),initialTrace:__housingStorage.trace.slice(0,traceStart),driftStillArmed:__housingStorage.drift,canReplace:c.canReplaceSave()};
      },variant);
      assert.equal(result.oldHome,'original');assert.equal(result.second,false,'no duplicate concurrent charge');
      const success=['local','offline-private','offline-idb'].includes(variant),homeWallet=raw=>{const p=JSON.parse(raw);return {home:p.rpg.housing?.active||'original',wallet:p.walletYen}};
      if(success){
        assert.equal(result.first,true,variant+' confirmed authority only');assert.equal(result.newHome,'market-flat');assert.equal(result.after,result.before-39500);
        if(variant==='local')assert.deepEqual(homeWallet(result.afterRaw.ls),{home:'market-flat',wallet:result.after});
        if(variant==='offline-private'){
          assert.equal(result.afterRaw.ls,null);assert.equal(result.afterRaw.idb,null);assert.equal(result.afterRaw.ss,result.afterRaw.w);assert.deepEqual(homeWallet(result.afterRaw.ss),{home:'market-flat',wallet:result.after});assert.equal([...result.initialTrace,...result.trace].filter(e=>e.kind==='idb-app-open'||e.kind==='unexpected-offline-local-attempt'||e.kind==='storage-success'&&e.side==='local').length,0);
        }
        if(variant==='offline-idb'){
          assert.equal(result.afterRaw.ls,null);assert.equal(result.afterRaw.ss,result.afterRaw.idb);assert.equal(result.afterRaw.w,result.afterRaw.idb);assert.deepEqual(homeWallet(result.afterRaw.idb),{home:'market-flat',wallet:result.after});
          const ev=result.trace,idx=x=>ev.indexOf(x),head='junchan_gamble_rpg_v7::free_life_v1',back=head+'::backup',p=ev.find(x=>x.kind==='idb-put'&&x.key===head&&x.raw===result.afterRaw.idb),b=ev.find(x=>x.kind==='idb-put'&&x.id===p?.id&&x.key===back);assert.ok(p&&b);assert.equal(b.raw,result.afterRaw.idbBackup);
          const term=ev.find(x=>x.kind==='idb-complete'&&x.id===p.id);assert.ok(term?.trusted&&term.mode==='readwrite');
          for(const put of [p,b]){const q=ev.find(x=>x.kind==='idb-put-success'&&x.id===put.id&&x.request===put.request&&x.key===put.key);assert.ok(q?.trusted&&q.raw===put.raw&&q.resultKey===put.key&&idx(put)<idx(q)&&idx(q)<idx(term))}
          const reads=ev.filter(x=>x.kind==='idb-tx'&&x.db==='JunchanAutoSaveDB'&&x.mode==='readonly'&&idx(x)>idx(term)&&x.at<=result.receiptAt);assert.equal(reads.length,2);assert.notEqual(reads[0].id,reads[1].id);
          const done=reads.map(t=>{const e=ev.find(x=>x.kind==='idb-complete'&&x.id===t.id);assert.ok(e?.trusted&&e.at<=result.receiptAt);for(const [k,v]of [[head,p.raw],[back,b.raw]]){const q=ev.filter(x=>x.kind==='idb-get-success'&&x.id===t.id&&x.key===k);assert.equal(q.length,1);assert.ok(q[0].trusted&&q[0].raw===v&&idx(t)<idx(q[0])&&idx(q[0])<idx(e));const call=ev.find(x=>x.kind==='idb-get'&&x.id===t.id&&x.request===q[0].request&&x.key===k);assert.ok(call&&idx(call)<idx(q[0]))}return e});
          const writes=ev.filter(e=>e.kind==='storage-attempt'&&e.side==='session'&&[head,back].includes(e.key)||e.kind==='storage-success'&&e.side==='session'&&[head,back].includes(e.key)||e.kind==='name-attempt'||e.kind==='name-success');assert.ok(writes.length>=4);assert.ok(writes.every(e=>idx(done[0])<idx(e)&&idx(e)<idx(reads[1])));assert.ok(ev.some(e=>e.kind==='storage-success'&&e.side==='session'&&e.key===head&&e.readback===p.raw));assert.ok(ev.some(e=>e.kind==='name-success'&&e.raw===p.raw));assert.ok(done[1].at<=result.receiptAt);
        }
      }else{
        // No private mirror or IDB alone may report success while an
        // accessible authoritative shared localStorage head rejected writes.
        assert.equal(result.first,false,variant+' cannot transact');assert.equal(result.newHome,'original');assert.equal(result.after,result.before);
        if(variant!=='story'){
          assert.deepEqual(result.afterRaw,result.beforeRaw,'every saved raw is unchanged on rejected authoritative commit');
          assert.equal(result.canReplace,false,'uncertain accessible shared write stops this owner');
          assert.equal(result.trace.filter(e=>e.kind==='storage-success'||e.kind==='idb-put'||e.kind==='name-success').length,0,'no private or IDB success after failed shared authority');
          if(variant==='drift')assert.equal(result.driftStillArmed,true,'old IDB-only drift hook must not be reached');
        }
      }
      if(variant==='story'){
        const story=await app.p.evaluate(()=>{
          const c=__JUN_CORE,s=c.getSave(),old=s.walletYen;
          __JUN_RPG.advanceTimeSlot(1,{skipHappening:true,skipHospitalCheck:true});
          return {day:s.day,paid:old-s.walletYen,deadline:c.mode,active:__JUN_HOUSING.current(s).id};
        });
        assert.deepEqual(story,{day:8,paid:29000,deadline:'story',active:'original'});
      }
      assert.deepEqual(app.errors,[]);
      console.log('HOUSING_STORAGE_OK',variant,JSON.stringify({before:result.before,after:result.after,first:result.first,second:result.second,newHome:result.newHome,sharedAuthority:success,receiptAt:result.receiptAt}));
      await app.ctx.close();
    }
    console.log('HOUSING_ENTRY_OK',width,'legacy old room, seven properties, cancel, rent/refund, purchase, reload, weekly cost');
  }finally{await b.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
