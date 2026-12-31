'use strict';
/* Review-only Playwright helper. Use the approved R6c natural runner and exact
 * CSS candidate, real inputs only. This helper never creates or writes a save,
 * injects game state, changes RNG or dispatches a fake input. Viewport rotation
 * is a browser geometry test, not physical Android or iOS hardware. */
const A=require('node:assert/strict');
const primary=['pachiDataLampToggle','soundToggleBtn','returnTownBtn','retreatBtn','insertBillBtn','loanBallsBtn','tucQuickBtn','financeQuickBtn','pachiFloorBtn','leftPresetBtn','powerSlider','raikoGrip','rightPresetBtn','speedBtn','autoBtn','shootBtn','turbo1kBtn','dataBtn','raikoAuxToggle'];
const snapshot=()=>{const by=id=>document.getElementById(id),r=e=>{const q=e.getBoundingClientRect();return {x:q.x,y:q.y,w:q.width,h:q.height,r:q.right,b:q.bottom}},rect=id=>r(by(id));
 const app=by('app'),stage=by('stageWrap'),canvas=by('gameCanvas'),a=r(app),s=r(stage),c=r(canvas),dpr=Math.min(devicePixelRatio||1,2),scale=Math.min(s.w/450,s.h/720),topBottom=parseFloat(getComputedStyle(app).paddingTop)+parseFloat(getComputedStyle(app).paddingBottom)+parseFloat(getComputedStyle(app).borderTopWidth)+parseFloat(getComputedStyle(app).borderBottomWidth);
 const controls=Object.fromEntries(['pachiDataLampToggle','soundToggleBtn','returnTownBtn','retreatBtn','insertBillBtn','loanBallsBtn','tucQuickBtn','financeQuickBtn','pachiFloorBtn','leftPresetBtn','powerSlider','raikoGrip','rightPresetBtn','speedBtn','autoBtn','shootBtn','turbo1kBtn','dataBtn','raikoAuxToggle','pachiTopDataCloseBtn','pachiDaipanBtn','pachiMagnetBtn','pushBtn','pachiJudgePress','brokeFloatBtn'].map(id=>{
  const e=by(id);if(!e)return [id,null];const b=r(e),visible=e.checkVisibility()&&b.w>0&&b.h>0;const hit=visible?document.elementFromPoint(b.x+b.w/2,b.y+b.h/2):null;return [id,{...b,visible,hit:!!hit&&e.contains(hit),display:getComputedStyle(e).display,disabled:!!e.disabled}];
 }));
 const core=window.__JUN_CORE,save=core?.getSave(),m=window.__JUN_PACHI_MACHINE?.no??null;
 const seat={machine:m,seated:!!core?.sfx?.seated,wallet:save?.walletYen,sand:save?.sandCreditYen,balls:save?.balls,shot:save?.totalBallsShot,won:save?.totalBallsWon,spin:save?.totalSpins,trade:save?.junTradeV1??null};
 return {viewport:{w:innerWidth,h:innerHeight,doc:document.documentElement.scrollWidth,orientation:matchMedia('(orientation:landscape)').matches},attribute:app.hasAttribute('data-raiko-deck'),app:a,stage:s,canvas:c,topBottom,buffer:[canvas.width,canvas.height],dpr,board:{w:450*scale,h:720*scale,x:s.x+(s.w-450*scale)/2,y:s.y+(s.h-720*scale)/2},desk:{hud:r(app.querySelector(':scope > .top-hud')),sand:r(app.querySelector(':scope > .sand-bar')),tools:r(app.querySelector(':scope > .pachi-crime-bar')),deck:r(app.querySelector(':scope > .control-deck'))},computed:{display:getComputedStyle(app).display,columns:getComputedStyle(app).gridTemplateColumns,rows:getComputedStyle(app).gridTemplateRows,maxWidth:getComputedStyle(app).maxWidth},controls,seat};
};
const settle=p=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
function checkNew(g){
 A.ok(g.attribute&&g.viewport.orientation);A.ok(g.viewport.doc<=g.viewport.w+1);
 A.ok(Math.abs(g.stage.h-(g.app.h-g.topBottom))<=4,'stage must occupy the full viewport height without top/sand/controls');
 A.ok(Math.abs(g.canvas.w-g.stage.w)<=1&&Math.abs(g.canvas.h-g.stage.h)<=1,'canvas CSS/fit bounds diverged');
 A.ok(Math.abs(g.buffer[0]-Math.floor(g.stage.w*g.dpr))<=1&&Math.abs(g.buffer[1]-Math.floor(g.stage.h*g.dpr))<=1,'resizeCanvas did not update physical buffer');
 A.ok(Math.abs(g.board.w/g.board.h-450/720)<1e-6);
 for(const n of ['hud','sand','tools','deck'])A.ok(g.desk[n].x>=g.stage.r-1,n+' overlays the cabinet');
 for(const id of primary){const r=g.controls[id];A.ok(r?.visible&&r.w>=43.99&&r.h>=43.99,id+' insufficient touch target');A.ok(r.x>=g.stage.r-1&&r.r<=g.app.r+1&&r.b<=g.app.b+1,id+' clipped/overlapping stage');A.ok(r.hit,id+' blocked by other element');}
 A.ok(g.controls.shootBtn.w>=g.controls.autoBtn.w*1.65,'primary firing button too small');
 A.ok(g.controls.turbo1kBtn.y>=g.controls.shootBtn.b-1,'high-speed shortcut should be separate from firing row');
 if([[667,375],[780,360],[844,390]].some(([w,h])=>g.viewport.w===w&&g.viewport.h===h))A.ok(g.board.w>=210&&g.board.w<=225,'target landscape board width');
 return g;
}
function checkUnchanged(old,newer){
 A.equal(newer.attribute,old.attribute);A.deepEqual(newer.viewport,old.viewport);
 for(const k of ['app','stage','canvas','board'])for(const n of ['x','y','w','h'])A.ok(Math.abs(old[k][n]-newer[k][n])<=1,k+' '+n+' regression');
 for(const n of ['hud','sand','tools','deck'])for(const k of ['x','y','w','h'])A.ok(Math.abs(old.desk[n][k]-newer.desk[n][k])<=1,n+' '+k+' regression');
 for(const id of primary){const a=old.controls[id],b=newer.controls[id];if(!a||!b){A.equal(a,b);continue;}A.equal(a.visible,b.visible,id+' visibility changed');if(a.visible)for(const k of ['x','y','w','h'])A.ok(Math.abs(a[k]-b[k])<=1,id+' '+k+' changed');}
}
async function measure(r){await settle(r.page);return r.page.evaluate(snapshot);}
async function roundTrip(r,capture,{w=667,h=375}={}){
 const p=r.page;const portrait=await measure(r);A.ok(portrait.seat.seated&&portrait.attribute&&!portrait.viewport.orientation);
 await p.setViewportSize({width:w,height:h});await settle(p);
 const landscape=checkNew(await measure(r));A.deepEqual(landscape.seat,portrait.seat,'viewport rotation must not route/reseat or consume balance');await capture('landscape-rotated',landscape);
 // Actual data/aux interactions: the game retains their original event handlers.
 await r.click('#pachiDataLampToggle');await p.locator('#pachiTopDataCloseBtn').waitFor({state:'visible'});await settle(p);
 const openData=await measure(r);const db=openData.controls.pachiTopDataCloseBtn;A.ok(db.visible&&db.w>=43.99&&db.h>=43.99&&db.hit,'data close target');await r.click('#pachiTopDataCloseBtn');
 await r.click('#raikoAuxToggle');await p.locator('#raikoAuxPanel').waitFor({state:'visible'});const aux=await measure(r);
 for(const id of ['pachiDaipanBtn','pachiMagnetBtn']){const q=aux.controls[id];A.ok(q.visible&&q.w>=43.99&&q.h>=43.99&&q.hit,id+' hidden/blocked');}
 // The original Escape path closes the auxiliary panel without touching game balance.
 await p.keyboard.press('Escape');A.ok(!await p.locator('#raikoAuxPanel').isVisible());
 await p.setViewportSize({width:portrait.viewport.w,height:portrait.viewport.h});await settle(p);
 const again=await measure(r);A.deepEqual(again.seat,portrait.seat,'rotation back must retain same cabinet and economy');checkUnchanged(portrait,again);await capture('portrait-restored',again);
 return {portrait,landscape,openData,aux,again,rotationPreserved:true};
}
module.exports={snapshot,measure,checkNew,checkUnchanged,roundTrip};
