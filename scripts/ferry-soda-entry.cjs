'use strict';
// Exercises the normal entry, controls and storage on the offline single HTML.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const file=path.resolve(process.env.SODA_HTML||path.join(__dirname,'../index.html'));
const desktop={width:1365,height:900},mobile={width:390,height:844},short={width:320,height:568};
const origin='http://localhost/';
const shotDir=process.env.SODA_SHOTS;
if(shotDir)fs.mkdirSync(shotDir,{recursive:true});
async function test(browser,viewport,legacy) {
  const touch=viewport.width<600, textOnly=viewport.width===320;
  const context=await browser.newContext({viewport,hasTouch:touch,offline:true,reducedMotion:'reduce'});
  try {
    if(textOnly)await context.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        if(/webgl/i.test(kind)||this.classList.contains('ferry-canvas'))return null;
        return original.call(this,kind,...args);
      };
    });
    // Start a genuine previous-build save before switching to the new HTML.
    let old=legacy&&process.env.SODA_BASELINE;
    await context.route('**/*',r=>new URL(r.request().url()).href.startsWith(origin)&&new URL(r.request().url()).pathname==='/'?
      r.fulfill({path:old||file,contentType:'text/html; charset=utf-8'}):r.abort());
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(25_000);
    const Q=id=>page.locator('#'+id);
    const hit=id=>touch?Q(id).tap():Q(id).click();
    const snap=()=>page.evaluate(()=>{
      const s=__JUN_CORE.getSave();
      return {cash:s.walletYen,hp:s.rpg.hp,slot:s.rpg.timeSlot,day:s.day,bottle:s.rpg.islandLemonSoda===true,
        ledger:(s.cashLedger||[]).slice(-1)[0]??null,version:s.version};
    });
    // The first checkout cancellation must survive a reload before another
    // action can mask a bad write. Autosave timestamps are not wallet data.
    const cancelProjection=()=>page.evaluate(async()=>{
      const key='junchan_gamble_rpg_v7::free_life_v1';
      const project=s=>s&&({
        cash:s.walletYen,hp:s.rpg.hp,day:s.day,clock:s.clockMin,slot:s.rpg.timeSlot,
        bottle:s.rpg.islandLemonSoda===true,ledger:s.cashLedger??[]
      });
      const persisted=await new Promise((resolve,reject)=>{
        const req=indexedDB.open('JunchanAutoSaveDB',1);
        req.onerror=()=>reject(req.error);
        req.onupgradeneeded=()=>req.transaction.abort();
        req.onsuccess=()=>{
          const db=req.result,tx=db.transaction('saves','readonly');
          const get=tx.objectStore('saves').get(key);
          tx.oncomplete=()=>{db.close();resolve(get.result?JSON.parse(get.result):null);};
          tx.onabort=()=>{db.close();reject(tx.error);};
        };
      });
      return {
        live:project(__JUN_CORE.getSave()),
        local:project(JSON.parse(localStorage.getItem(key))),idb:project(persisted)
      };
    });
    const patch=values=>page.evaluate(values=>{
      const core=__JUN_CORE,s=core.getSave();if(values.cash!==undefined)s.walletYen=values.cash;
      if(values.hp!==undefined)s.rpg.hp=values.hp;core.persist(false);core.syncAll();
    },values);
    const look=async()=>{
      await hit('navWarpBtn');await hit('locQuay');await hit('quayFerry');
      for(let i=0;i<4;i++)await hit('ferryPrimary');
      await hit('ferrySecondary');await hit('ferrySecondary');
      await page.locator('.ferry-local[data-phase="shop"]').waitFor();
      await hit('ferryPrimary');
    };
    const sameTime=(a,b)=>{for(const k of ['slot','day','version'])assert.equal(b[k],a[k],k);};
    const double=async id=>{
      if(touch) {
        // Real touch activation followed by a rapid repeat at the same coordinates.
        await Q(id).scrollIntoViewIfNeeded();
        const r=await Q(id).boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
        await page.touchscreen.tap(x,y);await page.touchscreen.tap(x,y);
      } else await Q(id).dblclick();
    };
    const bag=async()=>{await hit('navPhoneBtn');await hit('phoneBagBtn');};
    const shot=async(name,id)=>{
      if(shotDir)await Q(id).screenshot({path:path.join(shotDir,name+'-'+viewport.width+'.png')});
    };
    const quote=async()=>{
      assert.match(await Q('ferrySodaQuote').innerText(),/¥180/);
      await hit('ferrySodaQuote');
      assert.match(await Q('ferrySodaTerms').innerText(),/¥180/);
      const fits=await Q('ferrySodaCheckout').evaluate(el=>[el,...el.querySelectorAll('button')].every((node,i)=>{
        const box=node.getBoundingClientRect();
        return box.left>=0&&box.right<=innerWidth&&node.scrollWidth<=node.clientWidth+1&&(!i||box.height>=44);
      }));
      assert.equal(fits,true,'no horizontal clipping; all purchase tap targets ≥44px');
    };
    await page.goto(origin);await hit('modeFreeLink');await page.waitForURL('**/?mode=free');
    await hit('titleNewGameBtn');await hit('wakeUpStartBtn');await hit('subViewBackBtn');
    if(old) {
      await page.evaluate(()=>__JUN_CORE.persist(false));old=false;await page.reload();await hit('titleContinueBtn');
      assert.equal((await snap()).bottle,false);
    }
    await patch({hp:75});const baseline=await snap();
    let cancellation;
    if(viewport.width===390){
      // Wait for the pre-existing async mirror to catch the legitimate setup.
      const limit=Date.now()+5000;
      do{
        cancellation=await cancelProjection();
        if(cancellation.idb?.hp===baseline.hp)break;
        if(Date.now()>limit)assert.fail('first-cancel baseline did not reach IndexedDB');
        await page.waitForTimeout(25);
      }while(true);
      assert.deepEqual(cancellation.local,cancellation.live,'first-cancel baseline local');
      assert.deepEqual(cancellation.idb,cancellation.live,'first-cancel baseline mirror');
    }
    await look();assert.deepEqual(await snap(),baseline,'free trip and browsing do not settle or move time');
    await quote();await shot('checkout','ferrySodaCheckout');await hit('ferrySodaCancel');
    assert.deepEqual(await snap(),baseline,'cancel leaves economy and save untouched');
    if(cancellation){
      assert.deepEqual(await cancelProjection(),cancellation,'first-cancel durable projection before reload');
      await page.reload();await hit('titleContinueBtn');
      assert.deepEqual(await cancelProjection(),cancellation,'first-cancel durable projection after Continue');
      console.log('FERRY_FIRST_CANCEL_DURABLE_OK',viewport.width);
      await look();
    }
    await quote();await double('ferrySodaCarry');
    await Q('ferrySodaReceipt').getByText(/持ち物に1本入れました/).waitFor();
    const carried=await snap();
    await shot("receipt","ferrySodaReceipt");
    assert.equal(carried.cash,baseline.cash-180);assert.equal(carried.hp,75);assert.equal(carried.bottle,true);sameTime(baseline,carried);
    assert.deepEqual(carried.ledger,{day:carried.day,delta:-180,balance:carried.cash});
    await quote();assert.equal(await Q('ferrySodaCarry').isDisabled(),true);await hit('ferrySodaCancel');
    await page.reload();await hit('titleContinueBtn');assert.deepEqual(await snap(),carried);
    await bag();await shot('bag','phoneSodaDrink');await hit('phoneSodaDrink');
    await Q('phoneSodaDrink').waitFor({state:'hidden'});
    const drank=await snap();assert.equal(drank.cash,carried.cash);assert.equal(drank.bottle,false);assert.equal(drank.hp,81);sameTime(carried,drank);
    await page.reload();await hit('titleContinueBtn');assert.deepEqual(await snap(),drank);
    await look();
    await patch({cash:179,hp:98});const shortFunds=await snap();
    await quote();
    assert.match(await Q('ferrySodaTerms').innerText(),/所持金が足りません/);
    assert.equal(await Q('ferrySodaHere').isDisabled(),true);assert.equal(await Q('ferrySodaCarry').isDisabled(),true);
    await hit('ferrySodaCancel');assert.deepEqual(await snap(),shortFunds);
    await patch({cash:180});await quote();
    await hit('ferrySodaHere');
    await Q('ferrySodaReceipt').getByText(/HP＋2/).waitFor();
    await page.locator('.ferry-local[data-phase="pier"][data-side="1"][data-observation="1"]').waitFor();
    const onSite=await snap();assert.equal(onSite.cash,0);assert.equal(onSite.hp,100);assert.equal(onSite.bottle,false);sameTime(drank,onSite);
    assert.deepEqual(errors,[]);
    console.log('FERRY_SODA_ENTRY_OK',JSON.stringify({width:viewport.width,touch,textOnly,priorBuild:Boolean(legacy&&process.env.SODA_BASELINE),carry:1,charge:180,storedAfterReload:true,insufficient:179,exact:180,hpCap:100}));
  }finally{await context.close();}
}
(async()=>{
 const browser=await chromium.launch({ ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--disable-accelerated-2d-canvas'] });
 try{
   for(const [vp,legacy] of [[desktop,false],[mobile,true],[short,false]])if(!process.env.SODA_WIDTH||Number(process.env.SODA_WIDTH)===vp.width)await test(browser,vp,legacy);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
