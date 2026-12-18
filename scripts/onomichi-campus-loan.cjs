/* Build before running. CASE=flow|tabs|deny|legacy WIDTH=390 CAMPUS_FILE=1(optional). */
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const file=process.env.CAMPUS_HTML||path.resolve(__dirname,'../index.html');
const key='junchan_gamble_rpg_v7',freeKey=key+'::free_life_v1';
const story=JSON.stringify({version:5,day:29,walletYen:123456,rpg:{credits:38}});
const legacy={version:5,gameMode:'free',day:365,walletYen:150000,lifeSavings:9500,
  rpg:{career:'student',credits:48,hp:91,timeSlot:0,prologueSeen:true,diary:['以前の生活']}};
const type=process.env.CASE||'flow',isFile=process.env.CAMPUS_FILE==='1';
const width=Number(process.env.WIDTH||390),height=width===320?568:820,reduced=width!==390&&width!==1365;
const url=isFile?'file://'+file+'?mode=free':'http://localhost/?mode=free';
(async()=>{
 const browser=await chromium.launch({args:['--disable-gpu','--renderer-process-limit=1']});
 const c=await browser.newContext({offline:true,viewport:{width,height},hasTouch:width<768,reducedMotion:reduced?'reduce':'no-preference'});
 const errors=[];
 try{
  await c.addInitScript(({type,legacy,key,freeKey,story,reduced})=>{
    if(type==='legacy'&&!localStorage.getItem(freeKey))localStorage.setItem(freeKey,JSON.stringify(legacy));
    if(!localStorage.getItem(key))localStorage.setItem(key,story);
    if(reduced){const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/i.test(t)?null:get.call(this,t,...a);};}
  },{type,legacy,key,freeKey,story,reduced});
  await c.route('**/*',r=>r.request().url().startsWith('file://')?r.continue():
    r.request().url()===url?r.fulfill({path:file,contentType:'text/html; charset=utf-8'}):r.abort());
  const at=(p,id)=>p.locator('#'+id),hit=(p,id)=>width<768?at(p,id).tap():at(p,id).click();
  const text=(p,id)=>at(p,id).textContent(), heading=(p,re)=>at(p,'campusLibraryHeading').filter({hasText:re}).waitFor();
  const go=async(p,...ids)=>{for(const id of ids)await hit(p,id)};
  const closeView=async p=>{if(await p.locator('#rpgSubView.open').isVisible())await hit(p,'subViewBackBtn');};
  const wake=async p=>{
    for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await at(p,id).isVisible())await hit(p,id);
  };
  async function open(mode){
    const p=await c.newPage();p.setDefaultTimeout(22000);p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url);await hit(p,mode==='new'?'titleNewGameBtn':'titleContinueBtn');
    await wake(p);await closeView(p);return p;
  }
  async function library(p,gate=false){
    await go(p,'navWarpBtn','locUniv');await at(p,'campusScheduleHeading').waitFor();
    if(gate){await go(p,'campusCommuteBtn','campusPedalBtn');await at(p,'campusCommuteParkBtn').waitFor({timeout:90000});
      await go(p,'campusCommuteParkBtn','campusCommuteLibraryBtn');}
    else await hit(p,'campusLibraryBtn');
    await hit(p,'campusLibraryEnterBtn');
  }
  const choose=(p,i)=>go(p,'campusLibraryShelfBtn','campusLibraryBook-'+i,'campusLibraryTakeLoanBtn');
  const double=(p,id)=>at(p,id).evaluate(b=>{b.click();b.click();});
  const refused=p=>at(p,'campusLibraryStatus').filter({hasText:'保存できませんでした'}).waitFor();
  const snap=p=>p.evaluate(({key,freeKey})=>{
    const s=__JUN_CORE.getSave(),raw=JSON.parse(localStorage.getItem(freeKey));
    return {loan:s.rpg.campusLibraryLoan||null,shared:raw?.rpg?.campusLibraryLoan||null,
      life:{cash:s.walletYen,savings:s.lifeSavings,day:s.day,clock:s.clockMin,hp:s.rpg.hp,slot:s.rpg.timeSlot,
        career:s.rpg.career,credits:s.rpg.credits,campus:s.rpg.campus,gpa:s.rpg.gpa,diary:s.rpg.diary},
      story:localStorage.getItem(key)};
  },{key,freeKey});
  const stateAfterReload=async p=>{
    await p.waitForFunction(k=>!!JSON.parse(localStorage.getItem(k))?.rpg?.campusLibraryLoan,freeKey);
    return snap(p);
  };
  const loanIs=(v,id,due)=>assert.deepEqual([v.loan,v.shared],[{id,due},{id,due}]);

  let a=await open(type==='legacy'?'continue':'new');
  const original=await snap(a),due=original.life.day+3;
  if(type==='deny'){
    await library(a);await choose(a,0);
    await a.evaluate(()=>{
      Storage.prototype.setItem=()=>{throw Error('storage unavailable');};
      Object.defineProperty(window,'name',{configurable:true,get:()=>'',set:()=>{throw Error('window.name unavailable');}});
      IDBDatabase.prototype.transaction=()=>{throw Error('indexedDB unavailable');};
    });
    await hit(a,'campusLibraryIssueLoanBtn');await refused(a);
    assert.doesNotMatch(await text(a,'campusLibraryHeading'),/貸出票/);assert.deepEqual(await snap(a),original);
  }else if(type==='tabs'){
    const b=await open('continue');
    await library(a);await choose(a,0);await library(b);await choose(b,1);
    await Promise.all([double(a,'campusLibraryIssueLoanBtn'),double(b,'campusLibraryIssueLoanBtn')]);
    const views=await Promise.all([a,b].map(async p=>{
      await p.waitForFunction(()=>/貸出票/.test(document.querySelector('#campusLibraryHeading').textContent)||
        /保存できませんでした/.test(document.querySelector('#campusLibraryStatus').textContent));
      return text(p,'campusLibraryHeading');
    }));
    assert.equal(views.filter(s=>/貸出票/.test(s)).length,1);
    const winner=/貸出票/.test(views[0])?a:b,loser=winner===a?b:a,id=winner===a?'channel-light':'hillside-sketch';
    loanIs(await snap(winner),id,due);
    await hit(loser,'campusLibraryIssueLoanBtn');await refused(loser);
    assert.equal((await snap(loser)).shared.id,id);
    await loser.close();await winner.close();a=await open('continue');loanIs(await stateAfterReload(a),id,due);
  }else{
    await library(a,type==='flow'&&width===390);await choose(a,0);
    assert.match(await text(a,'campusLibraryPaper'),/貸出予定/);
    await go(a,'campusLibraryCancelLoanBtn','campusLibraryDeskBtn');
    assert.match(await text(a,'campusLibraryPaper'),/1 \/ 3頁/);
    await go(a,'campusLibraryNextBtn','campusLibraryReturnBtn','campusLibraryRestoreBtn');
    assert.deepEqual(await snap(a),original);
    await go(a,'campusLibraryBrowseAgainBtn','campusLibraryBook-0','campusLibraryTakeLoanBtn');
    await double(a,'campusLibraryIssueLoanBtn');await heading(a,/貸出票/);
    const borrowed=await snap(a);loanIs(borrowed,'channel-light',due);
    assert.deepEqual(borrowed.life,original.life);assert.equal(borrowed.story,story);
    assert.match(await text(a,'campusLibraryPaper'),/あと3日/);
    if(width===320){
      const g=await a.evaluate(()=>({paper:document.querySelector('#campusLibraryPaper').getBoundingClientRect().bottom,
        button:document.querySelector('#campusLibraryExitBtn').getBoundingClientRect().bottom,view:innerHeight,w:document.documentElement.scrollWidth}));
      assert.ok(g.paper<=g.view&&g.button<=g.view&&g.w<=width+2,JSON.stringify(g));
    }
    if(type==='legacy'){
      assert.match(await text(a,'campusLibraryPaper'),/2年目 1月3日/);
      await closeView(a);
      for(let i=0;i<4;i++){
        await go(a,'navWarpBtn','locHome');
        await hit(a,'sleepNextDayBtn');
        await a.waitForFunction(day=>__JUN_CORE.getSave().day===day,legacy.day+i+1);
        await wake(a);await closeView(a);
      }
    }else{
      await go(a,'campusLibrarySlipDeskBtn','campusLibraryLoanHallBtn');await choose(a,1);
      await heading(a,/貸出カウンター/);assert.match(await text(a,'campusLibraryPaper'),/水道の光を読む/);
      assert.equal(await at(a,'campusLibraryIssueLoanBtn').isVisible(),false);
      loanIs(await snap(a),'channel-light',due);
      await go(a,'subViewBackBtn','navWarpBtn','locHome');
      await at(a,'sleepNextDayBtn').waitFor();
    }
    await a.close();a=await open('continue');
    const reloaded=await stateAfterReload(a);loanIs(reloaded,'channel-light',due);
    await library(a);await hit(a,'campusLibraryLoanDeskBtn');
    if(type==='legacy'){
      assert.equal(reloaded.life.day,original.life.day+4);assert.equal(reloaded.life.credits,48);
      assert.equal(reloaded.life.campus,original.life.campus);
      assert.match(await text(a,'campusLibraryPaper'),/期限を1日経過/);
    }
    await go(a,'campusLibraryBringBackBtn','campusLibraryCancelReturnBtn');assert.deepEqual(await snap(a),reloaded);
    await hit(a,'campusLibraryBringBackBtn');await double(a,'campusLibraryFinishLoanBtn');await heading(a,/館外返却完了/);
    const returned=await snap(a);assert.deepEqual([returned.loan,returned.shared],[null,null]);
    assert.deepEqual(returned.life,reloaded.life);assert.equal(returned.story,story);
    await hit(a,'campusLibrarySlipDeskBtn');assert.equal(await at(a,'campusLibraryBringBackBtn').isVisible(),false);
    if(type==='legacy'){
      await a.close();a=await open('continue');const final=await snap(a);assert.deepEqual([final.loan,final.shared],[null,null]);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('CAMPUS_LOAN_OK',JSON.stringify({width,height,type,isFile}));
 }finally{await c.close();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
