'use strict';
const U=require('../native28/support.cjs'),F=require('./native-hook.cjs'),A=U.A,{fs,P,K,B,O,sha,raw,elapsed,write,account,marks,ownerReady,boot,toQuote,pay,click,capture,eight,fixture,seed,app,live,snap}=U;
const proof=require('../native28/actual-four.json'),MAIN=proof.officialMain,PROD=proof.modes['new-on'].productTree,PAY=/持ち物に1本入れました/;
const plan=[{id:'prior-transaction',mode:'prior-on',kind:'transaction',oldControl:true},...['open','transaction','store','cursor-1','cursor-2','result-read','put-1','put-2','native-abort','event-before-terminal','terminal-before-event','required-tx','private-no-access'].map(kind=>({id:kind,mode:'new-on',kind,oldControl:false}))];
const optionals=new Set(plan.filter(p=>!['required-tx','private-no-access','event-before-terminal','terminal-before-event'].includes(p.kind)).map(p=>p.kind));
async function context(browser,products,lane,row){
 const c=await browser.newContext({offline:true,viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
 const args={channel:'r3c-fault-base-'+lane,key:K,back:B,slot:U.S};const fargs={...args,channel:'r3c-fault-extra-'+lane};
 await c.addInitScript({content:'('+U.install.toString()+')('+JSON.stringify(args)+');('+F.installMirrorFault.toString()+')('+JSON.stringify(fargs)+');'});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==O){row.external.push(u.href);return r.abort()}if(['/__qa-seed/','/__observer/'].includes(u.pathname))return r.fulfill({body:'<!doctype html><title>isolated fixture</title>',contentType:'text/html'});const variant=u.searchParams.get('variant')||'new-on';A.ok(products[variant],variant);return r.fulfill({body:products[variant],contentType:'text/html; charset=utf-8'})});
 c.on('page',p=>{p.on('pageerror',e=>row.errors.push({page:p.url(),error:e.message}));p.on('requestfailed',r=>row.failed.push({url:r.url(),error:r.failure()?.errorText}))});
 return c;
}
const isOrder=k=>k.endsWith('terminal')||k==='terminal-before-event';
const status=p=>p.evaluate(()=>window.__mirrorFault.status());
const arm=(p,kind,prior)=>p.evaluate(x=>window.__mirrorFault.arm(x.kind,x.prior),{kind,prior});
function annotate(obj){if(obj&&typeof obj==='object'){for(const [k,v]of Object.entries(obj)){if(typeof v==='string'&&['raw','readback','head','backup','prior','oldRaw','newRaw'].includes(k)&&v.startsWith('{')){obj[k+'SHA256']=sha(v);obj[k+'Bytes']=Buffer.byteLength(v)}else if(v&&typeof v==='object')annotate(v)}}return obj}
async function observed(p,out,label,includeIDB=true){const s=await snap(p,includeIDB);s.mirror=annotate(await status(p));write(out,label,s);return s}
async function blocked(p){await marks(p).waitFor({timeout:16000});A.equal(await p.evaluate(()=>window.__JUN_CORE.canReplaceSave()),false);A.equal(await p.evaluate(()=>window.__JUN_CORE.persist(false)),false)}
const terminal=(p,k)=>p.waitForFunction(({k})=>{const s=window.__mirrorFault.status();return s.events.some(x=>x.kind===k)}, {k},{timeout:12000});
function exactSharedLive(s){A.equal(typeof s.raw.ls,'string');A.equal(s.raw.ls,JSON.stringify(s.live));}
function exactReceipt(s){account(s.live,29820,true,1);account(JSON.parse(s.raw.ls),29820,true,1);exactSharedLive(s);A.equal(s.raw.ss,s.raw.ls);A.equal(s.raw.w,s.raw.ls);A.equal(s.raw.lb,s.raw.sb);A.equal(s.raw.lb,s.raw.wb);A.match(s.receipt||'',PAY);A.equal(s.trace.events.filter(e=>e.kind==='receipt-dom'&&PAY.test(e.text)).length,1)}
function runnerBoundary(b,s){
 // The baseline was a real readonly pair. Any subsequent complete ordinary
 // transaction updates it only by its actual full successful request bytes.
 const ev=s.mirror.events;const prior={head:b.raw.idb,backup:b.raw.idbBackup};A.equal(s.mirror.overflow,false);
 const fault=ev.find(x=>x.kind==='controlled-fault'),op=ev.find(x=>x.kind==='optional-open-attempt'),end=ev.find(x=>x.kind==='optional-native-abort')||fault;
 const start=ev.find(x=>x.kind==='boundary-read-start'),done=ev.find(x=>x.kind==='boundary-read-complete');A.ok(fault&&op&&end&&start&&done&&done.trusted&&end.at<=start.at&&start.at<=done.at);
 const reads=ev.filter(x=>x.kind==='boundary-read-get-success'&&x.oid===done.oid);A.equal(reads.length,2);
 const born=ev.filter(x=>x.kind==='journal-complete'&&x.at>b.idbObservedAt&&x.at<=s.idbObservedAt&&ev.some(y=>y.kind==='journal-native-put'&&y.jid===x.jid));
 const apply=(pair,t)=>{A.ok(t.trusted);const put=ev.filter(x=>x.kind==='journal-native-put'&&x.jid===t.jid);if(!put.length)return pair;A.equal(put.length,2);
  const vals={};for(const k of [K,B]){const p=put.find(x=>x.key===k);A.ok(p);const q=ev.find(x=>x.kind==='journal-put-success'&&x.jid===t.jid&&x.rid===p.rid);A.ok(q?.trusted&&q.raw===p.raw&&q.result===k&&q.at<=t.at);vals[k]=q.raw;}return {head:vals[K],backup:vals[B]};};
 const pre=born.filter(x=>ev.indexOf(x)<ev.indexOf(end)).reduce(apply,prior);
 const actual={head:reads.find(x=>x.key===K)?.raw,backup:reads.find(x=>x.key===B)?.raw};A.ok(reads.every(x=>x.trusted&&x.at<=done.at));A.deepEqual(actual,pre,'target boundary pair is not the exact committed predecessor');
 A.equal(born.filter(x=>ev.indexOf(x)>ev.indexOf(end)&&ev.indexOf(x)<ev.indexOf(done)&&ev.some(y=>y.kind==='journal-native-put'&&y.jid===x.jid)).length,0,'later normal writer preceded fault-boundary observation');
 const current=born.reduce(apply,prior);A.deepEqual(current,{head:s.raw.idb,backup:s.raw.idbBackup},'actual later pair not accounted by native complete writes');
 const ls=ev.filter(x=>x.kind==='journal-native-LS-set'&&x.at<=op.at);A.equal(ls.findLast(x=>x.key===K)?.raw,op.head);A.equal(ls.findLast(x=>x.key===B)?.raw,op.backup);
 A.equal(U.canonical(U.cleanBody(JSON.parse(op.head))),U.canonical(U.cleanBody(s.live)),'full paid body changed beyond stamp');
 const newer=ev.filter(x=>x.kind==='journal-native-LS-set'&&x.at>=op.at&&x.at<=s.observedAt);
 for(const x of newer)A.equal(x.raw,x.readback);const last=(k,old)=>newer.findLast(x=>x.key===k)?.raw??old;A.equal(last(K,op.head),s.raw.ls);A.equal(last(B,op.backup),s.raw.lb);
 return {boundary:done.oid,targetTerminalAt:end.at,boundaryCompleteAt:done.at,priorHeadSHA:sha(pre.head),priorBackupSHA:sha(pre.backup),observedHeadSHA:sha(actual.head),observedBackupSHA:sha(actual.backup),currentHeadSHA:sha(current.head),currentBackupSHA:sha(current.backup),priorOrdinaryCommits:born.filter(x=>ev.indexOf(x)<ev.indexOf(end)).length,laterOrdinaryCommits:born.filter(x=>ev.indexOf(x)>ev.indexOf(done)).length,targetPaidSHA:sha(op.head),actualSharedSHA:sha(s.raw.ls)};
}
async function normalLane(c,p,out,pages){
 const a=await c.newPage(),b=await c.newPage();pages.a=a;pages.b=b;
 await boot(a,390,true,p.mode);await toQuote(a,390);await b.goto(O+'/__observer/');await b.evaluate(()=>window.__mirrorFault.listen());
 const before=await eight(a,out,'before-eight',1);account(before.live,30000,false,0);await arm(a,p.kind,before.raw.ls);
 await click(a,'ferrySodaCarry',390);
 if(isOrder(p.kind)){
  await blocked(a);await b.waitForFunction(()=>window.__mirrorFault.status().ack?.ok===true);
  await a.waitForFunction(()=>window.__mirrorFault.status().ack?.ok===true);
  await terminal(a,p.kind==='event-before-terminal'?'optional-native-abort':'optional-native-complete');
  const s=await observed(a,out,'after-order-A'),ob=await observed(b,out,'after-order-B');exactSharedLive(s);
  account(s.live,29820,true,1);account(JSON.parse(s.raw.ls),29820,true,1);A.doesNotMatch(s.receipt||'',PAY);A.ok(s.blocked);A.ok(ob.mirror.ack.ok);A.equal(s.raw.ls,ob.mirror.ack.after.head);A.equal(s.raw.lb,ob.mirror.ack.after.backup);A.equal(s.raw.ss,s.raw.ls);A.equal(s.raw.w,s.raw.ls);
  if(p.kind==='event-before-terminal'){A.equal(s.raw.idb,before.raw.idb);A.equal(s.raw.idbBackup,before.raw.idbBackup)}
  else {A.equal(s.raw.idb,s.raw.ls);A.equal(s.raw.idbBackup,s.raw.lb)}
  await a.waitForTimeout(2700);const later=await observed(a,out,'stopped-after-autosave');exactSharedLive(later);A.equal(later.raw.ls,s.raw.ls);A.equal(later.raw.lb,s.raw.lb);A.doesNotMatch(later.receipt||'',PAY);
  await a.reload();await ownerReady(a);const r=await observed(a,out,'actual-reload');exactSharedLive(r);account(r.live,29820,true,1);account(JSON.parse(r.raw.ls),29820,true,1);return;
 }
 A.ok(optionals.has(p.kind));await a.locator('#ferrySodaReceipt').getByText(PAY).waitFor();await terminal(a,'controlled-fault');
 if(['store','cursor-1','cursor-2','result-read','put-1','put-2','native-abort'].includes(p.kind))await terminal(a,'optional-native-abort');
 await terminal(a,'boundary-read-complete');const s=await observed(a,out,'paid-fault-immediate');exactReceipt(s);A.equal(s.mirror.armed.fired,1);write(out,'native-target-boundary-witness',runnerBoundary(before,s));
 A.equal(await a.evaluate(()=>window.__JUN_CORE.canReplaceSave()),true);
 const buy=a.locator('#ferrySodaCarry'),count=await buy.count();A.ok(count<=1);const button={count,visible:count===1&&await buy.isVisible(),enabled:count===1&&await buy.isEnabled(),clicked:false};if(button.visible&&button.enabled){await click(a,'ferrySodaCarry',390);button.clicked=true;}write(out,'second-buy-native-button',button); // No forced action on a sold/disabled control.
 const second=await observed(a,out,'second-attempt-or-disabled');exactSharedLive(second);account(second.live,29820,true,1);account(JSON.parse(second.raw.ls),29820,true,1);
 await a.reload();await ownerReady(a);const r=await observed(a,out,'actual-reload');exactSharedLive(r);account(r.live,29820,true,1);account(JSON.parse(r.raw.ls),29820,true,1);
}
async function offlineLane(c,p,out,pages){
 const a=await c.newPage(),b=await c.newPage();pages.a=a;pages.b=b;const h=raw(fixture(30000,100)),back=raw(fixture(30000,90));await seed(a,{session:h,idb:p.kind==='required-tx'?h:null,backup:back});await b.goto(O+'/__observer/');
 const storage=p.kind==='required-tx'?'idb':'private';await a.goto(app('new-on',storage));await ownerReady(a);await boot(a,390,false,'new-on',storage,false);await toQuote(a,390);
 const s=await observed(a,out,'offline-before',p.kind==='required-tx');account(s.live,30000,false,0);await arm(a,p.kind,null);
 if(p.kind==='required-tx'){
  await click(a,'ferrySodaCarry',390);await blocked(a);await terminal(a,'controlled-fault');
  const after=await observed(a,out,'required-failed-no-debit');account(after.live,30000,false,0);A.equal(U.canonical(U.cleanBody(after.live)),U.canonical(U.cleanBody(s.live)));A.doesNotMatch(after.receipt||'',PAY);A.equal(after.raw.ss,s.raw.ss);A.equal(after.raw.w,s.raw.w);A.equal(after.raw.idb,s.raw.idb);A.equal(after.raw.idbBackup,s.raw.idbBackup);
 }else{
  await pay(a,390);const after=await observed(a,out,'private-only-paid',false);account(after.live,29820,true,1);account(JSON.parse(after.raw.ss),29820,true,1);A.equal(after.raw.ss,after.raw.w);A.equal(after.raw.ss,JSON.stringify(after.live));A.equal(after.raw.ls,null);A.equal(after.raw.lb,null);A.equal(after.trace.events.filter(e=>['idb-open','idb-tx','idb-put'].includes(e.kind)).length,0);A.equal(after.mirror.events.filter(e=>e.kind==='optional-native-open').length,0);
 }
 await a.reload();await ownerReady(a);const r=await observed(a,out,'actual-reload',p.kind==='required-tx');account(r.live,p.kind==='required-tx'?30000:29820,p.kind!=='required-tx',p.kind==='required-tx'?0:1);
}
async function execute(browser,products,out){
 const rows=[];for(const p of plan){const sub=P.join(out,p.id);fs.mkdirSync(sub);const row={...p,beginUTC:elapsed(),errors:[],failed:[],external:[]},pages={};let c;try{c=await context(browser,products,p.id,row);if(['required-tx','private-no-access'].includes(p.kind))await offlineLane(c,p,sub,pages);else await normalLane(c,p,sub,pages);A.deepEqual(row.external,[]);A.deepEqual(row.failed,[]);if(p.oldControl){A.equal(row.errors.length,1);A.match(row.errors[0].error,/R3c native mirror fixture transaction/)}else A.deepEqual(row.errors,[]);row.pass=true}catch(e){row.pass=false;row.error=String(e.stack||e)}finally{for(const [n,page]of Object.entries(pages))try{await observed(page,sub,'finally-'+n,p.kind!=='private-no-access')}catch(e){write(sub,'finally-'+n+'-capture-error',{error:String(e.stack||e)});row.pass=false;row.finalCaptureFailure=true}if(row.pass&&(!fs.existsSync(P.join(sub,'finally-a.json'))||!fs.existsSync(P.join(sub,'finally-b.json')))){row.pass=false;row.finalCaptureFailure=true}if(c)await c.close();row.endUTC=elapsed();rows.push(row);write(out,'summary',{scope:'OPTIONAL_MIRROR_NATIVE_FAULTS_NOT_RELEASE',priorNegativeSeparate:true,plan,rows});console.log(JSON.stringify(row))}}
 A.equal(rows.length,plan.length);A.equal(rows.filter(x=>x.pass).length,plan.length,'original native fault NG retained')
}
if(process.argv[2]==='--self-check'){A.equal(plan.length,14);A.equal(new Set(plan.map(p=>p.id)).size,14);A.equal(plan.filter(p=>p.oldControl).length,1);A.equal(proof.newActualRun,53310390988);console.log('STATIC native fault 14 lanes: prior negative1, new13; no browser');process.exit(0)}
A.equal(process.argv[2],'--actual');A.equal(process.env.GITHUB_ACTIONS,'true');A.equal(process.env.GUARD_R3C_NATIVE_GO,MAIN+':'+PROD);const root=P.resolve(process.argv[3]),out=P.resolve(process.argv[4]),bound=JSON.parse(fs.readFileSync(P.join(root,'bound.json'))),products={};A.equal(bound.all4Exact,true);A.equal(bound.priorControlExact,true);
for(const k of ['prior-on','new-on']){const b=fs.readFileSync(P.join(root,k,'index.html'));A.equal(sha(b),proof.modes[k].standaloneSHA);A.equal(bound.modes[k].standaloneSHA,proof.modes[k].standaloneSHA);products[k]=b}
fs.mkdirSync(out);(async()=>{const browser=await require('playwright').chromium.launch();try{await execute(browser,products,out)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
