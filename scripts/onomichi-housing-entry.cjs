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

async function make(browser,mode='free',future=false) {
  const ctx=await browser.newContext({offline:true,viewport:{width,height:800},hasTouch:width<600,reducedMotion:'reduce'});
  await ctx.addInitScript(({KEY,oldFree,oldStory,future})=>{
    const native=Storage.prototype.setItem;
    const key=KEY+'::free_life_v1';
    if(!localStorage.getItem(key))native.call(localStorage,key,JSON.stringify(future?{...oldFree,version:99}:oldFree));
    if(!localStorage.getItem(KEY))native.call(localStorage,KEY,JSON.stringify(oldStory));
    window.__housingStorage={local:false,session:false,name:false,idb:false,drift:false};
    Storage.prototype.setItem=function(k,value){
      if(String(k).includes('gamble_rpg') &&
        ((this===localStorage&&__housingStorage.local)||(this===sessionStorage&&__housingStorage.session))) throw Error('Fixture blocked write');
      return native.call(this,k,value);
    };
    const rawName=Object.getOwnPropertyDescriptor(window,'name');
    let name=window.name;
    Object.defineProperty(window,'name',{configurable:true,get:()=>name,set(value){
      if(__housingStorage.name)throw Error('Fixture blocked window.name');
      name=String(value);
      rawName?.set?.call(window,name);
    }});
    const old=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...rest){
      return /webgl/i.test(kind)?null:old.call(this,kind,...rest);
    };
    const transaction=IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction=function(names,type,...rest){
      if(type==='readwrite'&&__housingStorage.idb)throw Error('Fixture blocked IDB tx');
      return transaction.call(this,names,type,...rest);
    };
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(value,k){
      const request=put.call(this,value,k);
      if(__housingStorage.drift&&String(k).endsWith('::free_life_v1')&&
        typeof value==='string'&&value.includes('"active":"market-flat"')){
        __housingStorage.drift=false;
        __JUN_CORE.getSave().walletYen-=321;
      }
      return request;
    };
  },{KEY,oldFree,oldStory,future});
  await ctx.route(/^http:\/\/localhost\//,r=>r.fulfill({path:html,contentType:'text/html; charset=utf-8'}));
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin+(mode==='free'?'?mode=free':''));
  const get=()=>p.evaluate(()=>{
    const c=window.__JUN_CORE,s=c.getSave(),h=window.__JUN_HOUSING;
    return {mode:c.mode,wallet:s.walletYen,day:s.day,slot:s.rpg.timeSlot,property:h.current(s).id,
      weekly:h.weeklyRent(s),ledger:s.cashLedger.length,deposit:h.state(s).deposit,diary:s.rpg.diary,
      savings:s.lifeSavings,basket:s.rpg.onomichi?.basket,owned:h.state(s).owned};
  });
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
    for(const variant of ['local','session','idb','all','drift','future','story']){
      const app=await make(b,variant==='story'?'story':'free',variant==='future');
      const result=await app.p.evaluate(async variant=>{
        Object.assign(__housingStorage,{
          local:['session','idb','all','drift'].includes(variant),
          session:['local','idb','all','drift'].includes(variant),
          name:['local','session','idb','all','drift'].includes(variant),
          idb:['local','session','all'].includes(variant),
          drift:variant==='drift'
        });
        const c=__JUN_CORE,h=__JUN_HOUSING,initial=c.getSave();
        const before=initial.walletYen, oldHome=h.current(initial).id;
        const q=h.quote(initial,'market-flat'), concurrent=h.quote(initial,'hill-duplex');
        const [first,second]=await Promise.all([h.commit(c,q),h.commit(c,concurrent)]);
        const final=c.getSave();
        let stored=null;
        if(variant==='idb'||variant==='drift'){
          stored=await new Promise((resolve,reject)=>{
            const db=indexedDB.open('JunchanAutoSaveDB',1);
            db.onsuccess=()=>{
              const read=db.result.transaction('saves').objectStore('saves').get('junchan_gamble_rpg_v7::free_life_v1');
              read.onsuccess=()=>{db.result.close();resolve(JSON.parse(read.result))};
              read.onerror=()=>reject(read.error);
            };
            db.onerror=()=>reject(db.error);
          });
        }else if(variant==='local')stored=JSON.parse(localStorage.getItem('junchan_gamble_rpg_v7::free_life_v1'));
        else if(variant==='session')stored=JSON.parse(sessionStorage.getItem('junchan_gamble_rpg_v7::free_life_v1'));
        return {before,after:final.walletYen,oldHome,newHome:h.current(final).id,first:first.ok,second:second.ok,
          storage:stored&&{home:stored.rpg.housing?.active||'original',wallet:stored.walletYen},
          canReplace:c.canReplaceSave()};
      },variant);
      assert.equal(result.oldHome,'original');
      if(['local','session','idb'].includes(variant)){
        assert.equal(result.first,true,variant+' sufficient alone');
        assert.equal(result.second,false,variant+' no double charge');
        assert.equal(result.newHome,'market-flat');
        assert.equal(result.after,result.before-39500);
        assert.deepEqual(result.storage,{home:'market-flat',wallet:result.after});
      }else{
        assert.equal(result.first,false,variant+' cannot transact');
        assert.equal(result.second,false);
        assert.equal(result.newHome,'original');
        assert.equal(result.after,result.before-(variant==='drift'?321:0));
        if(variant==='drift')assert.deepEqual(result.storage,{home:'original',wallet:result.after});
        if(variant==='future')assert.equal(result.canReplace,false);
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
      console.log('HOUSING_STORAGE_OK',variant,JSON.stringify(result));
      await app.ctx.close();
    }
    console.log('HOUSING_ENTRY_OK',width,'legacy old room, seven properties, cancel, rent/refund, purchase, reload, weekly cost');
  }finally{await b.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
