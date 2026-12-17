/* 潮門 – original display mechanism for the fictional Onomichi cabinet.
 * Geometry is drawn in board coordinates with a small perspective camera.
 * It reads the existing actuator pose. It never drives balls, switches,
 * audio, lottery, save state, lights outside the canvas or wall-clock timers. */
(() => {
  'use strict';
  const { PI, sin, cos, min, max, hypot } = Math;
  const TAU=2*PI;
  const clamp = n => min(1,max(0,n));
  const smooth = (lo,hi,n) => { const u=clamp((n-lo)/(hi-lo)); return u*u*(3-2*u); };
  const V=(x,y,z)=>[x,y,z];
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const dot=(a,b)=>a.reduce((w,v,i)=>w+v*b[i],0);
  const cross=(a,b)=>V(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]);
  const unit=a=>{const d=hypot(...a)||1;return a.map(v=>v/d);};
  const light=unit([-.4,-.52,.81]);
  const color=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));
  const steel=color('9caeba');
  const styles=[
    {key:'潮',tag:'01',hull:color('715246'),lacquer:color('ae442e'),glow:color('ff7446'),accent:'#f4bf82'},
    {key:'月',tag:'02',hull:color('4a4363'),lacquer:color('73569a'),glow:color('db93ff'),accent:'#dbcafd'},
    {key:'雷',tag:'03',hull:color('396473'),lacquer:color('18738f'),glow:color('73e8ff'),accent:'#aadce6'},
  ];
  const copper=color('c68240'), honey=color('ffb954');
  const ink=(rgb,a=1)=>'rgba('+rgb.join(',')+','+a+')';
  const shade=(rgb,k,white=0)=>rgb.map(v=>Math.round(min(255,max(0,v*k+white))));
  const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));

  // Polygons are clockwise viewed from the cabinet glass. Each visible facet
  // carries its own dynamic normal, chamfer, depth and near-plane culling.
  function slab(mesh, contour, low, high, mat, bevel=1.8) {
    let cx=0,cy=0;
    for(const [x,y] of contour){cx+=x;cy+=y;}
    cx/=contour.length;cy/=contour.length;
    const front=[],back=[],lip=[];
    for(const [x,y] of contour){
      const k=bevel/max(bevel+1,hypot(cx-x,cy-y));
      front.push(V(x+(cx-x)*k,y+(cy-y)*k,high));
      lip.push(V(x,y,high-bevel));
      back.push(V(x,y,low));
    }
    mesh.push({verts:front,mat,face:1});
    for(let i=0;i<contour.length;i++){
      const j=(i+1)%contour.length;
      mesh.push({verts:[front[j],front[i],lip[i],lip[j]],mat:'steel',face:0});
      mesh.push({verts:[lip[j],lip[i],back[i],back[j]],mat:'hull',face:-1});
    }
  }
  const frame=[], insert=[], elbow=[], tooth=[], lug=[];
  slab(frame,[[0,-9],[12,-23],[44,-29],[66,-18],[64,8],[49,16],[15,14],[0,6]],-5,4,'hull',2.25);
  slab(frame,[[9,-8],[21,-18],[49,-22],[61,-14],[58,4],[46,9],[18,9]],4,7.5,'lacquer',1.45);
  slab(frame,[[16,-8],[26,-14],[47,-18],[55,-12],[45,-9],[23,-4]],7.5,8.7,'lens',.62);
  slab(frame,[[15,3],[24,.5],[43,-1],[51,2],[42,5],[25,7]],6.9,8.1,'lens',.6);
  slab(insert,[[0,-10],[13,-19],[36,-25],[64,-25],[61,-17],[45,-12],[31,2],[13,8],[0,6]],-4,4.5,'hull',1.8);
  slab(insert,[[9,-7],[23,-15],[38,-20],[56,-21],[47,-15],[39,-10],[26,1],[11,4]],4.5,6.5,'lacquer',1.2);
  slab(insert,[[11,-4],[26,-11],[39,-16],[51,-17],[37,-12],[28,-6],[14,0]],6.5,8.5,'lens',.65);
  slab(elbow,[[-7,-6],[0,-10],[7,-6],[7,5],[0,9],[-7,5]],-7,9,'steel',1.6);
  slab(lug,[[-5,-4],[5,-4],[6,2],[0,5],[-6,2]],-2,10,'copper',1);
  slab(tooth,[[23,-4],[29,-8],[35,-5],[38,0],[34,5],[27,6],[21,3]],-3,9,'steel',1.5);

  // Model coordinate +z is toward the playfield glass; the lightbox is fixed
  // in cabinet space while the hinge and its lenses rotate beneath it.
  function rotation(yaw,tilt,roll) {
    const a=cos(yaw), b=sin(yaw), c=cos(tilt), d=sin(tilt), e=cos(roll), f=sin(roll);
    return ([x,y,z])=>{
      const u=x*a+z*b,v=z*a-x*b,w=y*c-v*d;
      return V(u*e-w*f,w*e+u*f,v*c+y*d);
    };
  }
  function at(p,x,y,z){return V(p[0]+x,p[1]+y,p[2]+z);}
  function submit(list,mesh,transform,mirror) {
    for(const face of mesh) {
      const v=face.verts.map(transform);
      const n=unit(cross(sub(v[1],v[0]),sub(v[2],v[1])));
      // The left assembly reflects through the centerline, reversing winding.
      if(mirror)for(let i=0;i<3;i++)n[i]=-n[i];
      if(n[2]<.05)continue;
      list.push({v,n,material:face.mat,face:face.face,z:v.reduce((p,v)=>p+v[2],0)/v.length});
    }
  }
  function poly(ctx,v){
    ctx.beginPath();
    for(let i=0;i<v.length;i++) {
      const q=248/(248-v[i][2]),x=v[i][0]*q,y=v[i][1]*q;
      if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    }
    ctx.closePath();
  }
  function painted(ctx,list,paint,glow,prism,calm){
    const {hull,lacquer}=paint;
    list.sort((a,b)=>a.z-b.z);
    for(const {v,n,material,face} of list){
      const diffuse=.38+.62*max(.12,dot(n,light));
      const reflected=clamp((n[2]*.90-n[1]*.51-n[0]*.10-.53)*1.55);
      const x0=v[0][0],y0=v[0][1];
      const y1=v.reduce((m,p)=>max(m,p[1]),y0),y2=v.reduce((m,p)=>min(m,p[1]),y0);
      const coat=material==='lens'?glow:material==='steel'?steel:material==='lacquer'?lacquer:material==='copper'?copper:hull;
      poly(ctx,v);
      if(face===1&&!calm&&y1-y2>5) {
        const g=ctx.createLinearGradient(x0-5,y2,x0+3,y1+1);
        g.addColorStop(0,ink(shade(coat,diffuse,material==='lens'?36:10)));
        g.addColorStop(.18,ink(shade(coat,1.02*diffuse,material==='lens'?92*prism:14+reflected*30)));
        g.addColorStop(.22,ink(shade(coat,diffuse*.70,material==='lens'?23:4)));
        g.addColorStop(.83,ink(shade(coat,diffuse*.80,material==='lens'?13:3)));
        g.addColorStop(1,ink(shade(coat,diffuse*.57,0)));
        ctx.fillStyle=g;
      } else ctx.fillStyle=ink(shade(coat,diffuse*(face<0?.72:1),material==='lens'?21*prism:reflected*20));
      ctx.fill();
      if(face===1) {
        ctx.strokeStyle=material==='lens'?ink(shade(glow,.68,20),.64):'#f7e6d639';
        ctx.lineWidth=.7;ctx.stroke();
      }
    }
  }

  function actuated(state) {
    const p=clamp((state.height-122)/132),going=state.targetY>176;
    const preview=!going&&state.targetY>124;
    // This small decorative counterweight follows the actor even if the
    // game never commands a full V-wing drop. It never touches that command.
    const perf=state.mild ? null : state.performance;
    // A second linkage can fan the wings above the LCD independently of
    // the vertical carriage. The actual drop always takes precedence.
    const clutch=going ? 0 : clamp(perf?.clutch || 0)*(1-smooth(0,.20,p));
    const span=max(p,clutch);
    const pre=clamp(perf?.drive || 0)*(1-smooth(.47,.91,span));
    const rebound=(perf?.recoil || 0)*(1-smooth(.79,.99,span));
    const drive=smooth(.19,.82,span), extension=smooth(.58,.982,span), lock=smooth(.91,.996,span);
    const hints=clamp(state.open)*.67;
    const a=state.mild?drive*.56:drive, b=state.mild?extension*.57:extension;
    // Let a real falling carriage ease onto a hard stop. On the return trip
    // it folds the lighter tip first, then takes up the main hinge backlash.
    const brake=state.mild ? 0 : going ? .052*sin(PI*smooth(.76,.997,p))
      : -.065*sin(PI*smooth(.05,.37,p));
    const charge=state.mild ? 0 : going ? (1-a)*smooth(.02,.40,state.open) : preview?hints:0;
    return {
      drive,extension,lock,p,preview,charge,clutch,
      angle:1.34-a*1.49-hints*.20+brake-pre*.25+rebound*.08,
      outer:1.19-b*1.5-charge*.17-pre*.44-rebound*.16,
      height:122+(state.mild?68:109)*smooth(.04,.984,p)-(state.mild?2:7)*charge+
        pre*11+rebound*3.5-2*clutch,
      aperture:17+6*drive+4*lock+pre*1.5, spread:31+19*a+pre*6,
      active:p>.012||hints>.014||pre>.013||drive>.001
    };
  }

  function path(ctx,points,fill,stroke,line=1){
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}
  }
  function circle(ctx,x,y,r,fill,stroke,line=1){
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}
  }
  function beam(ctx,x1,y1,x2,y2,width,fill){
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=fill;ctx.lineWidth=width;ctx.stroke();
  }
  function alloy(ctx,x,y,x2,y2,warm=false){
    const g=ctx.createLinearGradient(x,y,x2,y2);
    const shell=warm?['#573025','#d9905e','#fff0ca','#8b4733','#422c2d','#c19466']:
      ['#334355','#a0bac9','#f0f7f8','#54697a','#1c252f','#b7c9d0'];
    shell.forEach((c,i)=>g.addColorStop([0,.19,.32,.57,.76,1][i],c));
    return g;
  }
  function rivet(ctx,x,y,r,style){
    circle(ctx,x+.7,y+1,r+1,'#090d19be');
    circle(ctx,x,y,r,alloy(ctx,x-r,y-r,x+r,y+r,style===0),'#1b1d24',.65);
    beam(ctx,x-r*.55,y+r*.33,x+r*.51,y-r*.36,.8,'#24242b');
  }

  function carrier(ctx,pose,style,glow,mild){
    const p=pose.p,h=pose.height;
    ctx.save();ctx.lineCap='round';
    // Slotted iron guides are visible down the two sides of the carriage.
    // They stop behind the LCD top third and remain clear of the main display.
    for(const dir of [-1,1]){
      const x=225+dir*66,d=31*pose.drive;
      const guideX=x+dir*d, y0=102, y1=h+12;
      beam(ctx,x+dir*2,y0,x+dir*2,y1+2,11,'#060a17bd');
      beam(ctx,x,y0,x,y1,8,alloy(ctx,x-4,0,x+4,0,style===0));
      beam(ctx,x+dir,y0+2,x+dir,y1-3,2.9,'#19232e');
      if(p>.18) {
        const length=(h-y0)-10;
        const n=min(14,Math.floor(length/7));
        for(let k=1;k<=n;k++)beam(ctx,x-2.2,y0+k*7,x+2.3,y0+k*7-2.5,.75,'#b1c4ce90');
      }
      if(!mild&&pose.drive>.10) {
        beam(ctx,x,h-12,guideX,h-23,11,'#0509148c');
        beam(ctx,x,h-14,guideX,h-27,8,alloy(ctx,x,h-18,x,h-7,true));
        rivet(ctx,guideX,h-26,3.9,style);
      }
      path(ctx,[[x-9,y0-1],[x-6,y0-12],[x+6,y0-12],[x+9,y0-1],[x+6,y0+7],[x-6,y0+7]],
        alloy(ctx,0,y0-12,0,y0+8,style===0),'#16171e',1.5);
      rivet(ctx,x,y0-2,3.7,style);
      if(pose.drive>.15) {
        ctx.fillStyle=ink(glow,.4+.4*pose.lock);
        ctx.fillRect(x-2.2,h-10,4.4,2.0);
      }
    }
    ctx.restore();
  }

  function bezel(ctx,pose,state,theme,glow,confirm){
    const r=pose.aperture, depth=10*pose.lock;
    ctx.save();
    ctx.scale(1,.91+.075*pose.drive);
    ctx.beginPath();ctx.arc(2,3,r+10,0,TAU);ctx.arc(0,0,r-3,0,TAU,true);
    ctx.fillStyle='#070916a6';ctx.fill('evenodd');
    ctx.beginPath();ctx.arc(0,0,r+8,0,TAU);ctx.arc(0,0,r-1.5,0,TAU,true);
    ctx.fillStyle=alloy(ctx,-r,-r-6,r,r+7,confirm||state.style===0);ctx.fill('evenodd');
    ctx.beginPath();ctx.arc(0,0,r+2,0,TAU);ctx.arc(0,0,r-3,0,TAU,true);
    ctx.fillStyle='#071018';ctx.fill('evenodd');
    if(!state.mild&&pose.drive>.28){
      const highlight=ctx.createRadialGradient(0,0,r-4,0,0,r+14);
      highlight.addColorStop(0,ink(glow,0));
      highlight.addColorStop(.27,ink(glow,.56*pose.lock));
      highlight.addColorStop(1,ink(glow,0));
      ctx.fillStyle=highlight;ctx.fillRect(-r-14,-r-14,2*r+28,2*r+28);
    }
    for(let i=0;i<7;i++) {
      const a=(i-3)*.73-PI/2;
      ctx.beginPath();ctx.arc(0,0,r+2.4,a-.215,a+.215);
      ctx.strokeStyle=ink(glow,(state.mild?.40:.37+.48*pose.lock)*(.83+.17*(i%2)));
      ctx.lineWidth=2.5;ctx.stroke();
    }
    // Twin shutter leaves coupled to the outer wing axles expose the
    // harbour sun only at the roof. A real vertical drop needs a clear bore.
    if (pose.clutch && pose.drive>=.33) {
      const radius=r-3, gap=radius*(.09+.68*pose.extension);
      ctx.save();
      ctx.beginPath();ctx.arc(0,0,radius,0,TAU);ctx.clip();
      const lens=ctx.createRadialGradient(-4,-5,1,0,0,radius);
      lens.addColorStop(0,'#fffad5');lens.addColorStop(.42,'#ffd069');
      lens.addColorStop(.68,'#de652c');lens.addColorStop(1,'#3b1421');
      circle(ctx,0,0,radius,lens);
      for (const side of [-1,1]) {
        ctx.save();ctx.scale(side,1);
        const x=gap+1;
        path(ctx,[[x-4,-r],[x+r,-r],[x+r,r],[x-4,r],[x+2,0]],
          alloy(ctx,0,-r,0,r,state.style===0),'#0c101d',1.2);
        path(ctx,[[x+1,-r],[x+r,-r],[x+r,r],[x+1,r],[x+7,0]],'#102032');
        beam(ctx,x+2,-6,x+4,0,1.4,ink(glow,.95));
        ctx.restore();
      }
      ctx.restore();
    }
    if(pose.drive<.33) {
      circle(ctx,0,0,r-3,'#102032');
      ctx.fillStyle=theme.accent;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 15px serif';
      ctx.fillText(theme.key,0,0);
    }
    if(pose.lock>.44) {
      const cap=confirm ? (pose.clutch ? '通常大当り' : '大当り') : '潮 門';
      const y=r+17+depth*.22;
      // The caption bridges under the aperture rather than covering the reels.
      path(ctx,[[-37,y-8],[37,y-8],[31,y+8],[-31,y+8]],'#111927',ink(glow,.58),1.2);
      ctx.font='bold 10.5px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=confirm?'#fff1ce':theme.accent;ctx.fillText(cap,0,y+.3);
    }
    ctx.restore();
  }

  const parked=[], held=new Map();
  function drawAt(ctx, state, pose, theme) {
    const win=Boolean(state.winScene)&&pose.drive>.58;
    const tone=state.tier==='gold'?honey:state.tier==='red'?color('fd6254'):theme.glow;
    const glow=win?color('ffe3a1'):mix(theme.glow,tone,pose.drive*.83);
    const prismatic=(state.mild?.65:1)+pose.lock*(win?.56:.26);
    carrier(ctx,pose,state.style,glow,state.mild);
    const material=win? {...theme,hull:mix(theme.hull,copper,.36),lacquer:mix(theme.lacquer,copper,.70)}:theme;
    ctx.save();ctx.translate(225,pose.height);ctx.lineJoin='round';

    // Separate physical hinge axes; the driven coupler at each elbow changes
    // its projection as the second panel rolls, not just its 2D scale.
    const list=[];
    for(const side of [-1,1]) {
      // A shallower rake keeps the crown clear of the glass and the LCD.
      const main=rotation(pose.angle,.16-.44*pose.drive,-.20+pose.drive*.10+pose.clutch*.20);
      const outer=rotation(pose.outer,.18-pose.extension*.45,-.25-pose.extension*.10+pose.clutch*.38);
      const project=p=>{
        const [x,y,z]=main(p);
        return V(side*(x*(.85-.24*pose.clutch*pose.extension)+pose.spread),y-5,z+7);
      };
      const extend=p=>{
        const q=outer(p);
        return project(at(q,54+pose.extension*4,-10-pose.extension*5,2-pose.extension*7));
      };
      submit(list,frame,project,side<0);
      submit(list,elbow,p=>project(at(p,59,-11,0)),side<0);
      submit(list,insert,extend,side<0);
      if(!state.mild) {
        submit(list,lug,p=>project(at(p,7,-4,3)),side<0);
        submit(list,lug,p=>extend(at(p,17,1,0)),side<0);
      }
    }
    if(!state.mild)for(let i=0;i<8;i++){
      const a=i*TAU/8, rf=pose.aperture-20, turn=rotation(0,0,a+pose.drive*.18);
      submit(list,tooth,p=>turn(at(p,rf,0,2)),false);
    }
    // The visible length of the polished piston rod is the length needed
    // to close the linkage, including the part hidden under either hub.
    for(const d of [-1,1]){
      const x=d*pose.spread;
      beam(ctx,d*(pose.aperture+1),5,x+3*d,2,11,'#070a1499');
      beam(ctx,d*(pose.aperture+2),4,x+3*d,1,7,alloy(ctx,0,-2,0,8,state.style===0));
      beam(ctx,d*(pose.aperture+5),3,x-4*d,0,1.1,ink(glow,.59+.26*pose.lock));
    }
    painted(ctx,list,material,glow,prismatic,state.mild);
    bezel(ctx,pose,state,theme,glow,win);
    for(const dir of [-1,1]){
      const x=dir*(pose.spread+5),y=-2;
      rivet(ctx,x,y,5.5,state.style);
      if(pose.lock>.15&&!state.mild)circle(ctx,x+dir*13,y-8,1.8,ink(glow,pose.lock));
    }
    ctx.restore();
  }

  function reflectedStory(ctx,state,pose,theme){
    if(state.mild||!state.performance)return;
    const {flare=0,drive=0}=state.performance;
    const power=Math.max(flare,drive*.53);
    if(power<.016)return;
    const color=state.tier==='gold'?honey:theme.glow;
    ctx.save();ctx.lineCap='round';
    // Two real-world reflection cues in the sightglass: rail glints chase
    // the brace, and the latch receives a short specular kick. Not a flash.
    for(const side of [-1,1]){
      const x=225+side*67, y=pose.height-10*Math.max(.12,drive);
      const roll=ctx.createLinearGradient(0,y-24,0,y+17);
      roll.addColorStop(0,ink(color,0));
      roll.addColorStop(.56,ink(color,power*.84));
      roll.addColorStop(1,ink(color,0));
      beam(ctx,x,y-22,x,y+17,2.3,roll);
    }
    const r=pose.aperture+5;
    ctx.beginPath();ctx.ellipse(225,pose.height,r,r*.942,0,-2.6+flare*.23,-.54+flare*.21);
    ctx.strokeStyle=ink(color,power*.69);ctx.lineWidth=2;ctx.stroke();
    ctx.restore();
  }

  function draw(ctx, state) {
    const style=Number.isInteger(state.style) && styles[state.style]?state.style:0;
    const theme=styles[style];
    const pose=actuated(state);
    ctx.save();
    // Keep display and frame entirely out of both shooting rails and every
    // input. Balls draw AFTER this part, so their paths always stay readable.
    ctx.beginPath();ctx.rect(62,73,326,257);ctx.clip();
    if(!pose.active) {
      const key=style+(state.mild?3:0);
      if(!parked[key]) {
        const c=document.createElement('canvas');c.width=2*326;c.height=2*113;
        const b=c.getContext('2d');
        b.setTransform(2,0,0,2,-124,-146);
        const idle={style,mild:state.mild, tier:'normal',winScene:false, height:122, targetY:122, open:0};
        drawAt(b,idle,actuated(idle),theme);
        parked[key]=c;
      }
      ctx.drawImage(parked[key],62,73,326,113);
    } else if (pose.p >= .995 && state.targetY > 176 && state.open >= .982) {
      // The hard stop has no time-varying lighting. Reuse a still frame while
      // the solenoid holds it. Bound the cache across models and cue colours.
      const key=[style,state.mild,state.tier,state.winScene].join(':');
      let c=held.get(key);
      if(c)held.delete(key);
      else {
        c=document.createElement('canvas');c.width=2*326;c.height=2*257;
        const b=c.getContext('2d');
        b.setTransform(2,0,0,2,-124,-146);
        const locked={...state,style,height:254,open:1,targetY:254};
        drawAt(b,locked,actuated(locked),theme);
        if(held.size>=3)held.delete(held.keys().next().value);
      }
      held.set(key,c);ctx.drawImage(c,62,73,326,257);
    } else drawAt(ctx,{...state,style},pose,theme);
    reflectedStory(ctx,state,pose,theme);
    ctx.restore();
  }

  function engrave(ctx,style) {
    const theme=styles[style]||styles[0];
    // A bolt-on serviced rail, hardware and printed serial plates. No new
    // opaque art on trajectory/entry lanes. These are baked in the backplate.
    ctx.save();
    for(const dir of [-1,1]) {
      ctx.save();
      if(dir===1){ctx.translate(450,0);ctx.scale(-1,1)}
      path(ctx,[[23,50],[30,38],[62,21],[88,21],[78,28],[54,37],[34,57],[23,88]],
        alloy(ctx,10,36,62,48,style===0),'#101723',1.7);
      for(let i=0;i<6;i++)beam(ctx,32+i*5,53-i*4,42+i*4,42-i*3,.72,'#f3eee282');
      path(ctx,[[108,43],[150,27],[168,25],[161,31],[127,42],[107,51]],
        '#071019',theme.accent,1);
      for(let i=0;i<5;i++)circle(ctx,115+i*9,45-i*3,1,theme.accent);
      for(const [x,y] of [[34,51],[63,29],[28,671],[59,689]]) rivet(ctx,x,y,3.6,style);
      ctx.restore();
    }
    const x=225,y=64;
    path(ctx,[[x-41,y-7],[x+41,y-7],[x+33,y+4],[x-33,y+4]],'#151620',theme.accent,1.1);
    ctx.fillStyle=theme.accent;ctx.font='bold 7px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('潮 門   /   '+theme.tag,x,y-.8);
    ctx.restore();
  }
  window.__JUN_PACHI_MECH=Object.freeze({draw,engrave});
})();
