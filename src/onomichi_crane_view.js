/* Perspective mesh renderer for the no-stakes crane. Draw-only: all moving positions
 * are from the physics snapshot. Self-contained Canvas 2D, including the glass/metal. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.__JUN_CRANE_VIEW = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const PI2 = Math.PI * 2;
  const add = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
  const difference = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
  const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const unit = v => { const l = Math.hypot(...v) || 1; return [v[0]/l, v[1]/l, v[2]/l]; };
  const scale = (v, n) => [v[0]*n,v[1]*n,v[2]*n];
  const light = unit([-.65,.92,.57]);
  const fillLight = unit([.53,.2,-.82]);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const parse = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
  const mix = (a,b,k) => a.map((v,i) => v+(b[i]-v)*k);
  const rgb = (c,k=1) => `rgb(${c.map(v=>clamp(Math.round(v*k),0,255)).join(',')})`;
  const M = Object.freeze(Object.fromEntries(Object.entries({
    steel:'#83979a', machined:'#bac3bc', black:'#31383a', brass:'#b79a6e', lower:'#494342',
    wire:'#1d2225', carpet:'#635c56', carpetLow:'#423e3a', back:'#555350', ashen:'#403e3c',
    pad:'#323d42', rose:'#bc806f', cream:'#f0ded0', lens:'#695434', line:'#e9d5ae',
    pupil:'#252120', mouth:'#433a37', honey:'#d3a067',
    rail:'#4f6169', chrome:'#dae6e6', axle:'#798b96', enamel:'#245e66', copper:'#c88752',
    chute:'#222a2e',
  }).map(([k,c])=>[k,parse(c)])));
  const EYE = [2.50,1.90,3.65], TARGET = [0,.51,.01];
  const FWD = unit(difference(TARGET,EYE)), RIGHT = unit(cross(FWD,[0,1,0])), UP = cross(RIGHT,FWD);
  function camera(width,height) {
    function perspective(v) {
      const d = difference(v,EYE), depth = dot(d,FWD);
      return [dot(d,RIGHT)/depth, -dot(d,UP)/depth, depth];
    }
    const projected = [];
    for (const x of [-.925,.925]) for (const y of [-.245,1.442]) for (const z of [-.705,.705]) projected.push(perspective([x,y,z]));
    const minX=Math.min(...projected.map(p=>p[0])),maxX=Math.max(...projected.map(p=>p[0]));
    const minY=Math.min(...projected.map(p=>p[1])),maxY=Math.max(...projected.map(p=>p[1]));
    const pad = Math.min(width,height)*.024, k = Math.min((width-pad*2)/(maxX-minX),(height-pad*2)/(maxY-minY));
    return point => { const q = perspective(point); return [width/2 + k*(q[0]-(minX+maxX)/2),height/2 + k*(q[1]-(minY+maxY)/2),q[2]]; };
  }
  function sphere(stacks, sectors) {
    const vertices = [], panels = [];
    for (let ring=0;ring<=stacks;ring++) {
      const r = Math.PI*ring/stacks;
      for (let n=0;n<sectors;n++) {
        const a=PI2*n/sectors;
        vertices.push([Math.sin(r)*Math.cos(a),Math.cos(r),Math.sin(r)*Math.sin(a)]);
      }
    }
    for (let r=0;r<stacks;r++) for (let i=0;i<sectors;i++) {
      const j=(i+1)%sectors;
      panels.push(r===0 ? [i,sectors+j,sectors+i] : r===stacks-1 ? [r*sectors+i,r*sectors+j,(r+1)*sectors+i] :
        [r*sectors+i,r*sectors+j,(r+1)*sectors+j,(r+1)*sectors+i]);
    }
    return {vertices,panels};
  }
  const LARGE=sphere(9,15), SMALL=sphere(6,10);
  let detailMeshes; // Leave the normal scene's startup allocation unchanged.
  const FACES=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]];
  function scene(project,eye=EYE,detail=false) {
    const faces=[], lines=[];
    let layer=0;
    function face(points, palette, plain=false, hint) {
      const normal = unit(cross(difference(points[1],points[0]),difference(points[2],points[0])));
      const dir = difference(eye,points[0]);
      if (!plain && dot(normal,dir)<=0) return;
      const lighting = plain ? 1 : .60 + Math.max(0,dot(normal,light))*.40 + Math.max(0,dot(normal,fillLight))*.10;
      const projected=points.map(project);
      const depth=hint??projected.reduce((a,p)=>a+p[2],0)/projected.length;
      faces.push({ points:projected, depth, layer, color: typeof palette === 'string' ? palette : rgb(palette,lighting) });
    }
    function box(x,y,z,dx,dy,dz,palette, angle=0) {
      const c=Math.cos(angle),s=Math.sin(angle),a=dx/2,b=dy/2,d=dz/2;
      const v=[[-a,-b,-d],[a,-b,-d],[a,b,-d],[-a,b,-d],[-a,-b,d],[a,-b,d],[a,b,d],[-a,b,d]]
        .map(([i,j,k])=>[x+i*c-k*s,y+j,z+i*s+k*c]);
      for(const f of FACES) face(f.map(i=>v[i]),palette);
    }
    function blob(centre,radii,palette,yaw=0,tiny=false,pile) {
      const {vertices,panels}=detail?(detailMeshes??=[sphere(16,24),sphere(10,16)])[tiny?1:0]:(tiny?SMALL:LARGE), c=Math.cos(yaw),s=Math.sin(yaw);
      const v=vertices.map(([x,y,z])=>add(centre,[x*radii[0]*c-z*radii[2]*s,y*radii[1],x*radii[0]*s+z*radii[2]*c]));
      if(!pile){for(const f of panels) face(f.map(i=>v[i]),palette);return;}
      for(let i=0;i<panels.length;i++){
        const tone=i%11===3?pile[0]:i%17===6?pile[1]:palette;
        face(panels[i].map(j=>v[j]),tone);
      }
      // Irregular short fibers lie on the convex mesh, so they follow the rotation.
      // Only the separately opened detail renderer requests a pile palette.
      const gleam=rgb(pile[0],1.12), shade=rgb(pile[1],.94);
      for(let i=13;i<v.length-1;i+=9){
        if(i%24===23)continue;
        const a=v[i], outward=unit(difference(a,centre));
        if(dot(outward,unit(difference(eye,a)))<.42)continue;
        const lift=scale(outward,.0013), b=mix(a,v[i+1],.30);
        line(add(a,lift),add(b,lift),i%3===1?shade:gleam,.69);
      }
    }
    function rod(a,b,diameter,palette,segments=7) {
      const delta=unit(difference(b,a));
      const u=unit(cross(delta,Math.abs(delta[1])>.90?[1,0,0]:[0,1,0]));
      const v=cross(delta,u), dist=diameter/2, near=[],far=[];
      for (let i=0;i<segments;i++) {
        const t=PI2*i/segments,d=add(scale(u,Math.cos(t)*dist),scale(v,Math.sin(t)*dist));
        near.push(add(a,d));far.push(add(b,d));
      }
      face(near.slice().reverse(),palette); face(far,palette);
      for(let i=0;i<segments;i++) {
        const j=(i+1)%segments;face([near[i],near[j],far[j],far[i]],palette);
      }
    }
    function line(a,b,color,width=1) {
      const from=project(a),to=project(b);
      lines.push({ points:[from,to],depth:(from[2]+to[2])/2,layer,color,width });
    }
    function plane(x0,x1,z0,z1,y,color) { face([[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]],color,true); }
    return {faces,lines,face,box,blob,rod,line,plane,setLayer(n){layer=n;}};
  }
  function addCabinet(g, f) {
    const wall=.058, hy=.635, xx=f.halfX, zz=f.halfZ;
    const u=f.outletX-f.outletHalfX, v=f.outletX+f.outletHalfX;
    const b=f.outletZ-f.outletHalfZ, a=f.outletZ+f.outletHalfZ;
    g.setLayer(-7);
    g.box(0,.495,-zz-.028,2*xx+.11,1.57,wall,M.back);
    g.box(-xx-.02,.646,0,.041,1.278,2*zz,M.ashen);
    g.setLayer(-5);
    g.box(0,-.141,0,2*xx+.12,.228,2*zz+.105,M.lower);
    for (const x of [-.53,0,.53]) {
      g.box(x,.67,-zz+.012,.009,1.25,.010,M.ashen);
      g.box(x+.012,.67,-zz+.014,.005,1.22,.006,M.steel);
    }
    // Separate floor geometry forms a real opening; no fake shadow painted over a flat floor.
    g.box((u-xx)/2,-.023,0,u+xx,.046,2*zz,M.carpet);
    g.box((v+xx)/2,-.023,0,xx-v,.046,2*zz,M.carpet);
    g.box((u+v)/2,-.023,(b-zz)/2,v-u,.046,b+zz,M.carpet);
    g.box((u+v)/2,-.023,(a+zz)/2,v-u,.046,zz-a,M.carpet);
    // A recessed well, not a surface-colored square. Its bright front/side lips
    // expose the actual aperture boundaries; the base and door mask the lower end.
    g.box((u+v)/2,-.095,(b+a)/2,v-u,.010,a-b,M.wire);
    g.box((u+v)/2,-.048,b+.008,v-u,.096,.014,M.chute);
    g.box(u+.008,-.048,(b+a)/2,.014,.096,a-b,M.chute);
    g.box(v-.008,-.048,(b+a)/2,.014,.096,a-b,M.rail);
    for (const x of [u,v]) g.box(x,-.005,(a+b)/2,.013,.015,a-b+.018,M.machined);
    for (const z of [b,a]) g.box((u+v)/2,-.005,z,v-u+.019,.015,.013,M.machined);
    g.setLayer(-4);
    for (let iz=0;iz<19;iz++) for(let ix=0;ix<28;ix++) {
      const x=-xx+.02+ix*.060 + (iz%2)*.009, z=-zz+.03+iz*.067;
      if(x>=u-.013&&x<=v+.013&&z>=b-.013&&z<=a+.013) continue;
      const shade=(ix*23+iz*7)%31;
      g.line([x,.0005,z],[x+.008+shade*.00015,.0005,z-.004],
        shade%4===0?'#ac9b8124':'#2f2b2942',.30);
    }
    g.setLayer(3);
    g.box(0,-.197,zz+.057,1.70,.132,.083,M.black);
    g.box(0,-.126,zz+.076,1.68,.020,.047,M.brass);
    for (const x of [-xx-.035,xx+.035]) {
      for (const z of [-zz-.035,zz+.035]) {
        g.setLayer(z>0?3:-4);
        g.box(x,.65,z,.051,1.50,.050,M.black);
        g.box(x+.012,.65,z+.023,.014,1.45,.009,M.brass);
      }
      g.setLayer(x>0?3:-4);
      for (const y of [1.365, -.064]) g.box(x,y,0,.052,.067,2*zz+.11,M.black);
      g.setLayer(x>0?0:-4);
      const railX=x>0?xx-.062:-xx+.062, railY=f.ceilingY-.066;
      g.rod([railX,railY,-zz],[railX,railY,zz],.026,M.machined);
      for(const z of [-zz+.03,zz-.03]) g.box(railX,railY+.026,z,.044,.081,.037,M.rail);
      g.box(x,.550,-zz+.013,.025,.70,.013,x>0?M.steel:M.brass);
    }
    g.setLayer(3);
    g.box(0,1.392,zz+.032,2*xx+.10,.112,.085,M.black);
    g.box(0,1.352,zz+.069,2*xx+.064,.015,.012,M.brass);
    g.setLayer(-4);
    g.box(0,1.344,-zz-.034,2*xx+.09,.099,.055,M.black);
    g.box(0,hy,-zz+.029,1.60,.022,.022,M.brass);
    g.box(0,1.314,-zz+.075,1.49,.025,.060,M.cream);
    for (const x of [-.66,.66]) g.box(x,.79,-zz+.031,.013,.92,.017,M.cream);
    g.box(0,.705,-zz+.038,.403,.192,.013,M.back);
    g.box(0,.705,-zz+.048,.412,.196,.006,M.brass);
    g.box(0,.705,-zz+.055,.396,.178,.022,M.black);
    g.rod([-.121,.678,-zz+.070],[-.041,.752,-zz+.070],.011,M.brass);
    g.rod([-.041,.752,-zz+.071],[.027,.688,-zz+.071],.011,M.brass);
    g.rod([.027,.688,-zz+.072],[.104,.729,-zz+.072],.011,M.brass);
    for (const x of [-.745,.745]) for (const y of [.137,1.186]) {
      g.blob([x,y,-zz+.024],[.012,.012,.007],M.steel,0,true);
    }
    g.setLayer(3);
    g.box(.48,-.190,zz+.108,.346,.052,.007,M.pad);
    g.box(f.outletX,-.190,zz+.104,.418,.131,.012,M.black);
    g.box(f.outletX,-.193,zz+.113,.348,.090,.008,M.wire);
    g.box(f.outletX,-.247,zz+.122,.381,.013,.022,M.rail);
    g.box(f.outletX,-.137,zz+.125,.383,.015,.022,M.machined);
    for(const x of [f.outletX-.193,f.outletX+.193]) g.box(x,-.193,zz+.121,.018,.101,.018,M.steel);
  }
  function seam(g,point,p,dark,c,s,cx,cy,cz,rx,ry,front,count){
      // Short stitches follow the convex surface instead of floating on a flat label.
      const pos=t=>{
        const x=Math.cos(t),y=Math.sin(t),z=cz+front*(.75-.055*x*x+.03*y);
        return point(cx+x*rx,cy+y*ry,z);
      };
      const n=unit([s,0,c]), toward=unit(difference(DETAIL_EYE,[p.x,p.y,p.z]));
      if(dot(n,toward)<.36) return;
      for(let i=0;i<count;i++){
        const t=i*PI2/count+.055;
        g.line(pos(t),pos(t+.15),rgb(dark,.63),1.36);
        g.line(pos(t+.025),pos(t+.10),'#f1dbc1',.85);
      }
    }
  function addPrize(g,p,detail=false) {
    if(p.state==='received') return;
    const mat=parse(p.fabric), dark=mix(mat,M.pupil,.20), pale=mix(mat,M.cream,.61);
    const xx=p.halfX, yy=p.halfY, zz=p.halfZ, yaw=p.yaw, c=Math.cos(yaw),s=Math.sin(yaw);
    const point=(x,y,z)=>[p.x+x*xx*c-z*zz*s,p.y+y*yy,p.z+x*xx*s+z*zz*c];
    const pile=detail?[mix(mat,M.cream,.095),mix(mat,M.pupil,.07)]:null;
    const lobe=(x,y,z,a,b,d,color,small=false,tone)=>g.blob(point(x,y,z),[a*xx,b*yy,d*zz],color,yaw,small,tone);
    if(p.model==='case') {
      g.box(p.x,p.y,p.z,xx*1.91,yy*1.76,zz*1.93,mat,yaw);
      const edge=point(0,.24,.968); g.box(...edge,xx*1.9,yy*.12,zz*.047,pale,yaw);
      const tab=point(.61,.14,.99); g.box(...tab,xx*.18,yy*.27,zz*.076,M.brass,yaw);
    } else if(p.model==='seal') {
      lobe(0,-.04,-.11,.79,.88,.83,mat,false,pile);
      lobe(.51,-.03,-.54,.46,.21,.39,dark,true); lobe(-.48,-.04,-.58,.46,.22,.34,dark,true);
      lobe(.04,.08,.51,.58,.63,.51,mat);
      lobe(0,-.11,.83,.38,.31,.29,pale,true);
      for(const x of [-.225,.225]) lobe(x,.16,.925,.080,.093,.095,M.pupil,true);
      lobe(0,.008,1.048,.13,.11,.081,dark,true);
      if(detail)seam(g,point,p,dark,c,s,0,-.11,.84,.31,.26,.24,12);
    } else {
      const rabbit=p.model==='rabbit';
      lobe(0,-.29,0,.61,.62,.78,mat,false,pile); lobe(0,-.31,.59,.43,.45,.25,pale,true);
      for(const x of [-1,1]) {
        lobe(x*.67,-.30,.03,.29,.45,.38,dark,true);
        lobe(x*.34,-.68,.44,.31,.30,.44,mat,true);
        lobe(x*.34,-.75,.72,.19,.18,.13,pale,true);
      }
      lobe(0,.27,.025,rabbit?.58:.70,rabbit?.45:.55,.68,mat,false,pile);
      for(const x of [-1,1]) {
        lobe(x*(rabbit?.30:.56),rabbit?.73:.68,-.03,rabbit?.17:.245,rabbit?.30:.27,.24,dark,true);
        lobe(x*(rabbit?.30:.58),rabbit?.74:.70,.145,rabbit?.095:.151,rabbit?.22:.16,.082,rabbit?M.rose:pale,true);
        lobe(x*.254,.31,.654,.082,.090,.10,M.pupil,true);
        lobe(x*.253-.023,.34,.726,.025,.031,.021,M.cream,true);
      }
      lobe(0,.105,.655,.31,.23,.25,pale,true);
      lobe(0,.172,.858,.122,.078,.108,M.mouth,true);
      if(detail)seam(g,point,p,dark,c,s,0,-.31,.59,.335,.345,.25,13);
    }
  }
  function addMotor(g,m,f) {
    const {x,z,headX:hx,headY:hy,headZ:hz,jaw}=m;
    // A low-profile carriage clears the glass header without hiding its two rails.
    const y=f.ceilingY-.092;
    // A twin rail carries a pair of Z trucks. The winch carriage alone moves in X.
    for(const side of [-1,1]){
      const railX=side*(f.halfX-.061);
      g.box(railX,y+.023,z,.081,.047,.122,M.rail);
      g.box(railX,y+.052,z,.068,.018,.130,M.machined);
      g.rod([railX-.040,y+.025,z+.035],[railX+.041,y+.025,z+.035],.043,M.axle,8);
      g.rod([railX-.040,y+.025,z-.035],[railX+.041,y+.025,z-.035],.043,M.black,8);
    }
    for(const rz of [z-.035,z+.035]) {
      g.box(0,y+.020,rz,2*(f.halfX-.066),.028,.030,M.rail);
      g.box(0,y+.038,rz,2*(f.halfX-.072),.009,.021,M.chrome);
    }
    g.box(x,y-.013,z,.224,.066,.155,M.enamel);
    g.box(x-.082,y-.031,z,.048,.091,.155,M.rail);
    g.box(x+.082,y-.031,z,.048,.091,.155,M.rail);
    const reelY=y-.054, drumR=.042, flange=.101;
    // Payout turns the integral axle. The spoke ends move opposite on rewind.
    const turn=Math.max(0,m.winch-.091)/drumR;
    g.rod([x-.071,reelY,z],[x+.075,reelY,z],.081,M.axle,12);
    g.rod([x-.069,reelY,z],[x-.052,reelY,z],flange,M.steel,12);
    g.rod([x+.049,reelY,z],[x+.066,reelY,z],flange,M.machined,12);
    for(let i=0;i<3;i++){
      const a=turn+i*PI2/3;
      g.rod([x+.068,reelY+Math.cos(a)*.013,z+Math.sin(a)*.013],
            [x+.069,reelY+Math.cos(a)*.040,z+Math.sin(a)*.040],.009,M.rail,5);
    }
    g.rod([x-.079,reelY,z],[x+.086,reelY,z],.020,M.copper,7);
    // Twisted metal catch light ends at the same suspended swivel as the dark wire.
    g.rod([x,reelY,z+drumR],[hx,hy+.067,hz],.010,M.wire,6);
    g.rod([x+.004,reelY,z+drumR],[hx+.003,hy+.068,hz],.0032,M.chrome,4);
    g.rod([hx,hy+.054,hz],[hx,hy+.081,hz],.032,M.copper,8);
    g.rod([hx,hy+.010,hz],[hx,hy+.058,hz],.093,M.steel,12);
    g.rod([hx,hy+.010,hz],[hx,hy+.024,hz],.101,M.chrome,12);
    g.rod([hx,hy-.015,hz],[hx,hy+.010,hz],.116,M.rail,12);
    g.rod([hx,hy-.021,hz],[hx,hy-.012,hz],.103,M.machined,12);
    const spread=(jaw-.139)/(.52-.139);
    for(let n=0;n<3;n++) {
      const a=n*PI2/3+.2, c=Math.cos(a), t=Math.sin(a);
      const p=(r,y,offset=0)=>[hx+c*r-t*offset,hy+y,hz+t*r+c*offset];
      const root=p(.037,-.013), bend=p(.081+.073*spread,-.064),
        knee=p(.082+.097*spread,-.111), tip=p(.053+.113*spread,-.139);
      // A narrower drive link sits inside the actual articulated chromed fingers.
      g.rod(p(.027,.004),p(.065+.065*spread,-.073),.010,M.rail,5);
      g.rod(root,bend,.027,M.chrome,7);
      g.rod(bend,knee,.025,M.steel,7);g.rod(knee,tip,.021,M.chrome,7);
      g.rod(p(.081+.073*spread,-.064,-.017),p(.081+.073*spread,-.064,.017),.022,M.copper,7);
      g.rod(p(.053+.113*spread,-.139,-.011),p(.053+.113*spread,-.139,.011),.018,M.pad,6);
    }
  }
  function drawRows(ctx,rows) {
    const ordered=rows.slice().sort((a,b)=>a.layer-b.layer||b.depth-a.depth);
    ctx.lineJoin='round';ctx.lineCap='round';
    for(const p of ordered) {
      ctx.beginPath();ctx.moveTo(p.points[0][0],p.points[0][1]);
      for(let i=1;i<p.points.length;i++) ctx.lineTo(p.points[i][0],p.points[i][1]);
      if(p.width) {ctx.strokeStyle=p.color;ctx.lineWidth=p.width;ctx.stroke();}
      else {ctx.closePath();ctx.fillStyle=p.color;ctx.fill();}
    }
  }
  function paintBackground(ctx,width,height) {
    const bg=ctx.createLinearGradient(0,0,width,height);
    bg.addColorStop(0,'#56473d');bg.addColorStop(.5,'#292c30');bg.addColorStop(1,'#201f21');
    ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
  }
  function addShadow(g,p,f) {
    const r=p.halfX*(1+Math.max(0,p.y-p.halfY)*.37),d=p.halfZ;
    const dim=Math.max(.045,.17-(p.y-p.halfY)*.16);
    if(Math.abs(p.x-f.outletX)<=f.outletHalfX+r&&Math.abs(p.z-f.outletZ)<=f.outletHalfZ+d) return;
    g.setLayer(-2);
    g.face(Array.from({length:16},(_,i)=>[p.x+Math.cos(i*PI2/16)*r,.001,p.z+Math.sin(i*PI2/16)*d]),`rgba(22,18,17,${dim})`,true);
    g.setLayer(0);
  }
  function nativeSurface(ctx,w,h) {
    if (typeof OffscreenCanvas==='function') return new OffscreenCanvas(w,h);
    const canvas=ctx.canvas?.ownerDocument?.createElement('canvas');
    if(canvas) {canvas.width=w;canvas.height=h;}
    return canvas;
  }
  // Orthographic deck. Use one transform for the prize mesh and pointer input.
  function deckScale(w,h,f) {
    return Math.min((w-20)/(2*f.halfX),(h-40)/(2*f.halfZ));
  }
  function deckPoint(x,y,w,h,f) {
    const k=deckScale(w,h,f);
    if(k<=0)return null;
    const u=(x-w/2)/k,v=(y-h/2)/k;
    return Math.abs(u)<=f.halfX && Math.abs(v)<=f.halfZ ? {x:u,z:v} : null;
  }
  function paintDeck(c,s,w,h,k) {
    const f=s.field, a=k*f.halfX,b=k*f.halfZ;
    paintBackground(c,w,h);
    c.save();c.translate(w/2,h/2);
    const felt=c.createRadialGradient(0,0,0,0,0,a*1.2);
    felt.addColorStop(0,'#246266');felt.addColorStop(1,'#0d3039');
    c.fillStyle=felt;c.fillRect(-a,-b,2*a,2*b);
    c.strokeStyle='#d3a975';c.lineWidth=2;c.strokeRect(-a,-b,2*a,2*b);
    c.beginPath();
    for(let i=-7;i<=7;i++)for(let j=-5;j<=5;j++){
      c.moveTo(i*k*.1-1,j*k*.1);c.lineTo(i*k*.1+1,j*k*.1);
    }
    c.strokeStyle='#b9f3e94a';c.lineWidth=1.25;c.stroke();
    c.setLineDash([4,5]);c.strokeStyle='#ffe6b25e';
    c.strokeRect(-k*f.railX,-k*f.railZ,2*k*f.railX,2*k*f.railZ);c.setLineDash([]);
    c.save();c.translate(f.outletX*k,f.outletZ*k);
    c.fillStyle='#07161c';c.strokeStyle='#bba27c';c.lineWidth=2;
    c.beginPath();c.roundRect(-k*f.outletHalfX,-k*f.outletHalfZ,2*k*f.outletHalfX,2*k*f.outletHalfZ,7);
    c.fill();c.stroke();c.textAlign='center';c.font='bold 11px sans-serif';c.fillStyle='#ecd5aa';
    c.fillText('取出口',0,4);c.restore();
    c.textAlign='center';c.font='bold 12px sans-serif';c.fillStyle='#ffe2b0';
    c.fillText('奥',0,-b-5);c.fillText('手前',0,b+15);
    const g=scene(([x,y,z])=>[x*k,z*k,2-y],[0,1000,0]);
    for(const p of s.pieces)if(p.state==='deck'){addShadow(g,p,f);addPrize(g,p);}
    drawRows(c,g.faces.concat(g.lines));
    c.restore();
  }
  function sight(c,s,w,h,k,lastLandedKey){
    c.save();c.translate(w/2,h/2);
    const {aim,mechanism:m}=s,x=aim.x*k,y=aim.z*k;
    const landed=s.pieces.find(p=>p.key===lastLandedKey&&p.state==='deck');
    if(landed){
      c.beginPath();c.arc(landed.x*k,landed.z*k,k*Math.max(landed.halfX,landed.halfZ)+3,0,PI2);
      c.strokeStyle='#ffb859';c.lineWidth=2;c.stroke();
    }
    c.strokeStyle='#d8fff691';c.setLineDash([4,4]);c.beginPath();
    c.moveTo(-s.field.halfX*k,y);c.lineTo(s.field.halfX*k,y);
    c.moveTo(x,-s.field.halfZ*k);c.lineTo(x,s.field.halfZ*k);c.stroke();
    c.setLineDash([]);
    c.translate(x,y);c.beginPath();
    const r=k*.075;
    for(let i=0;i<4;i++){
      c.moveTo(r*.6,0);c.lineTo(r+5,0);c.moveTo(r,0);c.arc(0,0,r,0,PI2/4);
      c.rotate(PI2/4);
    }
    c.strokeStyle='#06272e';c.lineWidth=4;c.stroke();
    c.strokeStyle=aim.settled?'#84ffdd':'#ffd37e';c.lineWidth=2;c.stroke();
    c.beginPath();c.arc((m.headX-aim.x)*k,(m.headZ-aim.z)*k,3,0,PI2);
    c.fillStyle='#fff';c.strokeStyle='#112128';c.stroke();c.fill();c.restore();
  }
  function createRenderer({surfaceFactory=nativeSurface}={}) {
    let fixed=null, floor=null, overhead=null;
    // Only the head moves during aim. Drop the cached deck on every descent.
    function drawOverhead(ctx,s,width,height,lastLandedKey) {
      const k=deckScale(width,height,s.field);
      if(k<=0)return;
      const {width:w,height:h}=ctx.canvas;
      const key=[w,h,width,height].join('/');
      if(overhead?.key!==key){
        const image=surfaceFactory(ctx,w,h), c=image?.getContext('2d');
        if(c){
          c.setTransform(w/width,0,0,h/height,0,0);
          paintDeck(c,s,width,height,k);
          overhead={key,image};
        }else overhead=null;
      }
      if(overhead)ctx.drawImage(overhead.image,0,0,width,height);
      else paintDeck(ctx,s,width,height,k);
      sight(ctx,s,width,height,k,lastLandedKey);
    }
    function draw(ctx,s,{width=ctx.canvas?.width,height=ctx.canvas?.height,reduced=false,lastLandedKey=null}={}) {
      if (!s?.field || !Number.isFinite(width) || !Number.isFinite(height) || width<=0 || height<=0) return false;
      overhead=null;
      const project=camera(width,height), dynamic=scene(project),f=s.field;
      const ratio=Math.min(1.6,Math.max(1,(ctx.canvas?.width||width)/width));
      const key=[width,height,ratio,f.halfX,f.halfZ,f.outletX,f.outletZ,f.outletHalfX,f.outletHalfZ].join('/');
      function raster(previous,rows,background=false) {
        const surface=previous||surfaceFactory(ctx,Math.ceil(width*ratio),Math.ceil(height*ratio));
        if(!surface) return null;
        const cache=surface.getContext('2d');
        if(!cache) return null;
        cache.setTransform(ratio,0,0,ratio,0,0);cache.clearRect(0,0,width+1,height+1);
        if(background) paintBackground(cache,width,height);
        drawRows(cache,rows);
        return surface;
      }
      if(fixed?.key!==key) {
        const mesh=scene(project);
        addCabinet(mesh,f);
        const rows=mesh.faces.concat(mesh.lines);
        const back=rows.filter(p=>p.layer<0), front=rows.filter(p=>p.layer>=0);
        fixed={key,back,front,frontImage:raster(null,front)};floor=null;
      }
      const nearLanding=s.pieces.some(p=>p.state==='air' && p.y < p.halfY+.28);
      const useCache=!!fixed.frontImage&&!nearLanding;
      if(useCache) {
        // Keep stationary poses exact; rebuild only on a real deck position/material change.
        const stationary=s.pieces.filter(p=>p.state==='deck');
        const deckKey=JSON.stringify(stationary.map(p=>[p.key,p.x,p.y,p.z,p.yaw,p.model,p.halfX,p.halfY,p.halfZ,p.fabric]));
        if(floor?.key!==deckKey) {
          const base=scene(project);
          for(const p of stationary) {addShadow(base,p,f);addPrize(base,p);}
          const image=raster(floor?.image,fixed.back.concat(base.faces,base.lines),true);
          floor={key:deckKey,image};
        }
      }
      const cached=useCache&&!!floor.image;
      if(cached) ctx.drawImage(floor.image,0,0,width,height);
      else paintBackground(ctx,width,height);
      for(const p of s.pieces) {
        if(p.state==='received'||p.state==='chute'||(cached&&p.state==='deck')) continue;
        addShadow(dynamic,p,f);
        addPrize(dynamic,p);
      }
      if(s.phase==='idle') {
        dynamic.setLayer(-1);
        for(let i=0;i<18;i++) if(i%3!==2) {
          const a=i*PI2/18,b=(i+1)*PI2/18,r=.100;
          dynamic.line([s.aim.x+Math.cos(a)*r,.010,s.aim.z+Math.sin(a)*r],[s.aim.x+Math.cos(b)*r,.010,s.aim.z+Math.sin(b)*r],
            s.aim.settled?'#dec18c':'#aebbc1',1.45);
        }
      }
      // Re-aim marker: show only a physically landed piece, directly above its current pose.
      // It is a quiet annotation, not a predicted grip or changed physical position.
      const landed=s.phase==='idle'&&lastLandedKey&&s.pieces.find(p=>p.key===lastLandedKey&&p.state==='deck');
      if(landed) {
        dynamic.setLayer(1);
        const y=landed.y+landed.halfY+.020, x=landed.x,z=landed.z;
        const r=Math.max(landed.halfX,landed.halfZ)+.023;
        for(let i=0;i<24;i++) if(i%6<4) {
          const a=i*PI2/24,b=(i+1)*PI2/24;
          const u=[x+Math.cos(a)*r,y,z+Math.sin(a)*r],v=[x+Math.cos(b)*r,y,z+Math.sin(b)*r];
          dynamic.line(u,v,'#3a241c',3.0);dynamic.line(u,v,'#ffc87e',1.6);
        }
        dynamic.line([x,y+.014,z],[x,y+.045,z],'#ffc87e',1.5);
      }
      dynamic.setLayer(0);addMotor(dynamic,s.mechanism,f);
      const rows=dynamic.faces.concat(dynamic.lines);
      if(cached) {drawRows(ctx,rows);ctx.drawImage(fixed.frontImage,0,0,width,height);}
      else drawRows(ctx,fixed.back.concat(rows,fixed.front));
    // Subtle reflection on the actual front glass plane, no moving bloom or gameplay dependency.
    const glass=[[-f.halfX,.07,f.halfZ+.006],[f.halfX,.07,f.halfZ+.006],[f.halfX,1.31,f.halfZ+.006],[-f.halfX,1.31,f.halfZ+.006]].map(project);
    ctx.save();ctx.beginPath();ctx.moveTo(...glass[0].slice(0,2));for(const p of glass.slice(1)) ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.clip();
    const refl=ctx.createLinearGradient(width*.17,height*.11,width*.61,height*.86);
    refl.addColorStop(0,'#e2f4ff33');refl.addColorStop(.30,'#d2f0ff19');refl.addColorStop(.32,'#d2f0ff00');
    if(!reduced) {refl.addColorStop(.71,'#b2d3e700');refl.addColorStop(.725,'#b2d3e711');refl.addColorStop(.753,'#b2d3e700');}
    ctx.fillStyle=refl;ctx.fillRect(0,0,width,height);ctx.restore();
      return true;
    }
    function reset(){fixed=floor=overhead=null;}
    return Object.freeze({draw,drawOverhead,reset});
  }
  const DETAIL_EYE=[.35,.24,.60], DETAIL_TARGET=[0,-.006,0];
  const DETAIL_FWD=unit(difference(DETAIL_TARGET,DETAIL_EYE)), DETAIL_RIGHT=unit(cross(DETAIL_FWD,[0,1,0]));
  const DETAIL_UP=cross(DETAIL_RIGHT,DETAIL_FWD);
  function drawDetail(ctx,p,{width,height,angle=0}={}){
    if(!p||p.state==='received'||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return false;
    const spread=Math.max(p.halfX,p.halfY,p.halfZ);
    const k=Math.min(width,height)*.285*Math.hypot(...DETAIL_EYE)/spread;
    const project=v=>{
      const d=difference(v,DETAIL_EYE),z=dot(d,DETAIL_FWD);
      return [width/2+k*dot(d,DETAIL_RIGHT)/z,height*.47-k*dot(d,DETAIL_UP)/z,z];
    };
    const room=scene(project,DETAIL_EYE,true);
    const local={...p,x:0,y:0,z:0,yaw:p.yaw+angle,state:'deck'};
    const wash=ctx.createRadialGradient(width*.42,height*.36,0,width*.48,height*.51,width*.72);
    wash.addColorStop(0,'#526064');wash.addColorStop(.48,'#323b43');wash.addColorStop(1,'#20252b');
    ctx.fillStyle=wash;ctx.fillRect(0,0,width,height);
    const base=-p.halfY*.94;
    room.setLayer(-1);
    for(let n=4;n>=1;n--){
      const r=(.80+n*.19)*p.halfX,t=(.90+n*.24)*p.halfZ;
      room.face(Array.from({length:18},(_,i)=>[.01+r*Math.cos(i*PI2/18),base,-.025+t*Math.sin(i*PI2/18)]),'#17171a35',true);
    }
    room.setLayer(0);addPrize(room,local,true);
    drawRows(ctx,room.faces.concat(room.lines));
    return true;
  }
  const direct=createRenderer();
  return Object.freeze({draw:direct.draw,createRenderer,project:camera,drawDetail,deckPoint});
});
