'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),Module=require('node:module'),crypto=require('node:crypto'),obs=require('./instrument.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const EXPECT_TEST_SHA='b3f0f24a5f24228d920404fbf561aeac6d08b4eaa25213082ba59224daf2b065';
const expected={old:'c8154a2f13f65fcd4089956a4802037a4328ada347227ee68cb02a8799fd55c6',new:'b99d0909e7753227283f2a391f6ef4c13ce5f809a3b8a6e40425b0fbfae16889'};
const exact35='assert.equal(paid.live.ledger,1);assert.equal(paid.shared.cash,paid.live.cash);assert.equal(paid.shared.bottle,true);';
function one(s,x,y){A.equal(s.split(x).length,2,x);return s.replace(x,y)}
function instrument(source) {
 A.equal(sha(source),EXPECT_TEST_SHA);let t=source.toString();
 A.ok(t.split('\n')[34].includes(exact35));
 t=one(t," const c=await browser.newContext({offline:true,viewport:{width,height},hasTouch:width<768,reducedMotion:'reduce'});"," const c=await browser.newContext({offline:true,viewport:{width,height},hasTouch:width<768,reducedMotion:'reduce'});await __ob.attach(c);");
 t=one(t,'  const paid=await snap(a);','  const paid=await snap(a);__ob.mark("receipt-paid-immediate-original",paid);');
 t=one(t,'  const baseline=await snap(b);','  const baseline=await snap(b);__ob.mark("baseline-original",baseline);');
 t=one(t,'  await a.close();','  await __ob.captureAll("before-original-A-close");await a.close();');
 t=one(t,'  await b.reload();','  await __ob.captureAll("before-original-B-reload");await b.reload();');
 t=one(t,' }finally{await c.close()}',' }catch(e){await __ob.failure(c,e);throw e;}finally{await __ob.finish();await c.close()}');
 t=one(t,"'use strict';","'use strict';const __ob=global.__CROSS_SAVE_RUN_COLLECTOR;");
 A.ok(t.split('\n')[34].includes(exact35));A.equal(t.split('\n').length,source.toString().split('\n').length);
 return t;
}
function read(root,mode){const dir=P.join(root,mode),source=fs.readFileSync(P.join(dir,'scripts/save-cross-tab.cjs')),doc=fs.readFileSync(P.join(dir,'index.html'));A.equal(sha(source),EXPECT_TEST_SHA);A.equal(sha(doc),expected[mode]);return{source,doc,dir}}
function getCase(v,collector,observed){if(observed)global.__CROSS_SAVE_RUN_COLLECTOR=collector;const filename=P.join(v.dir,'scripts/save-cross-tab.cjs');const m=new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(P.dirname(filename)).concat(module.paths);m._compile(observed?instrument(v.source):v.source.toString(),filename);delete global.__CROSS_SAVE_RUN_COLLECTOR;A.equal(typeof m.exports,'function');return m.exports}
const schedule=[['old',false],['new',false],['new',true],['old',true],['old',true],['new',true],['new',false],['old',false],['old',true],['new',true],['new',true],['old',true]];
if(process.argv[2]==='--static-check'){const t=fs.readFileSync(process.argv[3]);instrument(t);A.equal(schedule.length,12);A.equal(schedule.filter(x=>x[0]==='old'&&x[1]).length,4);A.equal(schedule.filter(x=>x[0]==='new'&&x[1]).length,4);A.equal(schedule.filter(x=>!x[1]).length,4);console.log('ORIGINAL_LINE35_UNCHANGED 12 lanes, 4 plain + 8 instrumented, no browser');process.exit(0)}
if(process.argv[2]!=='--actual-run'||process.env.GITHUB_ACTIONS!=='true'||process.env.CROSS_SAVE_DIAG_GO!=='d3271a102e5af299964fca2a31aa93a22f686788')throw Error('actual requires separate authorized exact diagnostic workflow');
const root=P.resolve(process.argv[3]),out=P.resolve(process.argv[4]);fs.mkdirSync(out);const modes={old:read(root,'old'),new:read(root,'new')};const results=[];const save=()=>fs.writeFileSync(P.join(out,'summary.json'),JSON.stringify({scope:'DIAGNOSTIC ORIGINAL ASSERTION NOT WEAKENED; NOT FIX NOR RELEASE',schedule,results},null,2));
(async()=>{const {chromium}=require('playwright'),b=await chromium.launch();try{for(let i=0;i<schedule.length;i++){const [mode,observed]=schedule[i],label=String(i+1).padStart(2,'0')+'-'+mode+(observed?'-observed':'-plain'),dir=P.join(out,label);fs.mkdirSync(dir);const row={label,mode,observed,beginUTC:new Date().toISOString(),plainOriginal:!observed};let collector=observed?obs.collector(dir):null;
try{const fn=getCase(modes[mode],collector,observed);await fn(b,390,844);row.originalPass=true;}catch(e){row.originalPass=false;row.originalError=String(e.stack||e);row.line35=/30000[^\n]*29820|save-cross-tab.cjs:35:43/.test(row.originalError);}
row.endUTC=new Date().toISOString();results.push(row);save();console.log(JSON.stringify(row));}
}finally{await b.close();save();}if(results.length!==schedule.length||results.some(r=>!r.originalPass))process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
