'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../index.html'));
const opts=process.env.PLAYWRIGHT_CHROME?{executablePath:process.env.PLAYWRIGHT_CHROME,args:['--no-sandbox','--disable-dev-shm-usage']}:{};
(async()=>{
 const browser=await chromium.launch(opts);
 try{for(const mode of ['free','story']){
  const base='http://localhost',url=base+'/?mode='+mode,ctx=await browser.newContext({offline:true,viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',acceptDownloads:true});
  const external=[],errors=[];
  await ctx.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):(external.push(r.request().url()),r.abort()));
  await ctx.addInitScript(()=>{const f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/i.test(t)?null:f.call(this,t,...a);};});
  try{
   const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(16000);
   await p.goto(url);
   const tap=id=>p.locator('#'+id).tap(),live=()=>p.evaluate(()=>__JUN_CORE.getSave());
   const openSave=async()=>{if(await p.locator('#rpgSubView.open').count())await tap('subViewBackBtn');await tap('navPhoneBtn');await tap('phoneSaveBtn');};
   const snapshot=s=>[s.day,s.walletYen,s.cashLedger];
   await tap('titleNewGameBtn');
   for(const id of ['wakeUpStartBtn','morningRiseBtn'])if(await p.locator('#'+id).isVisible())await tap(id);
   const seed=await live();
   await openSave();
   const load=async s=>{await p.locator('#saveCodeBox').fill(JSON.stringify(s));await tap('loadCodeBtn');};
   const old={...seed,version:4,gameMode:mode,day:8,walletYen:41527,cashLedger:[{day:8,delta:-180,balance:41527}]};
   await load(old);await p.waitForFunction(()=>__JUN_CORE.getSave().walletYen===41527);
   const [file]=await Promise.all([p.waitForEvent('download'),tap('exportJsonBtn')]);
   const exported=JSON.parse(fs.readFileSync(await file.path()));
   const expected=[8,41527,old.cashLedger];
   assert.deepEqual([exported.version,...snapshot(exported)],[5,...expected]);
   await p.reload();await tap('titleContinueBtn');
   assert.deepEqual(snapshot(await live()),expected,'valid old save survives reload before rejection test');
   await openSave();
   await load({...old,gameMode:mode==='free'?'story':'free',day:19,walletYen:77777,cashLedger:[{day:19,delta:-725,balance:77777}]});
   assert.deepEqual(snapshot(await live()),expected,'cross-mode restore must not mutate live day, wallet or ledger');
   assert.match(await p.locator('#saveMsg').innerText(),/生活モードが違います/);
   await p.reload();await tap('titleContinueBtn');
   assert.deepEqual(snapshot(await live()),expected,'rejected cross-mode restore must not mutate persisted day, wallet or ledger');
   assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
   console.log('SAVE_MODE_CONTRACT_PASS',mode);
  }finally{await ctx.close();}
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
