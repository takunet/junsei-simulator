/* The normal LCD's port-life film. Only consumes exhibition time and geometry. */
(() => {
  'use strict';
  const atlas=typeof Image==='function'?new Image():null;
  if(atlas){
    atlas.decoding='async';
    atlas.src='data:image/webp;base64,{{GENZO_IDLE_CEL_WEBP}}';
  }
  const handBytes='{{GENZO_WHARF_HAND_WEBP}}';
  let handAtlas;
  const stageBytes='{{RAIKO103_ORDINARY_STAGES_WEBP}}';
  const stageAtlas=stageBytes&&typeof Image==='function'?new Image():null;
  if(stageAtlas){stageAtlas.decoding='async';stageAtlas.src='data:image/webp;base64,'+stageBytes;}
  const stageColumns=['matsuri','shotengai','genba','kokuryu'];
  let stageScene=null;
  // The three character cuts retain their original ten seconds; the ferry
  // interlude gives the LCD room to breathe. Action deliberately
  // stops short of anticipation graphics: no cue labels, rank, flash or sound.
  const cuts=[
    {end:3.4, swap:1.37, bias:-.22,scale:.45,anchor:.655,water:.57,wind:1, tilt:.008},
    {end:6.6, swap:1.04, bias:.02,scale:.64,anchor:.625,water:.55,wind:-1,tilt:-.008},
    {end:10,  swap:1.48, bias:.17,scale:.55,anchor:.67,water:.61,wind:1,tilt:.009}
  ];
  const pi=Math.PI*2;
  const clampDock=(x,w)=>Math.max(0,Math.min(w,x));
  function fill(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function poly(c,color,p){
    c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fill();
  }
  function stroke(c,color,width,from,to,bend){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(from[0],from[1]);
    if(bend)c.quadraticCurveTo(bend[0],bend[1],to[0],to[1]);else c.lineTo(to[0],to[1]);
    c.stroke();
  }
  let skyCan=null,skyKey='';
  function landscape(w,h,index){
    const key=w+':'+h+':'+index;
    if(skyCan&&key===skyKey)return skyCan;
    const canvas=skyCan||(skyCan=document.createElement('canvas'));
    canvas.width=Math.ceil(w);canvas.height=Math.ceil(h);skyKey=key;
    const c=canvas.getContext('2d');
    const horizon=h*cuts[index].water;
    const sky=c.createLinearGradient(0,0,0,horizon);
    sky.addColorStop(0,index===1?'#8fbad1':'#77aabc');sky.addColorStop(1,'#d7e6d8');
    fill(c,sky,0,0,w,horizon+1);
    poly(c,'#b5cacc',[0,horizon*.79,w*.11,horizon*.66,w*.28,horizon*.74,w*.46,horizon*.58,w*.58,horizon*.68,w*.695,horizon*.80,w*.82,horizon*.61,w,horizon*.76,w,horizon+1,0,horizon+1]);
    poly(c,'#739c9c',[0,horizon*.79,w*.14,horizon*.71,w*.32,horizon*.84,w*.44,horizon*.8,w*.55,horizon*.93,w*.77,horizon*.81,w,horizon*.87,w,horizon+1,0,horizon+1]);
    // Darker orchard contours and the stepped roofs of a small coastal town.
    poly(c,'#86a8a2',[0,horizon*.9,w*.09,horizon*.84,w*.18,horizon*.87,w*.32,horizon*.94,w*.38,horizon*.86,w*.49,horizon*.88,w*.54,horizon*.94,w*.65,horizon*.92,w*.72,horizon*.87,w*.82,horizon*.94,w*.94,horizon*.865,w,horizon*.886,w,horizon+1,0,horizon+1]);
    for(let i=0;i<15;i++){
      const x=(i+.3)*w/15, y=horizon*(.86+(i*7%8)*.011);
      stroke(c,'#c7d9c877',.75,[x,y],[x+w*.022,y-1.5],[x+w*.011,y-2.1]);
    }
    const water=c.createLinearGradient(0,horizon,0,h);
    water.addColorStop(0,'#7eb6b9');water.addColorStop(1,'#284e62');
    fill(c,water,0,horizon,w,h-horizon);
    // Stepped distant roofline and dock beams, subdued behind the performer.
    for(let i=0;i<12;i++){
      const from=(i*(w+17)/12)%w;
      const drop=horizon-(5+((i*7)%10));
      fill(c,i%3===0?'#c8cfc4':'#b0c5bf',from,drop,10+i%4*4,horizon-drop+1);
      poly(c,'#698989',[from-1,drop,from+5+i%3*4,drop-3,from+11+i%4*4,drop]);
    }
    const railX=index===0?w*.86:w*.10;
    fill(c,'#5a6e70',railX,h*.13,w*.019,h*.75);
    fill(c,'#cad5cc88',railX+2,h*.14,2,h*.69);
    return canvas;
  }
  // Painted at double resolution once. The low open deck, wheelhouse,
  // counterweight and rubber fenders belong to the same commuter ferry.
  let launchCel;
  function crossingFerry(c,a){
    if(!launchCel){
      launchCel=document.createElement('canvas');launchCel.width=240;launchCel.height=112;
      const p=launchCel.getContext('2d');p.scale(2,2);p.translate(60,44);
      p.lineJoin='round';p.lineCap='round';
      // Quarter view: the cabin, deck and upper rim share the same vanishing edges.
      poly(p,'#344e52',[-54,-1,-44,-6,32,-9,54,-3,46,4,31,7,-40,10,-51,6]);
      poly(p,'#566b68',[-50,-1,-43,-5,32,-8,51,-3,37,0,-38,5]);
      poly(p,'#e6d5ae',[-53,0,-37,4,38,-1,52,-4,48,0,38,3,-38,8,-50,5]);
      poly(p,'#9b5440',[-49,5,-38,8,39,3,48,0,44,4,32,8,-39,11,-47,8]);
      poly(p,'#243f47',[-46,8,-38,10,32,7,44,4,38,8,-39,12]);
      // Enclosed cabin with a shaded end wall; pale roof stays separated from the headland.
      poly(p,'#e7dfc7',[-29,-6,-30,-19,7,-21,12,-5]);
      poly(p,'#a3b2a8',[7,-21,20,-17,22,-6,12,-5]);
      poly(p,'#526b6a',[-33,-19,-29,-22,8,-24,22,-18,20,-16,7,-20,-29,-17]);
      poly(p,'#eee6cd',[-33,-20,-25,-24,9,-26,22,-20,8,-22,-24,-20]);
      for(let j=0;j<5;j++){
        const x=-26+j*6.8, y=-17-j*.35;
        poly(p,'#365563',[x,y,x+5.3,y-.3,x+5.8,y+6.3,x+.6,y+6.7]);
      }
      poly(p,'#53767b',[10,-18,17,-16,18,-10,11,-11]);
      stroke(p,'#9caa94',1.2,[-28,-8],[12,-10]);
      // Wheelhouse above the passenger cabin; its front glazing catches sky.
      poly(p,'#e4d9bc',[-9,-24,-9,-31,3,-32,9,-29,10,-24]);
      poly(p,'#35525c',[-7,-30,2,-30.6,3,-26,-7,-25.5]);
      poly(p,'#648185',[4,-30,7,-28.3,8,-25,5,-26]);
      poly(p,'#788680',[-12,-31,-7,-33,3,-34,10,-30,9,-29,2,-31,-10,-30]);
      stroke(p,'#5d7575',1,[-3,-33],[-4,-40]);
      // Lower ramp at the bow, small gantry and one uninterrupted deck rail.
      poly(p,'#c8bb96',[28,-7,44,-9,52,-4,36,-3]);
      poly(p,'#777963',[44,-9,45,-7,51,-4,50,-3]);
      stroke(p,'#746e57',1.5,[37,-5],[36,-19]);stroke(p,'#b0a27f',1,[36,-19],[48,-5]);
      stroke(p,'#d1c7ac',1.3,[-46,-5],[-46,-11]);stroke(p,'#d1c7ac',1.1,[-47,-10],[-30,-11]);
      for(const x of [-34,-15,11,32]){
        const y=5-(x+34)*.071;
        p.fillStyle='#293d40';p.beginPath();p.ellipse(x,y,2.1,3.25,-.18,0,pi);p.fill();
        stroke(p,'#83918a',.65,[x-.5,y-2],[x+.3,y+1.1]);
      }
    }
    const t=Math.max(0,Math.min(1,a/3.4)), depth=t*(.62+.38*t);
    const x=28+345*depth, y=146+64*depth, k=.42+.98*depth;
    c.save();c.translate(x,y);c.scale(k,k);
    // The disturbed water is widest astern; the hull reflection is broken
    // into horizontal slices, rather than a second, inverted solid boat.
    c.lineCap='round';
    for(let j=0;j<4;j++){
      const u=(a*.72+j*.25)%1, back=45+63*u, wash=9+12*u;
      c.globalAlpha=(1-u)*.58;
      stroke(c,'#c6d7ca',1.9-u,[-back,7],[-back-19,wash+4],[-back-6,wash]);
      stroke(c,'#b2c8bc',1.1,[-back,4],[-back-19,2-wash*.45],[-back-6,4-wash*.3]);
    }
    c.globalAlpha=.24;
    for(let j=0;j<5;j++){
      const d=j*3.4, off=Math.sin(a*5.2+j*1.8)*(1+j*.4);
      c.drawImage(launchCel,0,100-j*10,240,7,-60+off,10+d,120,2.2-j*.19);
    }
    c.globalAlpha=1;
    c.drawImage(launchCel,-60,-44+Math.sin(a*4.2)*.7,120,56);
    stroke(c,'#d0e1d4',1.5,[43,5],[59,1],[53,5]);
    c.restore();
  }
  // A fourth scene built at a different scale: no performer, no cue. The
  // harbor light is a solid pigment; waves move with the ferry's wake.
  function ferryInterlude(c,w,h,a,workingPier){
    c.save();
    try {
      c.scale(w/320,h/250);
      const sky=c.createLinearGradient(0,0,0,130);
      sky.addColorStop(0,'#739eae');sky.addColorStop(1,'#d1dfd0');
      fill(c,sky,0,0,320,132);
      poly(c,'#9cb9b6',[0,111,34,92,61,91,91,100,116,96,156,105,181,99,218,101,244,92,269,93,295,100,320,96,320,137,0,137]);
      poly(c,'#668d91',[0,119,30,106,58,108,88,114,117,110,147,119,172,112,197,118,225,112,256,110,282,116,320,106,320,138,0,138]);
      const sea=c.createLinearGradient(0,126,0,250);
      sea.addColorStop(0,'#719d9d');sea.addColorStop(1,'#2b4c5b');
      fill(c,sea,0,128,320,122);
      // Crooked stone jetty and a small fixed beacon, never a lamp flash.
      poly(c,'#516c71',[0,124,60,122,97,130,95,138,26,139,0,144]);
      stroke(c,'#a9b5ab',1.2,[0,126],[94,131],[69,122]);
      for(let j=0;j<9;j++){const x=j*11;stroke(c,'#344e55',.8,[x,130],[x-3,137],null);}
      poly(c,'#cbd4c8',[56,124,58,105,65,105,68,125]);
      poly(c,'#48636a',[54,105,64,101,71,105,69,108,56,108]);
      fill(c,'#717f76',59,109,7,2);
      // Stacked wave strokes drift toward the foreground with perspective.
      for(let j=0;j<22;j++){
        const q=(j+4)/25,y=134+q*q*112;
        const x=((j*71+a*(4+j%4*2))%372)-36;
        stroke(c,j%5===0?'#d4dfc36b':'#b5d1c858',q*.7+.45,[x,y],[x+5+q*18,y+.45],[x+q*10,y-.8]);
      }
      if(workingPier)crossingFerry(c,a);
      else {
        const cx=69+a*58,cy=157+Math.sin(a*3.1)*1.12;
        // Layered, receding V: the widening of each pair moves backwards as
        // the bow advances. There is no sudden bright event or sound.
        for(let k=0;k<5;k++){
          const z=(a*1.65+k*.34)%1.7, alpha=(1-z/1.7)*.57;
          const x=cx-19-z*50;
          const ink='rgba(220,231,208,'+alpha.toFixed(3)+')';
          stroke(c,ink,.80+z*.42,[x,cy+1+z*4],[x-16-z*8,cy+3+z*11],[x-4,cy+z*9]);
          stroke(c,ink,.65+z*.29,[x,cy-1-z*2],[x-11-z*10,cy-2-z*9],[x-3,cy-1-z*8]);
        }
        c.save();c.translate(cx,cy);c.rotate(Math.sin(a*3.2)*.028);
        poly(c,'#314f5a',[-22,-2,24,-2,20,4,15,7,-15,7,-20,4]);
        poly(c,'#bfc8b5',[-17,-10,14,-10,20,-3,-18,-3]);
        poly(c,'#dce0cd',[-20,-10,-15,-13,12,-13,17,-10]);
        fill(c,'#677d79',-15,-8,28,3);
        for(let k=0;k<5;k++)fill(c,'#304d58',-13+k*5,-8,3,2);
        stroke(c,'#718e8a',.75,[-19,3],[18,3],null);
        stroke(c,'#93a79d',.7,[1,-13],[1,-19],null);
        poly(c,'#adb1a0',[1,-19,7,-17,1,-16]);
        c.restore();
      }
      // The near piling occludes the corner, giving the flat scene depth.
      poly(c,'#354b50',[0,224,104,211,132,218,0,248]);
      stroke(c,'#6c7e75',1.5,[0,227],[115,216],[80,214]);
      poly(c,'#273e48',[274,196,283,193,288,250,275,250]);
      poly(c,'#53625a',[272,196,277,192,286,193,288,196,283,199,274,200]);
    }finally{c.restore();}
  }
  const wristAngles=[0,10,25,43,62,72,72,65,49,28,10,0];
  // A short piece of gear on the workbench, not a line tied to the launch.
  function mooringLine(c,angle){
    const turn=angle*Math.PI/180, taut=angle/72;
    const handX=132-8*Math.cos(turn)+69*Math.sin(turn);
    const handY=249+8*Math.sin(turn)+69*Math.cos(turn);
    c.lineCap='round';c.lineJoin='round';
    // The far end stays by the same coil, ahead of the board's lower edge.
    for(const [color,width] of [['#514437',9],['#bca27b',4.75]]){
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();
      c.ellipse(56,345,24,7,-.12,0,pi);c.stroke();
      c.beginPath();c.ellipse(53,342,16,5,-.12,0,pi);c.stroke();
      c.beginPath();c.moveTo(74,342);
      c.bezierCurveTo(88,346-13*taut,handX-22,handY+26-21*taut,handX,handY);c.stroke();
    }
    stroke(c,'#e0c699',1.55,[42,342],[69,343],[54,338]);
  }
  function drawBerthActor(c,edge,s,age,ready){
    if(handAtlas===undefined){
      handAtlas=null;
      if(typeof Image==='function'&&/^[A-Za-z0-9+/]/.test(handBytes)){
        handAtlas=new Image();handAtlas.decoding='async';
        handAtlas.src='data:image/webp;base64,'+handBytes;
      }
    }
    if(!ready||edge!==384||handAtlas?.naturalWidth!==672||handAtlas.naturalHeight!==390)return false;
    const frame=Math.max(0,Math.min(11,Math.floor((age-1.48)*10))),bw=168,bh=130,x=74,y=210;
    const ox=-s/2,oy=-s*.54,fit=s/edge;
    if(frame>=1&&frame<=10){
      const dx=ox+x*fit,dy=oy+y*fit,dw=bw*fit,dh=bh*fit;
      c.save();c.beginPath();c.rect(ox-1,oy-1,s+2,s+2);c.rect(dx,dy,dw,dh);c.clip('evenodd');
      c.drawImage(atlas,0,edge,edge,edge,ox,oy,s,s);
      c.restore();
      c.drawImage(handAtlas,(frame%4)*bw,Math.floor(frame/4)*bh,bw,bh,dx,dy,dw,dh);
    }else c.drawImage(atlas,0,edge,edge,edge,ox,oy,s,s);
    c.save();c.translate(ox,oy);c.scale(fit,fit);
    mooringLine(c,wristAngles[frame]);
    c.restore();
    return true;
  }
  // Ordinary quay work: one visible signal, two pulls, a flag that rises
  // only when the helper pulls. Colors and timing contain no game cues.
  const signalCutSeconds=4.1;
  function signalEase(a,b,t){
    const n=Math.max(0,Math.min(1,(t-a)/(b-a)));
    return n*n*(3-2*n);
  }
  function signalPose(t){
    const first=signalEase(1.22,1.85,t),second=signalEase(2.04,2.68,t);
    const pull=first*(1-signalEase(1.85,2.04,t))+second*(1-signalEase(2.68,2.95,t));
    return {point:t>=.83&&t<2.91,raise:.52*first+.48*second,pull};
  }
  let signalScenery;
  function signalBay(){
    if(signalScenery)return signalScenery;
    const art=document.createElement('canvas');
    art.width=640;art.height=500;
    const p=art.getContext('2d');p.scale(2,2);
    const sky=p.createLinearGradient(0,0,0,142);
    sky.addColorStop(0,'#83adb6');sky.addColorStop(.65,'#c5d5c3');sky.addColorStop(1,'#ded5ad');
    fill(p,sky,0,0,320,144);
    poly(p,'#b7c4ac',[0,115,24,102,51,92,71,97,100,112,127,105,155,113,181,108,212,83,234,83,265,97,282,90,320,106,320,139,0,139]);
    poly(p,'#829e94',[0,119,30,105,63,108,85,112,111,120,137,116,163,121,209,111,232,103,250,112,271,105,297,109,320,117,320,143,0,143]);
    poly(p,'#628386',[0,125,38,116,80,124,105,130,141,124,172,129,203,123,231,117,262,128,281,122,320,121,320,142,0,142]);
    for(let j=0;j<17;j++){
      const x=j*19, y=122+(j*11%8), len=5+j*13%12;
      fill(p,j%3===0?'#d0ccad':'#b8c3af',x,y,len,139-y);
      poly(p,'#6d8780',[x-1,y+.25,x+1,y-2.9,x+len-2,y-3,x+len+1,y+.25]);
      if(j%2===0)stroke(p,'#94a99a',.57,[x+2,y+3],[x+len-2,y+3]);
    }
    const sea=p.createLinearGradient(0,137,0,250);
    sea.addColorStop(0,'#88acaa');sea.addColorStop(.60,'#4f7c85');sea.addColorStop(1,'#345766');
    fill(p,sea,0,136,320,114);
    poly(p,'#d4d7af42',[149,136,223,137,269,205,98,204]);
    // Separate mid-distance jetty to the right. The helper is planted on it.
    poly(p,'#647776',[240,179,309,170,320,175,320,190,238,201]);
    poly(p,'#a5aca0',[237,183,309,170,320,174,320,181,239,193]);
    stroke(p,'#d4cdb4',1.3,[240,183],[319,174],[275,178]);
    for(let j=0;j<7;j++){
      const x=249+j*10, y=184-(x-249)*.106;
      stroke(p,'#536d6f',.7,[x,y],[x+3,y+6]);
    }
    stroke(p,'#526866',4,[265,195],[266,214]);stroke(p,'#526866',4,[311,190],[312,207]);
    // Distant small storehouse and beams beneath the raised work platform.
    poly(p,'#7c9187',[290,150,313,143,320,146,320,170,290,177]);
    poly(p,'#516e73',[286,150,311,140,320,144,320,148,292,156]);
    fill(p,'#556e6a',301,157,5,8);fill(p,'#586e65',311,154,5,8);
    signalScenery=art;return art;
  }
  function signalHelper(c,pull){
    const shift=-12;
    c.save();c.translate(shift,0);
    const hip=173+pull*2.1, knee=185, deck=190;
    const armY=154+pull*13.0, armX=282-pull*4.6;
    // A figure in the same indigo work clothes, one plane behind the lead.
    poly(c,'#283d49',[255,hip,259,hip-1,261,184,259,deck,255,deck,256,183]);
    poly(c,'#263944',[262,hip-1,267,hip+1,271,knee,270,deck,265,deck,265,184]);
    stroke(c,'#354b53',1.6,[254,deck],[260,deck]);stroke(c,'#354b53',1.6,[265,deck],[272,deck]);
    poly(c,'#415866',[258,155,266,153.5,270,158,269.6,174,262,176,255,174,255,162]);
    poly(c,'#58727a',[258,156,265,156,265,166,260,171,255,170,255,163]);
    stroke(c,'#c4c6b5',1.05,[256,171],[268.7,170.7]);
    stroke(c,'#506673',4.4,[265.2,159],[276,armY+4.2],[271,166]);
    stroke(c,'#a89176',3.1,[275,armY+4],[armX,armY],[279,armY+4.8]);
    stroke(c,'#aab9b2',1.1,[273.8,armY+4.4],[276,armY+5.1]);
    c.beginPath();c.ellipse(264.6,146.4+pull*.85,4.9,6.7,.20,0,pi);
    c.fillStyle='#b99c7e';c.fill();
    poly(c,'#334755',[259,144,261,139,267,139,270,142,270,147,265,146,262,147,259,147]);
    stroke(c,'#bbbfb3',1,[261,144],[268,144],[266,143.3]);
    c.restore();
    return [armX+shift,armY];
  }
  function signalPennant(c,age,pose){
    const mast=271,clip=137-pose.raise*71;
    stroke(c,'#495f5d',3,[mast,174],[mast,43]);
    stroke(c,'#d1c9b0',.95,[mast-1,172],[mast-1,45]);
    stroke(c,'#728082',1.6,[mast-3,43],[mast+3,43]);
    const hand=signalHelper(c,pose.pull);
    stroke(c,'#d1c0a0',.86,[mast-1.6,46],[mast-1.6,clip+13]);
    stroke(c,'#d5c7a0',1.18,[mast-3.8,48],hand,[mast-4,hand[1]-15]);
    stroke(c,'#b9a98f',.82,hand,[mast-7,184],[mast-9,175]);
    const flap=age*pi*.72,f=13+pose.raise*31;
    const x=mast+1.7,y=clip,v=4.1*Math.sin(flap),z=3.1*Math.sin(flap+.68);
    // The pennant is one piece of cloth with a dark seam, not a floating UI icon.
    c.beginPath();c.moveTo(x,y);
    c.bezierCurveTo(x+f*.35,y-1.1,x+f*.66,y+3.3+v,x+f,y+2.9+z);
    c.lineTo(x+f*.8,y+10.2+z);c.lineTo(x+f,y+17.6+z);
    c.bezierCurveTo(x+f*.64,y+18.6+v,x+f*.33,y+14.8,x,y+16.8);
    c.closePath();c.fillStyle='#a1cac4';c.fill();
    c.strokeStyle='#4a6d74';c.lineWidth=1.05;c.stroke();
    c.strokeStyle='#375a6c';c.lineWidth=2.45;c.beginPath();c.moveTo(x+.66,y+4.35);
    c.bezierCurveTo(x+f*.35,y+2.9,x+f*.62,y+8+v,x+f*.84,y+7.9+z);c.stroke();
    stroke(c,'#d5ded1',.68,[x+f*.44,y+11.1+v*.58],[x+f*.67,y+13.7+v*.72],[x+f*.55,y+10.8+v]);
    stroke(c,'#678678',.81,[x,y],[x,y+16.8]);
  }
  function workSignalCut(c,w,h,age){
    const pose=signalPose(age),edge=atlas.naturalHeight/2;
    c.save();
    try{
      c.scale(w/320,h/250);
      c.drawImage(signalBay(),0,0,320,250);
      for(let k=0;k<17;k++){
        const phase=(k*67+age*(3+k%4))%344, z=(k+1)/18;
        const yy=141+z*z*86;
        stroke(c,k%5===0?'#e1dab477':'#bfd4bc68',.6+z*.42,[phase-13,yy],[phase-9+z*16,yy+.8],[phase+z*7,yy-.8]);
      }
      signalPennant(c,age,pose);
      // Reuse the two authored faces and matching hands. No alpha swapping of
      // detached limbs; the silhouette changes from looking to pointing.
      const fit=128, tall=fit*(w/320)/(h/250), center=100+(pose.point?2.5:0);
      c.drawImage(atlas,edge,pose.point?edge:0,edge,edge,center-fit*.5,192-tall*.97,fit,tall);
      // The near boards and bulkhead cover the waist in world-space.
      poly(c,'#445c61',[0,201,133,185,207,190,156,218,0,245]);
      poly(c,'#829385',[0,201,132,186,202,190,149,209,0,228]);
      for(let k=0;k<8;k++){
        const start=k*24-19,end=139+k*4.4;
        stroke(c,k%2?'#60776e':'#6e8174',.72,[start,225-k*2],[end,187+k*.32]);
      }
      stroke(c,'#b7b6a0',1.48,[0,201],[134,185],[67,195]);
      poly(c,'#405559',[12,204,18,202,22,248,15,250]);
      poly(c,'#566c65',[10,204,17,200,21,202,21,205,15,207]);
    }finally{c.restore();}
  }

  function stageAir(c,w,h,t,col){
    // Secondary movement stays behind the performers and working props.
    // No screen-length pulses, new cue colors, or foreground indicators.
    c.save();
    c.scale(w/312,h/291);
    try{
      const sway=Math.sin(t*2.1);
      if(col===0){
        const x=221+sway*1.8;
        const light=c.createRadialGradient(x,55,4,x,55,19);
        light.addColorStop(0,'#f4c28742');light.addColorStop(1,'#f4c28700');
        fill(c,light,x-20,35,40,42);
      }else if(col===1){
        poly(c,'#3a343723',[246,41,287,43,281+sway*3,72,246-sway*2,63]);
      }else if(col===2){
        const y=48+(1+sway)*4;
        stroke(c,'#f0d39558',.8,[243,y],[267,y+1],[256,y-.5]);
        stroke(c,'#f0d39539',.65,[256,63+(1+sway)*2],[290,64]);
      }else{
        for(let i=0;i<4;i++){
          const v=(t*(.39+i*.11)+i*.219)%1;
          const alpha=.34*Math.sin(v*Math.PI);
          c.globalAlpha=Math.max(0,alpha);
          fill(c,'#e7e6ce',145+4*i+v*7,38+v*19+i*3,1.15,1.15);
        }
      }
    }finally{c.restore();}
  }
  // The four authored ordinary-stage cels are one small film, not a reel cue.
  // Keep the character art intact: move the camera and paint only the set's
  // own surfaces. All geometry is in the atlas's 312x291 coordinate system.
  const stageMaterials=[];
  const materialBands=[[193,225],[208,291],[182,210],[202,221]];
  function materialFor(col){
    if(stageMaterials[col])return stageMaterials[col];
    const [top,bottom]=materialBands[col],height=bottom-top;
    const layer=document.createElement('canvas');layer.width=624;layer.height=height*2;
    const m=layer.getContext('2d');if(!m)return null;
    m.scale(2,2);m.translate(0,-top);m.lineCap='round';m.lineJoin='round';
    function grain(x,y,width,depth,ink,light){
      m.save();m.beginPath();m.rect(x,y,width,depth);m.clip();
      for(let n=0;n<44;n++){
        const yy=y+depth*((n*53%101)/101),xx=x+(n*137%311)/311*width;
        const span=12+(n*19%53),end=Math.min(x+width,xx+span);
        const bend=Math.sin(n*2.9)*1.45;
        stroke(m,n%4===0?light:ink,.42+(n%4)*.1,[xx,yy],[end,yy+bend*.45],[xx+(end-xx)*.55,yy+bend]);
      }
      m.restore();
    }
    if(col===0){
      // Festival stand: the front of the timber rail, below the character.
      grain(0,196,312,25,'#3e30292a','#f0c6a234');
      stroke(m,'#bfa08a50',.8,[0,222],[312,222]);
      for(const x of [22,286]){
        m.fillStyle='#382f2b70';m.beginPath();m.arc(x,207,1.2,0,pi);m.fill();
        stroke(m,'#e4c7aa75',.65,[x-.7,206.4],[x+.7,206.4]);
      }
    }else if(col===1){
      // Market counter: soft reflected light, seams in the painted wood.
      const light=m.createLinearGradient(0,213,0,291);
      light.addColorStop(0,'#d8d8b92e');light.addColorStop(1,'#243c4318');
      fill(m,light,0,213,312,78);
      for(const x of [24,87,167,245]){stroke(m,'#395e5c23',1,[x,216],[x,291]);stroke(m,'#d9dac62b',.8,[x+1.4,219],[x+1.4,291]);}
      stroke(m,'#eee0b977',1,[1,211],[310,211]);
      stroke(m,'#354e5330',1.3,[1,214],[310,214]);
    }else if(col===2){
      // Joinery bench: longer, fine grain lines and the working edge.
      grain(3,185,306,17,'#5d443b39','#f1d5ad48');
      stroke(m,'#efd1a65a',1.25,[1,204],[311,204]);
      stroke(m,'#483b2f43',1.3,[1,207],[311,207]);
    }else{
      // The warehouse table is brushed steel, not the same grain as wood.
      const tint=m.createLinearGradient(0,204,0,221);
      tint.addColorStop(0,'#d2dddf22');tint.addColorStop(.42,'#75949b1e');tint.addColorStop(1,'#1726311e');
      fill(m,tint,0,205,312,15);
      for(let i=0;i<16;i++){const x=5+i*19,y=208+(i*11%8);stroke(m,i%3?'#bbc9cc36':'#39454d33',.55,[x,y],[Math.min(311,x+6+i%7),y-.48]);}
      stroke(m,'#c6d2d641',1,[0,218],[312,218]);
    }
    return stageMaterials[col]={layer,top,height};
  }
  function stageCamera(action,col){
    const progress=signalEase(0,1.44,Math.max(0,action));
    // The small dolly never crops a face or enters the neighbouring atlas cel.
    return {zoom:1.012+progress*.073, x:156+(col%2?1:-1)*progress*3.6,
      y:145.5-progress*4.8};
  }
  function stageWorkMotion(c,action,t,col){
    // Concrete environmental detail; no flare, caption, pseudo-reel or sound.
    const wind=Math.sin(t*3.1);
    if(col===0){
      // A narrow paper streamer below the fixed lantern. Its hinge stays put.
      c.save();c.lineJoin='round';
      stroke(c,'#ad9b7c9c',.80,[262,62],[262+wind*1.6,70],[260,66]);
      poly(c,'#c8bb9bd9',[261+wind*1.6,70,265+wind*1.6,70,266+wind*4.1,82,263+wind*5.3,80,260+wind*4,83]);
      stroke(c,'#8d806570',.66,[263+wind*1.6,71],[263+wind*4.7,79]);
      c.restore();
    }else if(col===1){
      // The awning's lower cloth hems bend softly, not the character or shop.
      for(let i=0;i<5;i++){
        const x=15+i*62, y=51+Math.sin(t*3+i*.71)*1.7;
        stroke(c,'#b9a4898c',1.25,[x,y],[x+18,y+.1],[x+9,y+1.6]);
      }
    }else if(col===2){
      // The chisel's second cel is the contact. Fine timber shavings lift,
      // arc down and disappear into the workbench rather than spark brightly.
      const elapsed=action-.37;
      if(elapsed>=0&&elapsed<.60){
        c.save();c.lineCap='round';
        for(let i=0;i<9;i++){
          const age=Math.max(0,elapsed-i*.016),f=age/.50;
          if(age<=0||f>=1)continue;
          const x=113+(i-4)*1.2+(i%2?1:-1)*(i+7)*age*3.7;
          const y=172-(19+i*2)*age*2.1+53*age*age;
          c.globalAlpha=Math.max(0,Math.sin(f*Math.PI)*.82);
          stroke(c,i%2?'#e6c6a0':'#a67f5d',.95,[x,y],[x+2.0+i%3*.65,y-1.2+(i%3)*.75]);
        }
        c.restore();
      }
    }else{
      // A faint reflected beam slides across the work surface with the camera.
      const drift=signalEase(0,1.44,action)*8;
      c.save();c.beginPath();c.rect(4,205,305,12);c.clip();
      const reflection=c.createLinearGradient(14+drift,203,130+drift,221);
      reflection.addColorStop(0,'#c7dee100');reflection.addColorStop(.48,'#c7dee126');reflection.addColorStop(1,'#c7dee100');
      fill(c,reflection,4,205,305,12);c.restore();
    }
  }

  function paintStage(c,w,h,t,stage,room,stamp,group){
    const col=stageColumns.indexOf(stage);
    if(col<0||!stageAtlas?.complete||stageAtlas.naturalWidth!==1248||stageAtlas.naturalHeight!==582||
       !(room>0)) {stageScene=null;return false;}
    const left=Math.min(room,cuts[group].end-stamp);
    // All times here are display seconds; none influence a spin or a cue.
    // A new action has time to reach its second cel before the next stop.
    const continuing=stageScene?.col===col&&stageScene.group===group&&t>=stageScene.last&&t-stageScene.last<=.14;
    if(!continuing&&left<.63){stageScene=null;return false;}
    if(!continuing)stageScene={col,group,from:t,last:t};
    const action=t-stageScene.from;
    const row=action>=.37?1:0;
    c.save();
    try{
      // Viewport clipping, bounded pan and a steady, scene-local camera.
      const camera=stageCamera(action,col);
      c.beginPath();c.rect(0,0,w,h);c.clip();c.scale(w/312,h/291);
      c.translate(156,145.5);c.scale(camera.zoom,camera.zoom);c.translate(-camera.x,-camera.y);
      c.drawImage(stageAtlas,col*312,row*291,312,291,0,0,312,291);
      const material=materialFor(col);
      if(material)c.drawImage(material.layer,0,material.top,312,material.height);
      stageAir(c,312,291,t,col);
      stageWorkMotion(c,action,t,col);
    }catch(_){stageScene=null;return false;}
    finally{c.restore();}
    stageScene.last=t;
    return true;
  }
  function draw(c,{w,h,t,berthRope=false,lifeStage=null,lifeRoom=0}){
    if(!atlas?.complete||atlas.naturalWidth!==3*atlas.naturalHeight/2||!atlas.naturalHeight||w<160||h<120||!Number.isFinite(t))return false;
    const cycle=13.4+signalCutSeconds;
    const loopAge=berthRope?t-Math.floor(t/cycle)*cycle:t;
    if(berthRope&&loopAge>=13.4){stageScene=null;workSignalCut(c,w,h,loopAge-13.4);return true;}
    // Keep the old numerical wrap and its exact inter-cut boundaries.
    const stamp=((loopAge%13.4)+13.4)%13.4;
    if(stamp>=10){stageScene=null;ferryInterlude(c,w,h,stamp-10,berthRope);return true;}
    const group=stamp<cuts[0].end?0:stamp<cuts[1].end?1:2;
    if(group===0||!berthRope)stageScene=null;
    else if(paintStage(c,w,h,t,lifeStage,lifeRoom,stamp,group))return true;
    const config=cuts[group],age=stamp-(group?cuts[group-1].end:0);
    const ready=age>=config.swap;
    c.save();
    try{
      c.drawImage(landscape(w,h,group),0,0,w,h);
      const horizon=h*config.water;
      for(let i=0;i<12;i++){
        const y=horizon+((i+1)/13)**1.6*(h-horizon);
        const x=((i*73+t*(i%3+1)*6)%(w+45))+config.bias*w-30;
        const len=(6+i*.7)*(1+Math.sin(i*.73+t*1.48)*.28);
        stroke(c,i%3===0?'#e6f0c264':'#c1e3da52',i%4===0?1.1:.65,[x,y],[x+len,y+.5],[x+len/2,y-1.2]);
        stroke(c,'#deede237',.62,[x+w*.47,y+1],[x+w*.47+len*1.6,y+1]);
      }
      // A small workboat moving behind the foreground dock, with a short wake.
      const boat=((t*7.6+group*102)%(w+48))-24, boatY=horizon+h*.103;
      stroke(c,'#cbebdf8c',.85,[boat-22,boatY+3],[boat+11,boatY+1],[boat-2,boatY-1]);
      poly(c,'#315c66',[boat-11,boatY,boat+12,boatY,boat+8,boatY+4,boat-6,boatY+4]);
      poly(c,'#e1e0c6',[boat-6,boatY,boat+3,boatY,boat+1,boatY-5,boat-4,boatY-5]);
      // The bench edge and corner rails mark place without creating another
      // band across the front and blocking the actor or reel interface.
      const fy=h*.838, end=group===0?w*.34:group===1?w*.25:w*.20;
      poly(c,'#486a70',[0,fy,end,fy-4,end+w*.095,fy+5,0,fy+11]);
      stroke(c,'#9ab3a5',1.2,[0,fy+2],[end,fy-2]);
      const base=h*config.anchor;
      const edge=atlas.naturalHeight/2;
      const s=Math.min(w*config.scale,h*1.15*Math.min(1,config.scale+.035));
      const cx=w*(.5+config.bias)+Math.sin(age*pi*.3)*w*.009;
      const anchorY=base+Math.sin(age*pi*.47)*h*.009;
      // Adjacent cel frames move the head, hands and tool. The small sway
      // between them describes breathing and the sea wind; scenery never flashes.
      c.save();c.translate(cx,anchorY);c.rotate(config.tilt*Math.sin(age*pi*.41));
      const tied=berthRope&&group===0&&drawBerthActor(c,edge,s,age,ready);
      if(!tied)c.drawImage(atlas,group*edge,(ready?1:0)*edge,edge,edge,-s/2,-s*.54,s,s);
      c.restore();
      // The cel is a waist-up cut. Set its bottom behind the dock rail
      // so the person stands on the pier instead of floating on the water.
      const railY=Math.min(h*.93,anchorY+s*.38), endRight=group!==0;
      const near=clampDock(cx+(endRight?-s*.56:s*.57),w);
      const x0=endRight?near:0,x1=endRight?w:near;
      const rise=endRight?5:-5;
      poly(c,'#6b7976',[x0,railY,x1,railY+rise,x1,railY+14+rise,x0,railY+14]);
      poly(c,'#b3bcac',[x0,railY-2,x1,railY+rise-3,x1,railY+rise+3,x0,railY+5]);
      stroke(c,'#364f54',1,[x0,railY+11],[x1,railY+rise+8]);
      const leg=endRight?x0+12:x1-10;
      fill(c,'#536b6b',leg,railY+11,5,h-railY-11);
      const railX=group===0?w*.86:w*.10;
      const top=h*.158;
      const flutter=5.7*Math.sin(t*4.1+group);
      poly(c,'#e6ebcbdd',[railX,top,railX-config.wind*(w*.113),top+1+flutter,railX-config.wind*(w*.087),top+h*.040+flutter*.49,railX,top+h*.035]);
      const shade=c.createLinearGradient(0,h*.79,0,h);
      shade.addColorStop(0,'#12273700');shade.addColorStop(1,'#12273742');
      fill(c,shade,0,h*.78,w,h*.22);
    }finally{c.restore();}
    return true;
  }
  window.__JUN_PACHI_IDLE_2D=Object.freeze({draw});
})();
