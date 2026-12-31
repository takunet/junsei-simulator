'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const D=__dirname,E=require('./candidate-engine.js'),O=require('./old-engine.js');
const clone=x=>JSON.parse(JSON.stringify(x)),j=x=>JSON.stringify(x),a=s=>s.junTradeV1,free={version:5,gameMode:'free',day:21,walletYen:1500000,lifeSavings:220000,cashLedger:[],otherGame:{sentinel:true}},run='123456789012345678901234';
const apply=(M,s,c)=>M.applyReviewed(s,M.token(a(s)),c,c.type==='tick'?null:M.review(s,c)),tick=(M,s)=>apply(M,s,{type:'tick'}),until=(M,s,t)=>{while(a(s).tick<t)s=tick(M,s);return s};
const S=E.regularProfiles, H=E.regularHorizon;A.equal(S.length,16);A.equal(new Set(S.map(p=>p.currency)).size,9);A.equal(S.reduce((s,p)=>s+p.weight,0),140);A.equal(H,5760);
let totalTicks=0,quoteChecks=0,indexChecks=0,legacyQuotes=0,records=0,forecastChecks=0,simultaneous=0,coexisting=0,neutral=0,positive=0,negative=0,actualMoneyChecks=0,priorVersionChecks=0,viewCells=0,unknownViews=0,rejected=0;
const sources=Object.fromEntries(S.map(p=>[p.id,p.source])); for(const v of Object.values(sources))A.match(v,/^https:\/\//);
const weight=Object.fromEntries(S.map(p=>[p.id,p.weight])),unit=Object.fromEntries(S.map(p=>[p.id,p.unit]));
// Existing exact historical tape, exported only in this test harness. No product code patch.
const oldSource=fs.readFileSync(path.join(D,'old-engine.js'),'utf8'); const marker='return api;\n\n});';A.equal(oldSource.split(marker).length,2);
const sandbox={module:{exports:{}},globalThis:{}};vm.runInNewContext(oldSource.replace(marker,'return {...api,__tape:tapeAPI};\n\n});'),sandbox);const tapeAPI=sandbox.module.exports.__tape;
const ccy=['USD','EUR','GBP','AUD','NZD','CAD','CHF','SGD','JPY'],anchors=[153428,159821,194572,101000,94000,113000,170500,114500,1000],axes=['USD','EUR','GBP','JPY','AUD','NZD','CAD','CHF','SGD'];
function h(seed,i,axis){let u=(seed^Math.imul(i+991,1597334677)^Math.imul(axis+5,3812015801))>>>0;u^=u>>>16;u=Math.imul(u,2246822507);u^=u>>>13;u=Math.imul(u,3266489909);return(u^u>>>16)>>>0}
function noise(seed,t,axis,period,amp){const i=Math.floor(t/period),x=t%period;return Math.round(((h(seed,i,axis)%2001-1000)*(period-x)+(h(seed,i+1,axis)%2001-1000)*x)*amp/(period*1000))}
function predicted(seed,t,r,profile,tape){const age=t-r.dueTick,x=r.actual-r.forecast,dir=Math.sign(x),a=x===0?0:Math.min(44,6+Math.round(30*Math.abs(x)/Math.max(profile.step,profile.variation||profile.step))),amp=a*dir*(160-age)/160;
 const base=anchors.map((p,i)=>{if(i===8)return 1000;const exp=r.currency===ccy[i]?1:r.currency==='JPY'?-1:0;return Math.round(p*(1+exp*amp/10000)+noise(seed,t,i*6,2048,950)+noise(seed,t,1+i*6,135,350)+noise(seed,t,2+i*6,19,95)+noise(seed,t,3+i*6,3,19)+noise(seed,t,4+i*6,1,5))});
 const q={};for(const p of E.PAIRS){const [b,c]=p.split('/').map(v=>ccy.indexOf(v)),m0=Math.round(base[b]*10**E.digits(p)/base[c]),m=tape.adjustMid(p,m0,t),spread=(E.LEGACY_PAIRS.includes(p)?p==='EUR/USD'?9:p==='GBP/JPY'?19:9:Math.max(3,Math.ceil(m*12/100000)))+(age<6?8:0)+tape.extraSpread(p,m,t);q[p]={mid:m,bid:m-Math.floor(spread/2),ask:m+Math.ceil(spread/2),tick:t}}
 const policy=profile.kind==='金利政策'||profile.kind==='為替政策',risk=policy?-1:1,f=[risk*1.1,r.currency==='JPY'?-1.2:risk*.3,-risk*.45,r.currency==='USD'?risk*.3:0,r.currency==='JPY'?-.4:.5,-risk*.7,r.currency==='USD'?-.6:0,r.currency==='USD'?.25:0];
 const idx=Array.from(tape.frameAt(t).indices,z=>({...z})).map((z,i)=>({...z,value:Math.round(z.value*100+Math.round(amp*f[i]))/100}));
 return {q,idx,amp}
}
const bySeed=[];
for(const seed of [7,14,0xdeadbeef]){
 let s=E.create(free,seed,run),o=O.create(free,seed,run);
 s=until(E,s,17291);o=until(O,o,17291);A.deepEqual(s,o);const prevOld=O.forAccount(a(o)).news(seed,a(o).tick).nextName;
 s=tick(E,s);o=tick(O,o);A.equal(a(s).marketEpoch.regular.since,17291);A.equal(E.forAccount(a(s)).regularStart,17452);A.equal(E.forAccount(a(s)).news(seed,17292).published.name,O.forAccount(a(o)).news(seed,17292).published.name);
 let clean=clone(s);delete a(clean).marketEpoch.regular;delete a(clean).anchor.marketWitness.regular;A.deepEqual(clean,o);
 s=until(E,s,17451);o=until(O,o,17451);const m=E.forAccount(a(s)),old=O.forAccount(a(o));
 for(let t=17280;t<=17451;t++){for(const p of E.PAIRS){A.deepEqual(m.quote(seed,t,p),old.quote(seed,t,p));legacyQuotes++}A.deepEqual(m.marketFrame(t),old.marketFrame(t));const n=m.news(seed,t),n0=old.news(seed,t);if(t<17292)A.deepEqual(n,n0);else{A.equal(n.nextTick,n0.nextTick);A.deepEqual({...n,nextName:n0.nextName},n0)}}
 A.throws(()=>m.quote(seed,17452,'USD/JPY'));rejected++;A.throws(()=>m.regularRecord(17452,17452));rejected++;A.throws(()=>m.regularRecord(17451.5));rejected++;
 A.equal(m.regularRecord(17452,17291),null);A.equal(m.regularUpcoming(17452,17452,17291).length,0);
 const tape=tapeAPI.createTape(seed,17280,4),counts=[{},{}],prior=new Map(),keys=new Set(),seedSummary={seed,first:17452,coexist:0,simultaneous:0};
 for(let k=0;k<280;k++){const due=17452+k*160;s=until(E,s,due-1);totalTicks+=k===0?172:160;
  const before=E.forAccount(a(s)),ann=before.regularRecord(due);A.equal(ann.status,'announced');A.equal(ann.actual,null);A.equal(ann.headline,null);A.equal(ann.publishedTick,null);A.equal(ann.previous,prior.get(ann.type)??null);A.equal(before.news(seed,due-1).nextName,ann.name);A.throws(()=>before.quote(seed,due,'USD/JPY'));rejected++;
  const horizon=before.regularUpcoming(due,due+H*2);A.ok(horizon.length>0&&horizon.length<=36);for(const x of horizon){A.ok(x.dueTick<=due-1+H);A.equal(x.actual,null);A.equal(x.headline,null);A.equal(x.publishedTick,null);A.ok(!Object.hasOwn(x,'direction')&&!Object.hasOwn(x,'amplitude')&&!Object.hasOwn(x,'difference'));forecastChecks++}
  s=tick(E,s);const b=E.forAccount(a(s)),r=b.regularRecord(due),n=b.news(seed,due),profile=S.find(p=>p.id===r.type);A.equal(r.status,'published');A.equal(r.key,ann.key);A.equal(n.regular.key,r.key);A.equal(n.published.key,r.key);A.equal(r.forecast,ann.forecast);A.equal(r.previous,prior.get(r.type)??null);A.equal(r.publishedTick,due);A.ok(Number.isSafeInteger(r.actual)&&r.actual>=profile.min&&r.actual<=profile.max&&r.actual%profile.step===0);A.equal(r.unit,unit[r.type]);A.equal(r.source,sources[r.type]);A.ok(!keys.has(r.key));keys.add(r.key);prior.set(r.type,r.actual);counts[Math.floor(k/140)][r.type]=(counts[Math.floor(k/140)][r.type]||0)+1;records++;
  if(r.actual===r.forecast)neutral++;else if(r.actual>r.forecast)positive++;else negative++;
  const f=b.marketFrame(due),hist=clone(tape.frameAt(due).bulletin);A.deepEqual(f.bulletin,hist);A.deepEqual(n.bulletin,hist);if(hist){A.notEqual(r.key,hist.key);seedSummary.coexist++;coexisting++;if(hist.tick===due){simultaneous++;seedSummary.simultaneous++}}
  // Direct independent quote/index oracle uses the untouched old 500 tape.
  const expected=predicted(seed,due,r,profile,tape);
  for(const p of E.PAIRS){A.deepEqual(b.quote(seed,due,p),expected.q[p],seed+'/'+due+'/'+p);quoteChecks++}
  A.deepEqual(f.indices,expected.idx);indexChecks+=8;
  const raw=j(s),reload=clone(s);E.validate(reload);const again=E.forAccount(a(reload));A.deepEqual(again.regularRecord(due),r);A.deepEqual(again.news(seed,due),n);A.equal(j(s),raw);
  // One tick later: same exact unique effect/ID, decays; no double application.
  s=tick(E,s);const next=E.forAccount(a(s)),exp=predicted(seed,due+1,r,profile,tape);A.equal(next.news(seed,due+1).regular.key,r.key);
  for(const p of E.PAIRS){A.deepEqual(next.quote(seed,due+1,p),exp.q[p]);quoteChecks++}A.deepEqual(next.marketFrame(due+1).indices,exp.idx);indexChecks+=8;
 }
 A.deepEqual(counts[0],weight);A.deepEqual(counts[1],weight);A.equal(keys.size,280);seedSummary.counts=counts;bySeed.push(seedSummary);
}
A.ok(neutral&&positive&&negative);A.ok(simultaneous>0);
const legacyRevisions=[];
for(const version of [2,3,4]){
 let o=O.create(free,33+version,run);o=tick(O,o);
 // Fixture represents an accepted historical catalogue marker. Model it with
 // original validator, then every later tick is real product applyReviewed.
 a(o).marketEpoch.alg=version;a(o).anchor.marketWitness.alg=version;O.validate(o);
 o=apply(O,o,{type:'deposit',amount:500000});o=apply(O,o,{type:'open',pair:'USD/JPY',side:1,size:100,lev:3});const pos=a(o).position;
 o=apply(O,o,{type:'reserve',intent:'exit',kind:'limit',pair:pos.pair,side:-pos.side,size:pos.size,lev:pos.lev,position:pos.order,target:9999999,ttl:240});
 const original=clone(o),snapshot=j(o),oldm=O.forAccount(a(o)),newm=E.forAccount(a(o));E.validate(o);A.equal(j(o),snapshot);A.deepEqual(a(o).position,pos);A.deepEqual(newm.quote(a(o).seed,a(o).tick,'USD/JPY'),oldm.quote(a(o).seed,a(o).tick,'USD/JPY'));
 let shadow=clone(o),s=clone(o),savedVersion=a(s).marketEpoch.alg,transition=null,prior=a(s).tick;
 while(!a(s).marketEpoch.regular){const prev=clone(s),a0=a(prev),before=E.forAccount(a0);s=tick(E,s);shadow=tick(O,shadow);const strip=clone(s);if(a(strip).marketEpoch.regular){delete a(strip).marketEpoch.regular;delete a(strip).anchor.marketWitness.regular}A.deepEqual(strip,shadow);const now=E.forAccount(a(s)),oldNow=O.forAccount(a(shadow));for(const pair of (a(s).tick%16===0?E.PAIRS:['USD/JPY','EUR/USD','SGD/JPY'])){A.deepEqual(now.quote(a(s).seed,a(s).tick,pair),oldNow.quote(a(shadow).seed,a(shadow).tick,pair));legacyQuotes++}A.deepEqual(now.marketFrame(a(s).tick),oldNow.marketFrame(a(shadow).tick));require('./candidate-host.js').verify(E,{...prev,junTradeLinkV1:2,junTradeTickWall:a0.tick},{...s,junTradeLinkV1:2,junTradeTickWall:a(s).tick},{type:'tick'});if(now.marketCatalogueVersion!==before.marketCatalogueVersion){A.equal(now.marketCatalogueVersion,4);A.equal((a(s).tick-1-a0.marketEpoch.since)%208,0);transition=a(s).tick}
 andAssert: {if(a(s).marketEpoch.regular){A.equal(now.marketCatalogueVersion,4);A.equal((a(s).tick-17292)%160,0);A.equal(now.regularStart,a(s).tick+160);A.deepEqual(a(s).position,a0.position);A.deepEqual(a(s).pending,a0.pending);A.equal(a(s).cash,a0.cash);A.deepEqual(a(s).journal,a0.journal);A.equal(s.walletYen,prev.walletYen);A.equal(s.lifeSavings,prev.lifeSavings);break andAssert}}
 A.ok(a(s).tick-prior<800)}
 E.validate(clone(s));const m=E.forAccount(a(s)),r=a(s).marketEpoch.regular;
 for(let t=original.junTradeV1.tick-1;t<=original.junTradeV1.tick;t++)for(const p of E.PAIRS){A.deepEqual(m.quote(a(s).seed,t,p),oldm.quote(a(original).seed,t,p));legacyQuotes++}
 const bad=[x=>{a(x).marketEpoch.regular.since++;a(x).anchor.marketWitness.regular.since++},x=>{a(x).marketEpoch.regular.alg=3;a(x).anchor.marketWitness.regular.alg=3},x=>{a(x).anchor.marketWitness.regular.seq++},x=>{a(x).marketEpoch.regular.rev=a(x).rev;a(x).anchor.marketWitness.regular.rev=a(x).rev}];
 for(const change of bad){const x=clone(s);change(x);A.throws(()=>E.validate(x));rejected++}
 A.deepEqual(s.otherGame,original.otherGame);A.equal(s.walletYen,original.walletYen);A.equal(s.lifeSavings,original.lifeSavings);priorVersionChecks++;legacyRevisions.push({version,from:savedVersion,transition,marker:r.since,firstNew:m.regularStart,position:a(s).position?.order,pending:a(s).pending?.id??null});
}

// Imported 397→446 lineage with earlier extension witness; natural second
// extension 446→500 and subsequent regular marker are independently verified.
{
 let old=O.create(free,91,run);old=tick(O,old);a(old).marketEpoch.alg=2;a(old).anchor.marketWitness.alg=2;O.validate(old);
 old=until(O,old,17489);a(old).marketEpoch.extension.alg=3;a(old).anchor.marketWitness.extension.alg=3;O.validate(old);
 let next=clone(old),shadow=clone(old),parent=require('./candidate-host.js'),second=null;
 while(!a(next).marketEpoch.regular){const prev=clone(next);next=tick(E,next);shadow=tick(O,shadow);const strip=clone(next);if(a(strip).marketEpoch.regular){delete a(strip).marketEpoch.regular;delete a(strip).anchor.marketWitness.regular}A.deepEqual(strip,shadow);parent.verify(E,{...prev,junTradeLinkV1:2,junTradeTickWall:a(prev).tick},{...next,junTradeLinkV1:2,junTradeTickWall:a(next).tick},{type:'tick'});
 const nm=E.forAccount(a(next)),om=O.forAccount(a(shadow));if(a(next).marketEpoch.extension2&&!second)second=a(next).tick;A.deepEqual(nm.marketFrame(a(next).tick),om.marketFrame(a(shadow).tick));for(const p of (a(next).tick%16===0?E.PAIRS:['USD/JPY','EUR/USD','SGD/JPY'])){A.deepEqual(nm.quote(a(next).seed,a(next).tick,p),om.quote(a(shadow).seed,a(shadow).tick,p));legacyQuotes++}}
 A.equal(second,17697);A.equal(a(next).marketEpoch.extension2.alg,4);A.equal(E.forAccount(a(next)).regularStart,a(next).marketEpoch.regular.since+161);E.validate(clone(next));priorVersionChecks++;legacyRevisions.push({version:'2→3→4',secondExtension:second,regularMarker:a(next).marketEpoch.regular.since,firstNew:E.forAccount(a(next)).regularStart});
}
const financial=[];const seed=7;
let research=until(E,E.create(free,seed,run),17451),due=17452,after=tick(E,research),m0=E.forAccount(a(research)),m1=E.forAccount(a(after));
let rr=m1.regularRecord(due);while(rr.actual===rr.forecast){due+=160;research=until(E,after,due-1);after=tick(E,research);m0=E.forAccount(a(research));m1=E.forAccount(a(after));rr=m1.regularRecord(due);A.ok(due<20000)}
let chosen=E.PAIRS.map(pair=>({pair,before:m0.quote(seed,due-1,pair),after:m1.quote(seed,due,pair)})).sort((x,y)=>Math.abs(y.after.mid-y.before.mid)-Math.abs(x.after.mid-x.before.mid))[0];
A.ok(chosen.after.mid!==chosen.before.mid);
const p=chosen.pair,side=chosen.after.mid>chosen.before.mid?1:-1,q0=chosen.before,q1=chosen.after,target=side===1?q1.ask:q1.bid;
A.ok(side*(target-(side===1?q0.ask:q0.bid))>0);
// Entry at release, actual market quote and preserved game wallet.
let s=apply(E,clone(research),{type:'deposit',amount:500000});
s=apply(E,s,{type:'reserve',intent:'entry',kind:'stop',pair:p,side,size:1000,lev:3,position:null,target,ttl:20});
const beforeEntry=clone(s),wallet=beforeEntry.walletYen,oldId=a(s).pending.id;s=tick(E,s);A.equal(a(s).journal.at(-1).kind,'reserve-open');A.equal(a(s).journal.at(-1).tick,due);A.equal(a(s).journal.at(-1).opened.pending.id,oldId);A.equal(a(s).position.entry,target);A.equal(s.walletYen,wallet);A.equal(a(s).pending,null);A.equal(a(s).seq,a(beforeEntry).seq+1);E.validate(clone(s));actualMoneyChecks++;
financial.push({kind:'entry',pair:p,due,regularKey:rr.key,entry:a(s).position.entry,wallet,seqBefore:a(beforeEntry).seq,seqAfter:a(s).seq});
// Same release: held position, exit would trigger, but actual margin loss takes
// precedence. Use exact minimum initial cash, no injected price or outcome.
const sideHeld=-side,position=m0.estimate(seed,due-1,p,sideHeld,10000,25),mark=m0.pnl(seed,due-1,position),needed=position.margin-mark;
let cut=apply(E,clone(research),{type:'deposit',amount:needed});
cut=apply(E,cut,{type:'open',pair:p,side:sideHeld,size:10000,lev:25});const held=a(cut).position,closeSide=-held.side,closeTarget=closeSide===1?q1.ask:q1.bid;
cut=apply(E,cut,{type:'reserve',intent:'exit',kind:'stop',pair:p,side:closeSide,size:held.size,lev:held.lev,position:held.order,target:closeTarget,ttl:20});
A.ok(E.metrics(a(cut)).equity>=held.margin);const cutBefore=clone(cut),beforeCash=a(cut).cash,expectedPnl=m1.pnl(seed,due,held);A.ok(beforeCash+expectedPnl<held.margin);
cut=tick(E,cut);A.equal(a(cut).journal.at(-1).kind,'cut');A.equal(a(cut).journal.at(-1).tick,due);A.equal(a(cut).journal.at(-1).amount,expectedPnl);A.equal(a(cut).position,null);A.equal(a(cut).pending,null);A.equal(a(cut).seq,a(cutBefore).seq+1);A.equal(cut.walletYen,cutBefore.walletYen);A.equal(cut.lifeSavings,cutBefore.lifeSavings);E.validate(clone(cut));actualMoneyChecks++;
financial.push({kind:'cut-before-pending-exit',pair:p,due,regularKey:rr.key,beforeCash,margin:held.margin,beforeBP:E.metrics(a(cutBefore)).bp,actualPnl:expectedPnl,seqBefore:a(cutBefore).seq,seqAfter:a(cut).seq});
// Normal exit same target with ample margin closes once; storage replay exact.
let close=apply(E,clone(research),{type:'deposit',amount:500000});close=apply(E,close,{type:'open',pair:p,side:sideHeld,size:1000,lev:3});const hp=a(close).position;
close=apply(E,close,{type:'reserve',intent:'exit',kind:'stop',pair:p,side:closeSide,size:hp.size,lev:hp.lev,position:hp.order,target:closeTarget,ttl:20});const cp=clone(close),expected=m1.pnl(seed,due,hp);close=tick(E,close);A.equal(a(close).journal.at(-1).kind,'reserve-close');A.equal(a(close).journal.at(-1).amount,expected);A.equal(a(close).position,null);A.equal(a(close).pending,null);A.equal(a(close).seq,a(cp).seq+1);A.equal(close.walletYen,cp.walletYen);E.validate(clone(close));actualMoneyChecks++;
financial.push({kind:'exit',pair:p,due,regularKey:rr.key,actualPnl:expected,seqBefore:a(cp).seq,seqAfter:a(close).seq});
// Calendar UI is the exact embedded product script; run pure VM, not DOM.
const context=vm.createContext({JunTrade:E});vm.runInContext(fs.readFileSync(path.join(D,'child-embedded-6.js'),'utf8'),context);
const C=context.JunTradeCalendarContract,V=context.JunTradeCalendarViewModel;
A.equal(C.RELEASES,E.regularProfiles);const baseState=clone(research);
function view(s,offset=0,start=0){const account=a(s),original=j(s),v=clone(V.build(C,E,account,{selectedOffset:offset,windowStartOffset:start}));A.equal(v.days.length,21);A.equal(new Set(v.days.map(x=>x.key)).size,21);A.equal(v.days.filter(x=>x.selected).length,1);A.equal(new Set(v.selectedDay.rows.map(x=>x.key)).size,v.selectedDay.rows.length);for(const x of v.selectedDay.rows){if(x.dueTick>account.tick){A.equal(x.status,'公表待ち');A.equal(x.actualValue,'未提供');A.equal(x.headline,null);A.ok(x.dueTick<=account.tick+H)}else A.ok(x.status!=='公表待ち')};A.equal(j(s),original);viewCells+=21;return v}
const today=view(research),tomorrow=view(research,1),future=view(research,20);
A.equal(today.knownNext.status,'公表待ち');A.equal(today.knownNext.actualValue,'未提供');A.notEqual(today.knownNext.forecastValue,'未提供');A.ok(today.selectedDay.rows.some(x=>x.numeric));A.ok(tomorrow.selectedDay.rows.length>0);A.equal(future.selectedDay.rows.length,0);A.equal(future.selectedDay.summary,'予定未公表');A.equal(future.selectedDay.historyReadPages,0);unknownViews++;
let post=view(after);A.equal(post.selectedDay.rows.find(x=>x.key===today.knownNext.key).status,'公表済');A.notEqual(post.selectedDay.rows.find(x=>x.key===today.knownNext.key).actualValue,'未提供');
const midnight=until(E,after,20879),v0=view(midnight),v1=view(midnight,1);const afterMid=tick(E,midnight),v2=view(afterMid);A.notEqual(v0.current.date,v2.current.date);A.equal(v1.selectedDay.date.key,v2.selectedDay.date.key);const overlap=v1.selectedDay.rows.filter(x=>v2.selectedDay.rows.some(y=>y.key===x.key));A.ok(overlap.length>0);for(const x of overlap){const y=v2.selectedDay.rows.find(y=>y.key===x.key);A.equal(y.forecastValue,x.forecastValue);A.equal(y.actualValue,x.actualValue)}A.deepEqual(v2,view(clone(afterMid)));
const hist=view(afterMid,-1,-20);A.ok(hist.selectedDay.rows.every(x=>x.dueTick<a(afterMid).tick));A.equal(hist.selectedDay.rows.length,36);
for(const [w,h] of [[320,690],[390,844],[667,375],[780,360],[1040,768],[1365,900],[1920,1080]]){const d=V.density(w,h);A.equal(d.minimumTouchPx,44)}
for(const fn of [()=>V.build(C,E,a(after),{asOf:a(after).tick+1}),()=>E.forAccount(a(after)).regularUpcoming(2,1),()=>E.forAccount(a(after)).news(seed+1,due),()=>E.forAccount(a(after)).marketFrame(due+1)]){A.throws(fn);rejected++}
A.deepEqual(research,baseState);
const child=fs.readFileSync(path.join(D,'candidate-child.html'),'utf8'),oldChild=fs.readFileSync(path.join(D,'old-child.html'),'utf8');
const section=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
A.equal(section(child,'function pendingAction(a,seed,t,sc)','/* Internal game events only.'),section(oldChild,'function pendingAction(a,seed,t,sc)','/* Internal game events only.'));
A.equal(section(child,'function compareRestore()','// UI only: never calls settlement'),section(oldChild,'function compareRestore()','// UI only: never calls settlement'));
const p2=section(child,'function makeJunTradeCompareView','const comparePREF='),box=vm.createContext({});vm.runInContext(section(child,'function makeJunTradeComparePreferences','function makeJunTradeCompareView')+p2+';globalThis.testPrefs=makeJunTradeComparePreferences();globalThis.testView=makeJunTradeCompareView(testPrefs)',box);
const cv=box.testView,config={...box.testPrefs.defaults(),enabled:true,pair:'EUR/USD',minutes:60,indicator:'macd'};let p2Cases=0;const acct=a(afterMid),m=E.forAccount(acct);
for(const p of E.PAIRS)for(const minutes of [1,5,15,30,60]){const cache=cv.cache(),pref={...config,pair:p,minutes};for(const end of [acct.tick-1,acct.tick,acct.tick-80]){A.deepEqual(clone(cache.read(m,acct,pref,end,12)),m.candles(acct.seed,p,end,minutes,12));p2Cases++}}

const H0=require('./old-host.js'),H1=require('./candidate-host.js');
const link=(x,wall)=>({...clone(x),junTradeLinkV1:2,junTradeTickWall:wall});
let hostChecks=0,hostDenied=0,commits=0;
const linkedBefore=link(until(E,E.create(free,7,run),17291),47000),linkedAfter=link(tick(E,linkedBefore),47001);
H1.verify(E,linkedBefore,linkedAfter,{type:'tick'});hostChecks++;
A.throws(()=>H0.verify(E,linkedBefore,linkedAfter,{type:'tick'}),/移行内容/);hostDenied++;
let omitted=clone(linkedAfter);delete a(omitted).marketEpoch.regular;delete a(omitted).anchor.marketWitness.regular;E.validate(omitted);A.throws(()=>H1.verify(E,linkedBefore,omitted,{type:'tick'}),/移行内容/);hostDenied++;
const goodNext=link(tick(E,linkedAfter),47002);H1.verify(E,linkedAfter,goodNext,{type:'tick'});hostChecks++;
omitted=clone(goodNext);delete a(omitted).marketEpoch.regular;delete a(omitted).anchor.marketWitness.regular;E.validate(omitted);A.throws(()=>H1.verify(E,linkedAfter,omitted,{type:'tick'}));hostDenied++;
for(const modify of [x=>{a(x).marketEpoch.regular.since++;a(x).anchor.marketWitness.regular.since++},x=>{a(x).marketEpoch.regular.rev++;a(x).anchor.marketWitness.regular.rev++},x=>{a(x).anchor.marketWitness.regular.seq++},x=>x.walletYen++,x=>x.otherGame.sentinel=false,x=>x.junTradeTickWall=47000]){const forged=clone(linkedAfter);modify(forged);A.throws(()=>H1.verify(E,linkedBefore,forged,{type:'tick'}));hostDenied++}
// Same financial three release outcomes pass actual V5 parent independent gate.
for(const [prev,next] of [[beforeEntry,s],[cutBefore,cut],[cp,close]]){
 H1.verify(E,link(prev,47000),link(next,47001),{type:'tick'});hostChecks++;
}
// Real host API, in-memory single writer only (no browser/production storage).
let root=clone(linkedBefore),clock=47001*1000,canWrite=true,denyCommit=false,blocked=0;
const adapter={read:()=>root,prepare:x=>clone(x),capability:()=>({exclusive:true,writable:canWrite,finance:true}),seed:()=>({seed:7,run}),clock:()=>clock,block:()=>blocked++,commit:(obj,raw,next)=>{A.equal(obj,root);A.equal(raw,j(root));if(denyCommit)return false;Object.assign(root,clone(next));commits++;return true}};
const hs=H1.create(E,adapter);let session=hs.start();A.deepEqual(session.load().junTradeV1,a(root));A.throws(()=>hs.start());hostDenied++;
{const prior=j(root);denyCommit=true;A.throws(()=>session.commit(E.token(a(root)),{type:'tick'},null),/保存を確定/);A.equal(j(root),prior);A.equal(commits,0);hostDenied++;denyCommit=false}
const markerSaved=session.commit(E.token(a(root)),{type:'tick'},null);A.deepEqual(markerSaved.junTradeV1.marketEpoch.regular,a(linkedAfter).marketEpoch.regular);A.equal(commits,1);H1.validateIntegrated(E,root);hostChecks++;
const unchanged=j(root);A.deepEqual(session.commit(E.token(a(root)),{type:'tick'},null).junTradeV1,a(root));A.equal(j(root),unchanged);A.equal(commits,1);hostChecks++;
canWrite=false;clock+=1000;A.throws(()=>session.commit(E.token(a(root)),{type:'tick'},null));A.equal(j(root),unchanged);hostDenied++;canWrite=true;
session.close();session=hs.start();A.deepEqual(session.load().junTradeV1,a(root));session.commit(E.token(a(root)),{type:'tick'},null);A.equal(commits,2);hostChecks++;session.close();A.equal(blocked,0);
A.ok(H1.lifecycle(E,root,'restore',clone(root),true));A.equal(H1.lifecycle(E,root,'restore',clone(root),false),false);hostChecks+=2;
const ownedRaw=j(root);const life=H1.stageLifecycle(E,root,clone(root),'confiscate');A.equal(j(root),ownedRaw);A.deepEqual(life.next.junTradeV1.marketEpoch.regular,a(root).marketEpoch.regular);H1.validateIntegrated(E,life.next);hostChecks++;

const cacheStart=cv.cache(),pStart={...config,pair:'USD/JPY',minutes:5},startA=a(linkedBefore),endA=a(linkedAfter);A.deepEqual(clone(cacheStart.read(E.forAccount(startA),startA,pStart,startA.tick,12)),E.forAccount(startA).candles(startA.seed,pStart.pair,startA.tick,pStart.minutes,12));A.deepEqual(clone(cacheStart.read(E.forAccount(endA),endA,pStart,endA.tick,12)),E.forAccount(endA).candles(endA.seed,pStart.pair,endA.tick,pStart.minutes,12));A.equal(cacheStart.counts().full,2);const result={scope:'production source local only, real pure-engine natural ticks and explicit fixture, no browser/Git/real exchange',allPass:true,series:S.length,weights:weight,seeds:bySeed,records,forecastChecks,quoteChecks,indexChecks,legacyQuotes,neutral,positive,negative,coexisting,simultaneous,priorVersionChecks,legacyRevisions,actualMoneyChecks,financial,viewCells,unknownViews,rejected,p2Cases,hostChecks,hostDenied,commits,pc2EpochCacheInvalidation:true,exactTradeSettlementSource:true,exactPC2InteractionSource:true,engineSHA:crypto.createHash('sha256').update(fs.readFileSync(path.join(D,'candidate-engine.js'))).digest('hex'),childSHA:crypto.createHash('sha256').update(fs.readFileSync(path.join(D,'candidate-child.html'))).digest('hex'),hostSHA:crypto.createHash('sha256').update(fs.readFileSync(path.join(D,'candidate-host.js'))).digest('hex')};console.log(JSON.stringify(result,null,2));
