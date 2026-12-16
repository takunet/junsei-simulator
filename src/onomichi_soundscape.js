/* Onomichi • location foley. All PCM is generated here; see audio/CREDITS.md.
 * Nothing in this module creates or resumes an AudioContext, mutates a save,
 * draws from game RNG, or requests a network resource. */
(() => {
  'use strict';
  const RATE = 24000;
  const clamp = x => Math.min(1, Math.max(0, x));

  function location(sfx) {
    const el = id => document.getElementById(id);
    if (sfx.seated) return 'cabinet';
    if (!el('titleScreen')?.classList.contains('hidden')) return 'title';
    if (el('rpgEventModal')?.classList.contains('open') && el('wakeUpStartBtn')) return 'wake';
    if (!el('rpgSubView')?.classList.contains('open')) return 'street';
    // One rail view changes place without opening another panel.
    if (el('goParentsTrain')) return 'platform';
    if (el('railMessage')) return document.querySelector('.rail-room.at-station') ? 'arrival' : 'train';
    if (el('momDinnerBtn')) return 'family';
    if (el('castLine') || el('fishCast')) return 'quay';
    const title = el('subViewTitle')?.textContent || '';
    if (/アパート|坂の上の自宅/.test(title)) return 'home';
    if (/ゲームセンター/.test(title)) return 'arcade';
    if (/ハローズ/.test(title)) return 'market';
    if (/尾道パーラー/.test(title)) return 'parlor';
    if (/大学キャンパス|面接センター|交番|金融|黒薔薇/.test(title)) return 'inside';
    if (/競艇/.test(title)) return 'waterfront';
    return 'quiet'; // Diary, wardrobe, sports commentary, etc.
  }

  // Each sound is one buffer, including delayed reflections, heel/toe pairs
  // and rail joints. No per-event oscillator graphs or JS timer cascades.
  const recipes = {
    ferry(p) {
      for (const [hz, level] of [[164, .48], [206, .30], [330, .17], [495, .10]]) {
        p(0, 1.14, hz * .975, hz, level, .13, .50);
        p(.24, 1.23, hz, hz * .994, level * .16, .17, .52);
      }
    },
    bird(p) {
      p(0, .115, 2110, 3280, .7);
      p(.091, .042, 3280, 2430, .37);
      p(.185, .09, 2240, 2760, .50);
      p(.283, .055, 2760, 1920, .28);
    },
    cicada(p, n) {
      for (let i = 0; i < 46; i++) {
        const a = Math.sin(i * Math.PI / 46);
        p(i * .021, .022, 3560, 4050, .20 * a);
        n(i * .021, .03, 4600, .46 * a);
      }
    },
    cricket(p) {
      for (let i = 0; i < 4; i++) p(i * .054, .046, 3860, 3990, .53);
    },
    drop(p, n) {
      n(0, .04, 5400, .8);
      p(.002, .046, 880, 1720, .26);
    },
    thunder(p, n) {
      n(0, 1.78, 106, .76); n(.31, 1.49, 71, .43);
      p(.1, 1.6, 70, 38, .17, .20, .50);
    },
    stone(p, n) {
      n(0, .059, 1300, .65);
      p(0, .075, 166, 69, .33);
      n(.052, .097, 3140, .21);
      p(.059, .084, 105, 56, .19);
    },
    wood(p, n) {
      n(0, .095, 540, .46);
      p(0, .109, 137, 110, .37);
      p(.046, .112, 198, 184, .13);
      n(.056, .085, 1000, .23);
    },
    door(p, n) {
      n(0, .083, 2000, .6);
      p(.002, .073, 1209, 1032, .18);
      n(.03, .274, 690, .36);
      p(.045, .195, 396, 292, .104, .046);
      p(.232, .152, 129, 61, .52);
      n(.24, .087, 1510, .6);
    },
    crossing(p) {
      for (const [hz, level] of [[724,.36], [950,.32], [1840,.15], [3187,.08]]) {
        p(0, .34, hz, hz, level);
        p(.034, .38, hz, hz * .998, level * .23);
      }
    },
    rail(p, n) {
      for (const start of [0, .128]) {
        n(start, .07, 480, .67);
        p(start, .14, 143, 79, .5);
        p(start, .066, 1817, 1610, .13);
      }
    },
    steel(p, n) {
      for (const start of [0, .031, .092, .145, .161, .255, .39]) {
        const hz = 1500 + 610 * Math.sin(start * 179);
        p(start, .052, hz, hz, .3);
        p(start, .046, hz * 1.67, hz * 1.67, .17);
        n(start, .022, 4570, .5);
      }
    },
    attract(p) {
      [440, 659, 880, 1109].forEach((hz, i) => {
        p(i * .078, .24, hz, hz, .4);
        p(i * .078, .125, 2 * hz, 2 * hz, .12);
      });
    },
    pa(p) {
      [523, 659, 587, 392].forEach((hz, i) => {
        p(i * .21, .52, hz, hz, .42);
        p(i * .21, .37, hz * 2.01, hz * 2.01, .12);
      });
    }
  };

  function renderCue(ctx, id, random) {
    const parts = [];
    const add = noise => (at, duration, a, b, gain, rise = .005, tail = .26) =>
      parts.push({ at, duration, a, b, gain, rise, tail, noise });
    const burst = add(true);
    recipes[id](add(false), (at, duration, hz, gain) => burst(at, duration, hz, hz, gain, .002));
    const end = Math.max(...parts.map(p => p.at + p.duration));
    // Low-pitched horns and bells need fewer samples. Keep the high
    // frequencies of insects, stone and small metal contacts at 24 kHz.
    const rate = ['ferry', 'pa', 'crossing', 'attract', 'thunder'].includes(id) ? 12000 : RATE;
    const buffer = ctx.createBuffer(1, Math.ceil(rate * end), rate);
    const pcm = buffer.getChannelData(0);
    for (const { at, duration, a, b, gain, rise, tail, noise } of parts) {
      const start = Math.floor(at * rate), length = Math.floor(duration * rate);
      const k = 2 * Math.PI / rate, damp = 1 - Math.exp(-a * k);
      const slope = (b - a) * .5 * k / length, drop = Math.exp(-1 / (length * tail));
      const attack = 1 / (rate * rise), release = 1 / (rate * .012);
      let value = 0, volume = gain;
      for (let i = 0; i < length; i++) {
        if (noise) value += (random() * 2 - 1 - value) * damp;
        else value = Math.sin(i * (a * k + slope * i));
        pcm[start + i] += value * volume * Math.min(1, i * attack, (length - i) * release);
        volume *= drop;
      }
    }
    return buffer;
  }

  function install(core) {
    const sfx = core.sfx;
    let ctx, mix, wind, timer, entered, scene = null, inactive = false, unlocked = false;
    let prevX, prevZ, stride, foot, publicAddress;
    const buffers = new Map(), beds = new Map(), voices = new Set(), next = new Map();
    let seed = 0x7359405;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    function enabled() {
      return unlocked && !inactive && !document.hidden && sfx.canPlay() && core.getSave()?.settings?.ambience;
    }

    function voice(id, buffer, loop) {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      const pan = ctx.createStereoPanner?.();
      const filter = loop ? ctx.createBiquadFilter() : null;
      src.buffer = buffer;
      src.loop = loop;
      src.connect(filter || gain);
      if (filter) {
        filter.type = 'bandpass';
        filter.Q.value = .72;
        filter.connect(gain);
      }
      gain.connect(pan || mix);
      if (pan) pan.connect(mix);
      const v = {id, src, gain, pan, filter};
      const release = () => {
        src.onended = null;
        src.disconnect();
        filter?.disconnect();
        gain.disconnect();
        pan?.disconnect();
        voices.delete(v);
      };
      v.drop = () => { src.stop(); release(); };
      src.onended = release;
      voices.add(v);
      return v;
    }

    function cue(id, level, pan = 0, after = 0, pitch = 1) {
      if (voices.size >= 16) return;
      if (!buffers.has(id)) buffers.set(id, renderCue(ctx, id, random));
      const v = voice(id, buffers.get(id), false);
      v.gain.gain.value = level;
      if (v.pan) v.pan.pan.value = pan;
      v.src.playbackRate.value = pitch;
      v.src.start(ctx.currentTime + after);
    }

    // Beds share a single noise buffer and vary independently in pitch,
    // position, envelope and colour. A receding layer is explicitly retired.
    function bed(id, hz, level, pan = 0) {
      if (level < .001) return;
      const t = ctx.currentTime;
      if (!beds.has(id)) {
        if (!wind) {
          wind = ctx.createBuffer(1, RATE * 3, RATE);
          const pcm = wind.getChannelData(0);
          for (let i = 0; i < pcm.length; i++) pcm[i] = random() * 2 - 1;
        }
        const v = voice(id, wind, true);
        v.gain.gain.value = 0;
        v.filter.frequency.value = hz;
        v.src.playbackRate.value = .92 + random() * .16;
        v.src.start(t, random() * wind.duration);
        beds.set(id, v);
      }
      const v = beds.get(id);
      v.used = true;
      v.filter.frequency.setTargetAtTime(hz, t, .11);
      v.gain.gain.setTargetAtTime(level, t, .12);
      if (v.pan) v.pan.pan.setTargetAtTime(pan, t, .11);
    }

    // Never request a cloud voice or fall back to a non-Japanese voice.
    // No local voice? The original four-note aisle chime still plays offline.
    function announce() {
      const synth = window.speechSynthesis;
      if (!synth || synth.speaking || synth.pending || !sfx.announcer?.isEnabled()) return;
      const local = synth.getVoices?.().find(v => v.localService && /^ja(-|$)/i.test(v.lang));
      if (!local || !window.SpeechSynthesisUtterance) return;
      const phrase = new SpeechSynthesisUtterance('いらっしゃいませ。本日も、ご来店ありがとうございます。');
      phrase.lang = local.lang;
      phrase.voice = local;
      phrase.volume = .25;
      phrase.rate = .94;
      phrase.onend = phrase.onerror = () => { if (publicAddress === phrase) publicAddress = null; };
      publicAddress = phrase;
      try { synth.speak(phrase); } catch (_) { publicAddress = null; }
    }
    function stopPA() {
      if (publicAddress) {
        publicAddress = null;
        window.speechSynthesis?.cancel();
      }
    }

    function enter(place, t) {
      stopPA();
      const prev = scene;
      scene = place;
      entered = t;
      next.clear();
      prevX = prevZ = null;
      stride = 0;
      foot = 1;
      // Discard scheduled sounds (rail joints, birds, footsteps) of the old room.
      for (const v of voices) {
        if (v.filter || v.fading) continue;
        v.gain.gain.setTargetAtTime(0, t, .025);
        v.src.stop(t + .12);
        v.fading = true;
      }
      const indoor = p => ['home', 'family', 'arcade', 'market', 'parlor', 'inside'].includes(p);
      if (prev && prev !== 'wake' && prev !== 'title' && prev !== 'cabinet' &&
          place !== 'title' && place !== 'cabinet' && (indoor(prev) || indoor(place))) {
        cue('door', .082, .18, 0, indoor(place) ? 1.04 : .88);
        const step = indoor(place) ? 'wood' : 'stone';
        cue(step, .057, -.12, .31);
        cue(step, .044, .12, .63, .945);
      }
      if (place === 'wake') cue('ferry', .064, -.38);
      if (place === 'market') cue('pa', .036, -.17, .4);
    }

    // Schedule from audio time, not render frames. On a slow device skip
    // missed events rather than replaying a backlog when the browser wakes.
    function due(key, first, every, jitter = 0) {
      const t = ctx.currentTime;
      if (t < (next.get(key) ?? entered + first)) return false;
      next.set(key, t + every + random() * jitter);
      return true;
    }

    function street(state) {
      if (!state) return;
      const {junX:x, junZ:z, cars, camYaw:yaw = 0, walking} = state;
      const pan = (dx, dz) => Math.max(-.87, Math.min(.87, (dx * Math.cos(yaw) + dz * Math.sin(yaw)) / 6));
      // Actual distance, not a key-down timer: walls, short taps and menus
      // should never produce an endless walk. Warp snaps are not footsteps.
      if (prevX !== null && walking) {
        const advance = Math.hypot(x - prevX, z - prevZ);
        if (advance < 3) stride += advance;
        if (stride >= 2.7) {
          foot *= -1;
          cue('stone', .098, foot * .14, 0, .97 + foot * .05 + random() * .04);
          stride %= 2.7;
        }
      } else stride = 0;
      prevX = x; prevZ = z;
      let near = 0, direction = 0;
      for (const car of cars || []) {
        const dx = (car.axis === 'x' ? car.pos : car.lane) - x;
        const dz = (car.axis === 'z' ? car.pos : car.lane) - z;
        const distance = Math.hypot(dx, dz);
        const presence = clamp(1 - distance / 8) ** 2;
        if (presence > near) { near = presence; direction = pan(dx, dz); }
      }
      bed('traffic', 285 + near * 725, .008 + near * .071, direction);
      const train = state.trainX ?? (state.time * 4.5 % 55 - 28);
      const dx = train - 2.15 - x, dz = -13.65 - z;
      const passing = clamp(1 - Math.hypot(dx, dz) / 14);
      if (passing > 0) {
        bed('motor', 224 + 200 * passing, passing * .121, pan(dx, dz));
        if (due('rail', .1, .43)) cue('rail', .091 * passing, pan(dx, dz));
        if (train < 5 && z < -6 && due('crossing', .3, .43)) cue('crossing', .023, pan(-x, dz));
      }
    }

    function tick() {
      if (!enabled()) { stop(); return; }
      const t = ctx.currentTime, place = location(sfx);
      if (scene !== place) enter(place, t);
      const s = core.getSave(), slot = s.rpg?.timeSlot || 0;
      const calendar = window.__JUN_PORT?.calendar?.(s.day);
      const rain = calendar?.weather === '雨';
      const weatherKey=core.mode==='free'?calendar?.weatherKey:null;
      const rainLevel=weatherKey==='drizzle'?.48:weatherKey==='thunder'?1.24:1;
      const family = place === 'family';
      const flat = place === 'home' || place === 'wake';
      const outside = ['street', 'platform', 'arrival', 'quay', 'waterfront', 'title'].includes(place);
      const state = window.__JUN_3D?.getTownState?.();
      let coast = 0;
      if (place === 'street') coast = clamp((-(state?.junZ ?? 0) - 1) / 9);
      else if (place === 'quay' || place === 'waterfront') coast = 1;
      else if (place === 'platform' || place === 'title') coast = .57;
      else if (flat) coast = .18;
      for (const v of beds.values()) v.used = false;
      if (coast > 0) {
        const wave = .47 + .28 * Math.sin(t * .91) + .21 * Math.sin(t * 1.83);
        bed('water', 300 + 210 * wave, coast * (.035 + .14 * wave), -.3);
        bed('spray', 1700 + wave * 630, coast * wave ** 2 * .042, .44);
        if (slot < 3 && due('horn', flat ? 11 : 3.4, 26, 18)) cue('ferry', coast * .055, -.48);
      }
      if (outside || flat || family) {
        const room = !outside;
        bed('air', room ? 174 : 314, room ? .025 : .036 + .01 * Math.sin(t * .52));
        if (rain) {
          bed('rain', room ? 685 : 2230, (room ? .036 : .064)*rainLevel, .18);
          if (due('drop', .15, .14, .52)) cue('drop', (room ? .011 : .026)*rainLevel, random() - .5, 0, .65 + random());
          if(weatherKey==='thunder'&&due('thunder',6,12,14)) {
            const mild=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || s.settings?.flashLevel==='mild';
            cue('thunder',(room||mild)?.022:.053,-.28);
          }
        } else if (slot >= 3 && calendar?.season !== '冬') {
          if (due('cricket', 1.4, .84, 2.9)) cue('cricket', room ? .002 : .009, random() - .5, 0, .92 + random() * .1);
        } else if (slot < 3) {
          if (calendar?.season === '夏' && due('cicada', 1.9, 1.2, 2.5)) cue('cicada', room ? .004 : .017, .55);
          if (due('bird', 1.2, slot ? 6 : 3, 6)) cue('bird', room ? .009 : .026, random() * 1.5 - .75, 0, .83 + random() * .26);
        }
      }
      if (place === 'street') street(state);
      else if (place === 'train') {
        bed('motor', 217, .135);
        bed('wheels', 1080, .034, .3);
        if (due('rail', .15, .465)) cue('rail', .105, -.27, 0, .82 + random() * .05);
      } else if (place === 'platform' && due('crossing', .69, .43)) {
        if (t - entered < 2.8) cue('crossing', .015, -.53);
      } else if (place === 'arcade' || place === 'parlor' || place === 'cabinet') {
        const arcade = place === 'arcade', seated = place === 'cabinet';
        bed('floor', arcade ? 484 : 1120, seated ? .022 : .045, -.13);
        if (due('steel', 1, arcade ? 4 : 1.1, 2)) cue('steel', seated ? .015 : .036, random() - .5);
        if (arcade && due('attract', 2.4, 8, 6)) cue('attract', .024, .42);
      } else if (place === 'market' || place === 'inside') {
        bed('fan', 177, .037);
        if (place === 'market' && due('pa', 1.68, Infinity)) announce();
      }
      for (const [key, v] of beds) {
        if (v.used) continue;
        v.gain.gain.setTargetAtTime(0, t, .085);
        v.src.stop(t + .36);
        beds.delete(key);
      }
    }

    function stop() {
      stopPA();
      if (timer) clearInterval(timer);
      timer = null;
      scene = null;
      for (const v of voices) v.drop();
      beds.clear();
    }

    function sync() {
      if (!sfx.ctx) return;
      if (!ctx) {
        ctx = sfx.ctx;
        mix = sfx.ambienceGain = ctx.createGain();
        mix.connect(sfx.compressor);
        ctx.addEventListener('statechange', sync);
      }
      if (!enabled()) { stop(); return; }
      if (timer) return;
      timer = setInterval(tick, 90);
      tick();
    }

    // Programmatic navigation and save restoration are not user gestures.
    const inputs = ['pointerdown', 'keydown', 'click'];
    function unlock(event) {
      if (!event.isTrusted) return;
      unlocked = true;
      for (const type of inputs) window.removeEventListener(type, unlock, true);
      sync();
    }
    for (const type of inputs) window.addEventListener(type, unlock, true);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pagehide', () => { inactive = true; stop(); });
    window.addEventListener('pageshow', () => { inactive = false; sync(); });
    // The base engine otherwise starts a constant parlor loop even at home.
    sfx.startParlorAmbience = sync;
    return Object.freeze({
      sync,
      status: () => ({
        scene, active: !!timer, voices: voices.size, beds: [...beds.keys()],
        playing: [...voices].map(v => v.id),
        cues: [...buffers.keys()], bytes: 4 * ((wind?.length || 0) +
          [...buffers.values()].reduce((n, b) => n + b.length, 0))
      })
    });
  }

  window.__JUN_COAST_AUDIO = {install};
})();
