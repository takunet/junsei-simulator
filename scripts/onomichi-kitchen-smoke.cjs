const waitForSaveCore=require('./save-admission-ready.cjs');
// Build first. This offline smoke drives the actual buttons, not cooking hooks.
// KITCHEN_HTML can pin a build; KITCHEN_CASE=ramen|fish isolates a flow.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const html=path.resolve(process.env.KITCHEN_HTML||path.join(__dirname,'..','index.html'));
const folder=process.env.KITCHEN_SHOTS;
const only=process.env.KITCHEN_CASE;
assert.ok(!only||['ramen','fish'].includes(only));
if(folder)fs.mkdirSync(folder,{recursive:true});
const origin='http://localhost/';
const storyKey='junchan_gamble_rpg_v7', freeKey=storyKey+'::free_life_v1';
const story={version:5,lastSavedAt:7000,day:6,walletYen:23450,junDebt:713000,rpg:{career:'student',prologueSeen:true,timeSlot:0,hp:80,portDays:{stock:[2,1,1,0]}}};
const save=(fish=[])=>({version:5,lastSavedAt:8000,gameMode:'free',day:3,walletYen:20000,junDebt:0,
  rpg:{career:'student',prologueSeen:true,timeSlot:0,hp:52,portDays:{stock:[0,0,0,0]},onomichi:{basket:fish,album:[...new Set(fish)]}}});
