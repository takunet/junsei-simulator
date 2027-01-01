'use strict';
// Independently verify raw supplemental native hidden evidence, not a replacement for all four old lanes.
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),G=require('./qa/v5.cjs');
const product=P.resolve(process.argv[2]),raw=P.resolve(process.argv[3]),j=(d,n)=>JSON.parse(fs.readFileSync(P.join(d,n),'utf8')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const recon=j(P.join(product,'evidence'),'actual-reconstruction.json');
A.equal(recon.productTree,'756b4b8d60213f2f749d7bd14f64fc01bfed2991');A.equal(recon.baseCommit,'10059c493de57c91f4e2fc8b56431f9ce53053de');A.equal(recon.baseTree,'1712c91d3d2b9b4b46c9647e086ff9da0d65f4a6');A.equal(recon.sourceOnlyTree,'f8dcd6b6b1d81f20307746ebe799a6a24f99cef5');A.equal(recon.runtimeSHA,'5d688d7649270d061932420bee33c654bf0eb1baa12be4d5bdc6a28a6888fcf0');A.equal(recon.standaloneSHA,'a07043259d881cfc611aaa98266681bcfa7cb90a06e7547c690e2d563bfc2abc');A.ok(recon.all436Exact&&recon.allWeb46Exact&&recon.wholeStandaloneProof&&recon.sourceSixAnchorInverse&&recon.bothAliasExact&&recon.allFourActualIndependent);
const E=require(P.join(product,'new-on/src/jun-finance-lifecycle-engine.js')),Host=require(P.join(product,'new-on/src/v5-finance-host.js'));
const label='390-single-hidden-only',dir=P.join(raw,label),summary=j(raw,'summary.json'),trace=j(dir,'trace.json');
A.equal(summary.length,1);A.equal(summary[0].label,label);A.equal(summary[0].success,true);A.deepEqual(summary[0].result,trace.result);A.equal(trace.base,recon.baseCommit);A.equal(trace.tree,recon.sourceOnlyTree);
A.deepEqual(trace.external,[]);A.deepEqual(trace.errors,[]);A.deepEqual(trace.failedRequests,[]);A.equal(trace.browserEnvironment.headed,true);A.equal(trace.browserEnvironment.source,'runner-existing-browser');A.ok(trace.browserEnvironment.xvfbDisplay&&P.isAbsolute(trace.browserEnvironment.executablePath)&&trace.browserEnvironment.browserVersion);
A.deepEqual(trace.result,{status:'PASS_NATIVE_HIDDEN_SUPPLEMENT',scope:'hidden-only',width:390,format:'single',sameWindow:true,actualHidden:true,realVisibleResume:true,gameStateUnchanged:true,gameLaunches:0});
const ids=['medal','smart','rhythm','peak','crane','air'];
function activePhase(a,b){
 A.deepEqual(a.rows.map(x=>x.tab),ids);A.deepEqual(b.rows.map(x=>x.tab),ids);A.equal(a.hidden,false);A.equal(b.hidden,false);A.equal(a.pause,'false');A.equal(b.pause,'false');A.equal(a.live.length,1);A.deepEqual(a.live,b.live);A.ok(!a.overflow&&!b.overflow);let running=0;
 for(const [i,x]of a.rows.entries()){const y=b.rows[i];A.equal(x.visible,y.visible);A.equal(x.visible,String(x.observed.intersecting&&x.observed.ratio>=.01));if(x.ratio<=.0001)A.equal(x.visible,'false');if(x.ratio>=.02)A.equal(x.visible,'true');A.ok(Number.isFinite(x.currentTime)&&Number.isFinite(y.currentTime));if(x.visible==='true'){A.equal(x.play,'running');A.equal(y.play,'running');A.ok(y.currentTime-x.currentTime>=220);running++}else{A.equal(x.play,'paused');A.equal(y.play,'paused');A.ok(Math.abs(y.currentTime-x.currentTime)<=2);A.equal(x.position,y.position)}}
 A.ok(running>0);return a.live[0];
}
function hiddenPhase(s,oldId){
 for(const q of [s.first,s.last]){A.equal(q.hidden,true);A.equal(q.missing,false);A.equal(q.pickerHidden,false);A.equal(q.pause,'true');A.deepEqual(q.live,[]);A.deepEqual(q.rows.map(x=>x.tab),ids);A.ok(!q.overflow);for(const r of q.rows){A.equal(r.visible,'false');A.equal(r.play,'paused');A.ok(Number.isFinite(r.currentTime))}}
 for(const [i,r]of s.first.rows.entries()){const x=s.last.rows[i];A.ok(Math.abs(x.currentTime-r.currentTime)<=2);A.equal(x.position,r.position)}
 A.ok(s.events.some(e=>e.kind==='disconnect'&&e.id===oldId));
}
function nativeTransition(v,hidden,offset){
 const state=hidden?'hidden':'visible';A.equal(v.observed,true);A.equal(v.last.hidden,hidden);A.equal(v.last.state,state);A.ok(v.samples.some(x=>x.hidden===hidden&&x.state===state));A.ok(v.last.events.slice(offset).some(x=>x.hidden===hidden&&x.state===state&&x.trusted===true));
}
const d=j(dir,'hidden-cycle.json');A.equal(d.scope,'REAL_SAME_WINDOW_TAB_NATIVE_VISIBILITY');A.equal(d.syntheticVisibility,false);A.equal(d.focusEmulationDisabledOnly,true);
A.ok(d.disableOriginalFocusSucceeded&&d.disableOtherFocusSucceeded&&d.initialActivationSucceeded&&d.otherActivationSucceeded&&d.returnActivationSucceeded);A.ok(Number.isSafeInteger(d.window.original)&&d.window.original===d.window.other&&d.window.sameContext&&d.window.distinctTargets);A.equal(d.window.createTargetNewWindow,false);A.equal(d.window.createTargetBackground,false);
const oldId=activePhase(d.initial.first,d.initial.last);A.equal(d.initial.visibility.hidden,false);A.equal(d.initial.visibility.state,'visible');
nativeTransition(d.background,true,d.initial.visibility.events.length);A.equal(d.otherFocus.hidden,false);A.equal(d.otherFocus.state,'visible');A.ok(d.stopWallMs>=430);hiddenPhase(d.stop,oldId);
nativeTransition(d.visible,false,d.background.last.events.length);const newId=activePhase(d.resume.first,d.resume.last);A.equal(d.resume.oldId,oldId);A.equal(d.resume.newId,newId);A.notEqual(newId,oldId);A.equal(d.resume.oldDisconnect,true);A.equal(d.returnFocus.hidden,false);A.equal(d.returnFocus.state,'visible');for(const e of d.resume.staleCallbacks)for(const r of e.rows)A.equal(r.after,r.before);
const restore=j(dir,'focus-restore.json');for(const k of ['p','other','originalActivated','otherClosed','otherSessionDetached','originalSessionDetached','browserSessionDetached'])A.equal(restore[k],true,k);
const exit=j(dir,'02-exit-paused.json');for(const v of [exit.first,exit.last]){A.deepEqual(v.live,[]);for(const x of v.rows||[]){A.equal(x.visible,'false');A.ok(x.play==='paused'||x.name==='none'||x.currentTime===null)}}
const io=j(dir,'r2c-observer-native-log.json');A.ok(io.native&&!io.overflow);A.deepEqual(io.live,[]);const groups=new Map();
for(const e of io.events){const g=groups.get(e.id)||{observed:new Set(),disconnected:0};if(e.kind==='observe')g.observed.add(e.tab);if(e.kind==='disconnect')g.disconnected++;if(e.kind==='callback'&&e.disconnected)for(const r of e.rows)A.equal(r.before,r.after);groups.set(e.id,g)}
A.ok(groups.has(oldId)&&groups.has(newId));for(const g of groups.values()){A.deepEqual([...g.observed].sort(),[...ids].sort());A.equal(g.disconnected,1)}
const headKeys=['ls','ss','window','idb'],backs=['lsBackup','ssBackup','windowBackup','idbBackup'];
function snap(r,prior){
 const m=r.fullMirrorOriginal;A.deepEqual(Object.keys(m).sort(),[...headKeys,...backs].sort());for(const k of [...headKeys,...backs]){A.equal(typeof m[k],'string');A.equal(sha(Buffer.from(m[k])),r.fullMirrorSHA[k])}
 for(const k of headKeys)A.equal(m[k],m.ls);for(const k of backs)A.equal(m[k],m.lsBackup);A.equal(r.canonicalV5,G.normalizedDigest(m.ls));
 const h=JSON.parse(m.ls),b=JSON.parse(m.lsBackup),prev=b.version===6&&b.format==='junsei:linked-free:previous-v5:1'?JSON.parse(b.previousFreeV5):b;A.equal(h.version,5);A.equal(prev.version,5);A.ok(prev.lastSavedAt<h.lastSavedAt);Host.validateIntegrated(E,h);A.ok(r.backupGenerations.ready&&r.backupGenerations.existingCopies===4&&r.otherStoryAndCardsUnchanged);A.deepEqual(r.storyIDBOriginal,[r.inactiveOriginal.story,r.inactiveOriginal.storyBackup]);if(prior){A.deepEqual(r.inactiveOriginal,prior.inactiveOriginal);A.deepEqual(r.storyIDBOriginal,prior.storyIDBOriginal)}return G.bodyWithoutStamp(m.ls)
}
const fixture=j(dir,'fixture.json');A.equal(fixture.initialHostShape.wallet,130000);A.equal(fixture.initialHostShape.account,20000);A.equal(fixture.initialHostShape.pending.target,1);A.equal(fixture.actual.hostValidate,true);A.equal(Object.keys(fixture.actual.allEightRaw).length,8);for(const [k,v]of Object.entries(fixture.actual.allEightRaw))A.equal(sha(Buffer.from(v)),fixture.actual.allEightSHA[k]);
const a=j(dir,'00-before.json'),before=snap(a);A.equal(before.walletYen,130000);A.equal(before.rpg.medals,100);A.equal(E.validate(before).cash,20000);A.equal(E.validate(before).pending.target,1);A.deepEqual(snap(j(dir,'01-after-native-hidden.json'),a),before);A.deepEqual(snap(j(dir,'02-exit.json'),a),before);
for(const n of ['00-picker-in-front.png','01-picker-resumed.png'])A.ok(fs.statSync(P.join(dir,n)).size>0);
console.log(JSON.stringify({pass:true,supplementOnly:true,priorFullFourStillRequired:true,actualHiddenNative:1,actualTrustedVisibleResume:1,sameNativeWindow:true,focusRestored:true,hiddenFrozenMs:d.stopWallMs,oldObserver:oldId,newObserver:newId,allObserverGroupsDisconnected:groups.size,supplementV5EightMirrorSnapshots:3,gameLaunches:0,gameStateUnchanged:true,productTree:recon.productTree,baseCommit:recon.baseCommit,sourceOnlyTree:recon.sourceOnlyTree,runtimeSHA:recon.runtimeSHA,standaloneSHA:recon.standaloneSHA,external:0,errors:0,failedRequests:0,realHardware:false},null,2));
