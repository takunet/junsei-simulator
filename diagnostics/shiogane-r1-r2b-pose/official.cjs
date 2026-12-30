// Official Playwright runner adapter for isolated, single-canvas read-only views. Do not run in production.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const sourceHashes={"r1":{"renderer.mjs":"9b52a605ca7af44ace9ed3777358a618b5dd0de62b0009489a8642f2e1421fa4","looks.mjs":"119c6d1e36e7a6d7c13cfe6ddf8b999e129e44b5703aee154bc14b483c5e7ccd"},"r2b":{"renderer.mjs":"ade08fc4a9dc4b7c10e4f2893e06ed53c2c57381f389101fd6c5a091e8c77581","looks.mjs":"7eca03ac22ab6219d89990c9d19be69b84e023f514c2d0155464ab9d1e55fbae"}};
const priorSHA="53a54fec2991b408e589493d314a2833dd6085b2e15968a9488b261cbff1c173";
function buildAllowlist(base,r1,r2,doc){const files=new Map();for(const [v,folder] of [['r1',r1],['r2b',r2]]){
 for(const key of ['renderer.mjs','looks.mjs','geometry.mjs','vendor/three/three.module.min.js','vendor/three/three.core.min.js']){
 const materialSource=key==='renderer.mjs'||key==='looks.mjs';const name=path.join(materialSource?folder:base,key),data=fs.readFileSync(name);
 if(materialSource)assert.equal(digest(data),sourceHashes[v][key],v+':'+key);else assert.equal(digest(data),doc.runtime[key],key);
 files.set('/'+v+'/'+key,{type:'text/javascript',data});}}
 const raw=fs.readFileSync(path.join(base,'index.html'));assert.equal(digest(raw),doc.runtime['index.html']);const tag='<script type="module" src="./main.mjs"></script>';const str=raw.toString('utf8');assert.equal(str.split(tag).length,2);const shell=str.replace(tag,'');assert(!/<script\b/i.test(shell));files.set('/',{type:'text/html; charset=utf-8',data:Buffer.from(shell)});return files;}