async function session(browser,width,fixture){
 const ctx=await browser.newContext({
  offline:true,hasTouch:width<520,viewport:{width,height:900},locale:'ja-JP',reducedMotion:'reduce',
  storageState:{cookies:[],origins:[{origin:'http://localhost',localStorage:[
    {name:freeKey,value:JSON.stringify(fixture)},{name:storyKey,value:JSON.stringify(story)}
  ]}]}
 });
 await ctx.route('**/*',r=>r.request().url().startsWith(origin)&&new URL(r.request().url()).pathname==='/'?
   r.fulfill({path:html,contentType:'text/html; charset=utf-8'}):r.abort());
 const p=await ctx.newPage(),errors=[],external=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))external.push(r.url())});
 p.setDefaultTimeout(14000);
 const q=id=>p.locator('#'+id);
 const click=id=>width<520?q(id).tap():q(id).click();
 const read=async()=>{await waitForSaveCore(p);return p.evaluate(()=>{
   const {mode,getSave}=__JUN_CORE,s=getSave(),r=s.rpg;
   return {mode,day:s.day,slot:r.timeSlot,cash:s.walletYen,hp:r.hp,basket:r.onomichi?.basket||[],
     stock:r.portDays?.stock||[],lots:r.portDays?.food?.lots||[],kitchen:r.portKitchen||null,cooked:r.portDays?.cooked||0};
 })};
 const home=async()=>{await click('navWarpBtn');await click('locHome');await q('port-kitchen').waitFor()};
 const fit=async()=>assert.equal(await p.locator('#subViewBody').evaluate(x=>x.scrollWidth<=x.clientWidth+2),true,'no horizontal modal overflow');
 const kitchen=async(kind,id)=>{await click('port-kitchen'); await click('port-cbook-'+kind); await click('port-recipe-'+id); await fit()};
 const purchase=async(food)=>{await click('port-memo-food-'+food);await click('port-confirm')};
 const tool=async(id)=>{
  await click('port-recipe-tools');await click('port-tool-'+id);await fit();
  // Stale double-submit checks run on the actual confirmation handler.
  await q('port-tool-confirm').evaluate(button=>{button.click();button.click()});
 };
 const done=async()=>{assert.deepEqual(errors,[]);assert.deepEqual(external,[])};
 const snap=async name=>{if(folder)await p.screenshot({path:path.join(folder,name+'-'+width+'.png'),animations:'disabled'});};
 await p.goto(origin+'?mode=free'); await click('titleContinueBtn');await home();
 return {ctx,p,q,click,read,home,fit,kitchen,purchase,tool,done,snap};
}
async function ramen(browser){
 const v=await session(browser,320,save());
 try{
  const start=await v.read();assert.equal(start.cash,20000);assert.equal(start.hp,52);
  await v.kitchen('noodles','onomichi-ramen');
  assert.equal(await v.q('port-cook-plan').isDisabled(),true);
  assert.match(await v.p.locator('.port-recipe-detail').innerText(),/尾道ラーメン[\s\S]*30分[\s\S]*時間枠は進みません/);
  await v.click('port-memo-save');
  assert.equal((await v.read()).kitchen.memo,'onomichi-ramen');
  await v.click('port-cancel');
  await v.click('port-recipe-memo');await v.click('port-memo-shop');
  assert.equal((await v.read()).cash,start.cash);
  for(const food of ['noodles','broth','pork','greens','soy'])await v.purchase(food);
  const groceries=await v.read();
  assert.equal(groceries.cash,start.cash-680);
  assert.deepEqual(groceries.stock,[0,0,0,1],'legacy stock remains exactly four entries');
  assert.equal(groceries.lots.length,5);
  assert.match(await v.p.locator('.port-cook-memo').innerText(),/すべてそろっています/);
  await v.tool('pot');
  assert.equal((await v.read()).cash,groceries.cash-1200);
  assert.equal(await v.q('port-tool-pot').isDisabled(),true,'cannot buy the same tool twice');
  await v.kitchen('noodles','onomichi-ramen');
  assert.equal(await v.q('port-cook-plan').isEnabled(),true);
  await v.snap('recipe-ramen');
  await v.q('port-cook-plan').evaluate(button=>{button.click();button.click()});
  const cooked=await v.read();
  assert.deepEqual(cooked.lots,[]);assert.deepEqual(cooked.stock,[0,0,0,0]);
  assert.equal(cooked.hp,76);assert.equal(cooked.cash,18120);
  assert.equal(cooked.day,3);assert.equal(cooked.slot,start.slot);
  assert.equal(cooked.cooked,3);assert.equal(cooked.kitchen.made['onomichi-ramen'],3);
  assert.equal(await v.q('port-cook-plan').isDisabled(),true);
  await v.p.reload();assert.deepEqual(await v.read(),cooked);
  await v.click('modeStoryLink');await v.p.waitForURL(u=>!u.searchParams.has('mode'));
  assert.deepEqual(await v.read(),{mode:'story',day:6,slot:0,cash:23450,hp:80,basket:[],stock:[2,1,1,0],lots:[],kitchen:null,cooked:0});
  await v.click('titleContinueBtn');
  await v.home();
  await v.click('port-kitchen');
  assert.equal(await v.p.locator('.port-cookbook').count(),0,'no new cookbook in Story');
  await v.click('port-cook-0');
  assert.deepEqual(await v.read(),{mode:'story',day:6,slot:0,cash:23450,hp:89,basket:[],stock:[1,0,1,0],lots:[],kitchen:null,cooked:6},'old HP, unchanged money, no time or new state');
  await v.done();console.log('KITCHEN_RAMEN_OK: 320px, memo, actual purchase, tool gate, no double debit/cook, time/HP, reload, Story independence');
 }finally{await v.ctx.close()}
}
async function fish(browser){
 const fixture=save([0,5,3,5,4,1]);
 // A saved new-ingredient batch is one day old: pork is safe until DAY 3 ends.
 fixture.rpg.portDays.food={version:1,lots:[{kind:6,qty:1,bought:2,at:2,mode:'chill',remaining:2520}],waste:null};
 const v=await session(browser,1365,fixture);
 try{
  const catalog=await v.p.evaluate(()=>{
    const k=__JUN_KITCHEN, id=k.foods.map(p=>p.id);
    const identifiers=new Set([...id,'rice','egg','lemon','greens']);
    const tools=new Set(k.utensils.map(p=>p.id));const groups=new Set(k.tabs.map(p=>p.id));
    for(const r of k.recipes){
      if(r.need.some(n=>!identifiers.has(n.id)||n.qty<1)||r.tools.some(u=>!tools.has(u))||!groups.has(r.group))throw Error(r.id);
      const state={owned:Object.fromEntries([...tools].map(t=>[t,true]))};
      const stock=Object.fromEntries([...identifiers].map(f=>[f,9]));
      if(!k.evaluate({state,stock,basket:[0,1,2,3,4,5]},r).ready)throw Error(r.id+' unreachable');
    }
    return {count:k.recipes.length,unique:new Set(k.recipes.map(r=>r.id)).size,foodCount:id.length,tools:tools.size};
  });
  assert.deepEqual(catalog,{count:36,unique:36,foodCount:12,tools:5});
  await v.kitchen('onrice','tai-rice');
  assert.match(await v.p.locator('.port-recipe-detail').innerText(),/鯛めし[\s\S]*マダイ1匹/);
  await v.click('port-memo-save');await v.click('port-cancel');await v.click('port-recipe-memo');await v.click('port-memo-shop');
  for(const food of ['rawrice','broth','ginger','greens'])await v.purchase(food);
  await v.tool('ricepot');
  await v.kitchen('onrice','tai-rice');await v.snap('recipe-tai-rice');
  await v.click('port-cook-plan');
  const result=await v.read();
  assert.deepEqual(result.basket,[0,3,5,4,1],'oldest eligible bream only; preserve all other fish and their order');
  assert.equal(result.hp,83);
  assert.equal(result.cash,20000-175-100-95-110-1600);
  assert.equal(result.slot,0);
  assert.equal(result.kitchen.made['tai-rice'],3);
  const ordinary=await v.p.evaluate(()=>{const k=__JUN_KITCHEN,r=k.lookup('tai-rice');return k.evaluate({state:{owned:{ricepot:true}},stock:{rawrice:1,broth:1,ginger:1,greens:1},basket:[0,3,4,1]},r).ready});
  assert.equal(ordinary,false);
  assert.equal(result.lots[0].kind,6,'unrelated new ingredient remains in the shared fridge');
  await v.click('port-home'); await v.click('sleepNextDayBtn');
  await v.q('morningRiseBtn').waitFor();
  assert.match(await v.p.locator('.rpg-ev-body').last().innerText(),/消費期限切れ.*豚肉/);
  const next=await v.read();
  assert.equal(next.day,4);assert.deepEqual(next.lots,[]);
  assert.deepEqual(next.basket,result.basket);
  assert.equal(next.cash,result.cash-1000);
  await v.click('morningRiseBtn');
  await v.done();console.log('KITCHEN_FISH_OK: desktop, 36 reachable dishes, 12 groceries, 5 tool gates, oldest matching fish only, new SKU expires normally');
 }finally{await v.ctx.close()}
}
(async()=>{
 const b=await chromium.launch();
 try{if(!only||only==='ramen')await ramen(b);if(!only||only==='fish')await fish(b)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
