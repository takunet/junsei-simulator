/* Offline regression for the genuine phone/harbor entry. node src/build.js first.
 * Optional FIREWORKS_HTML and FIREWORKS_SHOTS. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path');
const html=process.env.FIREWORKS_HTML||path.resolve(__dirname,'../index.html');
const shots=process.env.FIREWORKS_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const route='http://localhost/';
const cases=[
  {width:390,day:195,slot:3,sound:true,kind:'playing',noGl:true},
  {width:1200,day:195,slot:3,sound:false,kind:'playing'},
  {width:320,day:195,slot:3,sound:true,kind:'still',reduce:true,noGl:true},
  {width:360,day:195,slot:3,sound:false,kind:'fallback',fallback:true,noGl:true},
  {width:390,day:195,slot:2,sound:false,kind:'daytime',noGl:true},
  {width:390,day:194,slot:3,sound:false,kind:'different-day',noGl:true},
  {width:390,day:195,slot:3,sound:false,kind:'story',noGl:true},
];
const basename='junchan_gamble_rpg_v7';
const stamp=()=>{const c=__JUN_CORE,s=c.getSave();return {day:s.day,mode:c.mode,slot:s.rpg?.timeSlot,
  wallet:s.walletYen,hp:s.rpg?.hp,debt:s.junDebt,diary:s.rpg?.diary,wagers:s.rpg?.onomichi};};
const pixels=()=>{const c=document.querySelector('.channel-fireworks canvas');const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  let light=0,checksum=0;
  for(let i=0;i<a.length;i+=4){
    if(a[i]>165&&a[i+1]>120&&a[i+2]>80)light++;
    checksum=(checksum+Math.imul((i>>>2)%1021,a[i+2]))>>>0;
  }
  return {light,checksum};};
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const mode of cases){
      const {kind,width}=mode;
      const context=await browser.newContext({offline:true,viewport:{width,height:width<600?810:970},
        reducedMotion:mode.reduce?'reduce':'no-preference',hasTouch:width<600});
      await context.addInitScript(({basename,mode})=>{
        const free=mode.kind!=='story',key=basename+(free?'::free_life_v1':'');
        const state={version:5,day:mode.day,walletYen:67890,lifeSavings:10500,settings:{sound:mode.sound,ambience:true,bgm:false,flashLevel:'max'},
          rpg:{career:'regular',timeSlot:mode.slot,hp:80,prologueSeen:true,diary:[]}};
        if(free)state.gameMode='free';else state.day=21;
        if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(state));
        if(mode.noGl||mode.fallback){
          const orig=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(kind,...arg){
            return (mode.noGl&&/^webgl/i.test(kind))||(mode.fallback&&this.closest('.channel-fireworks'))?null:orig.call(this,kind,...arg);
          };
        }
      },{basename,mode});
      const page=await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(18000);
      await page.route(/^http:\/\/localhost\//,r=>r.fulfill({path:html,contentType:'text/html; charset=utf-8'}));
      await page.goto(route+'?mode='+(kind==='story'?'story':'free'));
      const loc=id=>page.locator('#'+id), tap=id=>loc(id).click();
      const sub=page.locator('#rpgSubView');
      await tap('titleContinueBtn');
      if(await loc('wakeUpStartBtn').isVisible())await tap('wakeUpStartBtn');
      if(await sub.evaluate(el=>el.classList.contains('open')))await tap('subViewBackBtn');
      if(kind==='different-day'||kind==='story') {
        await tap('navWarpBtn');await tap('locQuay');
      } else {
        await tap('navPhoneBtn');await tap('phoneCalendarBtn');
        assert.match(await page.locator('.om-pocket-sheet').textContent(),/尾道水道の花火大会/);
        assert.equal(await loc('phoneCalendarVisitBtn').textContent(),'尾道駅前・海岸通りへ');
        await tap('phoneCalendarVisitBtn');
      }
      await loc('quayFishing').waitFor();
      const initial=await page.evaluate(stamp);
      assert.equal(initial.wallet,67890);
      assert.equal(initial.slot,mode.slot);
      if(kind==='different-day'||kind==='story'||kind==='daytime'){
        assert.equal(await loc('quayFireworks').count(),0);
        assert.equal(await page.locator('.channel-fireworks-card').count(),kind==='daytime'?1:0);
        if(kind==='daytime')assert.match(await page.locator('.channel-fireworks-card').textContent(),/夜21:00/);
      }else{
        if(shots&&kind==='playing'&&width===390)await page.screenshot({path:shots+'/entry-'+width+'.png'});
        await tap('quayFireworks');
        const scene=page.locator('.channel-fireworks');
        const status=()=>scene.getAttribute('data-fireworks-state');
        await scene.waitFor();
        const btn=loc('channelFireworksPlay'), audio=loc('channelFireworksAudio');
        assert.ok(await scene.evaluate(e=>e.getBoundingClientRect().right <= innerWidth),'mobile content fits');
        if(width>=720)assert.ok(await scene.evaluate(e=>{
          const r=e.getBoundingClientRect(), b=e.querySelector('#channelFireworksBack').getBoundingClientRect();
          return r.width<=871&&r.top>=0&&b.bottom<=innerHeight;
        }),'desktop composition and controls fit without scroll');
        if(kind==='fallback'){
          assert.equal(await status(),'fallback');
          assert.ok(await btn.isDisabled());assert.ok(await audio.isDisabled());
        } else if(kind==='still'){
          assert.equal(await status(),'still');
          assert.ok(await audio.isDisabled());
          const a=await page.evaluate(pixels);await tap('channelFireworksPlay');const b=await page.evaluate(pixels);
          assert.notEqual(a.checksum,b.checksum);
          await page.waitForTimeout(250);
          assert.deepEqual(await page.evaluate(pixels),b,'no animation between stills');
          if(shots)await page.screenshot({path:shots+'/stills-'+width+'.png'});
        }else{
          assert.equal(await status(),'ready');
          assert.equal(await audio.isDisabled(),!mode.sound);
          // Capture only dedicated shot tones after starting; don't alter gameplay SFX.
          const mark=()=>page.evaluate(()=>{
            window.fireworksTones=[];
            const f=window.__JUN_CORE.sfx.tone;
            window.__JUN_CORE.sfx.tone=function(...a){if(a[3]===.035)window.fireworksTones.push(a);return f.apply(this,a);};
          });
          await mark();
          const idle=await page.evaluate(pixels);
          await tap('channelFireworksPlay');
          assert.equal(await status(),'playing');
          // First display peak; far-field warm pixels grow enough even on the narrow size.
          await page.waitForFunction(({idle})=>{
            const c=document.querySelector('.channel-fireworks canvas'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            let n=0;for(let i=0;i<a.length;i+=4)if(a[i]>165&&a[i+1]>120&&a[i+2]>80)n++;
            return n>idle.light+Math.max(60,idle.light*.3);
          },{idle});
          await page.waitForTimeout(380);
          await tap('channelFireworksPlay');
          assert.equal(await status(),'paused');
          const first=await page.evaluate(pixels);
          assert.notEqual(first.checksum,idle.checksum);
          if(shots)await page.screenshot({path:shots+'/burst-'+width+'.png'});
          await page.waitForTimeout(240);
          assert.deepEqual(await page.evaluate(pixels),first,'pause freezes fireworks and water');
          assert.equal(await page.evaluate(()=>window.fireworksTones.length),0,'local fireworks start muted');
          if(mode.sound){
            await tap('channelFireworksAudio');assert.equal(await audio.getAttribute('aria-pressed'),'true');
            await tap('channelFireworksPlay');
            await page.waitForFunction(()=>window.fireworksTones.length===1);
            await page.emulateMedia({reducedMotion:'reduce'});
            await page.waitForFunction(()=>document.querySelector('.channel-fireworks').dataset.fireworksState==='still');
            assert.ok(await audio.isDisabled());assert.equal(await audio.getAttribute('aria-pressed'),'false');
            assert.equal(await page.evaluate(()=>window.fireworksTones.length),1,'reducing motion suppresses sound');
          }
        }
        assert.deepEqual(await page.evaluate(stamp),initial,'show never alters clock/assets/diary/fishing');
        await tap('channelFireworksBack');
        await loc('quayFireworks').waitFor();
        assert.equal(await scene.count(),0);
        assert.deepEqual(await page.evaluate(stamp),initial);
        await tap('quayFireworks');
        await loc('channelFireworksBack').focus();
        await page.keyboard.press('Escape');
        assert.equal(await sub.evaluate(el=>el.classList.contains('open')),false);
      }
      assert.deepEqual(errors,[],'no page errors '+kind);
      await context.close();
      console.log('CHANNEL_FIREWORKS_ENTRY_OK',width,kind);
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
