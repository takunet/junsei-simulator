// Real child, channel and finance engine. Delay a simulated host's tick acknowledgement.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const E=require('../src/jun-finance-lifecycle-engine.js');
const html=fs.readFileSync(require.resolve('../src/jun-trade-connected.html'),'utf8');
async function run(browser,width){
 const touch=width===390;
 const page=await browser.newPage({viewport:{width,height:touch?844:900},hasTouch:touch}),errors=[],writes=[];
 page.on('pageerror',e=>errors.push(e.message));
 let save=E.create({gameMode:'free',version:5,walletYen:900000,lifeSavings:0,day:21,cashLedger:[]},345,'b'.repeat(24));
 save=E.apply(save,E.token(save.junTradeV1),{type:'deposit',amount:600000});
 await page.exposeFunction('host',({method,args})=>{
  if(method==='commit'){
   const {expected,cmd,approval}=args;
   save=E.applyReviewed(save,expected,cmd,approval);writes.push(cmd.type);
  }else if(method!=='load')return {status:'unavailable'};
  return {...save,debtOverview:{existingDebt:0,financialShortfall:0,totalDebt:0}};
 });
 await page.evaluate(source=>{
  document.body.style.margin='0';
  const f=document.createElement('iframe');
  f.style='width:100vw;height:100vh;border:none';document.body.append(f);
  window.addEventListener('message',e=>{
   if(!e.data?.ready||e.source!==f.contentWindow)return;
   const ch=new MessageChannel();
   ch.port1.onmessage=async({data})=>{
    if(data.args.cmd?.type==='tick')await new Promise(resolve=>window.releaseTick=()=>{window.releaseTick=null;resolve()});
    const value=await window.host(data);
    ch.port1.postMessage({id:data.id,ok:true,value});
   };
   f.contentWindow.postMessage({tag:e.data.tag,connect:true},'*',[ch.port2]);
  });
  f.srcdoc=source.replace('</head>','<meta name="jun-finance-boot" content="'+'b'.repeat(32)+'"></head>');
 },html);
 const f=page.frameLocator('iframe'),click=id=>f.locator('#'+id)[touch?'tap':'click']({timeout:5000});
 await click('long');await f.locator('#confirm[open]').waitFor({timeout:3000});
 await page.waitForFunction(()=>!!window.releaseTick,null,{timeout:3500});
 await click('approve');
 await page.evaluate(()=>window.releaseTick());
 await f.locator('#dialogtitle').filter({hasText:/^更新：/}).waitFor({timeout:2500});
 assert.deepEqual(writes,['tick']);assert.equal(save.junTradeV1.position,null);
 if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+width+'-refresh.png'});
 await click('cancelOrder');
 assert.deepEqual(writes,['tick']);assert.deepEqual(errors,[]);
 console.log(width,'PASS',writes);await page.close();
}
(async()=>{const b=await chromium.launch();try{for(const w of [390,1365])await run(b,w)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
