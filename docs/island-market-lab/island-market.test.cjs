'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const dir=__dirname, root='http://localhost:49196',url=root+'/lab/', probe=root+'/probe/';
const dates=[12,13,14,15,16,17,18], expected=['1.24','1.27','1.23','1.23','1.20','1.25','1.26'];
const before={story:'{"clock":480}',free:'{"wallet":30000,"night":1}',scratch:'{"ticket":"issued"}'};
(async()=>{const b=await chromium.launch({executablePath:process.env.MARKET_CHROMIUM||undefined});try{
 for(const width of [320,360,390,430,768,1365]){
  const c=await b.newContext({offline:true,hasTouch:width<=430,viewport:{width,height:width===320?568:840},reducedMotion:'reduce'});const requests=[];
  await c.route('**/*',r=>{const u=r.request().url();requests.push(u);if(u===url)return r.fulfill({path:path.join(dir,'index.html'),contentType:'text/html; charset=utf-8'});if(u===probe)return r.fulfill({body:'<!doctype html><title>Isolation control</title>',contentType:'text/html'});return r.abort();});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(probe);
  const existing=await p.evaluate(async data=>{
   localStorage.setItem('junchan_gamble_rpg_v7',data.story);
   localStorage.setItem('junchan_gamble_rpg_v7::free_life_v1',data.free);
   sessionStorage.setItem('onomichi.scratch.lab.v1',data.scratch);
   await new Promise((resolve,reject)=>{const req=indexedDB.open('control-only');req.onerror=reject;req.onsuccess=()=>{req.result.close();resolve()};});
   return {local:Object.entries(localStorage).sort(),session:Object.entries(sessionStorage).sort(),db:(await indexedDB.databases()).map(x=>x.name).sort()};
  },before);
  await c.addInitScript(()=>{if(location.pathname!=='/lab/')return;
   window.writes=[];function block(proto,key){Object.defineProperty(proto,key,{configurable:true,value:function(){window.writes.push(key);throw Error('unexpected '+key)}});}
   for(const key of ['setItem','removeItem','clear'])block(Storage.prototype,key);
   block(IDBFactory.prototype,'open');block(IDBFactory.prototype,'deleteDatabase');
   window.fetch=()=>{window.writes.push('fetch');throw Error('unexpected fetch')};block(XMLHttpRequest.prototype,'open');
  });
  await p.goto(url);
  const day=p.getByLabel('資料の日付'), quote=p.locator('#value'), headline=p.locator('#headline');
  const titles=new Set();
  assert.equal(await quote.textContent(),expected.at(-1));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.ok((await day.boundingBox()).height>=44);
  for(let i=0;i<dates.length;i++){await day.selectOption(String(i));assert.equal(await quote.textContent(),expected[i]);assert.equal(await p.locator('#stamp').textContent(),'島暦 霧月'+dates[i]+'日');assert.equal(await p.locator('tr[aria-current=date] th').textContent(),dates[i]+'日');titles.add(await headline.textContent());}
  assert.equal(titles.size,7);
  await day.focus();await day.press('Home');assert.equal(await quote.textContent(),expected[0]);await day.press('ArrowDown');assert.equal(await quote.textContent(),expected[1]);await day.press('End');assert.equal(await quote.textContent(),expected.at(-1));
  await p.locator('summary').press('Space');assert.equal(await p.getByRole('table').isVisible(),true);
  assert.equal(await p.getByRole('row').count(),8);
  await p.reload();await day.selectOption('1');assert.equal(await quote.textContent(),'1.27');assert.equal(await p.locator('#headline').textContent(),'工房の灯具が出荷期に');
  assert.deepEqual(await p.evaluate(()=>writes),[]);assert.deepEqual(errors,[]);
  if(process.env.MARKET_SCREENSHOTS&&[320,1365].includes(width)){await day.selectOption('3');await p.screenshot({path:path.join(process.env.MARKET_SCREENSHOTS,'island-market-'+width+'.png'),fullPage:true});}
  await p.goto(probe);const now=await p.evaluate(async()=>({local:Object.entries(localStorage).sort(),session:Object.entries(sessionStorage).sort(),db:(await indexedDB.databases()).map(x=>x.name).sort()}));
  assert.deepEqual(now,existing);assert.deepEqual(requests.splice(0),[probe,url,url,probe]);
  console.log('ISLAND_MARKET_OK',width,'7 dates, keyboard, reload, zero writes or external requests');
  await c.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});

