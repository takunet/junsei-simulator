'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8'),m=vm.createContext({});
vm.runInContext(html.match(/<script data-periodic-draw-model>([\s\S]*?)<\/script>/)[1],m);
const M=m.__PERIODIC_DRAW_LAB,plain=v=>JSON.parse(JSON.stringify(v));
{
 const C=(state,type,pick=()=>0)=>M.reduce(state,{type,rev:state.rev},pick);
 let s=M.init();assert.equal(M.validate(s),true);
 s=C(s,'issue').state;assert.deepEqual(plain(s.ticket),[1,2,3]);
 assert.equal(C(s,'issue').reason,'closed');assert.equal(C(s,'record').reason,'closed');
 assert.equal(M.reduce(s,{type:'advance',rev:0},()=>0).reason,'stale');
 while(s.day<5)s=C(s,'advance',()=>1).state;
 assert.deepEqual(plain(s.draw),[2,3,4]);assert.equal(M.match(s.ticket,s.draw),2);
 assert.equal(C(s,'advance').reason,'closed');
 s=C(s,'record').state;assert.deepEqual(plain(s.receipt),{day:5,matches:2});assert.equal(C(s,'record').reason,'closed');
 assert.equal(M.validate(s),true);assert.equal(M.validate({...s,rev:99}),false);
 assert.equal(M.validate({...s,receipt:{day:5,matches:3}}),false);
 let closed=C(C(M.init(),'advance').state,'advance').state;
 assert.equal(closed.day,3);assert.equal(C(closed,'issue').reason,'closed');
 while(closed.day<5)closed=C(closed,'advance').state;
 assert.equal(closed.ticket,null);assert.equal(C(closed,'record').reason,'closed');
 console.log('PERIODIC_DRAW_MODEL_OK deadline fixed draw one receipt');
}
async function browser(){
 const {chromium}=require('playwright');
 const b=await chromium.launch({executablePath:process.env.DRAW_CHROMIUM||undefined,args:['--disable-dev-shm-usage']});
 const url='http://localhost:49195/',L=(p,id)=>p.locator('#'+id);
 const saved=p=>p.evaluate(()=>__PERIODIC_DRAW_LAB.transact().then(x=>x.state));
 const loaded=p=>L(p,'note').filter({hasNotText:/確認中/}).waitFor();
 const read=(p,d)=>L(p,'day').filter({hasText:new RegExp('^DAY '+d+'$')}).waitFor();
 async function context(width){
  const c=await b.newContext({offline:true,viewport:{width,height:width===320?568:820},hasTouch:width<=430,reducedMotion:'reduce'});
  await c.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
  await c.addInitScript(()=>{
   const open=IDBFactory.prototype.open,put=IDBObjectStore.prototype.put;
   IDBFactory.prototype.open=function(...args){if(window.__denyDB)throw Error('not supported');return open.apply(this,args);};
   IDBObjectStore.prototype.put=function(...args){if(this.name==='runs'&&window.__denyPut)throw Error('quota');return put.apply(this,args);};
   const random=crypto.getRandomValues.bind(crypto);
   crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===1){a[0]=window.__drawWord||0;return a;}return random(a);};
  });
  return c;
 }
 async function page(c){const p=await c.newPage();await p.goto(url);await loaded(p);return p;}
 const activate=async(p,id,touch)=>touch?L(p,id).tap():L(p,id).press('Space');
 async function race(a,d,id,touch){await Promise.all([activate(a,id,touch),activate(d,id,touch)]);await Promise.all([loaded(a),loaded(d)]);}
 try{
  const widths=(process.env.DRAW_WIDTHS||'320,360,390,430,768,1365').split(',').map(Number);
  for(const width of widths){
   const c=await context(width),t=width<=430;
   try{
    const a=await page(c),d=await page(c);
    const overflow=await a.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
    assert.ok(overflow[0]<=overflow[1]+1);
    assert.ok(await a.locator('button').evaluateAll(bs=>bs.every(e=>e.getBoundingClientRect().height>=44)));
    await d.evaluate(()=>window.__drawWord=5);
    await race(a,d,'issue',t);
    const issued=await saved(a);
    assert.equal(issued.rev,1);assert.equal(issued.ticket.length,3);
    await a.reload();await read(a,1);assert.deepEqual(await saved(a),issued);
    for(const day of [2,3,4]){await activate(a,'advance',t);await read(a,day);}
    assert.equal(await L(a,'issue').isDisabled(),true);
    assert.equal((await saved(a)).draw,null);
    await d.reload();await read(d,4);await d.evaluate(()=>window.__drawWord=2);
    if(width===320){
     await d.evaluate(()=>window.__denyPut=true);await activate(d,'advance',t);
     await L(d,'note').filter({hasText:'閲覧のみ'}).waitFor();
     assert.equal((await saved(a)).day,4);assert.equal((await saved(a)).draw,null);
     await d.reload();await read(d,4);await d.evaluate(()=>window.__drawWord=2);
    }
    await race(a,d,'advance',t);await Promise.all([read(a,5),read(d,5)]);
    const drawn=await saved(a);
    assert.equal(drawn.rev,5);assert.equal(drawn.draw.length,3);assert.deepEqual(await saved(d),drawn);
    assert.deepEqual(drawn.ticket,issued.ticket);
    await d.reload();await read(d,5);assert.deepEqual(await saved(d),drawn);
    assert.equal(await L(a,'issue').isDisabled(),true);
    assert.equal(await L(a,'advance').isDisabled(),true);
    if(width===390){
     await d.evaluate(()=>window.__denyPut=true);await activate(d,'record',t);
     await L(d,'note').filter({hasText:'閲覧のみ'}).waitFor();
     assert.deepEqual(await saved(a),drawn);
     await d.reload();await read(d,5);
    }
    await race(a,d,'record',t);
    await L(a,'witness').filter({hasText:'記録済み'}).waitFor();
    await L(d,'witness').filter({hasText:'記録済み'}).waitFor();
    const done=await saved(a);
    assert.equal(done.rev,6);assert.equal(done.receipt.matches,drawn.ticket.filter(n=>drawn.draw.includes(n)).length);
    await a.reload();await read(a,5);
    assert.deepEqual(await saved(a),done);
    assert.equal(await L(a,'record').isDisabled(),true);
    console.log('PERIODIC_DRAW_BROWSER_OK',width,t?'touch':'keyboard');
   }finally{await c.close();}
  }
  const c=await context(390);
  try{
   const a=await page(c);
   await a.evaluate(()=>window.__denyPut=true);await activate(a,'issue',true);
   await L(a,'note').filter({hasText:'閲覧のみ'}).waitFor();assert.equal((await saved(a)).rev,0);
   const d=await page(c);
   for(const day of [2,3]){await activate(d,'advance',true);await read(d,day);}
   assert.equal(await L(d,'issue').isDisabled(),true);assert.equal((await saved(d)).ticket,null);
   while((await saved(d)).day<5){const n=(await saved(d)).day;await activate(d,'advance',true);await read(d,n+1);}
   assert.equal(await L(d,'record').isDisabled(),true);
   await c.addInitScript(()=>window.__denyDB=true);
   const blocked=await page(c);
   assert.match(await L(blocked,'note').textContent(),/閲覧のみ/);
   for(const id of ['issue','advance','record'])assert.equal(await L(blocked,id).isDisabled(),true);
   assert.equal(await L(blocked,'day').textContent(),'—');
   console.log('PERIODIC_DRAW_FAILURES_OK no write without storage; no late ticket or replay');
  }finally{await c.close();}
 }finally{await b.close();}
}
if(!process.argv.includes('--node-only'))browser().catch(e=>{console.error(e);process.exitCode=1});
