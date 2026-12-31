'use strict';
// Isolate input and Web Audio with a manually stepped animation clock.
// An opaque origin also exercises unavailable localStorage on mount.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:667,height:375}});
    await page.setContent('<main style="height:350px"><div id="host"></div></main>');
    const file = suffix => path.join(__dirname, '../src/harbor_pinball' + suffix);
    await page.addStyleTag({path:file('.css')});
    for (const suffix of ['_core.js','_art.js','.js']) await page.addScriptTag({path:file(suffix)});
    const result = await page.evaluate(() => {
      const ctx = new AudioContext(), compressor = ctx.createDynamicsCompressor();
      const voices = new Set(), original = ctx.createOscillator.bind(ctx);
      ctx.createOscillator = () => {
        const node = original();
        voices.add(node);
        const disconnect = node.disconnect.bind(node);
        node.disconnect = () => {voices.delete(node);disconnect()};
        return node;
      };
      const view = HarborPin.mount(host, {onBack(){},quiet:()=>false,sfx:{ctx,compressor,canPlay:()=>true}});
      const key = (code,type='keydown') => window.dispatchEvent(new KeyboardEvent(type,{code}));
      view.frame(0);
      const base = pinCanvas.toDataURL();
      key('ArrowLeft');
      key('ArrowLeft','keyup');
      view.frame(17);
      const fastTap = pinCanvas.toDataURL()!==base && voices.size===1;
      key('Space');
      view.frame(50);
      window.dispatchEvent(new Event('blur'));
      view.frame(2000);
      const pauseStops = voices.size===0 && harborPin.dataset.paused==='true';
      key('Space','keyup');
      pinPause.click();
      view.frame(2016);
      const canceled = harborPin.dataset.phase==='ready';
      key('Space');
      view.frame(2050);
      key('Space','keyup');
      view.frame(2067);
      const launched = harborPin.dataset.phase==='play' && voices.size>0;
      const fits = [pinLeft,pinRight,pinLaunch,pinBack,pinPause,pinCanvas].every(button=>{
        const r = button.getBoundingClientRect();
        return r.width>=44 && r.height>=44 && r.right<=innerWidth && r.bottom<=innerHeight;
      });
      view.dispose();
      key('Space');
      view.frame(3000);
      return {fastTap,pauseStops,canceled,launched,fits,exit:!host.childElementCount&&!voices.size};
    });
    for(const [key,ok] of Object.entries(result)) assert.equal(ok,true,key);
    console.log('PINBALL_SWITCHES_OK',result);
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
