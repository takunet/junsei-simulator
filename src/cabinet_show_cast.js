/* Original port-work cinematic cel atlas. Presentation only: never reads saves,
   the lottery RNG, game time, odds, or result state. */
(() => {
  'use strict';
  const WEBP='data:image/webp;base64,{{CABINET_CAST_WEBP}}';
  const cast=Object.freeze({
    akari:{name:'田村源三',group:'桐島組・大工',u:0,v:0,face:.560,eye:.404,stance:.508,workX:.625,workEye:.302,accent:'#258ddc',rig:[[[282,206,25,13,.25],[367,233,16,11,.13]],[308,284,33,16,.30]],idx:0},
    ren:{name:'刃渡ミカ',group:'桐島組・相棒',u:1,v:0,face:.548,eye:.344,stance:.490,workX:.573,workEye:.270,accent:'#e84985',rig:[[[245,197,24,11,.22],[331,176,24,11,-.20]],[302,239,24,11,-.16]],idx:1},
    shino:{name:'一条凪',group:'鬼頭家・対抗役',u:0,v:1,face:.548,eye:.403,stance:.523,workX:.542,workEye:.270,accent:'#c64cba',rig:[[[242,231,26,11,.19],[330,211,20,10,-.34]],[302,273,19,7,-.02]],idx:2},
    kurogane:{name:'鬼頭大龍',group:'鬼頭家・ライバル',u:1,v:1,face:.454,eye:.363,stance:.506,workX:.531,workEye:.324,accent:'#a55bdc',rig:[[[170,216,23,9,-.22],[259,181,24,8,-.39]],[246,270,32,7,-.27]],idx:3}
  });
  const moods={
    normal:{label:'予兆',color:'#9dc2ba',shadow:'#16313b',notches:1},
    red:{label:'展開',color:'#e99583',shadow:'#522d31',notches:2},
    gold:{label:'山場',color:'#ebc885',shadow:'#514233',notches:3},
    crest:{label:'成立',color:'#f5dfa0',shadow:'#574a36',notches:4}
  };
  const stories={
    signal:{name:'引き波',place:'尾道水道',skin:'harbor',col:'#3e646b'},
    bridge:{name:'桟橋の連結',place:'連結室',skin:'coupler',col:'#46555b'},
    freight:{name:'夜明けの搬入',place:'揚重棟',skin:'gate',col:'#746051'},
    beacon:{name:'水道の灯標',place:'灯標設備',skin:'lamp',col:'#586963'},
    rival:{name:'巡回クレーン',place:'吊り荷の見張り台',skin:'crane',col:'#505b73'},
    echo:{name:'もう一つの航路',place:'通信区画',skin:'echo',col:'#52666d'},
    bonus:{name:'昇降機の解錠',place:'昇降機室',skin:'winch',col:'#5c665a'},
    crest:{name:'水路開通',place:'水門',skin:'seal',col:'#6c5b48'},
    loss:{name:'静かな引き波',place:'夜の水際',skin:'rest',col:'#3b535f'}
  };
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
  const lerp=(a,b,t)=>a+(b-a)*t;
  const num=(x,f=0)=>typeof x==='number'&&Number.isFinite(x)?x:f;
  const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const rgb=(r,g,b,a)=>'rgba('+[r,g,b,a].join(',')+')';
  function source(){
    if(typeof Image!=='function'||!/^data:image\/webp;base64,[A-Za-z0-9+\/]/.test(WEBP))return null;
    const img=new Image();
    img.decoding='async';
    img.src=WEBP;
    return img;
  }
  const photo=source();
  const freightGold2D=typeof Image==='function'?new Image():null;
  const freightGoldKeys=[0,145,253,358,460,573,650,713,935];
  if(freightGold2D){
    freightGold2D.decoding='async';
    freightGold2D.src='data:image/webp;base64,{{RAIKO103_FREIGHT_GOLD_2D_WEBP}}';
  }
  const rivalCraneWebp='{{RAIKO103_RIVAL_CRANE_2D_WEBP}}';
  const rivalCrane2D=typeof Image==='function'&&rivalCraneWebp?new Image():null;
  if(rivalCrane2D){
    rivalCrane2D.decoding='async';
    rivalCrane2D.src='data:image/webp;base64,'+rivalCraneWebp;
  }
  let rivalCraneScene='', rivalCraneReady=false;
  function drawRivalCrane(c,w,h,id,elapsed,tier){
    // Read the visible director clock; never start a different film halfway
    // through a scene if the optional asset was not ready at its entrance.
    if(!id||!Number.isFinite(elapsed)||(tier!=='red'&&tier!=='gold'))return false;
    if(rivalCraneScene!==id){
      rivalCraneScene=id;
      rivalCraneReady=!!(elapsed<130&&rivalCrane2D?.complete&&rivalCrane2D.naturalWidth===780&&rivalCrane2D.naturalHeight===594);
    }
    if(!rivalCraneReady)return false;
    const index=Math.floor(clamp(elapsed/130,0,5));
    c.save();
    try{
      c.imageSmoothingEnabled=true;
      c.imageSmoothingQuality='high';
      c.drawImage(rivalCrane2D,index%3*260,Math.floor(index/3)*297,260,297,0,0,w,h);
      // Preserve the existing two red bars or three gold diamonds over art.
      const rank=moods[tier];
      rect(c,0,0,w,.8,rank.color+'8a');
      line(c,0,h-1,w,h-1,rank.color+(tier==='gold'?'85':'42'),1.08);
      legend(c,w,h,'story',rank,rank.color);
    }catch(_){rivalCraneReady=false;return false;}
    finally{c.restore();}
    return true;
  }
  const cruiseWebp='{{RAIKO103_RUSH_CROSSING_WEBP}}';
  const cruiseAtlas=typeof Image==='function'&&cruiseWebp?new Image():null;
  if(cruiseAtlas){
    cruiseAtlas.decoding='async';cruiseAtlas.src='data:image/webp;base64,'+cruiseWebp;
    cruiseAtlas.decode?.().catch(()=>{});
  }

  // A daymark drifts outward as the viewpoint approaches it. World-fixed
  // station spacing projects nonlinearly onto the LCD. Water, silhouette and
  // collar use the same position; no ticket, ST count or result is consulted.
  function paintCruiseDaymark(c,lt,time){
    const leg=Math.floor(time/6.4), cycle=time/6.4-leg;
    const port=(leg%2===0)!==lt;
    // An interval beyond either edge separates two different buoys.
    const travel=cycle/(1.72-.92*cycle);
    const x=port?(lt?78:39)-(lt?90:54)*travel:(lt?262:252)+(lt?70:83)*travel;
    const y=(lt?108:118)+(port?(lt?63:64):(lt?48:65))*travel;
    const size=.39+travel*1.30;
    const sun=lt?'#f0d6ab':'#dfddc5', lit=lt?'#789999':'#78a6a0', dark=lt?'#384c58':'#324e59';
    const alpha=Math.min(1,cycle*14); // soften its arrival at the horizon
    const bob=Math.sin(time*3.05+(port?1.2:0));
    c.save();
    try{
      c.globalAlpha*=alpha;
      c.translate(x,y+size*.77*bob);c.scale(size,size);
      // Broken reflection stays on the water when the cage rolls.
      for(let j=0;j<4;j++){
        const dx=Math.sin(time*3.3+j*.9)*(j+.5)*.5;
        c.fillStyle=j%2?'#a4b9b379':'#2b455d7d';
        c.beginPath();c.ellipse(dx,1.6+j*1.6,7.5-j*1.2,.66-j*.055,0,0,2*Math.PI);c.fill();
      }
      c.save();c.rotate(bob*.043);
      c.lineCap='round';c.lineJoin='round';
      // Low conical float, tide-dark band and an illuminated upper lip.
      c.fillStyle=dark;c.beginPath();c.moveTo(-8,-4);c.quadraticCurveTo(0,-8,8,-4);
      c.lineTo(6.4,.3);c.quadraticCurveTo(0,2.2,-6.5,.3);c.closePath();c.fill();
      c.strokeStyle='#96b1a4';c.lineWidth=1.1;c.beginPath();c.moveTo(-7.2,-2.35);c.quadraticCurveTo(-.2,-.6,7.1,-2.35);c.stroke();
      c.fillStyle=lit;c.beginPath();c.ellipse(0,-4.4,8.1,2.9,0,0,Math.PI*2);c.fill();
      c.strokeStyle=sun;c.lineWidth=.85;c.beginPath();c.moveTo(-7.4,-4.4);c.quadraticCurveTo(-4.8,-7,1.7,-6.7);c.stroke();
      c.fillStyle=dark;c.beginPath();c.moveTo(-4.3,-5);c.lineTo(-1.6,-19);c.lineTo(1.6,-19);
      c.lineTo(4.4,-5);c.lineTo(2.9,-5.1);c.lineTo(.1,-16.4);c.lineTo(-2.7,-5);c.closePath();c.fill();
      c.strokeStyle=sun;c.lineWidth=.79;c.beginPath();c.moveTo(-4,-5.3);c.lineTo(-1.35,-18.9);
      c.moveTo(-2.6,-9.4);c.lineTo(1.65,-13.9);c.stroke();
      c.fillStyle=sun;c.fillRect(-2.4,-20,4.8,2.35);
      // Two nautical silhouettes, not coloured success/failure signals.
      c.fillStyle=dark;c.beginPath();
      if(port){c.rect(-3.3,-25.1,6.6,4.9);}
      else{c.moveTo(0,-27);c.lineTo(3.7,-20.3);c.lineTo(-3.7,-20.3);c.closePath();}
      c.fill();c.restore();
      c.strokeStyle=lt?'#e3c9ab9e':'#d5e4d19e';c.lineWidth=.9;
      c.beginPath();c.moveTo(-12,1);c.quadraticCurveTo(-8,1.9,-4,1.2);
      c.moveTo(3,1.8);c.quadraticCurveTo(9,2.4,12,.6);c.stroke();
    }finally{c.restore();}
  }

  // The evening LT takes the painted lighthouse's own two lantern positions.
  // Camera time drives a slow sweep; the dusk signal is not a result cue.
  // Sky and open-water masks leave the original character and boat untouched.
  function paintCruiseLighthouse(c,frame,time){
    const x=frame===0?260:248, y=87.5;
    const phase=(time%5.6)/5.6*Math.PI*2;
    const swing=Math.sin(phase), front=.5+.5*Math.cos(phase);
    const farX=x+98*swing, farY=y-11-8*(1-Math.abs(swing))-13*Math.max(0,-swing);
    const spread=7+12*(1-Math.abs(swing)), strength=.48+.17*front, opacity=c.globalAlpha;
    c.save();
    try{
      c.beginPath();c.moveTo(0,0);c.lineTo(309,0);c.lineTo(309,95);
      c.lineTo(237,95);c.lineTo(223,73);c.lineTo(0,73);c.closePath();c.clip();
      // A diffuse cone and narrower lens core sweep from the actual glass.
      // It grows broad towards the viewer, then tapers along the horizon.
      const light=c.createLinearGradient(x,y,farX,farY);
      light.addColorStop(0,'#fff1c9e6');light.addColorStop(.42,'#ffe2b08a');light.addColorStop(1,'#f8d99e00');
      c.fillStyle=light;c.globalAlpha=opacity*strength;
      c.beginPath();c.moveTo(x-1,y-1);
      c.lineTo(farX,farY-spread);c.lineTo(farX+5*swing,farY+spread);c.lineTo(x+1,y+1);c.closePath();c.fill();
      c.globalAlpha=opacity*strength*.92;
      c.beginPath();c.moveTo(x,y-1.1);c.lineTo(farX,farY-spread*.22);
      c.lineTo(farX,farY+spread*.25);c.lineTo(x,y+1.1);c.closePath();c.fill();
      // A single modest lamp glow, without a strobe or full-screen wash.
      c.globalAlpha=opacity*(.66+front*.20);
      const lamp=c.createRadialGradient(x,y,0,x,y,7);
      lamp.addColorStop(0,'#fff9dc');lamp.addColorStop(.28,'#ffe0a7b0');lamp.addColorStop(1,'#e8bf8400');
      c.fillStyle=lamp;c.fillRect(x-7,y-7,14,14);
    }finally{c.restore();}
    c.save();
    try{
      // Keep the reflected light in the unobstructed water to starboard.
      // The painted figure, rail and hull remain on their original plane.
      c.beginPath();c.moveTo(240,105);c.lineTo(309,105);c.lineTo(309,194);
      c.lineTo(286,174);c.lineTo(264,151);c.lineTo(248,128);c.closePath();c.clip();
      c.lineCap='round';
      for(let j=0;j<11;j++){
        const q=(j+.45)/11, ry=106+q*84;
        const rx=x+(312-x)*q*.94+swing*q*12+Math.sin(time*2.35+j*.9)*(1.1+q*3);
        const half=2+q*16, gate=.64+.36*Math.sin(time*2.1-j*.82);
        c.globalAlpha=opacity*(.38+.40*front)*(1-.62*q)*gate;
        c.strokeStyle=j%3===1?'#ffdeb2':'#f7e9cf';c.lineWidth=1.1+q*2.5;
        c.beginPath();c.moveTo(rx-half,ry);
        c.quadraticCurveTo(rx,ry+.8+q,rx+half*.8,ry-.25);c.stroke();
      }
    }finally{c.restore();}
  }

  // Four original harbor cells. Waves follow only the water beside the
  // actual hull painted into each cell. The deck comes forward from the art,
  // and neither moving detail controls or predicts the lottery.
  function drawRushCrossing(c,w,h,lt,t,still) {
    if(!cruiseAtlas?.complete||cruiseAtlas.naturalWidth!==624||cruiseAtlas.naturalHeight!==582)return false;
    const time=still?0:Math.max(0,t), frame=still?0:Math.floor(time*1.48)%2;
    const heave=still?0:Math.sin(time*3.9)*1.35;
    const wake=lt?['#b6d5e1','#ffdbc0','#e7eff0']:['#95cbca','#fedca8','#dcf5ef'];
    const wash=(y,Y,stops)=>{
      const g=c.createLinearGradient(0,y,0,Y);for(const [at,col] of stops)g.addColorStop(at,col);return g;
    };
    const stroke=(color,n)=>{c.strokeStyle=color;c.lineWidth=n;c.stroke();};
    c.save();
    try{
      c.scale(w/312,h/357);
      c.drawImage(cruiseAtlas,frame*312,lt?291:0,312,291,0,0,312,291);
      if(lt&&!still)paintCruiseLighthouse(c,frame,time);
      if(!still)paintCruiseDaymark(c,lt,time);
      c.lineCap='round';c.lineJoin='round';
      for(const side of [-1,1]){
        const L=side<0,edge=L?0:312,bow=lt?176:171,by=lt?115:129;
        const endY=lt?(L?243:226):(L?215:186);
        c.save();c.beginPath();c.moveTo(edge,by);c.lineTo(bow+side*20,by);
        if(L&&!lt){c.lineTo(45,168);c.lineTo(42,181);}
        if(!L&&lt){c.lineTo(247,161);c.lineTo(240,174);}
        c.lineTo(edge,endY-1);c.closePath();c.clip();
        for(let n=0;n<7;n++){
          const p=(n+.55)/7, u=still?p:(p+time*(lt?.67:.56))%1;
          const pX=bow+(edge-bow)*u+side*(12+9*Math.sin(n*1.4)), y=by+(endY-by)*u-3;
          const width=5+u*27, taper=Math.sin(Math.PI*u);
          c.globalAlpha=taper*(lt?.68:.64);
          c.beginPath();c.moveTo(pX,y);c.bezierCurveTo(pX+side*width*.32,y+u*3,pX+side*width*.68,y+u*4,pX+side*width,y+u*6);
          stroke(wake[0],.8+u*1.35);
          c.globalAlpha=taper*.48;
          c.beginPath();c.moveTo(pX+side*3,y-.6);c.quadraticCurveTo(pX+side*width*.45,y+u*1.9,pX+side*width*.68,y+u*2.4);
          stroke(n%3===0?wake[1]:wake[2],.70+u*.74);
        }
        c.restore();
      }
      // The unchanged picture ends at y291. Continue that wood/steel plane
      // into the same subdued foreground, not a raised second ship or HUD.
      const deck=lt?['#bdaf9a','#837e7c','#334651']:['#b4a185','#897e6c','#35444f'];
      c.fillStyle=wash(275,357,[[0,deck[0]+'00'],[.22,deck[0]],[.59,deck[1]],[1,deck[2]]]);
      c.fillRect(0,275,312,82);
      c.beginPath();c.moveTo(0,297);c.quadraticCurveTo(148,314,312,295);
      stroke(lt?'#384959a4':'#4a473aaf',1.35);
      c.beginPath();c.moveTo(0,299);c.quadraticCurveTo(150,315,312,297);
      stroke('#eee2c66c',.80);
      c.beginPath();c.moveTo(74,292);c.lineTo(57,357);c.moveTo(128,297);c.lineTo(120,357);
      c.moveTo(175,296);c.lineTo(183,357);c.moveTo(223,293);c.lineTo(243,357);
      stroke(lt?'#3f4f5c8f':'#4b463d87',1.04);
      // The near left mooring eye and its rope lift slightly over the deck.
      // Digits and their compact glass remain drawn above this film later.
      c.save();c.translate(0,heave);
      c.beginPath();c.ellipse(44,315,19,6.3,-.06,0,Math.PI*2);c.fillStyle='#17232d89';c.fill();
      c.beginPath();c.moveTo(29,313);c.bezierCurveTo(29,307,41,305,53,307);c.quadraticCurveTo(62,311,53,314);
      c.lineTo(33,318);c.closePath();c.fillStyle=wash(305,319,[[0,'#e2e3d3'],[.30,lt?'#8296a9':'#969e9f'],[.72,'#566b78'],[1,'#253643']]);c.fill();
      stroke('#3d5361',.9);
      c.beginPath();c.moveTo(45,310);c.quadraticCurveTo(27,322,0,331);stroke('#302b28',4.3);
      c.beginPath();c.moveTo(45,309);c.quadraticCurveTo(27,319,0,329);stroke(lt?'#afb1aa':'#b5a789',2.2);
      c.restore();
    }finally{c.restore();}
    return true;
  }

  const bridgeWebp='{{RAIKO103_BRIDGE_2D_WEBP}}';
  const bridge2D=typeof Image==='function'&&bridgeWebp?new Image():null;
  if(bridge2D){
    bridge2D.decoding='async';
    bridge2D.src='data:image/webp;base64,'+bridgeWebp;
  }
  let bridgeScene='',bridgeReady=false,bridgeAge=0,bridgeCarry=0;
  function drawBridgeCoupler(c,w,h,id,elapsed,tier){
    if(!id||!Number.isFinite(elapsed)||elapsed<0||(tier!=='red'&&tier!=='gold'))return false;
    // An unavailable optional atlas uses stock for the whole cue; no late
    // join between a line of dialogue and its next drawing.
    if(bridgeScene!==id){
      const upgrade=tier==='gold'&&bridgeScene.endsWith(':signal:red:bridge')&&
        id===bridgeScene.replace(':signal:red:bridge',':signal:gold:bridge');
      bridgeCarry=upgrade?Math.min(bridgeAge,360):0;
      const readyAtEntrance=!upgrade||bridgeReady;
      bridgeScene=id;
      bridgeReady=!!(readyAtEntrance&&elapsed<130&&bridge2D?.complete&&bridge2D.naturalWidth===1040&&bridge2D.naturalHeight===297);
    }
    if(!bridgeReady)return false;
    // Both paths reach alignment, never locking. Gold alone cuts to the
    // follow-up composition; the visible signal, not a pending result, picks it.
    bridgeAge=elapsed+bridgeCarry;
    const index=bridgeAge<170?0:bridgeAge<360?1:(tier==='gold'&&bridgeAge>=570)?3:2;
    c.save();
    try{
      c.imageSmoothingEnabled=true;
      c.imageSmoothingQuality='high';
      c.drawImage(bridge2D,index*260,0,260,297,0,0,w,h);
      const rank=moods[tier];
      rect(c,0,0,w,.8,rank.color+'8a');
      line(c,0,h-1,w,h-1,rank.color+(tier==='gold'?'85':'42'),1.08);
      legend(c,w,h,'story',rank,rank.color);
    }catch(_){bridgeReady=false;return false;}
    finally{c.restore();}
    return true;
  }
  const actionCel=typeof Image==='function'?new Image():null;
  if(actionCel){
    actionCel.decoding='async';
    actionCel.src='data:image/webp;base64,{{GENZO_ACTION_CEL_WEBP}}';
  }
  // These are drawings, not cameras: hands, hair, tool and mouth occupy
  // distinct authored silhouettes on anticipation, wind-up and follow-through.
  const celHold=(t)=>t<120?0:t<190?1:t<270?2:3;
  function animateGenzoCel(c,w,h,t){
    if(!actionCel?.complete||actionCel.naturalWidth!==4*actionCel.naturalHeight)return false;
    const f=celHold(t),edge=actionCel.naturalHeight;
    const size=Math.min(w*.86,h*.94);
    const drift=[.008,.015,.025,.014][f]*w;
    const x=(w-size)/2+drift,y=h*.54-size*.51;
    c.drawImage(actionCel,f*edge,0,edge,edge,x,y,size,size);
    return true;
  }
  function ready(){
    if(!photo)return Promise.resolve(false);
    if(photo.complete)return Promise.resolve(photo.naturalWidth>0);
    if(photo.decode)return photo.decode().then(()=>true,()=>false);
    return new Promise(resolve=>{
      photo.addEventListener('load',()=>resolve(true),{once:true});
      photo.addEventListener('error',()=>resolve(false),{once:true});
    });
  }
  function path(c,points){
    c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.closePath();
  }
  function fill(c,points,color){path(c,points);c.fillStyle=color;c.fill();}
  function line(c,x,y,x2,y2,color,width=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function grad(c,x,y,x2,y2,stops){
    const g=c.createLinearGradient(x,y,x2,y2);
    for(const [k,col] of stops)g.addColorStop(k,col);
    return g;
  }
  function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function oval(c,x,y,rx,ry,col){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill();
  }
  function ring(c,x,y,rx,ry,col,width){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }

  // Draw each backdrop once; the result is independent of the game clock.
  // Background planes, rails and condensate are bundled code, not image URLs.
  const backdrop=new Map();
  function plate(c,x,y,w,h,accent,depth=7){
    fill(c,[[x,y],[x+w,y],[x+w+depth,y-depth],[x+depth,y-depth]],'#738181');
    fill(c,[[x+w,y],[x+w+depth,y-depth],[x+w+depth,y+h-depth],[x+w,y+h]],'#0b171b');
    rect(c,x,y,w,h,grad(c,0,y,0,y+h,[[0,'#9aa199'],[.12,'#4e5e63'],[.4,'#798481'],[.46,'#39464c'],[.88,'#2f3f46'],[1,'#172931']]));
    rect(c,x,y,w,1.3,accent);
    for(const xx of [x+5,x+w-5]){
      oval(c,xx,y+h*.46,1.7,1.55,'#192a30');
      line(c,xx-1,y+h*.46,xx+1,y+h*.46,'#a5a99a',.57);
    }
  }
  function texture(story){
    if(backdrop.has(story.skin))return backdrop.get(story.skin);
    if(typeof document==='undefined')return null;
    const cv=document.createElement('canvas');cv.width=540;cv.height=184;
    const c=cv.getContext('2d');if(!c)return null;
    const w=cv.width,h=cv.height;
    rect(c,0,0,w,h,grad(c,0,0,0,h,[[0,'#14242c'],[.43,story.col],[.68,'#24363e'],[1,'#101c23']]));
    let seed=9617+story.name.charCodeAt(0);
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const daylight=story.skin==='gate'||story.skin==='seal';
    // The harbour horizon stays behind the machinery. Small white windows
    // share long, subtle salt-water reflections, never independent flashing.
    for(let i=0;i<64;i++){
      const x=i*8.8+(rand()-.5)*6, ht=4+rand()*16, ht2=ht*(i%7===0?1.9:1);
      rect(c,x,86-ht2,4+rand()*6,ht2,i%4===0?'#43535a':'#263940');
      if(i%4===1||i%9===0){rect(c,x+1.5,85-ht2*.51,1.7,1,'#c7a472');rect(c,x+.7,91,1,8+rand()*14,'#c59c6738');}
    }
    for(let i=0;i<115;i++){
      const z=rand(), y=90+z*77, x=rand()*w;
      line(c,x,y,Math.min(w,x+rz(z,36,105)*rand()),y+z*.52,rand()>.53?'#9fb9b429':'#0d28305f',.55+z*.67);
    }
    function rz(z,a,b){return a+(b-a)*z;}
    if(daylight){
      const halo=c.createRadialGradient(365,66,4,365,66,94);
      halo.addColorStop(0,'#f6d6a88e');halo.addColorStop(.48,'#dab78648');halo.addColorStop(1,'#dab78600');
      rect(c,268,0,194,154,halo);
    }
    // Steel staging, wet floor tiles and the vanishing lines common to
    // all nine story settings bind them to the same workshop.
    fill(c,[[0,130],[w,120],[w,184],[0,184]],'#202b2e');
    fill(c,[[0,134],[w,124],[w,184],[0,184]],grad(c,0,124,0,h,[[0,'#53635d'],[.44,'#39484a'],[1,'#162329']]));
    for(let j=0;j<7;j++){
      const y=134+j*j*1.79;
      line(c,0,y,w,y-6,'#111b214d',1.1);
      if(y<176)line(c,0,y+1,w,y-5,'#7b8b792b',.7);
    }
    for(let j=-3;j<11;j++)line(c,310+j*25,124,290+j*104,184,'#14232a80');
    for(const x of [38,102,472,524]){
      plate(c,x,11,9,120,'#647776',3);
      line(c,x,13,x+70,67,'#283e46',5.8);
      line(c,x,13,x+70,67,'#78928a50',1.25);
    }
    if(story.skin==='crane'||story.skin==='gate'||story.skin==='seal'){
      plate(c,286,22,223,11,'#a48d63',4);
      for(let i=0;i<8;i++)line(c,294+i*26,22,320+i*26,34,'#142329',2);
      plate(c,310,35,10,98,'#677c78',4);plate(c,483,31,13,99,'#67817f',4);
      line(c,316,108,487,138,'#acaa8278',3.5);
    }
    const pat=grad(c,0,0,w*.92,h,[[0,'#0a1628ad'],[.4,'#19252b28'],[.78,'#12161c00'],[1,'#101c2596']]);
    rect(c,0,0,w,h,pat);
    for(let i=0;i<460;i++){
      const x=rand()*w,y=rand()*h;
      rect(c,x,y,rand()*2.3,rand()*1.63,i%2?'#c6be9e24':'#0b15172c');
    }
    if(backdrop.size>=7)backdrop.delete(backdrop.keys().next().value);
    backdrop.set(story.skin,cv);return cv;
  }

  function machine(c,p,w,h,scene,t,reduced){
    c.save();c.translate(p[0],p[1]);c.scale(w/140,h/116);
    const light=scene.color;
    const bump=reduced?0:Math.sin(Math.PI*clamp(t))*.99;
    const chip=grad(c,0,0,0,92,[[0,'#d3c3a0'],[.22,'#5c716e'],[.48,'#8c9c90'],[.53,'#4d5f61'],[1,'#1e3036']]);
    switch(scene.skin){
      case 'crane':
      case 'gate': {
        const lift=29-bump*17;
        plate(c,6,5,126,12,'#a89a77');
        plate(c,62,17,27,10,'#9a8e77');
        line(c,71,28,73,48+lift,'#a0aaa1',1.3);
        line(c,80,28,78,48+lift,'#536668',1.4);
        fill(c,[[71,46+lift],[52,59+lift],[55,62+lift],[76,50+lift],[95,62+lift],[97,60+lift]],'#a7a080');
        plate(c,48,60+lift,56,17,light,5);
        for(let i=0;i<6;i++)line(c,50+i*8,62+lift,46+i*8,71+lift,'#1e2729',1.6);
        break;
      }
      case 'lamp':
      case 'harbor':
        plate(c,65,53,14,60,'#6f8b85');
        oval(c,72,47,27,27,'#273740');oval(c,72,47,24,24,chip);
        oval(c,72,47,17,17,'#172d34');
        for(let i=0;i<4;i++)ring(c,72,47,17-i*2.9,17-i*2.9,rgb(220,198,153,.29+i*.08),1.1);
        oval(c,72,47,6+bump*3,6+bump*3,light);
        line(c,81,39,130,19,'#d5c89445',3.7);
        break;
      case 'coupler':
      case 'winch': {
        let d=bump*11;
        plate(c,4,79,129,13,'#a39170');
        for(const side of [-1,1]){
          c.save();
          if(side===-1){c.translate(140,0);c.scale(-1,1);}
          plate(c,6,51,54+d,15,'#8b9b89');
          oval(c,55+d,56,20,20,'#233440');
          oval(c,56+d,56,17,16,chip);
          ring(c,56+d,56,12,12,'#c2aa7a',1.3);
          oval(c,56+d,56,6.1,6,'#17262d');
          c.restore();
        }
        break;
      }
      case 'echo':
      case 'rest':
        plate(c,39,36,72,53,'#96a69c');
        rect(c,47,45,56,27,'#101b22');
        c.beginPath();
        c.moveTo(47,61);
        for(let i=1;i<20;i++)c.lineTo(47+i*2.8,61+Math.sin(i*.63-t*.8)*Math.sin(i*.31)*(i%8===0?7:3));
        c.strokeStyle=light;c.lineWidth=1.75;c.stroke();
        for(let i=0;i<4;i++)oval(c,55+i*12,81,1.86,1.86,i%3===0?light:'#718683');
        break;
      default: {
        plate(c,54,56,43,45,light);
        const xx=75, yy=51;
        oval(c,xx,yy,29,29,'#101c29');
        oval(c,xx,yy,26,26,chip);
        ring(c,xx,yy,20,20,light,1.21);
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4+(reduced?0:bump*.33);
          line(c,xx+Math.cos(a)*8,yy+Math.sin(a)*8,xx+Math.cos(a)*24,yy+Math.sin(a)*24,'#26363c',2.1);
        }
        oval(c,xx,yy,10,10,chip);
        break;
      }
    }
    c.restore();
  }

  function fallbackCard(c,person,w,h,accent){
    rect(c,0,0,w,h,grad(c,0,0,w,h,[[0,'#162630'],[1,'#304047']]));
    c.fillStyle=accent;
    c.font='700 '+Math.max(11,Math.min(25,h*.23))+'px serif';
    c.textAlign='center';c.textBaseline='middle';
    c.fillText(person.name,w*.5,h*.42,w*.91);
    c.fillStyle='#c7ccbd';c.font='600 '+Math.max(8,h*.125)+'px sans-serif';
    c.fillText(person.group,w*.5,h*.71,w*.89);
  }

  const durations=[560,900,1240,1400];
  const rows=()=>photo&&photo.naturalWidth?clamp(Math.round(photo.naturalHeight/photo.naturalWidth*2),2,6):0;
  const cellH=()=>rows()?photo.naturalHeight/rows():0;
  function actAt(p,opt,listener=false,inward=0){
    if(opt.reduced)return null;
    const time=opt.time, whole=opt.progress*durations[opt.level-1];
    const seek=smooth(time/185);
    const drawBreath=Math.sin(whole*.0061+p.idx*.52);
    // Asymmetrical blink: 34ms down, 15ms closed, 68ms back up. Each
    // actor blinks once per cut, at different offsets, not on every beat.
    const blinkAt=durations[opt.level-1]*(.50+.032*p.idx);
    const b=whole-blinkAt;
    const blink=b<0?smooth((b+34)/34):1-smooth((b-15)/68);
    const working=(opt.local==='story'&&opt.gimmick)||opt.local==='impact'||opt.motion==='brake'||opt.motion==='crest';
    const anticipation=working?Math.sin(Math.PI*smooth(time/197)):0;
    const applying=working?smooth((time-12)/92)*(1-smooth((time-295)/181)):0;
    const react=listener?smooth(time/153)*(1-smooth((time-279)/155))*.69:0;
    const mouth=listener?0:clamp(num(opt.mouth));
    return {blink, breath:drawBreath, reach:applying, wind:anticipation, react,
      look:(inward
        ? inward*(listener ? .49+.62*seek : (seek-.33)*.76)
        : (listener?-1:1)*(seek-.42))*(p.idx===2?.74:1),mouth};
  }

  // Rocking the drawn torso uses a continuous strip deformation rather than
  // translating the full image. The head remains a rigid island; shoulder
  // and working elbow load at distinct timings; the hips stay put.
  function film(c,m,w,h,act,work){
    const {sx,sy,sw,sh,top,cell}=m;
    const map=t=>{
      if(!act)return [0,t*h];
      const full=top+t*sh/cell;
      const head=1-smooth((full-.25)/.16);
      const body=smooth((full-.20)/.15)*(1-smooth((full-.64)/.24));
      const arm=smooth((full-.39)/.17)*(1-smooth((full-.77)/.17));
      const shoulder=act.breath*.005+act.wind*.014-act.react*.009;
      const torque=work?act.reach*.069-act.wind*.021:act.reach*.020;
      const dx=w*(head*(act.look*.012-act.react*.015)+body*shoulder+arm*torque);
      const dy=h*(head*(-act.breath*.004+act.react*.010)-body*act.breath*.008+arm*act.reach*(work?.036:.011));
      return [dx,t*h+dy];
    };
    if(!act){c.drawImage(photo,sx,sy,sw,sh,0,0,w,h);return map;}
    // Horizontal overlap of sub-pixel-scaled strips prevents transparent
    // seams in Canvas2D (even on a canvas without device pixel ratio scaling).
    const n=work?(h<70?8:11):(h<88?5:8);
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n,y0=a*h,y1=b*h;
      const [x0,d0]=map(a),[x1,d1]=map(b),shear=(x1-x0)/(y1-y0),ys=(d1-d0)/(y1-y0);
      const bleed0=i>0?Math.min(3,a*sh):0,bleed1=i+1<n?Math.min(3,(1-b)*sh):0;
      c.save();c.transform(1,0,shear,ys,x0-shear*y0,d0-ys*y0);
      c.drawImage(photo,sx,sy+sh*a-bleed0,sw,sh*(b-a)+bleed0+bleed1,
        0,y0-bleed0*h/sh,w,y1-y0+(bleed0+bleed1)*h/sh);
      c.restore();
    }
    return map;
  }

  function features(c,p,m,map,w,h,act){
    if(!act||h<45)return;
    const {oneW,oneH,dx,top,fw,fh}=m;
    const kx=w/(fw*540),ky=h/(fh*540);
    const al=p.u*oneW,at=p.v*oneH;
    const source=(ux,uy,uw,uh,tx,ty,tw,th)=>{
      if(!(uw>.05&&uh>.05&&tw>.05&&th>.05))return;
      c.drawImage(photo,al+ux*oneW/540,at+uy*oneH/540,uw*oneW/540,uh*oneH/540,tx,ty,tw,th);
    };
    function patch(a,eye){
      const [px,py,rx,ry,tilt]=a;
      const u=(px/540-dx)/fw,v=(py/540-top)/fh;
      if(u<-.18||u>1.18||v<-.14||v>1.14)return;
      const [shift,y]=map(v),x=u*w+shift;
      const halfX=rx*kx,halfY=ry*ky;
      if(halfX<1.75||halfY<.87)return;
      const movement=eye?act.blink:act.mouth;
      const drift=eye?act.look*1.14*kx:0;
      if(movement<.015&&Math.abs(drift)<.05)return;
      // Clip to the existing inked lids/lips so untouched cheeks and
      // fringe retain their original paint. Squeezing the eye samples the
      // artist's own lid, iris and highlights, not a synthetic black bar.
      c.save();c.translate(x,y);
      c.beginPath();c.ellipse(0,0,halfX*1.035,halfY*1.22,tilt,0,Math.PI*2);c.clip();
      if(eye){
        const compressed=halfY*(1-.88*movement);
        const lineY=halfY*.27*movement;
        source(px-rx,py-ry*2.13,rx*2,ry*1.19,-halfX,-halfY*1.38,halfX*2,halfY*1.38+lineY-compressed*.90);
        source(px-rx,py-ry,rx*2,ry*2,-halfX+drift,lineY-compressed,halfX*2,compressed*2+1.1);
        source(px-rx,py+ry*.90,rx*2,ry*1.0,-halfX,lineY+compressed*.86,halfX*2,Math.max(.1,halfY*1.35-lineY-compressed*.86));
      }else{
        // The closed lip is part of the cel. An original mouth shape
        // opens only on audible syllables without stretching the cheeks.
        const voice=smooth((movement-.11)/.79);
        if(voice>0.005){
          c.globalAlpha=voice;
          c.rotate(tilt);
          const u=halfX*.92,v=halfY*(.26+.79*voice);
          c.beginPath();c.moveTo(-u,0);
          c.quadraticCurveTo(0,-v*.93,u,0);
          c.quadraticCurveTo(0,v*1.53,-u,0);c.closePath();
          c.fillStyle='#391e25';c.fill();
          if(voice>.40&&v>1.3){
            c.beginPath();c.moveTo(-u*.59,-v*.25);
            c.quadraticCurveTo(0,-v*.51,u*.57,-v*.27);
            c.quadraticCurveTo(0,v*.12,-u*.59,-v*.25);
            c.fillStyle='#ffe4c4';c.fill();
          }
        }
      }
      c.restore();
    }
    for(const x of p.rig[0])patch(x,true);
    patch(p.rig[1],false);
  }

  function portrait(c,p,x,y,w,h,opt){
    if(w<8||h<8)return;
    const {close,left,accent,offset=0}=opt;
    const oneW=photo?.naturalWidth/2||0;
    const oneH=cellH();
    const slant=clamp(w*.104,1,15);
    c.save();c.translate(x,y);
    const edge=left?[[0,0],[w,0],[w-slant,h],[0,h]]:[[slant,0],[w,0],[w,h],[0,h]];
    path(c,edge);c.clip();
    if(oneW>4&&oneH>4){
      // All source sampling stays inside the authored panel; the atlas seam
      // is never enlarged into a visible stripe.
      const ratio=w/h, aimW=close?.76:opt.overview?.96:.86;
      const sh=clamp(aimW/ratio,.32,.965),sw=clamp(sh*ratio,.37,.98);
      const trueH=ratio>.51?sw/ratio:sh;
      const finalH=Math.min(.98,trueH),finalW=Math.min(.98,finalH*ratio);
      const dx=clamp(p.face-finalW*.5+offset,.004,.996-finalW);
      const top=clamp(p.eye-finalH*(close?.41:.33),.006,.994-finalH);
      const sample={sx:(p.u+dx)*oneW,sy:(p.v+top)*oneH,sw:finalW*oneW,sh:finalH*oneH,top,cell:oneH};
      const deformation=film(c,sample,w,h,opt.action,false);
      features(c,p,{oneW,oneH,dx,top,fw:finalW,fh:finalH},deformation,w,h,opt.action);
      const glaze=grad(c,0,0,0,h,[[0,'#0f1d3412'],[.35,'#18222b00'],[.70,'#14222a00'],[1,'#0c151f74']]);
      rect(c,0,0,w,h,glaze);
      if(opt.light){
        // Tiny stage sheen, not a painted expression overlay. It remains off
        // the face and stays translucent to preserve the artist's features.
        const edgeLight=grad(c,0,0,w,h,[[0,accent+'45'],[.21,accent+'00'],[.81,'#14202c00'],[1,'#0f1d33a9']]);
        rect(c,0,0,w,h,edgeLight);
      }
    }else fallbackCard(c,p,w,h,accent);
    c.restore();
    line(c,x+(left?w:slant),y,x+(left?w-slant:0),y+h,accent+'a2',.81);
  }

  // A second row pair in the same sheet shows the four people head-to-toe,
  // in their own stance and working environment. Animate the shot rather
  // than bending a static face or faking lip sync.
  function wide(c,p,x,y,w,h,opt){
    if(w<12||h<16)return false;
    const ok=rows()>=4;
    if(!ok)return false;
    const {progress,reduced,accent}=opt;
    const edge=Math.max(1,Math.min(12,w*.09));
    const cellW=photo.naturalWidth*.5,ch=cellH();
    const zoom=reduced?1:1+progress*.027;
    const unit=h*zoom;
    const center=w*.49+(reduced?0:Math.sin(progress*Math.PI)*w*.042);
    const left=center-unit*p.stance, top=h*.50-unit*.50;
    c.save();c.translate(x,y);
    path(c,[[0,0],[w,0],[w-edge,h],[0,h]]);c.clip();
    rect(c,0,0,w,h,grad(c,0,0,w,h,[[0,'#16232e'],[.45,'#2d4145'],[1,'#17282f']]));
    c.save();c.translate(left,top);c.beginPath();c.rect(-1,-1,unit+2,unit+2);c.clip();
    film(c,{sx:p.u*cellW+2,sy:(p.v+2)*ch+2,sw:cellW-4,sh:ch-4,top:0,cell:ch},unit,unit,opt.action,false);
    c.restore();
    if(left>0)rect(c,left,0,Math.min(left,unit*.22),h,
      grad(c,left,0,left+Math.min(left,unit*.22),0,[[0,'#1c3038'],[1,'#1c303800']]));
    if(w-left-unit>0)rect(c,left+unit*.84,0,unit*.161,h,
      grad(c,left+unit*.84,0,left+unit,0,[[0,'#1b2b3200'],[1,'#22363c']]));
    const shade=grad(c,0,0,0,h,[[0,'#0c172a43'],[.18,'#14233300'],[.88,'#101c2400'],[1,'#0a151e65']]);
    rect(c,0,0,w,h,shade);
    c.restore();
    line(c,x+w,y,x+w-edge,y+h,accent+'86',.89);
    return true;
  }
  // Third pair of rows: figures really commit to the work. A masked
  // continuity cut reveals a different, grip-specific key pose, then
  // shoulder/elbow arcs keep moving while the tool takes load.
  function workingShot(c,p,x,y,w,h,opt){
    if(rows()<6||w<42||h<36||!opt.action)return false;
    const {time,accent,action}=opt;
    const inK=smooth((time-13)/91),outK=1-smooth((time-371)/174);
    const open=inK*outK;
    if(open<.035)return false;
    const oneW=photo.naturalWidth*.5,oneH=cellH();
    // Preserve head and grip in the same shot. For a long slim slot LCD,
    // keep the image's aspect and let a dark steel border fill the sides.
    const fh=.784,fw=Math.min(.974,(w/h)*fh);
    const span=h*fw/fh, left=(w-span)*.52;
    const dx=clamp(p.workX-fw*.51,.010,.990-fw);
    const top=clamp(p.workEye-fh*.228,.007,.994-fh);
    c.save();c.translate(x,y);
    path(c,[[w*(1-open),0],[w,0],[w-4,h],[w*(1-open)-w*.06,h]]);c.clip();
    rect(c,0,0,w,h,grad(c,0,0,w,h,[[0,'#142630'],[.5,'#2c4246'],[1,'#263337']]));
    c.save();c.translate(left,0);
    c.beginPath();c.rect(-.5,0,span+1,h);c.clip();
    if(!opt.cel||!animateGenzoCel(c,span,h,time)){
      film(c,{sx:(p.u+dx)*oneW,sy:(4+p.v+top)*oneH,sw:fw*oneW,sh:fh*oneH,top,cell:oneH},span,h,action,true);
    }
    c.restore();
    if(left>2){
      rect(c,left,0,span*.12,h,grad(c,left,0,left+span*.12,0,[[0,'#26393eea'],[1,'#26393e00']]));
      rect(c,left+span*.88,0,span*.12,h,grad(c,left+span*.88,0,left+span,0,[[0,'#25363e00'],[1,'#25363eea']]));
    }
    rect(c,0,0,w,h,grad(c,0,h*.6,0,h,[[0,'#0c1b2200'],[1,'#10222b98']]));
    line(c,w*(1-open)+.4,0,w*(1-open)-w*.06+.4,h,accent+'7d',1);
    c.restore();return true;
  }
  function legend(c,w,h,layout,rank,accent){
    const sky=accent+'b5';
    const count=rank.notches;
    const dx=Math.min(w*.027,8),d=Math.max(4,dx-1);
    const x=w-8-count*dx;
    const y=Math.max(5,Math.min(8,h*.077));
    rect(c,x-3,y-2,count*dx+5,9,'#0b1721ea');
    for(let i=0;i<count;i++){
      const px=x+i*dx, cy=y+2.3;
      if(count===1)ring(c,px+d*.47,cy,d*.34,d*.34,sky,.95);
      else if(count===2)line(c,px,cy+2,px+d*.91,cy-2,sky,1.1);
      else if(count===3)fill(c,[[px+d*.43,cy-3],[px+d,cy],[px+d*.43,cy+3],[px,cy]],sky);
      else fill(c,[[px+d*.23,cy-2.9],[px+d*.80,cy-2.9],[px+d,cy],[px+d*.80,cy+2.9],[px+d*.23,cy+2.9],[px,cy]],sky);
    }
    if(layout==='crest'){
      line(c,8,y+1,25,y+1,sky,1.2);
      line(c,8,y+4,25,y+4,sky,.7);
    }
  }
  function title(c,x,y,story,w,h,accent){
    if(w<59||h<32)return;
    c.textAlign='left';c.textBaseline='top';
    c.font='700 '+Math.max(8,Math.min(11,h*.104))+'px sans-serif';
    c.fillStyle=accent;c.fillText(story.place,x,y,w-4);
    c.font='800 '+Math.max(11,Math.min(20,h*.182))+'px serif';
    c.lineWidth=2;c.strokeStyle='#0e1c25a8';
    c.strokeText(story.name,x,y+Math.min(15,h*.18),w);
    c.fillStyle='#f0e7d1';c.fillText(story.name,x,y+Math.min(15,h*.18),w);
  }

  function drawFilm(c,opt={}){
    if(!c||typeof c.drawImage!=='function'||!opt||typeof opt!=='object')return false;
    const w=num(opt.w),h=num(opt.h),x=num(opt.x),y=num(opt.y);
    if(w<24||h<24)return false;
    const actor=has(cast,opt.actor)?cast[opt.actor]:cast.akari;
    const other=has(cast,opt.opponent)&&cast[opt.opponent]!==actor?cast[opt.opponent]:null;
    const story=has(stories,opt.story)?stories[opt.story]:stories.signal;
    const rank=has(moods,opt.tier)?moods[opt.tier]:moods.normal;
    const reduced=opt.reduced===true||opt.motion==='still';
    const phase=has({intro:1,story:1,impact:1,settle:1},opt.beat)?opt.beat:'intro';
    const progress=reduced?.43:clamp(num(opt.progress));
    const isDuo=other&&rank.notches>1;
    const isPanoramic=w/h>2.15;
    const background=texture(story);
    const level=rank.notches;
    const style=opt.variant==='slot'?1:0;
    const statedTime=num(opt.beatElapsed,-1);
    const time=clamp(statedTime>=0?statedTime:(progress-({intro:0,story:.26,impact:.43,settle:.46}[phase]))*durations[level-1],0,1500);
    const aperture=opt.reduced===true?0:clamp(num(opt.mouth));
    const shot={reduced,local:phase,time,progress,level,motion:opt.motion,mouth:aperture,gimmick:opt.gimmick};
    const fixedAxis=isDuo&&(opt.screenRight===opt.actor||opt.screenRight===opt.opponent);
    const onRight=fixedAxis&&opt.screenRight===opt.actor;
    const focus=fixedAxis&&!reduced&&(phase==='story'||phase==='settle')&&Boolean(opt.voice);
    const inward=fixedAxis?(onRight?-1:1):0;
    const actorMove=reduced&&aperture>.015?{blink:0,breath:0,reach:0,wind:0,react:0,look:0,mouth:aperture}:actAt(actor,shot,false,inward);
    const otherMove=other?actAt(other,shot,true,-inward):null;
    const working=!reduced&&(phase==='impact'||(phase==='story'||phase==='settle')&&opt.gimmick);
    // A silent equipment cut only. Speaking, the other actors and reduced
    // motion retain their normal portraits. The cabinet never calls this
    // 2D painter if its optional battle painter has already supplied a shot.
    const useActionCel=working&&phase==='impact'&&!opt.voice&&!opt.voicedCarry&&aperture<.015&&
      opt.variant==='pachinko'&&actor===cast.akari&&level===3&&
      (story===stories.freight||story===stories.beacon)&&
      actionCel?.complete&&actionCel.naturalWidth>0&&actionCel.naturalWidth===4*actionCel.naturalHeight;
    // Optional R11 camera composition is only for a live normal iris
    // supplied by the owning pachinko painter. No caption, grade or clock.
    const framing=opt.variant==='pachinko'&&opt.tier==='normal'&&phase==='intro'&&opt.motion==='iris'&&!reduced&&
      Number.isFinite(opt.normalFraming)?clamp(opt.normalFraming,-.125,.075):0;
    const breadth=isDuo?(level>=3?.55:.52):.64+framing;
    const boundary=w*breadth, strip=Math.max(3,Math.min(11,h*.059));
    const motion=reduced?0:Math.sin(progress*Math.PI*.86);
    const offset=(motion-.25)*(isDuo?.028:.018)*(style?-1:1);
    c.save();
    try{
      c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
      c.globalAlpha=1;
      c.imageSmoothingEnabled=true;
      if(background)c.drawImage(background,0,0,w,h);
      else rect(c,0,0,w,h,'#162630');
      const g=grad(c,0,0,w,h,[[0,rank.shadow+'35'],[.7,'#14233317'],[1,rank.shadow+'75']]);rect(c,0,0,w,h,g);

      // Distinct cuts frame the same actors: broad introductory shot,
      // split-screen rival, focused eyes at the dramatic crest, and an
      // aperture machinery reveal. Limited motion is fully static.
      const close=phase==='impact'||level>=3&&phase!=='intro';
      if(isDuo){
        const gap=level===4?Math.min(14,w*.053):Math.min(6,w*.032);
        const pull=focus?smooth(time/135)*(onRight?-.084:.025):0;
        const largeLead=useActionCel&&!onRight&&w>=300&&h>=218&&w/h<1.42;
        const cut=largeLead?w-Math.max(88,w*.26):
          reduced?boundary:boundary+w*(Math.sin(progress*Math.PI)*.055-(phase==='impact'?.031:0)+pull);
        const rightActor=onRight?actor:other, leftActor=onRight?other:actor;
        const rightMove=onRight?actorMove:otherMove, leftMove=onRight?otherMove:actorMove;
        portrait(c,rightActor,cut-gap,0,w-cut+gap,h,{close:focus?onRight:level>=3,
          left:false,accent:rank.color,offset:-offset,light:true,action:rightMove});
        const fromWide=!onRight&&phase==='intro'&&(reduced||progress<.43);
        if(!fromWide||!wide(c,leftActor,0,0,cut+gap,h,{progress,reduced,accent:rank.color,action:leftMove})){
          portrait(c,leftActor,0,0,cut+gap,h,{close:focus?!onRight:close,
            left:true,accent:rank.color,offset,light:true,action:leftMove});
        }
        if(working){
          const workX=onRight?cut+gap*.45:0, workW=onRight?w-workX:cut-gap*.45;
          workingShot(c,actor,workX,0,workW,h,{time,accent:rank.color,action:actorMove,cel:useActionCel});
        }
        fill(c,[[cut-3,0],[cut+2,0],[cut-gap+1,h],[cut-gap-2,h]],rank.color+'60');
        if(level>=3&&!largeLead){
          const y0=phase==='impact'?h*.61:h*.745;
          machine(c,[w*.438,y0],w*.18,h*.24,{...story,color:rank.color},progress,reduced);
        }
      }else{
        const establish=phase==='intro'&&(reduced||progress<.5);
        if(establish&&isPanoramic&&wide(c,actor,0,0,boundary*.59,h,{progress,reduced,accent:rank.color,action:actorMove})){
          portrait(c,actor,boundary*.58,0,boundary*.42+2,h,{close:true,left:false,accent:rank.color,offset,light:level>1,action:actorMove});
        }else if(!establish||!wide(c,actor,0,0,boundary+2,h,{progress,reduced,accent:rank.color,action:actorMove})){
          portrait(c,actor,0,0,boundary+2,h,{close,left:true,accent:rank.color,offset,light:level>1,overview:level===1,action:actorMove});
        }
        if(working)workingShot(c,actor,0,0,boundary-1,h,{time,accent:rank.color,action:actorMove,cel:useActionCel});
        const right=Math.max(w*(framing<0?.48:.62),boundary-2);
        const rightW=w-right;
        machine(c,[right-w*.006,h*(level===1?.245:.288)],rightW*.94,h*.73,{...story,color:rank.color},progress,reduced);
        const rightShade=grad(c,right,0,w,h,[[0,'#0b182526'],[.6,'#10182210'],[1,'#101925a7']]);
        rect(c,right,0,rightW,h,rightShade);
        title(c,right+2,h*.157,story,rightW-5,h,rank.color);
      }

      if(!reduced&&level>=2){
        // Slow practical lighting confined to the workbench, no strobe,
        // no full-screen exposure jump, no shape encodes a result.
        const xx=w*(.70+motion*.08),yy=h*.665;
        c.globalAlpha=.46;
        for(let j=0;j<Math.min(13,level*3);j++){
          const x0=xx+((j*39)%61-29)*w/245;
          const y0=yy-((j*27)%57)*h/170-motion*h*(.17+j%3*.044);
          const alpha=(.15+.24*motion)*(j%4===0?.45:1);
          line(c,x0,y0,x0+3*level,y0-1.5*(1+j%3),rank.color+Math.round(alpha*255).toString(16).padStart(2,'0'),j%4===0?.83:.54);
        }
        c.globalAlpha=1;
      }
      const bottom=grad(c,0,h*.76,0,h,[[0,'#08131f00'],[1,'#08121bc5']]);rect(c,0,h*.76,w,h*.24,bottom);
      rect(c,0,0,w,.8,rank.color+'8a');
      line(c,0,h-1,w,h-1,rank.color+(level>=3?'85':'42'),1.08);
      if(level===4||opt.motion==='gate'){
        fill(c,[[0,0],[w*.11,0],[w*.047,strip],[0,strip]],rank.color+'70');
        fill(c,[[w,0],[w*.89,0],[w*.953,strip],[w,strip]],rank.color+'72');
      }
      legend(c,w,h,level===4?'crest':'story',rank,rank.color);
    } finally{c.restore();}
    return true;
  }

  // Adapt only the composited story film. The cabinet clock, physical
  // mechanisms and reels continue at their own resolution and cadence.
  const filmCache=new WeakMap();
  function draw(c,opt={}){
    if(!c||typeof c.drawImage!=='function'||!opt||typeof opt!=='object')return false;
    const w=num(opt.w),h=num(opt.h),x=num(opt.x),y=num(opt.y);
    if(w<24||h<24)return false;
    if(typeof document==='undefined'||typeof c.getTransform!=='function')return drawFilm(c,opt);
    let pass=filmCache.get(c);
    if(!pass){
      const buffer=document.createElement('canvas'),context=buffer.getContext('2d',{alpha:false});
      if(!context)return drawFilm(c,opt);
      pass={buffer,context,key:''};filmCache.set(c,pass);
    }
    const matrix=c.getTransform(), quality=Math.min(2,Math.max(1,Math.hypot(matrix.a,matrix.b,matrix.c,matrix.d)*Math.SQRT1_2),1080/w,480/h);
    const pixelsW=Math.max(1,Math.round(w*quality)),pixelsH=Math.max(1,Math.round(h*quality));
    const quiet=opt.reduced===true||opt.motion==='still';
    const beat=num(opt.beatElapsed,-1),p=num(opt.progress);
    // Cache at most one picture for each ~30ms. Break on an actor, beat or
    // event change so a line or result can never inherit a previous frame.
    const bucket=quiet?0:Math.floor(Math.max(0,beat>=0?beat:p*1200)/30);
    const key=[opt.actor,opt.opponent,opt.screenRight,opt.tier,opt.beat,opt.story,opt.variant,opt.motion,opt.voice,
      opt.gimmick,quiet,bucket,opt.reduced===true?0:Math.round(clamp(num(opt.mouth))*13),w,h,pixelsW,pixelsH,photo?.naturalWidth||0,
      opt.normalFraming<0?'equipment':opt.normalFraming>0?'actor':''].join('|');
    if(pass.key!==key){
      const {buffer,context}=pass;
      if(buffer.width!==pixelsW||buffer.height!==pixelsH){buffer.width=pixelsW;buffer.height=pixelsH;}
      context.setTransform(pixelsW/w,0,0,pixelsH/h,0,0);
      if(!drawFilm(context,{...opt,x:0,y:0}))return false;
      pass.key=key;
    }
    c.drawImage(pass.buffer,x,y,w,h);
    return true;
  }

  // Raiko 103: a cel-camera insert at the freight brake. Characters are the
  // original painted cels; parallax planes are not polygonal character models.
  let brakeRival=null;
  function freightRival(){
    if(brakeRival)return brakeRival;
    if(typeof Path2D!=='function'||!photo?.complete||rows()!==6)return null;
    const side=photo.naturalWidth/2;
    const cv=document.createElement('canvas');cv.width=cv.height=side;
    const cc=cv.getContext('2d');if(!cc)return null;
    cc.save();cc.scale(side/430,side/430);
    const outline=new Path2D('M0 207 Q10 182 30 174 L20 171 Q43 161 62 163 Q43 153 30 154 Q61 144 105 164 L121 170 L115 153 L130 171 Q116 153 128 129 L143 108 Q129 117 126 145 Q124 155 129 175 Q116 159 120 137 Q112 151 107 167 Q93 144 111 118 L128 96 Q113 110 98 125 Q99 104 116 83 Q94 88 80 107 Q75 114 80 119 Q69 111 82 94 Q94 74 124 64 Q151 56 166 44 Q134 56 116 56 Q103 55 105 34 Q105 28 112 18 Q105 39 119 44 Q137 47 166 24 Q183 10 213 4 L202 9 Q223 8 241 10 L239 0 L258 0 Q264 12 265 17 Q275 8 287 10 Q297 18 299 43 Q316 39 326 49 Q332 60 327 68 Q330 49 307 47 Q317 59 309 69 Q327 65 343 85 L328 80 Q344 88 347 100 Q331 89 311 88 Q329 97 332 112 L319 102 Q324 121 317 133 L313 126 L304 146 Q324 122 348 111 L337 129 Q358 106 389 99 L378 113 Q406 101 430 107 L430 430 L0 430 L0 346 L17 320 L0 338 L0 270 L15 248 L0 260 Z');
    cc.clip(outline);cc.drawImage(photo,side,side*5,side,side,0,0,430,430);cc.restore();
    brakeRival=cv;return cv;
  }
  function drawFreightBrake(c,{x,y,w,h,elapsed,tier}){
    if(!actionCel?.complete||actionCel.naturalWidth!==4*actionCel.naturalHeight||!actionCel.naturalHeight)return false;
    const rival=freightRival(),bg=texture(stories.freight);if(!rival||!bg)return false;
    const t=clamp(elapsed/1000,0,2.2),ease=(a,b)=>smooth((t-a)/(b-a));
    const lift=ease(.12,.38),strike=ease(.56,.69),settle=ease(.70,1.04);
    const cam=ease(.18,.59),echo=Math.sin(clamp((t-.67)/.31)*Math.PI)*(1-settle);
    const unit=Math.min(w,h),gold=tier==='gold',rim=gold?'#ffd992':'#f39c86';
    c.save();
    try{
      c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      if(gold&&freightGold2D?.complete&&freightGold2D.naturalWidth===780&&freightGold2D.naturalHeight===891){
        let key=freightGoldKeys.length-1;
        while(key>0&&elapsed<freightGoldKeys[key])key--;
        c.drawImage(freightGold2D,key%3*260,Math.floor(key/3)*297,260,297,0,0,w,h);
        return true;
      }
      c.drawImage(bg,-w*(.049+.024*cam),-h*.08,w*1.15,h*1.16);
      const dusk=c.createLinearGradient(0,0,w,h);dusk.addColorStop(0,'#658eb338');dusk.addColorStop(.64,'#6c45331a');dusk.addColorStop(1,'#130f245a');rect(c,0,0,w,h,dusk);
      // The rival keeps the same side of the screen through the lens cut.
      // His open hand and the worker's tool guard one shared piece of metal.
      const close=t>=(gold?.43:.59),sz=unit*(close?(gold?.77:.68):.64);
      const xx=w*(close?(gold?.063:.087):.10)+unit*.013*strike;
      const px=xx+sz*.14,hitY=h*.858;
      const yy=hitY-sz*.987-unit*.012*lift*(1-strike)+unit*.012*echo;
      // The gold cut transfers more of the impact into the brake. The left
      // end dips only after contact, lifting the chain on the other side.
      const impactY=hitY+unit*(.006+.032*strike-.012*settle);
      const load=gold?ease(.682,.786)*(1-.58*ease(.808,1.076)):0;
      const ax=px,ay=impactY+unit*.064*load,hx=w*.49,hy=hitY-unit*.068,bx=w*.765;
      const by=hy+(hy-ay)*(bx-hx)/(hx-ax),th=unit*.024;
      // The chain belongs to the load, behind both people. Its tip pivots
      // opposite the mallet; a little slack disappears as the brake catches.
      const cx2=bx+unit*(.015-.012*strike+.010*echo);
      line(c,bx-unit*.019,h*.04,cx2,by-unit*.082,'#18242e',unit*.015);
      line(c,bx-unit*.023,h*.04,cx2-unit*.003,by-unit*.082,'#b5b7a5',unit*.0035);
      const rs=unit*(close?(gold?.67:.62):.62),rx=w*.483-unit*.009*cam+unit*.018*echo,ry=h*(close?(gold?.23:.245):.265);
      c.drawImage(rival,rx,ry,rs,rs);
      const pose=t<.20?0:t<.43?1:t<.65?2:3,one=actionCel.naturalHeight;
      c.drawImage(actionCel,pose*one,0,one,one,xx,yy,sz,sz);
      // A common worktop hides the waist cut of both portrait cels. The
      // linkage sits in front of it, under the striking face, not on it.
      fill(c,[[0,hitY+unit*.008],[w,hitY-unit*.041],[w,h],[0,h]],grad(c,0,hitY-unit*.04,0,h,[[0,'#667575'],[.26,'#414e52'],[.31,'#263740'],[1,'#182630']]));
      line(c,0,hitY+unit*.008,w,hitY-unit*.041,'#b0afa0',unit*.005);
      fill(c,[[hx-unit*.053,hitY+unit*.012],[hx-unit*.018,hy],[hx+unit*.02,hy],[hx+unit*.055,hitY+unit*.006]],'#55646a');
      fill(c,[[ax-unit*.030,ay],[hx,hy],[bx,by],[bx,by+th],[hx,hy+th],[ax-unit*.030,ay+th]],grad(c,0,by,0,ay+th,[[0,'#e0c196'],[.38,'#bd9071'],[.6,'#73523e'],[1,'#ac8c6b']]));
      line(c,ax-unit*.030,ay,hx,hy,'#eddbc0',unit*.005);
      line(c,hx,hy,bx,by,'#eddbc0',unit*.005);
      oval(c,hx,hy+th*.55,unit*.019,unit*.019,'#243039');oval(c,hx,hy+th*.55,unit*.010,unit*.010,'#cfba98');
      line(c,cx2,by-unit*.084,bx,by-unit*.018,'#e4cfad',unit*.008);ring(c,bx,by-unit*.015,unit*.016,unit*.021,'#ddd3bb',unit*.007);
      if(t>=.65&&t<.88){const q=clamp((t-.65)/.23);c.save();c.globalAlpha=(1-q)*.83;
        for(let i=0;i<5;i++){const a=-2.72+i*.39,rr=unit*(.030+.12*q);line(c,px+Math.cos(a)*rr,impactY+Math.sin(a)*rr,px+Math.cos(a)*(rr+unit*.02),impactY+Math.sin(a)*(rr+unit*.02),rim,Math.max(1,unit*.004));}c.restore();}
      const edge=c.createLinearGradient(0,h*.86,0,h);edge.addColorStop(0,'#10253200');edge.addColorStop(1,'#10202cb7');rect(c,0,h*.86,w,h*.14,edge);
    }finally{c.restore();}
    return true;
  }
  window.__JUN_SHOW_CAST={draw,ready,cast,drawFreightBrake,drawRivalCrane,drawBridgeCoupler,drawRushCrossing};
})();
