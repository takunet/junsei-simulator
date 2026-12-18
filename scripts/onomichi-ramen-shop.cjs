/* Browser controls: Free life => town => seaside => ramen counter. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const key='junchan_gamble_rpg_v7';
const file=process.env.RAMEN_HTML||path.join(__dirname,'../index.html');
const allWidths=[320,360,390,430,768,1365];
const widths=process.env.RAMEN_WIDTH ? [Number(process.env.RAMEN_WIDTH)] : allWidths;
(async()=>{
 const b=await chromium.launch(process.env.RAMEN_CHROME?{executablePath:process.env.RAMEN_CHROME,args:['--no-sandbox']}:{});
 try{
  for(const width of widths){
   const c=await b.newContext({offline:true,viewport:{width,height:width===320?568:840},hasTouch:width<600,reducedMotion:width===320?'reduce':'no-preference',locale:'ja',...(process.env.RAMEN_VIDEO&&width===390?{recordVideo:{dir:process.env.RAMEN_VIDEO,size:{width:390,height:840}}}:{})});
   await c.addInitScript(({key,width})=>{
    const data=(gameMode,walletYen)=>({version:5,gameMode,day:3,walletYen,rpg:{career:'student',hp:57,timeSlot:0,prologueSeen:true,diary:['旧形式の日記']},settings:{bgmEnabled:false}});
    if(!localStorage.getItem(key+'::free_life_v1'))localStorage.setItem(key+'::free_life_v1',JSON.stringify(data('free',3300)));
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(data('story',3500)));
    if(width===320){
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(n,...args){
        return /webgl/i.test(n)?null:original.call(this,n,...args);
      };
    }
   },{key,width});
   let outbound=0;
   await c.route('**/*',r=>{
    if(new URL(r.request().url()).hostname==='localhost')return r.fulfill({path:file,contentType:'text/html; charset=utf-8'});
    outbound++;return r.abort();
   });
   const p=await c.newPage(),errs=[];
   p.on('pageerror',e=>errs.push(e.message));
   const loc=id=>p.locator('#'+id);
   const click=(id,method=width<600?'tap':'click')=>loc(id)[method]();
   const shot=tag=>process.env.RAMEN_SHOTS&&width===390?p.screenshot({path:path.join(process.env.RAMEN_SHOTS,tag+'.png')}):null;
   async function start(mode){
    await p.goto('http://localhost/'+(mode==='free'?'?mode=free':''));
    await click('titleContinueBtn');
    for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await loc(id).isVisible())await click(id);
    if(await p.locator('#rpgSubView.open').count())await click('subViewBackBtn');
   }
   async function quay(){await click('navWarpBtn');await click('locQuay');await loc('quayFishing').waitFor();}
   async function shop(){await click('quayRamen');await loc('ramenShopAction').waitFor();}
   const state=()=>p.evaluate(()=>{
    const s=__JUN_CORE.getSave(),r=s.rpg,c=window.__JUN_TOWN_CLOCK.read(s);
    return {mode:s.gameMode,wallet:s.walletYen,hp:r.hp,slot:r.timeSlot,day:s.day,stock:(r.portDays?.stock??null),clockMin:s.clockMin,town:c?.label,meal:r.portDays?.meals??0,last:r.portDays?.lastMeal??null,receipts:r.diary.filter(t=>t.includes('中華そば 潮路')).length,ledger:s.cashLedger};
   });
   async function order(){
    if(width===320)await loc('ramenShopAction').press('Enter');else await click('ramenShopAction');
   }
   async function ready(){await p.getByRole('button',{name:'¥720を払って食べる'}).waitFor();}
   await start('free');await quay();
   const before=await state();
   if(process.env.RAMEN_BASE){assert.equal(await loc('quayRamen').count(),0);await shot('old');await c.close();continue;}
   await shop();await shot('menu');
   assert.deepEqual(await state(),before,'arrival is free');
   if(width===390){
     await order();
     const back=loc('subViewBackBtn');
     await back.press('Escape');
     await loc('quayRamen').waitFor();
     assert.deepEqual(await state(),before,'leaving while cooking is free');
     await shop();
   }
   await order();await ready();
   assert.deepEqual(await state(),before,'serving is not a charge');
   await shot('bowl');
   assert.ok(await p.locator('.rs-art').isVisible());
   assert.equal(await p.locator('.rs-shop').evaluate(e=>e.scrollWidth<=e.clientWidth),true);
   if(process.env.RAMEN_VIDEO&&width===390)await p.waitForTimeout(1100);
   await click('ramenShopAction');
   await p.getByText(/ごちそうさま。¥720/).waitFor();
   if(width===390)await loc('ramenShopAction').evaluate(b=>{for(let i=0;i<12;i++)b.click();});
   const paid=await state();
   assert.equal(paid.wallet,before.wallet-720);assert.equal(paid.hp,Math.min(100,before.hp+24));
   assert.equal(paid.meal,before.meal+1);assert.equal(paid.receipts,before.receipts+1);
   assert.equal(paid.town,'09:15');assert.equal(paid.clockMin,before.clockMin);assert.equal(paid.slot,before.slot);
   assert.equal(paid.ledger.length,before.ledger.length+1);
   assert.deepEqual(paid.ledger.at(-1),{day:paid.day,delta:-720,balance:paid.wallet});
   await shot('paid');
   if(process.env.RAMEN_VIDEO&&width===390)await p.waitForTimeout(1800);
   await click('subViewBackBtn');await loc('quayRamen').waitFor();
   await shop();
   assert.deepEqual(await state(),paid,'re-entry is free');
   assert.equal(await loc('ramenShopAction').textContent(),'注文する');
   if(width===390&&!process.env.RAMEN_VIDEO){
    await start('free');
    const resumed=await state();
    assert.deepEqual(resumed,paid,'paid receipt survives reload once');
    await click('navPhoneBtn');await click('phoneLedgerBtn');
    const ledger=p.locator('#subViewBody');
    await ledger.getByText('決済履歴').waitFor();
    assert.equal(await ledger.locator('dd').filter({hasText:/^−¥720$/}).count(),1);
    assert.deepEqual(await state(),paid,'opening the ledger leaves the payment alone');
    await click('subViewBackBtn');
    await quay();
    // Seed an existing valid town clock at slot edge. All actions through UI.
    await p.evaluate(()=>{
      const s=__JUN_CORE.getSave();
      s.rpg.townClockAt=(s.day-1)*1440+235;
    });
    const edge=await state();
    await shop();await order();await ready();await click('ramenShopAction');
    const after=await state();
    assert.equal(after.town,'13:00');assert.equal(after.slot,1);assert.equal(after.day,edge.day);
    assert.equal(after.wallet,edge.wallet-720);assert.equal(after.hp,100);
    assert.deepEqual(after.ledger.at(-1),{day:after.day,delta:-720,balance:after.wallet});
    assert.equal(after.ledger.length,edge.ledger.length+1);
    assert.equal(after.last,(after.day-1)*5+after.slot+1,'fullness belongs to arrival slot');
    await click('subViewBackBtn');await loc('quayRamen').waitFor();
    const poor=await p.evaluate(()=>{const s=__JUN_CORE.getSave();s.walletYen=719;return s.walletYen;});
    assert.equal(poor,719);
    await shop();assert.equal(await loc('ramenShopAction').isDisabled(),true);
    await click('subViewBackBtn');await loc('quayRamen').waitFor();
    await p.evaluate(()=>{const s=__JUN_CORE.getSave();s.rpg.timeSlot=4;});
    await shop();assert.match(await p.locator('.rs-status').textContent(),/閉店/);
    await start('story');await quay();
    assert.equal(await loc('quayRamen').count(),0,'Story route unchanged');
    assert.equal((await state()).wallet,3500,'Story wallet unchanged');
   }
   assert.equal(outbound,0);assert.deepEqual(errs,[]);
   console.log('RAMEN_SHOP_OK',width,paid.town,paid.wallet,paid.meal);
   await c.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
