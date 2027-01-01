'use strict';
// Same exact product; hidden gap only. No game launch, RNG change or visibility injection.
const A=require('node:assert/strict'),N=require('./natural.cjs'),G=require('./v5.cjs'),V=require('./visibility.cjs');
const ids=['medal','smart','rhythm','peak','crane','air'];
const focus=p=>p.evaluate(()=>({focused:document.hasFocus(),hidden:document.hidden,state:document.visibilityState}));
async function waitVisible(p){
 const deadline=Date.now()+5000;let value;
 do{value=await V.readVisibility(p);if(!value.hidden&&value.state==='visible')return value;await new Promise(r=>setTimeout(r,100));}while(Date.now()<deadline);
 A.fail('native foreground tab not visible');
}
function strictHidden(stop,oldId){
 A.equal(stop.first.hidden,true);A.equal(stop.last.hidden,true);
 for(const v of [stop.first,stop.last]){
  A.equal(v.missing,false);A.equal(v.pickerHidden,false);A.equal(v.pause,'true');A.deepEqual(v.live,[]);
  A.deepEqual(v.rows.map(x=>x.tab),ids);
  for(const x of v.rows){A.equal(x.visible,'false');A.equal(x.play,'paused');A.ok(Number.isFinite(x.currentTime));}
 }
 for(const [i,x]of stop.first.rows.entries()){const y=stop.last.rows[i];A.ok(Math.abs(x.currentTime-y.currentTime)<=2);A.equal(x.position,y.position)}
 A.ok(stop.events.some(e=>e.kind==='disconnect'&&e.id===oldId));
}
async function nativeTabCycle(p,record){
 const ctx=p.context(),browser=ctx.browser();A.ok(browser);
 let ps=null,bs=null,os=null,other=null,targetId=null,otherTarget=null;
 const proof={scope:'REAL_SAME_WINDOW_TAB_NATIVE_VISIBILITY',focusEmulationDisabledOnly:true,syntheticVisibility:false,oldNGRetained:['#410','#411']};
 const restored={p:false,other:false,originalActivated:false,otherClosed:false,otherSessionDetached:false,originalSessionDetached:false,browserSessionDetached:false};
 try{
  ps=await ctx.newCDPSession(p);bs=await browser.newBrowserCDPSession();
  const info=(await ps.send('Target.getTargetInfo')).targetInfo;targetId=info.targetId;A.ok(targetId&&info.browserContextId);
  // Disable Playwright's default *simulated focus*, restoring native semantics.
  // Do not set visibility/hidden/event properties and do not emulate hidden state.
  await ps.send('Emulation.setFocusEmulationEnabled',{enabled:false});proof.disableOriginalFocusSucceeded=true;
  const [page,created]=await Promise.all([ctx.waitForEvent('page',{timeout:10000}),bs.send('Target.createTarget',{url:'about:blank',browserContextId:info.browserContextId,newWindow:false,background:false,focus:true})]);
  other=page;otherTarget=created.targetId;os=await ctx.newCDPSession(other);
  const otherInfo=(await os.send('Target.getTargetInfo')).targetInfo;A.equal(otherInfo.targetId,otherTarget);A.notEqual(otherTarget,targetId);A.equal(otherInfo.browserContextId,info.browserContextId);
  await os.send('Emulation.setFocusEmulationEnabled',{enabled:false});proof.disableOtherFocusSucceeded=true;
  const win=await bs.send('Browser.getWindowForTarget',{targetId}),owin=await bs.send('Browser.getWindowForTarget',{targetId:otherTarget});
  proof.window={original:win.windowId,other:owin.windowId,originalState:win.bounds.windowState,otherState:owin.bounds.windowState,sameContext:otherInfo.browserContextId===info.browserContextId,distinctTargets:otherTarget!==targetId,createTargetNewWindow:false,createTargetBackground:false};
  A.ok(Number.isSafeInteger(win.windowId));A.equal(win.windowId,owin.windowId,'actual tabs are not in same native Chrome window');
  A.equal(await other.url(),'about:blank');
  // Genuine browser-tab activation, not a visibility emulation method.
  await bs.send('Target.activateTarget',{targetId});proof.initialActivationSucceeded=true;await waitVisible(p);await V.scrollTo(p,'top');await V.stable(p);
  const first=await V.measure(p);await p.waitForTimeout(500);const last=await V.measure(p);const state=V.compare(first,last);A.ok(state.running.length>0);
  proof.initial={first,last,...state,visibility:await V.readVisibility(p),focus:await focus(p)};const oldId=last.live[0];
  await bs.send('Target.activateTarget',{targetId:otherTarget});proof.otherActivationSucceeded=true;
  const background=await V.pollVisibility(p,true,proof.initial.visibility.events.length,7000);proof.background=background;proof.otherFocus=await focus(other);
  A.ok(background.observed,'actual original tab did not become hidden with trusted native event');A.equal(proof.otherFocus.hidden,false);A.equal(proof.otherFocus.state,'visible');
  const t0=Date.now();proof.stop=await V.pausedGate(p,'document-hidden');proof.stopWallMs=Date.now()-t0;A.ok(proof.stopWallMs>=430);strictHidden(proof.stop,oldId);
  await bs.send('Target.activateTarget',{targetId});proof.returnActivationSucceeded=true;
  proof.visible=await V.pollVisibility(p,false,background.last.events.length,7000);A.ok(proof.visible.observed,'real visible trusted event missing');
  proof.resume=await V.resumeGate(p,oldId,'real-tab-visible');A.ok(proof.resume.oldDisconnect);A.notEqual(proof.resume.newId,oldId);proof.returnFocus=await focus(p);A.equal(proof.returnFocus.hidden,false);A.equal(proof.returnFocus.state,'visible');
  record('hidden-cycle',proof);return proof.resume.newId;
 }catch(e){record('hidden-cycle-partial-ng',{...proof,error:String(e.stack||e)});throw e}
 finally{
  try{
   if(bs&&targetId){await bs.send('Target.activateTarget',{targetId});restored.originalActivated=true;}
   if(ps&&proof.disableOriginalFocusSucceeded){await ps.send('Emulation.setFocusEmulationEnabled',{enabled:true});restored.p=true;}
   if(os&&proof.disableOtherFocusSucceeded){await os.send('Emulation.setFocusEmulationEnabled',{enabled:true});restored.other=true;}
   if(os){await os.detach();restored.otherSessionDetached=true;}
   if(other){await other.close();restored.otherClosed=true;}
  }finally{
   if(ps){await ps.detach();restored.originalSessionDetached=true;}
   if(bs){await bs.detach();restored.browserSessionDetached=true;}
   record('focus-restore',restored);
  }
 }
}
async function hiddenOnly({p,origin,engine:E,writer:W,financeHost:F,record,capture}){
 await V.install(p);
 const fixture=N.makeSeed(E,W,F),seed=await N.seed(p,origin,fixture,W,F,E),inert=seed.inert;record('fixture',seed.proof);
 const at=id=>p.locator('#'+id),tap=async id=>{await at(id).waitFor({state:'visible'});A.ok(await at(id).isEnabled());await at(id).tap()},picker=at('gcMachinePicker');
 await p.goto(origin+'/?mode=free',{waitUntil:'domcontentloaded'});await tap('titleContinueBtn');
 for(const id of ['wakeUpStartBtn','morningRiseBtn','leaveRoomToTownBtn'])if(await at(id).isVisible())await tap(id);
 if(await p.locator('#rpgSubView.open').isVisible())await tap('subViewBackBtn');
 await tap('navWarpBtn');await tap('locCenter');await picker.waitFor();
 const guide=p.locator('.soft-guide[data-guide="center"][open] summary');if(await guide.isVisible())await guide.tap();
 const before=await G.snap(p);A.equal(before.rpg.medals,100);A.equal(before.walletYen,130000);A.deepEqual(E.validate(before),E.validate(fixture.head));
 record('00-before',await G.strictSave(p,'00-before',before,inert));await capture('00-picker-in-front',picker);
 await nativeTabCycle(p,record);
 A.deepEqual(await G.snap(p),before,'native tab switching changed game state');
 record('01-after-native-hidden',await G.strictSave(p,'01-after-native-hidden',before,inert));await capture('01-picker-resumed',picker);
 await tap('subViewBackBtn');record('02-exit-paused',await V.pausedGate(p,'venue-exit'));A.deepEqual(await G.snap(p),before);record('02-exit',await G.strictSave(p,'02-exit',before,inert));await V.finishLog(p,record);
 return {status:'PASS_NATIVE_HIDDEN_SUPPLEMENT',scope:'hidden-only',width:390,format:'single',sameWindow:true,actualHidden:true,realVisibleResume:true,gameStateUnchanged:true,gameLaunches:0};
}
module.exports={hiddenOnly,strictHidden};
