const {chromium}=require('playwright'),assert=require('node:assert/strict');
const file=process.env.HTML||require('node:path').resolve('index.html');
const widths=process.env.WIDTH?[Number(process.env.WIDTH)]:[320,360,390,430,768,1365];
(async()=>{const b=await chromium.launch({args:['--disable-gpu','--renderer-process-limit=1','--js-flags=--max-old-space-size=512']});try{
 for(const w of widths){
  const normal=w===390||w===1365,h=w===320?568:820;
  const c=await b.newContext({offline:true,viewport:{width:w,height:h},hasTouch:w<=430,reducedMotion:normal?'no-preference':'reduce'});
  await c.addInitScript(g=>{
    if(g)return;
    const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return /webgl/i.test(t)?null:get.call(this,t,...args);};
  },normal);
  await c.route('**/*',r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  const errors=[];let p; const freshPage=async()=>{if(p)await p.close();p=await c.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.message));await p.goto('file://'+file+'?mode=free');};
  const loc=id=>p.locator('#'+id),click=id=>w<=430?loc(id).tap():loc(id).click();
  const shot=tag=>process.env.SCREEN?p.screenshot({path:'library-'+w+'-'+tag+'.png',timeout:55000}):null;
  const state=()=>p.evaluate(()=>{
    const k='junchan_gamble_rpg_v7';
    const normalize=(d,storage=false)=>{
      if(!d)return d;
      const data=structuredClone(d);delete data.lastSavedAt;
      // The existing town renderer hydrates its empty fishing diary in
      // memory before the normal autosave flushes it to storage. Do not
      // ignore any nonempty basket/album, visit count, or academic field.
      const initial=data.rpg?.onomichi;
      if(storage&&initial&&Object.keys(initial).sort().join(',')==='album,basket,visits'&&
       Array.isArray(initial.album)&&!initial.album.length&&Array.isArray(initial.basket)&&!initial.basket.length&&initial.visits===0)delete data.rpg.onomichi;
      return data;
    };
    const free=localStorage.getItem(k+'::free_life_v1');
    return {live:normalize(__JUN_CORE.getSave()),free:normalize(JSON.parse(free),true),story:localStorage.getItem(k)};
  });
  const start=async()=>{await click('navWarpBtn');await click('locUniv');await loc('campusScheduleHeading').waitFor();};
  const text=id=>loc(id).textContent();
  async function entrance(gate=false){
   if(gate){
    await click('campusCommuteBtn');await click('campusPedalBtn');await loc('campusCommuteParkBtn').waitFor({timeout:90000});
    await click('campusCommuteParkBtn');await click('campusCommuteLibraryBtn');
   }else await click('campusLibraryBtn');
   assert.match(await text('campusLibraryHeading'),/入口/);
  }
  async function read(i,keyboard=false){
   if(keyboard){await loc('campusLibraryEnterBtn').focus();await p.keyboard.press('Enter');}
   else await click('campusLibraryEnterBtn');
   assert.match(await text('campusLibraryHeading'),/ゲート/);
   await click('campusLibraryShelfBtn');assert.match(await text('campusLibraryHeading'),/資料の棚/);await shot('shelf');
   await click('campusLibraryBook-'+i);
   await click('campusLibraryDeskBtn');assert.match(await text('campusLibraryHeading'),/閲覧席/);
   assert.match(await text('campusLibraryPaper'),/1 \/ 3頁/);
   assert.equal(await p.locator('#campusLibraryPaper p').evaluate(el=>getComputedStyle(el).color),'rgb(57, 45, 26)');
  }
  try{
  await freshPage();await click('titleNewGameBtn');await click('wakeUpStartBtn');await click('subViewBackBtn');
  async function reload(){await freshPage();await click('titleContinueBtn');if(await loc('wakeUpStartBtn').isVisible())await click('wakeUpStartBtn');}
  await reload();await start();const before=await state();
  await entrance(w===390);await shot('entrance');await read(0,w===320);
  assert.equal(await loc('campusLibraryPrevBtn').isEnabled(),false);
  await click('campusLibraryNextBtn');await click('campusLibraryNextBtn');assert.equal(await loc('campusLibraryNextBtn').isEnabled(),false);
  await click('campusLibraryPrevBtn');assert.match(await text('campusLibraryPaper'),/2 \/ 3頁/);
  await shot('reading');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  if(w===320){
     const layout=await p.evaluate(()=>{const r=document.querySelector('#campusLibraryPaper').getBoundingClientRect(),b=document.querySelector('#campusLibraryReturnBtn').getBoundingClientRect();return {paperTop:r.top,paperBottom:r.bottom,buttonBottom:b.bottom,viewport:innerHeight};});
     console.log('LIBRARY_320_LAYOUT',JSON.stringify(layout));
     assert.ok(layout.paperTop>=0&&layout.paperBottom<layout.viewport&&layout.buttonBottom<=layout.viewport+1);
  }
  await click('campusLibraryReturnBtn');await click('campusLibraryResumeBtn');assert.match(await text('campusLibraryPaper'),/2 \/ 3頁/);
  await click('campusLibraryReturnBtn');await loc('campusLibraryRestoreBtn').evaluate(btn=>{btn.click();btn.click();});assert.match(await text('campusLibraryHeading'),/返却完了/);await shot('returned');
  await click('campusLibraryBrowseAgainBtn');await click('campusLibraryBook-1');await click('campusLibraryDeskBtn');
  assert.match(await text('campusLibraryPaper'),/坂の町の線描帳.*1 \/ 3頁/s);
  await click('subViewBackBtn');assert.deepEqual(await state(),before,'library and exit must not write saves');
  await start();await entrance();assert.equal(await loc('campusLibraryPaper').isVisible(),false);
  await click('campusLibraryExitBtn');assert.deepEqual(await state(),before);
  await reload();
  assert.deepEqual(await state(),before);assert.deepEqual(errors,[]);
  console.log('CAMPUS_LIBRARY_OK',JSON.stringify({width:w,height:h,reduced:!normal,viaGate:w===390,returned:true,unchanged:true}));
  }finally{await c.close()}
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
