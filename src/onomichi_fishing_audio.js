/* Onomichi fishing foley. Original offline synthesis; no external audio assets.
 * Takes its clock, output and session mute from the existing game audio engine.
 * No context creation/unlock, ambience control, wall timers or gameplay RNG. */
(() => {
  'use strict';

  const RATE = 24000, TAU = 2 * Math.PI;
  const unit = (x, fallback) => Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : fallback;
  const bipolar = x => Number.isFinite(x) ? Math.max(-1, Math.min(1, x)) : 0;
  // Timing limits guard against duplicate physics events and held inputs.
  const cooldowns = Object.freeze({
    cast:.16, splash:.095, chum:.17, nibble:.22, strike:.12, reel:.069, drag:.092, land:.20, miss:.19
  });
  const hasName = key => Object.prototype.hasOwnProperty.call(cooldowns,key);
  const patterns = {strike:14, land:[12,21,15]};

  const recipes = {
    cast(tone,noise) {
      // Sleeve and flex precede the guide ring as the line unspools.
      noise(0,.144,410,2570,.34,.050,.052);
      noise(.082,.177,1740,3320,.175,.024,.038);
      tone(.064,.067,580,394,.069,.014,.022);
      tone(.131,.058,2380,1530,.065,.007,.017);
    },
    splash(tone,noise) {
      // Float enters first; different-sized bubbles and the final droplets.
      tone(0,.102,370,142,.35,.004,.024);
      noise(.004,.122,230,3400,.32,.003,.022);
      tone(.026,.10,455,236,.16,.004,.025);
      tone(.061,.076,713,351,.094,.004,.021);
      noise(.091,.066,1250,4050,.12,.004,.016);
      tone(.103,.047,1390,715,.069,.002,.013);
    },
    chum(tone,noise) {
      // Loose grain and several wet patters, not a second bobber.
      for (let i=0;i<7;i++){
        const at=i*.026+(i%3)*.011;
        noise(at,.071,460,2600+i*148,.20-i*.014,.003,.015);
        tone(at+.004,.061,355+i*33,189+i*14,.12-i*.008,.003,.014);
      }
    },
    nibble(tone,noise) {
      tone(0,.063,671,329,.21,.005,.017);
      noise(.006,.044,280,2320,.17,.004,.011);
      tone(.074,.082,593,212,.148,.005,.015);
      noise(.081,.069,450,1780,.115,.003,.015);
    },
    strike(tone,noise) {
      noise(0,.16,480,3850,.265,.032,.040);
      tone(.019,.132,431,184,.235,.006,.036);
      tone(.046,.064,2052,1320,.131,.003,.017);
      noise(.062,.090,1450,4930,.127,.007,.027);
    },
    reel(tone,noise) {
      for (let i=0;i<3;i++){
        const at=.014*i+.002*(i%2), f=1590+172*i;
        tone(at,.028,f,f*.77,.20-i*.039,.0009,.005);
        tone(at,.018,f*1.83,f*1.65,.068,.0009,.0034);
        noise(at,.021,1520,4860,.145,.001,.004);
      }
    },
    drag(tone,noise) {
      for (let i=0;i<7;i++){
        const at=i*.011+.002*(i%3), f=i%2?2190-i*37:2780-i*81;
        tone(at,.021,f,f*.69,.15,.001,.0052);
        noise(at,.022,1860,5780,.21-i*.012,.001,.006);
      }
      noise(.009,.12,330,1400,.165,.006,.025);
    },
    land(tone,noise) {
      noise(0,.25,220,4400,.45,.009,.052);
      tone(.003,.152,290,105,.34,.005,.048);
      tone(.040,.14,538,225,.19,.004,.025);
      noise(.102,.155,770,3460,.22,.006,.035);
      tone(.128,.101,683,309,.106,.004,.023);
      // Wet landing-net rim flex, then two small droplets.
      noise(.195,.091,1480,4410,.13,.004,.017);
      tone(.241,.075,809,521,.098,.004,.017);
      tone(.299,.063,511,318,.065,.004,.013);
    },
    miss(tone,noise) {
      noise(.003,.141,860,4360,.235,.019,.035);
      tone(.056,.130,995,247,.153,.006,.033);
      noise(.131,.091,330,2040,.114,.003,.023);
      tone(.140,.084,467,167,.149,.003,.021);
    }
  };

  function makeBuffer(ctx, name) {
    const parts=[];
    recipes[name](
      (...args)=>parts.push([false,...args]),
      (...args)=>parts.push([true,...args])
    );
    let seed = 0x176143d3 ^ (Object.keys(cooldowns).indexOf(name) * 0x2ef52);
    const random = () => {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return (seed/4294967296)*2-1;
    };
    const duration = Math.max(...parts.map(([,at,len])=>at+len));
    const buffer = ctx.createBuffer(1,Math.ceil(duration*RATE)+1,RATE);
    const out=buffer.getChannelData(0);
    for(const [noise,at,dur,from,to,level,attack,fade] of parts) {
      const length=Math.round(dur*RATE), begin=Math.floor(at*RATE), decay=Math.exp(-1/(fade*RATE)),
        dampHi=1-Math.exp(-TAU*to/RATE), dampLo=1-Math.exp(-TAU*from/RATE);
      let phase=0,hi=0,lo=0,amp=level;
      for(let i=0;i<length;i++){
        let v;
        if(noise){
          const w=random();
          hi+=(w-hi)*dampHi;lo+=(w-lo)*dampLo;
          v=hi-lo;
        }else{
          phase+=TAU*(from+(to-from)*i/length)/RATE;
          v=Math.sin(phase)+.12*Math.sin(phase*1.99);
        }
        out[begin+i]+=v*amp*Math.min(1,i/(attack*RATE),(length-i)/128);
        if(i/RATE>=attack)amp*=decay;
      }
    }
    let peak=0;
    for(const v of out)peak=Math.max(peak,Math.abs(v));
    const gain=peak>.68?.68/peak:1;
    if(gain<1)for(let i=0;i<out.length;i++)out[i]*=gain;
    return buffer;
  }

  function create(options = {}) {
    const core=options.core || window.__JUN_CORE, sound=core?.sfx;
    const buffers=new Map(), voices=new Set(), next=Object.create(null);
    let ctx, mix, serial=0, destroyed=false, dragNext=0, reelNext=0, hapticUntil=0;

    const prefs=()=>core?.getSave?.()?.settings;
    const volume=()=>unit(typeof options.volume==='function'?options.volume():options.volume,.66);
    const running=()=>!destroyed&&!document.hidden&&sound?.ctx?.state==='running'&&
      prefs()?.sound!==false&&!sound.mutedForBlackout&&
      (typeof sound.canPlay!=='function'||sound.canPlay());
    const sync=()=>{
      if(!running() || volume()===0){silence();return false}
      const current=sound.ctx, master=sound.master;
      if(!master)return false;
      if(ctx!==current||!mix) {
        silence();mix?.disconnect();buffers.clear();
        ctx=current;mix=ctx.createGain();
        mix.gain.value=volume();
        // Route only our low-level Foley to the master. Don't hit the cabinet
        // compressor or push music/ambient mix parameters around.
        mix.connect(master);
        for(const key of Object.keys(next))delete next[key];
        dragNext=reelNext=0;
      }
      mix.gain.setTargetAtTime(volume(),ctx.currentTime,.012);
      return true;
    };
    function release(v, early) {
      if(!voices.delete(v))return;
      v.src.onended=null;
      if(early)try{v.src.stop()}catch(_){}
      v.src.disconnect();v.gain.disconnect();v.pan?.disconnect();v.filter?.disconnect();
    }
    function silence(names = null) {
      for(const v of voices)if(!names||names.includes(v.name))release(v,true);
    }
    function stopHaptics(){
      if(hapticUntil>performance.now())try{navigator.vibrate?.(0)}catch(_){}
      hapticUntil=0;
    }
    function tactile(name){
      if(!Object.prototype.hasOwnProperty.call(patterns,name)||options.haptics===false||
        document.hidden||prefs()?.vibrate!==true||typeof navigator.vibrate!=='function')return;
      if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;
      const now=performance.now();
      if(now<hapticUntil)return;
      try {
        if(navigator.vibrate(patterns[name]))hapticUntil=now+(name==='land'?48:14);
      } catch(_){}
    }
    function event(name, state={}) {
      if(!hasName(name)||destroyed||document.hidden)return false;
      tactile(name);
      if(!sync())return false;
      const now=ctx.currentTime;
      if(now<(next[name]??-1))return false;
      next[name]=now+cooldowns[name];
      if(name==='miss'||name==='land')silence(['reel','drag']);
      if(voices.size>=8)release(voices.values().next().value,true);
      let buffer=buffers.get(name);
      if(!buffer){buffer=makeBuffer(ctx,name);buffers.set(name,buffer)}
      const src=ctx.createBufferSource(), gain=ctx.createGain();
      const panner=ctx.createStereoPanner?.(), dist=unit(state.distance,0);
      const filter=dist>.06?ctx.createBiquadFilter():null;
      let pitch=[.969,1.017,1.042,.987][serial++%4];
      if(name==='reel')pitch*=.82+.42*unit(state.reelSpeed,.6);
      if(name==='drag')pitch*=.92+.19*unit(state.tension,.7);
      src.buffer=buffer;src.playbackRate.value=pitch;
      gain.gain.value=(.44+.56*unit(state.strength,.78))*(1-.46*dist);
      src.connect(filter||gain);
      if(filter){
        filter.type='lowpass';filter.frequency.value=11300-dist*9020;filter.Q.value=.35;filter.connect(gain);
      }
      gain.connect(panner||mix);
      if(panner){panner.pan.value=bipolar(state.pan);panner.connect(mix)}
      const v={name,src,gain,pan:panner,filter};
      voices.add(v);src.onended=()=>release(v,false);
      try{src.start();return true}catch(_){release(v,false);return false}
    }
    function update(state={}) {
      if(destroyed)return;
      if(prefs()?.vibrate!==true)stopHaptics();
      if(!running()||volume()===0){silence();return}
      if(!state.reeling&&!state.dragging)return;
      const now=sound.ctx.currentTime, rate=unit(state.reelSpeed,.6),tension=unit(state.tension,0);
      if(state.dragging||tension>.82){
        if(now>=dragNext){
          event('drag',{...state,tension,strength:.45+.5*tension});
          dragNext=now+.22-.112*tension;
        }
      } else if(rate>.035&&now>=reelNext) {
        event('reel',{...state,reelSpeed:rate,strength:.42+.44*rate});
        reelNext=now+.177-.094*rate;
      }
    }
    function hide(){
      if(document.hidden){silence();stopHaptics()}
    }
    function pagehide(){silence();stopHaptics()}
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',pagehide);
    return {event,update,dispose(){
      if(destroyed)return;
      destroyed=true;
      silence();stopHaptics();mix?.disconnect();mix=null;buffers.clear();
      document.removeEventListener('visibilitychange',hide);
      window.removeEventListener('pagehide',pagehide);
    }};
  }

  window.__JUN_FISH_AUDIO=Object.freeze({create});
})();
