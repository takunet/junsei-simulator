'use strict';
const fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto'),A=require('node:assert/strict'),N=require('./natural.cjs'),Case=require('./case.cjs');
const lanes=[{width:320,height:812,touch:true,format:'web',scope:'pin'},{width:390,height:844,touch:true,format:'single',scope:'paid'},{width:667,height:375,touch:true,format:'web',scope:'free'},{width:1365,height:768,touch:false,format:'single',scope:'crane'}];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),raw=x=>fs.readFileSync(x),checkFile=(x,ref)=>{const b=raw(x);A.equal(b.length,ref.bytes,x);A.equal(sha(b),ref.sha256,x);return b};
const src=dir=>({E:require(P.join(dir,'src/jun-finance-lifecycle-engine.js')),W:require(P.join(dir,'src/free-save-gate.js')),F:require(P.join(dir,'src/v5-finance-host.js'))});
const digestTree=rows=>{const root={};for(const [f,r] of Object.entries(rows)){let d=root;const v=f.split('/');for(const k of v.slice(0,-1))d=d[k]||=(Object.create(null));d[v.at(-1)]=[r.mode,r.blob]}function walk(d){const pairs=Object.entries(d).sort(([a,x],[b,y])=>Buffer.compare(Buffer.from(a+(Array.isArray(x)?'':'/')),Buffer.from(b+(Array.isArray(y)?'':'/'))));const data=Buffer.concat(pairs.map(([k,v])=>{const [m,h]=Array.isArray(v)?v:['40000',walk(v)];return Buffer.concat([Buffer.from(m+' '+k+'\0'),Buffer.from(h,'hex')])}));return crypto.createHash('sha1').update('tree '+data.length+'\0').update(data).digest('hex')}return walk(root)};
const args=process.argv.slice(2);
if(args[0]==='--self-check'){
 A.equal(args.length,2);const {E,W,F}=src(P.resolve(args[1]));const f=N.makeSeed(E,W,F);
 A.equal(f.head.walletYen,130000);A.equal(E.validate(f.head).cash,20000);
 const o=require('../official-436-map.json'),n=require('../actual-source-only-map.json');A.equal(digestTree(o),'1712c91d3d2b9b4b46c9647e086ff9da0d65f4a6');A.equal(digestTree(n),'f8dcd6b6b1d81f20307746ebe799a6a24f99cef5');
 A.equal(lanes.length,4);A.equal(new Set(lanes.map(x=>x.width)).size,4);A.equal(typeof Case.linkedPicker,'function');console.log('STATIC_SELF_CHECK_OK: lane table, linked V5 fixture, helpers, source-only maps; no Playwright/browser execution');process.exit(0);
}
A.ok(args[0]==='--approved-run'&&args.length===6,'requires separate actual GO and final product seal: --approved-run final-bound.json sourceDir webDir singleHtml emptyOutputDir');
const [,config,sourceDir,webDir,singleFile,outDir]=args.map((x,i)=>i===0?x:P.resolve(x));const H=JSON.parse(fs.readFileSync(config,'utf8'));
A.ok(H.actualApproved===true&&H.cleanBuildPassed===true&&H.webInverseExact===true&&H.reboundToLatest===true&&H.allFourActualIndependent===true&&H.productTree==='756b4b8d60213f2f749d7bd14f64fc01bfed2991','final exact independently reviewed product binding required; template is not a GO');
A.equal(H.officialMain,'10059c493de57c91f4e2fc8b56431f9ce53053de');A.match(H.sourceOnlyTree,/^[0-9a-f]{40}$/);A.ok(H.sourceMapFile,'official rebind source map required');
const sourceMap=JSON.parse(raw(P.resolve(P.dirname(config),H.sourceMapFile)));A.equal(digestTree(sourceMap),H.sourceOnlyTree);A.ok(Object.keys(sourceMap).length>=436);
for(const [f,d]of Object.entries(sourceMap)){if(f.startsWith('src/')){const b=checkFile(P.join(sourceDir,f),d);const h=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');A.equal(h,d.blob,f)}}
const center=raw(P.join(sourceDir,'src/game_center.js')),after=raw(P.join(__dirname,'../candidate-r2c-game_center.js')),ops=require('../r1-to-r2c-anchors.json');
A.ok(center.equals(after));A.equal(ops.length,6);let orig=Buffer.from(center);const once=(a,x,y)=>{let i=a.indexOf(x);A.ok(i>=0&&a.lastIndexOf(x)===i);return Buffer.concat([a.subarray(0,i),y,a.subarray(i+x.length)])};
for(const o of [...ops].reverse())orig=once(orig,Buffer.from(o.new),Buffer.from(o.old));
A.equal(sha(orig),require('../official-436-map.json')['src/game_center.js'].sha256);let again=orig;
for(const o of ops)again=once(again,Buffer.from(o.old),Buffer.from(o.new));A.ok(again.equals(center));
const mapBytes=checkFile(P.join(webDir,'web-manifest.json'),H.webManifest),manifest=JSON.parse(mapBytes);
A.equal(manifest.schemaVersion,1);A.equal(manifest.offlineSha256,manifest.roundTripSha256);checkFile(singleFile,H.single);A.equal(H.single.sha256,manifest.offlineSha256);A.equal(H.single.bytes,manifest.bytes);
const generated=Object.entries(manifest.generated),rt=generated.filter(([f])=>/^assets\/jun-web\/runtime-[a-f0-9]+\.js$/.test(f));A.equal(rt.length,1);A.equal(rt[0][1].sha256,H.runtime.sha256);A.ok(rt[0][1].bytes<=8388608);
const maps={...manifest.staticFiles,...manifest.generated,...H.roots,'web-manifest.json':H.webManifest};
for(const k of ['index.html','junsei-simulator.html','service-worker.js','web-manifest.json'])A.ok(maps[k],k);
for(const [f,d]of Object.entries(maps)){A.ok(!f.startsWith('/')&&!f.split('/').includes('..'));checkFile(P.join(webDir,f),d)}
A.equal(sha(raw(singleFile)),H.single.sha256);A.ok(raw(singleFile).includes(after)&&raw(P.join(webDir,rt[0][0])).includes(after));A.ok(raw(singleFile).indexOf(after)===raw(singleFile).lastIndexOf(after));
A.ok(!fs.existsSync(outDir),'must create a fresh output directory');fs.mkdirSync(outDir,{recursive:true});
const types={'.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.png':'image/png','.bin':'application/octet-stream','.json':'application/json','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.webp':'image/webp','.css':'text/css'};
const base='http://localhost/junsei-simulator',cleanSrc=src(sourceDir);
async function go(){
 const executablePath=process.env.PICKER_R2C_EXISTING_CHROME;A.ok(executablePath&&P.isAbsolute(executablePath)&&process.env.DISPLAY,'existing headed Chrome and Xvfb DISPLAY required; no shell fallback');fs.accessSync(executablePath,fs.constants.X_OK);
 const browser=await require('playwright').chromium.launch({headless:false,executablePath});let results=[];
 const browserEnvironment={headed:true,source:'runner-existing-browser',xvfbDisplay:process.env.DISPLAY,executablePath,browserVersion:browser.version()};
 try{for(const lane of lanes){
  const label=lane.width+'-'+lane.format+'-'+lane.scope,dir=P.join(outDir,label);fs.mkdirSync(dir);
  const trace={base:H.officialMain,tree:H.sourceOnlyTree,lane,browserEnvironment,start:new Date().toISOString(),external:[],errors:[],failedRequests:[],stages:[]},flush=()=>fs.writeFileSync(P.join(dir,'trace.json'),JSON.stringify(trace,null,2));
  const add=(name,x)=>{A.match(name,/^[a-z0-9-]+$/i);fs.writeFileSync(P.join(dir,name+'.json'),JSON.stringify(x,null,2));trace.stages.push({name,time:new Date().toISOString()});flush()};
  const ctx=await browser.newContext({viewport:{width:lane.width,height:lane.height},hasTouch:lane.touch,offline:true,serviceWorkers:'block',reducedMotion:'no-preference'});
  const p=await ctx.newPage();p.setDefaultTimeout(18000);p.on('pageerror',e=>trace.errors.push(e.message));p.on('requestfailed',r=>trace.failedRequests.push([r.url(),r.failure()?.errorText]));
  let success=false;flush();const installRoute=async page=>{await page.route('**/*',async r=>{const url=new URL(r.request().url());if(url.origin!=='http://localhost'||!url.pathname.startsWith('/junsei-simulator/')){trace.external.push(url.href);return r.abort()}
   let rel=url.pathname.slice('/junsei-simulator/'.length)||'index.html';if(rel==='__qa-seed/')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Isolated initial fixture</title>'});
   if(!Object.hasOwn(maps,rel))return r.abort();if(lane.format==='single'&&(rel==='index.html'||rel==='junsei-simulator.html'))return r.fulfill({path:singleFile,contentType:types['.html']});
   return r.fulfill({path:P.join(webDir,rel),contentType:types[P.extname(rel)]||'application/octet-stream'});
  });};await installRoute(p);
  const capture=async(name,loc)=>{const file=P.join(dir,name+'.png');await (loc?loc.screenshot({path:file}):p.screenshot({path:file}));return file;};
  try{const result=await Case.linkedPicker({p,origin:base,engine:cleanSrc.E,writer:cleanSrc.W,financeHost:cleanSrc.F,...lane,record:add,capture});
   if(lane.width===320){const fixed=await browser.newContext({viewport:{width:320,height:812},hasTouch:true,offline:true,serviceWorkers:'block',reducedMotion:'no-preference'});try{const q=await fixed.newPage();q.setDefaultTimeout(18000);q.on('pageerror',e=>trace.errors.push(e.message));q.on('requestfailed',r=>trace.failedRequests.push([r.url(),r.failure()?.errorText]));await installRoute(q);
    await Case.unsupportedFallback({p:q,origin:base,engine:cleanSrc.E,writer:cleanSrc.W,financeHost:cleanSrc.F,record:add});
   }finally{await fixed.close()}}
   A.deepEqual(trace.external,[]);A.deepEqual(trace.errors,[]);A.deepEqual(trace.failedRequests,[]);trace.result=result;success=true;}
  catch(e){trace.result={status:'FAIL',error:e.stack};try{await p.screenshot({path:P.join(dir,'NG-actual.png'),timeout:4000});}catch{}}
  finally{trace.end=new Date().toISOString();flush();results.push({label,success,result:trace.result});await ctx.close();fs.writeFileSync(P.join(outDir,'summary.json'),JSON.stringify(results,null,2));}
 }}finally{await browser.close()}
 A.equal(results.filter(x=>x.success).length,4,'one or more native lanes failed; retained original traces');console.log('R2C_PICKER_ACTUAL4_PASS');
}
go().catch(e=>{console.error(e);process.exitCode=1});

