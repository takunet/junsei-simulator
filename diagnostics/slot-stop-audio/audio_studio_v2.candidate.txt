/* =========================================================
   JUNCHAN AAA STUDIO AUDIO ENGINE v2 (100% Self-Contained Single-File)
   - Mastering Chain: Multi-band Presence EQ + Stereo Delay + Lush Reverb + Compressor
   - Procedural percussion and cached 24 kHz cabinet cues (Punchy Kick, Crisp Snare,
     Metallic Hi-Hat, Crash Cymbal, Real Coin Clink, Brass Stabs, FM Electric Piano)
   - 8 Scene-Adaptive Multi-Track BGMs (Title/Town Day, Neon Night City-Pop,
     Halows Mario-Upbeat + Fever, Racing G1 Sprint, Casino Jazz, DopaRoyale March,
     Collector Horror Drone, Slot AT God Choir)
   - Authentic Piercing Pachinko "LEFT SHOOT!" Right-Lane Alarm Buzzer!
========================================================= */
(() => {
  'use strict';

  const upgradedEngines = new WeakSet();

  function upgradeStudioAudio() {
    const core = window.__JUN_CORE;
    if (!core || !core.sfx) return;
    const sfx = core.sfx;
    if (upgradedEngines.has(sfx)) return;
    upgradedEngines.add(sfx);

    let v2Ready = false;
    let musicBus = null;
    let sceneBus = null;
    let fxBus = null;
    let delayNode = null;
    let delayFb = null;
    let noiseBuf = null;
    let sceneTimer = null;
    let currentScene = 'none';
    let sceneStep = 0;
    let pendingScene = 'none';
    let sceneRoute = null;
    let sceneSource = null;
    let roomBuffer = null;
    let writingScore = null;
    let musicEnabled = false;
    sfx.soundscape = window.__JUN_COAST_AUDIO?.install(core);
    // Even variable percussion must not move the game's random sequence.
    let noiseSeed = 0x2d70fa91;
    function studioRandom() {
      noiseSeed = (Math.imul(noiseSeed, 1664525) + 1013904223) >>> 0;
      return noiseSeed / 4294967296;
    }

    function ensureV2() {
      sfx.init();
      if (!sfx.ctx) return false;
      if (v2Ready) return true;
      const ctx = sfx.ctx;

      // Dedicated Music & FX buses feeding into the mastered compressor/reverb
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.44;
      sceneBus = ctx.createGain();
      sceneBus.gain.value = 0.44;
      sceneBus.connect(sfx.master);

      // Warm stereo ping-pong-like echo for lead synths & brass
      delayNode = ctx.createDelay(0.6);
      delayNode.delayTime.value = 0.24;
      delayFb = ctx.createGain();
      delayFb.gain.value = 0.26;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 3200;
      delayNode.connect(delayFilter);
      delayFilter.connect(delayFb);
      delayFb.connect(delayNode);
      delayFilter.connect(sfx.master);

      // Presence shelf EQ on musicBus so chords & melody sound rich and crisp
      const hiShelf = ctx.createBiquadFilter();
      hiShelf.type = 'highshelf';
      hiShelf.frequency.value = 4200;
      hiShelf.gain.value = 3.5;

      const lowBoost = ctx.createBiquadFilter();
      lowBoost.type = 'lowshelf';
      lowBoost.frequency.value = 140;
      lowBoost.gain.value = 4.2;

      musicBus.connect(lowBoost);
      lowBoost.connect(hiShelf);
      hiShelf.connect(sfx.master);
      if (sfx.reverbSend) {
        const revTap = ctx.createGain();
        revTap.gain.value = 0.24;
        hiShelf.connect(revTap);
        revTap.connect(sfx.reverbSend);
      }

      fxBus = ctx.createGain();
      fxBus.gain.value = 0.92;
      fxBus.connect(sfx.master);

      // Pre-build 2-second crisp white/pink noise buffer for realistic percussion & sprays
      const len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = studioRandom() * 2 - 1;

      v2Ready = true;
      return true;
    }

    function midiToHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

    // Cabinet foley: synthesise each short phrase once, then play one buffer
    // per event. No sample downloads, setTimeout chains or game RNG draws.
    // Strike = [delay (ms), material, Hz, peak]; tune the steel inharmonics
    // independently of the softer, pitched glass used for feature cues.
    const cabinetCues = new Map([
      ['pin',     [24,  [0, 'steel', 1870, .042]]],
      ['launch',  [55,  [0, 'body', 340, .035], [11, 'steel', 2070, .034]]],
      ['raiko-launch', [55, [0, 'ram', 294, .045], [3, 'rail', 1710, .026], [15, 'rail', 2350, .017]]],
      ['raiko-pin-soft', [24, [0, 'rail', 2370, .028], [2, 'socket', 1417, .012]]],
      ['raiko-pin-hard', [24, [0, 'rail', 2290, .044], [2, 'socket', 1289, .023], [10, 'rail', 1930, .011]]],
      ['raiko-pocket', [80, [0, 'rail', 1510, .063], [8, 'socket', 680, .032], [23, 'rail', 1870, .029]]],
      ['cascade', [330, ...Array.from({ length: 12 }, (_, i) =>
        [i * 32 + (i * 7 % 11), 'steel', 1060 + (i * 281 % 940), .067])]],
      ['drop',    [60,  [0, 'body', 306, .097], [23, 'steel', 1380, .069]]],
      ['collect', [80,  [0, 'steel', 1250, .088], [33, 'steel', 1640, .055]]],
      ['checker', [100, [0, 'glass', 659, .090], [64, 'glass', 988, .080]]],
      ['tower',   [400, [0, 'body', 147, .095], [24, 'glass', 392, .11],
                        [108, 'glass', 494, .094], [192, 'glass', 587, .09], [276, 'glass', 784, .11]]],
      ['fever',   [450, [0, 'glass', 784, .10], [78, 'glass', 1047, .09],
                        [187, 'glass', 988, .09], [239, 'glass', 1319, .095]]],
      ['chain',   [160, [0, 'glass', 587, .09], [52, 'steel', 1160, .064], [98, 'glass', 880, .089]]],
      ['bonus',   [240, [0, 'body', 220, .08], [16, 'glass', 523, .09],
                        [95, 'glass', 659, .105], [170, 'steel', 1640, .076]]],
      ['jackpot', [800, [0, 'body', 147, .13], [0, 'glass', 392, .13],
                        [92, 'glass', 587, .12], [184, 'glass', 784, .11], [276, 'glass', 988, .10],
                        [416, 'glass', 1175, .12], [416, 'glass', 587, .085], [468, 'steel', 1720, .06],
                        [530, 'steel', 1580, .055], [608, 'steel', 1460, .05]]]
    ]);
    const materials = {
      body:  { decay: .015, attack: .0016, modes: [[1, .65], [1.48, .22], [3.21, .13]] },
      steel: { decay: .019, attack: .0007, modes: [[1, .52], [1.63, .27], [2.58, .15], [3.73, .06]] },
      glass: { decay: .055, attack: .0035, modes: [[1, .70], [2, .19], [3.02, .11]] },
      ram: { decay: .012, attack: .0009, modes: [[1, .55], [1.54, .26], [3.6, .15], [6.13, .04]] },
      rail: { decay: .011, attack: .0003, modes: [[1, .41], [1.414, .29], [2.31, .20], [3.04, .10]] },
      socket: { decay: .021, attack: .0012, modes: [[1, .66], [1.91, .19], [2.92, .10], [4.4, .05]] }
    };
    const cueBuffers = new Map();
    const lastCue = new Map();
    const cabinetVoices = new Set();
    let variation = 0;

    function makeCabinetBuffer(strikes) {
      const rate = 24000;
      const end = Math.max(...strikes.map(([ms, mat]) => ms / 1000 + materials[mat].decay * 7));
      const buffer = sfx.ctx.createBuffer(1, Math.ceil(rate * end), rate);
      const pcm = buffer.getChannelData(0);
      for (const [ms, mat, hz, peak] of strikes) {
        const { decay, attack, modes } = materials[mat];
        const offset = Math.round(ms * rate / 1000);
        const count = Math.min(pcm.length - offset, Math.floor(decay * 7 * rate));
        for (let i = 0; i < count; i++) {
          const t = i / rate;
          const phase = 2 * Math.PI * hz * t;
          let x = 0;
          for (const [ratio, weight] of modes) x += weight * Math.sin(phase * ratio);
          pcm[offset + i] += peak * x * Math.min(1, t / attack) * Math.exp(-t / decay);
        }
      }
      return buffer;
    }

    function silenceCabinet() {
      for (const src of cabinetVoices) {
        src.onended = null;
        src.stop();
        src.disconnect();
      }
      cabinetVoices.clear();
      lastCue.clear();
    }

    function cabinetCue(event, voice = event) {
      const cue = cabinetCues.get(voice);
      if (!cue || !sfx.canPlay()) return;
      const ctx = sfx.ctx;
      const now = ctx.currentTime;
      if (now - (lastCue.get(event) ?? -Infinity) < cue[0] / 1000) return;
      // A burst from the tray must leave room for the feature melody.
      const impact = ['pin', 'launch', 'collect', 'drop', 'raiko-pocket'].includes(event);
      const limit = impact ? 6 : event === 'jackpot' ? 10 : 9;
      if (cabinetVoices.size >= limit) return;
      lastCue.set(event, now);
      if (event === 'jackpot' && sfx.playCustomSlot('jackpotSe', false, .85)) return;
      if (!cueBuffers.has(voice)) cueBuffers.set(voice, makeCabinetBuffer(cue.slice(1)));
      const src = ctx.createBufferSource();
      src.buffer = cueBuffers.get(voice);
      // Soft and hard pins use the same event limiter and the existing variation
      // cursor. The extra pocket voice does not shift other sounds' variation.
      if (impact && event !== 'raiko-pocket') src.playbackRate.value = [1, .978, 1.029, .989, 1.012][variation++ % 5];
      src.connect(sfx.compressor);
      cabinetVoices.add(src);
      src.onended = () => { cabinetVoices.delete(src); src.disconnect(); };
      src.start();
    }

    // Slot STOP is a separate, dry, short mechanical recording. The two CC0
    // samples are already bundled and decoded by the original audio engine.
    // Mix once per reel/context, never allocate a new timer or music layer.
    const slotStopVoices=new Set();
    let slotStopBank=null;
    function discardSlotStop(src){
      slotStopVoices.delete(src);src.onended=null;
      try{src.stop();}catch(_){}
      try{src.disconnect();}catch(_){}
    }
    function silenceSlotStops(){
      for(const src of slotStopVoices)discardSlotStop(src);
    }
    function slotSamplePart(buffer){
      if(!buffer||!buffer.length||!buffer.numberOfChannels||!(buffer.sampleRate>0))return null;
      const channels=Array.from({length:Math.min(2,buffer.numberOfChannels)},(_,i)=>buffer.getChannelData(i));
      const limit=Math.min(buffer.length,Math.ceil(buffer.sampleRate*.20));
      let peak=0;
      for(let i=0;i<limit;i++)for(const data of channels)peak=Math.max(peak,Math.abs(data[i]));
      if(peak<.001)return null;
      let onset=0;
      for(;onset<limit;onset++)if(channels.some(data=>Math.abs(data[onset])>=peak*.10))break;
      const start=Math.max(0,onset-Math.round(buffer.sampleRate*.002));
      return {channels,start,rate:buffer.sampleRate,length:buffer.length};
    }
    function slotStopBuffer(i){
      const ctx=sfx.ctx,click=sfx.samples?.S100,metal=sfx.samples?.clink2;
      if(!slotStopBank||slotStopBank.ctx!==ctx||slotStopBank.click!==click||slotStopBank.metal!==metal){
        slotStopBank={ctx,click,metal,parts:[slotSamplePart(click),slotSamplePart(metal)],buffers:new Map()};
      }
      const bank=slotStopBank;
      if(bank.buffers.has(i))return bank.buffers.get(i);
      // A decode can still be pending on the first play. Reuse our existing
      // original drop foley until a bundled recording has become available.
      if(!bank.parts.some(Boolean)){
        if(!cueBuffers.has('drop'))cueBuffers.set('drop',makeCabinetBuffer(cabinetCues.get('drop').slice(1)));
        return cueBuffers.get('drop');
      }
      const rate=24000,len=Math.round(rate*.155);
      const buffer=ctx.createBuffer(1,len,rate),out=buffer.getChannelData(0);
      const mix=(part,delay,ratio,gain)=>{
        if(!part)return;
        const first=Math.round(delay*rate);
        for(let k=first;k<len;k++){
          const pos=part.start+(k-first)*part.rate/rate*ratio,at=Math.floor(pos);
          if(at+1>=part.length)break;
          const f=pos-at;
          let v=0;
          for(const data of part.channels)v+=data[at]*(1-f)+data[at+1]*f;
          const tail=Math.min(1,(len-k)/Math.round(rate*.020));
          out[k]+=gain*v/part.channels.length*tail;
        }
      };
      mix(bank.parts[0],0,[.985,1,1.015][i],.28);
      mix(bank.parts[1],.006,[.94,1,1.06][i],.20);
      for(let k=0;k<len;k++)out[k]=Math.max(-.48,Math.min(.48,out[k]));
      bank.buffers.set(i,buffer);return buffer;
    }
    sfx.stopSlotStopFoley=silenceSlotStops;
    sfx.slotStopFoley=function(i){
      const index=Number.isFinite(i)?((Math.floor(i)%3)+3)%3:0;
      // The original silent branch consumes exactly the same 22 ms noise
      // buffer RNG as a normal stop. Never add another draw or play its tone.
      sfx.reelStop(index,false);
      if(document.hidden||!sfx.canPlay())return;
      const buffer=slotStopBuffer(index),ctx=sfx.ctx;
      while(slotStopVoices.size>=3)discardSlotStop(slotStopVoices.values().next().value);
      const src=ctx.createBufferSource();src.buffer=buffer;src.connect(sfx.compressor);
      slotStopVoices.add(src);
      src.onended=()=>{slotStopVoices.delete(src);try{src.disconnect();}catch(_){}};
      try{src.start(ctx.currentTime);}catch(_){discardSlotStop(src);}
    };

    const pachiCascadeTimers = new Set();
    sfx.stopPachinkoFoley = function () {
      silenceCabinet();
      for (const timer of pachiCascadeTimers) clearTimeout(timer);
      pachiCascadeTimers.clear();
    };
    const seatedRaiko = () => sfx.seated && core.isRaikoSisterNumber?.();
    sfx.arcadeCue = event => cabinetCue(event);
    sfx.nailClink = impact => cabinetCue('pin',
      Number.isFinite(impact) && seatedRaiko() ? (impact >= 210 ? 'raiko-pin-hard' : 'raiko-pin-soft') : 'pin');
    sfx.shoot = () => cabinetCue('launch', seatedRaiko() ? 'raiko-launch' : 'launch');
    sfx.raikoStartFoley = () => {
      if (!seatedRaiko()) return false;
      if (!document.hidden) cabinetCue('raiko-pocket');
      // A skipped strike (e.g. muted or in a close burst) must not play a second cue.
      return true;
    };
    sfx.ballCascade = () => cabinetCue('cascade');

    // Both blackout transitions and the cabinet's sound toggle sync ambience.
    const syncAmbienceGain = sfx.syncAmbienceGain.bind(sfx);
    sfx.syncAmbienceGain = function () {
      if (sfx.soundscape) sfx.soundscape.sync();
      else syncAmbienceGain();
      const settings = core.getSave()?.settings;
      if (!settings?.sound || sfx.mutedForBlackout) { silenceCabinet(); silenceSlotStops(); }
      const wasEnabled = musicEnabled;
      musicEnabled = !!(settings?.sound && settings.bgm && !sfx.mutedForBlackout);
      if (!musicEnabled) pauseScore();
      else if (!wasEnabled && pendingScene !== 'none' && !sfx.seated) {
        // Do not recurse through init() while it is installing the graph.
        queueMicrotask(() => {
          if (musicEnabled && currentScene === 'none' && !sfx.seated) sfx.playSceneBgm(pendingScene);
        });
      }
    };

    // ===== RICH STUDIO INSTRUMENTS =====
    function playKick(t, vol = 0.55) {
      const ctx = sfx.ctx;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(158, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.085);
      o.frequency.exponentialRampToValueAtTime(28, t + 0.19);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
      o.connect(g); g.connect(writingScore?.dry || musicBus);
      o.start(t); o.stop(t + 0.22);
      // Punch transient click
      const c = ctx.createOscillator(), cg = ctx.createGain();
      c.type = 'triangle'; c.frequency.setValueAtTime(980, t); c.frequency.exponentialRampToValueAtTime(140, t + 0.018);
      cg.gain.setValueAtTime(vol * 0.42, t); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
      c.connect(cg); cg.connect(writingScore?.dry || musicBus); c.start(t); c.stop(t + 0.022);
    }

    function playSnare(t, vol = 0.34, brush = false) {
      const ctx = sfx.ctx;
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = brush ? 3800 : 2100; bp.Q.value = brush ? 0.8 : 1.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (brush ? 0.11 : 0.16));
      src.connect(bp); bp.connect(g); g.connect(writingScore?.dry || musicBus);
      src.start(t, studioRandom() * 0.5, 0.2);
      if (!brush) {
        const body = ctx.createOscillator(), bg = ctx.createGain();
        body.type = 'triangle'; body.frequency.setValueAtTime(210, t); body.frequency.exponentialRampToValueAtTime(120, t + 0.07);
        bg.gain.setValueAtTime(vol * 0.65, t); bg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        body.connect(bg); bg.connect(writingScore?.dry || musicBus); body.start(t); body.stop(t + 0.1);
      }
    }

    function playHat(t, vol = 0.14, open = false) {
      const ctx = sfx.ctx;
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7600;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.16 : 0.042));
      src.connect(hp); hp.connect(g); g.connect(writingScore?.dry || musicBus);
      src.start(t, studioRandom() * 0.5, open ? 0.18 : 0.05);
    }

    function playBass(t, midi, dur = 0.22, vol = 0.36, slap = false) {
      const ctx = sfx.ctx;
      const hz = midiToHz(midi);
      const o = ctx.createOscillator(), o2 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o2.type = 'sine';
      o.frequency.setValueAtTime(hz, t); o2.frequency.setValueAtTime(hz * 0.5, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(slap ? 2400 : 950, t);
      flt.frequency.exponentialRampToValueAtTime(240, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(flt); o2.connect(flt); flt.connect(g); g.connect(writingScore?.dry || musicBus);
      o.start(t); o2.start(t); o.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
    }

    // Lush FM Electric Piano (City Pop / Jazz Chords!)
    function playEPiano(t, notes, dur = 0.45, vol = 0.14) {
      const ctx = sfx.ctx;
      for (const m of notes) {
        const hz = midiToHz(m);
        const car = ctx.createOscillator(), mod = ctx.createOscillator();
        const modG = ctx.createGain(), g = ctx.createGain();
        car.type = 'sine'; mod.type = 'sine';
        car.frequency.setValueAtTime(hz, t);
        mod.frequency.setValueAtTime(hz * 2, t);
        modG.gain.setValueAtTime(hz * 1.4, t);
        modG.gain.exponentialRampToValueAtTime(1, t + dur * 0.6);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        mod.connect(modG); modG.connect(car.frequency);
        car.connect(g); g.connect(writingScore?.dry || musicBus);
        car.start(t); mod.start(t);
        car.stop(t + dur + 0.02); mod.stop(t + dur + 0.02);
      }
    }

    // Bright Mario/Eurobeat Detuned Brass Lead with Stereo Echo!
    function playBrassLead(t, midi, dur = 0.20, vol = 0.17, useDelay = true) {
      const ctx = sfx.ctx;
      const hz = midiToHz(midi);
      const flt = ctx.createBiquadFilter(), g = ctx.createGain();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(5200, t);
      flt.frequency.exponentialRampToValueAtTime(1600, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      for (const det of [-8, 0, 8]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(hz, t);
        o.detune.value = det;
        o.connect(flt);
        o.start(t); o.stop(t + dur + 0.02);
      }
      flt.connect(g); g.connect(writingScore?.dry || musicBus);
      if (useDelay && delayNode) {
        const send = ctx.createGain(); send.gain.value = 0.25;
        g.connect(send); send.connect(writingScore?.wet || delayNode);
      }
    }

    // =========================================================
    // 🚨 AUTHENTIC PIERCING REAL-MACHINE RIGHT-SHOOT ALARM!!
    // =========================================================
    sfx.rightShootAlarm = function () {
      if (!sfx.canPlay()) return;
      if (!ensureV2()) return;
      const ctx = sfx.ctx;
      const now = ctx.currentTime;
      // Authentic Japanese P-machine piercing warning: sharp dual high-freq square/sawtooth
      // rapid 4-pulse alarm "PI-PI-PI-PIII!!" (2680Hz + 3340Hz + gritty 880Hz buzz)
      const pulses = [
        { off: 0.00, dur: 0.085, f1: 2680, f2: 3340 },
        { off: 0.10, dur: 0.085, f1: 2680, f2: 3340 },
        { off: 0.20, dur: 0.085, f1: 2680, f2: 3340 },
        { off: 0.31, dur: 0.260, f1: 2820, f2: 3520 }
      ];
      for (const p of pulses) {
        const st = now + p.off;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, st);
        g.gain.linearRampToValueAtTime(0.52, st + 0.006); // Loud & sharp!
        g.gain.setValueAtTime(0.48, st + p.dur - 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, st + p.dur);

        const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator();
        o1.type = 'square';   o1.frequency.setValueAtTime(p.f1, st);
        o2.type = 'sawtooth'; o2.frequency.setValueAtTime(p.f2, st);
        o3.type = 'square';   o3.frequency.setValueAtTime(890, st); // Real cabinet speaker bite!

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 2850; bp.Q.value = 1.4;

        o1.connect(bp); o2.connect(bp); o3.connect(g);
        bp.connect(g); g.connect(fxBus);
        o1.start(st); o2.start(st); o3.start(st);
        o1.stop(st + p.dur + 0.01); o2.stop(st + p.dur + 0.01); o3.stop(st + p.dur + 0.01);
      }
    };

    // ===== UPGRADED RICH SFX OVERRIDES =====
    sfx.g1Fanfare = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      const notes = [
        [67, 0.00, 0.14], [72, 0.15, 0.14], [76, 0.30, 0.14], [79, 0.45, 0.36],
        [76, 0.84, 0.14], [79, 1.00, 0.58]
      ];
      for (const [m, o, d] of notes) {
        playBrassLead(t + o, m, d, 0.24, true);
        playBrassLead(t + o, m - 12, d, 0.15, false);
      }
      playSnare(t + 0.0, 0.25); playSnare(t + 0.15, 0.25); playSnare(t + 0.30, 0.28); playKick(t + 0.45, 0.6); playKick(t + 1.0, 0.65);
    };

    const origJackpot = sfx.jackpotFanfare;
    sfx.jackpotFanfare = function (is3000 = false, stage = null) {
      if (!sfx.canPlay() || !ensureV2()) return;
      origJackpot.call(stage?.voice || sfx, is3000);
      if (sfx.customBuffers?.jackpotSe) return;
      const brass = () => {
        if (!sfx.canPlay()) return;
        const t = sfx.ctx.currentTime;
        const arp = [72, 76, 79, 84, 88, 91, 96];
        arp.forEach((m, i) => playBrassLead(t + i * 0.055, m, 0.26, 0.18, true));
        playEPiano(t + 0.35, [60, 64, 67, 71, 76], 0.9, 0.16);
        playKick(t, 0.62); playKick(t + 0.35, 0.65);
      };
      if (stage) stage.enqueue(brass); else brass();
    };

    const origCash = sfx.cashCount.bind(sfx);
    sfx.cashCount = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      origCash();
      const t = sfx.ctx.currentTime;
      // Crisp coin register chime (Mario coin B5 -> E6!)
      playEPiano(t, [83], 0.09, 0.22);
      playEPiano(t + 0.08, [88], 0.36, 0.24);
    };

    const origSakibare = sfx.sakibare.bind(sfx);
    sfx.sakibare = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      origSakibare();
      const t = sfx.ctx.currentTime;
      if (sfx.customBuffers.sakibareSe) return;
      playEPiano(t + .04, [88], .1, .14);
      playEPiano(t + .12, [95], .22, .11);
    };

    // Authentic Pachislot & Race SFX!
    sfx.slotLever = function (delayed = false) {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime + (delayed ? 0.26 : 0);
      playHat(t, 0.14);
      playEPiano(t, [60, 67], 0.08, 0.16);
      playEPiano(t + 0.05, [72], 0.10, 0.14);
    };
    sfx.slotNotice = function (tier = 1) {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      const seq = tier >= 3 ? [76, 80, 83, 88, 92] : tier === 2 ? [72, 76, 79, 84] : [69, 76];
      seq.forEach((m, i) => playBrassLead(t + i * 0.055, m, 0.18, 0.17 + tier * 0.03, true));
      if (tier >= 2) playKick(t, 0.52);
    };
    sfx.slotPeka = function (rainbow = false) {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // Iconic Juggler-style "GAKO!!" impact + shimmering high chime!
      playKick(t, 0.85);
      playSnare(t, 0.42);
      playEPiano(t + 0.03, rainbow ? [76, 80, 83, 88, 95] : [79, 84, 91], 0.55, 0.26);
      if (rainbow) playBrassLead(t + 0.08, 88, 0.45, 0.24, true);
    };
    sfx.slotFreeze = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // Blackout heavy sub-drop -> heavenly GOD chord!
      playKick(t, 0.95);
      playBass(t + 0.02, 29, 0.85, 0.45, false);
      const chord = [60, 64, 67, 72, 76, 79, 84];
      chord.forEach((m, i) => playBrassLead(t + 0.55 + i * 0.06, m, 0.95, 0.20, true));
    };
    // ===== DAIKU NO JUNGEN (大工の順源 〜極源炎舞〜) FESTIVAL & HAMMER SFX =====
    sfx.gensanHyoshigi = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const ctx = sfx.ctx, t = ctx.currentTime;
      // Crisp Japanese wooden clappers ("Kaan! Kaan!")
      [0, 0.14].forEach((off) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(2480, t + off);
        o.frequency.exponentialRampToValueAtTime(1650, t + off + 0.045);
        g.gain.setValueAtTime(0.32, t + off);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.085);
        o.connect(g); g.connect(fxBus);
        o.start(t + off); o.stop(t + off + 0.09);
      });
    };
    sfx.gensanHammer = function (mega = false) {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // Massive Taiko + Wooden Mallet Smash + Festival Brass!
      playKick(t, mega ? 1.0 : 0.82);
      playSnare(t + 0.01, mega ? 0.65 : 0.42);
      playBass(t, mega ? 31 : 36, mega ? 0.52 : 0.32, 0.45, false);
      const notes = mega ? [62, 69, 74, 77, 81, 86] : [62, 69, 74];
      notes.forEach((m, i) => playBrassLead(t + 0.03 + i * 0.035, m, mega ? 0.45 : 0.22, mega ? 0.22 : 0.17, true));
    };
    sfx.gensanEnbu = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // 極源炎舞!! Festival taiko roll + Japanese Yo-scale shamisen/brass flourish!
      [0, 0.08, 0.16, 0.24].forEach((o, i) => playKick(t + o, 0.55 + i * 0.12));
      [62, 64, 67, 69, 74, 76, 79, 86].forEach((m, i) => {
        playBrassLead(t + 0.06 + i * 0.048, m, 0.26, 0.19, true);
      });
      playSnare(t + 0.36, 0.58);
      playEPiano(t + 0.38, [74, 79, 86], 0.65, 0.26);
    };
    sfx.gateOpen = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // Metallic "GASHAN!!" starting gate release + bell!
      playSnare(t, 0.52);
      playKick(t + 0.02, 0.65);
      playEPiano(t + 0.04, [84, 91], 0.22, 0.24);
    };
    sfx.boatHorn = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // Boat-race stadium start/finish horn!
      playBrassLead(t, 62, 0.48, 0.24, true);
      playBrassLead(t, 69, 0.48, 0.18, true);
    };
    sfx.slotBet = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const ctx = sfx.ctx, t = ctx.currentTime;
      // Authentic 3-medal rapid metallic insertion ("Kacha-Kacha-Kacha!")
      [0, 0.055, 0.11].forEach((off, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(1680 + i * 160, t + off);
        o.frequency.exponentialRampToValueAtTime(980 + i * 90, t + off + 0.042);
        g.gain.setValueAtTime(0.24, t + off);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.05);
        o.connect(g); g.connect(fxBus);
        o.start(t + off); o.stop(t + off + 0.055);
      });
    };
    sfx.sandBillIntake = function (yen = 1000, mode = 'slot') {
      if (!sfx.canPlay() || !ensureV2()) return;
      const ctx = sfx.ctx, t = ctx.currentTime;
      const isBig = yen >= 10000;
      const isMid = yen >= 5000;
      // Stage 1: Paper sensor micro-switch engage ("Kachi!")
      const sw = ctx.createOscillator(), swG = ctx.createGain();
      sw.type = 'square'; sw.frequency.setValueAtTime(1950, t); sw.frequency.exponentialRampToValueAtTime(720, t + 0.035);
      swG.gain.setValueAtTime(0.16, t); swG.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
      sw.connect(swG); swG.connect(fxBus); sw.start(t); sw.stop(t + 0.046);

      // Stage 2: Stepped electric bill-acceptor motor whir ("Wiiiin-shurururu!!")
      const feedDur = isBig ? 0.68 : 0.56;
      const motor = ctx.createOscillator(), mMod = ctx.createOscillator(), mModG = ctx.createGain(), mG = ctx.createGain();
      motor.type = 'sawtooth';
      motor.frequency.setValueAtTime(106, t + 0.05);
      motor.frequency.linearRampToValueAtTime(146, t + 0.22);
      motor.frequency.linearRampToValueAtTime(132, t + 0.42);
      motor.frequency.linearRampToValueAtTime(164, t + 0.05 + feedDur);
      mMod.type = 'sine'; mMod.frequency.setValueAtTime(24, t + 0.05);
      mModG.gain.setValueAtTime(14, t + 0.05);
      mMod.connect(mModG); mModG.connect(motor.frequency);
      const mFilt = ctx.createBiquadFilter(); mFilt.type = 'bandpass'; mFilt.frequency.setValueAtTime(480, t + 0.05); mFilt.Q.value = 2.2;
      mG.gain.setValueAtTime(0.001, t + 0.05);
      mG.gain.linearRampToValueAtTime(0.24, t + 0.11);
      mG.gain.setValueAtTime(0.21, t + 0.05 + feedDur - 0.08);
      mG.gain.exponentialRampToValueAtTime(0.001, t + 0.05 + feedDur + 0.04);
      motor.connect(mFilt); mFilt.connect(mG); mG.connect(fxBus);
      motor.start(t + 0.05); motor.stop(t + 0.05 + feedDur + 0.05);
      mMod.start(t + 0.05); mMod.stop(t + 0.05 + feedDur + 0.05);

      // Paper-friction roller steps (3 mechanical tugs pulling the bill inside!)
      [0.08, 0.25, 0.42].forEach((off) => {
        sfx.noise(0.13, 0.14, 1850, 'bandpass', off, 0.05, true);
      });

      // Stage 3: Bill stacker clamp thud + optical verifier double-beep ("Gasha... Pi-Pi!")
      const doneT = t + 0.08 + feedDur;
      playKick(doneT - 0.04, 0.48);
      const beep1 = isBig ? 1760 : 1480;
      const beep2 = isBig ? 2349 : 1976;
      sfx.tone(beep1, 0.075, 'sine', 0.24, null, 0.08 + feedDur, 0.16, true);
      sfx.tone(beep2, 0.14, 'sine', 0.28, null, 0.16 + feedDur, 0.22, true);
      if (isBig) sfx.tone(2637, 0.18, 'triangle', 0.22, null, 0.25 + feedDur, 0.24, true);

      // Stage 4: Medal hopper dispenser cascade ("JARA-JARA-JARA!!") for slot!
      if (mode === 'slot') {
        const coins = isBig ? 18 : isMid ? 13 : 9;
        const startOff = 0.22 + feedDur;
        for (let i = 0; i < coins; i++) {
          const d = startOff + i * 0.032 + studioRandom() * 0.012;
          const f = 2200 + studioRandom() * 1450;
          const co = ctx.createOscillator(), cg = ctx.createGain();
          co.type = 'triangle';
          co.frequency.setValueAtTime(f, t + d);
          co.frequency.exponentialRampToValueAtTime(f * 0.78, t + d + 0.055);
          cg.gain.setValueAtTime(0.14, t + d);
          cg.gain.exponentialRampToValueAtTime(0.001, t + d + 0.062);
          co.connect(cg); cg.connect(fxBus);
          co.start(t + d); co.stop(t + d + 0.065);
        }
        sfx.noise(0.32, 0.11, 3800, 'highpass', startOff + 0.02, 0.15, true);
      } else {
        const timer = setTimeout(() => {
          pachiCascadeTimers.delete(timer);
          sfx.ballCascade();
        }, Math.round((0.18 + feedDur) * 1000));
        pachiCascadeTimers.add(timer);
      }
    };
    // ===== HALOWS SUPERMARKET SFX =====
    sfx.halowsScan = function (perfect = false) {
      if (!sfx.canPlay() || !ensureV2()) return;
      const ctx = sfx.ctx, t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(perfect ? 2093 : 1568, t);
      g.gain.setValueAtTime(0.10, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + 0.10);
      if (perfect) playEPiano(t + 0.05, [88, 93], 0.18, 0.16);
    };
    sfx.halowsSeal = function (half = false) {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      if (sfx.noise) sfx.noise(0.07, 0.16, 2600, 'bandpass', 0, 0.16, true);
      playEPiano(t + 0.03, half ? [79, 84, 88] : [76, 81], 0.20, 0.18);
    };
    sfx.halowsRegister = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      [72, 76, 79, 84].forEach((m, i) => playEPiano(t + i * 0.07, [m], 0.24, 0.18));
      if (sfx.cashCount) setTimeout(() => sfx.cashCount(), 280);
    };
    sfx.raceSkill = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // Uma-Musume-style dramatic skill activation chime + rising brass!
      [74, 79, 83, 86, 91].forEach((m, i) => playEPiano(t + i * 0.035, [m], 0.22, 0.22));
      playBrassLead(t + 0.10, 74, 0.34, 0.20, true);
      playBrassLead(t + 0.16, 79, 0.38, 0.22, true);
    };
    // ===== 3D PICTURE POKER (DS CASINO MOTIF) CARD & COIN SFX =====
    sfx.pokerDeal = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const ctx = sfx.ctx, t = ctx.currentTime;
      if (noiseBuf) {
        const src = ctx.createBufferSource(); src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(2200, t); bp.Q.value = 1.8;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.20, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
        src.connect(bp); bp.connect(g); g.connect(fxBus);
        src.start(t); src.stop(t + 0.07);
      }
    };
    sfx.pokerFlip = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const ctx = sfx.ctx, t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(520, t);
      o.frequency.exponentialRampToValueAtTime(1180, t + 0.055);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + 0.07);
    };
    sfx.pokerSelect = function (on = true) {
      if (!sfx.canPlay() || !ensureV2()) return;
      const ctx = sfx.ctx, t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(on ? 680 : 540, t);
      o.frequency.exponentialRampToValueAtTime(on ? 1040 : 380, t + 0.055);
      g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + 0.08);
    };
    sfx.pokerWin = function (big = false) {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // Playful Jazz Casino Victory Brass + Cascading Gold Coins!
      const mel = big ? [65, 69, 72, 77, 81, 84, 89] : [65, 69, 72, 77];
      mel.forEach((m, i) => playBrassLead(t + i * 0.065, m, big ? 0.32 : 0.22, 0.21, true));
      playEPiano(t + 0.04, [65, 69, 72, 76], 0.55, 0.24);
      const coins = big ? 7 : 4;
      for (let i = 0; i < coins; i++) {
        const ct = t + 0.22 + i * 0.075;
        const o = sfx.ctx.createOscillator(), g = sfx.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(2200 + (i % 2) * 440, ct);
        o.frequency.setValueAtTime(3100 + (i % 2) * 320, ct + 0.025);
        g.gain.setValueAtTime(0.18, ct); g.gain.exponentialRampToValueAtTime(0.001, ct + 0.14);
        o.connect(g); g.connect(fxBus); o.start(ct); o.stop(ct + 0.15);
      }
    };
    sfx.pokerLose = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // Classic playful muted-trombone "Wah-Wah-Waaah"
      [[60, 0, 0.18], [59, 0.20, 0.18], [58, 0.40, 0.18], [57, 0.60, 0.48]].forEach(([m, off, d]) => {
        playBrassLead(t + off, m, d, 0.19, false);
      });
    };

    // =========================================================
    // ⚔️ DOPA ROYALE 3D ORCHESTRAL BATTLE SFX SUITE
    // =========================================================
    sfx.royaleStart = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // Royal Brass Horn Battle Call + War Drums!
      playKick(t, 0.72); playSnare(t + 0.08, 0.34); playSnare(t + 0.16, 0.36); playKick(t + 0.24, 0.78);
      [[62, 0.0, 0.16], [69, 0.16, 0.16], [74, 0.32, 0.42], [77, 0.56, 0.52]].forEach(([m, o, d]) => {
        playBrassLead(t + o, m, d, 0.23, true);
        playBrassLead(t + o, m - 12, d, 0.15, false);
      });
    };
    sfx.royaleDeploy = function (kind = 'normal') {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      if (kind === 'heavy') {
        // PEKKA / Golem heavy metallic stomp + deep chime!
        playKick(t, 0.92); playBass(t, 34, 0.45, 0.42, false);
        playBrassLead(t + 0.04, 50, 0.32, 0.22, true);
      } else if (kind === 'air') {
        // Baby Dragon / Air swoosh + fiery chord!
        playHat(t, 0.24, true); playEPiano(t + 0.02, [69, 76, 81], 0.28, 0.20);
      } else if (kind === 'swarm') {
        // Skeleton Army quick clatter!
        for (let k = 0; k < 4; k++) playHat(t + k * 0.045, 0.18);
        playEPiano(t, [74, 79], 0.16, 0.16);
      } else if (kind === 'hog') {
        // Hog Rider charge horn!
        playBrassLead(t, 67, 0.12, 0.22, true);
        playBrassLead(t + 0.10, 74, 0.22, 0.24, true);
        playKick(t + 0.08, 0.65);
      } else {
        // Crisp Clash card drop swoosh + impact!
        playKick(t, 0.52); playEPiano(t + 0.02, [67, 74], 0.18, 0.20);
      }
    };
    sfx.royaleFireball = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // Massive fireball explosion boom + crackle!
      playKick(t, 0.98); playSnare(t + 0.02, 0.62); playBass(t, 28, 0.65, 0.48, false);
      playHat(t + 0.05, 0.35, true); playBrassLead(t + 0.02, 43, 0.38, 0.22, true);
    };
    sfx.royaleZap = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // High-voltage lightning crack!
      playSnare(t, 0.55); playHat(t, 0.35, true);
      [96, 88, 92, 84].forEach((m, i) => playEPiano(t + i * 0.022, [m], 0.08, 0.24));
    };
    sfx.royaleArrows = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      for (let k = 0; k < 6; k++) playHat(t + k * 0.055, 0.22, k === 5);
      playSnare(t + 0.22, 0.28, true);
    };
    sfx.royaleHit = function (heavy = false) {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      if (heavy) { playKick(t, 0.58); playSnare(t, 0.26); }
      else playHat(t, 0.13);
    };
    sfx.royaleTowerDown = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // Thunderous stone collapse + Triumphant Crown Fanfare!
      playKick(t, 1.0); playSnare(t + 0.03, 0.68); playBass(t, 31, 0.72, 0.45, false);
      [[67, 0.18, 0.16], [71, 0.34, 0.16], [74, 0.50, 0.20], [79, 0.70, 0.55]].forEach(([m, o, d]) => {
        playBrassLead(t + o, m, d, 0.25, true);
        playBrassLead(t + o, m - 12, d, 0.16, false);
      });
    };
    // ===== ORCHESTRAL & REGAL INSTRUMENTS (DopaRoyale 2x / Victory / Defeat) =====
    function playTimpani(t, midi = 38, vol = 0.56, dur = 0.58) {
      const ctx = sfx.ctx;
      const hz = midiToHz(midi);
      const o = ctx.createOscillator(), g = ctx.createGain();
      const flt = ctx.createBiquadFilter();
      o.type = 'triangle';
      o.frequency.setValueAtTime(hz * 1.32, t);
      o.frequency.exponentialRampToValueAtTime(hz, t + 0.055);
      o.frequency.exponentialRampToValueAtTime(hz * 0.96, t + dur);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(420, t);
      flt.frequency.exponentialRampToValueAtTime(160, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(flt); flt.connect(g); g.connect(writingScore?.dry || musicBus);
      o.start(t); o.stop(t + dur + 0.03);
      // Felt mallet thud
      const m = ctx.createOscillator(), mg = ctx.createGain();
      m.type = 'sine'; m.frequency.setValueAtTime(hz * 2.1, t); m.frequency.exponentialRampToValueAtTime(hz * 0.7, t + 0.04);
      mg.gain.setValueAtTime(vol * 0.35, t); mg.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      m.connect(mg); mg.connect(writingScore?.dry || musicBus); m.start(t); m.stop(t + 0.06);
    }

    function playOrchestralPad(t, notes, dur = 1.4, vol = 0.11, bright = false) {
      const ctx = sfx.ctx;
      const flt = ctx.createBiquadFilter(), g = ctx.createGain();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(bright ? 1900 : 1050, t);
      flt.frequency.linearRampToValueAtTime(bright ? 2600 : 1350, t + dur * 0.45);
      flt.frequency.exponentialRampToValueAtTime(bright ? 1100 : 620, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.24, dur * 0.28));
      g.gain.setValueAtTime(vol * 0.88, t + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      for (const m of notes) {
        const hz = midiToHz(m);
        for (const det of [-6, 6]) {
          const o = ctx.createOscillator();
          o.type = bright ? 'sawtooth' : 'triangle';
          o.frequency.setValueAtTime(hz, t);
          o.detune.value = det;
          o.connect(flt);
          o.start(t); o.stop(t + dur + 0.04);
        }
      }
      flt.connect(g); g.connect(writingScore?.dry || musicBus);
      if (delayNode) {
        const send = ctx.createGain(); send.gain.value = 0.22;
        g.connect(send); send.connect(writingScore?.wet || delayNode);
      }
    }

    function playRegalBrass(t, midi, dur = 0.55, vol = 0.19) {
      const ctx = sfx.ctx;
      const hz = midiToHz(midi);
      const flt = ctx.createBiquadFilter(), g = ctx.createGain();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(750, t);
      flt.frequency.linearRampToValueAtTime(2450, t + Math.min(0.11, dur * 0.3));
      flt.frequency.exponentialRampToValueAtTime(1250, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.065, dur * 0.22));
      g.gain.setValueAtTime(vol * 0.86, t + dur * 0.78);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      for (const [det, mult] of [[-5, 1], [0, 1], [5, 1], [0, 0.5]]) {
        const o = ctx.createOscillator();
        o.type = mult < 1 ? 'triangle' : 'sawtooth';
        o.frequency.setValueAtTime(hz * mult, t);
        o.detune.value = det;
        o.connect(flt);
        o.start(t); o.stop(t + dur + 0.03);
      }
      flt.connect(g); g.connect(writingScore?.dry || musicBus);
      if (delayNode) {
        const send = ctx.createGain(); send.gain.value = 0.28;
        g.connect(send); send.connect(writingScore?.wet || delayNode);
      }
    }

    function playHarpBell(t, midi, dur = 0.52, vol = 0.14) {
      const ctx = sfx.ctx;
      const hz = midiToHz(midi);
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o2.type = 'triangle';
      o.frequency.setValueAtTime(hz, t);
      o2.frequency.setValueAtTime(hz * 2, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      const g2 = ctx.createGain(); g2.gain.value = 0.22;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(writingScore?.dry || musicBus);
      o.start(t); o2.start(t); o.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
      if (delayNode) {
        const send = ctx.createGain(); send.gain.value = 0.30;
        g.connect(send); send.connect(writingScore?.wet || delayNode);
      }
    }

    sfx.royaleDoubleElixir = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      // Solemn cathedral bell toll + majestic imperial brass fifth call!
      playTimpani(t, 38, 0.72, 0.9);
      playTimpani(t + 0.28, 45, 0.65, 0.85);
      playOrchestralPad(t, [50, 57, 62, 65], 1.35, 0.16, true);
      playRegalBrass(t + 0.06, 62, 0.52, 0.24);
      playRegalBrass(t + 0.34, 69, 0.88, 0.26);
      playHarpBell(t, 74, 1.1, 0.22);
    };
    sfx.royaleVictory = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      const notes = [[67, 0.0, 0.14], [71, 0.14, 0.14], [74, 0.28, 0.14], [79, 0.44, 0.36], [76, 0.82, 0.16], [79, 1.00, 0.78]];
      notes.forEach(([m, o, d]) => {
        playRegalBrass(t + o, m, d, 0.24);
      });
      playOrchestralPad(t + 0.44, [67, 71, 74, 79], 1.3, 0.15, true);
      playTimpani(t, 43, 0.62, 0.5); playTimpani(t + 0.44, 43, 0.68, 0.6); playTimpani(t + 1.0, 43, 0.74, 0.9);
    };
    sfx.royaleDefeat = function () {
      if (!sfx.canPlay() || !ensureV2()) return;
      const t = sfx.ctx.currentTime;
      [[67, 0.0, 0.36], [65, 0.36, 0.36], [63, 0.72, 0.36], [60, 1.08, 0.95]].forEach(([m, o, d]) => {
        playRegalBrass(t + o, m, d, 0.19);
      });
      playOrchestralPad(t + 1.05, [48, 55, 60, 63], 1.4, 0.14, false);
      playTimpani(t + 1.08, 36, 0.55, 1.1);
    };

    // =========================================================
    // 🎵 10 SCENE-ADAPTIVE MULTI-TRACK STUDIO BGMs
    // =========================================================
    // Four-bar electric piano arrangements. Leave space for dialogue and cabinet cues.
    function roomScore(bpm, roots, intervals, rhythm, beat = false) {
      return {
        bpm,
        stepFn(t, step) {
          const pulse = step % 16;
          const root = roots[Math.floor(step / 16) % roots.length];
          if (!pulse) playBass(t, root - 12, .6, .12);
          if (beat && pulse % 4 === 0) playKick(t, .22);
          if (beat && pulse % 4 === 2) playHat(t, .06);
          const index = rhythm.indexOf(pulse);
          if (index < 0) return;
          const note = root + intervals[index % intervals.length];
          playEPiano(t, index ? [note] : [root, root + 7, note], beat ? .2 : .65, .095);
        }
      };
    }
    const SCENES = {
      apartment: roomScore(68, [57, 53, 60, 55], [15, 7, 12, 10], [0, 5, 8, 14]),
      family: roomScore(76, [53, 55, 52, 57], [16, 12, 7, 14], [0, 4, 8, 12]),
      campus: roomScore(98, [60, 55, 57, 53], [14, 7, 16, 12], [0, 3, 6, 10, 12]),
      interview: roomScore(86, [50, 53, 55, 52], [15, 12, 7], [0, 6, 12]),
      police: roomScore(72, [50, 48, 46, 45], [12, 7], [0, 10]),
      finance: roomScore(80, [52, 50, 48, 47], [15, 7, 14], [0, 4, 11]),
      arcade: roomScore(128, [57, 60, 53, 55], [19, 12, 15, 22, 14], [0, 2, 5, 7, 10, 12, 14], true),
      harbor: roomScore(122, [55, 58, 53, 60], [14, 19, 12, 7], [0, 3, 6, 8, 11, 14], true),
      parlor: roomScore(116, [52, 55, 57, 50], [19, 15, 12], [0, 4, 6, 10, 12], true),
      // 1. Neon Night / Title City-Pop (Groovy 108 BPM FM E-Piano + Slap Bass + Crisp Drums)
      town_night: {
        bpm: 108,
        stepFn(t, s) {
          const bar = Math.floor(s / 16) % 4;
          const b = s % 16;
          const chords = [
            [53, 57, 60, 64], // Fmaj7
            [52, 55, 59, 62], // Em7
            [50, 53, 57, 60], // Dm7
            [48, 52, 55, 59]  // Cmaj7
          ];
          const roots = [41, 40, 38, 36];
          if (b === 0 || b === 10) playKick(t, 0.44);
          if (b === 4 || b === 12) playSnare(t, 0.24);
          if (b % 2 === 0) playHat(t, b % 4 === 2 ? 0.11 : 0.06, b === 14);
          if (b === 0 || b === 6 || b === 10) playBass(t, roots[bar] + (b === 10 ? 12 : 0), 0.24, 0.28, b === 10);
          if (b === 0 || b === 6) playEPiano(t, chords[bar], 0.55, 0.11);
          const mel = [76, 0, 79, 0, 76, 74, 72, 0, 74, 0, 72, 0, 69, 0, 72, 0];
          if (mel[b] && bar % 2 === 1) playEPiano(t, [mel[b]], 0.24, 0.13);
        }
      },
      // 2. Sunny Daytime Town (Bright Mario-Adventure Acoustic Groove 116 BPM)
      town_day: {
        bpm: 116,
        stepFn(t, s) {
          const bar = Math.floor(s / 16) % 4;
          const b = s % 16;
          const chords = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]];
          const roots = [48, 53, 55, 48];
          if (b === 0 || b === 8) playKick(t, 0.38);
          if (b === 4 || b === 12) playSnare(t, 0.20, true);
          if (b % 2 === 0) playHat(t, 0.07);
          if (b === 0 || b === 4 || b === 8 || b === 12) playBass(t, roots[bar] + (b === 8 ? 7 : 0), 0.20, 0.25);
          if (b === 0 || b === 6 || b === 12) playEPiano(t, chords[bar], 0.32, 0.12);
          const mel = [72, 74, 76, 0, 79, 0, 76, 74, 72, 0, 74, 76, 72, 0, 0, 0];
          if (mel[b]) playBrassLead(t, mel[b], 0.16, 0.09, false);
        }
      },
      // 3. Halows Night Shift — Mario Party Upbeat Supermarket Groove (136 BPM!)
      halows: {
        bpm: 136,
        stepFn(t, s) {
          const bar = Math.floor(s / 16) % 4;
          const b = s % 16;
          const roots = [48, 50, 53, 55];
          if (b % 4 === 0) playKick(t, 0.50);
          if (b === 4 || b === 12) playSnare(t, 0.28);
          if (b % 2 === 1) playHat(t, 0.10);
          playBass(t, roots[bar] + (b % 2 === 0 ? 0 : 12), 0.12, 0.26, true);
          const mel = [72, 76, 79, 76, 81, 0, 79, 0, 77, 76, 74, 72, 74, 0, 79, 0];
          if (mel[b]) playBrassLead(t, mel[b] + (bar === 3 ? 2 : 0), 0.13, 0.14, true);
        }
      },
      // 4. Horse & Boat Racing — High-Energy G1 Track Sprint (148 BPM!)
      race: {
        bpm: 148,
        stepFn(t, s) {
          const bar = Math.floor(s / 16) % 4;
          const b = s % 16;
          const roots = [45, 48, 50, 52];
          if (b % 4 === 0) playKick(t, 0.55);
          if (b === 2 || b === 6 || b === 10 || b === 14) playSnare(t, 0.26);
          playHat(t, 0.09);
          playBass(t, roots[bar], 0.11, 0.30);
          const mel = [76, 76, 79, 81, 84, 0, 81, 79, 76, 79, 81, 79, 76, 74, 76, 0];
          if (mel[b]) playBrassLead(t, mel[b], 0.12, 0.16, true);
        }
      },
      // 5. Underground Casino『黒薔薇』— Smoky Swing Jazz (102 BPM)
      casino: {
        bpm: 102,
        stepFn(t, s) {
          const bar = Math.floor(s / 16) % 4;
          const b = s % 16;
          const walk = [[45, 48, 50, 51], [50, 53, 55, 56], [43, 47, 50, 53], [48, 52, 55, 57]][bar];
          const chords = [[57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71]][bar];
          if (b % 4 === 0) playBass(t, walk[b / 4], 0.32, 0.32);
          if (b === 0 || b === 6 || b === 10) playHat(t, 0.09, b === 6);
          if (b === 4 || b === 12) playSnare(t, 0.18, true);
          if (b === 0 || b === 10) playEPiano(t, chords, 0.50, 0.13);
        }
      },
      // 6. DopaRoyale Battle — Epic Clash-Style Medieval Brass March & Timpani (132 BPM)
      royale: {
        bpm: 132,
        stepFn(t, s) {
          const bar = Math.floor(s / 16) % 8;
          const b = s % 16;
          const roots = [43, 46, 48, 50, 43, 41, 46, 50];
          const chords = [
            [55, 58, 62], [58, 62, 65], [60, 63, 67], [62, 66, 69],
            [55, 58, 62], [53, 57, 60], [58, 62, 65], [62, 66, 69]
          ][bar];
          if (b === 0 || b === 6 || b === 8 || (bar % 2 === 1 && b === 14)) playKick(t, 0.54);
          if (b === 4 || b === 12 || b === 14 || b === 15) playSnare(t, b === 15 ? 0.18 : 0.30);
          if (b % 2 === 0) playBass(t, roots[bar], 0.16, 0.32);
          if (b === 0 || b === 8) playEPiano(t, chords, 0.42, 0.12);
          const melA = [67, 0, 70, 74, 79, 0, 74, 72, 70, 0, 67, 70, 74, 0, 72, 0];
          const melB = [79, 0, 77, 74, 75, 0, 74, 70, 74, 0, 72, 70, 69, 0, 74, 0];
          const n = (bar < 4 ? melA : melB)[b];
          if (n) {
            playBrassLead(t, n, 0.17, 0.16, true);
            if (b === 0 || b === 4) playBrassLead(t, n - 12, 0.19, 0.10, false);
          }
        }
      },
      // 6b. DopaRoyale 2x Elixir — Majestic Imperial Climax! (106 BPM Regal Brass, Choir & Timpani!)
      royale_overtime: {
        bpm: 106,
        stepFn(t, s) {
          const bar = Math.floor(s / 16) % 8;
          const b = s % 16;
          // Grand D minor Imperial progression: Dm -> Bb -> C -> A7 -> Dm -> Gm -> Bb -> A7
          const roots = [38, 34, 36, 33, 38, 43, 34, 33];
          const chords = [
            [50, 57, 62, 65], // Dm
            [46, 53, 58, 62], // Bb
            [48, 55, 60, 64], // C
            [45, 52, 57, 61], // A7
            [50, 57, 62, 65], // Dm
            [55, 58, 62, 67], // Gm
            [46, 53, 58, 62], // Bb
            [45, 52, 57, 61]  // A7
          ][bar];
          // Commanding regal timpani & solemn marching snare (unhurried, heavy authority!)
          if (b === 0) playTimpani(t, roots[bar], 0.68, 0.85);
          if (b === 8) playTimpani(t, roots[bar] + 7, 0.50, 0.65);
          if (b === 12 && bar % 2 === 1) playTimpani(t, roots[bar], 0.56, 0.55);
          if (b === 14 && (bar === 3 || bar === 7)) playTimpani(t, roots[bar] + 5, 0.58, 0.45);
          if (b === 4 || b === 12) playSnare(t, 0.22, false);
          if (b === 15 && bar % 2 === 1) playSnare(t, 0.14, true);

          // Deep contrabass / tuba pedal & cathedral strings/choir swell
          if (b === 0 || b === 8) playBass(t, roots[bar], 0.92, 0.36, false);
          if (b === 0) playOrchestralPad(t, chords, 2.25, 0.13, true);

          // Broad, dignified French horn & royal brass melody (long noble notes, zero frantic clutter!)
          const phrase = [
            // Bar 0 (Dm): D5 (half) -> F5 (quarter) -> E5 (quarter)
            { 0: [74, 1.05], 8: [77, 0.52], 12: [76, 0.52] },
            // Bar 1 (Bb): D5 (dotted half) -> A4 (quarter)
            { 0: [74, 1.55], 12: [69, 0.52] },
            // Bar 2 (C): C5 (half) -> E5 (quarter) -> G5 (quarter)
            { 0: [72, 1.05], 8: [76, 0.52], 12: [79, 0.52] },
            // Bar 3 (A7): A5 (dotted half) -> G5 (quarter)
            { 0: [81, 1.55], 12: [79, 0.52] },
            // Bar 4 (Dm): F5 (half) -> D5 (quarter) -> F5 (quarter)
            { 0: [77, 1.05], 8: [74, 0.52], 12: [77, 0.52] },
            // Bar 5 (Gm): G5 (half) -> Bb5 (quarter) -> A5 (quarter)
            { 0: [79, 1.05], 8: [82, 0.52], 12: [81, 0.52] },
            // Bar 6 (Bb): F5 (half) -> D5 (half)
            { 0: [77, 1.05], 8: [74, 1.05] },
            // Bar 7 (A7): E5 (half) -> C#5 (quarter) -> E5 (quarter)
            { 0: [76, 1.05], 8: [73, 0.52], 12: [76, 0.52] }
          ][bar];
          if (phrase[b]) {
            const [note, dur] = phrase[b];
            playRegalBrass(t, note, dur, 0.21);
            if (b === 0) playHarpBell(t, note + 12, 0.65, 0.08);
          }
        }
      },
      // 6c. DopaRoyale Post-Victory — Noble Royal Triumph March (108 BPM G Major!)
      royale_victory: {
        bpm: 108,
        stepFn(t, s) {
          const bar = Math.floor(s / 16) % 8;
          const b = s % 16;
          // Radiant G Major: G -> D -> Em -> C -> G -> D -> C -> D7
          const roots = [43, 38, 40, 36, 43, 38, 36, 38];
          const chords = [
            [55, 59, 62, 67], // G
            [50, 54, 57, 62], // D
            [52, 55, 59, 64], // Em
            [48, 52, 55, 60], // C
            [55, 59, 62, 67], // G
            [50, 54, 57, 62], // D
            [48, 52, 55, 60], // C
            [50, 54, 57, 60]  // D7
          ][bar];
          if (b === 0 || b === 8) playTimpani(t, roots[bar], 0.44, 0.55);
          if (b === 4 || b === 12) playSnare(t, 0.16, true);
          if (b === 0) playOrchestralPad(t, chords, 2.1, 0.11, true);
          if (b === 0 || b === 8) playBass(t, roots[bar], 0.72, 0.24, false);
          // Sparkling celebratory harp arpeggio
          if (b % 4 === 0) {
            const arpIdx = (b / 4) % chords.length;
            playHarpBell(t, chords[arpIdx] + 12, 0.55, 0.12);
          }
          const mel = [
            { 0: [79, 0.75], 6: [74, 0.35], 8: [79, 0.50], 12: [83, 0.52] },
            { 0: [81, 1.05], 8: [78, 0.50], 12: [74, 0.52] },
            { 0: [76, 0.75], 6: [79, 0.35], 8: [83, 0.50], 12: [81, 0.52] },
            { 0: [79, 1.05], 8: [76, 0.50], 12: [72, 0.52] },
            { 0: [74, 0.75], 6: [79, 0.35], 8: [83, 0.50], 12: [86, 0.52] },
            { 0: [81, 1.05], 8: [78, 0.50], 12: [81, 0.52] },
            { 0: [79, 0.75], 6: [76, 0.35], 8: [79, 0.50], 12: [83, 0.52] },
            { 0: [81, 1.50], 12: [78, 0.48] }
          ][bar];
          if (mel[b]) playRegalBrass(t, mel[b][0], mel[b][1], 0.17);
        }
      },
      // 6d. DopaRoyale Post-Defeat — Solemn Fallen Colosseum Elegy (74 BPM C Minor!)
      royale_defeat: {
        bpm: 74,
        stepFn(t, s) {
          const bar = Math.floor(s / 16) % 8;
          const b = s % 16;
          // Melancholic C Minor: Cm -> Ab -> Fm -> G7 -> Cm -> Bb -> Ab -> G7
          const roots = [36, 32, 41, 43, 36, 34, 32, 43];
          const chords = [
            [48, 55, 60, 63], // Cm
            [44, 51, 56, 60], // Ab
            [53, 56, 60, 65], // Fm
            [55, 59, 62, 65], // G7
            [48, 55, 60, 63], // Cm
            [46, 53, 58, 62], // Bb
            [44, 51, 56, 60], // Ab
            [55, 59, 62, 65]  // G7
          ][bar];
          // Slow, heavy funeral timpani pulse & weeping strings pad
          if (b === 0) playTimpani(t, roots[bar], 0.38, 1.15);
          if (b === 0) playBass(t, roots[bar], 1.65, 0.26, false);
          if (b === 0) playOrchestralPad(t, chords, 3.1, 0.12, false);
          // Plaintive music-box / harp echo
          const tears = [
            { 0: 72, 4: 75, 8: 79, 12: 75 },
            { 0: 75, 4: 72, 8: 68, 12: 72 },
            { 0: 77, 4: 75, 8: 72, 12: 68 },
            { 0: 74, 4: 71, 8: 67, 12: 71 }
          ][bar % 4];
          if (tears[b]) playHarpBell(t, tears[b], 0.95, 0.11);
          // Sorrowful solo horn phrase
          const horn = [
            { 0: [67, 1.45], 8: [63, 1.25] },
            { 0: [68, 1.45], 8: [67, 1.25] },
            { 0: [65, 1.45], 8: [63, 1.25] },
            { 0: [62, 2.20] },
            { 0: [72, 1.45], 8: [67, 1.25] },
            { 0: [70, 1.45], 8: [65, 1.25] },
            { 0: [68, 1.45], 8: [63, 1.25] },
            { 0: [62, 1.45], 8: [59, 1.25] }
          ][bar];
          if (horn[b]) playRegalBrass(t, horn[b][0], horn[b][1], 0.13);
        }
      },
      // 7. Slot『S大工の順源』— Energetic Festival Parlor Groove (140 BPM)
      slot: {
        bpm: 140,
        stepFn(t, s) {
          const bar = Math.floor(s / 16) % 4;
          const b = s % 16;
          const roots = [45, 41, 48, 43];
          if (b % 4 === 0) playKick(t, 0.54);
          if (b === 4 || b === 12) playSnare(t, 0.28);
          playHat(t, b % 2 === 0 ? 0.06 : 0.12);
          playBass(t, roots[bar] + (b % 2 === 1 ? 12 : 0), 0.12, 0.28, true);
          const arp = [69, 72, 76, 81, 76, 72, 69, 76, 72, 76, 79, 84, 79, 76, 72, 76];
          if (b % 2 === 0) playBrassLead(t, arp[b], 0.11, 0.12, true);
        }
      },
      // 8. Collector Horror Tension (92 BPM)
      threat: {
        bpm: 92,
        stepFn(t, s) {
          const b = s % 16;
          if (b === 0 || b === 2) playKick(t, 0.62); // Heartbeat!
          if (b === 0) playBass(t, 33, 1.2, 0.34);
          if (b === 8) playEPiano(t, [60, 61, 66], 0.75, 0.12); // Dissonant tritone sting
        }
      },
      // 9. DS-Style Playful Swing Jazz Casino Poker BGM (118 BPM F Major!)
      casino_poker: {
        bpm: 118,
        stepFn(t, s) {
          const bar = Math.floor(s / 16) % 8;
          const b = s % 16;
          // Subtle swing delay on off-16ths/8ths for authentic bouncy lounge jazz!
          const sw = (b % 4 === 2 || b % 4 === 3) ? 0.022 : 0;
          const ts = t + sw;
          // Classic Walking Upright Bass (Fmaj7 -> Dm7 -> Gm7 -> C7 -> Am7 -> D7 -> Gm7 -> C7)
          const walk = [
            [41, 45, 48, 50],
            [38, 41, 45, 43],
            [43, 46, 50, 48],
            [48, 46, 45, 43],
            [45, 48, 52, 50],
            [38, 42, 45, 48],
            [43, 46, 50, 46],
            [48, 43, 45, 46]
          ][bar];
          if (b % 4 === 0) {
            playBass(t, walk[b / 4], 0.44, 0.28, false);
            playKick(t, 0.24);
          }
          // Swung jazz ride/brush hat ("ding, ding-a-ding")
          if (b === 0 || b === 4 || b === 7 || b === 8 || b === 12 || b === 15) {
            playHat(ts, (b === 4 || b === 12) ? 0.14 : 0.075, b === 7 || b === 15);
          }
          if (b === 4 || b === 12) playSnare(t, 0.12);
          // Bouncy Jazz Piano Voicing Comping
          const chords = [
            [60, 64, 65, 69], // Fmaj7
            [57, 60, 62, 65], // Dm7
            [58, 62, 65, 67], // Gm7
            [58, 60, 64, 67], // C7
            [60, 64, 67, 69], // Am7
            [60, 62, 66, 69], // D7
            [58, 62, 65, 67], // Gm7
            [58, 60, 64, 70]  // C9
          ][bar];
          if (b === 0 || b === 6 || b === 10) {
            playEPiano(ts, chords, b === 0 ? 0.34 : 0.22, 0.12);
          }
          // Playful DS-style Vibraphone / Bell Melody + Muted Brass Answer!
          const mel = [
            { 0: 77, 3: 81, 6: 84, 10: 81, 14: 79 },
            { 0: 77, 4: 74, 8: 72, 12: 74 },
            { 0: 74, 3: 77, 6: 82, 10: 79, 14: 77 },
            { 0: 76, 4: 79, 8: 84, 12: 79 },
            { 0: 81, 3: 84, 6: 88, 10: 84, 14: 81 },
            { 0: 78, 4: 81, 8: 86, 12: 81 },
            { 0: 79, 3: 82, 6: 86, 10: 82, 14: 79 },
            { 0: 76, 4: 79, 8: 81, 12: 84 }
          ][bar];
          if (mel[b]) {
            playHarpBell(ts, mel[b], 0.36, 0.17);
            if (b === 0 || b === 6) playBrassLead(ts, mel[b] - 12, 0.18, 0.10, false);
          }
        }
      }
    };

    // Building masters stay local to the bundled HTML. Cabinet modes, street and
    // event arrangements still have their own cues. See audio/CREDITS.md.
    SCENES.parlor_floor = SCENES.parlor; // Same procedural fallback if the room recording cannot decode.
    const VENUE_TRACKS = {
      apartment: 'M40', family: 'M30', campus: 'M31', interview: 'M07',
      police: 'M25', finance: 'M43', arcade: 'M41', harbor: 'M32',
      parlor_floor: 'M46', parlor: 'M09', halows: 'M44', race: 'M08', slot: 'M01',
      casino: 'M45', casino_poker: 'M45', furniture: 'M42',
      housing: 'M10', lottery: 'M33', station: 'M29', island_shop: 'M07',
      boat: 'M04', colosseum: 'M21'
    };

    function pauseScore() {
      if (sceneTimer) { clearInterval(sceneTimer); sceneTimer = null; }
      if (sceneSource) { sceneSource.stop(); sceneSource.disconnect(); sceneSource = null; }
      if (sceneRoute) {
        // Disconnect the whole scene, including delay output. SE use the original
        // graph, so their tails and volume controls work as before.
        sceneRoute.output.disconnect();
        sceneRoute.dry.disconnect();
        sceneRoute.wet?.disconnect();
        sceneRoute = null;
      }
      currentScene = 'none';
    }

    sfx.stopSceneBgm = function () {
      if (!core.getSave()?.settings?.sound) { silenceCabinet(); silenceSlotStops(); }
      pendingScene = 'none';
      pauseScore();
    };

    function startArrangement(sc, route) {
      const ctx = sfx.ctx;
      const stepMs = (60 / sc.bpm / 4) * 1000;
      route.wet = ctx.createDelay(.6);
      route.wet.delayTime.value = .24;
      route.wet.connect(route.output);
      sceneTimer = setInterval(() => {
        if (document.hidden || ctx.state !== 'running') return;
        writingScore = route;
        try { sc.stepFn(ctx.currentTime + .02, sceneStep); }
        finally { writingScore = null; }
        sceneStep = (sceneStep + 1) % 128;
      }, stepMs);
    }

    sfx.playSceneBgm = function (sceneName) {
      const track = VENUE_TRACKS[sceneName];
      if (!track && !Object.hasOwn(SCENES, sceneName)) { sfx.stopSceneBgm(); return; }
      pendingScene = sceneName;
      const settings = core.getSave()?.settings;
      if (!settings?.sound || !settings.bgm || sfx.mutedForBlackout || sfx.seated || document.hidden) {
        pauseScore(); return;
      }
      // Multiple views of the same building share the current playback.
      const key = track || sceneName;
      if (currentScene === key) return;
      pauseScore();
      if (!ensureV2()) return;
      // Location scores and cabinet/custom previews share exclusive ownership.
      // Calling the underlying method here avoids clearing this location request.
      if (sfx.bgmMode !== 'none') origSetBgm('none');
      currentScene = key;
      sceneStep = 0;
      const ctx = sfx.ctx;
      const output = ctx.createGain();
      const dry = ctx.createGain();
      output.gain.setValueAtTime(0, ctx.currentTime);
      output.gain.linearRampToValueAtTime(1, ctx.currentTime + .09);
      dry.connect(output);
      output.connect(sceneBus);
      const route = sceneRoute = { dry, output, wet: null };
      if (!track) { startArrangement(SCENES[sceneName], route); return; }
      // Keep at most one decoded music buffer; long stereo assets otherwise
      // accumulate tens of megabytes after a walk through several buildings.
      if (roomBuffer?.track !== track) {
        const entry = { track, promise: sfx.decodeCabinet(track) };
        roomBuffer = entry;
        entry.promise.catch(() => { if (roomBuffer === entry) roomBuffer = null; });
      }
      // A decoded result is useful for next time but may only start in its
      // original route. Mutes, new rooms, and taking a seat invalidate that route.
      roomBuffer.promise.then(buffer => {
        if (sceneRoute !== route || sfx.seated || document.hidden) return;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        dry.gain.value = .76;
        output.gain.setValueAtTime(0, ctx.currentTime);
        output.gain.linearRampToValueAtTime(1, ctx.currentTime + .08);
        src.connect(dry);
        src.start();
        sceneSource = src;
      }).catch(() => {
        if (sceneRoute !== route) return;
        if (Object.hasOwn(SCENES, sceneName)) startArrangement(SCENES[sceneName], route);
        else pauseScore();
      });
    };

    // =========================================================
    // 🎙️ AUTHENTIC JAPANESE SPORTS ANNOUNCER & STADIUM CROWD SFX
    // =========================================================
    sfx.crowdRoar = function (intensity = 0.7) {
      if (!ensureV2()) return;
      const save = core.getSave();
      if (!save || !save.settings.sound) return;
      const ctx = sfx.ctx;
      const now = ctx.currentTime;
      const dur = 1.6 + intensity * 1.4;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520 + intensity * 420, now);
      bp.frequency.linearRampToValueAtTime(880 + intensity * 520, now + dur * 0.55);
      bp.frequency.linearRampToValueAtTime(460, now + dur);
      bp.Q.value = 0.85;
      const g = ctx.createGain();
      const peak = Math.min(0.28, 0.08 + intensity * 0.18);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp); bp.connect(g); g.connect(fxBus);
      src.start(now, studioRandom() * 0.4, dur + 0.05);
    };

    sfx.yajiShout = function () {
      if (!ensureV2()) return;
      const save = core.getSave();
      if (!save || !save.settings.sound) return;
      const ctx = sfx.ctx;
      const now = ctx.currentTime;
      // Punchy trackside megaphone pop + quick crowd cheer burst
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(620, now);
      o.frequency.exponentialRampToValueAtTime(980, now + 0.07);
      o.frequency.exponentialRampToValueAtTime(740, now + 0.14);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      o.connect(g); g.connect(fxBus);
      o.start(now); o.stop(now + 0.17);
      sfx.crowdRoar(0.45);
    };

    sfx.whipCrack = function () {
      if (!ensureV2()) return;
      const save = core.getSave();
      if (!save || !save.settings.sound) return;
      const ctx = sfx.ctx;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      src.connect(hp); hp.connect(g); g.connect(fxBus);
      src.start(now, studioRandom() * 0.8, 0.08);
    };

    // Real-time Japanese Broadcast Announcer powered by Web Speech API
    const announcer = (() => {
      const synth = typeof window !== 'undefined' && window.speechSynthesis ? window.speechSynthesis : null;
      let jaVoice = null;
      let enabled = true;
      let speaking = false;
      let lastSpokenAt = 0;
      let duckTimer = null;

      function pickJapaneseVoice() {
        if (!synth || !synth.getVoices) return null;
        const voices = synth.getVoices() || [];
        const ja = voices.filter(v => /^ja/i.test(v.lang || ''));
        if (!ja.length) return null;
        // Prefer authoritative male / natural Japanese sports-caster voices when present
        const score = (v) => {
          const n = (v.name || '').toLowerCase();
          let sc = 10;
          if (/otoya|hattori|ichiro|keita|daichi|takumi|male/.test(n)) sc += 30;
          if (/google|enhanced|premium|natural|online/.test(n)) sc += 20;
          if (/kyoko|nanami|haruka|sayaka/.test(n)) sc += 12;
          if (v.localService) sc += 5;
          return sc;
        };
        ja.sort((a, b) => score(b) - score(a));
        jaVoice = ja[0];
        return jaVoice;
      }
      if (synth) {
        pickJapaneseVoice();
        if (typeof synth.addEventListener === 'function') {
          synth.addEventListener('voiceschanged', pickJapaneseVoice);
        } else {
          synth.onvoiceschanged = pickJapaneseVoice;
        }
      }

      function setMusicDuck(ducked) {
        if (!musicBus || !sfx.ctx) return;
        const now = sfx.ctx.currentTime;
        const target = ducked ? 0.21 : 0.44;
        try {
          musicBus.gain.cancelScheduledValues(now);
          musicBus.gain.setTargetAtTime(target, now, 0.08);
          sceneBus.gain.cancelScheduledValues(now);
          sceneBus.gain.setTargetAtTime(target, now, 0.08);
        } catch (_) {}
      }

      // Intensity profiles mirroring real Keiba / Boat Race Japanese TV announcers:
      // 0: Gate/Start calm -> 1: Lap 1 steady -> 2: Lap 2 rising -> 3: Final Stretch rapid climax -> 4: Goal shout!
      const PROFILES = [
        { rate: 1.05, pitch: 0.94, vol: 0.95 },
        { rate: 1.15, pitch: 1.00, vol: 0.96 },
        { rate: 1.24, pitch: 1.08, vol: 1.00 },
        { rate: 1.34, pitch: 1.18, vol: 1.00 },
        { rate: 1.28, pitch: 1.24, vol: 1.00 }
      ];

      function say(text, opts = {}) {
        const clean = String(text || '').replace(/[🏇🚤🔥⚡🎤🔔📸🎉💀⏱️🌊📣🤬💸🐴🗣️🏁]/g, '').replace(/\s+/g, ' ').trim();
        if (!clean || !enabled || !synth) return false;
        const save = core.getSave();
        if (!save || !save.settings.sound) return false;

        const level = Math.max(0, Math.min(4, opts.level ?? 1));
        const priority = opts.priority || 'normal';
        const minGapMs = opts.minGapMs ?? (priority === 'urgent' ? 450 : 2400);
        const nowMs = Date.now();

        if (priority !== 'urgent' && (speaking || synth.speaking || nowMs - lastSpokenAt < minGapMs)) {
          return false;
        }
        if (priority === 'urgent' && nowMs - lastSpokenAt < 350 && level < 4) {
          return false;
        }

        try {
          if (priority === 'urgent' && (synth.speaking || synth.pending)) {
            synth.cancel();
          }
          const u = new SpeechSynthesisUtterance(clean);
          const v = jaVoice || pickJapaneseVoice();
          if (v) u.voice = v;
          u.lang = 'ja-JP';
          const prof = PROFILES[level];
          u.rate = opts.rate ?? prof.rate;
          u.pitch = opts.pitch ?? prof.pitch;
          u.volume = prof.vol;
          speaking = true;
          lastSpokenAt = nowMs;
          setMusicDuck(true);
          clearTimeout(duckTimer);
          const finish = () => {
            speaking = false;
            clearTimeout(duckTimer);
            duckTimer = setTimeout(() => { if (!speaking) setMusicDuck(false); }, 420);
          };
          u.onend = finish;
          u.onerror = finish;
          // Safety unlock in case a mobile browser never fires onend
          duckTimer = setTimeout(finish, Math.max(3500, clean.length * 180));
          synth.speak(u);
          return true;
        } catch (_) {
          speaking = false;
          setMusicDuck(false);
          return false;
        }
      }

      function yaji(text) {
        sfx.yajiShout();
        if (!enabled || !synth) return;
        const save = core.getSave();
        if (!save || !save.settings.sound) return;
        // Let the heckle shout through with a punchy crowd pitch unless announcer is mid-urgent call
        if (!speaking && !synth.speaking) {
          say(text, { level: 3, priority: 'normal', rate: 1.28, pitch: 0.86, minGapMs: 700 });
        }
      }

      function stop() {
        speaking = false;
        clearTimeout(duckTimer);
        setMusicDuck(false);
        if (synth) {
          try { synth.cancel(); } catch (_) {}
        }
      }

      return {
        say,
        yaji,
        stop,
        isSupported: () => !!synth,
        isEnabled: () => enabled,
        setEnabled: (v) => { enabled = !!v; if (!enabled) stop(); }
      };
    })();
    sfx.announcer = announcer;

    // Hook existing setBgm so Pachinko RUSH/LT stops scene BGM cleanly
    const origSetBgm = sfx.setBgm.bind(sfx);
    sfx.setBgm = function (mode, preview = false) {
      if (mode !== 'none' && !sfx.seated && !preview) return;
      if (!core.getSave()?.settings?.sound) { silenceCabinet(); silenceSlotStops(); }
      if (mode && mode !== 'none') {
        if (preview && !sfx.seated) pauseScore();
        else sfx.stopSceneBgm();
      }
      origSetBgm(mode);
      if (mode === 'none' && !sfx.seated && pendingScene !== 'none' && currentScene === 'none') {
        sfx.playSceneBgm(pendingScene);
      }
    };

    // Auto-start appropriate BGM on first user pointer interaction anywhere!
    const unlockOnce = () => {
      if (!ensureV2()) return;
      if (sfx.ctx && sfx.ctx.state === 'suspended') sfx.ctx.resume();
      if (currentScene === 'none' && pendingScene === 'none' && !sfx.seated) {
        const ts = document.getElementById('titleScreen');
        const shell = document.getElementById('rpgShell');
        if (ts && !ts.classList.contains('hidden')) sfx.playSceneBgm('town_night');
        else if (shell && !shell.classList.contains('hidden')) {
          const slot = (core.getSave().rpg && core.getSave().rpg.timeSlot) || 0;
          sfx.playSceneBgm(slot >= 2 ? 'town_night' : 'town_day');
        }
      }
    };
    const syncVisibility = () => {
      if (document.hidden) { silenceSlotStops(); pauseScore(); }
      else if (!sfx.seated && pendingScene !== 'none') sfx.playSceneBgm(pendingScene);
    };
    document.addEventListener('visibilitychange', syncVisibility);
    window.addEventListener('pagehide', () => { silenceSlotStops(); pauseScore(); });
    window.addEventListener('pageshow', syncVisibility);
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', e => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'Enter' && e.key !== ' ')) return;
      if (!sfx.ctx || sfx.ctx.state === 'suspended') unlockOnce();
    });
  }

  window.__JUN_AUDIO_V2 = { upgradeStudioAudio };
})();
