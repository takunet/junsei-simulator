// A real Free Life home sleep and phone route, with isolated storage.
'use strict';
const assert=require('node:assert/strict'), path=require('node:path'), {chromium}=require('playwright');
const target=process.env.JUNSEI_PAGES_URL; if(!target?.startsWith('https://takunet.github.io/junsei-simulator/'))throw Error('Expected the official Pages URL');
(async()=>{
 const b=await chromium.launch();
 try{
  const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(14000);
  const tap=id=>p.locator('#'+id).tap();
  const read=()=>p.evaluate(()=>{const s=__JUN_CORE.getSave();return {day:s.day,wallet:s.walletYen,ledger:s.cashLedger};});
  const url=new URL(target); url.searchParams.set('mode','free'); const data=await p.goto(url.toString(),{waitUntil:'domcontentloaded',timeout:90000}); assert.equal(data.status(),200);
  await tap('titleNewGameBtn');await tap('wakeUpStartBtn');
  const old=await read();assert.equal(old.day,1);
  await tap('sleepNextDayBtn');await tap('morningRiseBtn');
  await p.locator('#rpgSubView.open .apt-first-actions').waitFor({state:'visible'});
  const after=await read();assert.equal(after.day,2);assert.equal(after.wallet,old.wallet-1000);
  await tap('subViewBackBtn');await tap('navPhoneBtn');await tap('phoneLedgerBtn');
  const details=p.locator('#pocketLedgerDawn');
  assert.match(await details.innerText(),/食費・雑費\s*-¥1,000/);
  assert.match(await p.locator('#subViewBody').innerText(),/直近の朝の内訳｜DAY 2/);
  assert.equal(await details.locator('li').filter({hasText:'食費・雑費'}).count(),1);
  assert.deepEqual(await read(),after,'opening the expense breakdown must not add another ledger entry or change cash');
  assert.deepEqual(errors,[]);
  console.log('DAWN_LEDGER_ENTRY_OK',JSON.stringify({day:after.day,delta:after.wallet-old.wallet}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
