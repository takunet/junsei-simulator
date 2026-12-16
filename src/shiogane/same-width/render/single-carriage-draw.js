/* One rigid moving carriage, one stationary playing floor. Canvas only.
 * A tiny read-only view of an externally-owned physical snapshot; no RNG,
 * actuator timing, inputs, accounts, counters, persistence, or prizes.
 */
((root)=>{
  'use strict';
  function libs(){
    if(typeof module==='object'&&module.exports)return {
      view:require('./tower-view.js'),art:require('./onomichi_tower_medal_art.js'),lift:require('./floor-lift-view.js')};
    return {view:root.__JUN_TOWER_VIEW,art:root.__JUN_SHIOGANE_ART,lift:root.__JUN_SHIOGANE_FLOOR_LIFT_VIEW};
  }
  const NAMES=Object.freeze({
    mainY:['mainY','floorY'],mainBack:['mainBack','floorBack'],mainLip:['mainLip','floorLip','front'],
    mainHalf:['mainHalf','floorHalf','halfWidth'],receiveY:['receiveY','trayY'],end:['end','trayEnd'],
    carriageY:['carriageY','deckY','topY'],carriageDepth:['carriageDepth','depth','topDepth'],
    carriageHalf:['carriageHalf','topHalf'],entryY:['entryY','feedY'],entryZ:['entryZ','feedZ'],visibleFallDepth:['visibleFallDepth']
  });
  const DEFAULTS=Object.freeze({mainY:0,mainBack:.34,mainLip:3.34,mainHalf:1.30,receiveY:-.64,end:4.37,
    carriageY:.30,carriageDepth:1.94,carriageHalf:1.20,entryY:.76,entryZ:1.53,visibleFallDepth:.118});
  function geometry(g){
    const out={};
    for(const [k,list] of Object.entries(NAMES))out[k]=list.map(n=>g?.[n]).find(Number.isFinite)??DEFAULTS[k];
    // An old core without a fixed cover gets the original fully exposed view.
    // A cover is authoritative only if the current board publishes its edge.
    const front=g?.coverFrontZ??g?.carriageCover?.frontZ,home=g?.carriageHome,forward=g?.carriageForward;
    if([front,home,forward].every(Number.isFinite)&&front>out.mainBack&&front<home&&home<forward&&forward<out.mainLip){
      const top=g?.carriageCover?.roofY;
      out.cover=Object.freeze({front,home,forward,roof:Number.isFinite(top)&&top>out.carriageY?top:out.carriageY+.11});
    }
    out.chassisDepth=Number.isFinite(g?.chassisDepth)&&g.chassisDepth>=out.carriageDepth?g.chassisDepth:out.carriageDepth;
    const stripper=g?.fixedStripper;
    if(stripper&&[stripper.xHalf,stripper.z,stripper.baseY,stripper.topY].every(Number.isFinite)&&
        stripper.xHalf>0&&stripper.xHalf<=out.carriageHalf&&Math.abs(stripper.z-out.cover?.front)<.00001&&stripper.topY>stripper.baseY){
      out.fixedStripper=Object.freeze({xHalf:stripper.xHalf,z:stripper.z,baseY:stripper.baseY,topY:stripper.topY});
    }
    if(out.mainY>=out.carriageY||out.mainY<=out.receiveY||out.mainBack>=out.mainLip||out.mainLip>=out.end||
       out.carriageHalf<=0||out.mainHalf<out.carriageHalf||out.carriageDepth<=.2)return null;
    return Object.freeze(out);
  }
  function pose(g,mechanism){
    const front=mechanism?.carriageZ;
    if(!g||!Number.isFinite(front)||front>g.mainLip||front<=g.mainBack)return null;
    const rear=front-g.carriageDepth,half=g.carriageHalf,topY=g.carriageY,floorY=g.mainY;
    // The leading edge of the top and the working vertical face share
    // precisely one Z. Both ends translate with the same single pose.
    const top=[[-half,topY,rear],[half,topY,rear],[half,topY,front],[-half,topY,front]];
    const face=[top[3],top[2],[half,floorY,front],[-half,floorY,front]];
    return {front,rear,half,topY,floorY,top,face};
  }
  function exposedTop(g,m){
    if(!g||!m)return null;
    const rear=g.cover?Math.max(m.rear,g.cover.front):m.rear;
    return Object.freeze({back:rear,front:m.front,half:m.half,depth:Math.max(0,m.front-rear)});
  }
  const rim=Array.from({length:10},(_,i)=>[Math.cos(i*Math.PI/5),Math.sin(i*Math.PI/5)]);
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  function buildPainter(c,P){
    const trace=points=>{
      c.beginPath();for(let i=0;i<points.length;i++){const p=points[i];if(!i)c.moveTo(p[0],p[1]);else c.lineTo(p[0],p[1]);}
    };
    const path=(world)=>{const ar=world.map(v=>P(...v));trace(ar);c.closePath();return ar;};
    const poly=(world,fill,edge)=>{
      const ar=path(world);
      if(Array.isArray(fill)){
        const y0=Math.min(...ar.map(p=>p[1])),y1=Math.max(...ar.map(p=>p[1]));
        const paint=c.createLinearGradient(0,y0,0,Math.max(y0+.001,y1));
        fill.forEach((value,i)=>paint.addColorStop(i/(fill.length-1),value));c.fillStyle=paint;
      }else c.fillStyle=fill;
      c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=.76;c.stroke();}
    };
    const line=(world,ink,lw=1)=>{trace(world.map(v=>P(...v)));c.strokeStyle=ink;c.lineWidth=lw;c.stroke();};
    const bed=(x0,x1,z0,z1,y,col,edge)=>poly([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],col,edge);
    const front=(l,r,z,y0,y1,col,edge)=>poly([[l,y1,z],[r,y1,z],[r,y0,z],[l,y0,z]],col,edge);
    const side=(x,z0,z1,y0,y1,col,edge)=>poly([[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]],col,edge);
    return {trace,path,poly,line,bed,front,side};
  }
  function floorDeck(c,paint,g,m,hidden){
    const {bed,front,side,line}=paint,{mainHalf:a,mainBack:b,mainLip:f,mainY:y,receiveY:ty,end:e}=g;
    // The playing floor is a single rigid slab fixed relative to the rails.
    if(!hidden){
      bed(-a-.045,a+.045,b-.14,e+.05,ty-.04,'#28353a','#687771');
      bed(-a,a,f+.008,e,ty,['#3b3b31','#615a4a','#766d5d'],'#8d846e');
      front(-a,a,f,ty,y,['#657976','#42575e','#22353c'],'#283e45');
      front(-a+.027,a-.027,f+.002,ty+.155,ty+.168,'#1c313995');
      front(-a+.027,a-.027,f+.002,ty+.168,ty+.179,'#a4aa965e');
      for(const x of [-a,a])side(x,f,e,ty,ty+.105,['#627b78','#455b62','#293e48'],'#354e54');
    }
    bed(-a,a,b,f,y,['#5b4841','#776755','#786956','#5c4c43'],'#a2896b');
    for(let i=-3;i<=3;i++)bed(i*.314-.005,i*.314+.005,b+.04,f-.033,y+.001,'#c5ae8030');
    bed(-a+.033,a-.033,f-.026,f,y+.003,'#bba37a');
    front(-a,a,f,y,y+.013,'#bdaa83','#73574a');
    for(const s of [-1,1]){
      const x=s*a,o=x+s*.069;
      side(x,b,f,y,.119,['#866a4f','#a98d69','#715548'],'#41595e');
      bed(Math.min(x,o),Math.max(x,o),b,f,.119,['#95785a','#c9a979','#977c61'],'#435d63');
      line([[o,.116,b+.02],[o,.116,f-.014]],'#e1bd8789',.70);
    }
    // The carriage casts a narrow soft shadow onto the stationary floor.
    // No box/second pusher is drawn on this floor at any phase.
    const z0=clamp(m.front-.025,b,f),z1=clamp(m.front+.30,b,f);
    if(z1>z0)bed(-m.half,m.half,z0,z1,y+.002,['#152d3bde','#344f584e','#55746a00']);
    let s=3687;
    for(let i=0;i<37;i++){
      s=(Math.imul(s,1664525)+1013904223)>>>0;const x=((s%901)/450.5-1)*a*.94;
      s=(Math.imul(s,1664525)+1013904223)>>>0;const z=b+.16+(f-b-.29)*(s%997)/997;
      line([[x,y+.004,z],[x+.026,y+.004,z+.043]],i%3?'#d6b88737':'#291c1d5d',i%7?.55:.82);
    }
  }
  function mouths(paint,g,scene){
    const y=g.mainY,known=[];
    for(const h of (scene.checkers||[]).slice(0,2)){
      if(!['left','right'].includes(h.side)||![h.x,h.z,h.width,h.depth,h.checkerY].every(Number.isFinite)||
          h.width<=0||h.depth<=0||known.some(x=>x.side===h.side))continue;
      const x0=h.x-h.width*.5,x1=h.x+h.width*.5,z0=h.z-h.depth*.5,z1=h.z+h.depth*.5;
      if(scene.geometry?.mainHalf&&scene.geometry.mainHalf<.95){
        paint.bed(x0-.014,x1+.014,z0-.013,z1+.014,y+.005,['#a8855d','#47302d','#a17b51'],'#21181b');
        paint.bed(x0,x1,z0,z1,y+.008,['#20161b','#100c10','#22171e'],'#b18a5c');
        paint.line([[x0+.014,y+.011,z0+.008],[x1-.014,y+.011,z0+.008]],'#af805581',.68);
      }else paint.bed(x0,x1,z0,z1,y+.005,['#282022','#110e13','#181619'],'#a07952');
      paint.line([[x0,y+.006,z1],[x1,y+.006,z1]],'#d0a57796',1.2);
      known.push({...h,x0,x1,z0,z1});
    }
    return known;
  }
  function carriageBody(paint,g,m){
    const {poly,bed,side,line}=paint,{half:a,topY:y,floorY:b,rear,front:f}=m;
    // One shape, sharing literal vertices at the folded leading edge.
    poly(m.top,['#806a56','#a68e70','#99826b','#7d6758'],'#45616a');
    for(const x of [-a,a])side(x,rear,f,b,y,['#886b55','#695041','#594237'],'#243d46');
    poly(m.face,['#9c8168','#b69a78','#846851','#5e443b'],'#29434e');
    bed(-a+.018,a-.018,f-.019,f,y+.001,'#d9b884');
    line([m.top[3],m.top[2]],'#f3ca8cb3',.80);
    // Matte brushing on the traveling face; keep it unbroken horizontally so
    // the eye follows one metal edge rather than a separate lower actuator.
    line([[-a+.022,b+.016,f],[a-.022,b+.016,f]],'#172e3c9b',.90);
    const grid=[-.97,-.74,-.57,-.30,.30,.57,.74,.97];
    for(let i=0;i<grid.length;i++){
      const x=grid[i];
      line([[a*x,y+.001,rear+.10],[a*x+.012,y+.001,rear+.31+i%4*.06]],i%2?'#d2d8c56a':'#54686f52',.65);
    }
    for(const d of [-1,1]){
      const x=d*(a-.036);
      line([[x,y+.001,rear+.005],[x,y+.001,f-.023]],'#d7e5d36e',.63);
    }
  }
  function fixedCover(p,g,mechanism){
    const roof=g.cover;
    if(!roof)return;
    const {bed,front,side,line}=p,a=g.carriageHalf+.036,z=roof.front,Y=roof.roof;
    const back=Math.max(g.mainBack,roof.home-g.chassisDepth);
    const trim=g.carriageY+.027;
    // A broad stationary hood installed to the rear casing, not a second pusher.
    // The slim front trim stays at the same world Z in either carriage pose.
    bed(-a,a,back,z,Y,['#39282b','#503530','#60453a'],'#312027');
    front(-a,a,z,trim,Y,['#85654c','#594039','#39272a'],'#21181d');
    for(const x of [-a,a])side(x,back,z,trim,Y,['#735344','#53383a'],'#36262a');
    line([[-a,trim+.011,z],[a,trim+.011,z]],'#c0966680',.71);
    line([[-a+.02,Y+.001,z-.018],[a-.02,Y+.001,z-.018]],'#9a75558f',.60);
    for(let i=-2;i<=2;i++){
      const x=i*a*.291;
      bed(x-.040,x+.04,z-.133,z-.040,Y+.002,['#23171c','#312225'],'#7d57495c');
    }
    const s=g.fixedStripper;
    if(s&&mechanism?.stripper===true){
      front(-s.xHalf,s.xHalf,s.z+.006,s.baseY,s.topY,['#846650','#5c453d'],'#3d2928');
      line([[-s.xHalf,s.topY,s.z+.006],[s.xHalf,s.topY,s.z+.006]],'#c99e6996',.66);
    }
  }
  function passiveGuideGeometry(raw,g){
    if(!raw||!g)return null;
    const {y,center,slope,halfWidth,halfDepth}=raw;
    const z0=raw.backZ??(center-halfDepth),z1=raw.frontZ??(center+halfDepth);
    if(![y,center,slope,halfWidth,z0,z1].every(Number.isFinite)||
      halfWidth<=.05||halfWidth>g.carriageHalf+.001||slope<0||slope>.63||
      z0<g.mainBack||z1>g.mainLip||z1-z0<.018||z1-z0>.70)return null;
    const guideY=z=>y-slope*(z-center),backY=guideY(z0),frontY=guideY(z1);
    if(frontY<=g.carriageY+.006||backY>=g.entryY-.003)return null;
    return Object.freeze({y,center,slope,halfWidth,z0,z1,backY,frontY});
  }
  function belowGuide(q,g,r,t){
    if(!g||!q||['checker-air','lower-air','outlet'].includes(q.stage)||
      Math.abs(q.x)>g.halfWidth+r*.25||q.z<g.z0-r*.25||q.z>g.z1+r*.25)return false;
    return q.y+t*.5<=g.y-g.slope*(q.z-g.center)+.0003;
  }
  function drawGuide(p,g){
    // The transparent physical surface is exactly the supplied plane.
    // Brass cap material adds negligible edge thickness, not a second shelf.
    const {poly,line}=p,{z0,z1,halfWidth:x,backY:b,frontY:f}=g;
    const guideY=z=>g.y-g.slope*(z-g.center);
    const run=z1-z0,inset=Math.min(.019,run*.135),z=z1-inset;
    poly([[-x,b,z0],[x,b,z0],[x,f,z1],[-x,f,z1]],
      ['#dac6a01d','#ffefd735','#e1cca895','#68504728'],'#c99e6459');
    // Broad, quiet reflection. Never an opaque floor, lamp or reward cue.
    const a=z0+run*.28,k=z0+run*.50;
    poly([[-x+.019,guideY(a)+.001,a],[x-.019,guideY(a)+.001,a],
      [x-.019,guideY(k)+.001,k],[-x+.019,guideY(k)+.001,k]],'#fff0d218');
    const y=guideY(z);
    poly([[-x,y+.002,z],[x,y+.002,z],[x,f+.002,z1],[-x,f+.002,z1]],
      ['#7c523b92','#daae72c4','#7f543caa'],'#553b31b4');
    poly([[-x,f+.002,z1],[x,f+.002,z1],[x,f-.007,z1],[-x,f-.007,z1]],
      ['#cda66dcc','#674333c8'],'#3e2a28a0');
    line([[-x+.008,f+.0025,z1],[x-.008,f+.0025,z1]],'#ffe1aabb',.70);
    for(const sign of [-1,1]){
      line([[sign*x,b+.001,z0],[sign*x,f+.002,z1]],'#c99b64bc',.89);
      const y0=guideY(z)+.003;
      line([[sign*(x-.028),y0,z],[sign*(x-.013),y0,z]],'#37262bc7',1.28);
    }
  }
  function returnRim({front,line},g){
    const {mainHalf:a,receiveY:y,end:z}=g;
    front(-a-.029,a+.029,z,y-.036,y+.069,['#a9a28c','#6a7970','#314b53'],'#536c6b');
    line([[-a,y+.065,z],[a,y+.065,z]],'#dcd0a87a',.86);
  }
  function silhouetteParts(scene,m,g,physicalCoins=scene.coins||[]){
    const bins={behind:[],ahead:[],onCarriage:[],flight:[],receiver:[]};
    for(const p of [...physicalCoins,...(scene.lastOutlet||[])]){
      if(![p.x,p.y,p.z].every(Number.isFinite))continue;
      const st=p.stage,ss=p.support;
      const supported=ss==='carriage'||ss==='carrier';
      const receiver=ss==='receiver'||st==='outlet'||st==='receiver';
      if(receiver){bins.receiver.push(p);continue;}
      if(supported){bins.onCarriage.push(p);continue;}
      const behind=p.z<m.front&&p.y<g.carriageY&&Math.abs(p.x)<=m.half;
      if(behind)bins.behind.push(p);
      else if(st==='entry'||/air|fall/.test(st||''))bins.flight.push(p);
      else bins.ahead.push(p);
    }
    return bins;
  }
  function denseTower(p){return typeof p.towerId==='string'&&p.towerId.length>0&&['tower','shaft','construction','lift','carrier-lift'].includes(p.support)&&
    Math.abs(p.bank||0)+Math.abs(p.tilt||0)<.001;}
  function make({width,height,core,shot='headOn'}={}){
    const {view,art,lift}=libs();
    const g=geometry(core?.geometry);if(!g||!core||!view||!art||!['headOn','headOnRaised','headOnTall'].includes(shot))return null;
    const baseGuide=passiveGuideGeometry(core.geometry.passiveGuide,g);
    const field=Object.freeze({halfWidth:g.mainHalf,back:g.mainBack,front:g.mainLip,trayY:g.receiveY,trayEnd:g.end,mainY:g.mainY,visibleFallDepth:g.visibleFallDepth,
      liftZ:core.geometry?.liftAperture?.z??(shot==='headOnTall'&&g.cover?g.cover.forward+.17:undefined),maxTowerHeight:Math.ceil(1000/6)*(core.thickness||.0063)});
    const P=view.makeProjector({width,height,field,shot});if(!P)return null;
    const drop=shot!=='headOn'?view.dropAperture(P,field):null;
    const r=core.radius||.048,t=core.thickness||.0063;
    function shadows(c,paint,parts,deck){
      const {half,z0,z1,y}=deck;c.save();
      try{
        paint.path([[-half,y,z0],[half,y,z0],[half,y,z1],[-half,y,z1]]);c.clip();
        for(const p of parts){
          if(p.z>z1+r||p.z<z0-r)continue;
          const lift=Math.max(0,p.y-y);
          if(lift>.031&&denseTower(p))continue;
          const spread=r+clamp(lift*.10,0,.032);
          paint.poly(rim.map(([x,z])=>[p.x+spread*x,y+.002,p.z+spread*z*.93]),
            'rgba(17,27,28,'+clamp(.32-.46*lift,.055,.31)+')');
        }
      }finally{c.restore();}
    }
    function drawMedals(c,parts,air=false,denseFlat=false){
      return art.drawMedals(c,parts.map(p=>({
        x:p.x,y:p.y,z:p.z,r,thickness:t,spin:p.spin||0,fastFlat:denseFlat&&denseTower(p),
        // Roll about Z, then pitch about X: the Y component agrees with
        // the solver's radiusY. Spin is only rotation about the disc normal.
        lx:-Math.sin(p.bank||0),lz:Math.cos(p.bank||0)*Math.sin(p.tilt||0),
        ny:Math.cos(p.bank||0)*Math.cos(p.tilt||0),
        finish:(p.finish==='silver'||p.finish===1)?1:(p.finish==='gold'||p.finish===0)?0:(p.tone===2||p.tone===4?1:0)
      })),{project:P,segments:air||width>=314?12:8,light:[-.36,.87,.34],denseFlat}).drawn;
    }
    function draw(c,scene,{reduced=false}={}){
      const m=pose(g,scene?.mechanism);if(!c||!m)return null;
      const p=buildPainter(c,P);
      const source=Object.hasOwn(scene,'passiveGuide')?scene.passiveGuide:
        Object.hasOwn(scene.geometry||{},'passiveGuide')?scene.geometry.passiveGuide:undefined;
      const guide=source===undefined?baseGuide:passiveGuideGeometry(source,g);
      const opening=lift?.intake(scene,g,core.geometry.liftAperture);
      const sweep=lift?.sweepPose?.(scene,g,m.front);
      // This can remove only an authoritative construction medal below the
      // floor plane. Real recirculating medals, checkers, and orbs keep their pass.
      const mix=lift?.parts(scene.coins||[],opening,t,g.mainY)??{above:scene.coins||[],below:[],hidden:0};
      const exposed=exposedTop(g,m),before=mix.above;
      // Physical deck medals physically under the fixed hood are hidden by
      // that hood. Ordinary lower-floor medals and airborne above it remain.
      const roofCoins=g.cover?before.filter(q=>q&&(q.support==='carriage'||q.support==='carrier'||q.stage==='carrier')&&
        Number.isFinite(q.z)&&q.z-r<g.cover.front&&q.y<=g.cover.roof):[];
      const roofMask=new Set(roofCoins),occluded=roofCoins.filter(q=>q.z+r<g.cover.front),
        partlyOccluded=roofCoins.filter(q=>q.z+r>=g.cover.front);
      const b=silhouetteParts(scene,m,g,roofMask.size?before.filter(q=>!roofMask.has(q)):before);
      const lower={half:g.mainHalf,y:g.mainY,z0:g.mainBack,z1:g.mainLip};
      const upper={half:m.half,y:m.topY,z0:m.rear,z1:m.front};
      const receiver={half:g.mainHalf,y:g.receiveY,z0:g.mainLip+.008,z1:g.end};
      c.save();
      try{
        floorDeck(c,p,g,m,drop);
        lift?.drawDeck(p,opening,{reduced,project:P});
        const liftBelow=mix.below.length?lift.clipUnder(c,p,opening,()=>drawMedals(c,mix.below,true)):0;
        const physicalMouths=mouths(p,g,scene);
        if(!drop)shadows(c,p,[...b.receiver,...b.flight.filter(q=>q.z>g.mainLip)],receiver);
        shadows(c,p,[...b.behind,...b.ahead,...b.flight.filter(q=>q.y<m.topY)],lower);
        const dense=mix.above.length>=400;
        const far=drawMedals(c,b.behind.filter(q=>q.stage!=='checker-air'),false,dense);
        carriageBody(p,g,m);
        shadows(c,p,[...b.onCarriage,...partlyOccluded],{...upper,z0:exposed.back});
        fixedCover(p,g,scene.mechanism);
        // The physical rake is in front of the travelling carriage, but
        // ordinary moving medals and standing towers keep their depth pass.
        lift?.drawSweep?.(p,sweep);
        // Each straddling medal keeps exactly its supplied center and tilt.
        // Draw only the visible sector past the hood, never on top of it.
        let atCover=0;
        for(const q of partlyOccluded){
          const limit=P(0,Math.max(m.topY,q.y-t*.5),g.cover.front)[1];
          if(!Number.isFinite(limit)||limit>=height)continue;
          c.save();
          try{c.beginPath();c.rect(0,Math.max(0,limit),width,height-Math.max(0,limit));c.clip();
            atCover+=drawMedals(c,[q],true);
          }finally{c.restore();}
        }
        const lowerFlight=drop?b.flight.filter(q=>q.stage==='lower-air'):[];
        const checkerFlight=[...b.flight,...b.ahead,...b.behind].filter(q=>q.stage==='checker-air');
        const visibleFlight=b.flight.filter(q=>q.stage!=='checker-air'&&(!drop||q.stage!=='lower-air'));
        let through=0;
        const frontGroup=[...b.onCarriage,...b.ahead.filter(q=>q.stage!=='checker-air'),...(drop?[]:b.receiver),...visibleFlight];
        let front;
        if(guide){
          const glass=[],visible=[];
          for(const q of frontGroup)(belowGuide(q,guide,r,t)?glass:visible).push(q);
          through=drawMedals(c,glass,false,dense);
          drawGuide(p,guide);
          front=drawMedals(c,visible,visibleFlight.length>0&&width>=315,dense);
        }else front=drawMedals(c,frontGroup,visibleFlight.length>0&&width>=315,dense);
        let behindShutter=0,lipDrawn=0,checkerDrawn=0;
        for(const h of physicalMouths){
          const inAir=checkerFlight.filter(q=>q.y>=h.checkerY&&q.x>=h.x0&&q.x<=h.x1&&q.z>=h.z0&&q.z<=h.z1);
          if(!inAir.length)continue;
          // World-space aperture clip, with the first visible falling
          // millimeters. The authoritative receipt body leaves this layer.
          c.save();
          const hs=Math.max(h.checkerY,g.mainY-.105);
          p.path([[h.x0,g.mainY+.02,h.z0],[h.x1,g.mainY+.02,h.z0],
            [h.x1,hs,h.z1],[h.x0,hs,h.z1]]);
          c.clip();checkerDrawn+=drawMedals(c,inAir,true);c.restore();
        }
        if(drop){
          // The dark slit is the only opening. Keep the initial part of a
          // real fall visible (not a synthetic particle); the collector
          // beneath has no drawn coins or visible face. The check uses
          // the projected world boundary, not the stage of the ledger.
          c.save();
          c.beginPath();c.rect(drop.x0,drop.y0-2,drop.x1-drop.x0,drop.y1-drop.y0+2);c.clip();
          const visible=lowerFlight.filter(q=>q.y>=drop.worldMin-r&&P(q.x,q.y,q.z)[1]<=drop.y1+4);
          lipDrawn=drawMedals(c,visible,true);
          behindShutter=lowerFlight.length-visible.length+b.receiver.length;
          c.restore();
        }else returnRim(p,g);
        return {drawn:far+front+through+lipDrawn+checkerDrawn+liftBelow+atCover,lipDrawn,behindShutter,liftBelow,liftHidden:mix.hidden,behindCover:occluded.length,atCover,exposed,guide,through,checkerDrawn,physicalCheckerCount:physicalMouths.length,pose:m,bins:Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.length]))};
      }finally{c.restore();}
    }
    return Object.freeze({project:P,field,geometry:g,drop,draw});
  }
  const api=Object.freeze({make,geometry,pose,exposedTop,passiveGuideGeometry,silhouetteParts});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_SINGLE_CARRIAGE_VIEW=api;
})(globalThis);
