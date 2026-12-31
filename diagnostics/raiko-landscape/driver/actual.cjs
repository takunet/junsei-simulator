'use strict';
// Isolated product/browser test only. This module does not join production.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib'),crypto=require('node:crypto');
const N=require('./natural.cjs'),G=require('./v5.cjs'),L=require('./landscape-measure.cjs');
const cfg=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),scope=process.argv[3];A.ok(['geometry','natural'].includes(scope));const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const builds={};
for(const side of ['old','next']){
 const p=cfg[side],dir=path.resolve(p.web),single=fs.readFileSync(p.single),raw=fs.readFileSync(path.join(dir,'web-manifest.json')),m=JSON.parse(raw);A.equal(sha(single),m.offlineSha256);A.equal(sha(single),p.singleSHA);A.equal(sha(raw),p.manifestSHA);
 const allow=new Map(Object.entries({...m.generated,...m.staticFiles}));allow.set('web-manifest.json',{bytes:raw.length,sha256:sha(raw)});A.equal(allow.size,46);
 for(const [n,e] of allow){const q=path.resolve(dir,n);A.ok(q.startsWith(dir+path.sep));const b=fs.readFileSync(q);A.equal(b.length,e.bytes);A.equal(sha(b),e.sha256);}
 const rt=[...allow.keys()].filter(n=>n.includes('/runtime-'));A.equal(rt.length,1);A.equal(sha(fs.readFileSync(path.join(dir,rt[0]))),p.runtimeSHA);
 const S=path.resolve(p.sourcePath);builds[side]={dir,single,allow,m,engine:require(path.join(S,'jun-finance-lifecycle-engine.js')),writer:require(path.join(S,'free-save-gate.js')),financeHost:require(path.join(S,'v5-finance-host.js')),rt:rt[0]};
}
A.equal(cfg.old.runtimeSHA,cfg.next.runtimeSHA);A.deepEqual(builds.old.m.cardPack,builds.next.m.cardPack);
const out=path.resolve(cfg.out,scope);fs.mkdirSync(out,{recursive:true});
const report={scope,start:new Date().toISOString(),base:cfg.base,productTree:cfg.productTree,naturalUntouched:true,rows:[],failures:[],status:'RUNNING'};
let total=0;function save(n,b){A.match(n,/^[a-zA-Z0-9._-]+$/);A.ok(!fs.existsSync(path.join(out,n)));A.ok(total+b.length<58*1024*1024,'raw cap - originals retained');fs.writeFileSync(path.join(out,n),b,{flag:'wx'});total+=b.length;return {name:n,bytes:b.length,sha256:sha(b)};}
function raw(n,v){return save(n+'.json.gz',zlib.gzipSync(Buffer.from(JSON.stringify(v))))}
function persist(){const f=path.join(out,'report.json');fs.writeFileSync(f+'.tmp',JSON.stringify(report,null,1));fs.renameSync(f+'.tmp',f)}
const denied=[];
let origin='';
const mime=n=>({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json','.bin':'application/octet-stream','.webp':'image/webp','.mp3':'audio/mpeg'})[path.extname(n)]||'application/octet-stream';
const server=http.createServer((req,res)=>{
 try{const u=new URL(req.url,origin);if(u.origin!==origin){denied.push({method:req.method,url:u.origin});res.writeHead(403);return res.end('blocked')}
 const p=u.pathname;
 if(p==='/__qa-seed/'||p==='/__qa-network-fence/'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});return res.end('<!doctype html><title>Isolated layout test</title>')}
 if(p==='/__qa-network-fence/sw.js'){res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});return res.end("self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('message',e=>{e.waitUntil(fetch(e.data.url,{mode:'no-cors',cache:'no-store'}).then(r=>e.ports[0].postMessage({type:r.type,status:r.status}),err=>e.ports[0].postMessage({error:String(err)})))});")}
 const m=p.match(/^\/(old|next)\/(single|web)\/junsei-simulator\/(.*)$/);if(!m){res.writeHead(404);return res.end()}
 const b=builds[m[1]],name=m[3]||'index.html';
 if(m[2]==='single'){if(name!=='index.html'){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime(name),'Cache-Control':'no-store'});return res.end(b.single)}
 if(!b.allow.has(name)){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':mime(name),'Cache-Control':'no-store'});fs.createReadStream(path.join(b.dir,name)).pipe(res);
 }catch(e){res.writeHead(500);res.end('local host error')}
});server.on('connect',(req,socket)=>{denied.push({method:'CONNECT',url:'foreign tunnel'});socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')});
const isLocalUrl=u=>{const q=new URL(u);return q.origin===origin||q.protocol==='data:'||q.protocol==='blob:'&&q.origin===origin};
const widths=[{id:'667',w:667,h:375,touch:true,machine:106},{id:'780',w:780,h:360,touch:true,machine:103},{id:'844',w:844,h:390,touch:true,machine:106},{id:'portrait',w:390,h:844,touch:true,machine:103},{id:'pc',w:1365,h:768,touch:false,machine:103},{id:'notch',w:568,h:320,touch:true,machine:106,insets:{top:0,bottom:21,left:44,right:44}}];
const negatives=[{id:'nonraiko',w:667,h:375,touch:true,machine:101}];
async function open(browser,side,form,c){
 const b=builds[side],context=await browser.newContext({viewport:{width:c.w,height:c.h},hasTouch:c.touch,isMobile:c.touch,locale:'ja-JP',reducedMotion:'no-preference',serviceWorkers:'allow'}),page=await context.newPage();page.setDefaultTimeout(15000);
 const errors=[],foreign=[],blocked=[],since=denied.length;
 page.on('pageerror',e=>errors.push(String(e)));page.on('crash',()=>errors.push('renderer crash'));context.on('request',r=>{if(!isLocalUrl(r.url()))foreign.push(new URL(r.url()).origin)});
 await context.route('**/*',async route=>{const r=route.request();if(isLocalUrl(r.url())||r.serviceWorker?.())await route.continue();else{blocked.push(new URL(r.url()).origin);await route.abort('blockedbyclient')}});
 const click=async sel=>{const l=page.locator(sel);await l.waitFor({state:'visible'});A.equal(await l.count(),1,sel);A.ok(await l.isEnabled(),sel+' disabled');await(c.touch?l.tap():l.click())};
 const r={page,context,click,errors,foreign,blocked,assertClean(){A.deepEqual(errors,[]);A.deepEqual(foreign,[]);A.deepEqual(blocked,[]);A.equal(denied.length,since)}};
 try{
  if(c.insets){const ses=await context.newCDPSession(page);await ses.send('Emulation.setSafeAreaInsetsOverride',{insets:c.insets});}
  const fixture=N.makeSeed(b.engine,b.writer,b.financeHost);const installed=await N.seed(page,origin,fixture,b.writer,b.financeHost,b.engine);r.inert=installed.inert;r.seedProof=installed.proof;
  await page.goto(origin+'/'+side+'/'+form+'/junsei-simulator/?mode=free',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__JUN_CORE||[...document.body.children].some(n=>getComputedStyle(n).zIndex==='2147483647'&&n.querySelector('h2')),null,{timeout:20000});
  const loaded=await G.snap(page);A.equal(loaded.freeSaveHeadVersion,1);A.equal(loaded.walletYen,fixture.head.walletYen);A.deepEqual(b.financeHost.validateIntegrated(b.engine,loaded),fixture.head.junTradeV1);r.titleProof={loaded:{wallet:loaded.walletYen,account:loaded.junTradeV1,day:loaded.day}};
  await click('#titleContinueBtn');
  for(const id of ['wakeUpStartBtn','morningRiseBtn','leaveRoomToTownBtn'])if(await page.locator('#'+id).isVisible())await click('#'+id);
  if(await page.locator('#rpgSubView.open').isVisible())await click('#subViewBackBtn');
  for(const sel of ['#omFallbackMapBtn','.om-index [data-place=locPachinko]','.om-route'])await click(sel);
  const card='.parlor-mach-card[data-no="'+c.machine+'"]';if(!await page.locator(card).isVisible()&&await page.locator('#tabPachiFloor').isVisible())await click('#tabPachiFloor');
  await click(card);await click('#sitMachineBtn');await page.locator('#shootBtn').waitFor({state:'visible'});
  A.equal(await page.evaluate(()=>window.__JUN_PACHI_MACHINE?.no),c.machine);A.equal(await page.evaluate(()=>typeof window.__qaRaikoR1Read),'undefined','no diagnostic game-state probes in untouched runtime');
  await page.waitForFunction(()=>{const x=document.getElementById('stageWrap').getBoundingClientRect(),c=document.getElementById('gameCanvas'),d=Math.min(devicePixelRatio||1,2);return x.width>0&&x.height>0&&Math.abs(c.width-Math.floor(x.width*d))<=1&&Math.abs(c.height-Math.floor(x.height*d))<=1},null,{timeout:5000});
  return r;
 }catch(e){e.qaContext=r;throw e}
}
// Read the actually painted subtitle, pin plate and two right inlet plates.
// No intercepted return value is changed. One short capture only, removed
// before natural time/retention/STOP/audio tests to avoid clock distortion.
function installVisual(){
 const proto=CanvasRenderingContext2D.prototype,origDraw=proto.drawImage,origText=proto.fillText;
 const q={pins:null,ports:{},caption:null,royal:false},isMain=x=>x.canvas?.id==='gameCanvas';
 function project(ctx,x,y,w,h){
  const m=ctx.getTransform(),d=Math.min(devicePixelRatio||1,2),pts=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([a,b])=>[(m.a*a+m.c*b+m.e)/d,(m.b*a+m.d*b+m.f)/d]);
  return {left:Math.min(...pts.map(p=>p[0])),right:Math.max(...pts.map(p=>p[0])),top:Math.min(...pts.map(p=>p[1])),bottom:Math.max(...pts.map(p=>p[1])),scale:Math.hypot(m.a,m.b)/d};
 }
 proto.drawImage=function(...a){
  const ret=origDraw.apply(this,a);
  if(!isMain(this)||a.length!==5||!a[0]?.getContext)return ret;
  const [img,x,y,w,h]=a;
  if(!q.pins&&img.width===900&&img.height===1440&&x===0&&y===0&&w===450&&h===720&&new Error().stack.includes('paintPanoramaNails'))q.pins={source:[img.width,img.height],logical:[x,y,w,h],display:project(this,x,y,w,h)};
  if(Object.keys(q.ports).length<2&&w<120&&h<120&&new Error().stack.includes('paintRaikoRightPort'))q.ports[x+','+y]={logical:[x,y,w,h],display:project(this,x,y,w,h)};
  return ret;
 };
 proto.fillText=function(...a){
  const ret=origText.apply(this,a);
  if(!isMain(this)||q.caption||typeof a[0]!=='string'||!/[ぁ-んァ-ヶ一-龯]/.test(a[0]))return ret;
  if(!new Error().stack.includes('paintPanoramaStoryWords'))return ret;
  const [t,x,y,w]=a,m=this.getTransform(),d=Math.min(devicePixelRatio||1,2),fz=Number((this.font.match(/\b(\d+(?:\.\d+)?)px\b/)||[])[1]);q.caption={text:t,maxWidth:w,logical:[x,y],font:this.font,actualFontPx:fz*Math.hypot(m.a,m.b)/d,display:project(this,x-Math.min(w||1e6,this.measureText(t).width)/2,y-fz/2,Math.min(w||1e6,this.measureText(t).width),fz)};
  return ret;
 };
 window.__qaLandscapeVisual=()=>q;window.__qaLandscapeRestore=()=>{proto.drawImage=origDraw;proto.fillText=origText;delete window.__qaLandscapeVisual;delete window.__qaLandscapeRestore;};
}
async function visual(r){
 const p=r.page;await p.evaluate(installVisual);let q;
 try{
  await p.waitForFunction(()=>{const x=window.__qaLandscapeVisual();return x.pins&&Object.keys(x.ports).length===2&&x.caption},null,{timeout:4500}).catch(()=>{});
  q=await p.evaluate(()=>window.__qaLandscapeVisual());A.ok(q.pins&&Object.keys(q.ports).length===2,'no real pin plate or two actual entry plates observed');
  const g=await L.measure(r);for(const v of [q.pins,...Object.values(q.ports),...(q.caption?[q.caption]:[])]){
   const b=v.display;A.ok(b.left>=-2&&b.top>=-2&&b.right<=g.canvas.w+2&&b.bottom<=g.canvas.h+2,'draw content outside canvas');
  }
  if(q.caption)A.ok(q.caption.actualFontPx>0);
  return {scope:'actual idle renderer only; freight-grade not forced',...q,captionObserved:!!q.caption};
 }finally{await p.evaluate(()=>window.__qaLandscapeRestore?.());}
}
async function freightFixture(browser){
 const f=fs.readFileSync(path.join(__dirname,'caption-fixture.html'));A.equal(sha(f),'f49982d34dbbf4b1310d7998ca16f4f82e820c834e1201bc4c68a4b492b44de9');const html=f.toString('utf8');
 const source=fs.readFileSync(path.join(cfg.next.sourcePath,'pachinko_base.html'),'utf8'),art=source.slice(source.indexOf('  let raikoFreightInk=null;'),source.indexOf('  function syncRaikoStoryPlateCaption(')),words=source.slice(source.indexOf('  function paintPanoramaStoryWords('),source.indexOf('  let raikoFreightInk=null;'));
 A.ok(art.length>2100&&words.length>1000&&html.includes(words+art),'exact approved R6c isolated freight painter unchanged');
 const context=await browser.newContext({viewport:{width:780,height:360},serviceWorkers:'block'}),page=await context.newPage(),errors=[],requests=[];
 try{page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>requests.push(r.url()));await context.route('**/*',r=>r.abort('blockedbyclient'));await page.setContent(html,{waitUntil:'load'});const result=await page.locator('#result').textContent();A.deepEqual(errors,[]);A.deepEqual(requests,[]);A.match(result,/^PASS /);const m=JSON.parse(result.slice(5));A.ok(m.initialToMiddleGoldMarks>12&&m.middleToSettledGoldMarks>12&&m.initialToSettledGold>12);A.equal(m.goldLetteringDiff,0);A.equal(m.directVsSettled,0);return {scope:'exact isolated freight painter with synthetic clock, not natural footage or grade',metrics:m,image:save('fixed-freight-isolated.png',await page.locator('canvas').screenshot())};}
 finally{await context.close()}
}
function naturalSelected(side,form,c){return (side==='next'&&({667:'web',780:'single',844:'web',portrait:'single',pc:'web',notch:'single'})[c.id]===form)||(side==='old'&&({667:'web',portrait:'single'})[c.id]===form);}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;const {chromium}=require('playwright');let browser;
 try{
  browser=await chromium.launch({headless:true,proxy:{server:origin,bypass:'<-loopback>'},args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
  report.fence=await require('./fence.cjs')({origin,denied,isLocalUrl})(browser);
  const fenceCount=denied.length;persist();if(scope==='geometry'){report.fixedFreight=await freightFixture(browser);persist();}const cases=scope==='geometry'?[...widths,...negatives]:widths;
  for(const c of cases)for(const form of ['web','single']){
   const observed={};
   for(const side of ['old','next']){
    if(scope==='natural'&&!naturalSelected(side,form,c))continue;
    const tag=[side,form,c.id].join('-');let r;
    try{
     r=await open(browser,side,form,c);const g=await L.measure(r),m=c.machine;
     A.equal(g.attribute,m===103||m===106);A.equal(g.seat.machine,m);
     if(side==='next'&&g.attribute&&g.viewport.orientation){L.checkNew(g);
      if(c.insets){const pads=await r.page.locator('#app').evaluate(e=>{const s=getComputedStyle(e);return [parseFloat(s.paddingLeft),parseFloat(s.paddingRight),parseFloat(s.paddingBottom)]});A.deepEqual(pads,[c.insets.left,c.insets.right,c.insets.bottom]);g.safeInsetOverride=pads;A.ok(g.board.w>=145,'notch min-fit');}
     }
     const shot=save(tag+'-cabinet.png',await r.page.screenshot());
     const v=g.attribute?await visual(r):null;const paintShot=v?save(tag+'-real-paint.png',await r.page.screenshot()):null;
     if(side==='next'&&g.attribute&&[667,780,844].includes(c.w)&&g.viewport.orientation&&v.caption)A.ok(v.caption.actualFontPx>=8,'actual ordinary/subtitle glyph below 8 CSS pixels');
     let rotation=null,natural=null;
     if(scope==='geometry'&&side==='next'&&c.id==='portrait'){
      rotation=await L.roundTrip(r,async (label)=>save(tag+'-'+label+'.png',await r.page.screenshot()),form==='web'?{w:667,h:375}:{w:844,h:390});
     }
     if(scope==='natural'){
      natural=await N.natural(r,builds[side].engine,r.inert,async label=>save(tag+'-'+label+'-natural.png',await r.page.screenshot()),{firstSpeedMaxMs:90000});A.deepEqual(natural.speeds.map(x=>x.speed),[1,3]);
     }
     r.assertClean();const vraw=raw(tag,{g,visual:v,rotation,natural,seedProof:r.seedProof,titleProof:r.titleProof});observed[side]=g;
     report.rows.push({tag,status:'PASS',board:g.board,visual:v,rotationPreserved:rotation?.rotationPreserved??null,natural:!!natural,raw:vraw,shot,paintShot});
    }catch(e){r=r||e.qaContext;const error={tag,error:String(e),stack:e.stack};if(r){try{error.shot=save(tag+'-NG.png',await r.page.screenshot());error.partial=raw(tag+'-NG',{natural:r.naturalTrace??null,geometry:await L.measure(r).catch(()=>null),pageErrors:r.errors,foreign:r.foreign,blocked:r.blocked});}catch(e2){error.retentionError=String(e2);}}report.failures.push(error);
    }finally{await r?.context.close().catch(()=>{});persist();}
   }
   if(scope==='geometry'&&observed.old&&observed.next&&(!observed.next.attribute||!observed.next.viewport.orientation))try{L.checkUnchanged(observed.old,observed.next);}catch(e){report.failures.push({tag:'negative-'+c.id+'-'+form,error:String(e)});persist();}
  }
  A.equal(denied.length,fenceCount,'unexpected network after local fence');
  A.equal(report.rows.length,scope==='geometry'?28:8,'coverage incomplete');
  if(scope==='geometry')for(const id of ['667','780','844']){const rows=report.rows.filter(r=>r.tag.startsWith('next-')&&r.tag.endsWith('-'+id));A.equal(rows.length,2);A.ok(rows.some(r=>r.visual?.captionObserved),'actual ordinary caption unobserved at target '+id+'; isolated painter is not a substitute for actual caption');}
  A.ok(!report.failures.length);report.status='PASS';
 }catch(e){report.status='NG';report.failures.push({tag:'scope',error:String(e),stack:e.stack});process.exitCode=1}
 finally{report.end=new Date().toISOString();persist();await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
