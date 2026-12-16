// Deterministic browser regression for the art bundled into the offline game.
// CABINET_HTML may point at another generated HTML; defaults to this checkout.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const html = process.env.CABINET_HTML || path.resolve(__dirname, '../index.html');
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 740 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.context().setOffline(true);
    await page.addInitScript(() => {
      const old = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return /^webgl/i.test(type) ? null : old.call(this, type, ...args);
      };
    });
    await page.route('http://localhost/', route => route.fulfill({path: html, contentType: 'text/html; charset=utf-8'}));
    await page.goto('http://localhost/', {waitUntil: 'domcontentloaded'});
    const metrics = await page.evaluate(async () => {
      const art = window.__JUN_SHOW_CAST;
      if (!art || !await art.ready()) throw Error('embedded cabinet art did not decode');
      const cases = [
        [216, 65, 'akari', 'kurogane', 'freight'],
        [330, 98, 'ren', 'shino', 'bridge'],
        [330, 98, 'shino', 'akari', 'rival'],
        [216, 65, 'kurogane', 'ren', 'crest'],
      ];
      function different(a, b, w, h, ox, oy, ex, ey, tolerance) {
        let n = 0;
        for (let y = Math.max(0, oy); y < Math.min(h, ey); y++) {
          for (let x = Math.max(0, ox); x < Math.min(w, ex); x++) {
            const j = (y*w+x)*4;
            if (Math.abs(a[j]-b[j])>tolerance || Math.abs(a[j+1]-b[j+1])>tolerance ||
                Math.abs(a[j+2]-b[j+2])>tolerance || Math.abs(a[j+3]-b[j+3])>tolerance) n++;
          }
        }
        return n;
      }
      const old = Math.random;
      Math.random = () => { throw Error('cabinet art touched gameplay RNG'); };
      try {
        return cases.map(([w,h,actor,opponent,story]) => {
          const cv = document.createElement('canvas');
          cv.width=w;cv.height=h;const c=cv.getContext('2d',{willReadFrequently:true});
          const opt = { w, h, actor, opponent, story, tier:'gold', beat:'story', progress:.51,
            motion:'cross', variant:w===330?'slot':'pachinko', gimmick:'rail-coupler', voice:'challenge' };
          const pixels=(beatElapsed, extra={})=>{
            if(!art.draw(c,{...opt, beatElapsed, ...extra}))throw Error('art draw failed for '+actor);
            return c.getImageData(0,0,w,h).data;
          };
          // Beat time is the only changing camera-independent input.
          const acting = different(pixels(24),pixels(157),w,h,2,7,Math.round(w*.47),h-2,7);
          // Late in the same action shot, above the caption, the arm load
          // changes while actor/camera/pose/gimmick stay the same.
          const rig = different(pixels(116),pixels(355),w,h,7,15,Math.round(w*.46),h-4,5);
          const reducedOpt={reduced:true};
          const reduced = different(pixels(24,reducedOpt),pixels(319,{...reducedOpt,progress:.91}),w,h,0,0,w,h,0);
          const still = different(pixels(24,{motion:'still'}),pixels(319,{motion:'still'}),w,h,0,0,w,h,0);
          return {actor,w,h,acting,rig,reduced,still};
        });
      } finally {Math.random=old;}
    });
    for (const item of metrics) {
      assert(item.acting>80, 'pose did not visibly change: '+JSON.stringify(item));
      assert(item.rig>15, 'settled pose did not continue to act: '+JSON.stringify(item));
      assert.equal(item.reduced,0,'reduced graphics must be pixel-identical');
      assert.equal(item.still,0,'motion still must be pixel-identical');
    }
    assert.deepEqual(errors, []);
    console.log('CABINET_CAST_MOTION_OK', JSON.stringify(metrics));
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode=1; });
