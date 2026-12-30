'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),E=require(path.resolve(process.argv[3])),{proveStoryHandoff}=require('./story-handoff-proof.cjs'),{verifyOwnerChain}=require('./owner-raw-proof.cjs'),{norm,proveReload}=require('./reload-proof.cjs'),{committedFinalInNewDoc}=require('./storage-browser.cjs');
const F='junchan_gamble_rpg_v7::free_life_v1',H=x=>crypto.createHash('sha256').update(x).digest('hex'),D=path.resolve(process.argv[2]),read=n=>JSON.parse(fs.readFileSync(path.join(D,n),'utf8')),s=read('summary.json');
A.ok(s.pass&&s.required===1&&s.passed===1&&s.syntheticOnly===true&&s.actualHardware===false&&s.externalEgress.length===0);A.equal(s.cases.length,1);A.equal(s.cases[0].tag,'story-handoff');A.ok(s.cases[0].pass);
const x=read('story-handoff-667.json'),c=x.checks;A.ok(x.pass&&x.width===667&&x.height===375);A.deepEqual(x.external,[]);A.deepEqual(x.proxy,[]);A.deepEqual(x.pageErrors,[]);A.deepEqual(x.malformedStorageTrace,[]);
const first=c.initialFixture,before=c.beforeStory,story=c.storyRaw,final=c.returnFree,win=c.returnWindow,route=c.storyNavigation,validate=v=>E.validate(v),fixture=JSON.parse(fs.readFileSync(__dirname+'/story-handoff-fixture.json','utf8'));
A.deepEqual(c.priorActualFixture,fixture);A.equal(H(fixture.raw),fixture.headSHA256);A.ok(first.fixtureOnly&&first.raw.every(v=>v===fixture.raw));
for(const [v,min,mirror] of [[first,200,true],[before,600,true],[story,600,false],[final,600,true]]){
 A.ok(v.raw.length===4&&v.raw.every(q=>typeof q==='string')&&v.begin===v.ordinal&&Number.isSafeInteger(v.ordinal)&&v.quietReadCount>=2&&v.quietObservedMs===v.at-v.quietStart.at&&v.quietObservedMs>=min);
 A.deepEqual(v.raw.map(H),v.sha);A.deepEqual(v.sha,v.quietStart.rawSHA);A.equal(v.document,v.quietStart.document);A.equal(v.ordinal,v.quietStart.ordinal);
 if(mirror)A.ok(v.raw[0]===v.raw[2]&&v.raw[1]===v.raw[3])
}
A.ok(c.storyRoute.href.includes('mode=story')&&c.storyRoute.mode!=='free'&&!c.storyRoute.freeFinance&&!c.storyRoute.frame&&c.storyRoute.guide!=='none'&&c.storyRoute.viewport===667&&Math.abs(c.storyRoute.width-460)<=1);
A.equal(c.storyRoute.document,story.document);A.ok(before.document<story.document&&story.document<final.document&&story.ordinal===0);
A.ok(route.start>=before.at&&route.entered>=route.start&&story.at>=route.entered&&route.oldDocument===before.document&&route.oldOrdinal===before.ordinal);
A.ok(c.fxMount.viewport===667&&Math.abs(c.fxMount.frameWidth-667)<=1&&c.fxMount.guide==='none');A.equal(c.facilities.length,2);
A.ok(c.facilities.every(v=>!v.frame&&v.guide!=='none'&&v.viewport===667&&Math.abs(v.width-460)<=1&&v.back>=44));A.ok(c.facilities[0].title.includes('大学')&&c.facilities[1].title.includes('ゲームセンター'));
const handoff=proveStoryHandoff({before,story,trace:x.storageTrace,key:F,validate});A.ok(handoff.pass&&c.storyHandoff.pass);A.deepEqual(handoff,c.storyHandoff);A.equal(handoff.storyWriteCount,0);
A.ok(x.storageTrace.filter(r=>r.document===story.document&&['ls','idb'].includes(r.store)).length===0);
const owner=verifyOwnerChain({before:first,after:before,trace:x.storageTrace,key:F,validate});A.ok(owner.pass&&c.ownerBeforeStory.pass);A.deepEqual(owner.hashes,c.ownerBeforeStory.hashes);A.deepEqual(owner.actualFencedTrace,c.ownerBeforeStory.actualFencedTrace);
A.ok(win.newDocNaturalWaitMaxMs===15000&&win.quietMs===600&&win.navigationStart>=story.at&&win.entered>=win.navigationStart&&win.naturalWaitMs===final.at-win.entered&&win.naturalWaitMs>=0&&win.naturalWaitMs<=15000&&win.finalReadAt===final.at&&win.newDocument===final.document&&win.newOrdinal===final.ordinal&&win.storyDocument===story.document&&win.attempts>=1);
const commits=committedFinalInNewDoc(final,story,x.storageTrace,F);A.ok(commits&&commits.length===2);A.deepEqual(commits,win.committedFinal);A.deepEqual(win.finalRawSHA,final.raw.map(H));
const replay=proveReload({before,after:final,trace:x.storageTrace,live:final.live,key:F,validate});A.ok(replay.pass&&c.returnReplay.pass&&replay.normalizedCompleteV5Equal&&replay.liveNormalizedCompleteV5Equal);A.deepEqual(replay.headSHA256,c.returnReplay.headSHA256);A.deepEqual(replay.observedWrites,c.returnReplay.observedWrites);
A.deepEqual(norm(before.live),norm(JSON.parse(before.raw[0])));A.deepEqual(norm(final.live),norm(before.live));
const seed=JSON.parse(fixture.raw),account=final.live.junTradeV1;
A.deepEqual(account.journal,seed.junTradeV1.journal);A.equal(account.seq,seed.junTradeV1.seq);A.equal(account.cash,seed.junTradeV1.cash);A.equal(account.position,null);
for(const k of ['walletYen','lifeSavings','cashLedger','balls','sandCreditYen','heldPrizes','junDebt','consumer1Debt','consumer2Debt','yamikinDebt','settledDebt','rentArrears'])A.deepEqual(final.live[k],seed[k]);
const foreign=c.foreignStages,withoutStory=v=>Object.fromEntries(Object.entries(v).filter(([k])=>!k.startsWith('story')));
A.deepEqual(foreign.initial,foreign.beforeStory);A.deepEqual(withoutStory(foreign.story),withoutStory(foreign.initial));A.deepEqual(withoutStory(foreign.returned),withoutStory(foreign.initial));A.ok(c.noOtherGameChange&&c.noNewFinancialOrders&&c.storyFreeWriteZero);
console.log(JSON.stringify({pass:true,required:1,passed:1,actualBrowser:true,actualHardware:false,oldOwnerAttributed:true,storyFreeWriterZero:true,storyObservedRawMirror:handoff.storyMirror,storyRawChanges:handoff.rawChanged,returnNewDocCommitted2:true,completeV5EqualExceptLastSavedAt:true,foreignPreserved:true,facilitiesUnchangedWidth:460,priorActualFourAnd667FXEvidenceSeparate:true},null,2));
