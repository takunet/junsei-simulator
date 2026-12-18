'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {livingOutlook}=require('../src/onomichi_ledger.js');
const home={kind:'original',weekly:28000},catalog=[{id:'rice',price:120},{id:'egg',price:90}];
const save=Object.freeze({gameMode:'free',walletYen:30000,day:7,rentArrears:2500});
assert.deepEqual(livingOutlook(save,home,8,catalog),{wallet:30000,due:8,weekly:28000,kind:'rent',basket:210,arrears:2500,total:28000,balance:2000});
assert.equal(livingOutlook(save,home,8,catalog,{basket:true,arrears:true}).balance,-710);
assert.equal(livingOutlook(save,{kind:'sale',weekly:6200},8,catalog,{arrears:true}).balance,21300);
assert.equal(livingOutlook(save,home,8,[],{basket:true}).total,28000);
assert.equal(livingOutlook({...save,gameMode:'story'},home,8,catalog),null);
assert.equal(livingOutlook(save,home,7,catalog),null);
assert.equal(livingOutlook({...save,walletYen:Infinity},home,8,catalog),null);
if(process.argv.includes('--node-only')){console.log('LIVING_OUTLOOK_MODEL_OK');process.exit(0)}
const {chromium}=require('playwright');
const file=process.env.LIVING_OUTLOOK_HTML||path.join(__dirname,'../index.html');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.LIVING_OUTLOOK_CHROME||undefined,args:['--disable-webgl','--disable-gpu']});
 try{
  for(const width of (process.env.LIVING_OUTLOOK_WIDTHS||'320,360,390,430,768,1365').split(',').map(Number)){
   const height=width===320?568:840;
   const touch=width<=430;
   const c=await browser.newContext({offline:true,viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'});
   try{
    const p=await c.newPage(),events=[];p.on('pageerror',e=>events.push(e.message));p.setDefaultTimeout(20000);
    const origin='http://localhost/';
    let outbound=0;
    await c.route('**/*',r=>{
      if(r.request().url().startsWith(origin))return r.fulfill({path:file,contentType:'text/html'});
      outbound++;return r.abort();
    });
    const key='junchan_gamble_rpg_v7';
    await c.addInitScript(key=>{
      const d=(gameMode=>({version:5,gameMode,day:7,walletYen:30000,rentArrears:2500,
        lifeSavings:9000,rpg:{prologueSeen:true,hp:60,timeSlot:0,career:'student',diary:[]}}));
      if(!localStorage.getItem(key+'::free_life_v1'))localStorage.setItem(key+'::free_life_v1',JSON.stringify(d('free')));
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(d('story')));
    },key);
    const L=id=>p.locator('#'+id);
    const hit=locator=>touch?locator.tap():locator.click();
    const named=id=>hit(L(id));
    async function boot(mode){
      await p.goto(origin+(mode==='free'?'?mode=free':''));
      await named('titleContinueBtn');
      for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await L(id).isVisible())await named(id);
      if(await p.locator('#rpgSubView.open').isVisible())await named('subViewBackBtn');
    }
    const snap=()=>p.evaluate(()=>{
      const copy=JSON.parse(JSON.stringify(window.__JUN_CORE.getSave()));
      delete copy.lastSavedAt;
      return copy;
    });
    await boot('free');const before=await snap();assert.equal(before.walletYen,30000);assert.equal(before.lifeSavings,9000);
    await named('navPhoneBtn');await named('phoneLedgerBtn');
    const panel=L('pocketLivingOutlook');
    if(process.env.LIVING_OUTLOOK_BASE){assert.equal(await panel.count(),0);continue;}
    assert.equal(await panel.isVisible(),true);
    assert.equal(await panel.getAttribute('open'),null);
    await hit(panel.locator('summary'));
    const text=(id,str)=>L(id).filter({hasText:str}).waitFor();
    await text('livingOutlookRows','DAY 8 朝の家賃');
    await text('livingOutlookResult','¥2,000 残る');
    const select=async id=>{
      const option=L(id);
      if(!touch){await option.focus();await option.press('Space');}
      else await hit(p.locator('label').filter({has:option}));
      assert.equal(await option.isChecked(),true);
    };
    await select('livingOutlookFood');await text('livingOutlookResult','¥1,790 残る');
    await select('livingOutlookPast');await text('livingOutlookResult','¥710 足りません');
    assert.equal(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+2),true);
    for(const id of ['livingOutlookFood','livingOutlookPast'])assert.ok(await L(id).locator('..').evaluate(e=>e.getBoundingClientRect().height>=44));
    assert.deepEqual(await snap(),before,'what-if leaves the whole live save untouched');
    if(width===390){
      if(process.env.LIVING_OUTLOOK_SHOT)await panel.screenshot({path:process.env.LIVING_OUTLOOK_SHOT});
      await p.reload();await named('titleContinueBtn');await named('navPhoneBtn');await named('phoneLedgerBtn');
      await hit(panel.locator('summary'));await text('livingOutlookResult','¥2,000 残る');
      assert.deepEqual(await snap(),before,'what-if choices are not saved');
      await boot('story');await named('navPhoneBtn');await named('phoneLedgerBtn');
      assert.equal(await panel.count(),0,'Story does not receive the offer');
      assert.equal((await snap()).walletYen,30000);
    }
    assert.deepEqual(events,[]);assert.equal(outbound,0);
    console.log('LIVING_OUTLOOK_BROWSER_OK',width,touch?'touch':'keyboard');
   }finally{await c.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
