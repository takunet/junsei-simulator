'use strict';const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('node:assert/strict'),E=require(path.resolve(process.argv[2]));
const s=fs.readFileSync(path.join(__dirname,'calendar-browser-runner.cjs'),'utf8'),free=s.slice(s.indexOf('const free='),s.indexOf('const story=')),pure=s.slice(s.indexOf('const a=s=>s.junTradeV1'),s.indexOf('const Storage=require')),b=s.slice(s.indexOf('function boundaryFixture'),s.indexOf('async function boundarySmoke'));
A.ok(free&&pure&&b);const results=[];
vm.runInNewContext(free+pure+b+`
 const initial=fixture();E.validate(initial); A.equal(expectedPast(a(initial),'2026-01-07').length,36);A.equal(E.forAccount(a(initial)).tapeCatalogueCount,500);A.equal(expectedNext(a(initial)).countdown,'ゲーム内残り 00:39:45');
 for(const kind of ['entry','cut','midnight']){
  const f=boundaryFixture(kind);E.validate(f);let due=17932;
  if(kind==='midnight'){due=a(f).tick;const old=day(due);while(day(due)===old)due++;}
  const prior=replayTo(f,due-1),at=replayTo(f,due);E.validate(prior);E.validate(at);
  if(kind!=='midnight'){A.ok(a(prior).pending);A.equal(a(at).journal.at(-1).kind,kind==='cut'?'cut':'reserve-open');A.equal(a(at).journal.at(-1).tick,due);A.equal(a(at).pending,null);A.equal(E.forAccount(a(at)).news(a(at).seed,due).published.name,'英中銀会合');if(kind==='cut'){A.ok(a(prior).position&&E.metrics(a(prior)).bp>=10000);A.equal(E.forAccount(a(at)).quote(a(at).seed,due,'GBP/JPY').ask,a(prior).pending.target);A.equal(a(at).position,null);}}
  else{A.notEqual(day(due-1),day(due));A.deepEqual(a(prior).journal,a(at).journal);}
  results.push({kind,initialTick:a(f).tick,due,seqBefore:a(prior).seq,seqAfter:a(at).seq,kindAfter:a(at).journal.at(-1).kind,bpBefore:E.metrics(a(prior)).bp});
 }`,{A,E,structuredClone,Date,results});
console.log(JSON.stringify({pureEngineOnly:true,actualBrowser:false,syntheticFixture:true,calendarDataOracle:true,results},null,2));
