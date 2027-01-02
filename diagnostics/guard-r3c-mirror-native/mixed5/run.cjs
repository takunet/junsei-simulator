'use strict';
const U=require('./support.cjs'),N=require('./qa/natural.cjs');
const {A,fs,P,G,K,B,S,SK,O,LOCK,sha,elapsed,raw,clean,write,account,context,app,click,boot,toQuote,snap,capture,eight}=U;
const MAIN='214b5829a455bee6fe786fda422f807f45c08986',TREE='7fd9168a2bd9bef29e769016bc5126ac4e4a9938',PROD='9657769d525cbad263f246ea7254c3ccd95018c1',TEST='b3f0f24a5f24228d920404fbf561aeac6d08b4eaa25213082ba59224daf2b065',PAY=/持ち物に1本入れました/;
const plan=[{id:'A',oldFirst:true,fx:false,overlap:false},{id:'B',oldFirst:false,fx:false,overlap:false},{id:'C',oldFirst:true,fx:true,overlap:false},{id:'D',oldFirst:false,fx:true,overlap:false},{id:'E',oldFirst:true,fx:false,overlap:true}].map(x=>({...x,w:390,h:844})),proof=require('./actual-two.json');
const parse=x=>typeof x==='string'?JSON.parse(x):null,canonical=G.norm;
const protectedKeys=new Set([K,B,S,S+'::backup',K+'::legacy-recovery-v1',SK,SK+'::backup','junsei.setouchi-card-lab.v1','junsei_local_diagnostics_v1','jun_guide_seen','om.harborPin.best.v1']);
const sharedMutation=e=>['local-clear-native','idb-clear'].includes(e.kind)||protectedKeys.has(e.key)&&['local-set-attempt','local-set-native','local-remove-native','idb-put','idb-put-success','idb-delete'].includes(e.kind);
const stageEvents=s=>{A.equal(s.trace.overflow,false);A.equal(s.trace.peerOverflow,false);return s.trace.events};
const lease=(s,mode='exclusive')=>{const h=s.locks?.held.filter(x=>x.name===LOCK);A.equal(h?.length,1);A.equal(h[0].mode,mode);return h[0].clientId};
async function medals(p,w){if(await p.evaluate(()=>window.__JUN_CORE.getSave().rpg?.medals)!==100){for(const id of ['navWarpBtn','locCenter'])await click(p,id,w);await p.waitForFunction(()=>window.__JUN_CORE.getSave().rpg?.medals===100);if(await p.locator('#subViewBackBtn').isVisible())await click(p,'subViewBackBtn',w);A.equal(await p.evaluate(()=>window.__JUN_CORE.persist(false)),true)}}
function reg(s,active){const ev=stageEvents(s),env=ev.find(e=>e.kind==='environment');A.ok(env?.nativeLocksBefore===true&&env.locksNow===false);A.equal(s.oldFallback,true);const types=['old-autosave-registered','old-beforeunload-registered','old-app-pagehide-registered'];for(const k of types)A.equal(ev.filter(e=>e.kind===k).length,active?1:0);if(active)A.equal(ev.find(e=>e.kind==='old-autosave-registered').delay,2500)}
async function oldBlocked(p,out,name,w,navigate=true){
 if(navigate)await p.goto(app('old-on',true));await p.waitForFunction(()=>Array.from(document.body.children).some(x=>x.style.zIndex==='2147483647'&&x.querySelector('h2')&&Array.from(x.querySelectorAll('button')).some(b=>b.textContent==='再読み込み')&&x.getBoundingClientRect().height>0),null,{timeout:16000});
 const q=await capture(p,out,name);A.ok(q.blocked);A.equal(q.hasCore,false);A.equal(q.live,null);reg(q,false);A.equal(stageEvents(q).filter(sharedMutation).length,0);A.equal(await p.evaluate(()=>window.__JUN_CORE?.persist(false)??false),false);A.equal(await p.evaluate(()=>window.__JUN_CORE?.canReplaceSave()??false),false);await p.screenshot({path:P.join(out,name+'.png'),animations:'disabled'});return q
}
async function oldOrdinary(p,out,w){
 await boot(p,w,true,'old-on',true);await medals(p,w);A.equal(await p.evaluate(()=>window.__JUN_CORE.persist(false)),true);A.equal(await p.evaluate(()=>window.__JUN_CORE.canReplaceSave()),true);
 let s;const until=Date.now()+8000;while(Date.now()<until){s=await snap(p);if(s.raw.ls&&s.raw.idb===s.raw.ls)break;await p.waitForTimeout(100)}A.equal(s.raw.ls,s.raw.idb);A.equal(parse(s.raw.ls).freeSaveHeadVersion,undefined);account(s.live,30000,100,false,0);account(parse(s.raw.ls),30000,100,false,0);reg(s,true);A.equal(s.locks,null);write(out,'old-unmarked-real-active',s);return s
}
function noOldMutation(events,after){const late=events.filter(x=>x.at>=after&&sharedMutation(x));A.deepEqual(late,[],'old actual native app attempted protected data mutation after marker/paid');}
async function oldExit(old,owner,out,doc,active,after){
 await old.goto(O+'/__observer/');
 await owner.waitForFunction(({doc,active})=>{const e=window.__mix.status().peer.filter(x=>x.doc===doc);return e.some(x=>x.kind==='native-pagehide'&&x.trusted)&&(!active||e.some(x=>x.kind==='old-beforeunload-native-end'&&x.trusted)&&e.some(x=>x.kind==='old-app-pagehide-native-end'&&x.trusted))},{doc,active},{timeout:16000});
 const s=await capture(owner,out,'candidate-after-native-old-exit');const peer=s.trace.peer.filter(e=>e.doc===doc);A.ok(peer.some(e=>e.kind==='native-pagehide'&&e.trusted));if(active){A.ok(peer.some(e=>e.kind==='old-beforeunload-native-end'&&e.trusted&&e.result===false));A.ok(peer.some(e=>e.kind==='old-app-pagehide-native-end'&&e.trusted));}
 else A.equal(peer.filter(e=>['old-autosave-registered','old-beforeunload-registered','old-app-pagehide-registered','old-beforeunload-native-end','old-app-pagehide-native-end'].includes(e.kind)).length,0);
 noOldMutation(peer,after);return s
}
async function one(c,p,ctx){
 const {out,baseRoot}=ctx,w=p.w,old=await c.newPage(),owner=await c.newPage();ctx.pages={old,owner};let initialOld=null,seed=null,engine=null;
 if(p.fx){engine=require(P.join(baseRoot,'src/jun-finance-lifecycle-engine.js'));const writer=require(P.join(baseRoot,'src/free-save-gate.js')),host=require(P.join(baseRoot,'src/v5-finance-host.js'));seed=await N.seed(p.oldFirst?old:owner,O,N.makeSeed(engine,writer,host),writer,host,engine);write(out,'exact-marked-fixture',seed.proof)}
 if(p.oldFirst){if(p.fx)initialOld=await oldBlocked(old,out,'old-initial-protected-before-core',w);else initialOld=await oldOrdinary(old,out,w);}
 await boot(owner,w,!p.oldFirst&&!p.fx,'new-on',false);await medals(owner,w);
 if(!p.oldFirst)initialOld=await oldBlocked(old,out,'old-initial-protected-before-core',w);
 const base=await eight(owner,out,'candidate-baseline-eight');lease(base);const cash=p.fx?130000:30000;account(base.live,cash,100,false,0);const baseTrace=stageEvents(base),marker=baseTrace.find(e=>e.kind==='local-set-native'&&e.key===K&&parse(e.raw)?.freeSaveHeadVersion===1);A.ok(marker);
 if(p.oldFirst&&!p.fx){A.ok(initialOld.doc&&initialOld.oldFallback);A.equal(initialOld.live.walletYen,30000);}
 if(p.fx){A.ok(engine.validate(base.live).pending);write(out,'fx-before-strict',await G.strictSave(owner,'mixed-before',clean(base.live),seed.inert))}
 await toQuote(owner,w);const quote=await capture(owner,out,'candidate-prequote-payment');account(quote.live,cash,100,false,0);
 await click(owner,'ferrySodaCarry',w);await owner.locator('#ferrySodaReceipt').getByText(PAY).waitFor();
 const immediate=await capture(owner,out,'candidate-paid-immediate');account(immediate.live,cash-180,100,true,1);account(parse(immediate.raw.ls),cash-180,100,true,1);A.match(immediate.receipt,PAY);
 const paid=await eight(owner,out,'candidate-paid-before-old-resumes-eight');account(paid.live,cash-180,100,true,1);
 if(p.fx){A.deepEqual(engine.validate(paid.live),engine.validate(base.live));write(out,'fx-paid-strict',await G.strictSave(owner,'mixed-paid',clean(paid.live),seed.inert))}
 const until=marker.at,oldActive=p.oldFirst&&!p.fx;await old.bringToFront();const foregroundAt=await old.evaluate(()=>performance.timeOrigin+performance.now());
 let oldAfter;
 if(oldActive){
  // This is the naturally scheduled real old timer; a wait for timestamps alone is insufficient.
  await old.waitForFunction(t=>window.__mix.status().events.some(e=>e.kind==='old-autosave-native-end'&&e.at>=t&&e.result===false),foregroundAt,{timeout:12000});
  const s=await capture(old,out,'old-stale-after-natural-autosave');noOldMutation(stageEvents(s),until);A.equal(s.hasCore,true);account(parse(s.raw.ls),cash-180,100,true,1);A.ok(stageEvents(s).some(e=>e.kind==='old-autosave-native-end'&&e.at>=foregroundAt&&e.result===false));
  const denied=await old.evaluate(()=>{const q=window.__JUN_CORE;return {persist:q.persist(true),reset:q.resetKeepMeta(),slot:q.saveToSlot(1),canReplace:q.canReplaceSave()}});A.deepEqual(denied,{persist:false,reset:false,slot:false,canReplace:false});
  await old.evaluate(()=>window.__JUN_CORE.openDrawer('codex'));await old.locator('#saveCodeBox').fill(await old.evaluate(()=>JSON.stringify(window.__JUN_CORE.getSave())));await old.locator('#loadCodeBtn').click();denied.importMessage=await old.locator('#saveMsg').textContent();A.match(denied.importMessage,/別のタブで保存が進みました/);await old.evaluate(()=>window.__JUN_CORE.closeDrawer());
  write(out,'old-stale-denied-real-bridges',{foregroundAt,...denied});oldAfter=await capture(old,out,'old-stale-after-denied-bridges');noOldMutation(stageEvents(oldAfter),until);account(parse(oldAfter.raw.ls),cash-180,100,true,1);
 }else{oldAfter=await oldBlocked(old,out,'old-after-payment-still-protected',w,false);A.equal(oldAfter.doc,initialOld.doc);account(parse(oldAfter.raw.ls),cash-180,100,true,1);}
 const afterExit=await oldExit(old,owner,out,oldAfter.doc,oldActive,until);account(parse(afterExit.raw.ls),cash-180,100,true,1);
 const postExit=await eight(owner,out,'candidate-after-old-exit-eight');account(postExit.live,cash-180,100,true,1);A.equal(canonical(clean(postExit.live)),canonical(clean(paid.live)));
 const blockedReload=await oldBlocked(old,out,'old-no-lock-reloaded-protected',w);A.notEqual(blockedReload.doc,oldAfter.doc);account(parse(blockedReload.raw.ls),cash-180,100,true,1);
 const postReloadOld=await eight(owner,out,'candidate-after-old-reloaded-eight');account(postReloadOld.live,cash-180,100,true,1);A.equal(canonical(clean(postReloadOld.live)),canonical(clean(paid.live)));
 if(p.fx){A.deepEqual(engine.validate(postReloadOld.live),engine.validate(base.live));write(out,'fx-after-old-strict',await G.strictSave(owner,'mixed-old-after',clean(postReloadOld.live),seed.inert))}
 // Native overlap requires actual old scheduler invocation intersecting exact
 // candidate migration write or the paid write/receipt confirmation window.
 const ev=stageEvents(postReloadOld),peer=postReloadOld.trace.peer.filter(x=>x.doc===oldAfter.doc),oldEvents=[...stageEvents(oldAfter),...peer],dedup=[...new Map(oldEvents.map(x=>[x.doc+':'+x.seq,x])).values()].sort((a,b)=>a.at-b.at);
 const migrationStart=ev.find(e=>e.kind==='local-set-attempt'&&e.key===K&&parse(e.raw)?.freeSaveHeadVersion===1),paidSet=ev.find(e=>e.kind==='local-set-attempt'&&e.key===K&&parse(e.raw)?.walletYen===cash-180&&parse(e.raw)?.rpg?.islandLemonSoda===true),receipt=ev.find(e=>e.kind==='receipt-dom'&&PAY.test(e.text));A.ok(migrationStart&&paidSet&&receipt);
 const callbacks=[];for(let i=0;i<dedup.length;i++)if(dedup[i].kind==='old-autosave-native-start'){const end=dedup.slice(i+1).find(e=>e.kind==='old-autosave-native-end');if(end)callbacks.push({start:dedup[i].at,end:end.at,result:end.result})}
 const windows=[{start:migrationStart.at,end:marker.at},{start:paidSet.at,end:receipt.at}];const overlap=callbacks.filter(x=>windows.some(y=>x.start<=y.end&&x.end>=y.start));write(out,'old-natural-overlap-observation',{doc:oldAfter.doc,callbacks,windows,overlap,status:p.overlap?(overlap.length?'OBSERVED':'UNOBSERVED'):'not-designated-overlap'});if(p.overlap&&overlap.length)A.ok(overlap.every(x=>x.result===false),'actual overlap included unprotected successful old writer');
 noOldMutation(dedup,until);
 // Explicit actual owner release, one old normal marked reader in reverse lane,
 // then genuine candidate reload with exact saved economic state.
 await owner.goto(O+'/__observer/');await owner.waitForFunction(async name=>!(await navigator.locks.query()).held.some(x=>x.name===name),LOCK,{timeout:16000});
 if(p.id==='B'){await boot(old,w,false,'old-on',false);const oldStrict=await eight(old,out,'old-normal-reader-marked-exclusive-eight');lease(oldStrict);account(oldStrict.live,cash-180,100,true,1);await old.goto(O+'/__observer/');await owner.waitForFunction(async name=>!(await navigator.locks.query()).held.some(x=>x.name===name),LOCK,{timeout:16000})}
 await boot(owner,w,false,'new-on',false);const final=await eight(owner,out,'candidate-real-reload-final-eight');account(final.live,cash-180,100,true,1);lease(final);
 if(p.fx){A.deepEqual(engine.validate(final.live),engine.validate(base.live));write(out,'fx-final-strict',await G.strictSave(owner,'mixed-final',clean(final.live),seed.inert))}
 return {actualOldFallback:oldAfter.oldFallback,oldRealTimerExitRequired:oldActive,oldProtectedNoWrites:true,oneReceipt:true,fxExact:p.fx,eightMirrors:true,overlap:p.overlap?(overlap.length?'OBSERVED':'UNOBSERVED'):'not-designated-overlap'}
}
async function execute(browser,products,baseRoot,out){
 const rows=[];for(const p of plan){const dir=P.join(out,'mix-'+p.id);fs.mkdirSync(dir);const row={...p,label:'mix-'+p.id,beginUTC:elapsed(),errors:[],failed:[],external:[]},ctx={out:dir,baseRoot,pages:{}};let c;try{c=await context(browser,products,p.id,p.w,p.h,row);row.result=await one(c,p,ctx);A.deepEqual(row.errors,[]);A.deepEqual(row.failed,[]);A.deepEqual(row.external,[]);row.pass=true}catch(e){row.pass=false;row.error=String(e.stack||e)}finally{for(const [n,page]of Object.entries(ctx.pages))if(page.url()!=='about:blank')await capture(page,dir,'finally-'+n);if(c)await c.close();row.endUTC=elapsed();rows.push(row);write(out,'summary',{scope:'R3C_MIXED_OLD_FALLBACK_ACTUAL_NONMERGE',plan,rows});console.log(JSON.stringify(row))}}
 A.equal(rows.length,5);A.equal(rows.filter(x=>x.pass).length,5,'actual mixed safety failure preserved')
}
if(process.argv[2]==='--self-check'){const b=fs.readFileSync(process.argv[3]);A.equal(sha(b),TEST);A.equal(plan.length,5);A.equal(new Set(plan.map(p=>p.id)).size,5);A.equal(proof.officialMain,MAIN);A.equal(proof.officialTree,TREE);A.equal(proof.modes['new-on'].productTree,PROD);A.ok(b.toString().split('\n')[34].includes('assert.equal(paid.shared.cash,paid.live.cash)'));console.log('MIXED5_STATIC_PLAN_OLD_LINE35_EXACT_NO_BROWSER');process.exit(0)}
A.equal(process.argv[2],'--actual');A.equal(process.env.GITHUB_ACTIONS,'true');A.equal(process.env.GUARD_R3C_MIXED_GO,MAIN+':'+PROD);
const productRoot=P.resolve(process.argv[3]),baseRoot=P.resolve(process.argv[4]),out=P.resolve(process.argv[5]),bound=JSON.parse(fs.readFileSync(P.join(productRoot,'bound.json')));A.equal(bound.main,MAIN);A.equal(bound.currentTree,TREE);A.equal(bound.all2Exact,true);const products={};
for(const k of ['old-on','new-on']){products[k]=fs.readFileSync(P.join(productRoot,k,'index.html'));A.equal(sha(products[k]),proof.modes[k].standaloneSHA);A.equal(bound.modes[k].standaloneSHA,proof.modes[k].standaloneSHA)}
fs.mkdirSync(out);(async()=>{const browser=await require('playwright').chromium.launch();try{await execute(browser,products,baseRoot,out)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
