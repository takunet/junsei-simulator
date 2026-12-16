'use strict';
// Offline browser check. Build first; MARKET_PRICE_HTML / _BEFORE / _SHOTS are optional.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const html=process.env.MARKET_PRICE_HTML||path.resolve(__dirname,'../index.html');
const before=process.env.MARKET_PRICE_BEFORE, shots=process.env.MARKET_PRICE_SHOTS;
const origin='http://localhost/?mode=free';
const expected={
  produce:[['lemon','瀬戸田レモン','一個',150],['greens','わけぎ','一束',110]],
  deli:[['rice','炊きたてご飯','一膳',120]],
  cooler:[['egg','たまご','二個',90]]
};
if(shots)fs.mkdirSync(shots,{recursive:true});
async function run(browser,width,file,isBefore=false) {
  const context=await browser.newContext({offline:true,serviceWorkers:'block',hasTouch:true,
    locale:'ja-JP',timezoneId:'Asia/Tokyo',reducedMotion:'reduce',deviceScaleFactor:1,
    viewport:{width,height:width===320?740:844}});
  const page=await context.newPage(),errors=[],blocked=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
  let served=false;
  await context.route('**/*',r=>{
    const request=r.request();
    if(!served&&request.isNavigationRequest()&&request.method()==='GET'&&request.url()===origin){
      served=true;
      return r.fulfill({path:file,contentType:'text/html; charset=utf-8'});
    }
    blocked.push(request.url());
    return r.abort();
  });
  const q=id=>page.locator('#'+id),hit=id=>q(id).tap();
  const getState=()=>page.evaluate(()=>{
    const c=__JUN_CORE,s=c.getSave();
    return {mode:c.mode,day:s.day,slot:s.rpg.timeSlot,wallet:s.walletYen,hp:s.rpg.hp};
  });
  const measure=()=>q('junMarketPanel').evaluate(panel=>{
    const rect=r=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height});
    const ink=node=>{
      const range=document.createRange();
      range.selectNodeContents(node);
      return Array.from(range.getClientRects(),rect).filter(r=>r.width>0&&r.height>0);
    };
    const scrolls=[document.documentElement,document.querySelector('#subViewBody'),panel, panel.querySelector('.jun-market-food')];
    return {
      windowWidth:window.innerWidth, overflow:scrolls.map(x=>({host:x.id||x.className||x.tagName,pixels:x.scrollWidth-x.clientWidth})),
      cards:Array.from(panel.querySelectorAll('[data-market-item]'),b=>{
        const name=b.querySelector(':scope > span').firstChild, description=b.querySelector('small'), price=b.querySelector('strong');
        const priceInk=ink(price);
        return {item:b.dataset.marketItem,name:name.textContent.trim(),description:description.textContent.trim(),
          price:price.textContent.trim(),priceLines:new Set(priceInk.map(r=>Math.round(r.top*10))).size,
          priceInk,nameInk:ink(name),descriptionInk:ink(description),box:rect(b.getBoundingClientRect())};
      })
    };
  });
  const contain=(inside,outside)=>inside.top>=outside.top-1&&inside.bottom<=outside.bottom+1&&
    inside.left>=outside.left-1&&inside.right<=outside.right+1;
  const captures={};
  try {
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await hit('titleNewGameBtn');await hit('wakeUpStartBtn');await hit('subViewBackBtn');
    await page.locator('#rpgSubView.open').waitFor({state:'detached'});
    await hit('navWarpBtn');await hit('locHalows');await q('junMarketBuy').waitFor({state:'visible'});
    await page.evaluate(()=>document.fonts?.ready);
    const initial=await getState();
    assert.deepEqual([initial.mode,initial.day,initial.slot,initial.wallet],['free',1,0,30000]);
    for(const [aisle,items] of Object.entries(expected)){
      await page.locator('[data-station="'+aisle+'"]').tap();
      await page.locator('[data-station="'+aisle+'"][aria-pressed="true"]').waitFor();
      await q('junMarketPanel').locator('.jun-market-food').scrollIntoViewIfNeeded();
      const result=await measure();captures[aisle]=result;
      assert.equal(result.windowWidth,width);
      assert.deepEqual(result.cards.map(x=>[x.item,x.name,x.price]),items.map(([id,name,,yen])=>[id,name,'¥'+yen]));
      items.forEach(([,name,unit],i)=>{
        const c=result.cards[i], failure=width+'px '+aisle+' '+name+': '+JSON.stringify(c);
        assert.equal(c.description,unit+'・お会計の確認へ');
        if(isBefore)return; // keep the pinned baseline's wraps as evidence; never loosen the candidate gate
        assert.equal(c.priceLines,1,'yen amount must occupy one line: '+failure);
        assert.ok(c.box.height>=44,'44px or taller touch target: '+failure);
        for(const inks of [c.nameInk,c.descriptionInk,c.priceInk]){
          assert.ok(inks.length>0&&inks.every(r=>contain(r,c.box)),'no clipping/overflow in card: '+failure);
        }
        const textRight=Math.max(...c.nameInk.concat(c.descriptionInk).map(r=>r.right));
        assert.ok(textRight<=c.priceInk[0].left+1,'description and price must not overlap: '+failure);
      });
      if(!isBefore)assert.ok(result.overflow.every(r=>r.pixels<=1),'horizontal overflow: '+JSON.stringify(result.overflow));
      if(shots&&aisle==='produce')await q('junMarketPanel').screenshot({
        path:path.join(shots,(isBefore?'before':'after')+'-'+width+'-produce.png'),animations:'disabled',caret:'hide'
      });
    }
    // The shelf price is still the payable quote, and merely opening it never charges.
    await page.locator('[data-station="produce"]').tap();
    await page.locator('[data-market-item="lemon"]').tap();
    await q('port-quote').waitFor({state:'visible'});
    assert.match(await q('port-quote').innerText(),/瀬戸田レモン/);
    assert.equal(await q('port-confirm').innerText(),'¥150で購入する');
    assert.deepEqual(await getState(),initial);
    assert.deepEqual(errors,[]);
    const observed=Object.fromEntries(Object.entries(captures).map(([k,r])=>[k,r.cards.map(c=>[c.item,c.price,c.priceLines])]));
    console.log(isBefore?'MARKET_PRICE_BASELINE':'MARKET_PRICE_LAYOUT_OK',width,JSON.stringify({observed,blockedRequests:blocked.length}));
    if(shots)fs.writeFileSync(path.join(shots,(isBefore?'before':'after')+'-'+width+'.json'),JSON.stringify(captures,null,2)+'\n');
  }finally{await context.close();}
}
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
  try{
    for(const width of [320,360,390,430]){
      if(before&&(width===320||width===390))await run(browser,width,before,true);
      await run(browser,width,html);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
