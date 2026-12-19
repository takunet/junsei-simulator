/* Original Canvas art for the Shio-gane tower. No physics, balances, timers,
   browser I/O, game IDs or product DOM. All decorative pieces are immutable. */
(function(root){
  'use strict';
  const tau=Math.PI*2;
  const caption='盤面に敷いたメダルは装飾で、獲得枚数には含まれません。';
  const reference=Object.freeze({fieldWidth:2.60,comparisonWidthMm:660,diameter:.096,thickness:.0063});
  const world=Object.freeze({halfWidth:1.30,back:.30,front:3.34,trayEnd:4.37,trayY:-.64,
    raisedHeight:.30,raisedFront:1.72,raisedHalfWidth:1.20});
  const gold={face:[190,141,67],light:[255,236,181],shade:[69,43,23]};
  const silver={face:[169,178,182],light:[249,253,252],shade:[56,67,74]};
  const bounce=[239,165,100]; // amber reflection from the shallow cabinet lamp
  const presets=Object.freeze({
    small:Object.freeze({coinsPerCourse:16,courses:53,ring:.255}),
    medium:Object.freeze({coinsPerCourse:20,courses:75,ring:.322}),
    large:Object.freeze({coinsPerCourse:26,courses:99,ring:.418})
  });
  const clip=(v,a,b)=>Math.max(a,Math.min(b,v));
  const finite=(a,b)=>Number.isFinite(a)?a:b;
  const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
  const diff=(a,b)=>a.map((x,i)=>x-b[i]);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const smooth=(a,b,x)=>{const q=clip((x-a)/(b-a),0,1);return q*q*(3-2*q);};
  const color=rgb=>'rgb('+rgb.map(v=>Math.round(clip(v,0,255))).join(',')+')';
  const mix=(a,b,s)=>a.map((v,i)=>v+(b[i]-v)*s);
  // Quantisation is below one sRGB code value across the small changes in
  // incidence; cache the palette, not the geometry or its per-medal rotation.
  const brushSteps=64;
  function ramp(pal){
    return Object.freeze({
      matte:color(mix(pal.shade,pal.face,.79)),
      levels:Object.freeze(Array.from({length:brushSteps+1},(_,i)=>{
        const lit=i/brushSteps;
        return Object.freeze([
          color(mix(pal.shade,pal.face,.61+.12*lit)),
          color(mix(pal.shade,pal.face,.81+.15*lit)),
          color(mix(mix(pal.face,pal.light,.47+.51*lit),bounce,pal===silver?.012:.038)),
          color(mix(pal.face,pal.light,.24+.25*lit)),
          color(mix(pal.shade,pal.face,.69+.17*lit))
        ]);
      }))
    });
  }
  const silverRamp=ramp(silver),goldRamp=ramp(gold);
  const LIGHT_X=-.8660254,LIGHT_Y=-.5;
  const edgeInk=Object.freeze({gold:'rgba(62,38,19,.46)',silver:'rgba(48,58,64,.45)'});
  const edgeNear=Object.freeze({gold:'rgba(255,231,162,.75)',silver:'rgba(244,254,255,.77)'});
  const edgeBase=Object.freeze({gold:'#74502c',silver:'#68777e'});
  const isSilver=f=>f===1||f===3||f==='silver';
  function paintFace(c,x,y,X,Y,colors,shift){
    const reflect=c.createLinearGradient(x,y,X,Y);
    reflect.addColorStop(0,colors[0]);reflect.addColorStop(.27,colors[1]);
    // Broad diagonal reflection like an overhead strip, readable even on
    // a small silver face. Its centre still follows the physical normal.
    reflect.addColorStop(.45+shift*.80,colors[2]);reflect.addColorStop(.61+shift,colors[2]);
    reflect.addColorStop(.79+shift*.70,colors[3]);reflect.addColorStop(1,colors[4]);
    return reflect;
  }
  function seeded(seed){
    let n=seed>>>0;
    return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  }
  const ringCache=new Map();
  function circle(n) {
    if(!ringCache.has(n))ringCache.set(n,Object.freeze(Array.from({length:n},(_,i)=>Object.freeze([Math.cos(i*tau/n),Math.sin(i*tau/n)]))));
    return ringCache.get(n);
  }
  function visualDisc(x,y,z,r,thickness,finish,meta={}){
    return Object.freeze({x,y,z,r,thickness,finish,...meta,decoration:true,collectible:false});
  }
  function resolvedField(raw={}){
    const half=finite(raw.halfWidth,finite(raw.side,world.halfWidth));
    const max=finite(raw.maxX,half);
    return {half,max,back:finite(raw.back,world.back),front:finite(raw.front,world.front),
      trayEnd:finite(raw.trayEnd,finite(raw.maxZ,world.trayEnd)),trayY:finite(raw.trayY,finite(raw.floor,world.trayY)),
      raisedHeight:finite(raw.raisedHeight,world.raisedHeight),raisedFront:finite(raw.raisedFront,world.raisedFront),
      raisedHalfWidth:finite(raw.raisedHalfWidth,Math.min(half,world.raisedHalfWidth))};
  }
  function makeBackdrop({field=world,seed=0x597623,stages=3}={}){
    const F=resolvedField(field), roll=seeded(seed);
    if(F.half<.75||F.max>2.5||F.front-F.back<2.2||F.trayEnd-F.front<.66||F.trayY>-.2
      ||F.raisedFront-F.back<.75||F.front-F.raisedFront<.75||stages!==3&&stages!==2)
      throw new RangeError('unsupported cabinet footprint for decor');
    const baseY={upper:stages===3?F.raisedHeight+.0022:.0022,main:.0022,receive:F.trayY+.0022};
    const lowerPocket=F.half>=1.20?.78:F.half+.17;
    // The center prize channel is empty. Side pocket decor must disappear
    // once the caller leaves the static opening illustration.
    function cluster(cx,cz,rx,rz,layer,skip=0,gap=.115){
      const coins=[];
      const dx=gap*.5,dz=gap*.866;
      for(let row=-Math.ceil(rz/dz);row<=Math.ceil(rz/dz);row++)for(let k=-Math.ceil(rx/gap)-1;k<=Math.ceil(rx/gap)+1;k++){
        const qx=k*gap+(Math.abs(row)%2)*dx, qz=row*dz,power=layer==='receive'?2:3.60;
        if((Math.abs(qx/rx)**power+Math.abs(qz/rz)**power)>1||roll()<skip)continue;
        const x=cx+qx+(roll()-.5)*.010,z=cz+qz+(roll()-.5)*.009;
        const r=reference.diameter*.5*(.956+roll()*.085),t=reference.thickness*(.94+roll()*.12);
        const finish=Number(roll()>.54),lx=(roll()-.5)*.009,lz=(roll()-.5)*.009;
        const y=baseY[layer]+t*.5+r*Math.hypot(lx,lz);
        coins.push(visualDisc(x,y,z,r,t,finish,{layer,lx,lz,spin:roll()*tau,seat:0}));
      }
      return coins;
    }
    const upper=stages===3?
      cluster(0,(F.back+F.raisedFront)*.5+.018,F.raisedHalfWidth-.115,(F.raisedFront-F.back)*.395,'upper',.165,.106):
      cluster(0,(F.back+F.front)*.5,F.half-.16,(F.front-F.back)*.435,'upper',.29,.124);
    const main=stages===3?
      cluster(0,(F.raisedFront+F.front)*.5,F.half-.174,(F.front-F.raisedFront)*.380,'main',.235,.109):[];
    const receive=[],lowerZ=F.front+(F.trayEnd-F.front)*.59;
    const lowerHalf=Math.max(.112,F.max-lowerPocket-.112);
    const lowerX=lowerPocket+lowerHalf*.93;
    for(const dir of [-1,1]) {
      const side=cluster(dir*lowerX,lowerZ,lowerHalf,Math.min(.26,(F.trayEnd-F.front)*.235),'receive',.26,.110);
      side.forEach(m=>{if(Math.abs(m.x)+m.r<F.max-.030)receive.push(m);});
    }
    function nest(bases,layer,gate){
      const lifted=[];
      for(let i=0;i<bases.length;i++){
        const p=bases[i],chance=roll();
        if(chance>=gate)continue;
        const angle=roll()*tau,offset=p.r*(.098+roll()*.24),r=p.r*(.95+roll()*.05);
        const t=reference.thickness*(.91+roll()*.17),lx=(roll()-.5)*.047,lz=(roll()-.5)*.047;
        const y=p.y+p.thickness*.5+t*.5+r*Math.hypot(lx,lz)*.64;
        lifted.push(visualDisc(p.x+Math.cos(angle)*offset,y,p.z+Math.sin(angle)*offset,
          r,t,1-p.finish,{layer,lx,lz,spin:angle,seat:1,parent:i}));
      }
      return lifted;
    }
    const built=Object.freeze({upper:Object.freeze([...upper,...nest(upper,'upper',.42)]),
      main:Object.freeze([...main,...nest(main,'main',.46)]),
      receive:Object.freeze([...receive,...nest(receive,'receive',.44)])});
    return Object.freeze({type:'decorative-backdrop',collectible:false,caption,field:Object.freeze(F),layers:built});
  }
  function ringStudy(size,{x=0,y=.008,z=1.20}={}){
    const set=presets[size];
    if(!set||![x,y,z].every(Number.isFinite))throw new RangeError('unknown presentation ring');
    const t=reference.thickness,r=reference.diameter*.5;
    const columns=Object.freeze(Array.from({length:set.coinsPerCourse},(_,i)=>{
      const angle=tau*i/set.coinsPerCourse+.035;
      return Object.freeze({x:x+set.ring*Math.cos(angle),z:z+set.ring*Math.sin(angle),
        y,r,thickness:t,height:set.courses*t,angle,i});
    }));
    return Object.freeze({type:'decorative-ring-study',collectible:false,size,courses:set.courses,
      footprint:2*(r+set.ring),hole:2*(set.ring-r),
      height:set.courses*t,columns});
  }
  function outline(c,p,fill,stroke,width=.6){
    if(p.length<3)return;
    c.beginPath();c.moveTo(p[0][0],p[0][1]);for(let j=1;j<p.length;j++)c.lineTo(p[j][0],p[j][1]);c.closePath();
    c.fillStyle=fill;c.fill();
    if(stroke&&width>0){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function drawMedal(ctx,p,{project,eye=project?.eye||[0,2.65,6.65],light=[-.44,.75,.45],segments=12,center=null}={}){
    if(!ctx||typeof project!=='function'||!p||![p.x,p.y,p.z,p.r].every(Number.isFinite)||p.r<=0)return false;
    const pos=[p.x,p.y,p.z],cp=center||project(...pos);
    if(!cp||!cp.every(Number.isFinite))return false;
    const r=p.r,t=clip(finite(p.thickness,r*.13125),r*.105,r*.153);
    const lx=clip(finite(p.lx,0),-1,1),lz=clip(finite(p.lz,0),-1,1);
    const normal=unit([lx,p.ny!=null?finite(p.ny,1):Math.sqrt(Math.max(0,1-lx*lx-lz*lz)),lz]);
    if(!Math.hypot(...normal))normal[1]=1;
    const f=unit(diff(eye,pos)),lamp=unit(light), side=dot(normal,f)>=0?1:-1;
    const tangent=unit(cross(normal,Math.abs(normal[1])>.84?[0,0,1]:[0,1,0])), bitan=cross(normal,tangent);
    const metal=isSilver(p.finish)?'silver':'gold',pal=metal==='silver'?silver:gold;
    const n=segments>=24?28:segments>=18?18:segments<=8?8:12,rays=circle(n).map(([a,b])=>tangent.map((x,j)=>x*a+bitan[j]*b));
    const ringAt=(d,y)=>{
      const offsetX=y*normal[0],offsetY=y*normal[1],offsetZ=y*normal[2];
      return rays.map(v=>project(pos[0]+d*v[0]+offsetX,pos[1]+d*v[1]+offsetY,pos[2]+d*v[2]+offsetZ));
    };
    const first=ringAt(r,side*t*.316),last=ringAt(r,-side*t*.316),rounded=ringAt(r*.925,side*t*.5);
    if([first,last,rounded].some(arr=>arr.some(q=>!q||!q.every(Number.isFinite))))return false;
    const facing=side*dot(normal,lamp);
    // The sidewall and bevel use the identical face-edge unit direction.
    const edgeDirection=rays.map((ray,j)=>unit(ray.map((v,i)=>v+rays[(j+1)%n][i])));
    // Facing sidewall half only. Solid faceted side plus a milled bevel
    // produce a distinct rim without painting features on the blank face.
    for(let j=0;j<n;j++){
      const k=(j+1)%n,d=edgeDirection[j];
      if(dot(d,f)<-.08)continue;
      const angle=Math.max(0,dot(d,lamp)), reflected=smooth(.28,.94,angle);
      const warm=mix(pal.shade,pal.face,.25+.47*reflected);
      const edge=color(mix(warm,bounce,(pal===silver?.046:.13)*Math.max(0,Math.abs(d[0])-.42)));
      outline(ctx,[first[j],first[k],last[k],last[j]],edge);
    }
    for(let j=0;j<n;j++){
      const k=(j+1)%n,d=edgeDirection[j];
      const weld=.25+.22*Math.max(0,facing)+.53*smooth(.035,.80,dot(d,lamp));
      const rimTint=mix(pal.shade,pal.light,weld);
      outline(ctx,[rounded[j],rounded[k],first[k],first[j]],color(mix(rimTint,bounce,(pal===silver?.058:.17)*Math.max(0,Math.abs(d[0])-.27))));
    }
    // The lamp is fixed to the cabinet, not painted onto each blank disc.
    // Find its projected span using the existing face vertices. No added
    // projection, Canvas layer, gradient or stroke for this material.
    let lo=Infinity,hi=-Infinity,x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(let i=0;i<rounded.length;i++){
      const x=rounded[i][0],y=rounded[i][1];
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      const along=(x-cp[0])*LIGHT_X+(y-cp[1])*LIGHT_Y;
      if(along<lo)lo=along;if(along>hi)hi=along;
    }
    const brush=metal==='silver'?silverRamp:goldRamp;
    let finish=brush.matte;
    if(hi-lo>.38){
      // Reflected fixture catches a turning disc and then rolls away. Use
      // the existing physical disc normal; never synthesize spin or tilt.
      const hx=f[0]+lamp[0],hy=f[1]+lamp[1],hz=f[2]+lamp[2],len=Math.hypot(hx,hy,hz)||1;
      const spec=smooth(.31,.94,side*(normal[0]*hx+normal[1]*hy+normal[2]*hz)/len);
      const lit=clip(.60*facing+.40*spec,0,1);
      const shift=clip(side*(normal[0]*.19+normal[2]*.13),-.15,.13);
      finish=paintFace(ctx,cp[0]+lo*LIGHT_X,cp[1]+lo*LIGHT_Y,cp[0]+hi*LIGHT_X,cp[1]+hi*LIGHT_Y,
        brush.levels[Math.round(lit*brushSteps)],shift);
    }
    outline(ctx,rounded,finish,p.r>.036?edgeInk[metal]:null,.39);
    // Faint tool wear remains physical spin, not the broad fixture reflection.
    const wide=x1-x0,high=y1-y0,rotated=finite(p.spin,0);
    const worn=Math.sin(p.x*86.33+p.z*19.42+rotated*2.14);
    if(wide>=8.5&&high>=3.20&&worn<-.56&&facing>.20){
      ctx.save();ctx.beginPath();rounded.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
      ctx.strokeStyle='rgba(237,224,190,.20)';ctx.lineWidth=.25;
      ctx.beginPath();ctx.moveTo(cp[0]-wide*.18,cp[1]+high*.13);
      ctx.lineTo(cp[0]+wide*.13,cp[1]-high*.055);ctx.stroke();ctx.restore();
    }
    return true;
  }
  // Below one CSS-pixel of physical thickness, project each registered,
  // horizontal medal as a minted elliptical silhouette with a separate
  // bright face and edge. No tower hull, skipped ID, or fictional transform.
  // Pre-rasterised subpixel material for the already-eligible horizontal
  // pieces. Screen ellipse dimensions still come from actual 3D projections.
  const denseTiles=new Map(),tileW=64,tileTop=36,tilePad=3;
  function denseTile(c,metal,span){
    const q=clip(Math.round(span*18),0,15),key=(metal==='silver'?16:0)+q;
    if(denseTiles.has(key))return denseTiles.get(key);
    const edgeDepth=q/18*tileTop,h=Math.ceil(tileTop+edgeDepth+tilePad*2);
    const width=tileW+tilePad*2;
    // Keep the same metal in browsers without OffscreenCanvas. This is at
    // most the same 32 small tiles; it never stores a board or any coin pose.
    let image;
    if(typeof OffscreenCanvas==='function')image=new OffscreenCanvas(width,h);
    else{
      const doc=c.canvas?.ownerDocument;
      image=doc?.createElement?.('canvas');
      if(!image)return null;
      image.width=width;image.height=h;
    }
    const g=image.getContext('2d');
    if(!g)return null;
    const x=tilePad+tileW*.5,y=tilePad+tileTop*.5,rx=tileW*.5,ry=tileTop*.5;
    g.beginPath();g.ellipse(x,y+edgeDepth,rx,ry,0,0,tau);
    g.fillStyle=edgeBase[metal];g.fill();
    // Same warm/cool palette and direction as a normal flat medal.
    // The opposing hairlines reveal thin layers without increasing depth.
    const top=(metal==='silver'?silverRamp:goldRamp).levels[55];
    const face=paintFace(g,x-rx*LIGHT_X,y-ry*LIGHT_Y,x+rx*LIGHT_X,y+ry*LIGHT_Y,top,0);
    g.beginPath();g.ellipse(x,y,rx*.985,ry*.987,0,0,tau);g.fillStyle=face;g.fill();
    g.beginPath();g.ellipse(x,y,rx*.97,ry*.96,0,Math.PI*.07,Math.PI*.93);
    g.lineWidth=1.30;g.strokeStyle=edgeInk[metal];g.stroke();
    g.beginPath();g.ellipse(x,y,rx*.935,ry*.89,0,Math.PI*1.05,Math.PI*1.87);
    g.lineWidth=1.68;g.strokeStyle=edgeNear[metal];g.stroke();
    const saved={image,edgeDepth};denseTiles.set(key,saved);return saved;
  }
  function drawDenseFlat(c,p,center,project){
    const {x,y,z,r}=p,t=p.thickness;
    if(!(r>0&&t>0))return false;
    const [cx,cy]=center,up=project(x,y+t*.5,z),bottom=project(x,y-t*.5,z);
    const rx=Math.abs(project(x+r,y,z)[0]-cx);
    const near=project(x,y+t*.5,z+r)[1],far=project(x,y+t*.5,z-r)[1];
    const ry=Math.abs(near-far)*.5,py=(near+far)*.5;
    if(!(rx>0&&ry>0&&[cy,py,bottom[1],up[1]].every(Number.isFinite)))return false;
    const metal=isSilver(p.finish)?'silver':'gold';
    const edgeSpan=Math.max(0,bottom[1]-up[1]),tile=denseTile(c,metal,edgeSpan/(ry*2));
    if(tile){
      const sx=rx*2/tileW,top=ry*2,sy=(top+edgeSpan)/(tileTop+tile.edgeDepth);
      c.drawImage(tile.image,cx-rx-tilePad*sx,py-ry-tilePad*sy,tile.image.width*sx,tile.image.height*sy);
      return true;
    }
    // The flat/fast path uses the same stable finish. Tiny positions no
    // longer push a standing tower through a rectangular rainbow of shades.
    const base=edgeBase[metal],face=(metal==='silver'?silverRamp:goldRamp).levels[55][3];
    c.beginPath();c.ellipse(cx,py+bottom[1]-up[1],rx,ry,0,0,Math.PI*2);c.fillStyle=base;c.fill();
    c.beginPath();c.ellipse(cx,py,rx*.985,ry*.987,0,0,Math.PI*2);c.fillStyle=face;c.fill();
    c.beginPath();c.ellipse(cx,py,rx*.91,ry*.82,0,Math.PI*1.08,Math.PI*1.92);
    c.lineWidth=.27;c.strokeStyle=edgeNear[metal];c.stroke();
    return true;
  }
  function drawMedals(ctx,parts,opt={}){
    const {project,order='depth',opacity=1,denseFlat=false}=opt;
    if(typeof project!=='function'||!Array.isArray(parts)||finite(opacity,1)<=0)return {drawn:0};
    const listed=parts.map((p,i)=>({p,i,center:project(p.x,p.y,p.z)}))
      .filter(o=>o.center&&o.center.every(Number.isFinite));
    listed.sort((a,b)=>{
      if(order==='course'&&a.p.tier!==b.p.tier)return a.p.tier-b.p.tier;
      return b.center[2]-a.center[2]||a.i-b.i;
    });
    ctx.save();
    let drawn=0;
    try{
      ctx.globalAlpha*=clip(finite(opacity,1),0,1);
      for(const o of listed){
        const flat=denseFlat&&o.p.fastFlat===true&&Math.abs(o.p.lx)+Math.abs(o.p.lz)<.001;
        drawn+=Number(flat?drawDenseFlat(ctx,o.p,o.center,project):drawMedal(ctx,o.p,{...opt,center:o.center}));
      }
    } finally {ctx.restore();}
    return Object.freeze({drawn});
  }
  function paintBackdrop(ctx,backdrop,opt={}){
    if(backdrop?.type!=='decorative-backdrop'||backdrop.collectible!==false)return {drawn:0};
    const named=opt.layer||'both',layer=named==='lower'?'receive':named;
    if(!['both','upper','main','receive'].includes(layer))return {drawn:0};
    let drawn=0;
    for(const key of layer==='both'?['receive','main','upper']:[layer]){
      if(!backdrop.layers[key].every(p=>p.decoration===true&&p.collectible===false))return {drawn:0};
      drawn+=drawMedals(ctx,backdrop.layers[key],{...opt,segments:opt.segments||8}).drawn;
    }
    return Object.freeze({drawn});
  }
  function paintRingStudy(ctx,study,opt={}){
    const {project,eye=project?.eye||[0,2.65,6.65],light=[-.44,.75,.45]}=opt;
    if(!ctx||typeof project!=='function'||study?.type!=='decorative-ring-study')return {columns:0,strokes:0};
    const lamp=unit(light),circlePts=circle(12);
    const sorted=study.columns.map(col=>({col,depth:project(col.x,col.y+col.height*.5,col.z)?.[2]}))
      .filter(o=>Number.isFinite(o.depth)).sort((a,b)=>b.depth-a.depth||a.col.i-b.col.i);
    let strokes=0;
    ctx.save();
    try{
      ctx.globalAlpha*=clip(finite(opt.opacity,1),0,1);
      for(const {col} of sorted){
        const ray=unit(diff(eye,[col.x,col.y+col.height*.5,col.z]));
        const pal=col.i%7>=4?silver:gold;
        const sample=(j,r,y)=>project(col.x+circlePts[j][0]*r,y,col.z+circlePts[j][1]*r);
        const cap=col.y+col.height,base=col.y+col.thickness*.52;
        const top=circlePts.map((_,i)=>sample(i,col.r,cap-col.thickness*.81));
        const low=circlePts.map((_,i)=>sample(i,col.r,base));
        if([top,low].some(arr=>arr.some(p=>!p||!p.every(Number.isFinite))))continue;
        for(let j=0;j<circlePts.length;j++){
          const k=(j+1)%circlePts.length,[a,b]=circlePts[j],d=unit([a+circlePts[k][0],0,b+circlePts[k][1]]);
          if(dot(d,ray)<-.08)continue;
          const sun=Math.max(0,dot(d,lamp)),main=color(mix(pal.shade,pal.face,.25+sun*.63));
          let brush=main;
          if(Math.hypot(low[j][0]-top[j][0],low[j][1]-top[j][1])>.8){
            const shade=ctx.createLinearGradient(low[j][0],low[j][1],top[j][0],top[j][1]);
            shade.addColorStop(0,color(mix(pal.shade,pal.face,.19+sun*.48)));
            shade.addColorStop(.48,main);
            shade.addColorStop(.72,col.i%5===1?color(mix(pal.face,pal.light,.08+sun*.12)):color(mix(pal.face,pal.shade,.16)));
            shade.addColorStop(1,color(mix(pal.shade,pal.face,.39+sun*.55)));
            brush=shade;
          }
          outline(ctx,[top[j],top[k],low[k],low[j]],brush);
          // A few clusters of the other metal break up the vertical
          // color. They follow the same exact disk course heights.
          if(col.i%5===2||col.i%7===4){
            const other=pal===gold?silver:gold;
            const from=Math.max(2,Math.floor(study.courses*(.22+(col.i%4)*.105)));
            const over=Math.min(study.courses-3,from+Math.round(3+(col.i%7)*.63));
            const a=col.y+from*col.thickness,b=col.y+over*col.thickness;
            outline(ctx,[sample(j,col.r+1e-5,a),sample(k,col.r+1e-5,a),
              sample(k,col.r+1e-5,b),sample(j,col.r+1e-5,b)],
              color(mix(other.shade,other.face,.28+sun*.56)));
          }
        }
        const height=Math.hypot(top[0][0]-low[0][0],top[0][1]-low[0][1]);
        // Individually traced heights at most once per ~1.25 screen pixels.
        // Thin layers at phone resolution are integrated rather than banded.
        const jump=Math.max(1,Math.ceil(study.courses/Math.max(2,height/1.25)));
        const angles=circlePts.map((_,j)=>j).filter(j=>dot([circlePts[j][0],0,circlePts[j][1]],ray)>.04);
        ctx.strokeStyle='rgba(28,38,39,.54)';ctx.lineWidth=.56;
        ctx.beginPath();
        for(let k=jump;k<study.courses-1;k+=jump){
          const at=col.y+k*col.thickness;
          for(const j of angles){
            const b=(j+1)%circlePts.length;
            const p=sample(j,col.r+1e-5,at),q=sample(b,col.r+1e-5,at);
            if(!p||!q)continue;
            ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);
          }
          strokes++;
        }
        ctx.stroke();
        drawMedal(ctx,{x:col.x,y:cap-col.thickness*.5,z:col.z,r:col.r,thickness:col.thickness,
          finish:Number(col.i%7>=4),spin:col.angle},{...opt,segments:opt.segments||12});
      }
    }finally{ctx.restore();}
    return Object.freeze({columns:sorted.length,strokes});
  }
  const api=Object.freeze({caption,reference,makeBackdrop,drawMedal,drawMedals,paintBackdrop,ringStudy,paintRingStudy});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_SHIOGANE_ART=api;
})(typeof window==='object'?window:globalThis);
