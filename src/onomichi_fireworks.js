/* Original offline illustration and animation. No images, network, save
 * accesses beyond settings/availability, or game RNG. Visual units only. */
(() => {
  'use strict';
  const ID='channel-fireworks', W=864, H=540, BANK=361, END=19.4;
  const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const ease=n=>{const x=clamp(n);return x*x*(3-2*x);};
  const tau=Math.PI*2;
  const smooth=(a,b,t)=>ease((t-a)/(b-a));
  function rng(seed) {
    let n=seed>>>0;
    return ()=>{n=(n+0x6d2b79f5)>>>0;let t=Math.imul(n^(n>>>15),n|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  }
  const palettes=[
    ['#ffecc6','#ffc879','#f39b57','#ffe2a5'],
    ['#ffdfbd','#ff9c82','#fe8c86','#ffc6a0'],
    ['#d7e6ff','#9aafff','#e2c3ff','#fddad5'],
    ['#eaffdb','#a5d8bb','#d0e6ae','#ffe9b9'],
  ];
  const pattern=[
    [1.50,.35,.34,0,'chrysanthemum',1.18],
    [4.54,.67,.33,1,'ring',1.02],
    [7.48,.48,.46,3,'peony',.78],
    [10.62,.70,.34,2,'chrysanthemum',1.00],
    [13.45,.29,.28,0,'willow',1.31],
    [15.07,.62,.33,0,'willow',1.24],
  ];
  function show(seed,wind=.25) {
    const rand=rng((seed^0x97a0e77b)>>>0);
    return pattern.map(([time,cx,cy,palette,kind,size],j)=>{
      const x=(cx+(rand()-.5)*.045)*W, y=(cy+(rand()-.5)*.045)*H;
      const bursts=[]; const n=kind==='ring'?94:kind==='peony'?116:kind==='willow'?126:151;
      const turn=rand()*tau, colors=palettes[palette], drift=(8+wind*22)*(j<2?.93:1.15);
      for(let i=0;i<n;i++){
        // Spherical projection for chrysanthemums; hollow tilted plane for ring.
        const depth=kind==='ring'?(rand()-.5)*.16:(i+.5)/n*2-1;
        const a=kind==='ring'?turn+i/n*tau+(rand()-.5)*.08:i*2.39996323+turn+(rand()-.5)*.15;
        const spread=kind==='ring'?1:Math.sqrt(1-depth*depth);
        const speed=size*(kind==='willow'?86+rand()*44:kind==='ring'?109+rand()*15:103+rand()*65);
        const zpersp=1+depth*.18;
        const ringTilt=kind==='ring'?.64:1;
        let dx=Math.cos(a)*spread*speed*zpersp, dy=Math.sin(a)*spread*speed*zpersp*ringTilt;
        if(kind==='ring'){const rot=.31, u=dx;dx=u*Math.cos(rot)-dy*Math.sin(rot);dy=u*Math.sin(rot)+dy*Math.cos(rot);}
        const life=kind==='willow'?2.75+rand()*1.60:kind==='peony'?1.18+rand()*.94:1.56+rand()*1.12;
        bursts.push({vx:dx,vy:dy,d:.48+rand()*.72,g:kind==='willow'?30+rand()*10:24+rand()*9,
          w:drift,life,lit:rand(),size:(.6+rand()*.72)*zpersp,color:colors[i%4],tail:kind==='peony'?.087:kind==='willow'?.24:.15});
      }
      return {time,x,y,kind,palette,bursts,tint:colors[1],supply:j%2===0?.39*W:.61*W,drift,seed:j*.923+rand(),soundAt:time+.71+j%3*.12};
    });
  }
  // Exact solution of dv/dt = external acceleration - drag * velocity.
  function point(p,t) {
    t=Math.max(0,t);
    const f=-Math.expm1(-p.d*t)/p.d;
    return [p.vx*f+p.w*(t-f),p.vy*f+(p.g/p.d)*(t-f)];
  }

  function sky(scene,wet,fog) {
    const grad=scene.createLinearGradient(0,0,0,BANK+24);
    for(const [stop,color] of [[0,'#050e1e'],[.58,'#152b42'],[.85,wet?'#445266':'#374760'],[1,'#625d69']])grad.addColorStop(stop,color);
    scene.fillStyle=grad;scene.fillRect(0,0,W,H);
    const haze=scene.createRadialGradient(417,356,7,417,356,290);
    haze.addColorStop(0,wet?'#836e73aa':'#ae776c57');haze.addColorStop(1,'#82606a00');
    scene.fillStyle=haze;scene.fillRect(0,95,W,BANK-95);
    const rand=rng(0x1bc030b3);
    for(let i=0;i<103;i++){
      const x=rand()*W,y=22+rand()*260;
      if(rand()<(wet?.56:.15))continue;
      scene.globalAlpha=(.1+rand()*.35)*(1-y/BANK)*(1-fog*.88);
      scene.fillStyle=i%5?'#beceee':'#ffe4be';
      scene.beginPath();scene.arc(x,y,.31+rand()*.68,0,tau);scene.fill();
    }
    scene.globalAlpha=1;
    // Broad, translucent cloud paths: no white flash nor rectangular texture.
    for(let i=0;i<11;i++){
      const x=rand()*W, y=47+rand()*260,width=98+rand()*205;
      const cloud=scene.createRadialGradient(x,y,2,x,y,Math.max(32,width*.49));
      cloud.addColorStop(0,wet?'#75738428':'#6e748b19');cloud.addColorStop(1,'#75738400');
      scene.save();scene.translate(x,y);scene.scale(1,.16+rand()*.1);scene.translate(-x,-y);
      scene.fillStyle=cloud;scene.fillRect(x-width/2,y-width/2,width,width);scene.restore();
    }
  }

  const far=[[0,274],[49,260],[103,276],[161,248],[232,268],[282,259],[357,286],[427,267],[488,265],[527,281],[606,254],[670,225],[740,245],[794,229],[864,249]];
  const near=[[0,276],[44,278],[85,298],[122,287],[173,309],[214,305],[252,320],[324,336],[382,328],[455,349],[493,343],[548,335],[608,309],[666,324],[720,300],[769,302],[811,283],[864,289]];
  function outline(ctx,points,fill,bottom) {
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i], [px,py]=points[i-1];
      ctx.bezierCurveTo(lerp(px,x,.36),py,lerp(px,x,.65),y,x,y);
    }
    ctx.lineTo(W,bottom);ctx.lineTo(0,bottom);ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();
  }
  function box(ctx,x,y,w,h,fill) {ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
  function glow(ctx,x,y,r,rgb,a) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+rgb+','+a+')');g.addColorStop(1,'rgba('+rgb+',0)');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function shore(ctx,fog,wet) {
    const farTone=ctx.createLinearGradient(0,220,0,BANK);
    farTone.addColorStop(0,fog>.5?'#394456':'#27374b');farTone.addColorStop(1,'#233346');
    outline(ctx,far,farTone,BANK);
    const nearTone=ctx.createLinearGradient(0,275,0,BANK);
    nearTone.addColorStop(0,'#182637');nearTone.addColorStop(1,'#0c1925');
    outline(ctx,near,nearTone,BANK+1);
    const sea=ctx.createLinearGradient(0,BANK,0,H);
    sea.addColorStop(0,'#202c3e');sea.addColorStop(.15,'#122433');sea.addColorStop(1,'#050f1b');
    ctx.fillStyle=sea;ctx.fillRect(0,BANK,W,H-BANK);
    const rand=rng(55801),lamps=[];
    // Fixed clusters of pitched roofs, boat sheds and warm windows along the
    // far bank. Floating lights and water move separately from the shoreline.
    for(let i=0;i<150;i++){
      const x=rand()*W, depth=rand();
      if(x>325 && x<569 && depth>.56)continue;
      const w=2+rand()*11, h=2+rand()*10, y=BANK-3-depth*(x<230||x>691?53:19);
      const tint=i%3?'#13202b':'#25303a';
      if(i%4){
        box(ctx,x,y-h,w,h,tint);
        ctx.fillStyle=i%7?'#111b27':'#303038';
        ctx.beginPath();ctx.moveTo(x-1,y-h+.4);ctx.lineTo(x+w*.47,y-h-1.8-h*.2);ctx.lineTo(x+w+1,y-h+.3);ctx.fill();
      }
      const lit=rand();
      if(lit>.26){
        const color=lit>.92?'#f5a586':lit>.72?'#ffd291':lit>.52?'#efd6b1':'#9cbfd3';
        ctx.globalAlpha=(.46+rand()*.53)*(1-fog*.49);
        box(ctx,x+1,y-1,1.1+rand()*1.7,.8+rand()*.64,color);
        if(lit>.78){glow(ctx,x+1,y,4.8,'248,183,111',.17);if(y>BANK-12)lamps.push([x+1,color,2+rand()*7,rand()*tau]);}
      }
      ctx.globalAlpha=1;
    }
    // Distant cable-stayed silhouette at the channel entrance, not a geospatial replica.
    ctx.save();ctx.translate(631,349);
    ctx.strokeStyle='#141d2c';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(99,-8,233,-3);ctx.stroke();
    ctx.strokeStyle=fog>.5?'#526179':'#3d4c62';ctx.lineWidth=1.2;
    for(const [cx,he] of [[71,44],[164,52]]){
      ctx.beginPath();ctx.moveTo(cx-2,12);ctx.lineTo(cx-2,-he);ctx.lineTo(cx+2,-he);ctx.lineTo(cx+2,12);ctx.stroke();
      ctx.lineWidth=.55;
      for(let n=1;n<=5;n++){
        ctx.beginPath();ctx.moveTo(cx,-he+n*4);ctx.lineTo(cx-7-n*6,-4);ctx.moveTo(cx,-he+n*4);ctx.lineTo(cx+7+n*6,-4);ctx.stroke();
      }
      ctx.lineWidth=1.2;box(ctx,cx-1,-he-.5,1.6,1.3,'#f49978');
    }
    for(let x=9;x<235;x+=17){box(ctx,x,-5,1.35,1,'#e9ba82');lamps.push([631+x,'#ffc688',2,x*.012]);}
    ctx.restore();
    box(ctx,0,BANK-1,W,1,'#536471');
    ctx.globalAlpha=wet?.11:.055;
    for(let i=0;i<320;i++){
      const y=BANK+rand()*(H-BANK),x=rand()*W,w=4+rand()*63*(y-BANK)/(H-BANK);
      box(ctx,x,y,w,(y-BANK)*.013+.32,i%4?'#7b97a5':'#020e17');
    }
    ctx.globalAlpha=1;
    return lamps;
  }
  function foreground(ctx) {
    const stone=ctx.createLinearGradient(0,H-44,0,H);
    stone.addColorStop(0,'#1c2730');stone.addColorStop(1,'#0a1019');
    ctx.fillStyle=stone;ctx.beginPath();ctx.moveTo(0,H-32);ctx.lineTo(W,H-4);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
    ctx.strokeStyle='#4d5258';ctx.lineWidth=1;ctx.stroke();
    for(const [x,y,w] of [[33,H-37,15],[184,H-29,12],[766,H-16,9]]){
      const metal=ctx.createLinearGradient(x-w,y,x+w,y);
      for(const [t,c] of [[0,'#0a1018'],[.35,'#303d45'],[.65,'#1e2a34'],[1,'#070d15']])metal.addColorStop(t,c);
      ctx.fillStyle=metal;ctx.fillRect(x-w/2,y-4,w,29);
      ctx.beginPath();ctx.ellipse(x,y-5,w*.62,w*.23,0,0,tau);ctx.fill();
    }
    ctx.strokeStyle='#1d2833';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(39,H-32);ctx.quadraticCurveTo(105,H-9,184,H-23);ctx.stroke();
  }
  function smokeSprite() {
    const c=document.createElement('canvas');c.width=c.height=96;const p=c.getContext('2d');
    if(!p)return c;
    const rand=rng(579024);
    for(let i=0;i<22;i++){
      const x=27+rand()*44,y=26+rand()*46,r=8+rand()*16;
      glow(p,x,y,r,i%4?'132,145,168':'197,171,151',.11+rand()*.13);
    }
    return c;
  }

  function createRenderer(canvas,options) {
    const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return null;
    const bg=document.createElement('canvas');const base=bg.getContext('2d',{alpha:false});if(!base)return null;
    const fore=document.createElement('canvas');const near=fore.getContext('2d');if(!near)return null;
    const smoke=smokeSprite();let lamps=[], lastDpr=0;
    const halos=['255,164,90','255,113,89','141,165,255','152,238,189'].map(rgb=>{
      const c=document.createElement('canvas');c.width=c.height=24;
      const g=c.getContext('2d');if(g)glow(g,12,12,12,rgb,.78);return c;
    });
    const data=show(options.day,options.weather?.wind), wet=options.weather?.wet||0, fog=options.weather?.fog||0;
    const ripples=Array.from({length:31},(_,i)=>{const rnd=rng(17891*i+4100);return [rnd()*W,rnd(),rnd()*tau,.3+rnd()*.8];});
    function size() {
      const rect=canvas.getBoundingClientRect();
      const quarter=options.lite?.()?1.05:1.65;
      const density=Math.min(quarter,window.devicePixelRatio||1),dpr=clamp(rect.width*density/W,.36,1.45);
      if(Math.abs(dpr-lastDpr)<.02)return;
      lastDpr=dpr;canvas.width=bg.width=fore.width=Math.round(W*dpr);canvas.height=bg.height=fore.height=Math.round(H*dpr);
      base.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
      near.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
      sky(base,wet,fog);lamps=shore(base,fog,wet);foreground(near);
    }
    function reflection(x,y,glowPower,color,t) {
      const count=18, center=BANK+Math.min(126,(BANK-y)*.47);
      for(let i=0;i<count;i++){
        const p=i/(count-1),rowY=lerp(BANK+3,center+35,p);
        const size=(10+76*p)*(1+.53*Math.sin(p*57+t*5));
        const jitter=(2+21*p)*Math.sin(i*2.6+t*(2+p));
        ctx.globalAlpha=glowPower*(1-p*.78)*(.32+.64*Math.pow(Math.sin(t*4+i*2.2),2));
        box(ctx,x-size/2+jitter,rowY,size,.7+p*1.85,color);
        ctx.globalAlpha*=.82;
        box(ctx,x-size*.17-jitter*.49,rowY+1.4,size*.32,.55+p*.97,'#fff0c9');
      }
      ctx.globalAlpha=1;
    }
    function paintState(t,still=false) {
      size();
      ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(bg,0,0);
      ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
      const seaTime=still?0:t;
      for(const [x,color,size,q] of lamps)for(let j=0;j<5;j++){
        const sway=Math.sin(q+j*2.4+seaTime*(2+j*.21));
        ctx.globalAlpha=(.092-j*.012)*(.7+.3*sway);
        box(ctx,x-(size+j*2)/2+sway*(j+1.5),BANK+3+j*(3+j*.52),size+j*2,.65,color);
      }
      for(const [x,v,q,s] of ripples){
        const y=BANK+8+v*v*(H-BANK-7), fade=(1-v)*.095;
        ctx.globalAlpha=fade*(.45+.55*Math.sin(q+t*.8)**2);
        box(ctx,x+Math.sin(t*.7+q)*13,y,8+51*v*s,.42+v*.91,'#899daf');
      }
      ctx.globalAlpha=1;
      for(const shot of data){
        const age=t-shot.time;
        if(age< -1.05||age>7.4)continue;
        if(age<0){
          const u=clamp((age+1.05)/1.05), e=1-(1-u)**1.64, x=lerp(shot.supply,shot.x,u), y=lerp(BANK-4,shot.y,e);
          const v=clamp(u-.075), xp=lerp(shot.supply,shot.x,v), yp=lerp(BANK-4,shot.y,1-(1-v)**1.64);
          ctx.lineCap='round';ctx.strokeStyle=shot.tint;ctx.globalAlpha=.32+.23*u;ctx.lineWidth=1.15;
          ctx.beginPath();ctx.moveTo(xp,yp);ctx.lineTo(x,y);ctx.stroke();
          ctx.globalAlpha=.78;box(ctx,x-.7,y-.7,1.4,1.4,'#ffebd3');ctx.globalAlpha=1;continue;
        }
        const cloudFade=smooth(.13,.74,age)*(1-smooth(2.7,7.4,age))*(wet?.78:1);
        if(cloudFade>.02){
          const r=37+Math.min(age,6)*25, dx=shot.drift*age*.69;
          ctx.globalAlpha=cloudFade*.44;
          ctx.drawImage(smoke,shot.x-r/2+dx,shot.y-r/2-9*age,r,r*.62);
          ctx.globalAlpha=cloudFade*.27;
          ctx.drawImage(smoke,shot.x-r*.34+dx+25,shot.y-r*.39-8*age,r*.84,r*.52);
        }
        ctx.globalAlpha=1;
        const power=smooth(0,.14,age)*(1-smooth(.47,3.8,age));
        if(power>.012){
          reflection(shot.x+shot.drift*age*.5,shot.y,power*.38,shot.tint,seaTime);
          const bloom=20+34*age;
          ctx.globalAlpha=power*.11;ctx.drawImage(smoke,shot.x-bloom/2,shot.y-bloom/2,bloom,bloom);ctx.globalAlpha=1;
        }
        if(age>4.35)continue;
        ctx.lineCap='round';
        const step=options.lite?.()?2:1;
        for(let i=0;i<shot.bursts.length;i+=step){
          const p=shot.bursts[i];
          if(age>p.life)continue;
          const [x,y]=point(p,age), [u,v]=point(p,age-p.tail);
          if(shot.y+y>BANK-3)continue;
          const ember=(1-smooth(.22,1,age/p.life))*(.78+.22*Math.sin(age*(9+9*p.lit)+p.lit*7)**2);
          if(i%6===0){
            const r=5+p.size*4;
            ctx.globalAlpha=ember*.59;
            ctx.drawImage(halos[shot.palette],shot.x+x-r/2,shot.y+y-r/2,r,r);
          }
          ctx.globalAlpha=ember*(still?.79:.94);
          ctx.strokeStyle=p.color;
          ctx.lineWidth=(.69+p.size*.85)*(1-.43*age/p.life);
          ctx.beginPath();ctx.moveTo(shot.x+u,shot.y+v);ctx.lineTo(shot.x+x,shot.y+y);ctx.stroke();
          if(p.lit>.32){
            ctx.globalAlpha=ember*.81;const r=p.size*.84;
            box(ctx,shot.x+x-r/2,shot.y+y-r/2,r,r,'#fff3cf');
          }
        }
        ctx.globalAlpha=1;
      }
      ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(fore,0,0);
    }
    return {paint:paintState,data};
  }

  function availability(core, calendar) {
    const s=core?.getSave?.();
    if(core?.mode!=='free'||!s||!calendar)return null;
    const event=calendar.event(s.day);
    if(event?.id!==ID)return null;
    const weather=calendar.weather(s.day), schedule=calendar.fireworks(s.day);
    return {day:s.day,date:calendar.date(s.day),slot:s.rpg?.timeSlot,weather,status:schedule.status,
      ready:s.rpg?.timeSlot===3&&schedule.status==='open'};
  }
  function install(scene,{core,calendar,onEnter}) {
    const now=availability(core,calendar);
    if(!scene||!now)return;
    const card=document.createElement('section');
    card.className='channel-fireworks-card';
    const h=document.createElement('h3');h.textContent='尾道水道の花火大会';
    const p=document.createElement('p');
    p.textContent=now.status==='postponed'?'悪天候のため明日21:00に順延します。'
      :now.status==='cancelled'?'順延日も悪天候のため今年は中止です。'
      :now.ready?'岸壁から眺める、年に一度の打ち上げ。無料、時間消費なし。'
      :'見ごろは夜21:00。この時間には打ち上がりません。';
    card.dataset.fireworksAvailability=now.ready?'ready':now.status;
    card.append(h,p);
    if(now.ready){
      const b=document.createElement('button');
      b.type='button';b.className='mg-btn cyan';b.id='quayFireworks';b.textContent='岸壁で花火を見る';
      b.onclick=()=>{if(b.isConnected&&availability(core,calendar)?.ready)onEnter();};
      card.append(b);
    }
    scene.after(card);
  }
  function mount(host,{core,calendar,onBack}) {
    const now=availability(core,calendar);
    if(!now?.ready)return null;
    host.className='channel-fireworks';
    host.innerHTML=`
      <div class="channel-fireworks-heading"><div><small>尾道水道 ／ 夜の岸壁</small><h2>花がひらく、水道の夜。</h2></div><span class="channel-fireworks-time"></span></div>
      <figure class="channel-fireworks-figure">
        <canvas role="img" aria-label="陸の灯りが映る尾道水道に、菊や柳の花火が開く夜景"></canvas>
        <figcaption>向島をのぞむ岸壁から。火花のあとに、煙が風に流れます。</figcaption>
      </figure>
      <p id="channelFireworksState" role="status" aria-atomic="true"></p>
      <div class="channel-fireworks-controls">
        <button class="mg-btn cyan" id="channelFireworksPlay" type="button">花火を再生</button>
        <button class="mg-btn dark" id="channelFireworksAudio" type="button" aria-pressed="false">花火の音：なし</button>
        <button class="mg-btn dark" id="channelFireworksBack" type="button">海岸通りに戻る</button>
      </div>
      <p class="channel-fireworks-note">約20秒。鑑賞で時刻や所持金は変わりません。演出を軽減している場合は、静止画で鑑賞できます。</p>`;
    host.querySelector('.channel-fireworks-time').textContent=now.date.shortLabel+' · 21:00 · '+now.weather.label;
    const canvas=host.querySelector('canvas'), state=host.querySelector('#channelFireworksState');
    const play=host.querySelector('#channelFireworksPlay'), audio=host.querySelector('#channelFireworksAudio'), back=host.querySelector('#channelFireworksBack');
    const media=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const mild=()=>Boolean(media?.matches||core.getSave().settings?.flashLevel==='mild');
    const soundAllowed=()=>!mild()&&Boolean(core.getSave().settings?.sound)&&core.getSave().settings?.ambience!==false;
    let renderer=null;
    try{renderer=createRenderer(canvas,{...now,lite:()=>canvas.clientWidth<500});}catch(_){}
    let t=0, last=null, frame=0, playing=false, disposed=false, withSound=false;
    let poster=2.37; const stills=[2.37,5.48,8.32,11.61,15.95];
    const detachFrame=()=>{if(frame)cancelAnimationFrame(frame);frame=0;last=null;};
    function draw() {if(renderer)renderer.paint(mild()?poster:t,!playing);}
    function sync() {
      const mode=!renderer?'fallback':mild()?'still':playing?'playing':t>=END?'ended':t>0?'paused':'ready';
      host.dataset.fireworksState=mode;
      play.disabled=!renderer;
      play.textContent=mild()?'次の花火の静止画':playing?'一時停止':t>0&&t<END?'再開する':t>=END?'もう一度見る':'花火を再生';
      audio.disabled=!renderer||!soundAllowed();
      if(audio.disabled)withSound=false;
      audio.setAttribute('aria-pressed',String(withSound));
      audio.title=audio.disabled?'動きの軽減、無音または環境音の設定に合わせています。':'小さな遠い打ち上げ音を鳴らします。';
      audio.textContent=withSound?'花火の音：あり':'花火の音：なし';
      state.textContent=!renderer?'夜景を表示できません。海岸を照らす灯りの向こうで、菊、輪、柳の花火が上がります。'
        :mode==='still'?'静止画で鑑賞中。菊、輪、柳の花火を切り替えられます。'
        :mode==='playing'?'上がった火花と、水面の光をお楽しみください。'
        :mode==='ended'?'打ち上げが終わり、港に静けさが戻りました。'
        :mode==='paused'?'花火を一時停止しました。':'遠くから引いて見る夜景。準備ができたら再生してください。';
    }
    function step(ms) {
      frame=0;
      if(disposed||!playing||document.hidden)return;
      if(mild()){syncMotion();return;}
      const prior=t;
      if(last!==null)t=Math.min(END,t+Math.min(.055,(ms-last)/1000));
      last=ms;
      if(withSound&&soundAllowed())for(const [i,shot] of renderer.data.entries()){
        // Only four quiet distant reports; no queued or looping sound.
        if(i!==2&&i!==5&&prior<shot.soundAt&&t>=shot.soundAt){
          core.sfx?.tone?.(71+i*4,.23,'sine',.035,37,0,.07);
        }
      }
      draw();
      if(t<END)frame=requestAnimationFrame(step);
      else{playing=false;last=null;sync();}
    }
    function syncMotion(){
      if(mild()){playing=false;detachFrame();}
      draw();sync();
    }
    function visibility(){
      detachFrame();
      if(document.hidden){if(playing){playing=false;sync();}}
    }
    play.onclick=()=>{
      if(!renderer||disposed)return;
      if(mild()){
        poster=stills[(stills.indexOf(poster)+1)%stills.length];draw();return;
      }
      if(playing){playing=false;detachFrame();sync();return;}
      if(t>=END)t=0;
      playing=true;sync();frame=requestAnimationFrame(step);
    };
    audio.onclick=()=>{
      if(!soundAllowed()||disposed||!renderer)return;
      withSound=!withSound;if(withSound)core.sfx?.init?.();sync();
    };
    back.onclick=()=>{if(!disposed)onBack();};
    const resize=()=>{if(!playing)draw();};
    const ro=window.ResizeObserver?new ResizeObserver(resize):null;
    ro?.observe(canvas);window.addEventListener('resize',resize);
    media?.addEventListener?.('change',syncMotion);
    document.addEventListener('visibilitychange',visibility);
    // Even with motion enabled, the first impression is a calm, still harbor.
    draw();sync();
    return {dispose(){
      disposed=true;playing=false;detachFrame();ro?.disconnect();window.removeEventListener('resize',resize);
      media?.removeEventListener?.('change',syncMotion);document.removeEventListener('visibilitychange',visibility);
    }};
  }
  globalThis.__JUN_CHANNEL_FIREWORKS=Object.freeze({ID,show,point,availability,install,mount});
})();
