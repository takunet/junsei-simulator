/* Offline view of Onomichi's channel. Scene coordinates and randomness have
   no connection to casting, fish selection, or the saved game. */
(() => {
  'use strict';
  const H = .405;
  const palette = [
    {sky:['#578ba5','#bed1cc','#f2d9b7'], sun:'#ffe9b8', hills:['#718f91','#4d6c66','#334d46'], water:[[.105,.235,.247],[.375,.529,.541],[.97,.82,.60]], lamp:0},
    {sky:['#407f9f','#91b9c4','#c5d8cc'], sun:'#fff1cc', hills:['#7a9da3','#5d827c','#466862'], water:[[.105,.275,.286],[.323,.538,.581],[.91,.93,.71]], lamp:0},
    {sky:['#485b82','#bb7e80','#ffcca0'], sun:'#ffe4a9', hills:['#977779','#635c70','#474553'], water:[[.143,.214,.257],[.476,.458,.524],[1,.69,.446]], lamp:.29},
    {sky:['#131d31','#31415b','#716678'], sun:'#e2d3b5', hills:['#485069','#313d51','#26364a'], water:[[.078,.129,.191],[.225,.282,.375],[.70,.57,.59]], lamp:.84},
    {sky:['#10172a','#23304b','#47526c'], sun:'#cbdaf1', hills:['#364765','#28374d','#1b2d40'], water:[[.055,.102,.162],[.162,.227,.313],[.55,.63,.79]], lamp:.98}
  ];
  const rainy={sky:['#374c59','#6c7d82','#acaaa0'],sun:'#d7d6ba',hills:['#7e8d8b','#60716e','#475a58'],water:[[.10,.195,.214],[.32,.411,.423],[.66,.69,.64]],lamp:.31};
  const bases = new Set(['setup','air','wait','bite','fight','landed','miss']);
  const rigs = new Set(['float','jig','minnow']);
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
  const num=(n,d=0)=>typeof n==='number'&&Number.isFinite(n)?n:d;
  const seedRng=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
  const rgba=(r,g,b,a)=>'rgba('+[r,g,b,a].join(',')+')';
  const rgb=a=>'rgb('+a.map(n=>Math.round(clamp(n)*255)).join(',')+')';
  const mix=(a,b,f)=>a+(b-a)*f;
  const wind=(x,t)=>Math.sin(x*4.9+t*.69)*.67+Math.sin(x*8.2-t*1.17)*.33;
  const smooth=x=>{const z=clamp(x);return z*z*(3-2*z);};
  const defaultView={phase:'setup',distance:.44,tension:0,stamina:1,pull:0,drift:0,depth:0,baitPulse:0,baitStrength:0,biteStrength:0,fishId:null,rig:'float',elapsed:0,reel:false,lineSlips:false};

  function poly(c, pts, fill, outline, width=1){
    c.beginPath();
    c.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
    c.closePath();c.fillStyle=fill;c.fill();
    if(outline){c.strokeStyle=outline;c.lineWidth=width;c.stroke();}
  }
  function line(c,a,b,shade,width=1){
    c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=shade;c.lineWidth=width;c.stroke();
  }
  function ell(c,x,y,rx,ry,fill,rot=0){
    c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot,0,Math.PI*2);c.fillStyle=fill;c.fill();
  }
  function grad(c,x,y,toX,toY,stops){
    const g=c.createLinearGradient(x,y,toX,toY);
    for(const [i,col] of stops)g.addColorStop(i,col);
    return g;
  }
  function glow(c,x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    const rgbStem=col.slice(0,7), alpha=parseInt(col.slice(7,9)||'ff',16);
    g.addColorStop(0,col);
    g.addColorStop(.42,rgbStem+Math.round(alpha*.32).toString(16).padStart(2,'0'));
    g.addColorStop(.77,rgbStem+Math.round(alpha*.057).toString(16).padStart(2,'0'));
    g.addColorStop(1,rgbStem+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }

  const vs='attribute vec2 p;varying vec2 uv;void main(){uv=(p+1.)*.5;gl_Position=vec4(p,0.,1.);}';
  const fs=`
    precision mediump float;
    varying vec2 uv;
    uniform float time, aspect, lightX, dark, storm, detail;
    uniform vec3 nearCol, skyCol, sunCol;
    void main(){
      float sy=.595-uv.y;
      if(sy<-.003) discard;
      vec2 screen=vec2((uv.x-.5)*aspect, max(.008,sy)*1.58);
      vec2 q=vec2(screen.x,1.)/(.043+screen.y);
      float swell=sin(q.y*6.4+q.x*.65+time*1.07);
      float surge=sin(q.y*11.7-q.x*1.81-time*1.74+swell*.43);
      float crossSea=sin(q.x*12.1+q.y*7.2+time*.91);
      float overlap=sin(q.x*9.-q.y*24.6+time*2.8+crossSea*.72);
      float angle=(.37*swell+.29*surge+.09*crossSea+.21*overlap);
      float fade=smoothstep(.022,.118,sy);
      float far=1.-smoothstep(.017,.44,sy+angle*.019);
      float crest=smoothstep(.19,.61,angle);
      vec3 col=mix(nearCol,skyCol,.28+far*.53);
      col=mix(col,nearCol*.78,(1.-fade)*.59);
      col+=skyCol*angle*fade*.24;
      float beam=1.-smoothstep(.036,.225,abs(uv.x-lightX+angle*.034));
      float sheen=pow(max(.0, .5+angle*.80),5.);
      col+=sunCol*(crest*.045+sheen*beam*.62)*fade*(1.-storm*.76);
      if(detail>.5){
        float ripple=sin(q.y*41.6+crossSea*2.4+q.x*5.2-time*3.7);
        col+=skyCol*(ripple*.014+smoothstep(.92,1.,ripple)*crest*.075)*fade;
      }
      float shore=smoothstep(.4,.59,sy)*(1.-smoothstep(.11,.43,uv.x));
      col=mix(col,nearCol*.65,shore*.67);
      float harbor=(.46+.28*surge+.22*swell)*smoothstep(.76,.99,
        sin(uv.x*174.+swell*.24+surge*.38))*smoothstep(-.45,.28,overlap);
      col+=vec3(.72,.43,.22)*harbor*dark*(1.-smoothstep(.023,.25,sy))*.23;
      float edge=1.-smoothstep(.25,.76,abs(uv.x-.5));
      gl_FragColor=vec4(col*(.84+.16*edge),smoothstep(-.003,.003,sy));
    }`;
  function createWater(canvas){
    let gl;
    try{gl=canvas.getContext('webgl',{alpha:true, antialias:false, depth:false, stencil:false, premultipliedAlpha:false});}
    catch(_){return null;}
    if(!gl)return null;
    const shaders=[];
    const compile=(kind,source)=>{
      const shader=gl.createShader(kind);if(!shader)throw new Error('shader');
      shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error('compile');
      return shader;
    };
    const program=gl.createProgram();
    try{
      gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));
      gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('link');
    }catch(_){
      for(const shader of shaders)gl.deleteShader(shader);
      gl.deleteProgram(program);return null;
    }
    for(const shader of shaders)gl.deleteShader(shader);
    const attrs=gl.getAttribLocation(program,'p');
    const loc=Object.fromEntries(['time','aspect','lightX','dark','storm','detail','nearCol','skyCol','sunCol'].map(k=>[k,gl.getUniformLocation(program,k)]));
    const vbo=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    return {
      draw(t,w,h,a,p,wet,light,detail){
        gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.enableVertexAttribArray(attrs);gl.vertexAttribPointer(attrs,2,gl.FLOAT,false,0,0);
        gl.uniform1f(loc.time,t);gl.uniform1f(loc.aspect,a);gl.uniform1f(loc.lightX,light);
        gl.uniform1f(loc.dark,p.lamp);gl.uniform1f(loc.storm,wet);gl.uniform1f(loc.detail,detail?1:0);
        gl.uniform3fv(loc.nearCol,p.water[0]);gl.uniform3fv(loc.skyCol,p.water[1]);gl.uniform3fv(loc.sunCol,p.water[2]);
        gl.drawArrays(gl.TRIANGLES,0,3);
      },
      dispose(){gl.deleteProgram(program);gl.deleteBuffer(vbo);gl.getExtension('WEBGL_lose_context')?.loseContext();}
    };
  }

  function background(c,w,h,p,slot,wet,light){
    const hy=h*H,sx=w*light,sy=h*(slot===2?.277:slot>=3?.129:.173);
    c.fillStyle=grad(c,0,0,0,hy,[[0,p.sky[0]],[.61,p.sky[1]],[1,p.sky[2]]]);c.fillRect(0,0,w,h);
    if(wet<.7){
      glow(c,sx,sy,h*(slot>=3?.139:.237),p.sun+(slot>=3?'46':'8b'));
      ell(c,sx,sy,h*(slot===2?.035:.018),h*(slot===2?.034:.017),p.sun+(wet? '88':'ed'));
    }
    const r=seedRng(7361);
    const cloudLight=slot>=3?[115,124,153]:slot===2?[232,179,154]:[245,236,216];
    const cloudShade=slot>=3?[28,42,63]:slot===2?[111,94,120]:[111,142,155];
    // Soft, thin banks with separate shaded undersides rather than isolated
    // discs. Rasterised only when the layout/palette changes.
    for(let i=0;i<(slot>=3?15:107);i++){
      const f=r(), x=(r()*1.18-.09)*w,y=hy*(.063+r()*.86),rx=(.037+r()*.24)*w;
      const ry=(.004+r()*.017)*h*(1.28+wet*.45);
      if(slot>=3&&!wet&&i<11)ell(c,x,y,.5+r()*.65,.5,rgba(227,233,248,.35+r()*.35));
      c.save();c.translate(x,y);c.rotate((r()-.51)*.041);c.scale(rx,ry);
      const haze=c.createRadialGradient(-.16,-.13,.04,0,0,1);
      const tint=(i%3===0?cloudShade:cloudLight);
      haze.addColorStop(0,rgba(...tint,(.026+f*.057)*(1.19-.31*wet)));
      haze.addColorStop(.72,rgba(...tint,(.009+f*.028)*(1.13-.29*wet)));
      haze.addColorStop(1,rgba(...tint,0));
      c.fillStyle=haze;c.fillRect(-1,-1,2,2);
      c.restore();
    }
    const freq=x=>.58*Math.sin(x*4.84+.45)+.26*Math.sin(x*9.88+1.7)+.16*Math.sin(x*18.1+.9);
    function hillY(x,k){
      const u=x/w, west=Math.exp(-Math.pow((u-.09)*4.9,2)), east=Math.exp(-Math.pow((u-.84)*5.5,2));
      return hy-h*(.012+(.050*west+.071*east+.025*freq(u+k*.12))*(1+k*.24)+k*.016);
    }
    for(let k=2;k>=0;k--){
      const col=p.hills[2-k];
      c.beginPath();c.moveTo(-4,hy+2);
      for(let i=-1;i<=107;i++){
        const x=w*i/105;
        c.lineTo(x,hillY(x,k));
      }
      c.lineTo(w+10,hy+2);c.closePath();
      c.fillStyle=grad(c,0,hy-h*.17,0,hy,[[0,col],[.79,col],[1,p.hills[Math.max(0,1-k)]]]);
      c.fill();
      if(k===0){
        for(let i=0;i<280;i++){
          const x=r()*w,y=mix(hillY(x,k)+h*.009,hy-h*.016,r());
          if(y<hillY(x,k)||y>hy-h*.009)continue;
          const s=(1+r()*3)*w/540;
          ell(c,x,y,s*2.1,s*.76,i%4===0?'#b5b79821':'#263e3c27');
        }
      }
    }
    // At the foot of the slopes, scrub and old retaining walls catch the
    // light separately from the wooded ridges and the harbour roofs.
    c.beginPath();c.moveTo(0,hy+1);
    for(let i=0;i<=86;i++){
      const xx=i*w/86, edge=hy-h*(.007+.004*Math.abs(wind(i*.127,3.1))+.012*Math.sin(i*.111+.5)**2);
      c.lineTo(xx,edge);
    }
    c.lineTo(w,hy+1);c.closePath();
    c.fillStyle=grad(c,0,hy-h*.063,0,hy+1,[[0,p.hills[1]],[.57,p.hills[2]],[1,p.lamp>.68?'#596368':'#83846f']]);c.fill();
    // The shoreline sits below the wooded hill. All roof and shed
    // silhouettes are original, and no map or photo is loaded.
    for(let i=0;i<114;i++){
      const x=r()*w,u=x/w;
      const b=(1.6+r()*6.9)*w/620, y=hy-h*(.008+r()*.024);
      const tall=(1+r()*3.8)*h/390,bh=tall*(u>.36&&u<.64?1.8:1);
      const cols=wet?['#77796d','#858579','#9b9885']:['#a5a293','#9d9d8b','#d6ba9a','#877e72'];
      c.globalAlpha=slot>=3?.57:.79;c.fillStyle=cols[i%cols.length];c.fillRect(x,y-bh,b,bh);
      const cap=y-bh-b*.248, brim=y-bh+.32, dx=b*(i%2===0?.105:-.14);
      poly(c,[[x-b*.11,brim],[x+b*.35+dx,cap],[x+b*.91+dx,cap+.06],[x+b*1.12,brim]],i%4<2?'#525c64':'#726263');
      poly(c,[[x+b*.34+dx,cap],[x+b*.91+dx,cap+.06],[x+b*.73,brim],[x+b*.13,brim]],i%3?'#8e817998':'#a89a875e');
      c.fillStyle='#38464b5e';c.fillRect(x+b*.72,y-bh+.26,b*.28,Math.max(.7,bh-.3));
      if(b>3&&bh>3){
        for(let j=0;j<2;j++){
          c.fillStyle=slot>=2&&(i+j)%3===1?'#ffdf9fd1':'#354f58a3';
          c.fillRect(x+b*(.18+j*.35),y-bh*.71,Math.max(.7,b*.14),Math.max(.62,bh*.22));
        }
      }
      c.globalAlpha=1;
    }
    c.fillStyle=grad(c,0,hy-h*.067,0,hy,[[0,'#eacdb500'],[1,wet?'#a1aaa673':'#f5d4b235']]);c.fillRect(0,hy-h*.067,w,h*.068);
    line(c,[0,hy-.9],[w,hy-.9],slot>=3?'#ad977a7d':'#9a9377',1.55);
  }

  function fallbackWater(c,w,h,t,p,wet,light){
    const y0=h*H;
    c.fillStyle=grad(c,0,y0,0,h,[[0,rgb(p.water[0].map((v,i)=>v*.42+p.water[1][i]*.58))],
      [.13,rgb(p.water[1].map((v,i)=>v*.68+p.water[0][i]*.32))],[1,rgb(p.water[0])]]);
    c.fillRect(0,y0,w,h-y0);
    const rng=seedRng(563);
    c.lineCap='round';
    for(let i=0;i<530;i++){
      const f=Math.pow(rng(),2.4), l=(.005+rng()*.103)*w*(.41+f*.78);
      const x=(rng()*1.12-.06)*w;
      const yy=y0+(h-y0)*f+wind(x/w,t+i*.04)*h*.012*f;
      const alpha=.032+rng()*.085+(1-wet)*Math.max(0,1-5*Math.abs(x/w-light))*.116;
      const o=rng()*4.8;
      line(c,[x+o,yy],[x+l+o,yy+h*f*.0028*wind(i*.2,t)],
        rng()>.39?rgba(237,222,185,alpha):rgba(14,29,41,alpha*1.54),Math.max(.55,h*(.0013+f*.0017)));
    }
  }

  function seawall(c,w,h,p,wet){
    const a=[0,h*.701], b=[w*.85,h*.974];
    const r=seedRng(584);
    // Low diagonal quay wall with a submerged salt line, weathered jointing,
    // mottled granite and a slightly brighter rounded cap in every block.
    poly(c,[[0,a[1]+h*.018],[b[0],b[1]+h*.039],[w,h],[0,h]],
      grad(c,0,a[1],w*.74,h,[[0,'#b0a591'],[.46,'#6e6c5e'],[1,'#353d3b']]));
    poly(c,[[0,a[1]+h*.052],[b[0],b[1]+h*.045],[w,h],[0,h]],'#434f438e');
    c.save();c.beginPath();c.moveTo(0,a[1]);c.lineTo(...b);c.lineTo(w,h);
    c.lineTo(0,h);c.closePath();c.clip();
    c.fillStyle=grad(c,0,a[1],w*.31,h,[[0,'#7f7b6d'],[.66,'#aaa08a'],[1,'#8e8275']]);c.fillRect(0,a[1],w,h);
    const off=h*.180, k=w/h;
    for(let j=0;j<7;j++){
      const y=a[1]-h*.069+j*h*.055;
      const sh=(j-3.1)*w*.034;
      let left=-w*.14+sh;
      for(let i=0;i<7;i++){
        const next=left+w*(.097+r()*.078+Math.max(0,j-1)*.008);
        const d=(r()-.5)*h*.021,b0=y+d;
        const clay=Math.floor(139+r()*24);
        const color=grad(c,left,b0,left+h*.03,b0+h*.054,[
          [0,rgba(clay+6,clay+4,clay-1,.94)],[.23,rgba(clay+16,clay+12,clay+7,.94)],[1,rgba(clay-11,clay-17,clay-25,.94)]]);
        poly(c,[[left,b0],[next,b0+off*(next-left)/w],[next-w*.025,b0+h*.055+off*(next-left)/w],[left-w*.021,b0+h*.056]],color,'#554f46cf',Math.max(.65,k*.69));
        left=next;
      }
    }
    for(let i=0;i<2100;i++){
      const x=r()*w,y=a[1]+r()*(h-a[1]),alpha=.045+r()*.125;
      ell(c,x,y,Math.max(.4,r()*2+w*.0018),Math.max(.32,r()*1.13),i%4===0?rgba(241,230,210,alpha):rgba(47,48,41,alpha),r());
    }
    for(let i=0;i<31;i++){
      const x=r()*w,y=a[1]+x/w*h*.31+r()*h*.022;
      glow(c,x,y,4+r()*w*.054,r()>.52?'#637a4b47':'#404b3b39');
    }
    c.restore();
    line(c,[0,a[1]+1],[b[0],b[1]+1],'#e5d7b276',Math.max(1,h*.006));
    line(c,[0,a[1]+h*.022],[b[0],b[1]+h*.018],'#65675370',Math.max(1,h*.005));
    if(wet||p.lamp){
      c.fillStyle=rgba(17,33,49,wet*.13+p.lamp*.49);
      poly(c,[[0,a[1]],[...b],[w,h],[0,h]],c.fillStyle);
    }
  }

  function backwash(c,w,h,t,shade){
    const r=seedRng(429);
    for(let i=0;i<24;i++){
      const x=(i+r()*.7)*w*.029, f=x/w, z=wind(2+f*32,t*2.4), shift=h*(.009+.009*z);
      const y=h*(.699+f*.321)-shift, l=w*(.012+r()*.033);
      const alpha=(.04+r()*.26)*(1-shade*.67)*(.61+.39*z);
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l*.58,y+l*.10-h*.004,x+l,y+l*h*.321/w);
      c.strokeStyle=rgba(220,229,208,alpha);c.lineWidth=Math.max(.78,h*.0024*(.81+z*.3));c.stroke();
    }
  }

  function ferry(c,w,h,t,p,still){
    const s=Math.min(h/395,w/560)*1.27;
    const u=still?.30:((.3+t*.009)%1.30)-.1;
    const x=w*u, y=h*(H+.025+Math.sin(t*.17)*.003);
    c.save();c.translate(x,y);c.scale(s,s);
    c.globalAlpha=.7+.18*p.lamp;
    glow(c,5,9,19,p.lamp>.6?'#f7ba6221':'#daf3eb31');
    for(let i=0;i<6;i++){
      const d=i*4.25+Math.sin(t*1.1+i)*2;
      line(c,[-19-d,3+i*.71],[16-d*.5,3+i*.42],rgba(211,224,210,.31-i*.033),1.08);
    }
    poly(c,[[-23,-1],[24,-1],[19,4],[-19,4]],grad(c,0,-1,0,5,[[0,'#b48c73'],[1,'#564243']]));
    poly(c,[[-24,-4],[25,-4],[21,1],[-21,1]],'#d0c8ae');
    poly(c,[[-17,-4],[-17,-11],[12,-11],[17,-5],[17,-4]],p.lamp>.55?'#748388':'#c2c5b2');
    poly(c,[[-16,-12],[13,-12],[16,-10],[-18,-10]],'#d7d3bc');
    for(let i=0;i<6;i++){
      c.fillStyle=p.lamp>.65?(i%3!==0?'#e7bf79':'#596065'):'#506169';
      c.fillRect(-14+i*4.55,-9.6,3.36,4.45);
    }
    line(c,[1,-11],[1,-18],'#bab7aa',.68);
    poly(c,[[1,-18],[4.5,-17.2],[1,-16]],'#ab7269');
    if(p.lamp>.66){
      line(c,[-17,3],[-18,9],'#e6b6946b',1.1);
      ell(c,22,-3,.73,.81,'#eef0d8');
    }
    c.restore();
  }

  function wavePoint(view,w,h,clock,eventAge){
    const rough=wind(.73,clock)*h*.007;
    let x=w*(.468+view.pull*.152+view.drift*.168)+Math.sin(clock*.91)*w*.011;
    let y=h*(H+.054+Math.pow(1-view.distance,.73)*.338)+rough*(.3+(1-view.distance)*.8);
    if(view.phase==='setup')return [w*.516,h*.574,h*.781];
    if(view.phase==='air'){
      const ramp=clamp(eventAge/.72);x=mix(w*.65,x,ramp);
      y=mix(h*.64,y,ramp)-h*.31*Math.sin(Math.PI*ramp);
    }
    if(view.phase==='bite')y+=h*(.018+.018*view.biteStrength)*(.64+.36*Math.sin(Math.min(3,eventAge)*16));
    if(view.phase==='fight')y+=h*(.007+.011*view.stamina)*wind(3.13,clock*3.5);
    if(view.phase==='landed'){x=w*.351;y=h*(.79-.22*smooth(eventAge/.6));}
    return [x,y,y];
  }
  function ripple(c,x,y,rx,age,alpha){
    const a=clamp(age),rr=Math.max(.45,rx*(.30+a*1.08));
    c.strokeStyle=rgba(215,232,219,alpha*(1-a));
    c.lineWidth=Math.max(.7,rr*.038*(1-a));
    c.beginPath();c.ellipse(x,y,rr,Math.max(.6,rr*.235),0,0,Math.PI*2);c.stroke();
  }
  function splash(c,w,h,x,y,age,scale,seed,count,drift=0){
    if(age<0||age>.83)return;
    const r=seedRng(seed);
    for(let i=0;i<count;i++){
      const vx=(r()-.5)*w*.25*scale+w*.068*drift, vy=(.17+r()*.26)*h*scale;
      const gravity=.84*h, drag=1.9+r()*.7, life=2*vy/gravity;
      const side=(r()-.5)*h*.045*scale, gleam=.47+r()*.40;
      const at=t=>[x+vx*(1-Math.exp(-drag*t))/drag,y-vy*t+.5*gravity*t*t+side*t];
      if(age<life){
        const q=1-age/life, pos=at(age), trail=at(Math.max(0,age-.028));
        line(c,trail,pos,rgba(211,232,225,gleam*q),Math.max(.55,h*.0036*scale*(.38+.62*q)));
        ell(c,...pos,Math.max(.33,h*.0017*scale*q),Math.max(.26,h*.0011*scale*q),rgba(234,245,235,gleam*q));
      }else if(i%4===0&&age-life<.26){
        const [px,py]=at(life);
        ripple(c,px,py,w*.009*scale,(age-life)/.26,.41);
      }
    }
  }

  const fishTypes=[
    {l:1.02,d:1.0,col:['#30493f','#a6a78a','#f0e2be'],tail:'#9a855b'},
    {l:1.19,d:.74,col:['#786954','#beb08d','#edd9b1'],tail:'#97846b'},
    {l:.86,d:1.29,col:['#55352f','#a45d48','#e2b08e'],tail:'#8c513d'},
    {l:.93,d:1.18,col:['#2c403f','#788876','#d7c9a0'],tail:'#63726b'},
    {l:1.53,d:.46,col:['#635a45','#9e8660','#d8c5a1'],tail:'#7e6d50'},
    {l:1.02,d:1.42,col:['#853c45','#c97874','#ffe0b9'],tail:'#bb625b'}
  ];
  const fishDepth=[0,3.1,6.2,7.7,7.9,7.5,6.7,5.8,4.9,3.7,2.5,1.8,1.5];
  function fish(c,x,y,s,id,t,{effort=.6,lean=0,lift=false,still=false}={}){
    const k=Number.isInteger(id)?clamp(id,0,5):0, f=fishTypes[k];
    // A landed fish spends its last burst in the net, not on the world clock.
    const beat=t*(lift?16:7.3+11*effort)+k*.81;
    const flex=still?0:lift?(k===4?5:2)*effort:4.4*(effort*.74+.26);
    const roll=still?0:Math.sin(beat*.51)*(lift?.47*effort:.16+.31*effort);
    const body=u=>Math.pow(u,1.68)*flex*Math.sin(beat-u*4.8);
    const point=(u,d)=>[-40*u,body(u)+d*(1-Math.abs(roll)*.35)];
    const backbone=fishDepth.map((_,i)=>i/(fishDepth.length-1));
    const top=backbone.map((u,i)=>point(u,-fishDepth[i]));
    const belly=backbone.map((u,i)=>point(u,fishDepth[i]*(i<6?.83:.63)));
    const outline=()=>{c.beginPath();c.moveTo(0,0);
      for(const points of [top,belly.slice().reverse()]){
        for(let i=1;i<points.length;i++){
          const a=points[i-1], b=points[i];
          c.quadraticCurveTo(...a,(a[0]+b[0])/2,(a[1]+b[1])/2);
        }
        c.lineTo(...points[points.length-1]);
      }
      c.closePath();
    };
    c.save();c.translate(x,y);c.scale(s*f.l,s*(lift?Math.max(.68,f.d):f.d));
    c.rotate(lift?-.05+roll*.11:-.68+lean*.25+roll*.37);
    const tail=point(1,0), tailTurn=still?0:Math.cos(beat-4.8)*(lift?.55*effort:.21+.34*effort);
    c.save();c.translate(...tail);c.rotate(tailTurn);
    poly(c,[[1,-1.4],[-8.9,-7.2],[-7.5,-3.9],[-4.8,0],[-8.3,7.1],[1,1.5]],
      grad(c,0,0,-9,2,[[0,f.col[0]],[.58,f.tail],[1,f.tail+'7a']]),f.col[0]+'bb',.48);
    for(const dy of [-5,-3,2,4.7])line(c,[0,0],[-7.2,dy],f.col[2]+'61',.38);
    c.restore();
    if(k!==4){
      poly(c,[point(.34,-6.2),point(.47,-12.9),point(.58,-10.5),point(.74,-3.2)],
        grad(c,-20,-12,-29,-3,[[0,f.tail+'a0'],[1,f.col[0]]]),f.col[0]+'81',.42);
    }
    outline();
    c.fillStyle=grad(c,0,-8+roll*3,0,9+roll*3,[[0,f.col[0]],[.39,f.col[1]],[.69,f.col[2]],[.94,f.col[1]],[1,f.col[0]]]);c.fill();
    c.strokeStyle=f.col[0];c.lineWidth=.51;c.stroke();
    c.save();outline();c.clip();
    const sheen=.22+.21*(.5+roll);
    for(let i=0;i<52;i++){
      const row=Math.floor(i/13), u=.20+((i%13)+(row%2)*.45)*.049, [px,py]=point(u,-4.1+2.3*row);
      c.beginPath();c.ellipse(px,py,1.22,.69,roll*.55,Math.PI*.62,Math.PI*1.5);
      c.strokeStyle=rgba(253,240,188,sheen*(1-u*.54));c.lineWidth=.43;c.stroke();
    }
    c.restore();
    c.beginPath();c.moveTo(...point(.21,-5.8));c.quadraticCurveTo(...point(.34,-.7),...point(.23,5.1));
    c.strokeStyle=f.col[0]+'a4';c.lineWidth=.73;c.stroke();
    if(k!==4){
      poly(c,[point(.28,1),point(.43,1.1),point(.56,6.1+roll*5),point(.39,5.2)],
        grad(c,-12,1,-21,7,[[0,f.col[0]+'b0'],[1,f.tail+'65']]));
    }
    ell(c,-5.5,-2.1,1.74,1.66,'#cabe8e');ell(c,-5.08,-2.05,.94,1.02,'#142026');ell(c,-4.78,-2.48,.31,.32,'#e6e7cd');
    line(c,[-3.1,.82],[0,.03],f.col[0],.58);
    c.restore();
  }

  // The line, fish and rim travel together from the last surface contact.
  // Local coordinates: a 100 x 62 semi-ellipse, tilted toward the seated eye.
  function landingPose(w,h,id,from,age){
    const rise=smooth(age/.72), f=fishTypes[id]||fishTypes[0];
    const radius=Math.min(w*.272,h*.34)*mix(.50,1,rise);
    const u=radius/100, v=u*mix(.47,1,rise);
    // Leave room for the forked tail at full flex, including deep-bodied bream.
    const size=Math.min(84/(27*f.l),88/Math.hypot(21*f.l,24*f.d)), head=24*f.l*size;
    const cx=clamp(mix(from[0]*w-head*u,w*.38,rise),104*u,w-104*u);
    const cy=clamp(mix(from[1]*h+head*.16*v,h*.596,rise)-h*.048*Math.sin(Math.PI*rise),72*v,h-91*v);
    // Keep the grip above the lower-left camera label even on the shortest view.
    const gripX=.105*w, gripY=mix(h*1.06,h-53,smooth(age/.36));
    const dx=cx-60*u-gripX, dy=cy+59.2*v-gripY;
    return {cx,cy,u,v,size,head,hookX:cx+head*u,hookY:cy-.16*head*v,
      gripX,gripY,angle:Math.atan2(dy,dx),reach:Math.hypot(dx,dy)};
  }

  function landingNet(c,net,id,age,still){
    const {cx,cy,u,v,size,head,gripX,gripY,angle,reach}=net;
    c.save();c.translate(gripX,gripY);c.rotate(angle);c.scale(u,u);
    const end=reach/u;
    const shaft=grad(c,0,-5,0,5,[[0,'#162329'],[.22,'#73888a'],[.36,'#4b5a5b'],[.8,'#16292e'],[1,'#070e14']]);
    const steel=grad(c,0,-6,0,6,[[0,'#43555c'],[.27,'#faf1cc'],[.41,'#b7c5b9'],[.89,'#46525a'],[1,'#1a2c36']]);
    line(c,[-80,0],[end,0],shaft,10);line(c,[end-17,0],[end,0],steel,12);
    for(const n of [20,23])line(c,[end-n,-5],[end-n,5],'#b47340',1.6);
    c.restore();

    c.save();c.transform(u,-.16*v,0,v,cx,cy);
    // The mesh curves into a deep pocket below the rigid hoop.
    c.beginPath();c.ellipse(0,0,100,62,0,Math.PI,Math.PI*2);
    c.bezierCurveTo(94,103,-78,115,-100,0);c.closePath();
    c.fillStyle=grad(c,0,-62,0,78,[[0,'#11283061'],[.53,'#10292c54'],[1,'#13222bca']]);c.fill();
    c.save();c.clip();c.beginPath();
    for(let i=-176;i<=176;i+=11){
      for(const side of [-1,1]){
        c.moveTo(i,-64);c.quadraticCurveTo(i+side*70,5,i*.58+side*90,85);
      }
    }
    c.strokeStyle='#09161cbd';c.lineWidth=1.65;c.stroke();
    c.strokeStyle='#c9ded090';c.lineWidth=.72;c.stroke();
    c.beginPath();
    for(let x=-98;x<=98;x+=7){
      const lip=62*Math.sqrt(1-x*x/10000);
      c.moveTo(x,lip);c.quadraticCurveTo(x*.83,lip+16,x*.56,84);
    }
    c.strokeStyle='#7e999388';c.lineWidth=1.22;c.stroke();
    c.restore();
    const hoop=grad(c,-90,-34,75,46,[[0,'#8b6b48'],[.19,'#edcb8a'],[.49,'#766144'],[.74,'#d6ac6c'],[1,'#f6dda3']]);
    function rim(start,end){
      c.beginPath();c.ellipse(0,0,100,62,0,start,end);
      c.strokeStyle='#17282f';c.lineWidth=6;c.stroke();
      c.strokeStyle=hoop;c.lineWidth=4.1;c.stroke();
      c.strokeStyle='#ffefd2b3';c.lineWidth=1;c.stroke();
    }
    rim(Math.PI,Math.PI*2);
    const f=fishTypes[id]||fishTypes[0];
    ell(c,-4,6,23*f.l*size,8*f.d*size,'#09171d56',-.04);
    ell(c,4,5,18*f.l*size,6*f.d*size,'#0b181d78',-.04);
    fish(c,head,0,size,id,age,{effort:1-smooth(age/2.5),lift:true,still});
    rim(0,Math.PI);
    c.beginPath();
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18, x=Math.cos(a), y=Math.sin(a);
      c.moveTo(96*x,58*y);c.lineTo(103*x,65*y);
    }
    c.strokeStyle='#213536cf';c.lineWidth=1.7;c.stroke();
    poly(c,[[-74,44],[-60,57],[-48,55],[-54,50],[-67,44]],'#586c70','#17282f',1.2);
    line(c,[-71,45],[-60,53],'#b5c6be',1.3);
    ell(c,-60,51,2.5,2,'#243439');ell(c,-60,50.6,1.65,1.3,'#e4dabd');
    if(!still&&age<1.25){
      for(let i=0;i<9;i++){
        const q=(age-.27-i*.057)*2, x=61*Math.sin(i*4.73), y=81-x*x*.004+90*q*q;
        if(q>=0&&q<1)line(c,[x,y],[x,y+2+8*q],rgba(209,238,235,.81*(1-q)),1.45);
      }
    }
    c.restore();
  }

  function rodPosition(w,h,v,t,age){
    let angle=.87 + wind(1.2,t)*.015 + v.pull*.21;
    let kick=0;
    if(v.phase==='air') {const q=clamp(age/.61);angle+=Math.sin(q*Math.PI*2)*.57;kick=Math.sin(q*Math.PI)*.13;}
    if(v.phase==='fight')angle+=wind(2.6,t*2.8)*v.tension*.042;
    if(v.phase==='landed')angle+=.32*smooth(age/.4);
    const bend=clamp(v.tension*.96+(v.phase==='bite'?.14:0)+
      (v.phase==='fight'?.12+wind(1.4,t*3.9)*.058:0));
    const reach=Math.min(w*.63,h*.70);
    const a=[w*(.848+kick*.24),h*(.901-kick*.13)];
    const b=[a[0]-Math.cos(angle)*reach*.38,a[1]-Math.sin(angle)*reach*.49];
    const d=[a[0]-Math.cos(angle)*reach*1.06-v.pull*w*.062,a[1]-Math.sin(angle)*reach*1.13+bend*h*.11];
    const q=[a[0]-Math.cos(angle)*reach*.87,a[1]-Math.sin(angle)*reach*.88-bend*h*.083];
    return {a,b,q,d,bend};
  }
  function rodAt(r,u){
    const z=1-u,aa=z*z*z,bb=3*z*z*u,cc=3*z*u*u,dd=u*u*u;
    return [aa*r.a[0]+bb*r.b[0]+cc*r.q[0]+dd*r.d[0],aa*r.a[1]+bb*r.b[1]+cc*r.q[1]+dd*r.d[1]];
  }
  function rodDraw(c,r,w,h,wet){
    for(let i=0;i<24;i++){
      const a=rodAt(r,i/24),b=rodAt(r,(i+1)/24);
      const d=clamp(1-i/25),th=Math.max(.85,(w*.0125)*Math.pow(d,.7));
      const x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1,nx=-y/l,ny=x/l;
      const g=grad(c,a[0]-nx*th*.56,a[1]-ny*th*.56,a[0]+nx*th*.56,a[1]+ny*th*.56,
        [[0,'#0c1d26'],[.25,'#728586'],[.43,'#a7ac9b'],[.55,'#3f5659'],[1,'#14242b']]);
      line(c,a,b,g,th);
    }
    c.save();
    c.translate(...r.a);c.rotate(Math.atan2(r.b[1]-r.a[1],r.b[0]-r.a[0]));
    const u=Math.min(w/420,h/370)*1.16;
    c.scale(u,u);
    poly(c,[[-32,-5],[-23,-6],[42,-5],[52,-3],[52,2],[42,4],[-29,6]],
      grad(c,0,-6,0,6,[[0,'#8b8980'],[.16,'#434749'],[.53,'#263236'],[1,'#131d21']]));
    for(const x of [-28,-24,15,18,44])line(c,[x,-5],[x,4],x===18?'#bfa679':'#818a85',x===18?1.68:.91);
    c.restore();
    for(const t of [.26,.49,.69,.86,.968]){
      const [x,y]=rodAt(r,t), size=Math.max(1,w*(.009-.006*t));
      c.beginPath();c.ellipse(x+size*.33,y+size*.8,size,size*1.17,-.71,0,Math.PI*2);
      c.strokeStyle=wet?'#b2b7a8':'#b6ae92';c.lineWidth=Math.max(.76,size*.23);c.stroke();
      line(c,[x-1,y-.7],[x+size*.61,y+size*.3],'#2d403d',1);
    }
  }
  function gear(c,r,w,h,crank,dragTurn,p,net){
    const scale=Math.min(w/420,h/390)*1.11;
    const rot=Math.atan2(r.b[1]-r.a[1],r.b[0]-r.a[0]);
    const [gx,gy]=rodAt(r,.141);
    // The handle and rotor retrieve line; a running fish turns only the drag spool.
    const theta=(crank-1.66)*2.2, cs=Math.cos(theta), sn=Math.sin(theta);
    const bx=-7+Math.cos(crank)*10, by=-24+Math.sin(crank)*11.5;
    const along=.85*Math.sin((crank-1.66)*.55), reelScale=scale*1.14;
    c.save();c.translate(gx,gy);c.rotate(rot);c.scale(reelScale,reelScale);
    const metal=grad(c,0,-21,0,13,[[0,'#263840'],[.19,'#87918d'],[.32,'#d1cbb2'],[.45,'#5e7479'],[.57,'#40545b'],[.76,'#9aa7a1'],[1,'#354852']]);
    poly(c,[[-5,-3],[-14,-17],[-5,-29],[10,-28],[13,-18],[6,-7],[8,-3]],metal,'#18282e',1);
    ell(c,8,-24,13.5,11.2,'#263d44');
    ell(c,10,-25,13,10,metal);
    c.save();c.translate(along,0);
    const spool=grad(c,0,-34,0,-16,[[0,'#2a444e'],[.13,'#89a3a7'],[.33,'#e8dfbf'],[.49,'#668a90'],
      [.59,'#b8c2b0'],[.69,'#6d8381'],[1,'#2c464c']]);
    poly(c,[[9,-34],[28,-33],[29,-16],[9,-15]],spool,'#263941',.91);
    ell(c,28,-24.7,3.3,8.7,'#6c8888');
    ell(c,29.2,-24.8,1.82,8.2,'#d5bf91');
    ell(c,29.8,-24.7,1.21,5.46,'#35474d');
    ell(c,30.1,-24.87,.73,2.02,'#9ba6a0');
    line(c,[14,-33],[14,-16],'#ecd9a2cc',1.15);line(c,[24,-33],[24,-16],'#b19967',1.32);
    for(let i=0;i<13;i++)line(c,[17.5+i*.48,-31.9],[17.6+i*.48,-18.05],i%2?'#86a8a773':'#2b515ba4',.55);
    line(c,[20.6,-31.4],[20.9,-23.9],'#e5f6e9b0',.34);
    // Metallic ports on the lip serve as witnesses of a paying-out spool.
    for(let i=0;i<3;i++){
      const a=dragTurn+i*2*Math.PI/3;
      ell(c,29.15+Math.cos(a)*1.65,-24.7+Math.sin(a)*6.5,.77,1.36,'#283e45',a*.10);
    }
    c.restore();
    ell(c,3.2,-22.8,2.6,2.35,'#192c35');ell(c,3.08,-23.08,1.61,1.39,'#8c9a91');
    // Bent bail wire follows the rotor around the fixed spool. The line roller
    // stays at its end, feeding the same guides drawn on the bent rod blank.
    const tipX=21+3*cs,tipY=-24-10*sn;
    c.beginPath();c.moveTo(7,-24+6*sn);c.bezierCurveTo(11,-24+12*sn,31,-24+13*sn,32,-24+3*sn);
    c.quadraticCurveTo(32,-24-10*sn,tipX,tipY);
    c.strokeStyle='#283a41';c.lineWidth=2.7;c.stroke();
    c.strokeStyle='#d3d7c1';c.lineWidth=1.22;c.stroke();
    ell(c,tipX,tipY,2.15,1.52,'#bc8b48');
    ell(c,-7,-24,4,4.1,'#849696');
    line(c,[-7,-24],[bx,by],'#31494c',3.55);
    line(c,[-7,-24.5],[bx,by-.5],'#d9d1ae',1.52);
    ell(c,bx,by,4.25,2.7,'#233135',crank);
    c.restore();

    const fromReel=(x,y)=>[gx+(x*Math.cos(rot)-y*Math.sin(rot))*reelScale,
                              gy+(x*Math.sin(rot)+y*Math.cos(rot))*reelScale];
    c.beginPath();c.moveTo(...fromReel(tipX,tipY));
    for(const u of [.26,.49,.69,.86,.968]){
      const [x,y]=rodAt(r,u), sz=Math.max(1,w*(.009-.006*u));
      c.lineTo(x+sz*.33,y+sz*.8);
    }
    c.lineTo(...r.d);c.strokeStyle='#d9dec2a1';c.lineWidth=.78;c.stroke();

    // Sleeves and hands are screen-space lit meshes in the near plane.
    // They share the blank's grip orientation instead of floating in place.
    function hand(x,y,angle,s,back){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(scale*s,scale*s);
      if(back)c.scale(1,-1);
      const night=p.lamp>.68;
      const cuff=grad(c,-28,-20,4,19,[[0,night?'#1d2c39':'#263f48'],[.23,night?'#39494e':'#4c6161'],
        [.45,night?'#415251':'#526761'],[1,night?'#24333c':'#273c42']]);
      const skin=grad(c,0,-22,0,21,night?[[0,'#885f55'],[.2,'#bc957f'],[.48,'#ac806d'],[.72,'#9b6a5e'],[1,'#5d3a3e']]
        :[[0,'#bc8573'],[.2,'#eac3a7'],[.48,'#d6a98b'],[.72,'#b9806b'],[1,'#73483f']]);
      const digit=grad(c,0,-13,0,14,night?[[0,'#ba8e77'],[.34,'#a67c6b'],[1,'#6e5050']]:[[0,'#e8bb9c'],[.34,'#c9997e'],[1,'#875c54']]);
      c.beginPath();c.moveTo(-185,-37);c.bezierCurveTo(-137,-38,-97,-32,-72,-23);
      c.quadraticCurveTo(-40,-17,-25,-12);c.lineTo(-19,-17);c.lineTo(1,-14);c.lineTo(0,15);
      c.lineTo(-22,17);c.quadraticCurveTo(-51,23,-78,28);c.lineTo(-181,36);c.closePath();
      c.fillStyle=cuff;c.fill();c.strokeStyle='#253940';c.lineWidth=1.2;c.stroke();
      poly(c,[[-152,-24],[-80,-19],[-35,-11],[-28,-8],[-56,-7],[-93,-13]],'#a2ac9931');
      poly(c,[[-125,16],[-68,9],[-38,9],[-22,15],[-71,21]],'#182d3771');
      c.beginPath();c.moveTo(-139,6);c.quadraticCurveTo(-69,-11,-34,-.7);
      c.strokeStyle='#b8bca95e';c.lineWidth=.87;c.stroke();
      for(let i=0;i<15;i++){
        const xx=-124+i*6.38, yy=3.1-i*.379+Math.sin(i*.29)*1.2;
        line(c,[xx,yy],[xx+2.9,yy-.19],'#c1c2aa55',.65);
      }
      line(c,[-26,-13],[-20,17],night?'#5b6e71':'#829087',2.14);
      line(c,[-34,-4],[-29,14],'#233740',1.29);
      for(let i=0;i<5;i++)line(c,[-28+i,-9],[-22+i,12],i%2?'#9aa59a42':'#182e3b79',.57);
      c.fillStyle=skin;
      c.beginPath();c.moveTo(-20,-11);c.bezierCurveTo(-10,-16,1,-18,7,-20);
      c.bezierCurveTo(16,-21,17,-11,19,-6);c.bezierCurveTo(24,-5,25,0,22,5);
      c.bezierCurveTo(23,10,17,17,8,17);c.bezierCurveTo(1,19,-9,14,-19,14);c.closePath();c.fill();
      c.strokeStyle='#6a453c9b';c.lineWidth=1.2;c.stroke();
      // Overlapping finger segments each get a lit knuckle and a subtle
      // joint crease; the distal sections wrap around the rod instead of
      // being painted as three identical circles.
      for(let i=2;i>=0;i--){
        const yy=-7+i*6.52, xx=13.78-i*.67, cap=20.9-i*.62;
        c.beginPath();c.moveTo(6.5-i*.42,yy-3.6);
        c.bezierCurveTo(xx-3.1,yy-5.02,xx+.42,yy-4.3,xx+1.49,yy-3.52);
        c.bezierCurveTo(cap+.64,yy-4.04,cap+1,yy+1.2,cap-1.09,yy+1.63);
        c.quadraticCurveTo(xx+1.59,yy+3.8,xx-3.6,yy+3.28);
        c.quadraticCurveTo(7.4-i*.62,yy+2.1,6.5-i*.42,yy-3.6);
        c.fillStyle=digit;c.fill();c.strokeStyle='#71504696';c.lineWidth=.56;c.stroke();
        ell(c,xx-2.4,yy-1.9,2.41,1.08,night?'#e3b79b43':'#ffe3b76c',-.17);
        line(c,[xx-1.9,yy-.5],[xx-2.8,yy+1.2],'#865f519a',.43);
        ell(c,cap-2.3,yy-.73,1.95,1.24,night?'#dfb09781':'#f0c7ae94',-.21);
      }
      c.beginPath();c.moveTo(-8,-7);c.bezierCurveTo(-2,-19,7,-21,10,-15.3);
      c.bezierCurveTo(12,-12,6,-9.9,2,-4.5);c.quadraticCurveTo(-1.5,0,-5.86,-.44);
      c.fillStyle=grad(c,-4,-16,3,-1,[[0,night?'#c29479':'#ecd1ae'],[.55,night?'#aa816d':'#d6a68a'],[1,'#9b6b5b']]);c.fill();
      c.strokeStyle='#96655b93';c.lineWidth=.82;c.stroke();
      ell(c,6.3,-15.1,2.18,1.42,'#f1ceab83',.39);
      c.beginPath();c.moveTo(-16,5);c.quadraticCurveTo(-10,6.9,-6,9.1);
      c.strokeStyle='#8e5a4d74';c.lineWidth=.68;c.stroke();

      c.restore();
    }
    const [hx,hy]=rodAt(r,.053);
    hand(hx+scale*6,hy+scale*9,rot+.24,1.04,false);
    if(net){hand(net.gripX,net.gripY,net.angle,.85,true);return;}
    // Keep the near fingertips on the knob; the wrist follows its short orbit.
    const [lx,ly]=fromReel(bx,by);
    hand(lx-6.2*scale,ly+9.1*scale,rot+.53,.64,true);
  }

  function floatRig(c,x,y,s,bite){
    c.save();c.translate(x,y);c.rotate(bite?.16:0);
    c.scale(s,s);
    ell(c,0,1.5,3.35,1.46,'#17283184');
    c.beginPath();c.moveTo(0,2.9);c.bezierCurveTo(-4.24,1,-3,-5.1,0,-7.1);
    c.bezierCurveTo(3.06,-5.4,4.33,1,0,2.9);c.closePath();
    c.fillStyle=grad(c,0,-7,0,3,[[0,'#fff8d9'],[.51,'#ece6c3'],[.53,'#e56b54'],[1,'#a53d35']]);c.fill();
    line(c,[0,-7],[0,-13.5],'#f39d68',1.0);line(c,[-.57,-12],[.58,-12],'#fffad3',.8);
    c.restore();
  }

  function mount(host,options={}){
    if(!host||typeof host.appendChild!=='function')return {update(){},dispose(){}};
    const doc=host.ownerDocument, win=doc.defaultView||window;
    options=options||{};
    let slot=clamp(Math.trunc(num(options.slot)),0,4), rain=options.weather==='雨'||options.weather==='rain';
    let cloud=options.weather==='くもり'||options.weather==='曇り'||options.weather==='cloudy';
    let reduced=Boolean(options.reducedMotion)||Boolean(win.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const wx=options.weatherKey;
    const mist=wx==='fog';
    let wet=mist?.37:wx==='drizzle'?.67:rain?1:cloud?.48:0;
    const foggy={...rainy,sky:['#617786','#a2b1b3','#c8d2cb'],hills:['#9baaaa','#97a5a3','#8c9f9e']};
    const tone=()=>mist&&slot<3?foggy:rain?(slot>=3?{...palette[slot],lamp:.99}:rainy):cloud&&slot<3?rainy:palette[slot];
    let p=tone(), sun=slot===2?.72:slot>=3?.22:.30;
    const root=doc.createElement('div');
    root.className='onomichi-fishing-scene';
    root.setAttribute('aria-hidden','true');
    root.style.cssText='position:relative;width:100%;height:100%;min-height:256px;overflow:hidden;isolation:isolate;pointer-events:none;background:#344f5a;';
    const canvas=(visible=true)=>{
      const can=doc.createElement('canvas');
      if(visible){can.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;';root.appendChild(can);}
      return can;
    };
    const still=canvas(), slow=canvas(), active=canvas(), fx=canvas(), masonry=canvas(false);
    host.appendChild(root);
    const base=still.getContext('2d'), alt=slow.getContext('2d'), c=fx.getContext('2d'), stone=masonry.getContext('2d');
    let water=createWater(active), disposed=false, raf=0, view={...defaultView};
    if(!base||!alt||!c||!stone){
      root.remove();water?.dispose();
      return {update(){},dispose(){}};
    }
    let w=0,h=0,last=0,needLayout=true,baseRatio=1,waterRatio=1,maxSea=960;
    let clock=0,activeAt=win.performance.now(),baitAt=-1e6,biteAt=-1e6,splashAt=-1e6,baitOrigin=null;
    let lastBite=0,lastDraw=0,slowFrames=0,fastFrames=0,waterStale=true;
    let phaseAge=0,lastSurface=null,landFrom=null,crank=1.66,dragTurn=0;
    const observer=win.ResizeObserver?new win.ResizeObserver(()=>{needLayout=true;requestDraw();}):null;
    observer?.observe(root);
    if(!observer)win.addEventListener('resize',relayout);
    function relayout(){needLayout=true;requestDraw();}
    function makeSea(){
      waterRatio=Math.min(baseRatio*(maxSea===650?.76:1),maxSea/Math.max(1,w),680/Math.max(1,h));
      if(water){active.width=Math.max(1,Math.round(w*waterRatio));active.height=Math.max(1,Math.round(h*waterRatio));}
      active.style.display=water?'block':'none';slow.style.display=water?'none':'block';
      root.dataset.renderer=water?'webgl':'canvas2d';waterStale=true;
    }
    function fit(){
      if(!needLayout)return w>0&&h>0;
      needLayout=false;
      const rect=root.getBoundingClientRect();
      if(rect.width<18||rect.height<18){w=h=0;return false;}
      w=rect.width;h=rect.height;
      baseRatio=Math.min(win.devicePixelRatio||1,1.65,1280/w,960/h);
      for(const [can,ctx] of [[still,base],[slow,alt],[fx,c],[masonry,stone]]){
        can.width=Math.max(1,Math.round(w*baseRatio));can.height=Math.max(1,Math.round(h*baseRatio));
        ctx.setTransform(can.width/w,0,0,can.height/h,0,0);
      }
      makeSea();background(base,w,h,p,slot,wet,sun);seawall(stone,w,h,p,wet);return true;
    }
    function lost(event){
      event.preventDefault();if(disposed)return;water=null;needLayout=true;requestDraw();
    }
    function restored(){if(disposed)return;water=createWater(active);needLayout=true;requestDraw();}
    active.addEventListener('webglcontextlost',lost);
    active.addEventListener('webglcontextrestored',restored);
    function visibility(){
      if(doc.hidden){if(raf)win.cancelAnimationFrame(raf);raf=0;last=0;}
      else {last=0;needLayout=true;requestDraw();}
    }
    doc.addEventListener('visibilitychange',visibility);
    function requestDraw(){
      if(!disposed&&!raf&&!doc.hidden)raf=win.requestAnimationFrame(frame);
    }
    function frame(now){
      raf=0;
      if(disposed||doc.hidden)return;
      if(!root.isConnected){dispose();return;}
      if(!reduced&&!needLayout&&lastDraw&&now-lastDraw<29){requestDraw();return;}
      if(!fit()){if(!reduced)requestDraw();return;}
      const dt=last?Math.min(.076,(now-last)/1000):0;
      const gap=last?now-last:0;
      if(gap>56){slowFrames++;fastFrames=0;}
      else if(gap>=19&&gap<41){fastFrames++;slowFrames=Math.max(0,slowFrames-1);}
      if(!reduced&&water&&slowFrames>=18&&maxSea!==650){maxSea=650;makeSea();slowFrames=0;}
      else if(!reduced&&water&&fastFrames>=100&&maxSea!==960){maxSea=960;makeSea();fastFrames=0;}
      last=lastDraw=now;
      if(!reduced){
        clock+=dt;
        if(view.reel&&(view.phase==='fight'||view.phase==='wait'))crank+=dt*5.5;
        if(view.lineSlips&&view.phase==='fight')dragTurn-=dt*(4+6*view.tension);
      }
      // Motion used for particles is visual only; player logic supplies the
      // phase. Keep elapsed bounded across resumed tabs or a delayed frame.
      const t=reduced?0:clock;
      phaseAge=reduced?3:clamp((now-activeAt)*.001,0,3);
      if(!reduced||waterStale){
        if(water)water.draw(t,active.width,active.height,w/h,p,wet,sun,maxSea>650);
        else fallbackWater(alt,w,h,t,p,wet,sun);
        waterStale=false;
      }
      c.clearRect(0,0,w,h);
      ferry(c,w,h,t,p,reduced);
      const r=rodPosition(w,h,view,t,phaseAge), point=wavePoint(view,w,h,t,phaseAge);
      const [x,y,waterY]=point;
      if(view.phase==='wait'||view.phase==='bite'||view.phase==='fight')lastSurface=[x/w,waterY/h];
      const depth=clamp((y/h-H)/.39);
      const visualScale=(.51+.69*depth)*Math.min(w/400,h/400)+.16;
      if(view.phase==='wait'||view.phase==='bite'||view.phase==='fight'||view.phase==='miss'){
        const ring=reduced?.59:(clock*1.39)%1;
        ripple(c,x,waterY,w*(.025+depth*.01),ring,.44);
        ripple(c,x,waterY,w*.03,(ring+.39)%1,.24);
      }
      const splashAge=(now-splashAt)*.001, baitAge=(now-baitAt)*.001, biteAge=(now-biteAt)*.001;
      if(!reduced&&splashAge<1.2){
        ripple(c,x,waterY,w*.048,splashAge,.67);
        splash(c,w,h,x,waterY,splashAge,1,917,19);
      }
      let breach=0;
      if(view.phase==='fight'&&!reduced){
        const load=clamp((view.tension-.29)/.56)*(.57+Math.abs(view.pull)*.43);
        if(now-lastBite>730&&load>.18){lastBite=now;biteAt=now;}
        breach=biteAge>=0&&biteAge<.49?Math.sin(Math.PI*biteAge/.49)*load:0;
        splash(c,w,h,x,waterY,biteAge,.40+.56*load,645,15,view.pull);
        if(biteAge>=0&&biteAge<.82)ripple(c,x,waterY,w*.054,biteAge/.82,.69*load);
      }
      if(baitAge<1.35||view.baitStrength>.08){
        const [cx,cy]=baitOrigin?[baitOrigin[0]*w,baitOrigin[1]*h]:[x,waterY];
        const f=clamp(baitAge/1.35), plume=Math.max((1-f)*.82,view.baitStrength*.44);
        if(view.baitStrength>.15)ell(c,cx,cy+h*.004,w*(.029+f*.054),h*(.008+f*.008),
          rgba(168,141,96,view.baitStrength*.175));
        const range=w*.12, r2=seedRng(3266);
        for(let i=0;i<22;i++){
          const bx=cx+(r2()-.5)*range*(.54+f)+w*view.drift*f*.057,by=cy+(r2()-.5)*h*.051*(.46+f);
          if(i%4===1)ripple(c,bx,by,w*.017,f,.68);
          else ell(c,bx,by,Math.max(.37,visualScale*(1-f)*1.43),Math.max(.36,visualScale*(1-f)*.84),rgba(216,177,104,plume));
        }
        if(!reduced)splash(c,w,h,cx,cy,baitAge,.62,837,12);
      }
      if(rain){
        const random=seedRng(365);
        const count=reduced?0:wx==='drizzle'?24:wx==='thunder'?62:54;
        for(let i=0;i<count;i++){
          const x0=random()*w,yy=((random()+t*(.49+random()*.17))%1)*h;
          const ll=(.009+random()*.027)*h;
          line(c,[x0,yy],[x0-ll*.38,yy+ll],rgba(203,223,218,.068+random()*.1),.77);
        }
      }
      const landed=view.phase==='landed';
      const net=landed?landingPose(w,h,view.fishId,landFrom,phaseAge):null;
      if(net&&!reduced&&phaseAge<.82){
        const sx=landFrom[0]*w, sy=landFrom[1]*h;
        ripple(c,sx,sy,w*.086,phaseAge/.82,.72);
        splash(c,w,h,sx,sy,phaseAge,.91,372,16);
      }
      backwash(c,w,h,t,p.lamp);
      c.drawImage(masonry,0,0,w,h);
      if(net)landingNet(c,net,view.fishId,phaseAge,reduced);
      const showBreach=breach>.014;
      const hookX=net?net.hookX:x, hookY=net?net.hookY:y-h*.083*breach;
      const hue=grad(c,r.d[0],r.d[1],hookX,hookY,[[0,'#eee7c16f'],[.65,'#d0e4d3b1'],[1,'#e9dfb5aa']]);
      const sag=(1-clamp(view.tension))*(view.phase==='air'?.11:.062)*h;
      c.beginPath();c.moveTo(...r.d);c.quadraticCurveTo(mix(r.d[0],hookX,.53),Math.max(r.d[1],hookY)+(landed?0:sag),hookX,hookY);
      c.lineWidth=Math.max(.72,Math.min(1.26,w*.0023));c.strokeStyle=hue;c.stroke();
      if(showBreach){
        c.save();c.beginPath();c.rect(0,0,w,waterY+h*.005);c.clip();
        c.globalAlpha=Math.min(1,breach*3.8);
        fish(c,hookX,hookY,visualScale*(.9+breach*.57),view.fishId,t,{effort:view.stamina,lean:view.pull});
        c.restore();
      }else if(!landed&&view.phase!=='miss'){
        if(view.rig==='float')floatRig(c,x,y,visualScale,view.phase==='bite');
        else{
          c.save();c.translate(x,y);c.rotate(.39+wind(.9,t)*.20);
          c.globalAlpha=view.phase==='air'||view.phase==='setup'?1:.83-view.depth*.63;
          ell(c,0,0,3.03*visualScale,1.14*visualScale,view.rig==='minnow'?'#ebc286':'#c7ded6');
          ell(c,.94*visualScale,-.32*visualScale,.54,.47,'#514c53');c.restore();
        }
      }
      rodDraw(c,r,w,h,wet);gear(c,r,w,h,crank,dragTurn,p,net);
      const vignette=c.createRadialGradient(w*.50,h*.49,h*.19,w*.50,h*.49,Math.max(w*.8,h*.74));
      vignette.addColorStop(0,'transparent');vignette.addColorStop(1,slot<3?'#16263145':'#070d2466');
      c.fillStyle=vignette;c.fillRect(0,0,w,h);
      if(!reduced)requestDraw();
    }
    function update(next={}){
      if(disposed||!next||typeof next!=='object')return;
      const now=win.performance.now();
      const prev=view;
      view={
        phase:bases.has(next.phase)?next.phase:prev.phase,
        distance:clamp(num(next.distance,prev.distance)),
        tension:clamp(num(next.tension,prev.tension)),
        stamina:clamp(num(next.stamina,prev.stamina)),
        pull:clamp(num(next.pull,prev.pull),-1,1),
        drift:clamp(num(next.drift,prev.drift),-1,1),
        depth:clamp(num(next.depth,prev.depth)),
        baitStrength:clamp(num(next.baitStrength,prev.baitStrength)),
        biteStrength:clamp(num(next.biteStrength,prev.biteStrength)),
        lineSlips:next.lineSlips===undefined?prev.lineSlips:Boolean(next.lineSlips),
        reel:next.reel===undefined?prev.reel:Boolean(next.reel),
        baitPulse:num(next.baitPulse,prev.baitPulse),
        fishId:next.fishId===null?null:Number.isInteger(next.fishId)?clamp(next.fishId,0,5):prev.fishId,
        rig:rigs.has(next.rig)?next.rig:prev.rig,
        elapsed:Math.max(0,num(next.elapsed,prev.elapsed))
      };
      if(view.baitPulse!==prev.baitPulse){
        baitAt=now;
        if(w&&h){
          const [bx,by]=wavePoint({...view,phase:'wait'},w,h,clock,phaseAge);
          baitOrigin=[bx/w,by/h];
        }
      }
      if(view.phase!==prev.phase){
        activeAt=now;
        if(view.phase==='wait'&&prev.phase==='air'||view.phase==='miss')splashAt=now;
        if(view.phase==='bite'||view.phase==='fight'||view.phase==='landed')biteAt=now;
        if(view.phase==='landed')landFrom=lastSurface??[.47,.70];
        if(view.phase==='setup'){landFrom=null;lastSurface=null;}
      }
      requestDraw();
    }
    function dispose(){
      if(disposed)return;disposed=true;
      if(raf)win.cancelAnimationFrame(raf);
      observer?.disconnect();win.removeEventListener('resize',relayout);
      doc.removeEventListener('visibilitychange',visibility);
      active.removeEventListener('webglcontextlost',lost);active.removeEventListener('webglcontextrestored',restored);
      water?.dispose();water=null;root.remove();
    }
    requestDraw();
    return {update,dispose};
  }
  window.__JUN_FISH_SCENE={mount};
})();
