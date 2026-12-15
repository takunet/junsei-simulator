const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:320,height:680},ignoreHTTPSErrors:true});
    const url=process.argv[2]||'http://localhost/';
    if(!process.argv[2]) await page.route(url,r=>r.fulfill({path:require.resolve('../sound-check.html'),contentType:'text/html'}));
    await page.context().grantPermissions(['clipboard-read','clipboard-write']);
    await page.goto(url,{timeout:90000});
    await page.evaluate(()=>localStorage.setItem('junSoundPicks','["M09","S14"]'));
    await page.reload();
    assert.equal(await page.innerText('#total'),'★ 2 件');
    await page.click('#copyList');
    assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/M09.*S14/s);
    async function download(selector){
      const [file]=await Promise.all([page.waitForEvent('download'),page.click(selector)]);
      return fs.readFile(await file.path());
    }
    const buffer=await download('#exportList');
    const saved=JSON.parse(buffer);
    assert.deepEqual(saved.items.map(t=>t.id),['M09','S14']);
    assert(!saved.items.some(t=>t.data));
    await page.click('summary');
    await page.selectOption('#preview','S14');
    assert.equal((await download('#downloadClip')).toString('base64'),await page.evaluate(()=>byId.get('S14').data));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
    await page.evaluate(()=>localStorage.setItem('junSoundPicks','["S50","M09"]'));
    await page.reload();
    const load=buffer=>page.setInputFiles('#file',{name:'list.json',mimeType:'application/json',buffer});
    await load(buffer);
    await page.waitForFunction(()=>document.querySelectorAll('article').length===3);
    await load(Buffer.from('{"items":[]}'));
    await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('変更していません'));
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.junSoundPicks)),['S50','M09','S14']);
    console.log('SOUND_EXPORT_OK');
  } finally {await browser.close()}
})();
