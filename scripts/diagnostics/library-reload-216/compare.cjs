'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('node:child_process'),os=require('node:os');
const {verifyNetworkEvidence}=require('./network-probe.cjs');
const q=path.resolve(process.env.DIAGNOSTIC_QA_DIR||''),root=path.resolve(process.env.DIAGNOSTIC_INPUT_DIR||'');
assert(process.env.DIAGNOSTIC_QA_DIR&&process.env.DIAGNOSTIC_INPUT_DIR);
fs.mkdirSync(q,{recursive:true});
const expected={base:{commit:'637bcbb83cb3bfae1f6f9491e991ff9f897f5c20',tree:'98d73aa20efde5c093e7d33a2cab954c2d827b0a',offline:'846ccc8074ec33bb1a8b1b99fb2d043e54fd366182800c3a706529107de73086'},next:{commit:'69feb17ff0a121a26c3bdb25eb5a9ab2caf1f38d',tree:'fdfabe8b3897f2b580558110b5bcda210fad00bb',offline:'4c39c948a786a2ad9b2d081ae140b7a513a2c18ce64a5323852019fc249a5f36'}};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),write=(n,x)=>fs.writeFileSync(path.join(q,n),JSON.stringify(x,null,2)+'\n'),read=n=>JSON.parse(fs.readFileSync(path.join(q,n),'utf8'));
if(process.argv[2]==='preflight'){
 const rows={};for(const side of ['base','next']){
  const d=path.join(root,side),git=(...a)=>cp.execFileSync('git',['-C',d,...a],{encoding:'utf8'}).trim(),head=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}');
  assert.equal(head,expected[side].commit);assert.equal(tree,expected[side].tree);assert.equal(git('status','--porcelain','--untracked-files=no'),'');
  const paths=git('ls-tree','-r','HEAD').split('\n');assert.equal(paths.length,404);
  const m=JSON.parse(fs.readFileSync(path.join(d,'web-manifest.json'),'utf8'));assert.equal(m.offlineSha256,expected[side].offline);
  const web={...m.generated,...m.staticFiles};assert.equal(Object.keys(web).length,43);let checked=[];
  for(const [name,e]of Object.entries(web)){const f=path.resolve(d,name);assert(f.startsWith(d+'/'));const b=fs.readFileSync(f);assert.equal(b.length,e.bytes,name);assert.equal(sha(b),e.sha256,name);checked.push({name,bytes:b.length,sha256:e.sha256});}
  checked.push({name:'web-manifest.json',sha256:sha(fs.readFileSync(path.join(d,'web-manifest.json')))});
  rows[side]={head,tree,allPaths:paths.length,paths,checked,offlineSha256:m.offlineSha256};
 }
 const changes=new Set([...rows.base.paths,...rows.next.paths].filter(x=>!rows.base.paths.includes(x)||!rows.next.paths.includes(x)).map(x=>x.split('\t')[1]));
 assert.equal(changes.size,7);assert.deepEqual([...changes].sort(),['assets/jun-web/runtime-3e830ec590e1a1df2409.js','assets/jun-web/runtime-ee2172400d2e5b15df81.js','index.html','junsei-simulator.html','service-worker.js','src/onomichi_campus.js','web-manifest.json'].sort());
 write('checkout-assurance.json',{at:new Date().toISOString(),rows,changes:[...changes].sort(),runner:{node:process.version,os:os.platform(),arch:os.arch(),totalRAM:os.totalmem(),cpuCount:os.cpus().length}});console.log('PINNED_REAL_TREE_AND_WEB44_OK');process.exit(0);
}
assert.equal(process.argv[2],'compare');
let provenance;try{provenance=read('checkout-assurance.json');}catch(e){write('diagnostic-summary.json',{at:new Date().toISOString(),caseCount:4,passed:0,comparisonPassed:false,preflightError:String(e),qualification:'diagnostic preflight failed; no browser result accepted'});process.exit(1);}
const results={},failures=[];
const sk='junchan_gamble_rpg_v7',fk=sk+'::free_life_v1',requiredKeys=[sk,sk+'::backup',fk,fk+'::backup'].sort();
const norm=rows=>{assert(Array.isArray(rows));assert.equal(rows.length,4);assert.deepEqual(rows.map(x=>x[0]).sort(),requiredKeys);return rows.map(([k,v])=>{if(k===fk||k===fk+'::backup'){const x=JSON.parse(v);delete x.lastSavedAt;return[k,x];}return[k,v];});};
for(const w of [390,1365])for(const side of ['base','next']){
 const tag=side+'-web-'+w,exitPath=path.join(q,tag+'.exit'),exitText=fs.existsSync(exitPath)?fs.readFileSync(exitPath,'utf8').trim():'',exit=/^\d+$/.test(exitText)?Number(exitText):null;
 const success=fs.existsSync(path.join(q,tag+'.json')),failure=fs.existsSync(path.join(q,tag+'-error.json')),trace=[],traceParseErrors=[];
 const tracePath=path.join(q,tag+'-navigation.jsonl');
 if(fs.existsSync(tracePath)){const lines=fs.readFileSync(tracePath,'utf8').split('\n');for(const [i,line]of lines.entries())if(line.trim()){try{const item=JSON.parse(line);assert(item&&typeof item==='object'&&typeof item.event==='string');trace.push(item);}catch(e){traceParseErrors.push({line:i+1,error:String(e)});}}}
 const off=trace.findIndex(x=>x.event==='before-offline-navigation'),tail=off>=0?trace.slice(off):[];
 let evidence=null,readError=null;try{evidence=success?read(tag+'.json'):failure?read(tag+'-error.json'):null;if(evidence)assert(evidence.states&&typeof evidence.states==='object');}catch(e){readError=String(e);evidence=null;}
 const parsedUI=success&&!failure&&!readError&&!traceParseErrors.length&&evidence?.completedUI===true;
 const legacyPassed=evidence?.network?.navigatorOnLineAfterReload===false&&evidence?.network?.legacyNavigatorPassed===true;
 const row={tag,exit,pass:false,completedUI:false,networkRestorePassed:false,legacyNavigatorPassed:legacyPassed,navigatorOnLineObserved:evidence?.network?.navigatorOnLineAfterReload??null,network:evidence?.network??null,successFile:success,failureFile:failure,states:evidence?Object.keys(evidence.states):[],readError,traceParseErrors,error:evidence?.error??null,offlineReached:off>=0,offlineResponses:tail.filter(x=>x.event==='response').map(x=>({url:x.url,status:x.status,fromSW:x.fromSW})),scriptRequests:tail.filter(x=>x.event==='request'&&x.resource==='script').length,crash:tail.some(x=>x.event==='page-crashed'),runner:trace[0]??null};
 if(parsedUI){try{
  assert(evidence.fromSW);assert.deepEqual(evidence.errors,[]);assert.deepEqual(evidence.foreign,[]);assert.deepEqual(evidence.cachePolls.slice(-2),[{controller:'activated',active:'activated',count:40},{controller:'activated',active:'activated',count:40}]);assert(tail.some(x=>x.event==='after-offline-navigation'&&x.status===200&&x.fromSW));assert.equal(Object.keys(evidence.states).length,4);assert.equal(Object.keys(evidence.store).length,4);for(const x of Object.values(evidence.store))norm(x.raw);
  row.completedUI=true;
  const exactNetwork=verifyNetworkEvidence(evidence.network,evidence.serverHits);
  const probeUrl=evidence.network?.online?.url,traceProbe=trace.filter(x=>x.url===probeUrl);
  // Both browser-observed failure events, not just page-level caught exceptions,
  // must exist; the successful online probe is a real non-SW HTTP response.
  const proofTrace=traceProbe.filter(x=>x.event==='response'&&x.status===200&&!x.fromSW).length===1&&traceProbe.filter(x=>x.event==='failed'&&x.failure?.errorText).length===2&&row.offlineResponses.length===36&&row.offlineResponses.every(x=>x.status===200&&x.fromSW===true)&&row.scriptRequests===35&&!row.crash;
  row.networkRestorePassed=exactNetwork&&proofTrace&&evidence.offline===true;
  row.pass=row.networkRestorePassed&&legacyPassed&&evidence.strictPassed===true&&exit===0;
  if(!row.networkRestorePassed)row.networkValidationError='physical origin shutdown, uncached probe, server receipt, or exact browser trace proof not established';
  if(!legacyPassed)row.legacyValidationError='strict navigator.onLine === false did not pass (separate from actual connectivity)';
  if(exit!==(row.networkRestorePassed&&legacyPassed?0:1)){row.exitValidationError='browser exit does not match separate strict/network findings';row.pass=false;row.networkRestorePassed=false;}
 }catch(e){row.validationError=String(e);row.pass=false;row.networkRestorePassed=false;}}
 if(!row.pass)failures.push(tag);
 results[tag]={row,evidence};
}
let pairs=[];
for(const w of [390,1365]){
 const b=results['base-web-'+w],a=results['next-web-'+w],shared=['start','read','loan','returned'].filter(k=>b.evidence?.states?.[k]&&a.evidence?.states?.[k]);let statePairs=0,idbValuePairs=0,windowIdentical=false,carrelDistinct=false;
 let mismatch=null;try{for(const k of shared){assert.deepEqual(a.evidence.states[k],b.evidence.states[k],w+' '+k+' in-memory');statePairs++;const x=a.evidence.store?.[k],y=b.evidence.store?.[k];if(x&&y){assert.deepEqual(x.local,y.local,w+' '+k+' LS');assert.deepEqual(norm(x.raw),norm(y.raw),w+' '+k+' IDB');idbValuePairs+=4;}}
 if(a.row.completedUI&&b.row.completedUI){
  for(const k of ['window-first','window-page2','other-book-window'])assert.deepEqual(a.evidence.frames[k],b.evidence.frames[k],w+' '+k);
  assert.notEqual(a.evidence.frames['seat-first'].canvasSHA256,b.evidence.frames['seat-first'].canvasSHA256);assert.equal(a.evidence.frames['seat-first'].heading,'図書館 ｜ 個別閲覧席');
  assert.equal(a.evidence.frames['seat-page2'].canvasSHA256,a.evidence.frames['seat-resume'].canvasSHA256);assert.equal(a.evidence.frames['seat-resume'].paper,b.evidence.frames['seat-resume'].paper);
  assert.equal(statePairs,4);assert.equal(idbValuePairs,16);windowIdentical=true;carrelDistinct=true;
 }}catch(e){mismatch=String(e);failures.push('state/frame comparison '+w);}
 pairs.push({width:w,statePairs,idbValuePairs,bothPassed:a.row.pass&&b.row.pass&&!mismatch,bothNetworkRestorePassed:a.row.networkRestorePassed&&b.row.networkRestorePassed&&!mismatch,bothCompletedUI:a.row.completedUI&&b.row.completedUI&&!mismatch,windowIdentical,carrelDistinct,mismatch});
}
const report={at:new Date().toISOString(),oneAttemptPerCase:true,oldCommit:provenance.rows.base.head,newCommit:provenance.rows.next.head,caseCount:4,passed:Object.values(results).filter(x=>x.row.pass).length,comparisonPassed:pairs.every(x=>x.bothPassed),legacyNavigatorPassed:Object.values(results).filter(x=>x.row.legacyNavigatorPassed).length,completedUI:Object.values(results).filter(x=>x.row.completedUI).length,verifiedNetworkRestorePassed:Object.values(results).filter(x=>x.row.networkRestorePassed).length,networkComparisonPassed:pairs.every(x=>x.bothNetworkRestorePassed),failures,rows:Object.values(results).map(x=>x.row),pairs,qualification:'diagnostic only; strict legacy navigator failure remains a failure even if independent network and restore qualification passes; never a production release or smartphone test'};
write('diagnostic-summary.json',report);console.log(JSON.stringify(report));if(failures.length)process.exitCode=1;
