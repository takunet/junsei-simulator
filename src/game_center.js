/* =========================================================
   JUNCHAN GAME CENTER — medal pusher / smart ball / rhythm
   + provisional crane & air hockey. Canvas 2.5D, 60fps physics.
========================================================= */
(() => {
  'use strict';
  const getCtx = () => ({ core: window.__JUN_CORE, rpg: window.__JUN_RPG });
  const W = 360, H = 300;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

// Reduced horizontal finite-cylinder support for the existing K5 ownership
// and settlement. Relative cap sweeps precede the full contact projection;
// no projected correction can generate a gate, a payout, or another owner.
function makeUpperTray({contact=()=>{},transition=null}={}){
 const SX=.72/154,SZ=.288/34,D=.0063,H=D/2,G=9.81*2.6/.66,DECK=.30,BEVEL=.065,SLOPE=1.2,COVER=2.324,HALF=.72,LIP=2.612+(292-87)*SZ,EPS=1e-9,CELL=.15,TOL=.000025,active=new Map,ids=new WeakMap;let seq=0,queue=null,latest={maxOverlap:0,badSupport:0,violation:false},lastMetrics={};
 const front=t=>2.756+.144*Math.sin(2.4*t),xWorld=x=>(x-180)*SX,zWorld=y=>2.612+(y-87)*SZ,xOld=x=>180+x/SX,zOld=z=>87+(z-2.612)/SZ,radius=c=>c.r*SX,clamp=(q,a,b)=>Math.max(a,Math.min(b,q));
 const id=c=>{if(!ids.has(c))ids.set(c,++seq);return ids.get(c);};
 const sync=(c,s)=>{c.x=xOld(s.x);c.y=zOld(s.z);c.vx=s.vx/SX;c.vy=s.vz/SZ;};
 function seed(c,row){if(active.has(c)||c.kind!=='medal')throw Error('one original opening medal owner');const r=radius(c),x=xWorld(c.x),z=row===0?front(0)-r-.019:front(0)-.205;if(Math.abs(x)+r>HALF||z-r<COVER||z+r>front(0))throw Error('opening upper geometry');for(const b of active.values())if(Math.hypot(x-b.x,z-b.z)<r+b.r-EPS)throw Error('opening upper interpenetration');const b={c,id:id(c),x,z,y:DECK+H,r,vx:0,vz:0,vy:0,layer:'upper',mode:'plate',angle:0,support:null};active.set(c,b);sync(c,b);emit(b,'opening-upper-owner',{physicalSameObject:true,row,r:b.r,legalUpperFront:front(0)});return b.id;}
 function emit(b,type,details={}){if(transition){const e={id:b.id,type,layer:b.layer,x:b.x,z:b.z,height:b.y,mode:b.mode,...details};if(queue)queue.push({type:'event',e});else transition(e);}}
 function sound(...args){if(queue)queue.push({type:'sound',args});else contact(...args);}
 function admit(c){if(active.has(c)||c.kind!=='medal')throw Error('one paid medal owner');const r=radius(c),b={c,id:id(c),x:clamp(xWorld(c.x),-HALF+r,HALF-r),z:clamp(COVER+.188+(c.y-66)*.0012,COVER+r+.002,2.54),y:.64+H,r,vx:c.vx*SX,vz:c.vy*SZ,vy:0,layer:'upper',mode:'flight',angle:0,support:null};active.set(c,b);sync(c,b);return b.id;}
 const overlap=(a,b)=>((a.x-b.x)**2+(a.z-b.z)**2)<(a.r+b.r-EPS)**2;
 function setPlane(b,y){if(b.y<y)b.y=y;if(b.vy<0)b.vy=0;b.solid=true;}
 function projected(b,dx,dz,f){if(b.fixed)return[0,0];const e=.00006;if(dx>0&&HALF-b.r-b.x<e||dx<0&&b.x+HALF-b.r<e)dx=0;if(dz<0){if(b.layer==='upper'&&b.y-H>=DECK-TOL&&b.z-(COVER+b.r)<e)dz=0;else if(b.layer!=='receiver'&&b.y-H<DECK-TOL&&b.y+H>0&&b.z>=f-.12&&b.z-(f+b.r)<e)dz=0;}return[dx,dz];}
 function bounds(b,f,v){if(b.fixed)return;if(b.x < -HALF+b.r){b.x=-HALF+b.r;b.vx=Math.max(0,b.vx);}if(b.x>HALF-b.r){b.x=HALF-b.r;b.vx=Math.min(0,b.vx);}
  if(b.layer==='upper'&&b.y-H>=DECK-TOL&&b.z<COVER+b.r){b.z=COVER+b.r;b.vz=Math.max(0,b.vz);}
  if(b.layer!=='receiver'&&b.y-H<DECK-TOL&&b.y+H>0&&b.z>=f-.12&&b.z<f+b.r){b.z=f+b.r;b.vz=Math.max(b.vz,v);}
  if(b.plate&&b.z-b.r<=f+EPS&&b.z+b.r>=COVER-EPS)setPlane(b,DECK+H);
  if(b.floor&&b.z<=LIP+EPS)setPlane(b,H);
 }
 function adjust(b,tx,tz,dt,mu){const dx=tx-b.vx,dz=tz-b.vz,d=Math.hypot(dx,dz),q=d?Math.min(1,mu*G*dt/d):0;b.vx+=dx*q;b.vz+=dz*q;}
 function horizontal(a,b,nx,nz){const rel=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(rel>=0)return;const mass=2,j=-rel*1.03/mass;if(!a.fixed){a.vx+=j*nx;a.vz+=j*nz;}if(!b.fixed){b.vx-=j*nx;b.vz-=j*nz;}if(a.fixed){a.vx+=j*nx;a.vz+=j*nz;}if(b.fixed){b.vx-=j*nx;b.vz-=j*nz;}if(rel<-.035){if(!a.fixed)sound(a.c,b.c,-rel,nx);else if(!b.fixed)sound(b.c,a.c,-rel,-nx);}}
 function vertical(up,dn){const rel=up.vy-dn.vy;if(rel>=0)return 0;const invUp=up.fixed?0:1,invDn=dn.fixed||dn.solid?0:1,j=-rel/(invUp+invDn||1);if(invUp)up.vy+=j;if(invDn)dn.vy-=j;else up.solid=true;return j;}
 function capFriction(up,dn,dt,j=0,load=1){const dx=dn.vx-up.vx,dz=dn.vz-up.vz,d=Math.hypot(dx,dz),k=d?Math.min(.5, .10*(j+load*G*dt)/d):0,dvx=dx*k,dvz=dz*k;up.vx+=dvx;up.vz+=dvz;dn.vx-=dvx;dn.vz-=dvz;}
 function normalPoint(up,dn){const x=up.x-dn.x,z=up.z-dn.z,d=Math.hypot(x,z),k=d?Math.min(1,dn.r/d):0;return[dn.x+x*k,dn.y+H,dn.z+z*k];}
 const NX=20,NZ=48,head=new Int32Array(NX*NZ),next=new Int32Array(2048),pI=new Int32Array(65536),pJ=new Int32Array(65536);
 function bevel(b,f0,f,dt){
  if(b.fixed||b.plate||b.layer!=='upper'||b.oy-H<DECK-SLOPE*BEVEL-EPS)return;
  const a=b.oy-H-DECK+SLOPE*(b.oz-b.r-f0),z=b.py-H-DECK+SLOPE*(b.pz-b.r-f);if(a< -1e-7||z>0||a<=z)return;
  const q=clamp(a/(a-z),0,1),edge=f0+(f-f0)*q,x=b.ox+(b.px-b.ox)*q,y=b.oy+(b.py-b.oy)*q,cz=b.oz+(b.pz-b.oz)*q,relz=cz-b.r-edge;
  if(relz< -EPS||relz>BEVEL+EPS||Math.abs(x)>HALF-b.r+EPS)return;
  const N=Math.hypot(1,SLOPE),ny=1/N,nz=SLOPE/N,pv=(f-f0)/dt,relative=b.vy*ny+(b.vz-pv)*nz;if(relative>=-EPS)return;
  const j=-1.06*relative,old=.5*(b.vy*b.vy+b.vz*b.vz),vy=b.vy+j*ny,vz=b.vz+j*nz,next=.5*(vy*vy+vz*vz),work=j*nz*pv;if(next-old-work>1e-8)throw Error('bevel contact energy');
  const rem=dt*(1-q);b.x=x+b.vx*rem;b.y=y+vy*rem;b.z=cz+vz*rem;b.vy=vy;b.vz=vz;b.px=b.x;b.py=b.y;b.pz=b.z;b.pathVy=vy;b.pathLip=true;
  const end=b.z-b.r-f;if(end>=0&&end<=BEVEL){const floor=DECK-SLOPE*end+H;if(b.y<floor){b.y=floor;b.py=floor;}}
  emit(b,'bevel-contact',{point:[x,DECK-SLOPE*relz,cz-b.r],edge,normal:[0,ny,nz],fraction:q,impulse:j,energyBefore:old,energyAfter:next,work,loss:next-old-work,bevelDepth:BEVEL});sound(b.c,null,j,0);
 }
 function getPairs(bodies,remember=false,full=false){if(bodies.length>next.length)throw Error('active contact index capacity');let n=0;if(full){for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++)if(!bodies[i].fixed||!bodies[j].fixed){if(n>=pI.length)throw Error('physical pair capacity');pI[n]=i;pJ[n++]=j;}return n;}
  head.fill(-1);for(let i=0;i<bodies.length;i++){const a=bodies[i],x=clamp(Math.floor((a.x+1.1)/CELL),0,NX-1),z=clamp(Math.floor((a.z-2.0)/CELL),0,NZ-1),k=z*NX+x;next[i]=head[k];head[k]=i;a.cx=x;a.cz=z;if(remember){a.gx=a.x;a.gz=a.z;}}
  for(let i=0;i<bodies.length;i++){const a=bodies[i];for(let z=Math.max(0,a.cz-1);z<=Math.min(NZ-1,a.cz+1);z++)for(let x=Math.max(0,a.cx-1);x<=Math.min(NX-1,a.cx+1);x++)for(let j=head[z*NX+x];j!==-1;j=next[j]){if(j<=i||a.fixed&&bodies[j].fixed)continue;const b=bodies[j],dx=a.x-b.x,dz=a.z-b.z,r=a.r+b.r+.018;if(dx*dx+dz*dz>=r*r)continue;if(n>=pI.length)throw Error('physical pair capacity');pI[n]=i;pJ[n++]=j;}}
  return n;
 }
 function allContacts(bodies,existing=null){let m=0,worst=null;const count=existing===null?getPairs(bodies):existing;for(let i=0;i<count;i++){const a=bodies[pI[i]],b=bodies[pJ[i]],v=D-Math.abs(a.y-b.y),r=a.r+b.r-Math.hypot(a.x-b.x,a.z-b.z);if(v>0&&r>0&&Math.min(v,r)>m){m=Math.min(v,r);worst=[a.id,b.id];}}return[m,worst];}
 function micro(coins,t,dt,onMove,onCorrection,handed,offset,outerDt){const f0=front(t),f=front(t+dt),pv=(f-f0)/dt,owned=new Set(coins),bs=[...active.values()];for(const b of bs)if(!owned.has(b.c))throw Error('lost upper owner');
  // Old lower stable owners are finite kinematic cap/side obstacles during
  // this split step. Equal-opposite horizontal impulse updates their
  // existing velocities; their original lower solver advances them once.
  const low=bs.filter(b=>b.y-H<.12||b.layer==='lower'),lowCells=new Set;for(const b of low){const xx=Math.floor(b.x/CELL),zz=Math.floor(b.z/CELL);for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++)lowCells.add(xx+u+64*(zz+v));}const omitted=[];if(low.length)for(const c of coins)if(!active.has(c)&&(c.kind==='medal'||c.kind==='red10')){const x=xWorld(c.x),z=zWorld(c.y),q={c,id:id(c),x,z,y:H,r:radius(c),vx:c.vx*SX,vz:c.vy*SZ,vy:0,layer:'lower',mode:'fixed',fixed:true,solid:true};if(lowCells.has(Math.floor(x/CELL)+64*Math.floor(z/CELL)))bs.push(q);else omitted.push(q);}
  const by=new Map(bs.map(b=>[b.c,b])),load=new Map;for(const b of bs)if(!b.fixed)load.set(b.c,{mass:1,x:b.x,z:b.z,y:b.y});for(const b of bs.filter(o=>!o.fixed).sort((a,b)=>b.y-a.y)){const p=b.support&&by.get(b.support),q=load.get(b.c),r=p&&load.get(p.c);if(r&&Math.abs(b.y-p.y-D)<.00015&&overlap(b,p)){r.mass+=q.mass;r.x+=q.x;r.z+=q.z;r.y+=q.y;}}
  // Establish static supports from bottom to top, independent of ID order.
  for(const b of bs.slice().sort((a,b)=>a.y-b.y||a.id-b.id)){b.ox=b.x;b.oy=b.y;b.oz=b.z;b.px=b.x;b.py=b.y;b.pz=b.z;b.solid=!!b.fixed;b.plate=false;b.floor=false;b.newCap=null;b.newGround=null;b.newPlate=false;b.pathLip=false;if(b.fixed)continue;
   const dn=b.support&&by.get(b.support),cap=dn&&Math.abs(b.y-dn.y-D)<=.0001&&overlap(b,dn),plate=b.layer==='upper'&&Math.abs(b.y-DECK-H)<=.0001&&b.z-b.r<=f0+EPS&&b.z+b.r>=COVER-EPS;
   if(plate){b.plate=true;b.solid=true;b.vy=0;const q=load.get(b.c);adjust(b,0,pv,dt,(pv>=0?.45:.095)*Math.min(3,q?.mass??1));if(b.z>f0||(q&&q.z/q.mass>f0))b.vz+=G*.13*dt;}
   else if(cap){b.solid=!!dn.solid||!!dn.fixed;b.vy=0;const q=load.get(b.c),cx=q.x/q.mass,cz=q.z/q.mass;capFriction(b,dn,dt,0,Math.min(q.mass,4));if(Math.hypot(cx-dn.x,cz-dn.z)>dn.r||Math.hypot(cx-b.x,cz-b.z)>b.r){const dx=cx-dn.x,dz=cz-dn.z,d=Math.hypot(dx,dz)||1;b.vx+=dx/d*G*.16*dt;b.vz+=dz/d*G*.16*dt;}}
   else{b.support=null;b.vy-=G*dt;}
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.px=b.x;b.py=b.y;b.pz=b.z;b.pathVy=b.vy;
   if(b.plate&&b.z-b.r>f+EPS){b.plate=false;b.solid=false;b.mode='fall';b.vy=Math.min(0,b.vy);emit(b,'support-release',{reason:'actual upper footprint clears moving front'});}
   if(!b.plate&&b.oy-H>=DECK-EPS&&b.py-H<=DECK&&b.pathVy<0){const q=(b.oy-H-DECK)/(b.oy-b.py),x=b.ox+(b.px-b.ox)*q,z=b.oz+(b.pz-b.oz)*q,edge=f0+(f-f0)*q;if(x-b.r>=-HALF-EPS&&x+b.r<=HALF+EPS&&z-b.r<=edge+EPS&&z+b.r>=COVER-EPS){b.plate=true;b.layer='upper';b.newPlate=true;b.mode='plate';setPlane(b,DECK+H);emit(b,'plate-contact',{plane:DECK,crossing:[x,DECK,z],fraction:q});sound(b.c,null,-b.pathVy,0);}}
   bevel(b,f0,f,dt);
   if(!b.plate&&b.oy-H>=-EPS&&b.py-H<=0&&b.pathVy<0&&b.pz<=LIP+EPS){b.floor=true;b.newGround={from:[b.ox,b.oy,b.oz],to:[b.px,b.py,b.pz]};setPlane(b,H);}
   bounds(b,f,pv);
  }
  let pairs=getPairs(bs,false,bs.some(b=>!b.fixed&&Math.hypot(b.px-b.ox,b.pz-b.oz)>.009));
  // True relative vertical cap crossing from the integrated, unprojected
  // segments, against the same radius and thickness used by the solve.
  function crossed(up,dn){if(up.fixed||up.pathLip||dn.pathLip)return;const d0=up.oy-dn.oy,d1=up.py-dn.py;if(d0<D-EPS||d1>=D||d0<=d1)return;const q=clamp((d0-D)/(d0-d1),0,1),ux=up.ox+(up.px-up.ox)*q,uz=up.oz+(up.pz-up.oz)*q,dx=dn.ox+(dn.px-dn.ox)*q,dz=dn.oz+(dn.pz-dn.oz)*q;if(Math.hypot(ux-dx,uz-dz)>=up.r+dn.r-EPS)return;
   const dy=D-(up.y-dn.y);if(dy>0){if(dn.fixed||dn.solid)up.y+=dy;else{up.y+=dy*.5;dn.y-=dy*.5;}}const imp=vertical(up,dn);const already=up.support===dn.c&&Math.abs(d0-D)<.00015;up.newCap={dn,already,fraction:q,upper:[ux,up.oy+(up.py-up.oy)*q,uz],lower:[dx,dn.oy+(dn.py-dn.oy)*q,dz],impulse:imp};if(imp>0&&!already){capFriction(up,dn,dt,imp);sound(up.c,dn.c,imp,0);}}
  for(let i=0;i<pairs;i++){const a=bs[pI[i]],b=bs[pJ[i]];if(a.oy>=b.oy)crossed(a,b);else crossed(b,a);}
  let iterations=0,peakProjection=0,rebuilds=0;pairs=getPairs(bs,true);for(let pass=0;pass<96;pass++){iterations++;let max=0;for(let kk=0;kk<pairs;kk++){const k=pass&1?pairs-1-kk:kk,a=bs[pI[k]],b=bs[pJ[k]],dy=a.y-b.y,prev=a.oy-b.oy,vert=D-Math.abs(dy);if(vert<=TOL)continue;const dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz),rad=a.r+b.r-d;if(rad<=TOL)continue;max=Math.max(max,Math.min(vert,rad));const up=prev>0?a:b,dn=up===a?b:a;
    if(!up.fixed&&(Math.abs(prev)>=D*.8||Math.abs(dy)>D*.5&&vert<rad)){const delta=D-(up.y-dn.y)+EPS;if(dn.fixed||dn.solid){up.y+=delta;}else{up.y+=delta*.5;dn.y-=delta*.5;}vertical(up,dn);}
    else{const nx=d>EPS?dx/d:1,nz=d>EPS?dz/d:0,need=rad+EPS,A=projected(a,nx,nz,f),B=projected(b,-nx,-nz,f),den=nx*(A[0]-B[0])+nz*(A[1]-B[1]);if(den>1e-12){const k=need/den;a.x+=A[0]*k;a.z+=A[1]*k;b.x+=B[0]*k;b.z+=B[1]*k;}horizontal(a,b,nx,nz);}
   }for(const b of bs)bounds(b,f,pv);peakProjection=Math.max(peakProjection,max);if(max<=TOL)break;if(bs.some(b=>Math.hypot(b.x-b.gx,b.z-b.gz)>.0085)){pairs=getPairs(bs,true);rebuilds++;}
  }
  const omittedRisk=omitted.length&&bs.some(b=>!b.fixed&&((b.y-H<.0064&&b.oy-H>=.12)||Math.hypot(b.x-b.ox,b.z-b.oz)>.14));const validCache=!omittedRisk&&bs.every(b=>Math.hypot(b.x-b.gx,b.z-b.gz)<=.0085);const [pen,worst]=allContacts(omittedRisk?[...bs,...omitted]:bs,validCache?pairs:null);latest={maxOverlap:pen,overlapPair:worst,badSupport:0,owners:active.size,checks:pairs};lastMetrics={iterations,rebuilds,peakProjection,finalPen:pen,obstacles:bs.filter(b=>b.fixed).length,omitted:omitted.length};
  // Actual committed support and physical unprojected gate evidence. No
  // visual or overlap correction passes through the original slot meter.
  for(const b of bs){if(b.fixed){b.c.vx=b.vx/SX;b.c.vy=b.vz/SZ;continue;}const oldX=xOld(b.ox),oldZ=zOld(b.oz),integratedY=zOld(b.pz),integratedX=xOld(b.px);
   if(!b.pathLip&&(b.layer==='lower'||b.mode==='fall'||b.oy-H<DECK)&&integratedY>=138&&oldZ<138&&zOld(b.z)>=138){b.c.x=integratedX;b.c.y=integratedY;onMove?.(b.c,oldX,oldZ,b.oy-H,b.py-H,{offset,duration:dt,outerDt,vy:b.pathVy,gravity:0});}
   if(!b.pathLip&&b.oy-H>.124&&b.py-H<=.124&&b.py<b.oy&&b.y-H<=.124&&(oldZ>=138-4||integratedY>=138-4)){
    const q=(b.oy-H-.124)/(b.oy-b.py),xx=xOld(b.ox+(b.px-b.ox)*q),zz=zOld(b.oz+(b.pz-b.oz)*q);
    b.c.x=xx;b.c.y=zz;onMove?.(b.c,oldX,oldZ,b.oy-H,b.py-H,{kind:'descend',offset,duration:dt,outerDt,fraction:q,fromHeight:b.oy-H,toHeight:b.py-H,correctedHeight:b.y-H,correctedShift:Math.hypot(b.x-b.px,b.y-b.py,b.z-b.pz),forward:integratedY-oldZ});
   }
   let dn=b.support&&by.get(b.support);if(b.newCap){const c=b.newCap,st=c.dn;if(Math.abs(b.y-st.y-D)<=.00015&&overlap(b,st)){b.support=st.c;b.layer=st.layer;dn=st;if(!c.already)emit(b,'cap-contact',{supportId:st.id,point:normalPoint(b,st),crossingUpper:c.upper,crossingBase:c.lower,fraction:c.fraction,impulse:c.impulse});}}
   if(dn&&Math.abs(b.y-dn.y-D)<=.00015&&overlap(b,dn)){b.mode=Math.hypot(b.x-dn.x,b.z-dn.z)<=dn.r?'cap':'lean';b.layer=dn.layer;b.angle=b.mode==='lean'?.05:0;}
   else if(b.plate&&Math.abs(b.y-DECK-H)<=.00015&&b.z-b.r<=f+EPS){b.mode=b.z<=f?'plate':'lip';b.layer='upper';b.support=null;b.angle=b.mode==='lip'?.07:0;}
   else{if(b.support){emit(b,'support-release',{supportId:id(b.support)});b.support=null;}b.mode='fall';b.angle=Math.min(.20,b.angle+.015);}
   if((b.mode==='cap'||b.mode==='lean')&&(!dn||!overlap(b,dn)||Math.abs(b.y-dn.y-D)>.00015))latest.badSupport++;if((b.mode==='plate'||b.mode==='lip')&&(Math.abs(b.y-DECK-H)>.00015||b.z-b.r>f+EPS))latest.badSupport++;sync(b.c,b);onCorrection?.(b.c,oldZ,integratedY);
   // Scope of this first production-oriented stage: genuine upper tray
   // through the first real lower contact. The same old owner joins the
   // existing stable lower pusher immediately after a verified lower cap
   // impact, not after an arbitrary timer or projected payout.
   if(b.newCap&&b.newCap.dn.fixed&&b.newCap.dn.layer==='lower'&&Math.abs(b.y-b.newCap.dn.y-D)<=.00015&&overlap(b,b.newCap.dn)&&b.z<=LIP-EPS){b.layer='lower';active.delete(b.c);emit(b,'lower-cap-handoff',{supportId:b.newCap.dn.id,physicalSameObject:true,point:normalPoint(b,b.newCap.dn),contactFraction:b.newCap.fraction});handed.add(b.c);continue;}
   if(b.newGround&&Math.abs(b.y-H)<=.00015&&b.z<=LIP+EPS&&!b.support){b.layer='lower';emit(b,'lower-floor-contact',b.newGround);active.delete(b.c);emit(b,'lower-handoff',{physicalSameObject:true});handed.add(b.c);continue;}
   if(b.z-b.r>LIP-EPS&&b.oy-H>=-.075-EPS&&b.py-H<-.075&&b.y-H<-.075){b.layer='lower';active.delete(b.c);emit(b,'receiver-handoff',{physicalSameObject:true,plane:-.075});handed.add(b.c);}
  }
 }
 function step(coins,t,dt,onMove,onCorrection){
  const n=Math.max(1,Math.ceil(dt*60)),handed=new Set;if(!(dt>0))return handed;if(!active.size){latest={maxOverlap:0,overlapPair:null,badSupport:0,owners:0,checks:0};lastMetrics={splits:0,accepted:0,peakProjection:0};return handed;}for(const c of coins)id(c);
  const snap=()=>({body:[...active].map(([c,b])=>[c,{c,id:b.id,x:b.x,y:b.y,z:b.z,r:b.r,vx:b.vx,vy:b.vy,vz:b.vz,layer:b.layer,mode:b.mode,angle:b.angle,support:b.support,solid:b.solid}]),coinRefs:coins.slice(),coinState:Float64Array.from(coins.flatMap(c=>[c.x,c.y,c.vx,c.vy])),handed:[...handed],latest,lastMetrics});
  function restore(s){active.clear();for(const [c,b] of s.body)active.set(c,{...b});for(let i=0;i<s.coinRefs.length;i++){const c=s.coinRefs[i],k=i*4;c.x=s.coinState[k];c.y=s.coinState[k+1];c.vx=s.coinState[k+2];c.vy=s.coinState[k+3];}handed.clear();for(const c of s.handed)handed.add(c);latest=s.latest;lastMetrics=s.lastMetrics;}
  const outer=snap();queue=[];let maximum=0,worst=null,badSupport=0,splits=0,accepted=0,peakProjection=0;
  const move=(c,...args)=>queue.push({type:'move',c,x:c.x,y:c.y,args}),correct=(c,oldZ,rawZ)=>{if(c.y>=138||oldZ>=138||rawZ>=138)queue.push({type:'correct',c,x:c.x,y:c.y});};
  function commit(at,h,offset,level,priorSnapshot=null){const prior=priorSnapshot??snap(),mark=queue.length;micro(coins,at,h,move,correct,handed,offset,dt);if(latest.maxOverlap>.0002||latest.badSupport>0){const failed={...latest,metrics:lastMetrics};restore(prior);queue.length=mark;if(level>=4){const err=Error('upper physical transaction unresolved '+JSON.stringify(failed));err.physical={at,h,offset,failed,states:prior.body.map(([c,b])=>({id:b.id,x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,mode:b.mode,layer:b.layer,r:b.r,support:b.support?id(b.support):null})),owners:prior.coinRefs.map((c,i)=>({id:id(c),x:prior.coinState[i*4],y:prior.coinState[i*4+1],vx:prior.coinState[i*4+2],vy:prior.coinState[i*4+3],kind:c.kind,r:c.r}))};throw err;}splits++;commit(at,h*.5,offset,level+1,prior);commit(at+h*.5,h*.5,offset+h*.5,level+1);return;}
   accepted++;peakProjection=Math.max(peakProjection,lastMetrics.peakProjection);if(latest.maxOverlap>maximum){maximum=latest.maxOverlap;worst=latest.overlapPair;}badSupport=Math.max(badSupport,latest.badSupport);}
  try{for(let k=0;k<n;k++)commit(t-dt+k*dt/n,dt/n,k*dt/n,0,k===0?outer:null);}catch(e){restore(outer);queue=null;e.upperUncommitted=true;throw e;}
  const q=queue;queue=null;const sounded=new Set;for(const e of q){if(e.type==='event')transition?.(e.e);else if(e.type==='sound'){if(!sounded.has(e.args[0])){sounded.add(e.args[0]);contact(...e.args);}}else{const x=e.c.x,y=e.c.y;e.c.x=e.x;e.c.y=e.y;if(e.type==='move')onMove?.(e.c,...e.args);else onCorrection?.(e.c);e.c.x=x;e.c.y=y;}}
  latest={...latest,maxOverlap:maximum,overlapPair:worst,badSupport};lastMetrics={...lastMetrics,splits,accepted,peakProjection};return handed;
 }

 function audit(){return {...latest,metrics:lastMetrics};}
 function view(c){const b=active.get(c);return b?{id:b.id,mode:b.mode,layer:b.layer,height:b.y-H,angle:b.angle,supportId:b.support?ids.get(b.support):null,x:b.x,z:b.z,r:b.r}:null;}
 return {admit,seed,reset:()=>{active.clear();latest={maxOverlap:0,badSupport:0,owners:0};},step,audit,has:c=>active.has(c),view,id,ownerId:c=>ids.get(c),count:()=>active.size,inspect:()=>[...active].map(([c,b])=>({...view(c),vx:b.vx,vz:b.vz,vy:b.vy,legacy:{x:c.x,y:c.y}})),geometry:{SX,SZ,D,H,G,DECK,COVER,HALF,LIP,front,xWorld,zWorld,xOld,zOld}};
}

  function openCenter() {
    const { core, rpg } = getCtx();
    const s = core.getSave();
    const r = rpg.ensureRpgState(s);
    if (typeof r.medals !== 'number') r.medals = 100;
    let tab = 'medal';
    let played = false;
    let closed = false;
    let raf = null;
    let lastT = performance.now();
    let msg = '抽選は左右の水色の口へ。左口・右口ボタンで狙いを合わせられます。手前の金色の口に落とすと獲得、両端の赤い口は回収されます。';

    /* ---------- medal pusher state ---------- */
    const coins = [];
    let pusherT = 0, dropX = 94, dropCd = 0, medalPhysicsPaused = false;
    // reference-grade systems: checker slot, orbs/tower, JP balls, fever
    let orbCount = 0, jpCount = 0, jpPool = 18, feverUntil = 0, dropTotal = 0;
    let slotQueue = 0, slotSpinUntil = 0, slotReels = ['🍒', '⭐', '🪙'], slotResult = '';
    // Two real-width metering apertures on the existing 2D deck. Their
    // common plane is beyond the maximum plate correction (121 + 13.5).
    // Only the velocity-integrated movement of a top-fed medal counts.
    // Collision overlap correction, drawing projection and backflow do not.
    const checkerY = 138, checkerMouthHalfDepth = 3 / (187 / 236), checkerMouthHeight = .124, checkerPorts = Object.freeze([
      Object.freeze({ side: 'left', x: 94, half: 25.5 }),
      Object.freeze({ side: 'right', x: 266, half: 25.5 })
    ]);
    const checkerTrack = new WeakMap(), checkerWaiting = [];
    const checkerLight = { left: -Infinity, right: -Infinity };
    let checkerId = 0, checkerActive = null;
    function trackChecker(c) {
      if (c.kind === 'medal' && c.y < checkerY && !checkerTrack.has(c))
        checkerTrack.set(c, { id: ++checkerId, finished: false });
    }
    const checkerFits = (p,c,x=c.x) => Number.isFinite(c.r) && c.r > 0 && Math.abs(p.x-x)+c.r<=p.half+1e-9;
    function witnessHighChecker(c, x0, y0, height, motion) {
      const token=checkerTrack.get(c);
      if(!token || token.finished || token.highEntry || !(y0<checkerY && c.y>=checkerY && c.y>y0 && height>checkerMouthHeight))return false;
      const q=(checkerY-y0)/(c.y-y0),x=x0+(c.x-x0)*q,p=checkerPorts.find(v=>checkerFits(v,c,x));
      if(!p){token.finished=true;return false;}
      token.highEntry={side:p.side,enteredAt:motion.offset+motion.duration*q};
      return true;
    }
    function witnessDescendingChecker(c,motion,hits) {
      const token=checkerTrack.get(c),entry=token?.highEntry;
      if(!entry||token.finished||motion.kind!=='descend')return false;
      // The real sensor is the six-pixel deep slot already painted at
      // checkerY. It is a through-throat, not a hole that must contain a
      // whole medal along its travel axis at one instant. Entire medal
      // width must fit the original side mouth; its lower face must pass
      // the finite visible longitudinal volume on its unprojected path.
      const p=checkerPorts.find(q=>q.side===entry.side),upper=checkerY+checkerMouthHalfDepth;
      token.finished=true;
      const fit=p&&checkerFits(p,c)&&Number.isFinite(c.y)&&c.y>=checkerY-1e-9&&c.y<=upper+1e-9;
      const actual=motion.forward>=-1e-9&&motion.fromHeight>checkerMouthHeight&&motion.toHeight<=checkerMouthHeight&&motion.correctedHeight<=checkerMouthHeight&&motion.fraction>=0&&motion.fraction<=1&&motion.correctedShift<=.0002+1e-9;
      if(!fit||!actual)return false;
      c.checked=true;
      hits.push({id:token.id,side:p.side,fraction:(motion.offset+motion.fraction*motion.duration)/motion.outerDt});
      return true;
    }
    function witnessChecker(c, x0, y0, hits) {
      const token = checkerTrack.get(c);
      if (!token || token.finished || c.kind !== 'medal') return;
      if(token.highEntry){token.finished=true;return;}
      if (y0 >= checkerY) { token.finished = true; return; }
      if (c.y < checkerY) return;
      token.finished = true;
      if (!(c.y > y0 && Number.isFinite(c.r) && c.r > 0)) return;
      const fraction = (checkerY - y0) / (c.y - y0);
      const x = x0 + (c.x - x0) * fraction;
      const port = checkerPorts.find(p => Math.abs(p.x - x) + c.r <= p.half + 1e-9);
      if (!port) return;
      c.checked = true;
      hits.push({ id: token.id, side: port.side, fraction });
    }
    function rejectCheckerCorrection(c) {
      const token = checkerTrack.get(c);
      if(!token||token.finished)return;
      if(token.highEntry){const p=checkerPorts.find(q=>q.side===token.highEntry.side);
        if(!p||!checkerFits(p,c)||c.y<checkerY-1e-9||c.y>checkerY+checkerMouthHalfDepth+1e-9)token.finished=true;
        return;
      }
      if(c.y>=checkerY)token.finished=true;
    }
    let autoDrop = false, holdTimer = null, autoTimer = null;
    const stopHold = () => { clearInterval(holdTimer); holdTimer = null; };
    const stopDrops = () => {
      stopHold();
      clearInterval(autoTimer);
      autoTimer = null; autoDrop = false;
    };
    // Shiogane: an original night-ferry cabinet. Geometry uses the same
    // world-space edges as the solver; rendering never samples gameplay RNG.
    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reduceEffects = false;
    const quietCabinet = () => reduceEffects || motionQuery?.matches || core.getSave().settings?.flashLevel === 'mild';
    const cabinetCue = (name, fallback) => {
      if (core.sfx.arcadeCue) core.sfx.arcadeCue(name);
      else if (fallback && core.sfx[fallback]) core.sfx[fallback]();
    };
    // Presentation-only reading of real contacts. Never changes a coin's solver state.
    const medalRock = new WeakMap(), landedMedals = new WeakSet();
    let boardTaps = 0, boardLandings = 0, boardFalls = 0, boardSoundAt = 0;
    const noteMedalImpact = (coin, speed, side, now) => {
      if (coin.kind !== 'medal' && coin.kind !== 'red10') return;
      const prior = medalRock.get(coin);
      if (prior && now - prior.at < 68) return;
      medalRock.set(coin, { at: now, side, amount: clamp(speed / 62, .32, 1) });
      if (!coin.launched || now - coin.launched >= 155) boardTaps = Math.min(boardTaps + 1, 2);
    };
    const flushMedalSound = (now) => {
      if (boardFalls) {
        core.sfx.playShioganeRecovery?.(boardFalls);
        boardFalls = boardLandings = boardTaps = 0;
        boardSoundAt = now + 100;
      } else if (now >= boardSoundAt && (boardTaps || boardLandings)) {
        core.sfx.playShioganeBoard?.(boardTaps, boardLandings);
        boardTaps = boardLandings = 0;
        boardSoundAt = now + 105;
      }
    };
    const upperTray = makeUpperTray({ contact: (a,b,speed,side) => {
      const v = Math.max(0, speed * 160);
      noteMedalImpact(a,v,side < 0 ? -1 : 1,performance.now());
      if (b) noteMedalImpact(b,v,side < 0 ? 1 : -1,performance.now());
    } });
    const stopMedalSound = () => {
      boardTaps = boardLandings = boardFalls = boardSoundAt = 0;
      core.sfx.stopShioganeRecovery?.();
    };
    const project = (x, y) => {
      const t = clamp((y - 56) / 236, 0, 1);
      const scale = 0.70 + 0.36 * t;
      return { x: 180 + (x - 180) * scale, y: 76 + 187 * t, scale };
    };
    const trackAim = (screenX) => {
      dropX = clamp(180 + (screenX - 180) / project(180, 60).scale, 60, 300);
      const slider = bodyEl.querySelector('#gcAim');
      if (slider) slider.value = Math.round(dropX);
    };
    const lastFalls = [];
    let collected = 0, sideFalls = 0;
    let show = null;
    const celebrate = (title, detail, color, priority = 1) => {
      const now = performance.now();
      if (show && now < show.until && show.priority > priority) return;
      show = { title, detail, color, priority, start: now, until: now + (priority > 1 ? 3800 : 2200) };
    };
    const markFall = (coin, label, color) => {
      if (lastFalls.length >= 12) lastFalls.shift();
      const lip = project(coin.x, 292);
      // Keep detached bodies out of the scoring pile. Motion is in deck units / s.
      lastFalls.push({
        x: lip.x, radius: coin.r * lip.scale, kind: coin.kind, silver: coin.silver,
        vx: coin.vx * lip.scale, vy: Math.max(0, coin.vy),
        spin: coin.spin, label, color, start: performance.now()
      });
    };
    const showerCoins = (n, kind = 'medal') => {
      for (let i = 0; i < n; i++) {
        const c = { x: rand(70, 290), y: rand(64, 96), vx: rand(-30, 30), vy: rand(20, 90),
          r: kind === 'medal' ? rand(11, 12.5) : 15, kind, spin: rand(0, 6.28) };
        coins.push(c); upperTray.id(c); trackChecker(c);
      }
    };
    const spawnSpecial = (kind) => {
      const c = { x: rand(90, 270), y: 72, vx: rand(-16, 16), vy: 40, r: 15, kind, spin: 0 }; coins.push(c); upperTray.id(c);
    };
    const seedPile = () => {
      upperTray.reset(); coins.length = 0;
      // settled grid pile: overlapping spawns would explode outward and
      // pay out for free, so seed coins already at rest, barely touching
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 10; col++) {
          // Eighty pieces, non-overlapping staggered opening stock.
          coins.push({
            x: 62 + col * 24.4 + (row % 2 ? 12.2 : 0) + rand(-0.2, 0.2),
            y: 136.2 + row * 20.4 + rand(-0.2, 0.2), vx: 0, vy: 0,
            r: rand(11, 11.5), kind: 'medal', silver: (col * 7 + row * 3) % 11 < 4, spin: rand(0, 6.28)
          });
        }
      }
      for (const i of [0,1,2,3,4,5,6,7,8,9,13,16]) { const c=coins[i]; upperTray.seed(c,i<10?0:1); trackChecker(c); }
      for (let i = 0; i < 2; i++) {
        coins.push({ x: (i === 0 ? 42.6 : 317.4) + rand(-0.1, 0.1), y: i === 0 ? 197.4 : 217.8, vx: 0, vy: 0, r: 16, kind: 'ball', spin: 0 });
      }
    };
    seedPile(); for (const c of coins) upperTray.id(c);

    /* ---------- smart ball state ---------- */
    let sbBalls = [], sbLeft = 10, sbScore = 0, sbPower = 0.62, sbActive = false;
    const sbPins = [];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 8; col++) {
        sbPins.push({ x: 52 + col * 37 + (row % 2 ? 18 : 0), y: 74 + row * 27 });
      }
    }
    const sbPockets = [5, 10, 30, 100, 30, 10, 5];

    // Score tokens are a visual ledger only. Never feed them back into scoring.
    let sbTray = [], sbGate = Array(sbPockets.length).fill(0);
    const smartPrize = (slot) => {
      sbGate[slot] = .42;
      core.sfx.smartPocketBell?.();
      const start = sbTray.length;
      while (sbTray.length < Math.floor(sbScore / 12)) {
        const i = sbTray.length;
        sbTray.push({ delay: (i - start) * .055, y: 19, v: 0,
          x: 24 + 11 * (i % 29) + (Math.floor(i / 29) % 2) * 5,
          floor: 47 - 10 * Math.floor(i / 29), done: false });
      }
    };

    /* ---------- rhythm state ---------- */
    let rhNotes = [], rhStart = 0, rhPlaying = false, rhScore = 0, rhCombo = 0, rhMaxCombo = 0;
    let rhJudge = '', rhJudgeT = 0, rhHitFx = [0, 0, 0, 0];
    const RH_LEN = 32; // seconds
    const makeChart = () => {
      rhNotes = [];
      let t = 1.2;
      while (t < RH_LEN - 1) {
        rhNotes.push({ t, lane: Math.floor(Math.random() * 4), hit: 0 });
        t += [0.469, 0.469, 0.938, 0.234][Math.floor(Math.random() * 4)];
        if (Math.random() < 0.16) rhNotes.push({ t, lane: Math.floor(Math.random() * 4), hit: 0 });
      }
    };

    /* ---------- crane / air hockey (provisional) ---------- */
    let craneX = 180, craneY = 46, craneState = 'move', cranePrize = null, craneMsg = '◀ ▶ で移動、ボタンで落下';
    const plush = Array.from({ length: 7 }, (_, i) => ({
      x: 52 + i * 43, y: 252 + (i % 2) * 18, ico: ['🧸', '🐰', '🐱', '🐼', '🦊', '🐸', '🐧'][i], got: false
    }));
    let ah = null, ahActive = false;
    const resetAirHockey = (serveVX) => {
      ah = { target: { x: 180, y: 258 }, pause: .65, puck: { x: 180, y: 150, vx: serveVX ?? rand(-90, 90), vy: 150 }, me: { x: 180, y: 262 }, cpu: { x: 180, y: 38 }, my: 0, cpuScore: 0, over: false };
    };
    resetAirHockey();

    const spendMedals = (n) => {
      if (r.medals < n) { msg = '🪙 メダル不足！カウンターで買ってね'; render(); return false; }
      r.medals -= n; played = true; return true;
    };
    const gainMedals = (n, why) => {
      r.medals += n;
      if (why) msg = why;
      core.persist(true);
    };

    /* ================= physics / updates ================= */
    const stepMedal = (dt) => {
      if (medalPhysicsPaused) return false;
      const clockBefore = pusherT, cooldownBefore = dropCd;
      const hits = [];
      const balanceBefore = r.medals;
      const impactTime = performance.now();
      pusherT += dt;
      dropCd = Math.max(0, dropCd - dt);
      const plateY = 104 + Math.sin(pusherT * 2.4) * 17; // pusher front edge
      const plateVel = Math.cos(pusherT * 2.4) * 40.8; // d(plateY)/dt
      const damp = Math.exp(-4.2 * dt); // frame-rate independent friction
      // Genuine upper and lower-cap movement shares each original owner.
      // A gate is observed only on an actual velocity-integrated segment
      // at lower aperture height; positional contact correction never pays.
      let upperHandoff;
      try { upperHandoff = upperTray.step(coins,pusherT,dt,(c,x0,y0,h0,h1,motion) => {
        if(motion.kind==='descend'){witnessDescendingChecker(c,motion,hits);return;}
        if (y0 < checkerY && c.y >= checkerY && c.y > y0) {
          const fraction = (checkerY-y0)/(c.y-y0), elapsed = motion.duration*fraction, height = h0+motion.vy*elapsed-.5*motion.gravity*elapsed*elapsed;
          if (height <= checkerMouthHeight + 1e-9) { const before=hits.length; witnessChecker(c,x0,y0,hits); if(hits.length>before) hits.at(-1).fraction=(motion.offset+elapsed)/motion.outerDt; }
          else if(!witnessHighChecker(c,x0,y0,height,motion)) rejectCheckerCorrection(c);
        }
      }, c => rejectCheckerCorrection(c)); }
      catch (error) {
        if (error && error.upperUncommitted) { pusherT=clockBefore; dropCd=cooldownBefore; }
        medalPhysicsPaused=true; stopDrops(); stopMedalSound();
        msg='盤面の安全確認のため投入を停止しました。街へ戻ってから再入店してください。';
        if (bodyEl) render();
        return false;
      }
      for (const c of coins) {
        if (upperTray.has(c) || upperHandoff.has(c)) continue;
        // gravity only while a dropped coin is still falling onto the field;
        // coins lying flat on the field stay put until pushed
        if (c.y < 122) c.vy += 620 * dt;
        // pusher plate shoves coins toward the front edge
        if (c.y - c.r < plateY && c.y > 62) {
          if (plateVel > 0 && plateVel - c.vy > 14) {
            noteMedalImpact(c, plateVel - c.vy, c.x < 180 ? -1 : 1, impactTime);
          }
          c.y = plateY + c.r;
          if (plateVel > 0) c.vy = Math.max(c.vy, plateVel);
        }
        const xBefore = c.x, yBefore = c.y;
        c.x += c.vx * dt; c.y += c.vy * dt;
        witnessChecker(c, xBefore, yBefore, hits);
        c.vx *= damp; c.vy *= (c.y < 122 ? 0.995 : damp);
        if (c.kind === 'medal' && c.launched && c.y > 92 &&
            impactTime - c.launched >= 155 && !landedMedals.has(c)) {
          landedMedals.add(c);
          boardLandings = Math.min(boardLandings + 1, 4);
          noteMedalImpact(c, Math.abs(c.vy) + 18, c.vx > 0 ? 1 : -1, impactTime);
        }
        c.spin += c.vx * dt * 0.05;
        if (c.x < 26 + c.r) { c.x = 26 + c.r; c.vx = Math.abs(c.vx) * 0.4; }
        if (c.x > 334 - c.r) { c.x = 334 - c.r; c.vx = -Math.abs(c.vx) * 0.4; }
        if (c.y < 40 + c.r) { c.y = 40 + c.r; c.vy = Math.abs(c.vy) * 0.3; }
      }
      // coin-coin collisions (pile behaviour)
      for (let i = 0; i < coins.length; i++) {
        const a = coins[i];
        if (upperTray.has(a)) continue;
        for (let j = i + 1; j < coins.length; j++) {
          const b = coins[j];
          if (upperTray.has(b)) continue;
          const dx = b.x - a.x, dy = b.y - a.y;
          const min = a.r + b.r - 2.5, d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < min * min) {
            const d = Math.sqrt(d2), push = (min - d) / d * 0.5;
            a.x -= dx * push; a.y -= dy * push;
            b.x += dx * push; b.y += dy * push;
            const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
            const imp = (rvx * dx + rvy * dy) / d;
            if (imp < 0) {
              if (imp < -12) {
                const side = dx < 0 ? -1 : 1;
                noteMedalImpact(a, -imp, -side, impactTime);
                noteMedalImpact(b, -imp, side, impactTime);
              }
              a.vx += dx / d * imp * 0.45; a.vy += dy / d * imp * 0.45;
              b.vx -= dx / d * imp * 0.45; b.vy -= dy / d * imp * 0.45;
            }
          }
        }
      }
      for (const c of coins) rejectCheckerCorrection(c);
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        if (!upperTray.has(c) && c.y > 292) {
          coins.splice(i, 1);
          const side = c.x < 84 || c.x > 276;
          if (side && (c.kind === 'medal' || c.kind === 'red10')) boardFalls = Math.min(boardFalls + 1, 5);
          if (side) {
            sideFalls++;
            markFall(c, '×', '#ff927d');
          } else {
            const fx = (text, color = '#ffdf93') => markFall(c, text, color);
            if (c.kind === 'orb') {
              orbCount += 1; fx(`灯 ${orbCount}/3`, '#67e8f9');
              msg = `🔵 灯台の玉を獲得！ ${orbCount}/3`;
              if (orbCount >= 3) {
                orbCount = 0;
                celebrate('潮鋼  •  灯台点灯', 'タワー出現   /   赤メダルは 10 枚分', '#75f5ff', 2);
                msg = '🗼 灯台の玉3個！メダルタワーが盤面に登場！崩して落とせ！';
                for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
                  const piece = { x: 132 + col * 24 + row * 5, y: 196 + row * 17, vx: 0, vy: 0,
                    r: 12.5, kind: row === 1 && col === 1 ? 'red10' : 'medal', spin: 0 }; coins.push(piece); upperTray.id(piece);
                }
                cabinetCue('tower', 'jackpotFanfare');
              }
            } else if (c.kind === 'jp') {
              jpCount += 1; fx(`JP ${jpCount}/7`, '#fca5a5');
              msg = `🔴 JPボール獲得！ ${jpCount}/7（プール${jpPool}枚）`;
              if (jpCount >= 7) {
                jpCount = 0;
                const direct = Math.floor(jpPool / 3);
                const rain = Math.min(70, Math.ceil(jpPool / 3));
                celebrate('潮鋼  •  大漁祭', `JP  +${direct} 枚獲得   /   盤面に ${rain} 枚`, '#ffd379', 3);
                msg = `🏆 大漁祭！JPで${direct}枚獲得。さらに盤面に${rain}枚追加！`;
                showerCoins(rain);
                gainMedals(direct);
                jpPool = 18;
                cabinetCue('jackpot', 'jackpotFanfare');
              }
            } else if (c.kind === 'fever') {
              feverUntil = performance.now() + 5000;
              celebrate('満潮フィーバー', '5 秒間   /   金・銀メダルの払い出し 2 倍', '#e2b7ff');
              cabinetCue('fever');
              msg = '🟣 フィーバー！5秒間、投入が速く金・銀メダル払い出し2倍！';
            } else if (c.kind === 'chain') {
              celebrate('連鎖ボール', '盤面に 2 枚 ＋ 次のボール', '#ffe67e');
              cabinetCue('chain');
              msg = '🟡 連鎖ボール！メダル2枚と次のボール！';
              showerCoins(2); spawnSpecial(['orb', 'jp', 'fever', 'ball'][Math.floor(Math.random() * 4)]);
            } else if (c.kind === 'ball') {
              const bonus = [1, 2, 3, 5, 8][Math.floor(Math.random() * 5)];
              gainMedals(bonus); fx(`+${bonus}`);
              celebrate('宝玉ボーナス', `ルーレット   /   +${bonus} 枚獲得`, '#ffb5df');
              msg = `🎱 ボール落下！ルーレットで +${bonus}メダル！`;
              cabinetCue('bonus', 'jackpotFanfare');
            } else {
              const val = c.kind === 'red10' ? 10 : (performance.now() < feverUntil ? 2 : 1);
              gainMedals(val);
              fx(`+${val}`, c.kind === 'red10' ? '#fca5a5' : '#fde047');
              const oldChime = core.sfx.cashCount && Math.random() < 0.3;
              if (core.sfx.playShioganeRecovery) boardFalls = Math.min(boardFalls + 1, 5);
              else if (core.sfx.arcadeCue || oldChime) cabinetCue('collect', 'cashCount');
            }
          }
        }
      }
      collected += r.medals - balanceBefore;
      // Preserve one shared FIFO in actual substep crossing order. An exact
      // same-time pair uses the insertion identity, not left/right priority.
      hits.sort((a, b) => a.fraction - b.fraction || a.id - b.id);
      for (const hit of hits) {
        checkerWaiting.push(hit); checkerLight[hit.side] = performance.now();
      }
      slotQueue = checkerWaiting.length;
      const nowMs = performance.now();
      // Settle the completed spin before a queued spin replaces its result.
      if (slotResult && nowMs > slotSpinUntil) {
        if (slotResult === 'shower') { showerCoins(1); msg = '🎰 雨の役！メダル1枚を盤面へ追加！'; celebrate('メダル追加', '盤面に 1 枚追加', '#ffda84'); }
        else if (slotResult === 'orb') { spawnSpecial('orb'); msg = '🎰 灯台の玉が出現！手前に落として集めよう'; }
        else if (slotResult === 'jp') { spawnSpecial('jp'); msg = '🎰 JPボール出現！7個集めると大漁祭'; }
        else if (slotResult === 'fever') { spawnSpecial('fever'); msg = '🎰 フィーバーボール出現！'; }
        else if (slotResult === 'chain') { spawnSpecial('chain'); msg = '🎰 連鎖ボール出現！'; }
        slotResult = ''; checkerActive = null;
      }
      if (slotQueue > 0 && nowMs > slotSpinUntil) {
        checkerActive = checkerWaiting.shift(); slotQueue = checkerWaiting.length; slotSpinUntil = nowMs + 1400;
        const syms = ['🍒', '⭐', '🪙', '🔔', '💎'];
        const roll = Math.random();
        if (roll < 0.58) { slotReels = ['🍒', '🍒', '🍒']; slotResult = 'shower'; }
        else if (roll < 0.64) { slotReels = ['⭐', '⭐', '⭐']; slotResult = 'orb'; }
        else if (roll < 0.68) { slotReels = ['💎', '💎', '💎']; slotResult = 'jp'; }
        else if (roll < 0.72) { slotReels = ['🔔', '🔔', '🔔']; slotResult = 'fever'; }
        else if (roll < 0.74) { slotReels = ['🪙', '🪙', '🪙']; slotResult = 'chain'; }
        else { slotReels = [syms[Math.floor(rand(0, 5))], syms[Math.floor(rand(0, 5))], syms[Math.floor(rand(0, 5))]]; slotResult = 'miss'; }
        cabinetCue('checker', 'pokerFlip');
      }
      if (coins.length < 52) { // attendant tops up the back rows
        for (let i = 0; i < 12; i++) { const c = { x: 52 + i * 24 + rand(-3, 3), y: 140 + rand(-3, 3), vx: 0, vy: 0, r: rand(11, 12.5), kind: 'medal', spin: 0 }; coins.push(c); upperTray.id(c); }
      }
    };

    const stepSmart = (dt) => {
      for (let i = 0; i < sbGate.length; i++) if (sbGate[i] > 0) sbGate[i] = Math.max(0, sbGate[i] - dt);
      let struck = false;
      const quiet = quietCabinet();
      for (const token of sbTray) {
        if (token.done) continue;
        if (quiet) { token.done = true; token.y = token.floor; continue; }
        token.delay -= dt;
        if (token.delay > 0) continue;
        token.v += 980 * dt;
        token.y += token.v * dt;
        if (token.y >= token.floor) {
          token.y = token.floor;
          if (token.v > 100 && !struck) {
            core.sfx.tone?.(730 + token.x, .046, 'triangle', .055, 350);
            struck = true;
          }
          token.v *= -.32;
          token.done = Math.abs(token.v) < 24;
        }
      }
      for (let i = sbBalls.length - 1; i >= 0; i--) {
        const b = sbBalls[i];
        b.vy += 760 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < 24) { b.x = 24; b.vx = Math.abs(b.vx) * 0.65; }
        if (b.x > 336) { b.x = 336; b.vx = -Math.abs(b.vx) * 0.65; }
        for (const p of sbPins) {
          const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
          if (d > 0.01 && d < 13) {
            b.x = p.x + dx / d * 13; b.y = p.y + dy / d * 13;
            const vn = b.vx * dx / d + b.vy * dy / d;
            if (vn < 0) { b.vx -= 1.55 * vn * dx / d; b.vy -= 1.55 * vn * dy / d; }
            if (core.sfx.nailClink && Math.random() < 0.25) core.sfx.nailClink();
          }
        }
        if (b.y > 278) {
          const idx = clamp(Math.floor((b.x - 24) / 44.6), 0, 6);
          const pts = sbPockets[idx];
          sbScore += pts;
          smartPrize(idx);
          msg = `🎯 ${pts}点ポケット！ 合計${sbScore}点（残り${sbLeft}球）`;
          sbBalls.splice(i, 1);
          if (sbLeft <= 0 && sbBalls.length === 0 && sbActive) {
            sbActive = false;
            const prize = Math.floor(sbScore / 12);
            gainMedals(prize, `🏁 スマートボール終了 ${sbScore}点 → +${prize}メダル！`);
            rpg.addDiary(`スマートボール ${sbScore}点 (+${prize}メダル)`);
            render();
          }
        }
      }
    };

    const stepRhythm = (now) => {
      if (!rhPlaying) return;
      const t = (now - rhStart) / 1000;
      for (const n of rhNotes) {
        if (!n.hit && t - n.t > 0.22) { n.hit = -1; rhCombo = 0; rhJudge = 'MISS'; rhJudgeT = now; }
      }
      if (t > RH_LEN) {
        rhPlaying = false;
        const prize = Math.floor(rhScore / 350);
        gainMedals(prize, `🎵 演奏終了！ SCORE ${rhScore.toLocaleString()} / MAX ${rhMaxCombo}コンボ → +${prize}メダル`);
        rpg.addDiary(`音ゲー SCORE ${rhScore} (+${prize}メダル)`);
        render();
      }
    };
    const hitLane = (lane) => {
      if (!rhPlaying) return;
      const now = performance.now();
      const t = (now - rhStart) / 1000;
      rhHitFx[lane] = now;
      let best = null, bestD = 1e9;
      for (const n of rhNotes) {
        if (n.lane === lane && !n.hit) {
          const d = Math.abs(n.t - t);
          if (d < bestD) { bestD = d; best = n; }
        }
      }
      const freq = [523.25, 659.25, 783.99, 1046.5][lane];
      if (core.sfx.tone) core.sfx.tone(freq, 0.14, 'triangle', 0.3);
      if (best && bestD <= 0.22) {
        best.hit = 1;
        const judge = bestD <= 0.07 ? 'PERFECT' : bestD <= 0.14 ? 'GREAT' : 'GOOD';
        rhCombo += 1; rhMaxCombo = Math.max(rhMaxCombo, rhCombo);
        rhScore += (judge === 'PERFECT' ? 300 : judge === 'GREAT' ? 200 : 100) + Math.min(100, rhCombo * 2);
        rhJudge = judge; rhJudgeT = now;
      }
    };

    const stepCrane = (dt) => {
      if (craneState === 'drop') {
        craneY += 150 * dt;
        if (craneY >= 238) {
          craneState = 'lift';
          const near = plush.filter(p => !p.got).sort((a, b) => Math.abs(a.x - craneX) - Math.abs(b.x - craneX))[0];
          if (near && Math.abs(near.x - craneX) < 26 && Math.random() < 0.7) {
            cranePrize = near; craneMsg = '🎉 つかんだ！そのまま運べ…';
          } else craneMsg = '💨 空振り…位置を合わせて再挑戦';
        }
      } else if (craneState === 'lift') {
        craneY -= 120 * dt;
        if (cranePrize) { cranePrize.x = craneX; cranePrize.y = craneY + 26; }
        if (craneY <= 46) {
          if (cranePrize) {
            cranePrize.got = true;
            craneMsg = `🧸 ${cranePrize.ico} GET！景品交換 +25メダル`;
            gainMedals(25, craneMsg);
            cranePrize = null;
          }
          msg = craneMsg;
          craneState = 'move';
          render();
        }
      }
    };

    // A visit owns one ball. Resolve the whole route at launch, independently of frame rate.
    const decks = [
      { name: '山麓', holes: 3, rate: .2 },
      { name: '溶岩洞', holes: 4, rate: .7 },
      { name: '火口', holes: 4, rate: 2 },
      { name: 'JP チャンス', holes: 3, rate: 6 },
      { name: '紅蓮 JP', holes: 3, rate: 18 },
      { name: '白金 JP', holes: 3, rate: 54 },
      { name: '頂上決戦', holes: 3, rate: 100 }
    ];
    const turn = Math.PI * 2;
    const peak = { bet: 10, stage: 0, route: [], angle: 0, elapsed: 0, moving: false, paid: 0 };
    function launchPeak() {
      if (peak.moving || !spendMedals(peak.bet)) return;
      peak.route = [];
      peak.stage = 0;
      peak.elapsed = 0;
      peak.moving = true;
      peak.paid = 0;
      let from = peak.angle % turn;
      for (const deck of decks) {
        // Random release phase plus rotation at firing determines the pocket under the ball.
        const phase = from / turn + Math.random();
        const pocket = Math.floor((phase % 1) * deck.holes);
        const to = turn * (2 - pocket / deck.holes);
        peak.route.push({ from, to, pocket });
        if (pocket !== 0) break;
        from = 0;
      }
      msg = '金のUPで次の段へ。青い穴で表示枚数を獲得。';
      core.persist(true);
      cabinetCue('drop', 'cashCount');
      render();
    }
    function settlePeak() {
      if (!peak.moving) return;
      peak.moving = false;
      peak.stage = peak.route.length - 1;
      const last = peak.route[peak.stage];
      peak.angle = last.to;
      const rate = last.pocket === 0 ? 300 : decks[peak.stage].rate;
      peak.paid = Math.floor(peak.bet * rate);
      const title = rate === 300 ? '大噴火 JP' : decks[peak.stage].name;
      msg = `${title}　獲得 ${peak.paid}枚（差引 ${peak.paid - peak.bet}枚）`;
      gainMedals(peak.paid);
      if (!closed) {
        cabinetCue(rate >= 18 ? 'jackpot' : 'collect', 'cashCount');
        render();
      }
    }
    function stepPeak(dt) {
      if (!peak.moving) {
        if (!peak.route.length && !quietCabinet()) peak.angle = (peak.angle + dt * .65) % turn;
        return;
      }
      peak.elapsed += dt;
      const duration = quietCabinet() ? .55 : 2.25;
      const travel = Math.min(1, peak.elapsed / (duration * .78));
      const { from, to } = peak.route[peak.stage];
      peak.angle = from + (to - from) * (quietCabinet() ? 1 : 1 - (1 - travel) ** 2);
      if (peak.elapsed < duration) return;
      if (peak.stage + 1 === peak.route.length) return settlePeak();
      peak.stage++;
      peak.elapsed = 0;
      peak.angle = 0;
      msg = `UP！ ${decks[peak.stage].name}へ　${peak.stage >= 3 ? '最低 ' + peak.bet * decks[peak.stage].rate + '枚確定' : '次の金の穴を狙え'}`;
      cabinetCue('checker', 'pokerFlip');
    }

    function drawPeak(ctx) {
      const deck = decks[peak.stage];
      const finished = !peak.moving && peak.route.length > 0;
      const gold = '#ffdf94';
      const oval = (x, y, w, h, fill, edge) => {
        ctx.beginPath();
        ctx.ellipse(x, y, w, h, 0, 0, turn);
        ctx.fillStyle = fill;
        ctx.fill();
        if (edge) {
          ctx.strokeStyle = edge;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      };
      const label = (value, x, y, size, color = gold) => {
        ctx.font = `bold ${size}px sans-serif`;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(value, x, y);
      };
      ctx.save();
      bgGrad(ctx, '#100e1a', '#4c2019');
      const brass = ctx.createLinearGradient(12, 0, 348, 0);
      ['#603418','#f7c36d','#885025','#ffedb8','#b57837','#50271e'].forEach((c,i) => brass.addColorStop(i/5,c));
      const bed = ctx.createRadialGradient(180, 137, 8, 180, 150, 158);
      bed.addColorStop(0, '#ffba41');
      bed.addColorStop(.36, '#992e16');
      bed.addColorStop(.72, '#35151b');
      bed.addColorStop(1, '#120f17');
      label('噴 火 峰', 51, 21, 16);
      label(deck.name, 180, 21, 16, '#fff6e2');
      label('最大 ×300', 306, 21, 13);
      for (let i = 0; i < decks.length; i++) {
        const x = 42 + i * 46;
        ctx.fillStyle = i <= peak.stage ? '#ebac52' : '#46363a';
        ctx.fillRect(x - 20, 39, 40, 4);
        label(['1段','2段','3段','JP','紅蓮','白金','頂上'][i], x, 54, 10, i === peak.stage ? 'white' : '#e6b990');
      }
      ctx.save();
      ctx.translate(0, 16);
      ctx.scale(1, .94);
      oval(180, 165, 173, 97, brass, '#ffda8f');
      oval(180, 151, 171, 94, '#261827', gold);
      oval(180, 150, 164, 89, bed, brass);
      for (let i = 0; i < 48; i++) {
        const a = peak.angle + turn * i / 48;
        oval(180 + Math.sin(a) * 167, 150 + Math.cos(a) * 91, 1.7, 1.4, i % 3 ? '#cc843f' : '#fff6d2');
      }
      for (let i = 0; i < deck.holes; i++) {
        const a = peak.angle + turn * i / deck.holes;
        const x = 180 + Math.sin(a) * 114, y = 150 + Math.cos(a) * 60;
        const color = i ? '#87cdda' : '#ffe982';
        oval(x, y + 3, 39, 22, '#090811');
        oval(x, y, 38, 21, i ? '#305563' : '#c27720', color);
        oval(x, y, 33, 17, '#100f18', '#090508');
        const amount = Math.floor(peak.bet * deck.rate);
        label(i ? (amount ? amount + '枚' : 'OUT') : peak.stage === 6 ? '×300' : 'UP', x, y, 14, color);
      }
      oval(180, 150, 54, 31, brass);
      oval(180, 147, 50, 28, '#261319');
      label(finished ? '+' + peak.paid : '1 / ' + deck.holes, 180, 147, 20, '#fff4cc');
      const progress = peak.moving ? Math.min(1, peak.elapsed / 1.755) : 0;
      const orbit = quietCabinet() ? 0 : -turn * (1 - (1 - progress) ** 2);
      const x = 180 + Math.sin(orbit) * 114;
      const y = 150 + Math.cos(orbit) * 60;
      if (!finished) {
        const lift = quietCabinet() ? 0 : Math.abs(Math.sin(progress * Math.PI * 5)) * 32 * (1 - progress);
        const cy = peak.moving ? y - lift + 42 * (1 - progress) ** 8 : 250;
        oval(x, cy + 8 + lift, 12, 5, '#0009');
        const steel = ctx.createRadialGradient(x - 4, cy - 6, .6, x, cy, 12);
        ['#fff','#d6f9ff','#5181a2','#1c293f','#e0f9ff'].forEach((c,i) => steel.addColorStop(i/4,c));
        oval(x, cy, 12, 12, steel);
      }
      ctx.restore();
      if (finished) {
        const jackpot = peak.paid === peak.bet * 300;
        label(jackpot ? '大噴火 JP' : '獲得', 180, 177, 11);
        oval(180, 234, 5, 5, '#fffcde', '#deac54');
      }
      label('BET  ' + peak.bet, 58, 279, 15);
      label(finished ? '獲得  ' + peak.paid + ' 枚' : '最高  ' + peak.bet * 300 + ' 枚', 267, 279, 15);
      ctx.restore();
    }

    // Original, dry impact samples. The brighter rail and lower, hollow
    // mallet are built once per AudioContext, offline and without gameplay RNG.
    let airAudioContext, airAudioSamples, airVoice, airAudioAfter = -Infinity;
    const stopAirAudio = () => {
      if (!airVoice) return;
      const { source, level } = airVoice;
      airVoice = null;
      source.onended = null;
      source.stop();
      source.disconnect();
      level.disconnect();
    };
    const makeAirImpact = (ctx, hard) => {
      const rate = ctx.sampleRate, end = hard ? .058 : .036;
      const buffer = ctx.createBuffer(1, Math.ceil(rate * end), rate);
      const pcm = buffer.getChannelData(0);
      let seed = 0x781346a5, previous = 0;
      for (let i = 0; i < pcm.length; i++) {
        const t = i / rate, phase = t * 2 * Math.PI;
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const noise = seed / 2147483648 - 1;
        const tick = (noise - previous * .78) * (hard ? .11 : .085) * Math.exp(-t / .0011);
        previous = noise;
        const body = hard
          ? (.31 * Math.sin(phase * 510) + .16 * Math.sin(phase * 865)) * Math.exp(-t / .012)
            + .11 * Math.sin(phase * 1660) * Math.exp(-t / .0044)
          : (.17 * Math.sin(phase * 1590) + .11 * Math.sin(phase * 2360)) * Math.exp(-t / .0053)
            + .065 * Math.sin(phase * 790) * Math.exp(-t / .012);
        pcm[i] = (tick + body) * Math.min(1, t / .00043, Math.max(0, (end - t) / .006));
      }
      return buffer;
    };
    const playAirImpact = (hard, impulse) => {
      const audio = core.sfx, ctx = audio.ctx;
      if (closed || !ctx || window.document?.hidden || !audio.canPlay() || airVoice || impulse < 20) return;
      const now = ctx.currentTime;
      if (ctx !== airAudioContext) {
        airAudioContext = ctx;
        airAudioSamples = [];
        airAudioAfter = -Infinity;
      }
      if (now < airAudioAfter) return;
      const index = Number(hard);
      const buffer = airAudioSamples[index] ??= makeAirImpact(ctx, hard);
      const source = ctx.createBufferSource(), level = ctx.createGain();
      source.buffer = buffer;
      level.gain.value = (hard ? .24 : .185) * (.55 + .45 * clamp(impulse / 310, 0, 1));
      source.connect(level);
      level.connect(audio.compressor);
      const voice = { source, level };
      airVoice = voice;
      source.onended = () => {
        if (airVoice === voice) airVoice = null;
        source.disconnect();
        level.disconnect();
      };
      source.start();
      airAudioAfter = now + .070;
    };
    const stopHiddenAirAudio = () => { if (window.document?.hidden) stopAirAudio(); };

    // The free drill observes real puck returns on the match rink; no second solver.
    const finishAirDrill = (reason) => {
      if (!ahActive || !ah.drill) return;
      const d = ah.drill;
      ahActive = false;
      ah.over = true;
      stopAirAudio();
      msg = reason + '　返球 ' + d.returns + '/3本。練習は何度でも無料です。';
      render();
    };
    const stepAir = (dt) => {
      if (!ah || !ahActive || ah.over || tab !== 'air') return;
      const drill = ah.drill;
      if (drill && (drill.left -= dt) <= 0) { finishAirDrill('練習終了'); return; }
      if (ah.pause > 0) {
        ah.pause -= dt;
        return;
      }
      const p = ah.puck;
      let malletImpact = 0, railImpact = 0;
      const move = (pad, target, speed) => {
        const dx = target.x - pad.x, dy = target.y - pad.y;
        const fraction = Math.min(1, speed * dt / Math.max(.01, Math.hypot(dx, dy)));
        pad.x += dx * fraction;
        pad.y += dy * fraction;
      };
      move(ah.me, ah.target, 650);
      move(ah.cpu, { x: clamp(p.x, 48, 312), y: p.vy < 0 ? 58 : 40 }, 132);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const hit = (pad, dir) => {
        const dx = p.x - pad.x, dy = p.y - pad.y;
        if (Math.hypot(dx, dy) >= 32 || p.vy * dir >= 0 || dy * dir < -4) return;
        malletImpact = Math.max(malletImpact, Math.abs(p.vy));
        const angle = clamp(dx / 32, -.88, .88);
        const speed = clamp(Math.hypot(p.vx, p.vy) * 1.06, 215, 435);
        p.vx = speed * angle;
        p.vy = dir * speed * Math.sqrt(1 - angle * angle);
        p.y = pad.y + dir * Math.sqrt(32 ** 2 - dx ** 2);
        return true;
      };
      if (hit(ah.me, -1) && drill) drill.returning = true;
      hit(ah.cpu, 1);
      if (drill && drill.returning && p.vy < 0 && p.y <= H / 2) {
        drill.returning = false;
        drill.returns++;
        if (drill.returns === 3) { finishAirDrill('3本達成！'); return; }
        msg = '返球 ' + drill.returns + '/3本。青のパドルからの戻りを待とう。';
        render();
      }
      if (p.x < 35 || p.x > 325) {
        railImpact = Math.abs(p.vx);
        p.x = clamp(p.x, 35, 325);
        p.vx *= -1;
      }
      if (p.y < 23 || p.y > 277) {
        const top = p.y < 23;
        p.y = top ? 23 : 277;
        if (p.x <= 140 || p.x >= 220) {
          playAirImpact(malletImpact >= 20, Math.max(malletImpact, Math.abs(p.vy), railImpact));
          p.vy *= -1;
          return;
        }
        if (drill) {
          if (!top) { finishAirDrill('自陣ゴール'); return; }
          // A clean shot past the CPU still counts. Serve again without match RNG.
          drill.returning = false;
          ah.pause = .65; p.x = drill.returns % 2 ? 230 : 130; p.y = H / 2;
          p.vx = drill.returns % 2 ? 28 : -28; p.vy = 150;
          msg = 'ナイスゴール！　返球 ' + drill.returns + '/3本。次のサーブ。';
          render();
          return;
        }
        if (top) ah.my++;
        else ah.cpuScore++;
        msg = `${top ? 'ゴール！' : '失点'}　あなた ${ah.my} − ${ah.cpuScore} CPU`;
        if (ah.my < 5 && ah.cpuScore < 5) {
          ah.pause = .85;
          p.x = 180;
          p.y = 150;
          p.vx = rand(-95, 95);
          p.vy = top ? -165 : 165;
        }
        render();
      }
      if (malletImpact >= 20 || railImpact >= 20) {
        playAirImpact(malletImpact >= 20, malletImpact >= 20 ? malletImpact : railImpact);
      }
      if (ah.my >= 5 || ah.cpuScore >= 5) {
        ah.over = true; ahActive = false;
        const prize = ah.my >= 5 ? 45 : 10;
        const result = ah.my >= 5 ? '🏆 エアホッケー勝利！' : '🏒 敗北…参加賞';
        gainMedals(prize, `${result} ${ah.my} - ${ah.cpuScore} / +${prize}メダル`);
        render();
      }
    };

    /* ================= drawing ================= */
    const setupCanvas = (body) => {
      const cvs = body.querySelector('#centerCanvas');
      if (!cvs) return null;
      const dpr = tab === 'medal' ? 2 : Math.min(window.devicePixelRatio || 1, 2);
      if (cvs.width !== W * dpr) { cvs.width = W * dpr; cvs.height = H * dpr; }
      const ctx = cvs.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { cvs, ctx };
    };
    const bgGrad = (ctx, top, bot) => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, top); g.addColorStop(1, bot);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    };
    // Procedural orthographic medal meshes, cached as small sprites. Angle
    // selects a real face/edge ratio; the milled edge keeps its thickness at
    // ninety degrees instead of compressing the entire sprite into a line.
    const chips = new Map();
    const chipFaceRadii = [3.2, 13, 22, 28, 34, 39];
    const chipEdges = chipFaceRadii.map(ry => Math.round(6.6 * Math.sqrt(1 - (ry / 40) ** 2) + 1.45));
    const chipImage = (coin, facet, angle = 2, shadow = false) => {
      const material = coin.kind === 'red10' ? 2 : coin.silver ? 1 : 0;
      const key = ((angle * 8 + facet) * 3 + material) * 2 + Number(shadow);
      if (chips.has(key)) return chips.get(key);
      const image = document.createElement('canvas');
      image.width = 96; image.height = 84;
      const pen = image.getContext('2d', { alpha: true });
      const metal = [[176, 132, 72], [163, 171, 176], [155, 50, 33]][material];
      const [rim, bevel, floor] = [
        ['#d9a85e', '#ffe3ae', '#4f321c'],
        ['#bdc6ce', '#f8faf7', '#313b43'],
        ['#d97955', '#ffe0ba', '#492320']
      ][material];
      const rx = 40, ry = chipFaceRadii[angle];
      const edge = chipEdges[angle];
      const cy = 36 - edge * .5;
      pen.translate(48, cy);
      const oval = (y, scale, fill) => {
        pen.beginPath(); pen.ellipse(0, y, rx * scale, ry * scale, 0, 0, Math.PI * 2);
        pen.fillStyle = fill; pen.fill();
      };
      const steel = pen.createLinearGradient(-rx, -4, rx, 4);
      for (const [at, col] of [[0, floor],[.13, rim],[.29, bevel],[.43, rim],[.65, floor],[.82, rim],[1, floor]]) {
        steel.addColorStop(at, col);
      }
      if (shadow) {
        pen.beginPath(); pen.ellipse(3.5, edge + 6, rx * .95, ry * .69, 0, 0, Math.PI * 2);
        pen.fillStyle = '#0f090866'; pen.fill();
      }
      oval(edge, 1, floor);
      for (let height = edge; height >= 0; height--) oval(height, .997, steel);
      // Tangential ridges are visible on the near half of the cylinder.
      pen.lineWidth = 1;
      for (let i = 1; i < 42; i++) {
        const a = i * Math.PI / 42;
        const x = Math.cos(a) * (rx - .6), y = Math.sin(a) * ry;
        const glint = (i + facet * 2) % 7 < 2;
        pen.strokeStyle = glint ? '#fff4d881' : '#170e0c80';
        pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x, y + edge * .82); pen.stroke();
      }
      oval(0, 1, bevel);
      oval(0, .967, floor);
      oval(0, .935, rim);

      // The reflection rolls across lathe marks on an unlettered solid face.
      // Generate only at a cache miss; no gameplay randomness or per-frame image reads.
      const face = document.createElement('canvas');
      face.width = face.height = 80;
      const brush = face.getContext('2d');
      const layer = brush.createImageData(80, 80);
      const theta = Math.PI * facet / 4;
      const cx = Math.cos(theta), sx = Math.sin(theta);
      for (let v = 0; v < 80; v++) for (let u = 0; u < 80; u++) {
        const x = (u - 39.5) / 39.5, y = (v - 39.5) / 39.5;
        const radius = Math.hypot(x, y);
        if (radius > 1) continue;
        const strip = cx * x + sx * y;
        const sweep = .57 * Math.exp(-((strip + .28) ** 2) / .052) +
          .21 * Math.exp(-((strip - .42) ** 2) / .082);
        const wear = (Math.imul(u + 1, 73417) ^ Math.imul(v + 1, 113147)) & 31;
        const turned = Math.cos(radius * 163 + wear * .025) * .034;
        const stamping = radius > .895 ? -.19 : radius > .865 ? .21 : radius > .84 ? -.13 : 0;
        const coloredInsert = material === 2 && radius < .76 ? -.12 : 0;
        const ambient = .62 - y * .17 + turned + stamping + coloredInsert;
        const index = (v * 80 + u) * 4;
        for (let c = 0; c < 3; c++) {
          const tint = material === 2 && radius < .76 ? [246, 160, 112][c] : 244;
          layer.data[index + c] = metal[c] * ambient + tint * sweep + wear * .31;
        }
        layer.data[index + 3] = Math.min(255, (1 - radius) * 6200);
      }
      brush.putImageData(layer, 0, 0);
      pen.drawImage(face, -rx * .921, -ry * .921, rx * 1.842, ry * 1.842);
      chips.set(key, image);
      return image;
    };
    const ballPaint = {
      ball: ['#ffa8cb', '#a80c57', '?'], orb: ['#7cecff', '#07549d', '灯'],
      jp: ['#ff9367', '#bf1829', 'JP'], fever: ['#e7a2ff', '#6917ba', '×2'],
      chain: ['#ffeb69', '#be5e00', '連']
    };
    const reelPaint = {
      '🍒': ['雨', '#9e3654'], '⭐': ['灯', '#0a5472'], '💎': ['JP', '#a11829'],
      '🔔': ['×2', '#6b279e'], '🪙': ['連', '#84400f']
    };
    const reelKeys = Object.keys(reelPaint);
    const drawMedal = (ctx) => {
      const now = performance.now(), quiet = quietCabinet();
      const spinning = now < slotSpinUntil;
      const scene = show && now < show.until ? show : null;
      const fever = now < feverUntil;
      const gold = '#ffe09b', mint = '#8dfff1', pale = '#fff7e3', navy = '#211712';
      const gradient = (top, bottom, ...colors) => {
        const g = ctx.createLinearGradient(0, top, 0, bottom);
        colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
        return g;
      };
      const panel = (x, y, w, h, radius, fill, edge) => {
        ctx.beginPath(); ctx.roundRect(x, y, w, h, radius);
        ctx.fillStyle = fill; ctx.fill();
        if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.stroke(); }
      };
      const stroke = (x, y, x2, y2, color, width = 1) => {
        ctx.strokeStyle = color; ctx.lineWidth = width;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
      };
      const disc = (x, y, r, color) => {
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      };
      const type = (text, x, y, size, color, max = 330) => {
        ctx.fillStyle = color; ctx.font = '900 ' + size + 'px sans-serif';
        ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        ctx.fillText(text, x, y, max);
      };
      const deck = (left, right, back, front, color) => {
        const a = project(left, back), b = project(right, back);
        const c = project(right, front), d = project(left, front);
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
      };
      ctx.save();
      // A fixed bed and a single rigid steel carriage. Both share the
      // actual deck's projection; the meter uses the fixed physical plane.
      bgGrad(ctx, '#111c22', '#152229');
      deck(26, 334, 56, 292, gradient(76, 263, '#283b41', '#56635e', '#444c47', '#303734'));
      for (let y = 114; y < 292; y += 9) deck(26, 334, y, y + .43, '#e5f4da0c');
      for (const side of [1, -1]) {
        ctx.save(); ctx.translate(180, 0); ctx.scale(side, 1);
        stroke(115, 73, 168, 264, '#0d1419', 18);
        stroke(115, 73, 168, 264, '#6c6d63', 14);
        stroke(115, 73, 168, 264, gradient(73, 264, '#a5b4b2', '#425559', '#648083', '#414f4f'), 11);
        stroke(110, 73, 163, 264, '#d2dfd5', 1.1);
        stroke(117, 73, 170, 264, '#212d2d', 1.6);
        for (let i = 0; i < 4; i++) {
          const x = 119 + i * 13, y = 86 + i * 47;
          disc(x, y, 2.4, '#293735');
          disc(x - .4, y - .55, 1.35, '#a6bcb9');
          stroke(x - .9, y + .4, x + .8, y - .7, '#44545a', .65);
        }
        ctx.restore();
      }
      // Front cross-member tracks the existing collision edge exactly:
      // same old sinusoid, no approximation or independent moving layer.
      const front = 104 + Math.sin(pusherT * 2.4) * 17;
      const left = project(28, front), right = project(332, front);
      deck(28, 332, front, front + 17, gradient(left.y, left.y + 14, '#080f14ad', '#080f1400'));
      ctx.save(); ctx.translate(0, -9.6);
      deck(28, 332, 56, front, gradient(76, left.y, '#36464a', '#7a8a86', '#a7b7b0', '#677d81'));
      for (let i = 0; i < 4; i++) {
        const depth = front - 4 - i * 5;
        deck(30, 330, depth, depth + .51, i === 0 ? '#cfdfd785' : '#e0efe63b');
      }
      panel(left.x, left.y - 2, right.x - left.x, 9, 2, gradient(left.y - 2, left.y + 7,
        '#eaeee1', '#9cafa9', '#566e76', '#273638', '#16262c'));
      stroke(left.x + 2, left.y + .1, right.x - 2, left.y + .1, '#e5f5ef', .75);
      stroke(left.x + 2, left.y + 6, right.x - 2, left.y + 6, '#61777a', .7);
      for (const x of [left.x + 11, right.x - 11]) {
        disc(x, left.y + 3.4, 2.6, '#293b42'); disc(x - .4, left.y + 2.9, 1.65, '#bcc7bc');
        stroke(x - 1, left.y + 4.2, x + 1, left.y + 2.6, '#46595a', .8);
      }
      ctx.restore();
      // The physical .065-world bevel uses the same projection as its
      // actual collision plane, not a separate moving decorative strip.
      const bevelEnd=front+.065/upperTray.geometry.SZ,bl=project(28,bevelEnd),br=project(332,bevelEnd),topY=left.y-9.6,bottomY=bl.y-(.30-1.2*.065)*32;
      ctx.fillStyle=gradient(topY,bottomY,'#c7d0c7','#95a6a3','#485c64');ctx.beginPath();ctx.moveTo(left.x,topY);ctx.lineTo(right.x,topY);ctx.lineTo(br.x,bottomY);ctx.lineTo(bl.x,bottomY);ctx.closePath();ctx.fill();
      stroke(left.x,topY,right.x,topY,'#edf5eb',.65);stroke(bl.x,bottomY,br.x,bottomY,'#405159',.75);
      // Both meters use the exact world apertures used by witnessChecker.
      deck(26, 84, 237, 292, '#682a3373'); deck(276, 334, 237, 292, '#682a3373');
      for (const port of checkerPorts) {
        const a = project(port.x - port.half, checkerY), b = project(port.x + port.half, checkerY);
        const lit = now - checkerLight[port.side] < 430;
        const w = b.x - a.x;
        panel(a.x - 1, a.y - 5, w + 2, 10, 3, gradient(a.y - 5, a.y + 5, '#79a3a1', '#213a40', '#b1c8b7'), '#c7eee0');
        const innerDepth=checkerMouthHalfDepth*(187/236);panel(a.x + 1, a.y - innerDepth, w - 2, innerDepth*2, 2, lit ? '#5bedce' : '#071f2c', lit ? '#e4fff2' : '#48857e');
      }
      const chute = project(dropX, 60);
      const aim = project(dropX, checkerY);
      stroke(chute.x, chute.y, aim.x, aim.y, '#ffe7a35c', 5);
      stroke(chute.x, chute.y, aim.x, aim.y, '#ffffd6', 1);
      panel(chute.x - 13, 67, 26, 8, 3, '#080f1e', gold);
      type('▼', chute.x, 79, 12, gold);
      const sorted = [...coins].sort((a,b)=>a.y-b.y);
      // Read-only real support order: a cap always paints over its actual
      // supporting same-ID medal. Existing lower ordering is unchanged.
      if (upperTray.count()) {
        const byId=new Map,seen=new Set,visiting=new Set,arr=[];
        for(const c of sorted){const id=upperTray.ownerId?.(c);if(id!==undefined)byId.set(id,c);}
        const visit=c=>{if(seen.has(c)||visiting.has(c))return;visiting.add(c);const base=byId.get(upperTray.view(c)?.supportId);if(base)visit(base);visiting.delete(c);seen.add(c);arr.push(c);};
        for(const c of sorted)visit(c);sorted.splice(0,sorted.length,...arr);
      }
      for (const c of sorted) {
        const p = project(c.x, c.y);
        const radius = c.r * p.scale;
        const upper = upperTray.view(c);
        const progress = upper ? 1 : !quiet && c.launched ? clamp((now - c.launched) / 165, 0, 1) : 1;
        const x = p.x, y = upper ? p.y - upper.height * 32 : 76 + (p.y - 76) * progress;
        const ball = ballPaint[c.kind];
        if (!ball) {
          const facet = quiet ? 0 : Math.round(c.spin * 4 / Math.PI) & 7;
          // Once landed, a disk's face is the very same projected footprint
          // that the deck solver uses. Prevent visually disconnected disks
          // when their true radii touch/overlap. Only the display is changed.
          const deckRy = upper ? upper.r / upperTray.geometry.SZ * 187 / 236 : c.r * 187 / 236;
          const restingAngle = deckRy / radius > .91 ? 5 : 4;
          let tilt, height, top;
          // The vast majority of medals have settled. Skip air-angle trig,
          // blend arithmetic and repeated edge geometry for those objects.
          if (progress === 1) {
            tilt = upper && !quiet && upper.angle > 0 ? clamp(Math.round(restingAngle + upper.angle * 6), restingAngle, 5) : restingAngle;
            height = 84 * deckRy / chipFaceRadii[tilt];
            top = (36 + chipEdges[tilt] * .5) / 84 * height;
          } else {
            const settle = clamp((progress - .60) / .40, 0, 1);
            const airAngle = 2 * progress + (1 - progress) * (.5 + 3 * Math.abs(Math.cos(progress * 5)));
            tilt = Math.round(airAngle * (1 - settle) + restingAngle * settle);
            const ry = chipFaceRadii[tilt];
            height = radius * 2.05 * (1 - settle) + 84 * deckRy / ry * settle;
            top = radius * .90 * (1 - settle) + (36 + chipEdges[tilt] * .5) / 84 * height * settle;
          }
          const touch = !quiet && progress === 1 && medalRock.get(c);
          const age = touch ? (now - touch.at) / 245 : 1;
          if (age >= 0 && age < 1) {
            // The lower rim remains over the contact point while the far rim rides
            // up briefly. Overlap order still follows the real projected pile.
            const rock = Math.sin(Math.PI * age) * (1 - age * .62) * touch.amount;
            ctx.save();
            ctx.translate(x, y - radius * .28 * rock);
            ctx.rotate(touch.side * rock * .22);
            ctx.scale(1, 1 + rock * .50);
            ctx.drawImage(chipImage(c, facet, tilt, true),
              -radius * 1.20, -top, radius * 2.40, height);
            ctx.restore();
          } else ctx.drawImage(chipImage(c, facet, tilt, progress > .82),
            x - radius * 1.20, y - top, radius * 2.40, height);
          continue;
        }
        const [light, shade, glyph] = ball;
        ctx.fillStyle = '#0008'; ctx.beginPath(); ctx.ellipse(x + 1, y + 4, radius, radius * .44, 0, 0, 6.29); ctx.fill();
        const cy = y - radius * .48;
        const glass = ctx.createRadialGradient(x - radius * .38, cy - radius * .55, 0, x, cy, radius);
        glass.addColorStop(0, '#fff'); glass.addColorStop(.3, light); glass.addColorStop(.8, shade); glass.addColorStop(1, '#281730');
        disc(x, cy, radius, glass);
        disc(x - radius * .4, cy - radius * .53, radius * .15, '#fff');
        disc(x, cy + 1, radius * .61, '#07142cca');
        type(glyph, x, cy + 1, Math.max(9, radius * .8), pale, radius * 1.2);
      }
      // Local indicator lamps stay readable without covering the medals.
      for (const port of checkerPorts) {
        const p = project(port.x, checkerY), lit = now - checkerLight[port.side] < 430;
        panel(p.x - 19, p.y - 17, 38, 11, 3, lit ? mint : '#143135', lit ? '#defff4' : '#648c86');
        type(lit ? '受付' : 'CHECK', p.x, p.y - 11.5, 8.5, lit ? navy : pale, 34);
      }
      // One recessed opening, with the two non-paying edge channels.
      // Its top stays at the real y=292 lip and its margins are x=84/276.
      // No receiver tray or decorative, apparently collectible medals.
      const lipY = project(180, 292).y, edge = project(84, 292).x;
      panel(0, lipY, W, H - lipY, 0, gradient(lipY, H, '#202b2b', '#484338', '#1e251f'));
      panel(1, lipY + 1, W - 2, 18, 3, gradient(lipY + 1, lipY + 19, '#101518', '#080d10', '#152024'));
      for (const x of [1, W - edge]) {
        panel(x, lipY + 1, edge - 1, 17, 2, gradient(lipY + 1, lipY + 18, '#402329', '#1d1118', '#3e2129'));
      }
      if (!quiet && lastFalls.length) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, lipY + 1, W, 18);
        ctx.clip();
        for (const fall of lastFalls) {
          const seconds = (now - fall.start) / 1000;
          if (seconds < 0 || seconds > .32) continue;
          // Only already settled and detached pieces are echoed in this
          // narrow depth window, one per real record, with no 2nd payout.
          const depth = .10 * fall.vy * seconds + 140 * seconds ** 2;
          if (depth > 28) continue;
          const radius = fall.radius * (1 - depth / 53);
          const x = fall.x + clamp(fall.vx * seconds * .36, -4, 4);
          const ball = ballPaint[fall.kind];
          ctx.save();
          ctx.translate(x, lipY + depth - (ball ? radius * .30 : 2));
          ctx.globalAlpha = clamp(1 - Math.max(0, depth - 8) / 24, 0, 1);
          if (ball) {
            const glass = ctx.createRadialGradient(-3, -5, 0, 0, 0, radius);
            glass.addColorStop(0, '#fff'); glass.addColorStop(.28, ball[0]);
            glass.addColorStop(1, ball[1]);
            disc(0, 0, radius, glass);
          } else {
            const tilt = seconds * (9 + fall.vy / fall.radius * .42);
            ctx.rotate(Math.atan2(fall.vx, 100) * seconds * 2);
            const angle = Math.round(5 * Math.abs(Math.cos(tilt)));
            const facet = Math.round((fall.spin + tilt * .74) * 4 / Math.PI) & 7;
            ctx.drawImage(chipImage(fall, facet, angle),
              -radius * 1.17, -radius * .9, radius * 2.34, radius * 2.05);
          }
          ctx.restore();
        }
        ctx.restore();
      }
      stroke(1, lipY + .2, edge, lipY + .2, '#a96c64', 1.1);
      stroke(edge, lipY + .2, W - edge, lipY + .2, '#fae2aa', 1.35);
      stroke(W - edge, lipY + .2, W - 1, lipY + .2, '#a96c64', 1.1);
      for (const x of [edge, W - edge]) {
        stroke(x, lipY + 1, x, lipY + 18, '#564744', 2.35);
        stroke(x - .8, lipY + 2, x - .8, lipY + 17, '#b09a72', .55);
      }
      stroke(2, lipY + 19, W - 2, lipY + 19, '#847455', 1.1);
      panel(3, 284, W - 6, 13.5, 3, '#1b2423', '#7e765c');
      type('投入  ' + dropTotal, 78, 291, 10.5, pale, 70);
      type('獲得 +' + collected, 181, 291, 12, gold, 105);
      type('両端 ×' + sideFalls, 280, 291, 10.5, '#ffbbb0', 68);
      for (let i = lastFalls.length - 1; i >= 0; i--) {
        const f = lastFalls[i], age = (now - f.start) / 1050;
        if (age >= 1) { lastFalls.splice(i, 1); continue; }
        const width = 16 + f.label.length * 8;
        const x = clamp(f.x, width / 2 + 2, W - width / 2 - 2);
        const y = quiet ? 249 : 252 - age * 36;
        ctx.globalAlpha = quiet ? 1 : Math.min(1, (1 - age) * 3);
        panel(x - width / 2, y - 9, width, 18, 8, '#08111ef2', f.color);
        type(f.label, x, y, 12, f.color);
        ctx.globalAlpha = 1;
      }
      // Enamel marquee with a miniature sunset, ferry and harbour beacons.
      panel(1, 1, 358, 64, 9, gradient(0, 65, '#c48746', '#ffeaad', '#70401e', '#e2a657'));
      panel(4, 4, 352, 57, 7, gradient(4, 61, '#261312', '#48291e', '#190f0d'), navy);
      const horizon = (x, y, bright) => {
        disc(x, y - 5, 14, bright);
        for (let i = 0; i < 4; i++) stroke(x - 15, y - 6 + 3 * i, x + 15, y - 6 + 3 * i, '#78404c', .8);
        panel(x - 10, y - 4, 18, 5, 1, navy); panel(x - 6, y - 8, 9, 4, 1, navy);
        stroke(x + 4, y - 6, x + 4, y - 16, navy, 2);
        stroke(x + 4, y - 15, x + 9, y - 14, '#ffeeaa', 2);
        stroke(x - 14, y, x + 13, y, navy, 5); stroke(x - 11, y + 3, x + 10, y + 3, navy, 3);
        for (let i = 0; i < 4; i++) stroke(x - 16 + 3 * (i % 2), y + 6 + i * 3, x + 14 - 4 * (i % 3), y + 6 + i * 3, i ? '#36a2af' : gold, 1.4);
      };
      const lamps = (x, n, count, color, spacing) => {
        for (let i = 0; i < n; i++) {
          const px = x + (i - (n - 1) / 2) * spacing;
          disc(px, 48, 4.6, '#577082'); disc(px, 48, 3.7, i < count ? color : navy);
          if (i < count) disc(px - 1, 47, 1, pale);
        }
      };
      panel(8, 8, 85, 49, 5, '#270f22', '#ad7052');
      type('JP  ' + jpCount + ' / 7', 50, 18, 12, '#ffad98');
      type('プール ' + jpPool, 50, 33, 11, gold, 79);
      lamps(50, 7, jpCount, '#ff674a', 11);
      panel(267, 8, 85, 49, 5, '#2f1b14', '#917042');
      type('灯台 ' + orbCount + ' / 3', 309, 18, 12, mint);
      type(fever ? '金銀×2   ' + Math.ceil((feverUntil - now) / 1000) + '秒' : 'タワー点灯', 309, 33, 11, fever ? '#f7b9ff' : pale);
      lamps(309, 3, orbCount, mint, 16);
      if (scene) {
        const t = (now - scene.start) / (scene.until - scene.start);
        panel(97, 7, 166, 51, 6, '#07182d', scene.color);
        type(scene.title, 180, 24, 17, scene.color, 154);
        type(scene.detail, 180, 43, 11, pale, 152);
        if (!quiet && scene.priority > 1) {
          // A short harbour celebration confined to the outer rails.
          for (let i = 0; i < 32; i++) {
            const sign = i % 2 ? 1 : -1;
            const p = (t * 1.6 + i * .091) % 1;
            const x = 180 + sign * (123 + (i * 13) % 47 + 12 * Math.sin(p * 6.28));
            const y = 68 + p * 164;
            stroke(x, y, x + sign * 3, y + 4, i % 3 ? scene.color : pale, 2);
          }
        }
        if (scene.priority === 2) {
          for (const x of [22, 338]) {
            panel(x - 6, 99, 12, 42, 2, '#dd664a');
            for (let j = 0; j < 3; j++) panel(x - 6, 104 + j * 13, 12, 6, 0, pale);
            disc(x, 95, 8, mint); disc(x, 95, 4, pale);
          }
        } else if (scene.priority === 3) {
          horizon(27, 100, '#ff8f57'); horizon(333, 100, '#ff8f57');
        }
      } else {
        horizon(117, 37, '#ff9462');
        type(spinning ? 'ゲート抽選中' : '潮 鋼', 184, 16, 13, gold);
        for (let i = 0; i < 3; i++) {
          const x = 139 + i * 31;
          const key = spinning && !quiet ? reelKeys[(Math.floor(now / 144) + i * 2) % 5] : slotReels[i];
          const [symbol, color] = reelPaint[key];
          panel(x, 26, 28, 27, 4, gradient(26, 53, '#ceaa80', '#fff9de', '#fff5de', '#dbba8e'), '#e6ce98');
          type(spinning && quiet ? '·' : symbol, x + 14, 40, 15, color);
        }
        type('待ち', 248, 29, 9, mint);
        type(String(slotQueue), 248, 44, 13, pale, 27);
      }
      ctx.restore();
      const tally = bodyEl.querySelector('#gcTally');
      if (tally) {
        const text = `投入 ${dropTotal} 枚、獲得 ${collected} 枚、両端 ${sideFalls} 個。JP ${jpCount}/7、灯台 ${orbCount}/3。`;
        if (tally.textContent !== text) tally.textContent = text;
      }
    };
    const drawSmart = (ctx) => {
      const panel = (x,y,w,h,r,color) => {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
      };
      const fade = (top,bottom,...colors) => {
        const g = ctx.createLinearGradient(0,top,0,bottom);
        colors.forEach((c,i) => g.addColorStop(i/(colors.length-1),c));
        return g;
      };
      const pearl = (x,y,r,metal=false) => {
        const g = ctx.createRadialGradient(x-r*.35,y-r*.45,0,x,y,r);
        g.addColorStop(0,'white');
        g.addColorStop(.36,metal?'#ffdc78':'#fffcf3');
        g.addColorStop(.8,metal?'#a35318':'#b8bfbd');
        g.addColorStop(1,metal?'#49200d':'#475053');
        ctx.fillStyle = '#38170266';
        ctx.beginPath(); ctx.arc(x+1,y+2,r,0,7); ctx.fill();
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill();
      };
      const label = (text,x,y,size,color) => {
        ctx.fillStyle = color; ctx.textAlign = 'center';
        ctx.font = '900 '+size+'px serif'; ctx.fillText(text,x,y);
      };
      bgGrad(ctx,'#592415','#260e08');
      panel(5,3,350,294,14,fade(3,297,'#ffe1a0','#a75820','#ffe4a3','#834412'));
      panel(8,6,344,288,12,'#631912');
      panel(15,54,330,204,8,fade(54,258,'#bc7542','#f6ce89','#d38d50'));
      for (let i=0;i<96;i++) {
        const y = 58+i*2;
        ctx.strokeStyle = '#74301a16';
        ctx.beginPath(); ctx.moveTo(18,y);
        ctx.bezierCurveTo(90,y+Math.sin(i)*7,210,y-4,342,y); ctx.stroke();
      }
      label('尾 道 温 泉   ◆   玉 あ そ び',180,21,13,'#ffe6a7');
      panel(16,24,328,29,6,'#142a28');
      for (const t of sbTray) if (t.delay <= 0 || t.done) pearl(t.x,t.y,4.9);
      panel(18,25,324,6,3,'#ffffff18');
      for (const x of [17,343]) for (const y of [16,284]) pearl(x,y,4,true);
      for (const p of sbPins) pearl(p.x,p.y,4.4,true);
      const quiet = quietCabinet();
      sbPockets.forEach((pts,i) => {
        const x = 46 + i*44.6;
        const remaining = sbGate[i];
        const lit = remaining > 0;
        panel(x-20,257,40,23,5,lit?'#ffe591':pts===100?'#b82413':'#143939');
        label(String(pts),x,274,14,lit?'#652012':'#fff3ce');
        for (const sign of [-1,1]) {
          ctx.save(); ctx.translate(x+sign*18,257);
          ctx.rotate(sign*(lit && !quiet ? .68*Math.sin(remaining/.42*Math.PI) : -.32));
          panel(-2,-12,4,14,2,'#793513');
          panel(-1,-12,2,12,1,'#ffe59f');
          ctx.restore();
        }
      });
      label('残り '+sbLeft+' 球　　'+sbScore+' 点　　'+(sbActive ? '獲得予定 ' : '獲得 ')+sbTray.length+' 枚',180,292,11,'#ffeabf');
      for (const b of sbBalls) pearl(b.x,b.y,8.5);
    };

    const rhythmKeys = ['D', 'F', 'J', 'K'];
    const rhythmMarks = ['●', '◆', '▲', '■'];
    const rhythmShapes = ['丸', 'ひし形', '三角', '四角'];
    const rhythmColors = ['#7edcff', '#89f8b3', '#ffe272', '#ffa7d6'];

    const drawRhythm = (ctx, now) => {
      bgGrad(ctx, '#101b39', '#080b1b');
      const laneW = 62, x0 = 56, judgeY = 252;
      const quiet = quietCabinet();
      const plate = (x, y, w, h, r, color) => {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
      };
      const glyph = (text, x, y, size, color) => {
        ctx.fillStyle = color; ctx.font = '900 ' + size + 'px sans-serif';
        ctx.textAlign = 'center'; ctx.fillText(text, x, y);
      };
      for (let i = 0; i < 4; i++) {
        const x = x0 + i * laneW, color = rhythmColors[i], mid = x + 29;
        plate(x, 13, 58, 279, 9, i % 2 ? '#15233c' : '#192a46');
        ctx.fillStyle = color; ctx.globalAlpha = .25;
        ctx.fillRect(x + 1, 36, 2, 196); ctx.fillRect(x + 55, 36, 2, 196);
        ctx.globalAlpha = 1;
        for (let y = 66; y < 229; y += 41) {
          ctx.fillStyle = '#344566'; ctx.fillRect(x + 7, y, 44, 1);
        }
        plate(x + 3, judgeY - 16, 52, 32, 7, '#0a1429');
        if (!quiet && now - rhHitFx[i] < 140) {
          ctx.strokeStyle = color; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(x + 3, judgeY - 16, 52, 32, 7); ctx.stroke();
        }
        ctx.fillStyle = '#b4d9ef';
        ctx.fillRect(x + 6, judgeY, 13, 2); ctx.fillRect(x + 39, judgeY, 13, 2);
        glyph(rhythmMarks[i], mid, judgeY + 5, 15, color);
        glyph(rhythmKeys[i], mid, 286, 14, color);
      }
      ctx.fillStyle = '#b4d9ef';
      ctx.fillRect(x0 - 10, judgeY, 9, 2);
      ctx.fillRect(x0 + laneW * 4 - 3, judgeY, 9, 2);
      for (let i = 0; i < 3; i++) ctx.fillRect(x0 + (i + 1) * laneW - 5, judgeY, 6, 2);
      if (rhPlaying) {
        const t = (now - rhStart) / 1000;
        for (const n of rhNotes) {
          if (n.hit) continue;
          const dt = n.t - t;
          if (dt < -0.22 || dt > 1.7) continue;
          const y = judgeY - dt * 150;
          const x = x0 + n.lane * laneW + laneW / 2 - 2;
          const color = rhythmColors[n.lane];
          plate(x - 23, y - 10, 46, 20, 6, color);
          plate(x - 21, y - 8, 42, 16, 5, '#12213c');
          glyph(rhythmMarks[n.lane], x, y + 5, 15, color);
        }
        ctx.fillStyle = '#fff'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(`SCORE ${rhScore.toLocaleString()}`, 14, 30);
        ctx.textAlign = 'right'; ctx.fillText(`${rhCombo} COMBO`, 346, 30);
        if (now - rhJudgeT < 650 && rhJudge) {
          ctx.textAlign = 'center';
          ctx.font = '900 24px sans-serif';
          ctx.fillStyle = rhJudge === 'PERFECT' ? '#fde047' : rhJudge === 'MISS' ? '#94a3b8' : '#5ef29d';
          ctx.fillText(rhJudge, 180, 92);
        }
      } else {
        plate(80, 104, 200, 66, 10, '#0b162e');
        glyph('DOPA BEAT', 180, 132, 21, '#eef7ff');
        glyph('判定ラインでタップ / D F J K', 180, 154, 11, '#b4d9ef');
      }
    };

    const drawCrane = (ctx) => {
      bgGrad(ctx, '#2e1065', '#120626');
      ctx.strokeStyle = '#c4b5fd'; ctx.lineWidth = 3; ctx.strokeRect(22, 18, 316, 268);
      ctx.fillStyle = 'rgba(196,181,253,0.12)'; ctx.fillRect(22, 18, 316, 268);
      for (const p of plush) {
        if (p.got) continue;
        ctx.font = '34px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(p.ico, p.x, p.y);
      }
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(craneX, 20); ctx.lineTo(craneX, craneY); ctx.stroke();
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.roundRect(craneX - 17, craneY - 8, 34, 14, 5); ctx.fill();
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(craneX + dir * 12, craneY + 6);
        ctx.quadraticCurveTo(craneX + dir * 24, craneY + 24, craneX + dir * 8, craneY + 34);
        ctx.stroke();
      }
      ctx.fillStyle = '#ede9fe'; ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(craneMsg, 180, 40);
    };

    // The paint and return mouths share the solver's fixed top-down coordinates.
    // Bake cabinet + sprites once per arcade visit, so none of the gradients,
    // perforations or moulding paths are rebuilt on the animation loop.
    let airArt = null;
    const buildAirArt = () => {
      const make = (w, h, draw) => {
        const canvas = document.createElement('canvas');
        canvas.width = w * 2; canvas.height = h * 2;
        const pen = canvas.getContext('2d');
        pen.scale(2, 2);
        draw(pen);
        return canvas;
      };
      const plate = (pen, x, y, w, h, r, fill) => {
        pen.fillStyle = fill;
        pen.beginPath(); pen.roundRect(x, y, w, h, r); pen.fill();
      };
      const disc = (pen, x, y, rx, ry, fill) => {
        pen.fillStyle = fill;
        pen.beginPath(); pen.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); pen.fill();
      };
      const grad = (pen, y1, y2, top, bottom) => {
        const g = pen.createLinearGradient(0, y1, 0, y2);
        g.addColorStop(0, top); g.addColorStop(1, bottom); return g;
      };
      const table = make(W, H, pen => {
        bgGrad(pen, '#1b263a', '#080c15');
        plate(pen, 15, 7, 330, 289, 17, '#060b14');
        plate(pen, 17, 5, 326, 289, 16, grad(pen, 5, 294, '#b7cbd7', '#405168'));
        plate(pen, 21, 9, 318, 282, 13, '#15283e');
        // Painted white laminate and its darker exposed edge, below the metal cap.
        plate(pen, 25, 16, 310, 270, 10, '#6f8da3');
        plate(pen, 25, 13, 310, 269, 10, grad(pen, 13, 282, '#c5e0eb', '#f5faf9'));
        // Pinholes stay behind game pieces and the regulation markings.
        pen.fillStyle = '#224f6b43';
        for (let y = 34; y <= 264; y += 10) {
          for (let x = 39; x <= 321; x += 9) pen.fillRect(x + (y % 20 === 14 ? 2 : 0), y, 1, 1);
        }
        pen.lineWidth = 2;
        pen.strokeStyle = '#276482aa';
        pen.beginPath(); pen.moveTo(25, 150); pen.lineTo(335, 150); pen.stroke();
        pen.beginPath(); pen.arc(180, 150, 42, 0, Math.PI * 2); pen.stroke();
        disc(pen, 180, 150, 3, 3, '#276482');
        for (const a of [
          { y: 23, mirror: false, trim: '#37a4d2' },
          { y: 277, mirror: true, trim: '#e95057' }
        ]) {
          pen.save();
          pen.translate(0, a.y);
          if (a.mirror) pen.scale(1, -1);
          // The front of the return is 80 units wide, just like the scoring interval.
          // Its bevel recedes away from play, not over the legal goal line.
          plate(pen, 136, -20, 88, 23, 5, '#20344a');
          pen.fillStyle = grad(pen, -19, 0, '#101925', '#05090e');
          pen.beginPath();
          pen.moveTo(140, 0); pen.lineTo(147, -17); pen.lineTo(213, -17);
          pen.lineTo(220, 0); pen.closePath(); pen.fill();
          pen.fillStyle = '#cadbe5';
          pen.fillRect(151, -18, 58, 2);
          pen.fillStyle = a.trim;
          pen.fillRect(140, 0, 80, 2);
          pen.fillRect(138, -9, 2, 9);
          pen.fillRect(220, -9, 2, 9);
          pen.restore();
        }
        // Lateral scoring geometry is unchanged and the rail remains outside the playfield.
        plate(pen, 17, 23, 8, 254, 3, grad(pen, 23, 277, '#688ba4', '#b9ccd3'));
        plate(pen, 335, 23, 8, 254, 3, grad(pen, 23, 277, '#688ba4', '#b9ccd3'));
      });
      const makePad = (light, mid, dark) => make(54, 54, pen => {
        const lightPad = pen.createRadialGradient(22, 20, 2, 27, 27, 22);
        lightPad.addColorStop(0, light); lightPad.addColorStop(.57, mid); lightPad.addColorStop(1, dark);
        disc(pen, 28, 30, 23, 22, '#12243828');
        disc(pen, 27, 29, 22, 21, '#10182343');
        disc(pen, 27, 27, 21, 21, dark);
        disc(pen, 27, 25.5, 20, 19, lightPad);
        disc(pen, 27, 25, 13.8, 13.5, dark);
        disc(pen, 27, 24, 12.3, 12, lightPad);
        pen.strokeStyle = '#ffffff7a'; pen.lineWidth = 1.2;
        pen.beginPath(); pen.arc(27, 24, 10, 3.6, 5.35); pen.stroke();
      });
      const puck = make(32, 32, pen => {
        disc(pen, 17, 19, 12.5, 11, '#0b172b52');
        disc(pen, 16, 17, 11, 11, '#0b1118');
        disc(pen, 16, 15.5, 11, 10.5, grad(pen, 5, 26, '#ffd977', '#9f631e'));
        disc(pen, 16, 15.5, 8.7, 8.4, grad(pen, 7, 24, '#344358', '#101824'));
        pen.strokeStyle = '#ffeba3'; pen.lineWidth = 1.05;
        pen.beginPath(); pen.arc(16, 15.5, 9.7, 3.55, 5.30); pen.stroke();
      });
      return { table, blue: makePad('#a4e7f5', '#027fae', '#123e61'), red: makePad('#ffabab', '#c6233c', '#601325'), puck };
    };
    const drawAir = (ctx) => {
      const { table, blue, red, puck } = airArt || (airArt = buildAirArt());
      ctx.drawImage(table, 0, 0, W, H);
      ctx.drawImage(blue, ah.cpu.x - 27, ah.cpu.y - 27, 54, 54);
      ctx.drawImage(red, ah.me.x - 27, ah.me.y - 27, 54, 54);
      ctx.fillStyle = '#173e58';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      if (ah.drill) {
        ctx.fillText('返球 ' + ah.drill.returns + ' / 3', 78, 36);
        ctx.fillText(ah.over ? '練習終了' : '残り ' + Math.ceil(ah.drill.left) + ' 秒', 76, 272);
      } else {
        ctx.fillText('CPU  ' + ah.cpuScore, 72, 36);
        ctx.fillText('YOU  ' + ah.my, 72, 272);
      }
      if (ahActive && ah.pause > 0) ctx.fillText(ah.drill || ah.my + ah.cpuScore ? '次のサーブ' : 'READY', 180, 91);
      ctx.drawImage(puck, ah.puck.x - 16, ah.puck.y - 16, 32, 32);
    };

    /* ================= shell ================= */
    let bodyEl = null, refreshFn = null;
    const trialApi = window.__JUN_SHIOGANE_TRIAL;
    const craneTrialApi = window.__JUN_CRANE_PRACTICE;
    const hasTrial = trialApi?.ready() === true, trialTab = 'shiogane-trial';
    const hasCraneTrial = craneTrialApi?.ready() === true;
    let trialView = null, priorTrialTab = 'medal', priorTrialScroll = 0, trialOpener = null, trialEpoch = 0;
    const TABS = [
      ['medal', '🪙 メダル'], ['smart', '🎯 スマート'], ['rhythm', '🎵 音ゲー'],
      ['peak', '噴火峰'], ['crane', '🧸 クレーン'], ['air', '🏒 ホッケー']
    ];
    // Keep the canvas, selected button and live region mounted for the whole visit.
    const messages = {
      medal: msg, smart: '強さを調整して10球を発射。合計12点ごとにメダル1枚。',
      rhythm: '判定ラインに合わせて D・F・J・K キーかボタンを押そう。',
      crane: '左右で景品を狙ってアームを落とそう。獲得でメダル25枚。',
      peak: '金のUPで次の段へ。3段突破でJP抽選、さらに進むと最高300倍！',
      air: '下の赤があなた。指の少し上にパドルが追従。矢印キーでも移動。上の青いゴールを狙おう。'
    };
    const on = (id, fn) => {
      const el = bodyEl.querySelector(id);
      if (el) el.addEventListener('click', e => { if (tab !== trialTab) fn.call(el, e); });
    };
    function mountCenter() {
      bodyEl.innerHTML = `
        <div data-shiogane-legacy role="group" aria-label="ゲーム選択" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;">
          ${TABS.map(([id, label]) => `<button class="mg-btn ${tab === id ? 'gold' : 'dark'} gcTabBtn" data-tab="${id}" aria-pressed="${tab === id}" style="padding:7px 1px;font-size:10px;">${label}</button>`).join('')}
        </div>
        <div id="gcTrialStrip" data-shiogane-legacy style="display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px">
          ${hasTrial ? '<button type="button" class="mg-btn dark" id="gcShioganeTrial" aria-controls="shioganeTrialHost">潮鋼タワー（お試し）</button>' : ''}
          <button type="button" class="mg-btn" id="gcSmartTrial" aria-controls="shioganeTrialHost"
            style="display:none;color:#ffedc6;background:#155446;border:1px solid #e8b675;min-height:48px;padding:5px 3px;font-size:13px">瀬戸の鈴 ・ 無料30球</button>
          ${hasCraneTrial ? '<button type="button" class="mg-btn dark" id="gcCranePhysicsPractice" aria-controls="cranePreviewHost" aria-label="港町クレーン（無料試遊）" style="display:none;min-height:48px;padding:5px 3px;font-size:13px;line-height:1.18"><span style="display:block;white-space:nowrap">港町クレーン</span><span style="display:block;white-space:nowrap">無料試遊</span></button>' : ''}
        </div>
        <div id="shioganeTrialHost" hidden></div>
        ${hasCraneTrial ? '<div id="cranePreviewHost" hidden></div>' : ''}
        <div data-shiogane-legacy class="mg-card" style="padding:6px 10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;overflow-wrap:anywhere;font-size:12px;font-weight:900;">
            <span id="gcMedals" style="color:var(--ui-gold-strong);"></span>
            <span id="gcWallet" style="color:var(--ui-cyan);"></span>
          </div>
          <div class="mg-row2">
            <button class="mg-btn cyan" id="gcBuy">🪙 100メダル買う (-¥1,000)</button>
            <button class="mg-btn green" id="gcCash">🎁 景品交換 (10枚=¥50)</button>
          </div>
        </div>
        <canvas data-shiogane-legacy id="centerCanvas" class="race-canvas" width="720" height="600"
          aria-describedby="gcMsg" style="height:auto!important;min-height:0!important;aspect-ratio:6/5;max-width:420px;align-self:center;background:#0b0620;border-color:#a78bfa;"></canvas>
        <div data-shiogane-legacy class="race-log" id="gcMsg" tabindex="-1" role="status" aria-live="polite" aria-atomic="true" style="line-height:1.5;overflow-wrap:anywhere;"></div>
        <div data-shiogane-legacy id="gcControls" role="group" style="display:flex;flex-direction:column;gap:6px;"></div>
      `;
      bodyEl.querySelectorAll('.gcTabBtn').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.tab === tab || tab === trialTab) return;
        const guide = document.querySelector('.soft-guide[data-guide="center"]');
        if (guide) guide.open = false;
        stopDrops();
        if (tab === 'air' && ahActive && ah.drill) finishAirDrill('練習を終了しました');
        messages[tab] = msg;
        if (tab === 'air') stopAirAudio();
        if (tab === 'medal') stopMedalSound();
        tab = b.dataset.tab;
        msg = messages[tab];
        mountControls();
        if (tab === 'rhythm') {
          bodyEl.querySelector('#gcRhLaneRow').scrollIntoView({ block: 'nearest', behavior: 'instant' });
        } else if (tab === 'air' || tab === 'peak') {
          bodyEl.querySelector('#centerCanvas').scrollIntoView({ block: 'center' });
        }
      }));
      on('#gcShioganeTrial', () => openTrial('tower'));
      on('#gcSmartTrial', () => openTrial('bell'));
      on('#gcCranePhysicsPractice', () => openTrial('crane'));
      on('#gcBuy', () => {
        if (tab === 'medal' && medalPhysicsPaused) return;
        if (tab === trialTab) return;
        const cur = core.getSave();
        if (cur.walletYen < 1000) { msg = '💸 財布が足りない！'; render(); return; }
        cur.walletYen -= 1000; r.medals += 100; played = true;
        msg = '🪙 100メダル購入！'; core.persist(true); if (refreshFn) refreshFn(); render();
      });
      on('#gcCash', () => {
        if (tab === trialTab) return;
        const sets = Math.floor(r.medals / 10);
        if (!sets) { msg = '🎁 交換は10メダルから'; render(); return; }
        r.medals -= sets * 10;
        core.getSave().walletYen += sets * 50;
        msg = `🎁 ${sets * 10}メダル → ¥${(sets * 50).toLocaleString()} の景品と交換！`;
        core.persist(true); if (refreshFn) refreshFn(); render();
      });
      // canvas pointer: medal drop position / rhythm lanes / air hockey paddle
      const cvs = bodyEl.querySelector('#centerCanvas');
      if (cvs) {
        cvs.addEventListener('keydown', e => {
          if (tab !== 'air' || !ahActive) return;
          const delta = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] }[e.key];
          if (!delta) return;
          e.preventDefault();
          ah.target.x = clamp(ah.target.x + delta[0], 45, 315);
          ah.target.y = clamp(ah.target.y + delta[1], 172, 266);
        });
        const steer = (e, p) => {
          ah.target.x = clamp(p.x, 45, 315);
          ah.target.y = clamp(p.y - (e.pointerType === 'touch' ? 28 : 0), 172, 266);
        };
        const toLocal = (e) => {
          const rect = cvs.getBoundingClientRect();
          return { x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H };
        };
        cvs.addEventListener('pointerdown', (e) => {
          const p = toLocal(e);
          if (tab === 'medal') trackAim(p.x);
          else if (tab === 'rhythm') hitLane(clamp(Math.floor((p.x - 56) / 62), 0, 3));
          else if (tab === 'air' && ahActive) {
            cvs.setPointerCapture(e.pointerId);
            cvs.focus({ preventScroll: true });
            steer(e, p);
          }
        });
        cvs.addEventListener('pointermove', (e) => {
          if (e.buttons === 0) return;
          if (tab === 'medal') {
            trackAim(toLocal(e).x);
            return;
          }
          if (tab === 'air' && ahActive) steer(e, toLocal(e));
        });
      }
    }
    function setTrialSurface(active, crane = false) {
      const surface = bodyEl.closest('#rpgSubView');
      surface?.classList.toggle('shiogane-trial-active', active && !crane);
      surface?.classList.toggle('crane-practice-active', active && crane);
      bodyEl.querySelectorAll('[data-shiogane-legacy]').forEach(el => {
        el.hidden = active;
        el.inert = active;
      });
      const towerButton = bodyEl.querySelector('#gcShioganeTrial');
      if (towerButton) towerButton.hidden = active;
      bodyEl.querySelector('#shioganeTrialHost').hidden = !active || crane;
      const craneHost = bodyEl.querySelector('#cranePreviewHost');
      if (craneHost) craneHost.hidden = !active || !crane;
    }
    function finishTrial(restore = true) {
      ++trialEpoch;
      const running = trialView;
      trialView = null;
      running?.dispose();
      if (!restore || tab !== trialTab) {
        if (tab === trialTab) bodyEl.closest('#rpgSubView')?.classList.remove('shiogane-trial-active', 'crane-practice-active');
        return;
      }
      tab = priorTrialTab;
      msg = messages[tab];
      setTrialSurface(false);
      render();
      bodyEl.scrollTop = priorTrialScroll;
      trialOpener?.focus({ preventScroll: true });
      trialOpener = null;
    }
    function openTrial(cabinet) {
      const bell = cabinet === 'bell', crane = cabinet === 'crane';
      if (closed || tab === trialTab) return;
      if (bell ? tab !== 'smart' : crane ? tab !== 'crane' || !hasCraneTrial || !craneTrialApi.ready()
        : !hasTrial || !trialApi.ready()) return;
      // Legacy rounds finish on their own tab. The trial cannot pause one
      // mid-result or make its ordinary payout look like a trial action.
      const inProgress = [
        (slotQueue > 0 || slotResult) && 'メダル台の抽選', sbActive && 'スマートボール',
        rhPlaying && '音ゲー', craneState !== 'move' && 'クレーン', peak.moving && '噴火峰', ahActive && 'ホッケー'
      ].find(Boolean);
      if (inProgress) {
        rpg.showToast?.(inProgress+'のプレイを終えてから、試遊台を開けます。');
        return;
      }
      trialOpener = bodyEl.querySelector(bell ? '#gcSmartTrial' : crane ? '#gcCranePhysicsPractice' : '#gcShioganeTrial');
      priorTrialTab = tab;
      priorTrialScroll = bodyEl.scrollTop;
      messages[tab] = msg;
      stopDrops();
      const guide = document.querySelector('.soft-guide[data-guide="center"]');
      if (guide) guide.open = false;
      if (tab === 'air') stopAirAudio();
      if (tab === 'medal') stopMedalSound();
      tab = trialTab;
      setTrialSurface(true, crane);
      bodyEl.scrollTop = 0;
      const epoch = ++trialEpoch;
      const onBack = () => { if (epoch === trialEpoch) finishTrial(); };
      let view = null;
      try {
        if (bell) {
          view = mountBell(bodyEl.querySelector('#shioganeTrialHost'), { onBack, quiet: quietCabinet, sfx:core.sfx });
        } else if (crane) {
          view = craneTrialApi.mount(bodyEl.querySelector('#cranePreviewHost'), { onBack, quiet: reduceEffects });
        } else {
          view = trialApi.mount(bodyEl.querySelector('#shioganeTrialHost'), { onBack, quiet: quietCabinet,
            recoveryAudio: {
              play: amount => core.sfx.playShioganeRecovery?.(amount),
              board: (contacts,landings) => core.sfx.playShioganeBoard?.(contacts,landings),
              stop: () => core.sfx.stopShioganeRecovery?.()
            } });
        }
      } catch (_) {}
      if (epoch !== trialEpoch) { view?.dispose(); return; }
      trialView = view;
      if (!trialView) {
        finishTrial();
        rpg.showToast?.('試遊台を開けませんでした。');
      }
    }
    function mountControls() {
      const smart = tab === 'smart', crane = tab === 'crane' && hasCraneTrial;
      bodyEl.querySelector('#gcSmartTrial').style.display = smart ? 'block' : 'none';
      const craneEntry = bodyEl.querySelector('#gcCranePhysicsPractice');
      if (craneEntry) craneEntry.style.display = crane ? 'block' : 'none';
      bodyEl.querySelector('#gcTrialStrip').hidden = !hasTrial && !smart && !crane;
      const tower = bodyEl.querySelector('#gcShioganeTrial');
      if (tower) {
        tower.style.fontSize = smart || crane ? '13px' : '';
        tower.style.padding = smart || crane ? '5px 3px' : '';
      }
      const label = TABS.find(([id]) => id === tab)[1];
      bodyEl.querySelectorAll('.gcTabBtn').forEach(b => {
        const active = b.dataset.tab === tab;
        b.classList.toggle('gold', active);
        b.classList.toggle('dark', !active);
        b.setAttribute('aria-pressed', String(active));
      });
      const canvas = bodyEl.querySelector('#centerCanvas');
      canvas.setAttribute('aria-label', tab === 'medal' ? '潮鋼 メダルプッシャー' : tab === 'air' ? 'ホッケー盤面・矢印キーで移動' : label + 'の盤面');
      canvas.setAttribute('aria-describedby', tab === 'medal' ? 'gcTally gcMsg' : 'gcMsg');
      canvas.style.borderColor = tab === 'medal' ? '#d9a55c' : '#a78bfa';
      canvas.setAttribute('role', tab === 'air' ? 'group' : 'img');
      canvas.tabIndex = tab === 'air' ? 0 : -1;
      canvas.style.touchAction = ['medal', 'rhythm', 'air'].includes(tab) ? 'none' : 'pan-y';
      const controls = {
        medal: `
          <div style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:var(--ui-gold-strong);">
            <label for="gcAim">狙い</label>
            <input type="range" id="gcAim" aria-label="メダル投入位置" min="60" max="300" value="${Math.round(dropX)}" style="flex:1;min-width:0;min-height:44px;accent-color:var(--ui-cyan);">
            <button class="mg-btn dark" id="gcAimLeft" aria-label="左の抽選口を狙う" style="min-width:44px;min-height:44px;padding:3px 4px;font-size:12px;">左口</button>
            <button class="mg-btn dark" id="gcAimCenter" aria-label="中央へ" style="min-width:44px;min-height:44px;padding:3px 4px;font-size:12px;">中央</button>
            <button class="mg-btn dark" id="gcAimRight" aria-label="右の抽選口を狙う" style="min-width:44px;min-height:44px;padding:3px 4px;font-size:12px;">右口</button>
          </div>
          <div class="mg-row2" style="grid-template-columns:1.35fr 1fr;">
            <button class="mg-btn gold" id="gcDrop" style="padding:7px 4px;font-size:14px;touch-action:none;user-select:none;">1 枚 投入 <small style="display:block;font-size:11px;">長押しで連続</small></button>
            <button class="mg-btn dark" id="gcAuto" aria-label="オート投入"></button>
          </div>
          <div id="gcTally" style="font-size:12px;color:var(--ui-text);font-variant-numeric:tabular-nums;line-height:1.6;"></div>
          <button class="mg-btn dark" id="gcCalm" aria-label="この来店中は演出を抑える" aria-pressed="${reduceEffects}">演出を抑える：${reduceEffects ? 'ON' : 'OFF'}</button>
          <details style="font-size:12px;color:var(--ui-muted);line-height:1.7;">
            <summary style="cursor:pointer;min-height:44px;line-height:44px;color:var(--ui-cyan);">潮鋼（しおがね）の遊び方・当たりの見方</summary>
            盤面をドラッグ、または「狙い」を矢印キーで調整。投入ボタンはタップ・Enter・Spaceで1枚。オートは別の筐体に移ると停止します。<br>
            <b>左右の抽選口（CHECKER）</b>を金・銀メダルが通ると抽選。1枚につき1回、先に通った順で抽選。雨＝メダル1枚追加、灯＝灯台の玉、JP＝赤い玉、×2＝5秒間のフィーバーの玉、連＝メダル2枚と次の玉。<br>役の抽選：雨58%、灯6%、JP4%、×2 4%、連2%、外れ26%。<br>
            手前の金色の口に落として獲得。金・銀各1枚、赤10枚、？は1・2・3・5・8枚のボーナス。両端の×は獲得なし。<br><b>灯台点灯（タワーチャンス）</b>：灯を3個集めると、メダル8枚（うち赤1枚）のタワーが出現。<br><b>大漁祭（JACKPOT）</b>：JPを7個集めると発動。プールは18枚から始まり、投入10枚ごとに1枚増加。プールの3分の1（切り捨て）を獲得し、別に3分の1（切り上げ、最大70枚）が盤面に降ります。<br>演出を抑える設定は今回の来店中のみ。端末の視差効果を減らす設定やゲームの光マイルド設定は常に優先します。
          </details>`,
        smart: `
          <div style="display:flex;align-items:center;gap:8px;font-size:11px;font-weight:900;color:#fde68a;">
            <span>強さ</span><input type="range" id="gcPower" aria-label="発射の強さ" min="30" max="100" value="${Math.round(sbPower * 100)}" style="flex:1;min-width:0;min-height:44px;">
            <span id="gcPowerVal">${Math.round(sbPower * 100)}%</span>
          </div>
          <div id="gcSpring" aria-hidden="true" style="position:relative;touch-action:none;user-select:none;cursor:grab;height:46px;border-radius:12px;background:linear-gradient(#251212,#643520 48%,#241310);border:2px solid #ca9955;display:grid;place-items:center;color:#ffe7b7;font-weight:900;font-size:13px">
            右に引いて離す ▶
            <span style="position:absolute;left:2%;width:36px;height:36px;border-radius:50%;background:radial-gradient(circle at 32% 23%,#fff,#fc4825 15%,#9d130e 50%,#350609 78%);box-shadow:0 2px 4px #000;border:2px solid #e0ae60"></span>
          </div>
          <div class="mg-row2">
            <button class="mg-btn gold" id="gcSbStart">🎯 10球スタート (-20)</button>
            <button class="mg-btn green" id="gcSbLaunch"></button>
          </div>`,
        rhythm: `
          <button class="mg-btn gold" id="gcRhStart">🎵 演奏スタート (-20メダル / 32秒)</button>
          <div id="gcRhLaneRow" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;">
            ${rhythmKeys.map((k, i) => `<button class="mg-btn dark gcLaneBtn" data-lane="${i}" aria-label="${k}・${rhythmShapes[i]}" style="padding:13px 2px;font-size:15px;min-height:44px;"><span aria-hidden="true" style="color:${rhythmColors[i]};margin-right:4px">${rhythmMarks[i]}</span>${k}</button>`).join('')}
          </div>`,
        crane: `
          <div class="mg-row3" style="grid-template-columns:1fr 1.8fr 1fr;">
            <button class="mg-btn cyan" id="gcCraneL">◀ 左</button>
            <button class="mg-btn gold" id="gcCraneDrop">🧸 アーム落下 (-15)</button>
            <button class="mg-btn cyan" id="gcCraneR">右 ▶</button>
          </div>`,
        peak: `
          <div style="display:grid;grid-template-columns:48px 1fr 48px 1.4fr;gap:6px;align-items:center;text-align:center">
            <button class="mg-btn dark" id="peakMinus" aria-label="BETを1枚減らす">−</button>
            <output id="peakBet"></output>
            <button class="mg-btn dark" id="peakPlus" aria-label="BETを1枚増やす">＋</button>
            <button class="mg-btn gold" id="peakFire">発射</button>
          </div>
          <details><summary style="cursor:pointer;line-height:44px">噴火峰の遊び方・配当</summary>
            BETは1〜20枚。＋と−は長押し対応。発射時に各段の入賞先を抽選。金の穴が1つ、残りは表示枚数を獲得して終了。<br>
            山麓・溶岩洞・火口のUPは順に1/3、1/4、1/4。突破後の4段は各1/3。最後の金で300倍。<br>
            青い穴の倍率は順に0.2、0.7、2、6、18、54、100倍。小数点以下切り捨て、元のBETを含みます。退店時は残りを自動精算します。
          </details>`,
        air: `
          <div class="mg-row2">
            <button class="mg-btn dark" id="gcAirDrill">無料で3本ラリー</button>
            <button class="mg-btn gold" id="gcAirStart">対戦スタート（20枚・5点先取）</button>
          </div>`
      }[tab];
      const panel = bodyEl.querySelector('#gcControls');
      panel.setAttribute('aria-label', label + 'の操作');
      panel.innerHTML = controls;
      panel.querySelectorAll('button').forEach(b => { b.style.minHeight = '48px'; });
      render();

      // Pointer actions fire on press for low latency. Keyboard and assistive
      // activation dispatch a click with detail zero; never count both.
      const onActivate = (button, action) => button.addEventListener('click', e => {
        if (e.detail === 0) action();
      });
      // medal
      const dropCoin = () => {
        if (closed || tab !== 'medal' || medalPhysicsPaused || dropCd > 0) return;
        if (r.medals < 1) stopDrops();
        if (!spendMedals(1)) return;
        dropCd = performance.now() < feverUntil ? 0.11 : 0.22;
        dropTotal += 1; if (dropTotal % 10 === 0) jpPool += 1;
        const c = { x: dropX + rand(-4, 4), y: 66, vx: rand(-14, 14), vy: 60, r: rand(11, 13.5), kind: 'medal', spin: 0, launched: performance.now() };
        coins.push(c); trackChecker(c); upperTray.admit(c);
        cabinetCue('drop', 'cashCount');
        renderMedalCount();
      };
      const aim = bodyEl.querySelector('#gcAim');
      if (aim) aim.addEventListener('input', () => { dropX = Number(aim.value); });
      on('#gcAimLeft', () => trackAim(project(checkerPorts[0].x, 60).x));
      on('#gcAimCenter', () => trackAim(180));
      on('#gcAimRight', () => trackAim(project(checkerPorts[1].x, 60).x));
      on('#gcCalm', event => {
        reduceEffects = !reduceEffects;
        event.currentTarget.setAttribute('aria-pressed', String(reduceEffects));
        event.currentTarget.textContent = '演出を抑える：' + (reduceEffects ? 'ON' : 'OFF');
      });
      const dropBtn = bodyEl.querySelector('#gcDrop');
      if (dropBtn) {
        const startHold = (e) => {
          if (e.button !== 0 || medalPhysicsPaused) return;
          e.preventDefault();
          stopHold();
          holdTimer = setInterval(dropCoin, 240);
          dropCoin();
        };
        onActivate(dropBtn, dropCoin);
        dropBtn.addEventListener('pointerdown', startHold);
        dropBtn.addEventListener('pointerup', stopHold);
        dropBtn.addEventListener('pointerleave', stopHold);
        dropBtn.addEventListener('pointercancel', stopHold);
      }
      on('#gcAuto', () => {
        if (medalPhysicsPaused) return;
        autoDrop = !autoDrop;
        clearInterval(autoTimer);
        if (autoDrop) autoTimer = setInterval(() => { if (!closed && tab === 'medal') dropCoin(); }, 300);
        render();
      });
      // smart ball
      const power = bodyEl.querySelector('#gcPower');
      if (power) power.addEventListener('input', () => {
        sbPower = Number(power.value) / 100;
        const v = bodyEl.querySelector('#gcPowerVal'); if (v) v.textContent = `${power.value}%`;
      });
      on('#gcSbStart', () => {
        if (sbActive || !spendMedals(20)) return;
        sbTray = []; sbGate.fill(0);
        sbLeft = 10; sbScore = 0; sbBalls = []; sbActive = true;
        msg = '🎯 強さを決めて発射！100点ポケットを狙え'; render();
      });
      const launchSmart = () => {
        if (closed || tab !== 'smart' || !sbActive || sbLeft <= 0) return;
        sbLeft -= 1;
        sbBalls.push({ x: 180 + rand(-26, 26), y: 52, vx: rand(-36, 36), vy: 40 + sbPower * 120 });
        render();
        core.sfx.tone?.(180, .075, 'triangle', .12, 62);
      };
      on('#gcSbLaunch', launchSmart);
      const spring = bodyEl.querySelector('#gcSpring');
      if (spring) {
        let pull = null;
        const reset = () => {
          spring.firstElementChild.style.transform = '';
          pull = null;
        };
        const drag = e => {
          if (pull?.id !== e.pointerId) return;
          const span = spring.clientWidth - 48;
          const dx = clamp(e.clientX - pull.x, 0, span);
          spring.firstElementChild.style.transform = 'translateX(' + dx + 'px)';
          pull.ready = dx >= 8;
          power.value = pull.ready ? Math.round(30 + 70 * dx / span) : pull.before;
          power.dispatchEvent(new Event('input'));
        };
        spring.onpointerdown = e => {
          if (!sbActive || !sbLeft || pull || e.button !== 0) return;
          spring.setPointerCapture(e.pointerId);
          pull = { id: e.pointerId, x: e.clientX, before: power.value };
        };
        spring.onpointermove = drag;
        spring.onpointerup = e => {
          if (pull?.id !== e.pointerId) return;
          drag(e);
          const fire = pull.ready;
          reset();
          if (fire) launchSmart();
        };
        spring.onlostpointercapture = spring.onpointercancel = e => {
          if (pull?.id !== e.pointerId) return;
          power.value = pull.before;
          power.dispatchEvent(new Event('input'));
          reset();
        };
      }
      // rhythm
      on('#gcRhStart', () => {
        if (rhPlaying || !spendMedals(20)) return;
        makeChart(); rhScore = 0; rhCombo = 0; rhMaxCombo = 0; rhJudge = '';
        rhPlaying = true; rhStart = performance.now() + 600;
        msg = '🎵 スタート！判定ラインでタップ！'; render();
      });
      bodyEl.querySelectorAll('.gcLaneBtn').forEach(b => {
        const hit = () => hitLane(Number(b.dataset.lane));
        onActivate(b, hit);
        b.addEventListener('pointerdown', e => { if (e.button === 0) { e.preventDefault(); hit(); } });
      });
      // crane
      on('#gcCraneL', () => { if (craneState === 'move') craneX = clamp(craneX - 26, 48, 312); });
      on('#gcCraneR', () => { if (craneState === 'move') craneX = clamp(craneX + 26, 48, 312); });
      on('#gcCraneDrop', () => {
        if (craneState !== 'move') return;
        if (plush.every(p => p.got)) {
          plush.forEach((p, i) => { p.got = false; p.x = 52 + i * 43; p.y = 252 + (i % 2) * 18; });
          craneMsg = '🧸 景品を補充したよ！'; msg = craneMsg; render(); return;
        }
        if (!spendMedals(15)) return;
        craneState = 'drop'; msg = craneMsg = '🧸 アーム降下中…'; render();
      });
      on('#peakFire', () => {
        stopHold();
        launchPeak();
        bodyEl.querySelector('#centerCanvas').scrollIntoView({ block: 'center' });
      });
      for (const delta of [-1, 1]) {
        const button = bodyEl.querySelector(delta > 0 ? '#peakPlus' : '#peakMinus');
        if (!button) continue;
        const adjust = () => {
          if (peak.moving || tab !== 'peak' || closed) return;
          peak.bet = clamp(peak.bet + delta, 1, 20);
          peak.route = [];
          peak.stage = 0;
          msg = '金のUPで昇段。青の数字は獲得枚数。';
          render();
          if (button.disabled) stopHold();
        };
        onActivate(button, adjust);
        button.style.touchAction = 'none';
        button.addEventListener('pointerdown', e => {
          if (e.button !== 0 || !e.isPrimary) return;
          e.preventDefault();
          button.setPointerCapture(e.pointerId);
          stopHold();
          holdTimer = setInterval(adjust, 180);
          adjust();
        });
        for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
          button.addEventListener(event, stopHold);
        }
      }
      // air hockey
      on('#gcAirDrill', () => {
        if (closed || tab !== 'air') return;
        if (ahActive) {
          if (ah.drill) finishAirDrill('練習を終了しました');
          return;
        }
        resetAirHockey(-28);
        ah.puck.x = 130;
        ah.drill = { returns: 0, returning: false, left: 24 };
        ahActive = true;
        msg = '無料練習・24秒。赤をドラッグし、中央線の向こうに3本返そう。賞品はありません。';
        render();
        bodyEl.querySelector('#centerCanvas').scrollIntoView({ block: 'center' });
      });
      on('#gcAirStart', () => {
        if (ahActive || !spendMedals(20)) return;
        resetAirHockey();
        ahActive = true;
        msg = '赤をドラッグ・矢印で操作。パドルの端で打つと斜めに飛びます。';
        render();
        bodyEl.querySelector('#centerCanvas').scrollIntoView({ block: 'center' });
      });
    }
    // Only change state in place so keyboard focus and live announcements survive.
    function render() {
      renderMedalCount();
      bodyEl.querySelector('#gcWallet').textContent = '財布 ¥' + core.getSave().walletYen.toLocaleString();
      const status = bodyEl.querySelector('#gcMsg');
      if (status.textContent !== msg) status.textContent = msg;
      const focused = document.activeElement;
      let next = null;
      const buy = bodyEl.querySelector('#gcBuy'); if (buy) buy.disabled = tab === 'medal' && medalPhysicsPaused;
      if (tab === 'medal') {
        const auto = bodyEl.querySelector('#gcAuto');
        auto.disabled = medalPhysicsPaused;
        const drop = bodyEl.querySelector('#gcDrop'); if (drop) drop.disabled = medalPhysicsPaused;
        auto.setAttribute('aria-pressed', String(autoDrop));
        auto.classList.toggle('green', autoDrop);
        auto.classList.toggle('dark', !autoDrop);
        auto.textContent = '🤖 オート ' + (autoDrop ? 'ON' : 'OFF');
      } else if (tab === 'smart') {
        const start = bodyEl.querySelector('#gcSbStart');
        const launch = bodyEl.querySelector('#gcSbLaunch');
        start.disabled = sbActive;
        bodyEl.querySelector('#gcSmartTrial').disabled = sbActive;
        launch.disabled = !sbActive || sbLeft <= 0;
        launch.textContent = sbActive && !sbLeft ? '集計中…' : '🚀 発射！ (残' + sbLeft + ')';
        if (focused === start && sbActive) next = launch;
        if (focused === launch && launch.disabled) next = status;
      } else if (tab === 'rhythm') {
        const start = bodyEl.querySelector('#gcRhStart');
        start.disabled = rhPlaying;
        if (focused === start && rhPlaying) next = bodyEl.querySelector('.gcLaneBtn');
      } else if (tab === 'crane') {
        bodyEl.querySelectorAll('#gcControls button').forEach(b => { b.disabled = craneState !== 'move'; });
        if (focused.id === 'gcCraneDrop' && craneState !== 'move') next = status;
      } else if (tab === 'peak') {
        const fire = bodyEl.querySelector('#peakFire');
        fire.disabled = peak.moving;
        fire.textContent = peak.moving ? '抽選中' : '発射';
        bodyEl.querySelector('#peakBet').textContent = 'BET ' + peak.bet;
        bodyEl.querySelector('#peakMinus').disabled = peak.moving || peak.bet === 1;
        bodyEl.querySelector('#peakPlus').disabled = peak.moving || peak.bet === 20;
      } else if (tab === 'air') {
        const start = bodyEl.querySelector('#gcAirStart');
        start.disabled = ahActive;
        start.style.opacity = '1';
        start.textContent = ahActive && !ah.drill ? `あなた ${ah.my} − ${ah.cpuScore} CPU　5点先取` : '対戦スタート（20枚・5点先取）';
        const drillButton = bodyEl.querySelector('#gcAirDrill');
        drillButton.disabled = ahActive && !ah.drill;
        drillButton.textContent = ah.drill ? (ahActive ? '練習を終了' : 'もう一度練習') : '無料で3本ラリー';
        if (ahActive && (focused === start || (focused === drillButton && ah.drill))) next = bodyEl.querySelector('#centerCanvas');
      }
      if (next) next.focus();
    }

    function renderMedalCount() {
      // light-touch count refresh without rebuilding the canvas
      const el = bodyEl.querySelector('#gcMedals');
      const count = `🪙 ${r.medals.toLocaleString()} メダル`;
      if (el.textContent !== count) el.textContent = count;
    }

    const keyHandler = (e) => {
      if (tab !== 'rhythm') return;
      const lane = { d: 0, f: 1, j: 2, k: 3 }[String(e.key).toLowerCase()];
      if (lane != null) hitLane(lane);
    };
    window.addEventListener('keydown', keyHandler);
    window.addEventListener('blur', stopHold);
    const stopHiddenMedalSound = () => { if (window.document?.hidden && tab === 'medal') stopMedalSound(); };
    window.document?.addEventListener('visibilitychange', stopHiddenAirAudio);
    window.document?.addEventListener('visibilitychange', stopHiddenMedalSound);

    rpg.openSubView('🕹️ ドパミンゲームセンター', (body, refreshMeta) => {
      bodyEl = body; refreshFn = refreshMeta;
      mountCenter();
      mountControls();
      lastT = performance.now();
      // Keep contact iterations per simulated second consistent on 30–120 Hz displays.
      const medalStep = 1 / 60;
      let accumulated = 0;
      const loop = (now) => {
        const elapsed = Math.max(0, (now - lastT) / 1000);
        const dt = Math.min(0.033, elapsed);
        lastT = now;
        if (tab === trialTab) trialView?.frame(now);
        else if (tab === 'medal') {
          accumulated += Math.min(elapsed, 4 * medalStep);
          while (accumulated >= medalStep) {
            if (stepMedal(medalStep) === false) { accumulated = 0; break; }
            accumulated -= medalStep;
          }
        } else if (tab === 'smart') stepSmart(dt);
        else if (tab === 'rhythm') stepRhythm(now);
        else if (tab === 'crane') stepCrane(dt);
        else if (tab === 'peak') stepPeak(Math.min(elapsed, .15));
        else if (tab === 'air') {
          if (airVoice && !core.sfx.canPlay()) stopAirAudio();
          stepAir(dt / 2);
          stepAir(dt / 2);
        }
        const sc = tab === trialTab ? null : setupCanvas(body);
        if (sc) {
          if (tab === 'medal') { drawMedal(sc.ctx); flushMedalSound(now); }
          else if (tab === 'smart') drawSmart(sc.ctx);
          else if (tab === 'rhythm') drawRhythm(sc.ctx, now);
          else if (tab === 'crane') drawCrane(sc.ctx);
          else if (tab === 'peak') drawPeak(sc.ctx);
          else drawAir(sc.ctx);
          const m = body.querySelector('#gcMsg');
          if (m && m.textContent !== msg) m.textContent = msg;
          if (tab === 'medal') renderMedalCount();
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }, () => {
      closed = true;
      settlePeak();
      if (raf) cancelAnimationFrame(raf);
      finishTrial(false);
      window.removeEventListener('keydown', keyHandler);
      window.removeEventListener('blur', stopHold);
      window.document?.removeEventListener('visibilitychange', stopHiddenAirAudio);
      window.document?.removeEventListener('visibilitychange', stopHiddenMedalSound);
      if (tab === 'medal') stopMedalSound();
      stopAirAudio();
      stopDrops();
      rhPlaying = false;
      core.persist(true);
      if (played) {
        r.hp = rpg.clampHp(r.hp - 6);
        rpg.addDiary(`ゲームセンターで遊んだ (残り${r.medals}メダル)`);
        rpg.advanceTimeSlot(1);
      }
    });
  }

  /* Seto no Suzu. The free cabinet owns only its round and its own balls.
     Coordinates below are shared by the contact solver and the perspective view. */
  const bellDeck = {
    radius: 9, lane: 297, launchY: 334, bend: 46, bendY: 68, exitY: 353,
    pins: [
      [97, 46, 84, 123, 161, 200, 238],
      [130, 64, 103, 142, 181, 220],
      [177, 42, 101, 183, 242],
      [211, 61, 100, 184, 223],
      [253, 42, 81, 121, 163, 203, 242],
      [289, 103, 142, 181],
      [327, 46, 101, 142, 183, 238]
    ].flatMap(([y,...xs],row) => xs.map((x,i) => ({ x, y, r:4.5, color:(i+row)%4 }))),
    wings: [{ x:111, y:192, side:1 }, { x:173, y:192, side:-1 }],
    returnRail: [[31,360],[36,374],[61,382],[91,382]],
    wells: [
      { x:74, y:157, prize:2, ink:'#007473' }, { x:210, y:157, prize:2, ink:'#007473' },
      { x:142, y:220, prize:3, ink:'#b53a27' },
      { x:73, y:295, prize:2, ink:'#155492' }, { x:211, y:295, prize:2, ink:'#155492' }
    ]
  };

  function createBellSession(mode, cue = () => {}) {
    const d = bellDeck, radius = d.radius, hz = 240, dt = 1/hz;
    const s = {
      mode, phase:mode === 'preview' ? 'preview' : 'live', ticks:0, reason:'',
      left:30, bank:0, shots:0, hits:0, won:0, missed:0, unresolved:0,
      balls:[], drops:[], wings:d.wings.map(w=>({...w})), returns:[], pending:0, feed:0, held:false, power:0, rod:0,
      tip:Math.PI/2 + .17, slider:{ x:142, y:171, r:5.6, vx:0 }, pulse:[], last:'', lastAt:0
    };
    let remainder = 0, deadline = 0, drawnAt = 0, impulseAt = -100, nextReturn = 0;
    const moveWings = angle => {
      const a = .42 + .36 * Math.sin(angle);
      const sin = Math.sin(a), cos = Math.cos(a);
      const tipV = .36 * 3.45 * 14 * Math.cos(angle);
      for (const w of s.wings) {
        w.x1=w.x+w.side*14*sin; w.y1=w.y+14*cos;
        w.vx=w.side*cos*tipV; w.vy=-sin*tipV;
      }
    };
    moveWings(0);
    const activeBalls = () => s.balls.length || s.returns.length;
    const queueReturn = n => {
      // An earned ball is available to shoot/deposit only at the tray exit.
      nextReturn = Math.max(nextReturn, s.ticks+1);
      s.pending += n;
      for (let i=0; i<n; i++) {
        s.returns.push({at:nextReturn, dist:0, speed:48, x:d.returnRail[0][0], y:d.returnRail[0][1]});
        nextReturn += 72;
      }
    };
    const rail = d.returnRail.slice(1).map(([x,y],i) => {
      const [sx,sy]=d.returnRail[i];
      return {sx,sy,dx:x-sx,dy:y-sy,length:Math.hypot(x-sx,y-sy)};
    });
    const railLength = rail.reduce((len,r)=>len+r.length,0);
    // Gravity and drag along the return track, separate from the pin board.
    const stepReturns = () => {
      for (const b of s.returns) {
        if (b.at > s.ticks) break;
        let remaining=b.dist, seg=0;
        while (seg<rail.length && remaining>=rail[seg].length) remaining-=rail[seg++].length;
        if (seg===rail.length) continue;
        const r=rail[seg];
        b.speed+=(34 + 280*r.dy/r.length - .9*b.speed)*dt;
        b.dist+=b.speed*dt;
        b.x=r.sx+r.dx*remaining/r.length;
        b.y=r.sy+r.dy*remaining/r.length;
      }
      while (s.returns.length && s.returns[0].dist>=railLength) {
        s.returns.shift();
        s.pending--; s.left++;
        cue('return');
      }
    };
    const say = line => { s.last = line; s.lastAt = s.ticks; };
    const inLane = () => s.balls.some(b => b.track !== undefined);
    s.ready = () => s.phase === 'live' && s.left > 0 && s.feed === 1 && !inLane();
    s.press = () => {
      if (s.held || !s.ready()) return false;
      s.held = true;
      drawnAt = s.ticks;
      return true;
    };
    s.cancel = () => {
      if (!s.held) return;
      s.held = false;
      s.power = s.rod = 0;
    };
    s.release = (accessible = false) => {
      if (!s.held || !s.ready()) return false;
      if (!accessible && s.ticks - drawnAt < 12) {
        s.cancel();
        say('少し長く押して、離そう');
        return false;
      }
      // The stop preloads the spring. Compression sets the striking rod's
      // initial displacement, not a destination, prize or precomputed path.
      if (accessible) s.power = .58;
      s.held = false;
      s.left--;
      s.shots++;
      s.feed = 0;
      s.rod = s.power;
      s.balls.push({ id:s.shots, x:d.lane, y:d.launchY, track:0, speed:0,
        compression:.014 + .016*s.power, rodV:0, spin:0 });
      s.power = 0;
      return true;
    };
    s.deposit = () => {
      if (s.phase !== 'live' || mode !== 'free' || s.held || s.left < 2) return;
      const count = Math.min(5, s.left - 1);
      s.left -= count;
      s.bank += count;
      say(count + '球を預けたよ。預け' + s.bank + '球');
      cue('deposit');
    };
    s.finish = (reason = '終了') => {
      if (s.phase !== 'live') return;
      s.cancel();
      s.reason = reason;
      s.phase = activeBalls() ? 'draining' : 'over';
      deadline = s.ticks + hz*15;
    };
    const strike = (b, x, y, r, vx = 0, vy = 0, other = null) => {
      const dx = b.x - x, dy = b.y - y, gap = radius + r;
      const n2 = dx*dx + dy*dy;
      if (n2 >= gap*gap) return;
      const n = Math.sqrt(n2);
      const nx = n ? dx/n : 1, ny = n ? dy/n : 0;
      const share = other ? .5 : 1;
      const move = (gap - n + .001)*share;
      b.x += nx*move; b.y += ny*move;
      if (other) { other.x -= nx*move; other.y -= ny*move; }
      const closing = (vx - b.vx)*nx + (vy - b.vy)*ny;
      if (closing <= 0) return;
      const kick = closing * (other ? 1.76 : 1.51)*share;
      b.vx += nx*kick; b.vy += ny*kick;
      if (other) { other.vx -= nx*kick; other.vy -= ny*kick; }
      if (closing > 90 && s.ticks - impulseAt >= 14) {
        impulseAt = s.ticks;
        cue('tick', closing);
      }
    };
    const launchTrack = b => {
      // SI spring / rod. Four 960 Hz substeps, then a single contact impulse.
      if (b.compression > 0) {
        for (let i=0; i<4 && b.compression>0; i++) {
          b.rodV += (164*b.compression - .39*b.rodV) / .032 / 960;
          b.compression -= b.rodV/960;
          s.rod = clamp((b.compression - .014)/.016, 0, 1);
          if (b.compression <= 0) {
            b.speed = 520 * 1.52 * .032 / (.032+.0065) * b.rodV;
            cue('launch', b.speed);
          }
        }
        return;
      }
      const straight = d.launchY - d.bendY;
      const slope = clamp((b.track - straight)/d.bend, 0, Math.PI/2);
      b.speed -= (410*Math.cos(slope) + .085*b.speed)*dt;
      b.track += b.speed*dt;
      b.spin -= b.speed*dt/radius;
      if (b.track < straight) {
        b.y = d.launchY - b.track;
      } else {
        const theta = Math.min(s.tip, (b.track - straight)/d.bend);
        b.x = d.lane - d.bend * (1 - Math.cos(theta));
        b.y = d.bendY - d.bend * Math.sin(theta);
        // The rocking guide ends at the same angle drawn at the rail tip.
        if (theta >= s.tip) {
          b.vx = -b.speed * Math.sin(theta);
          b.vy = -b.speed * Math.cos(theta);
          delete b.track;
        }
      }
    };
    const step = () => {
      s.ticks++;
      if (mode === 'timed' && s.ticks === hz*60) s.finish('時間切れ');
      if (s.held) s.rod = s.power = Math.min(1, (s.ticks - drawnAt)/(hz*.95));
      if (s.phase === 'live' && s.left && !inLane())
        s.feed = Math.min(1, s.feed + 1/(s.shots ? 72 : 120));
      const angle = s.ticks*dt*3.45;
      s.tip = Math.PI/2 + .17 + .16*Math.sin(angle*.83);
      s.slider.x = 142 + Math.sin(angle)*23;
      s.slider.vx = Math.cos(angle)*23*3.45;
      moveWings(angle);
      if (s.pending) stepReturns();
      while (s.drops.length && s.ticks - s.drops[0].at > 72) s.drops.shift();
      for (const b of s.balls) {
        if (b.track !== undefined) { launchTrack(b); continue; }
        b.vy += 410*dt;
        b.vx *= 1 - .16*dt;
        b.x += b.vx*dt; b.y += b.vy*dt;
        b.spin += b.vx*dt/radius;
        if (b.x < 19) { b.x = 19; b.vx = Math.abs(b.vx)*.53; }
        if (b.x > 265) { b.x = 265; b.vx = -Math.abs(b.vx)*.53; }
        if (b.y < 19) { b.y = 19; b.vy = Math.abs(b.vy)*.4; }
        for (const p of d.pins) strike(b, p.x, p.y, p.r);
        strike(b, s.slider.x, s.slider.y, s.slider.r, s.slider.vx);
        for (const w of s.wings) {
          const dx=w.x1-w.x, dy=w.y1-w.y;
          const u=clamp(((b.x-w.x)*dx+(b.y-w.y)*dy)/196,0,1);
          strike(b,w.x+u*dx,w.y+u*dy,3.5,u*w.vx,u*w.vy);
        }
      }
      for (let i=0; i<s.balls.length; i++) {
        const b = s.balls[i];
        if (b.track !== undefined) continue;
        for (let j=0; j<i; j++) {
          const a = s.balls[j];
          if (a.track === undefined) strike(b, a.x, a.y, radius, a.vx, a.vy, a);
        }
      }
      // A slow pass over a well is captured. Pins, moving stud, artwork and
      // the settling animation cannot award a ball. Each ball exits once.
      for (let i=s.balls.length-1; i>=0; i--) {
        const b = s.balls[i];
        if (b.track !== undefined) continue;
        const mouth = clamp(10.2 - Math.hypot(b.vx, b.vy)*.012, 4.8, 10.2);
        const k = d.wells.findIndex(w => (w.x-b.x)**2 + (w.y-b.y)**2 < mouth*mouth);
        if (k < 0 && b.y < d.exitY) continue;
        s.balls.splice(i,1);
        s.drops.push({ ...b, k, at:s.ticks });
        if (k >= 0) {
          const n = d.wells[k].prize;
          s.pulse[k] = s.ticks;
          s.hits++; s.won += n; queueReturn(n);
          say('入賞！ ' + n + '球を払い出し中');
          cue('bell', n);
        } else {
          s.missed++;
          say('はずれ。強さを変えてみよう');
          cue('drain');
        }
      }
      if (s.phase === 'live' && !s.left && !activeBalls()) s.finish('持ち球終了');
      if (s.phase === 'draining' && s.ticks >= deadline && s.balls.length) {
        s.unresolved = s.balls.length;
        s.balls.length = 0;
      }
      if (s.phase === 'draining' && !activeBalls()) s.phase = 'over';
    };
    s.advance = elapsed => {
      if (elapsed <= 0 || !Number.isFinite(elapsed)) return;
      remainder += elapsed*hz;
      while (remainder + 1e-9 >= 1 && (s.phase === 'live' || s.phase === 'draining')) {
        remainder--;
        step();
      }
    };
    return s;
  }

  // Only the free-play cabinet shows these badges. A pulse exists only after
  // the native well capture has removed a real ball; the badge never pays out.
  const bellLamps = [[0,'左上'], [2,'中央'], [3,'左下']];
  const bellLampMask = s => s.mode === 'free' ? bellLamps.reduce(
    (mask,[well],i) => mask | ((s.pulse[well] !== undefined ? 1 : 0) << i),0) : 0;

  function makeBellPainter(canvas) {
    const d = bellDeck, W = 360, H = 400;
    const density = clamp(Math.ceil(window.devicePixelRatio || 1), 2, 3);
    const plate = document.createElement('canvas');
    plate.width = canvas.width = W*density;
    plate.height = canvas.height = H*density;
    let g = plate.getContext('2d');
    g.scale(density, density);
    // A single pinhole camera for the sloped wood, machined parts and contacts.
    const pt = (x,y,z=0) => {
      const k = .97 / (1 - ((y-205)*.5 + z*.866)/930);
      return { x:180+(x-160)*k, y:189+((y-205)*.866-z*.5)*k, k };
    };
    const shade = (grad, colors) => {
      colors.forEach((v,i) => grad.addColorStop(i/(colors.length-1),v));
      return grad;
    };
    const grad = (x,y,u,v,...colors) => shade(g.createLinearGradient(x,y,u,v),colors);
    const metal = (x,y,r) => grad(x-r,y-r,x+r,y+r,'#643d1b','#fff1a1','#ac6a2c','#fff8c3','#76451a');
    const ellipse = (x,y,rx,ry,color) => {
      g.beginPath(); g.ellipse(x,y,rx,ry,0,0,Math.PI*2);
      g.fillStyle = color; g.fill();
    };
    const path = (points,color,width) => {
      g.beginPath();
      for (const [i,p] of points.entries()) {
        const {x,y} = pt(...p);
        if (i) g.lineTo(x,y); else g.moveTo(x,y);
      }
      if (width) { g.strokeStyle=color; g.lineWidth=width; g.stroke(); }
      else { g.fillStyle=color; g.closePath(); g.fill(); }
    };
    const rect = (x,y,w,h,color,z=0) => path([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],color);
    function post(p, accent) {
      const base = pt(p.x,p.y), top = pt(p.x,p.y,11), x=top.x, y=top.y, r=p.r*top.k;
      ellipse(base.x+2,base.y+1,r*1.36,r*.86,'#3b180666');
      ellipse(base.x,base.y,r*1.12,r*.9,'#543018');
      path([[p.x,p.y,0],[p.x,p.y,11]],grad(x-r,y,x+r,y,'#4a3829','#efe7ce','#85755a','#482b18'),r*1.76);
      ellipse(x,y,r,r*.92,metal(x,y,r));
      ellipse(x,y,r*.85,r*.76,accent);
      ellipse(x-r*.19,y-r*.27,r*.41,r*.24,'#fffdf6d4');
    }
    function well(w) {
      const {x,y,k} = pt(w.x,w.y), r = 16.7*k;
      ellipse(x+1,y+2,r+2,.9*r+1,'#4d270d97');
      ellipse(x,y,r+1,.89*r+1,metal(x,y,r));
      ellipse(x,y,r-1,.89*r-1,w.ink);
      ellipse(x,y,r*.72,r*.635,grad(x,y-r*.6,x,y+r*.6,'#0f0a08','#251719','#604b3f'));
      ellipse(x,y+1,r*.64,r*.49,'#120f13');
      g.fillStyle='#fff6c1'; g.textBaseline='middle'; g.textAlign='center';
      g.font='900 '+(14*k)+'px system-ui';
      g.fillText('+'+w.prize,x,y+.6);
    }
    // Cabinet and a hand-plotted evening crossing on the backboard.
    g.fillStyle = grad(0,0,0,H,'#0b201d','#27564c','#0b231f');
    g.fillRect(0,0,W,H);
    path([[0,410],[320,410],[320,410,-22],[0,410,-22]],grad(0,377,0,398,'#92542c','#4e2115','#26130e'));
    rect(0,0,320,410,grad(12,20,334,384,'#71331a','#d88d47','#733119','#b97940','#3c170d'));
    rect(8,7,305,396,'#3a210e');
    rect(10,9,300,392,grad(25,80,285,341,'#e4a45a','#ffde92','#e6ad63','#f1c479','#b86c36'));
    g.save();
    rect(11,10,263,342,'#fce2ac0d'); g.clip();
    for (let i=0;i<172;i++) {
      const x=10+i*1.56, q=[];
      for (let y=0;y<400;y+=12) q.push([x+Math.sin(y/45+i*.073)*1.6+Math.sin(y/15+i*.3)*.28,y]);
      path(q,i%3?'#79401d15':'#fff2be3d',.37+i%4*.14);
    }
    // Under-glaze maritime illustration. Bright paint is kept behind the steel balls.
    rect(10,10,264,85,grad(0,40,0,100,'#127d85','#9dd3ba','#ffd28b'));
    const sun = pt(186,56);
    ellipse(sun.x,sun.y,16,14,'#fff6b7');
    path([[9,69],[32,53],[48,58],[65,43],[93,56],[113,55],[140,69],[164,63],[183,70],[226,48],[249,51],[278,39],[278,94],[8,94]],'#477775');
    path([[8,61],[24,66],[54,58],[85,70],[105,65],[142,79],[175,75],[214,69],[246,57],[280,64],[278,89],[9,87]],'#235354');
    rect(10,78,264,21,grad(0,87,0,106,'#136875','#6ca291','#c0b87e'));
    for (let j=0;j<22;j++) rect(13+(j*71)%248,80+(j*3)%16,7+j%13,.72,'#ffedb3bb');
    for (let i=0;i<4;i++) {
      const x=97+i*10,y=42+7*Math.sin(i*2);
      path([[x-4,y-2],[x,y],[x+3,y-3]],'#f9f3d0',1.2);
    }
    path([[38,78],[42,38],[53,38],[57,78]],'#f9e8bd');
    for (const y of [45,62]) rect(41,y,13,7,'#bc482b');
    rect(39,35,17,4,'#314d45');
    rect(42,28,11,7,'#ffc65c');
    path([[38,28],[48,20],[57,28]],'#be3a21');
    path([[139,80],[185,80],[177,86],[145,86]],'#9f3823');
    rect(143,75,34,5,'#fff6d3'); rect(153,70,17,6,'#fff6d3');
    for (let i=0;i<6;i++) rect(146+5*i,76,3,2,'#375356');
    path([[9,94],[49,99],[138,96],[221,98],[274,91]],'#ffdda1',2);
    for (const w of d.wells) {
      for (let j=0;j<16;j++) {
        const t=j*Math.PI/8;
        path([19,23+(j%2)*3].map(r=>[w.x+Math.cos(t)*r,w.y+Math.sin(t)*r]),'#85492691',1.2);
      }
    }
    for (const side of [0,1]) {
      const x = side ? 272 : 12, dir = side ? -1 : 1;
      path([[x,97],[x+14*dir,117],[x+6*dir,176],[x+18*dir,223],[x+7*dir,271],[x+23*dir,334],[x,346]],'#2a7164');
      path([[x,98],[x+11*dir,119],[x+4*dir,176],[x+14*dir,224],[x+4*dir,271],[x+18*dir,333]],'#ffe498',1.1);
    }
    for (let j=0;j<3;j++) {
      const y=231+j*7;
      for (const l of [45,205]) {
        const q=[];
        for(let i=0;i<=34;i++)q.push([l+i,y+1.2*Math.sin(i*.33)]);
        path(q,'#7e4b2f8c',1);
      }
    }
    g.restore();
    // Bounds, feed magazine, right guide and the starboard spring tube.
    const track = [[d.lane,394],[d.lane,d.bendY]];
    for (let i=1;i<=30;i++) {
      const a=Math.PI*i/60;
      track.push([d.lane-d.bend*(1-Math.cos(a)),d.bendY-d.bend*Math.sin(a)]);
    }
    g.lineJoin = g.lineCap = 'round';
    for (const [width,color] of [[29,'#59341d'],[26,'#ecc577'],[23,'#38261e'],[19,'#775438'],[12,'#a1754a']])
      path(track,color,width);
    for (const x of [6,278,314]) {
      const y=x===278?67:6;
      rect(x-3,y,7,404-y,grad(pt(x,y).x,38,pt(x,400).x,384,'#f8cf89','#a96c33','#c99559','#754025'),5);
      path([[x-2,y,6],[x-2,400,6]],'#fff4bb',1.1);
      path([[x+3,y,6],[x+3,400,6]],'#472814',1.4);
      for (const oy of [y+5,200,395]) {
        const a=pt(x,oy,6); ellipse(a.x,a.y,2.8,2.5,metal(a.x,a.y,3));
        path([[x-1,oy+1,6],[x+1,oy-1,6]],'#654127',.8);
      }
    }
    rect(6,0,308,10,grad(0,29,0,41,'#82401b','#f7c578','#703612'),6);
    rect(11,348,262,15,'#3a241a'); rect(14,350,256,11,'#180f0d');
    path([[11,349],[273,349]],'#b47644',1.4);
    path([[13,361],[272,361]],'#ffdf99',1.1);
    rect(10,364,264,38,grad(0,342,0,377,'#443127','#0a1c1c','#292620','#7c4b28'));
    rect(12,367,260,32,'#0c332e');
    const tray=[[61,382],[245,382],[263,374],[272,358],[280,343],[297,334]];
    path(d.returnRail,'#b98a52',17); path(d.returnRail,'#231613',14);
    // The payout magazine has its own covered exit, below the pin board.
    // Its lower edge also masks the first part of the real return track.
    const returnLipY=pt(33,366).y;
    path([[19,350],[40,350],[46,359],[45,368],[22,368],[17,359]],'#4c2b1d');
    path([[20,350,7],[41,350,7],[45,357,7],[44,365,4],[23,365,4],[18,357,7]],
      grad(0,returnLipY-25,0,returnLipY,'#f9dea1','#b78046','#6b4127'));
    path([[24,362],[42,362],[43,370],[25,370]],'#110f0c');
    path([[22,363,4],[44,363,4]],'#f3cc83',1.6);
    path([[24,370],[42,370]],'#745337',.9);
    path(tray,'#b98a52',24); path(tray,'#392619',22); path(tray,'#171516',18);
    for (let i=0;i<3;i++) path([[23+i*8,379],[28+i*8,383],[23+i*8,387]],'#f5c97f',2);
    path([[119,171],[165,171]],'#825327',7); path([[119,171],[165,171]],'#3a251e',4);
    for (const w of d.wells) well(w);
    for (const p of d.pins) post(p,['#c8432c','#0b667e','#b36c0e','#237457'][p.color]);
    // Narrow reflected strips along the cover; the moving ball stays bright.
    path([[33,15],[44,15],[18,176],[12,176]],'#fff7d321');
    path([[249,103],[254,103],[211,340],[206,340]],'#fff5df16');
    g = canvas.getContext('2d');
    g.scale(density,density);
    const lampBezels = bellLamps.map(([i,label]) => {
      const well=d.wells[i], p=pt(well.x,well.y);
      const x=p.x+31*p.k, y=p.y, rx=17.9*p.k, ry=15.8*p.k;
      return {p,x,y,rx,ry,label,
        edge:grad(p.x-rx,p.y-ry,p.x+rx,p.y+ry,'#5e3e24','#eee2ae','#bf995e','#5f3a23'),
        lit:grad(p.x-rx,p.y-ry,p.x+rx,p.y+ry,'#fffbda','#ffd870','#a66225','#fff2ad')};
    });
    function drawLamps(mask) {
      lampBezels.forEach(({p,x,y,rx,ry,label,edge,lit},i) => {
        const on=Boolean(mask&(1<<i));
        g.beginPath(); g.ellipse(p.x,p.y,rx,ry,0,0,Math.PI*2);
        if (on) {
          g.lineWidth=4.5*p.k; g.strokeStyle='#ffdc7588'; g.stroke();
        }
        g.lineWidth=2.25*p.k; g.strokeStyle=on?lit:edge; g.stroke();
        g.beginPath(); g.ellipse(p.x,p.y,rx+.8,ry+.8,0,3.67,5.12);
        g.lineWidth=p.k; g.strokeStyle=on?'#fff9d9':'#f1d8a2'; g.stroke();
        // Etched captions sit beside, never on top of, the actual capture hole.
        g.beginPath(); g.roundRect(x-12*p.k,y-7.5*p.k,24*p.k,15*p.k,2*p.k);
        g.fillStyle=on?'#ffdc82':'#24352d'; g.fill();
        g.lineWidth=.85*p.k; g.strokeStyle=on?'#fff1b6':'#e8c98a'; g.stroke();
        g.fillStyle=on?'#2a231b':'#fff0c2';
        g.font='700 '+(9.7*p.k)+'px system-ui'; g.textAlign='center'; g.textBaseline='middle';
        g.fillText(label,x,y+.25);
      });
    }
    function globe(x,y,spin=0,size=1,lift=9*size,shadow=true) {
      const a=pt(x,y), p=pt(x,y,lift), r=d.radius*p.k*size;
      if (shadow) ellipse(a.x+1.7,a.y+1.1,r*1.1,r*.7,'#27140773');
      ellipse(p.x,p.y,r+.4,r+.4,'#322729');
      ellipse(p.x,p.y,r,r,grad(p.x,p.y-r,p.x+r*.18,p.y+r,
        '#eaf9fc','#588694','#dff7ff','#fffcea','#253c44','#9f662e','#ffebad','#746e65','#374650'));
      const fresnel = g.createRadialGradient(p.x-r*.23,p.y-r*.28,r*.17,p.x,p.y,r);
      ellipse(p.x,p.y,r,r,shade(fresnel,['#ffffff4d','#ffffff00','#06172754','#091728c7']));
      ellipse(p.x-r*.34,p.y-r*.48,r*.31,r*.2,'#ffffff');
      ellipse(p.x+r*.36,p.y-r*.37,r*.11,r*.14,'#fcffff');
      ellipse(p.x+Math.cos(spin)*r*.6,p.y+Math.sin(spin)*r*.6,r*.07,r*.07,'#fffee3ba');
    }
    return (s,quiet) => {
      g.drawImage(plate,0,0,W,H);
      if (s.mode==='free') drawLamps(bellLampMask(s));
      const angle=s.tip, end=d.lane-d.bend;
      const tongue = [[end+9,11],[end,11],
        [end+(d.bend+10)*Math.cos(angle),d.bendY-(d.bend+10)*Math.sin(angle)]];
      path(tongue,'#593618',7); path(tongue,'#f0c174',4);
      post({x:end+9,y:14,r:3},'#bd3421');
      post(s.slider,'#c33127');
      for (const w of s.wings) {
        path([[w.x,w.y,4],[w.x1,w.y1,4]],'#643b20',8);
        path([[w.x,w.y,7],[w.x1,w.y1,7]],'#ffcb57',6);
        path([[w.x,w.y,10],[w.x1,w.y1,10]],'#fff3a2',2);
        post({x:w.x,y:w.y,r:3.5},'#a83b25');
      }
      const start=346+s.rod*22;
      path([[d.lane,start],[d.lane,397]],'#211916',9);
      for(let i=0;i<9;i++){
        const y=start+(394-start)*i/9;
        path([[289,y],[305,y+2]],'#241b18',3.5);
        path([[289,y-.6],[305,y+1.4]],'#e7e6d0',1.6);
        path([[292,y-.6],[297,y]],'#fff',1.45);
      }
      rect(287,start-4,20,7,grad(0,pt(0,start-4).y,0,pt(0,start+3).y,'#ffedbc','#875330','#f7cb81'));
      post({x:d.lane,y:399,r:10},'#ab251c');
      const stored = Math.min(10, s.left - (s.feed>0 ? 1 : 0));
      for(let i=0;i<stored;i++) globe(243-19*i,382,i*.8);
      for (const b of s.returns) {
        if (b.at>s.ticks) break;
        // The ball already exists in the solver. Only the portion past the
        // metal exit lip is visible; no added ball or delayed payout.
        if (b.dist<32) {
          g.save(); g.beginPath(); g.rect(0,returnLipY,W,H); g.clip();
          globe(b.x,b.y,b.dist/d.radius,.77);
          g.restore();
        } else globe(b.x,b.y,b.dist/d.radius,.77);
      }
      if (s.feed>0 && s.left) {
        const u=s.feed*3, t=Math.min(1,u), v=clamp(u-1,0,1), w=Math.max(0,u-2);
        globe(253+t*14+v*12+w*18,378-t*10-v*24-w*10,u*3);
      }
      if (!quiet) {
        s.pulse.forEach((at,index) => {
          const dt = (s.ticks-at)/150;
          if (dt>=1) return;
          const well=d.wells[index], p=pt(well.x,well.y);
          g.globalAlpha=1-dt;
          g.fillStyle='#fff5ce';
          g.strokeStyle='#7d3018';
          g.lineWidth=2.8;
          g.textAlign='center';
          g.font='900 18px system-ui';
          const score='+'+well.prize, y=p.y-19-24*dt;
          g.strokeText(score,p.x,y);
          g.fillText(score,p.x,y);
          g.globalAlpha=1;
        });
      }
      for (const b of s.drops) {
        const u=(s.ticks-b.at)/72;
        if (u>=1) continue;
        const hole=d.wells[b.k];
        if (!hole) {
          g.globalAlpha=1-u;
          globe(b.x,b.y+7*u,b.spin+u*2,1-u*u);
          g.globalAlpha=1;
          continue;
        }
        const fall=u*1.35;
        if (fall>=1) continue;
        const p=pt(hole.x,hole.y), r=16.7*p.k;
        const center=1-(1-Math.min(1,fall*2.2))**2;
        // The struck ball goes behind the well's lip, not toward the tray.
        // Leave air above the rim visible, and let the narrow bore mask the
        // rest as the ball drops beneath the face of the board.
        g.save();
        g.beginPath();
        g.rect(0,0,W,p.y);
        g.moveTo(p.x+r*.72,p.y);
        g.ellipse(p.x,p.y,r*.72,r*.635,0,0,Math.PI*2);
        g.clip();
        g.globalAlpha=1-clamp((fall-.36)/.64,0,1)*.93;
        globe(b.x+(hole.x-b.x)*center,b.y+(hole.y-b.y)*center,b.spin+fall*1.7,
          1-.12*fall,9-37*fall**1.5,false);
        g.restore();
      }
      for (const b of s.balls) globe(b.x,b.y,b.spin);
    };
  }

  function mountBell(host, { onBack, quiet, sfx }) {
    host.innerHTML = `
      <section id="bellCabinet" aria-label="スマートボール 瀬戸の鈴">
        <style>
        #bellCabinet{box-sizing:border-box;width:min(100%,455px);margin:auto;overflow:hidden;border:4px solid #884621;
          border-radius:20px;background:linear-gradient(100deg,#e2be82,#fff2cf 48%,#e4c28d);
          box-shadow:0 0 0 1px #eebe72,inset 0 0 0 2px #ffdc94,inset 0 0 11px #92511e;
          color:#173e34;font:700 13px/1.4 system-ui;font-variant-numeric:tabular-nums}
        #bellCabinet [hidden]{display:none!important}
        #bellCabinet button{box-sizing:border-box;cursor:pointer;min-height:44px;border:1px solid #a77f4d;
          border-radius:10px;background:linear-gradient(#fff3cd,#deb77d);font:inherit;
          color:#45341d;padding:4px 10px;box-shadow:0 2px #6c4b2b;touch-action:manipulation}
        #bellCabinet button:focus-visible{outline:3px solid #1077ab;outline-offset:2px}
        #bellCabinet button:active{transform:translateY(1px);box-shadow:none}
        #bellCabinet .bell-top{display:flex;align-items:center;justify-content:space-between;gap:5px;padding:6px 11px}
        #bellCabinet .bell-mark{font:bold 21px/1.1 serif;letter-spacing:.12em;color:#153d33}
        #bellCabinet .bell-mark i{font-style:normal;color:#a3341f}
        #bellCabinet .bell-top small{display:block;font:bold 9px/1.25 Georgia,serif;letter-spacing:.13em;color:#7d4427}
        #bellCabinet .bell-hud{display:grid;grid-template-columns:repeat(3,1fr);font-size:12px;align-items:center;
          margin:0 8px 5px;padding:5px 0;background:linear-gradient(#102e27,#205045);
          box-shadow:inset 0 2px 4px #041b1a;border:2px solid #92662c;border-radius:7px;color:#f4dfb0}
        #bellCabinet .bell-hud span{display:flex;align-items:baseline;justify-content:center;gap:.44em}
        #bellCabinet .bell-hud span+span{border-left:1px solid #dfd29a66}
        #bellCabinet .bell-hud b{font:700 22px/1.26 Georgia,serif;color:#ffedb3}
        #bellLamps{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:6px;
          min-height:24px;margin:0 8px 3px;padding:2px 7px;border:1px solid #855d35;
          border-radius:5px;background:#1c332a;color:#f0dfb6;font-size:11px}
        #bellLamps strong,#bellLamps li{white-space:nowrap}
        #bellLamps strong{font-weight:800}
        #bellLamps[data-complete="true"] strong{color:#ffe299}
        #bellLamps ul{display:flex;justify-content:flex-end;align-items:center;gap:clamp(3px,1.5vw,11px);
          min-width:0;margin:0;padding:0;list-style:none}
        #bellLamps li{font-size:11px;color:#efe6cc}
        #bellLamps li i{box-sizing:border-box;display:inline-grid;place-content:center;
          width:12px;height:12px;margin-right:2px;border:1px solid #bda67c;border-radius:50%;
          vertical-align:-1px;font:700 10px/1 system-ui;font-style:normal;color:#251d15}
        #bellLamps li[data-lit="true"] i{background:#ffde83;border-color:#ffe9b1}
        #bellLampsReadout{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
        #bellCabinet .bell-stage{position:relative;display:grid;place-items:center;background:#0d2a24;
          border-block:2px solid #68331e}
        /* Reserve the header, controls and room padding before fitting the 9:10 glass. */
        #bellBoard{--bell-trim:330px;display:block;height:auto;aspect-ratio:9/10;
          width:min(100%,max(212px,calc(90dvh - var(--bell-trim) - env(safe-area-inset-bottom,0px))))}
        #bellCard{position:absolute;width:min(91%,310px);box-sizing:border-box;display:grid;gap:10px;
          padding:16px 18px;border:2px solid #ae763b;border-radius:16px;box-shadow:0 12px 22px #1c120d70;
          background:linear-gradient(120deg,#fff6df,#fce7ba);text-align:center}
        #bellCard strong{font:bold 22px/1.3 serif;color:#183d30}
        #bellCard p{margin:0;white-space:pre-line;line-height:1.54;text-wrap:balance}
        #bellCard button{min-height:48px;font-size:15px}
        #bellCard #bellTimed{background:linear-gradient(#d24c30,#9d2e1c);color:#fff9e5;border-color:#7c2e20}
        #bellCard #bellFree{background:linear-gradient(#286655,#184237);color:#fff9e5;border-color:#14352c}
        #bellCabinet .bell-panel{padding:8px 12px 11px;display:grid;gap:7px}
        #bellCabinet .bell-row{display:grid;grid-template-columns:minmax(0,1fr) 85px;align-items:center;gap:12px}
        #bellCabinet .bell-meter{display:flex;justify-content:space-between;color:#5c351d}
        #bellCabinet .bell-track{height:9px;background:#725434;border-radius:8px;overflow:hidden;margin:3px 0 5px}
        #bellFill{height:100%;background:linear-gradient(90deg,#00847d,#f9cd49 65%,#d44220);transform-origin:left;transform:scaleX(0)}
        #bellCabinet #bellShoot{border:3px solid #fff0ba;border-radius:50%;min-height:69px;
          background:radial-gradient(ellipse at 41% 15%,#ffae7d,#d7381d 44%,#9c2616 71%,#63160f 91%);color:#fffaf1;
          font-size:17px;text-shadow:0 1px 1px #581208;box-shadow:0 3px #603720,0 0 0 2px #a97636;
          touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
        #bellCabinet #bellShoot[aria-pressed="true"]{box-shadow:0 0 0 2px #875528;transform:translateY(2px)}
        #bellCabinet #bellShoot[aria-disabled="true"]{background:linear-gradient(#97624b,#754231);text-shadow:none;font-size:14px}
        #bellStatus{display:block;min-height:1.4em;font-size:12px;overflow-wrap:anywhere}
        #bellCabinet .bell-actions{display:flex;gap:8px}
        #bellCabinet .bell-actions button{flex:1}
        #bellCabinet .bell-actions button:disabled{background:#dac6a9;color:#69533d;cursor:default}
        #bellCabinet .bell-note{font-size:11px;text-align:center;color:#593a22}
        @media(max-height:680px),(max-width:350px){
          #bellBoard{--bell-trim:294px}
          #bellCabinet .bell-panel{padding:5px 9px 8px;gap:4px}
          #bellCabinet .bell-top{padding:3px 9px}
          #bellCabinet .bell-hud{font-size:11px;margin:0 4px 2px;padding:2px 0}
          #bellCabinet .bell-hud b{font-size:18px}
          #bellCabinet .bell-row{grid-template-columns:minmax(0,1fr) 73px;gap:7px}
          #bellCabinet #bellShoot{min-height:59px;padding:3px}
          #bellCard{padding:10px 13px;gap:7px}
          #bellCard button{min-height:44px;font-size:14px}
          #bellCard strong{font-size:19px}
          #bellStatus{font-size:11px}
        }
        @media(max-height:600px) and (max-width:380px){#bellBoard{--bell-trim:276px}}
        </style>
        <div class="bell-top">
          <div class="bell-mark"><small>ONOMICHI • SMART BALL</small>瀬戸の<i>鈴</i></div>
          <button type="button" id="bellBack">台選びに戻る</button>
        </div>
        <div class="bell-hud">
          <span>残り<b id="bellClock">60秒</b></span>
          <span>持ち球<b id="bellLeft">30</b></span>
          <span><em id="bellStat" style="font-style:normal">預け</em><b id="bellCount">0</b></span>
        </div>
        <div id="bellLamps" hidden>
          <strong aria-hidden="true" id="bellLampTitle">3穴点灯 0/3</strong>
          <ul aria-hidden="true">${bellLamps.map(([,label])=>'<li><i></i>'+label+'</li>').join('')}</ul>
          <span id="bellLampsReadout" role="status" aria-live="polite" aria-atomic="true"></span>
        </div>
        <div class="bell-stage">
          <canvas id="bellBoard" role="img" aria-label="右のばねで球を弾く。中央は3球、周囲の4つの穴は各2球。手前の溝ははずれ。"></canvas>
          <div id="bellCard" role="group" aria-labelledby="bellHeading" aria-describedby="bellSummary">
            <strong id="bellHeading" role="heading" aria-level="2">30球からスタート</strong>
            <p id="bellSummary">中央は＋3球、周りは＋2球。
手前の溝ははずれ。</p>
            <button type="button" id="bellTimed">60秒チャレンジ</button>
            <button type="button" id="bellFree">時間無制限・球預けあり</button>
          </div>
        </div>
        <div class="bell-panel">
          <div class="bell-row" id="bellOperate" hidden>
            <div>
              <div class="bell-meter"><span>ばねの強さ</span><b id="bellPercent">0%</b></div>
              <div class="bell-track" aria-hidden="true"><div id="bellFill"></div></div>
              <span id="bellStatus" role="status" aria-live="polite" aria-atomic="true"></span>
            </div>
            <button type="button" id="bellShoot" aria-label="長押しして離すと発射。スペースキーでも操作" aria-pressed="false">発射</button>
          </div>
          <div class="bell-actions" id="bellActions" hidden>
            <button type="button" id="bellDeposit">5球預ける</button>
            <button type="button" id="bellFinish">終了して集計</button>
          </div>
          <div class="bell-note" id="bellNote">無料台 ｜ 毎回リセット・メダル交換なし</div>
        </div>
      </section>`;
    const $ = id => host.querySelector('#bell'+id);
    const root = $('Cabinet'), shoot = $('Shoot'), deposit = $('Deposit'), finish = $('Finish');
    const panel = $('Operate'), actions = $('Actions'), card = $('Card');
    const status = $('Status'), clock = $('Clock'), held = $('Left'), count = $('Count');
    const pct = $('Percent'), fill = $('Fill'), board = $('Board'), note = $('Note');
    const paint = makeBellPainter(board);
    const lamps=$('Lamps'), lampTitle=$('LampTitle'), lampReadout=$('LampsReadout');
    const lampIndicators=[...lamps.querySelectorAll('li')];
    let lastLamps=-1;
    const cue = (name, v) => {
      if (name === 'bell') sfx.smartPocketBell?.();
      else if (name === 'launch') sfx.tone?.(145+v*.1,.065,'triangle',.09,85);
      else if (name === 'tick') sfx.tone?.(1240+v,.032,'sine',.037,1120);
      else if (name === 'drain') sfx.tone?.(122,.07,'triangle',.05,60);
      else if (name === 'return') sfx.tone?.(1030,.054,'triangle',.043,505);
      else if (name === 'deposit') sfx.tone?.(460,.12,'sine',.05,820);
    };
    let s=createBellSession('preview'), last=performance.now(), owner=null, disposed=false;
    let readyAt=Infinity, pressedAt=0;
    const text = (el,value) => { if (el.textContent!==String(value)) el.textContent=value; };
    const updateLamps = () => {
      const mask=bellLampMask(s);
      if (lamps.hidden || lastLamps===mask) return;
      lastLamps=mask;
      let n=0;
      const litLabels=[];
      bellLamps.forEach(([,label],i) => {
        const lit=Boolean(mask&(1<<i)), item=lampIndicators[i];
        item.dataset.lit=String(lit);
        text(item.firstElementChild,lit?'✓':'');
        if (lit) { n++; litLabels.push(label); }
      });
      const all=mask===7;
      lamps.dataset.complete=String(all);
      text(lampTitle,all?'3穴達成':'3穴点灯 '+n+'/3');
      text(lampReadout,all?'左上、中央、左下の3穴をすべて点灯しました。':
        n+'/3点灯。'+(n?'点灯：'+litLabels.join('、')+'。':'左上・中央・左下に入ると点灯します。'));
    };
    const update = () => {
      updateLamps();
      const timed=s.mode==='timed', ending=s.phase==='draining';
      text(clock,timed ? Math.max(0,Math.ceil(60-s.ticks/240))+'秒' : '∞');
      text(held,s.left);
      text(count,timed ? s.hits : s.bank);
      if (s.phase==='over') {
        owner=null;
        panel.hidden=actions.hidden=true;
        text($('Heading'),s.reason+' ・ 合計'+(s.left+s.bank)+'球');
        text($('Summary'),s.shots+'球発射、'+s.hits+'回入賞（＋'+s.won+'球）\n手元'+s.left+'球・預け'+s.bank+'球'+
          (s.unresolved ? '\n時間内に決まらなかった球：'+s.unresolved : ''));
        text(note,'この回の記録です。メダルへの交換なし');
        card.hidden=false;
        $('Timed').focus({preventScroll:true});
        return;
      }
      const power=Math.round(s.power*100);
      if (pct.textContent!==power+'%') {
        text(pct,power+'%');
        fill.style.transform='scaleX('+s.power+')';
      }
      const ready=s.ready();
      if (!ready) readyAt=Infinity;
      else if (readyAt===Infinity) readyAt=performance.now();
      if (shoot.getAttribute('aria-disabled')!==String(!ready)) shoot.setAttribute('aria-disabled',String(!ready));
      if (shoot.getAttribute('aria-pressed')!==String(s.held)) shoot.setAttribute('aria-pressed',String(s.held));
      text(shoot,ending?'集計中':s.held?'離す':ready?'発射':s.left?'装填中':'待機中');
      text(status,ending?(s.pending?'最後の球を払い出し中…':'最後の球を集計中…'):s.held?(typeof owner==='number'?'離して発射・外すと取消':'離して発射・Escで取消'):s.last && s.ticks-s.lastAt<260?s.last:
        ready?'長押しして離す（Space）':s.left?'発射口へ球を送っています':s.pending?'球を払い出し中':'盤上の球を待っています');
      finish.disabled=ending;
      if (!timed) {
        deposit.disabled=ending || s.held || s.left<2;
        text(deposit,s.left<2?'預ける':Math.min(s.left-1,5)+'球預ける');
      }
    };
    const start = mode => {
      if (disposed || !['preview','over'].includes(s.phase)) return;
      // Optional sound may be unavailable without interrupting a physical step.
      s=createBellSession(mode,(name,v) => { try { cue(name,v); } catch (_) {} });
      last=performance.now(); owner=null;
      card.hidden=true;
      panel.hidden=actions.hidden=false;
      deposit.hidden=mode==='timed';
      lamps.hidden=mode!=='free';
      lastLamps=-1;
      if (mode==='free') board.setAttribute('aria-label',
        '右のばねで球を弾く。左上・中央・左下の穴に入るとランプが点灯。中央は3球、周囲は各2球。');
      else board.setAttribute('aria-label',
        '右のばねで球を弾く。中央は3球、周囲の4つの穴は各2球。手前の溝ははずれ。');
      text($('Stat'),mode==='timed'?'入賞':'預け');
      text(note,mode==='timed'?'無料台 ｜ 盤上の球を最長15秒集計し、払い出し後に終了':'無料台 ｜ 押す長さを変えて3穴を狙おう。預け球はこの回だけ');
      update();
      paint(s,quiet());
      shoot.focus({preventScroll:true});
    };
    const sync = () => {
      const now=performance.now();
      if (!disposed && !document.hidden && (s.phase==='live'||s.phase==='draining')) {
        s.advance((now-last)/1000);
        update();
      }
      last=now;
    };
    function begin(id, event) {
      // A queued press cannot borrow the frame in which the ball arrives.
      // Both the displayed state and the original input time must be ready.
      const at=event.timeStamp || performance.now();
      if (disposed || owner!==null || !s.ready() || at < readyAt) return false;
      sync();
      if (!s.press()) return false;
      pressedAt=at;
      owner=id; update(); return true;
    }
    function cancel() {
      owner=null; s.cancel();
      if (s.phase==='live') update();
    }
    function release(id, event) {
      if (owner!==id) return;
      if ((event.timeStamp || performance.now()) - pressedAt < 50) { cancel(); return; }
      sync();
      owner=null;
      s.release();
      if (s.phase==='live') update();
    }
    const visibility = () => { last=performance.now(); cancel(); };
    shoot.oncontextmenu=e=>e.preventDefault();
    shoot.onpointerdown=e=>{
      if (e.isPrimary && e.button===0 && begin(e.pointerId,e)) {
        shoot.setPointerCapture(e.pointerId);
        shoot.focus({preventScroll:true});
      }
    };
    shoot.onpointerup=e=>{
      if (owner!==e.pointerId) return;
      const area=shoot.getBoundingClientRect();
      if (e.clientX<area.left || e.clientX>area.right || e.clientY<area.top || e.clientY>area.bottom) {
        cancel(); return;
      }
      release(e.pointerId,e);
    };
    shoot.onlostpointercapture=shoot.onpointercancel=e=>{ if (owner===e.pointerId) cancel(); };
    shoot.onkeydown=e=>{
      if (e.key==='Escape' && owner!==null) {
        // Cancel the pull before the facility's Escape-to-leave handler runs.
        e.preventDefault(); e.stopPropagation(); cancel(); return;
      }
      if (e.key!==' ' && e.key!=='Enter') return;
      e.preventDefault();
      if (!e.repeat) begin(e.key,e);
    };
    shoot.onkeyup=e=>release(e.key,e);
    shoot.onblur=cancel;
    // A screen reader's activation need not produce pointer/key events.
    shoot.onclick=e=>{
      if (e.detail===0 && begin('assist',e)) {
        owner=null;
        s.release(true);
        update();
      }
    };
    $('Timed').onclick=()=>start('timed');
    $('Free').onclick=()=>start('free');
    $('Back').onclick=()=>onBack();
    deposit.onclick=()=>{
      sync();
      if (s.phase!=='live') return;
      s.deposit(); update();
      shoot.focus({preventScroll:true});
    };
    finish.onclick=()=>{
      sync();
      if (s.phase!=='live') return;
      cancel(); s.finish(); update();
    };
    paint(s,quiet());
    $('Timed').focus({preventScroll:true});
    window.addEventListener('blur',cancel);
    document.addEventListener('visibilitychange',visibility);
    return {
      frame() {
        if (disposed || document.hidden || s.phase==='preview'||s.phase==='over') return;
        sync(); paint(s,quiet());
      },
      dispose() {
        disposed=true; owner=null;
        window.removeEventListener('blur',cancel);
        document.removeEventListener('visibilitychange',visibility);
        root.remove();
      }
    };
  }

  window.__JUN_CENTER = { openCenter };
})();
