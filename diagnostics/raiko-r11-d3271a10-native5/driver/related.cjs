'use strict';
// Four actual untouched latest-product contexts (old/new x Web/single).
// Existing official Card29 #277 and P1 #275 regular user routes. No random override.
const A=require('node:assert/strict'),G=require('./v5.cjs');
const cardKey='junsei.setouchi-card-lab.v1';
async function run(r,E,form,capture){
 const p=r.page;const ctx=r.relatedTrace={stages:[],screens:[]};
 const mark=(label,value)=>{ctx.stages.push({label,at:new Date().toISOString(),value});};
 const raw=()=>p.evaluate(k=>localStorage.getItem(k),cardKey);
 const funds=async()=>{const s=await G.snap(p);return {wallet:s.walletYen,bank:s.lifeSavings,clock:s.clockMin,day:s.day,finance:s.junTradeV1}};
 const hit=async(f,sel)=>{const l=f.locator(sel);await l.waitFor({state:'visible'});A.equal(await l.count(),1);A.ok(await l.isEnabled());await l.tap()};
 // The existing seat is idle: a real return, no bets or firing in this related context.
 await r.click('#pachiFloorBtn');await r.click('#subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'hidden'});
 A.equal(await p.evaluate(()=>window.__JUN_CORE.sfx.seated),false);A.equal(await raw(),r.inert.card);
 await r.click('#navWarpBtn');await r.click('.town-filters button:nth-child(3)');await r.click('#locSetouchiCards');
 const card=await(await p.locator('#setouchiCardFrame').elementHandle()).contentFrame();await card.locator('#cash').waitFor();
 if(await card.locator('.craft').getAttribute('open')===null)await hit(card,'.craft>summary');
 await hit(card,'#product-azurewake');A.match(await card.locator('#collection').textContent(),/図鑑登録 29\/150種/);
 A.match(await card.locator('#quote').textContent(),/210.*R 60%.*SR 30%.*SAR 10%/);
 const before=JSON.parse(await raw()),balance=await funds();A.equal(before.pending,null);A.ok(before.cash>=210);
 mark('card-before',{raw:before,balance,quote:await card.locator('#quote').textContent()});
 await hit(card,'#buy');await card.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).pending?.type==='azurewake',cardKey);
 const pending=JSON.parse(await raw()),ids=pending.pending.ids;A.equal(ids.length,3);A.ok(ids.every(i=>i>=19&&i<=21));A.equal(pending.cash,before.cash-210);A.equal(pending.owned.length,22);A.deepEqual(pending.owned.slice(0,before.owned.length),before.owned);A.deepEqual(await funds(),balance);
 mark('natural-card29-pending',{pending,ids});
 for(let i=0;i<15&&JSON.parse(await raw()).pending;i++){for(const s of ['#all','#tear','#next'])if(await card.locator(s).isVisible()&&await card.locator(s).isEnabled()){await hit(card,s);break}await card.waitForTimeout(180)}
 const own=JSON.parse(await raw());A.equal(own.pending,null);A.equal(own.cash,pending.cash);A.equal(own.owned.length,22);A.deepEqual(own.owned.slice(0,before.owned.length),before.owned);
 A.deepEqual(own.owned.slice(19),[19,20,21].map(i=>(pending.owned[i]||0)+ids.filter(a=>a===i).length));
 A.deepEqual(own.appraisal.items.slice(0,before.appraisal.items.length),before.appraisal.items);A.deepEqual(own.appraisal.items.slice(before.appraisal.items.length).map(x=>x.card),ids);A.deepEqual(own.appraisal.receipts,before.appraisal.receipts);
 A.deepEqual(await funds(),balance);mark('natural-card29-revealed',{owned:own});
 if(form==='web')ctx.screens.push(await capture('card29-natural'));
 await r.click('#subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'hidden'});
 await r.click('#navWarpBtn');await r.click('#locHome');await p.locator('#leaveRoomToTownBtn').waitFor();
 await r.click('#homeCardDisplayBtn');const gallery=await(await p.locator('#setouchiHomeFrame').elementHandle()).contentFrame();
 const count=own.owned.reduce((a,b)=>a+b,0);await gallery.getByText('所持 '+count+'枚 · '+own.owned.filter(Boolean).length+'種類',{exact:true}).waitFor();
 for(const i of new Set(ids))A.equal(await gallery.locator('[data-key="pack-'+i+'"]').count(),1);
 A.deepEqual(JSON.parse(await raw()),own);await r.click('#subViewBackBtn');
 await p.locator('#homeJunTradeBtn').waitFor();
 const cardRaw=await raw(),finBase=await G.snap(p);A.deepEqual(JSON.parse(cardRaw),own);A.ok(E.validate(finBase));
 const econ=async()=>{const q=await G.snap(p),a=E.validate(q);return {wallet:q.walletYen,bank:q.lifeSavings,cash:a.cash,debt:a.debt,seq:a.seq,position:a.position,pending:a.pending,journal:a.journal,ledger:q.cashLedger};};
 const startEconomics=await econ(),warnings=[];p.on('console',m=>{if(/Blocked form submission|allow-forms.*permission/i.test(m.text()))warnings.push(m.text());});
 await r.click('#homeJunTradeBtn');const elem=await p.locator('#junTradeFrame').elementHandle(),fin=await elem.contentFrame();
 A.equal(await elem.getAttribute('sandbox'),'allow-scripts allow-popups allow-popups-to-escape-sandbox');
 await fin.waitForFunction(y=>{const t=document.getElementById('wallet')?.textContent;return !!t&&Number(t.replace(/[^0-9]/g,''))===y},startEconomics.wallet);
 const pairs=await fin.locator('#pair').evaluate(e=>[...e.options].map(o=>o.value));A.deepEqual(pairs,E.PAIRS);A.equal(pairs.length,30);
 const view=()=>fin.evaluate(()=>({active:document.body.classList.contains('chart-focus'),toggleHidden:document.querySelector('#chartFocusToggle').hidden,pairControlHidden:document.querySelector('#focusPairControl').hidden,pair:document.querySelector('#pair').value,frame:document.querySelector('#frame').value,chartW:document.querySelector('#chart').getBoundingClientRect().width,chartH:document.querySelector('#chart').getBoundingClientRect().height}));
 const guide=()=>p.evaluate(()=>({guide:getComputedStyle(document.getElementById('subGuideSlot')).display,back:document.getElementById('subViewBackBtn').getBoundingClientRect().height}));
 const portrait=await view();A.ok(!portrait.active&&portrait.toggleHidden&&portrait.pairControlHidden);A.notEqual((await guide()).guide,'none');
 await p.setViewportSize({width:667,height:375});await fin.locator('#chartFocusToggle').waitFor({state:'visible',timeout:12000});
 const landscapeBefore=await view(),landGuide=await guide();A.ok(!landscapeBefore.active&&!landscapeBefore.toggleHidden);A.equal(landGuide.guide,'none');A.ok(landGuide.back>=44);
 await fin.locator('#chartFocusToggle').evaluate(btn=>{const ev=[];for(const type of ['pointerdown','pointerup','click'])btn.addEventListener(type,e=>ev.push({type,trusted:e.isTrusted}));window.__raikoP1FocusEvents=()=>ev.slice()});
 await hit(fin,'#chartFocusToggle');await fin.waitForFunction(()=>document.body.classList.contains('chart-focus'),null,{timeout:12000});
 A.equal(await fin.locator('#chartFocusToggle').getAttribute('aria-pressed'),'true');
 const focus=await view();A.ok(focus.active&&!focus.pairControlHidden&&focus.chartW>0&&focus.chartH>0);A.equal(focus.pair,portrait.pair);A.equal(focus.frame,portrait.frame);
 const native=await fin.evaluate(()=>window.__raikoP1FocusEvents());A.ok(native.some(e=>e.type==='pointerdown'&&e.trusted));A.deepEqual(await econ(),startEconomics);A.equal(await raw(),cardRaw);
 if(form==='web')ctx.screens.push(await capture('P1-landscape'));
 await p.setViewportSize({width:390,height:844});await fin.waitForFunction(()=>!document.body.classList.contains('chart-focus')&&document.querySelector('#chartFocusToggle').hidden&&document.querySelector('#focusPairControl').hidden,null,{timeout:12000});
 const returned=await view();A.equal(returned.pair,portrait.pair);A.equal(returned.frame,portrait.frame);A.equal(await fin.locator('#chartFocusToggle').getAttribute('aria-pressed'),'false');
 mark('P1-actual-rotation',{portrait,landscapeBefore,focus,returned,native,landGuide,pairs});
 await fin.locator('#pocket').selectOption('wallet');await fin.locator('#amount').fill('1000');await hit(fin,'#deposit');await fin.locator('#confirm[open]').waitFor();A.match(await fin.locator('#detail').innerText(),/1,000/);
 const cancel=fin.locator('#cancelOrder');A.equal(await cancel.getAttribute('type'),'button');await cancel.evaluate(btn=>{const ev=[];for(const t of ['pointerdown','click'])btn.addEventListener(t,e=>ev.push({type:e.type,trusted:e.isTrusted}));window.__raikoP1CancelEvents=()=>ev.slice()});
 await hit(fin,'#cancelOrder');await fin.locator('#confirm').waitFor({state:'hidden'});
 const cancelEvents=await fin.evaluate(()=>window.__raikoP1CancelEvents());A.ok(cancelEvents.some(e=>e.type==='click'&&e.trusted));A.ok(cancelEvents.some(e=>e.type==='pointerdown'&&e.trusted));A.deepEqual(warnings,[]);A.deepEqual(await econ(),startEconomics);A.equal(await raw(),cardRaw);
 await r.click('#subViewBackBtn');await p.locator('#homeJunTradeBtn').waitFor();const end=await G.snap(p);A.deepEqual(await econ(),startEconomics);A.equal(await raw(),cardRaw);
 // Card store changed only its separate ledger. All V5 head/backup raw and
 // inactive Story are required as before; use the genuinely obtained card raw.
 const saved=await G.strictSave(p,'card29-P1-related-before-reload',end,{...r.inert,card:cardRaw});
 mark('P1-cancel-and-card29-V5',{cancelEvents,warnings,readOnlyEconomics:startEconomics,cardRaw,saved});
 return {status:'PASS',card29RealPurchase:true,card29Home:true,P1Rotation:true,P1Cancel:true,economicsNoOrderOrTransfer:true,saved,trace:ctx};
}
module.exports={run};