function sourceTests(doc,base,r1,r2){assert.equal(doc.version,1);assert.equal(doc.archiveSHA256,'3957eb491d5a973541193d0f759f2fe202d42a5b0a2960838ec19c9cfb7eae8b');assert.deepEqual(doc.shots.map(s=>[s.id,s.sha256]),[['dry210','2daff2b073c490d39f8e29a9e07bc9074ecf6dfaeb0aa663513d4d1c0229ffa2'],['dry816','cc946ddb466174ac36e6f4b11d45004ab58d723535fa051413fda5a790982a3d']]);assert.equal(doc.shots.length,2);const allowed=buildAllowlist(base,r1,r2,doc);assert.equal(allowed.size,11);for(const shot of doc.shots){assert.equal(digest(JSON.stringify(shot.input)),shot.sha256);assert.equal(shot.input.v.length,360);assert.equal(new Set(shot.input.v.filter((_,i)=>i%9===0)).size,40);}return allowed;}
module.exports={buildAllowlist,sourceTests};
if(require.main===module)(async()=>{const [source,base,r1,r2,previousR1,out]=process.argv.slice(2);const priorBytes=fs.readFileSync(previousR1);assert.equal(digest(priorBytes),priorSHA,'previous R1 raw sample reference');const prior=JSON.parse(priorBytes);assert.equal(prior.rows.length,6);const doc=JSON.parse(fs.readFileSync(source)),map=sourceTests(doc,base,r1,r2);if(out==='--static'){console.log('PASS: same two real pose hashes, exact R1/R2b sources, original shell, 11 resources, no physics/Worker/game code.');return;}
 const {chromium}=require('playwright');if(!out)throw Error('node official.cjs pose.json base r1 r2b prior-r1.json OUT');fs.mkdirSync(out,{recursive:false});const errors=[],requests=[],results=[],timings=[];let server,browser,origin;
 try{
 server=http.createServer((q,res)=>{const u=new URL(q.url,'http://127.0.0.1');const allowed=q.method==='GET'&&!u.search&&map.get(u.pathname);if(!allowed){errors.push('unexpected request '+u.pathname);res.writeHead(404);res.end();return;}
 requests.push(u.pathname);res.writeHead(200,{'Content-Type':allowed.type,'Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; worker-src 'none'; media-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"});res.end(allowed.data);});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const rev of ['r1','r2b']){
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  try{await ctx.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin===origin&&!url.search&&map.has(url.pathname))return route.continue();errors.push('outside allowlist '+url.pathname);return route.abort();});
  const page=await ctx.newPage();await page.addInitScript(()=>{
   const gl2=WebGL2RenderingContext.prototype,native=gl2.linkProgram;
   window.__glProof={links:0,ok:0,shaderChecks:0,errors:[]};
   gl2.linkProgram=function(program){native.call(this,program);const p=window.__glProof;p.links++;
    if(this.getProgramParameter(program,this.LINK_STATUS))p.ok++;else p.errors.push(this.getProgramInfoLog(program)||'link failure');
    for(const sh of this.getAttachedShaders(program)||[]){p.shaderChecks++;if(!this.getShaderParameter(sh,this.COMPILE_STATUS))p.errors.push(this.getShaderInfoLog(sh)||'compile failure');}
   };
  });page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await page.goto(origin+'/');await page.evaluate(async rev=>{
   const stage=document.getElementById('stage');if(!stage||stage.querySelector('canvas'))throw Error('unclean shell');const m=await import('/'+rev+'/renderer.mjs');window.current=m.renderer(stage,{quality:'low'});},rev);
  for(const shot of doc.shots)for(const view of ['front','low','edge']){
   const input=shot.input,syntheticMeta=await page.evaluate(async({input,view,expected})=>{
    const toHash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(x=>x.toString(16).padStart(2,'0')).join('');
    const sourceHash=await toHash(JSON.stringify(input));if(sourceHash!==expected)throw Error('pose mismatch');const original=JSON.stringify(input);current.setView(view);current.update({pusher:{...input.pusher},v:Float32Array.from(input.v)});
    await new Promise(requestAnimationFrame);current.render();await new Promise(requestAnimationFrame);current.render();
    if(JSON.stringify(input)!==original)throw Error('source mutated');const cv=document.querySelector('#stage canvas');const gl=cv.getContext('webgl2');if(!gl||gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('GL context/error');
    const w=cv.width,h=cv.height,rgba=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
    const histogram=new Set(),sample=[];for(let i=0;i<rgba.length;i+=4*67){histogram.add((rgba[i]<<16)+(rgba[i+1]<<8)+rgba[i+2]);sample.push(rgba[i],rgba[i+1],rgba[i+2]);}
    if(histogram.size<24)throw Error('blank or uniform framebuffer');return{poseHash:sourceHash,width:w,height:h,realDraw:current.stats(),uniqueSampledColors:histogram.size,framebufferSampleSHA256:await toHash(sample.join(',')),dpr:devicePixelRatio};},{input,view,expected:shot.sha256});
   assert.equal(syntheticMeta.realDraw.instances,40);const name=rev+'-'+shot.id+'-'+view+'.png',png=await page.locator('#stage canvas').screenshot({type:'png',animations:'allow'});fs.writeFileSync(path.join(out,name),png);
   const measured=await page.evaluate(async ()=>{
    const cv=document.querySelector('#stage canvas'),g=cv.getContext('webgl2'),px=new Uint8Array(4);
    const drain=()=>{g.finish();g.readPixels(cv.width>>1,cv.height>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,px);};
    function sample(){drain();const a=performance.now();current.render();const b=performance.now();drain();const c=performance.now();return{submitMs:b-a,syncAndReadbackMs:c-a,calls:current.stats().calls,triangles:current.stats().triangles};}
    for(let i=0;i<5;i++)sample();const series=[];for(let i=0;i<18;i++)series.push(sample());
    const ext=g.getExtension('WEBGL_debug_renderer_info'),gpu=ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER);
    const p=window.__glProof;if(!p||p.links<1||p.links!==p.ok||p.shaderChecks<2||p.errors.length)throw Error('shader failure '+JSON.stringify(p));
    if(g.isContextLost()||g.getError()!==g.NO_ERROR)throw Error('GL error in isolated timing');
    const rank=(k,q)=>series.map(a=>a[k]).sort((a,b)=>a-b)[Math.floor(q*(series.length-1))];return{scope:'Repeated draws of a single still pose, 5 warmups/18 timed, completion incl 1px synchronous readback. Not live FPS, GPU timer, or physics time.',raw:series,submitP50:rank('submitMs',.5),submitP95:rank('submitMs',.95),completionP50:rank('syncAndReadbackMs',.5),completionP95:rank('syncAndReadbackMs',.95),shaderProof:p,renderer:gpu};
   });
   timings.push({rev,shot:shot.id,view,pose:shot.sha256,...measured});
   results.push({rev,shot:shot.id,view,png:name,pngSHA256:digest(png),...syntheticMeta});}
  await page.evaluate(()=>current.dispose());}finally{await ctx.close();}
 }
 assert.equal(results.length,12);for(const shot of doc.shots)for(const view of ['front','low','edge']){
  const [a,b]=results.filter(x=>x.shot===shot.id&&x.view===view);assert.equal(a.poseHash,b.poseHash);assert.equal(a.width,b.width);assert.equal(a.height,b.height);assert.equal(a.dpr,b.dpr);assert.notEqual(a.framebufferSampleSHA256,b.framebufferSampleSHA256);assert.notEqual(a.pngSHA256,b.pngSHA256);}
 const reference249=prior.rows.map(p=>{const n=results.find(x=>x.rev==='r1'&&x.shot===p.shot&&x.view===p.view);
 assert(n&&n.poseHash===p.poseHash&&n.width===p.width&&n.height===p.height&&n.dpr===p.dpr);
 assert.equal(n.realDraw.calls,p.realDraw.calls);assert.equal(n.realDraw.triangles,p.realDraw.triangles);
 return{shot:p.shot,view:p.view,priorFrame:p.framebufferSampleSHA256,now:n.framebufferSampleSHA256,framebufferSampleExact:n.framebufferSampleSHA256===p.framebufferSampleSHA256,priorPNG:p.pngSHA256,nowPNG:n.pngSHA256,PNGExact:n.pngSHA256===p.pngSHA256};});
 assert.equal(timings.length,12);assert(timings.every(t=>t.raw.length===18&&t.raw.every(x=>x.calls>0&&x.triangles>0&&x.syncAndReadbackMs>=x.submitMs)));fs.writeFileSync(path.join(out,'still-draw-timing.json'),JSON.stringify({scope:'Isolated same-pose rendering with mandatory synchronization. This is not normal-play FPS.',timings},null,2));assert.equal(errors.length,0,errors.join('\n'));fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify({pass:true,scope:'Still images of the SAME observed native coin poses, not timed FPS/performance or in-play screenshots.',input:doc.sourceRun,webgl2ShaderLinked:true,externalRequests:0,physicsStarted:false,reference249,priorR1Archive:prior.archiveSHA256,crossRunR1FramebufferExact:reference249.every(r=>r.framebufferSampleExact),sources:Object.fromEntries([...map].map(([k,x])=>[k,digest(x.data)])),requests,results},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'fault.json'),JSON.stringify({error:String(e),errors,requests,results},null,2));throw e;}finally{await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
