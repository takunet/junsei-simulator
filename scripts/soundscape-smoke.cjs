// Chromium, isolated save and audio graph. Reads actual audio frames before
// the master bus, so this also works with headless Chromium's muted device.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch();
  try {
    const width = Number(process.env.WIDTH || 360);
    const page = await browser.newPage({viewport: {width, height: 800}, hasTouch: true});
    page.setDefaultTimeout(60000);
    // Inspect real Web Audio starts, not just a requested scene name. Location
    // music is one long loop; the procedural beds and SE are shorter buffers.
    await page.addInitScript(() => {
      const playing = new Set();
      const ids = new WeakMap();
      const trace = window.roomMusic = {
        identify: (buffer, track) => ids.set(buffer, track),
        playingTracks: () => [...playing].map(source => ids.get(source.buffer)),
        count: () => playing.size, peak: 0
      };
      const prototype = AudioBufferSourceNode.prototype;
      const start = prototype.start, stop = prototype.stop;
      prototype.start = function (...args) {
        const result = start.apply(this, args);
        if (this.loop && this.buffer?.duration >= 10) {
          playing.add(this);
          trace.peak = Math.max(trace.peak, playing.size);
          this.addEventListener('ended', () => playing.delete(this), { once: true });
        }
        return result;
      };
      prototype.stop = function (...args) {
        const result = stop.apply(this, args);
        playing.delete(this);
        return result;
      };
    });
    const roomMusic = count => page.waitForFunction(n => window.roomMusic.count() === n, count);

    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    if (!process.argv[2]) {
      await page.context().setOffline(true);
      await page.route('http://localhost/', route => route.fulfill({
        path: require.resolve('../index.html'), contentType: 'text/html'
      }));
    }
    const tap = id => page.tap('#' + id);
    const status = () => page.evaluate(() => window.__JUN_CORE.sfx.soundscape.status());
    const wait = (scene, layer, cue) => page.waitForFunction(([scene, layer, cue]) => {
      const audio = window.__JUN_CORE.sfx.soundscape.status();
      return audio.scene === scene && (!layer || audio.beds.includes(layer)) &&
        (!cue || audio.cues.includes(cue));
    }, [scene, layer, cue], {polling: 55});
    const quiet = async () => {
      const s = await status();
      assert.equal(s.active, false);
      assert.equal(s.voices, 0);
      assert.deepEqual(s.beds, []);
      await page.waitForFunction(() => window.ambientRms() === 0);
    };

    await page.goto(process.argv[2] || 'http://localhost/');
    await page.evaluate(() => {
      const audio = window.__JUN_CORE.sfx, decode = audio.decodeCabinet;
      audio.decodeCabinet = async function (track) {
        const buffer = await decode.call(this, track);
        window.roomMusic.identify(buffer, track);
        return buffer;
      };
    });
    assert.equal(await page.evaluate(() => window.__JUN_CORE.sfx.ctx), null);
    assert.equal((await status()).active, false);
    await tap('titleNewGameBtn');
    await wait('wake', 'air', 'ferry');
    await tap('wakeUpStartBtn');
    await wait('home', 'air');
    await roomMusic(1);
    await page.evaluate(() => {
      const sfx = window.__JUN_CORE.sfx;
      const analyser = sfx.ctx.createAnalyser();
      sfx.ambienceGain.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      window.ambientRms = () => {
        analyser.getFloatTimeDomainData(samples);
        return Math.hypot(...samples) / Math.sqrt(samples.length);
      };
    });
    await tap('homeQuay');
    await wait('quay', 'water', 'door');
    await page.waitForFunction(() => window.ambientRms() > .001);
    assert(!(await status()).beds.includes('floor'));
    await tap('stationRail');
    await wait('platform', 'air', 'crossing');
    await tap('goParentsTrain');
    await wait('train', 'wheels', 'rail');
    await tap('skipRail');
    await wait('family', 'air', 'wood');
    await roomMusic(1);
    assert(!(await status()).beds.includes('wheels'));
    await tap('subViewBackBtn');
    await wait('street', 'traffic', 'stone');

    // Use the real calendar when the life module is present. No save writes:
    // only change the in-memory date for this isolated weather fixture.
    if (await page.evaluate(() => !!window.__JUN_PORT?.calendar)) {
      const day = await page.evaluate(() => {
        const save = window.__JUN_CORE.getSave(), old = save.day;
        save.day = Array.from({length: 60}, (_, i) => i + 1).find(n =>
          window.__JUN_PORT.calendar(n).weather === '雨');
        return old;
      });
      await wait('street', 'rain', 'drop');
      await page.evaluate(day => { window.__JUN_CORE.getSave().day = day; }, day);
      await page.waitForFunction(() => !window.__JUN_CORE.sfx.soundscape.status().beds.includes('rain'));
    }
    await tap('rpgSoundBtn');
    await quiet();
    await tap('rpgSoundBtn');
    await wait('street', 'traffic');
    await tap('navWarpBtn');
    await tap('navSaveBtn');
    await tap('cfgAmbBtn');
    await quiet();
    await tap('cfgBgmBtn');
    await tap('cfgAmbBtn');
    await wait('street', 'traffic');
    assert.equal(await page.evaluate(() => window.__JUN_CORE.getSave().settings.bgm), false);
    await page.waitForFunction(() => window.ambientRms() > .001);
    await tap('cfgBgmBtn');
    await tap('drawerCloseBtn');
    await page.evaluate(() => window.__JUN_CORE.sfx.setBlackoutMute(true));
    await quiet();
    await page.evaluate(() => window.__JUN_CORE.sfx.setBlackoutMute(false));
    await wait('street', 'traffic');
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    await quiet();
    await page.evaluate(() => dispatchEvent(new Event('pageshow')));
    await wait('street', 'traffic');

    for (const [id, scene, layer, cue, track] of [
      ['locHalows', 'market', 'fan', 'pa', 'M44'],
      ['locCenter', 'arcade', 'floor', 'attract', 'M41'],
      ['locPachinko', 'parlor', 'floor', 'steel', 'M46']
    ]) {
      await tap('navWarpBtn');
      await tap(id);
      await wait(scene, layer, cue);
      await roomMusic(1);
      assert.deepEqual(await page.evaluate(() => window.roomMusic.playingTracks()), [track]);
      assert(!(await status()).beds.includes('traffic'));
      await tap('subViewBackBtn');
      await wait('street', 'traffic');
      await roomMusic(0);
    }
    assert.equal(await page.evaluate(() => window.roomMusic.peak), 1);
    const stats = await status();
    assert(stats.bytes < 1.5 * 1024 * 1024, 'oversized ambient buffer cache');
    assert.deepEqual(errors, []);
    console.log('SOUNDSCAPE_OK', width, stats);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
