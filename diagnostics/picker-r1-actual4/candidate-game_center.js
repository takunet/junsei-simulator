(function(){
'use strict';// Actual expanding rectangular clearing blade, independent of
// ordinary pusher stroke. Exact front/side/corner swept disc collision.
const EPS=1e-10,C={x:0,z:2.90+.146+.012,r:.146,height:.045},HALF=C.r+.016,BACK=2.612,TARGET=C.z+C.r+.008,SPEED=.24;
function closest(p,front){const x=p.x,z=p.z,qx=Math.max(-HALF,Math.min(HALF,x)),qz=Math.max(BACK,Math.min(front,z)),dx=x-qx,dz=z-qz,l=Math.hypot(dx,dz);if(l>EPS)return{signed:l,normal:[dx/l,dz/l],point:{x:qx,z:qz},feature:qz===front?(Math.abs(qx)===HALF?'front-corner':'front'):Math.abs(qx)===HALF?'side':'back'};const opts=[{d:front-z,n:[0,1],point:{x,z:front},feature:'front'},{d:HALF-x,n:[1,0],point:{x:HALF,z},feature:'side'},{d:HALF+x,n:[-1,0],point:{x:-HALF,z},feature:'side'},{d:z-BACK,n:[0,-1],point:{x,z:BACK},feature:'back'}].sort((a,b)=>a.d-b.d);const q=opts[0];return{signed:-q.d,normal:q.n,point:q.point,feature:q.feature};}
function move({from,to,vel,r,front0,front1,dt,correctionOnly=false}){if(![from.x,from.z,to.x,to.z,vel.x,vel.z,r,front0,front1,dt].every(Number.isFinite)||r<=0||dt<=0||front0<BACK-EPS||front1<BACK-EPS)throw Error('finite clearing motion');const wallV=(front1-front0)/dt;
 // Conservative swept bounding box: outside bodies return the exact same
 // original pose/velocity as the detailed kernel, no numerical changes.
 if(Math.max(from.x,to.x)<-HALF-r||Math.min(from.x,to.x)>HALF+r||Math.max(from.z,to.z)<BACK-r||Math.min(from.z,to.z)>Math.max(front0,front1)+r)return{to,vel,hit:null};
 // Positional overlap corrections are explicitly separate from actual contacts.
 const correct=(p,v,front)=>{const q=closest(p,front),g=q.signed-r;if(g>=-EPS)return{to:p,vel:v,hit:null};const [nx,nz]=q.normal,wall=q.feature.startsWith('front')?wallV:0,rel=v.x*nx+(v.z-wall)*nz,j=-Math.min(0,rel);return{to:{x:p.x-g*nx,z:p.z-g*nz},vel:{x:v.x+j*nx,z:v.z+j*nz},hit:null,correction:{amount:-g,normal:q.normal,feature:q.feature,point:q.point}};};
 if(correctionOnly)return correct(to,vel,front1);const q0=closest(from,front0);if(q0.signed<r-EPS){const c=correct(from,vel,front0);const end={x:c.to.x+(to.x-from.x),z:c.to.z+(to.z-from.z)},p=move({from:c.to,to:end,vel:c.vel,r,front0,front1,dt});return{...p,initialCorrection:c.correction,correction:!p.correction||c.correction.amount>p.correction.amount?c.correction:p.correction};}const dx=to.x-from.x,dz=to.z-from.z,fd=front1-front0,candidates=[];
 const put=(t,n,point,feature)=>{if(t>=-EPS&&t<=1+EPS)candidates.push({t:Math.max(0,Math.min(1,t)),n,point,feature});};
 // Moving front face, complete finite width.
 const g0=from.z-front0-r,g1=to.z-front1-r;if(g0>=-EPS&&g1<0&&g1<g0){const t=g0/(g0-g1),x=from.x+dx*t;if(Math.abs(x)<=HALF+EPS)put(t,[0,1],{x,z:front0+fd*t},'front');}
 // Rear face and rounded rear corners are also real solid boundaries.
 const gB=BACK-from.z-r,gB1=BACK-to.z-r;if(gB>=-EPS&&gB1<0&&gB1<gB){const t=gB/(gB-gB1),x=from.x+dx*t;if(Math.abs(x)<=HALF+EPS)put(t,[0,-1],{x,z:BACK},'back');}
 for(const sign of [-1,1]){const x=from.x-sign*HALF,z=from.z-BACK,A=dx*dx+dz*dz,B=x*dx+z*dz,Q=x*x+z*z-r*r,D=B*B-A*Q;if(A<1e-20||B>=0||D<0||Q< -EPS)continue;const t=(-B-Math.sqrt(D))/A,xx=x+dx*t,zz=z+dz*t;if(sign*xx>=-EPS&&zz<=EPS)put(t,[xx/r,zz/r],{x:sign*HALF,z:BACK},'back-corner');}
 // Stationary sides, extended to the same true moving front.
 for(const sign of [-1,1]){const a=sign*from.x-HALF-r,b=sign*to.x-HALF-r;if(a>=-EPS&&b<0&&b<a){const t=a/(a-b),z=from.z+dz*t;if(z>=BACK-EPS&&z<=front0+fd*t+EPS)put(t,[sign,0],{x:sign*HALF,z},'side');}}
 // Rounded Minkowski boundary at either moving front corner.
 for(const sign of [-1,1]){const x=from.x-sign*HALF,z=from.z-front0,vx=dx,vz=dz-fd,A=vx*vx+vz*vz,B=x*vx+z*vz,Q=x*x+z*z-r*r,D=B*B-A*Q;if(A<1e-20||B>=0||D<0||Q< -EPS)continue;const t=(-B-Math.sqrt(D))/A,xx=x+vx*t,zz=z+vz*t;if(sign*xx>=-EPS&&zz>=-EPS)put(t,[xx/r,zz/r],{x:sign*HALF,z:front0+fd*t},'front-corner');}
 if(!candidates.length)return correct(to,vel,front1);candidates.sort((a,b)=>a.t-b.t);const h=candidates[0],x=from.x+dx*h.t,z=from.z+dz*h.t,nx=h.n[0],nz=h.n[1],vWall=h.feature.startsWith('front')?wallV:0,rel=vel.x*nx+(vel.z-vWall)*nz,j=-1.04*Math.min(0,rel),nv={x:vel.x+j*nx,z:vel.z+j*nz},rem=dt*(1-h.t),raw={x:x+nv.x*rem,z:z+nv.z*rem},end=correct(raw,nv,front1),energyBefore=.5*(vel.x*vel.x+vel.z*vel.z),energyAfter=.5*(nv.x*nv.x+nv.z*nv.z),work=j*nz*vWall;
 return{...end,hit:{fraction:h.t,point:h.point,normal:h.n,feature:h.feature,contactCenter:{x,z},front:front0+fd*h.t,wallVelocity:vWall,relative:rel,impulse:j,energyBefore,energyAfter,work,from,to,actualRemainder:raw}};}
// Pure position constraint: the actual projection ends at FIRST legal
// contact, never the hypothetical post-impact remainder. Preserve original
// displacement after correcting tiny input roundoff, and use the actual
// world contact center rather than reapplying a fraction to an old origin.
function clip({from,to,r,front}){const d={x:to.x-from.x,z:to.z-from.z},q=closest(from,front),g=q.signed-r;let start=from,correction=null;if(g<0){const n=q.normal;start={x:from.x+(1e-10-g)*n[0],z:from.z+(1e-10-g)*n[1]};correction={amount:-g,normal:n,feature:q.feature,point:q.point};}const end={x:start.x+d.x,z:start.z+d.z},p=move({from:start,to:end,vel:d,r,front0:front,front1:front,dt:1});if(p.hit){const h=p.hit;return{to:{x:h.contactCenter.x+h.normal[0]*1e-10,z:h.contactCenter.z+h.normal[1]*1e-10},hit:h,correction};}return{to:p.to,hit:null,correction:!p.correction||correction&&correction.amount>=p.correction.amount?correction:p.correction};}
// Actual top contact of a horizontal finite cylinder against a moving
// rectangular blade. A footprint that already leaves before its vertical
// crossing has no top contact and must not be horizontally projected.
function roofCross({from,to,r,h,front0,front1,height0,height1}){const g0=from.y-h-height0,g1=to.y-h-height1;if(g0< -EPS||g1>=0||g0<=g1)return null;const t=Math.max(0,Math.min(1,g0/(g0-g1))),x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t,f=front0+(front1-front0)*t;if(closest({x,z},f).signed>=r+EPS)return null;return{fraction:t,x,z,front:f,height:height0+(height1-height0)*t};}
function sideAllowed({fromY,toY,h,height0,height1,fraction}){const y=fromY+(toY-fromY)*fraction,top=height0+(height1-height0)*fraction;return y-h<top-EPS&&y+h>EPS&&top>EPS;}
function plan(front,dt,pusherFront){const from=Math.max(front,pusherFront),to=Math.min(TARGET,Math.max(from,from+SPEED*dt));return{front0:from,front1:to,dt,half:HALF,back:BACK,target:TARGET,height:C.height};}
// A floor-supported sphere contacts a short vertical blade at the
 // actual spherical cross-section below its equator, not its full radius.
 function sphereSideRadius(r,h){const dy=Math.max(0,r-h);return dy>=r?0:Math.sqrt(Math.max(0,r*r-dy*dy));}
 window.__JUN_SWEEP_COLLAR={move,clip,roofCross,sideAllowed,closest,plan,sphereSideRadius,C,HALF,BACK,TARGET,SPEED};

})();
/* 床下の実リングを回旋しながら同じ座標へ底積み。会計・セーブ・描画なし。 */
((root)=>{
  'use strict';
  const STEP=1/120,THICK=.0063,DIAM=.096,R=DIAM/2,RING=.098,STAGGER=Math.PI*24/180;
  const MAX=1000,STATIONS=3,STRIDE=4;
  const DRIVE=Object.freeze({climbTicks:8,seatingTicks:2,twistDegrees:9});
  const eased=p=>p*p*(3-2*p);
  const DEFAULT=Object.freeze({mainHalf:1.36,mainBack:.34,mainLip:3.78,mainY:0,carriageForward:2.90});
  const HATCH=Object.freeze({x:0,z:3.08}),FRONT_CLEARANCE=.012;
  const id=x=>typeof x==='string'&&/^[a-zA-Z0-9:_-]{1,64}$/.test(x);
  const finite=Number.isFinite,xy=p=>p&&finite(p.x)&&finite(p.z);
  const CROWN=Object.freeze([0,3,1,4,2,5]);
  const LIMITS=Object.freeze({step:STEP,thickness:THICK,diameter:DIAM,radius:R,orbit:RING,outerRadius:RING+R,
    width:2*DEFAULT.mainHalf,maxPerTower:MAX,stationCount:1,maxQueuedTowers:STATIONS,poseStride:STRIDE,drive:DRIVE});
  function makePlan({awardId,pieces,towers:reserved}={}){
    if(reserved!==undefined&&(!Array.isArray(reserved)||reserved.length<1||reserved.length>STATIONS||
      reserved.some(t=>!t||!id(t.towerId)||t.towerId===awardId||!Array.isArray(t.pieces))||
      new Set(reserved.map(t=>t.towerId)).size!==reserved.length))throw Error('rise: invalid reserved tower authorities');
    const ordered=reserved?.flatMap(t=>t.pieces);
    if(reserved&&pieces&&(pieces.length!==ordered.length||pieces.some((p,i)=>p.medalId!==ordered[i].medalId||p.amount!==ordered[i].amount)))
      throw Error('rise: explicit manifest disagrees with reserved IDs');
    pieces=pieces??ordered;
    if(!id(awardId)||!Array.isArray(pieces)||pieces.length<1||pieces.length>MAX*STATIONS)throw Error('rise: invalid/overcapacity manifest');
    if(reserved&&(reserved.length!==Math.ceil(pieces.length/MAX)||reserved.some((t,i)=>t.pieces.length!==Math.min(MAX,pieces.length-i*MAX))))
      throw Error('rise: non-canonical reserved partition');
    const seen=new Set(),p=pieces.map((piece,ordinal)=>{
      if(!piece||!id(piece.medalId)||piece.amount!==1||seen.has(piece.medalId))throw Error('rise: duplicate or invalid exact medal id');
      seen.add(piece.medalId);
      return Object.freeze({medalId:piece.medalId,amount:1,ordinal});
    });
    let chunk=0;const towers=[];
    for(let off=0;off<p.length;off+=MAX){
      const coinList=p.slice(off,off+MAX),count=coinList.length;
      const first=count%6,full=Math.floor(count/6);
      let cursor=0;const upside=[];
      function row(level,n,crown){
        const pieces=[];
        for(let j=0;j<n;j++){
          const slot=crown?CROWN[j]:j;
          const rad=full===0&&n===1?0:RING,angle=slot*Math.PI/3+(level%2)*STAGGER;
          pieces.push(Object.freeze({...coinList[cursor++],level,slot,dx:rad*Math.cos(angle),dz:rad*Math.sin(angle)}));
        }
        return Object.freeze({level,crown,pieces:Object.freeze(pieces)});
      }
      if(first)upside.push(row(full,first,true));
      for(let level=full-1;level>=0;level--)upside.push(row(level,6,false));
      if(cursor!==count)throw Error('rise: incomplete manifest');
      const external=reserved?.[chunk],towerId=external?.towerId??(awardId+':t'+(chunk+1));
      if(!id(towerId))throw Error('rise: derived tower id exceeds authority bounds');
      if(external?.liftLayers&&(!Array.isArray(external.liftLayers)||external.liftLayers.length!==upside.length||
        external.liftLayers.some((rr,i)=>!Array.isArray(rr)||rr.length!==upside[i].pieces.length||
          rr.some((m,j)=>m?.medalId!==upside[i].pieces[j].medalId||m.amount!==1))))
        throw Error('rise: external row manifest disagrees with physical construction');
      towers.push(Object.freeze({towerId,index:chunk++,count,fullLayers:full,
        crownCount:first,height:upside.length*THICK,radius:full||count>1?RING+R:R,
        pieces:Object.freeze(coinList),rowsBuildOrder:Object.freeze(upside),rowsBottomUp:Object.freeze(upside.slice().reverse())}));
    }
    return Object.freeze({awardId,total:p.length,pieces:Object.freeze(p),towers:Object.freeze(towers)});
  }
  function planInvariant(plan){
    if(!plan||!Array.isArray(plan.towers)||!id(plan.awardId))throw Error('rise: plan required');
    const exact=makePlan(plan);
    if(plan.towers.length!==exact.towers.length||
        plan.towers.some((t,i)=>t.towerId!==exact.towers[i].towerId||t.count!==exact.towers[i].count))
      throw Error('rise: invalid derived partitions');
    return exact;
  }
  function makeRise({plan,field,lift=HATCH,targets,rowTicks=DRIVE.climbTicks,
    seatingTicks=DRIVE.seatingTicks,twistDegrees=DRIVE.twistDegrees}={}){
    const p=planInvariant(plan),B={...DEFAULT,...field},apertureRadius=RING+R;
    if(![B.mainHalf,B.mainLip,B.mainBack,B.mainY,B.carriageForward].every(finite)||B.mainLip<=B.mainBack||
      !xy(lift)||!Number.isSafeInteger(rowTicks)||rowTicks<2||rowTicks>120||
      !Number.isSafeInteger(seatingTicks)||seatingTicks<0||seatingTicks>60||
      !finite(twistDegrees)||twistDegrees<0||twistDegrees>12)throw Error('rise: invalid lift geometry');
    if(targets!==undefined&&(!Array.isArray(targets)||targets.length!==p.towers.length||
      targets.some(q=>!xy(q)||q.x!==lift.x||q.z!==lift.z)))throw Error('rise: no lateral tower transfer');
    if(Math.abs(lift.x)+apertureRadius>B.mainHalf||lift.z+apertureRadius>B.mainLip||
      lift.z-apertureRadius<B.mainBack||lift.z-apertureRadius<B.carriageForward+FRONT_CLEARANCE-1e-12)
      throw Error('rise: aperture overlaps deck boundary or pusher stroke');
    const aperture=Object.freeze({x:lift.x,z:lift.z,radius:apertureRadius,
      width:apertureRadius*2,depth:apertureRadius*2,clearance:lift.z-apertureRadius-B.carriageForward});
    const states=p.towers.map(t=>({tower:t,phase:'queued',build:0,up:0,lifting:false,dwell:0,x:lift.x,z:lift.z,receipt:null,blocked:null}));
    const twist=twistDegrees*Math.PI/180;
    const angularPosition=(row,u)=>u>=1||twist===0?0:(row.level%2?1:-1)*twist*(1-eased(u));
    let active=0,tickNo=0,lastEvent=null;
    const events=[];
    function notify(type,s,extra={}){
      lastEvent={type,tick:tickNo,towerId:s.tower.towerId,...extra};events.push(lastEvent);
    }
    function frozenPose(s,point,plane=0){
      return Object.freeze({x:point.x,y:B.mainY+plane,z:point.z,radius:s.tower.radius,height:s.tower.height});
    }
    function risingPose(s,u,row){
      return Object.freeze({...frozenPose(s,s,(eased(u)-1)*THICK),yaw:angularPosition(row,u)});
    }
    function finishSeating(s){
      const t=s.tower,r=t.rowsBuildOrder[s.build-1];
      notify('row-settled',s,{level:r.level,count:r.pieces.length,yaw:0});
      if(s.build===t.rowsBuildOrder.length){
        s.phase='await-receipt';notify('height-complete',s,{count:t.count,height:t.height});
      }
    }
    function block(s,why){
      if(s.blocked!==why)notify('blocked',s,{why});
      s.blocked=why;
    }
    function tick({canLift,acceptTower}={}){
      tickNo++;
      const s=states[active];
      if(!s)return false;
      const t=s.tower;
      if(s.phase==='queued'||s.phase==='lifting'){
        if(s.dwell>0){
          if(--s.dwell===0)finishSeating(s);
          return true; // actual pose is stationary while the collar seats
        }
        const u=s.up/rowTicks,next=Math.min(1,(s.up+1)/rowTicks),r=t.rowsBuildOrder[s.build];
        const witness=Object.freeze({towerId:t.towerId,priorTowerId:states[active-1]?.tower.towerId??null,
          firstInShaft:s.build===0&&!s.lifting,
          from:risingPose(s,u,r),to:risingPose(s,next,r),aperture,
          nextRow:Object.freeze(r.pieces.map(c=>c.medalId)),presentlyAbove:s.build*THICK,openingRadius:apertureRadius});
        if(active>0&&typeof canLift!=='function'){
          block(s,'prior-tower-occupancy');return false; // receiving an earlier tower is not evidence that it moved
        }
        if(typeof canLift==='function'&&canLift(witness)!==true){
          block(s,'lift-aperture');return false;
        }
        if(s.phase==='queued'){s.phase='lifting';notify('lift-start',s);}
        s.blocked=null;s.up++;s.lifting=true;
        if(s.up===rowTicks){
          s.up=0;s.lifting=false;s.build++;s.dwell=seatingTicks;
          notify('row-raised',s,{level:r.level,count:r.pieces.length,medalIds:r.pieces.map(c=>c.medalId)});
          if(!s.dwell)finishSeating(s);
        }
        return true;
      }
      if(s.phase==='await-receipt'){
        const handoff=Object.freeze({awardId:p.awardId,tower:t,pose:frozenPose(s,s),step:STEP});
        if(typeof acceptTower!=='function'||acceptTower(handoff)!==true){
          block(s,'placement-receipt');return false; // No loss of ID based on a non-authoritative acknowledgement.
        }
        s.blocked=null;s.phase='parked';s.receipt=tickNo;active++;notify('parked',s,{count:t.count});return true;
      }
      return false;
    }
    function visitPoses(fn,{includeUnder=false}={}){
      const s=states[active];
      if(!s)return 0;
      const n=s.tower.rowsBuildOrder.length;let delivered=0;
      // Inversed build order lets the top stay top as the next full layer rises from below.
      const shown=s.build+(s.lifting?1:0),u=s.lifting?s.up/rowTicks:0,frac=eased(u);
      for(let i=0;i<shown;i++){
        const row=s.tower.rowsBuildOrder[i],offset=(s.build-1-i+frac)*THICK;
        if(!includeUnder&&offset<-THICK+1e-10)continue;
        const y=B.mainY+THICK*.5+offset;
        if(s.lifting&&i===s.build){
          // Only the collar's real new group rotates. Already-supported
          // medals rise on the same ledge without spinning beneath the crown.
          const angle=angularPosition(row,u),c=Math.cos(angle),d=Math.sin(angle);
          for(const coin of row.pieces){
            const x=s.x+c*coin.dx-d*coin.dz,z=s.z+d*coin.dx+c*coin.dz;
            fn(coin.ordinal,x,y,z,coin,angle);delivered++;
          }
        }else for(const coin of row.pieces){fn(coin.ordinal,s.x+coin.dx,y,s.z+coin.dz,coin,0);delivered++;}
      }
      if(shown>n)throw Error('rise: rendering invariant');
      return delivered;
    }
    function fillPoses(buffer,opts){
      if(!(buffer instanceof Float32Array||buffer instanceof Float64Array))throw Error('rise: numeric pose buffer required');
      let i=0;visitPoses((ordinal,x,y,z)=>{
        if(i+STRIDE>buffer.length)throw Error('rise: short pose buffer');
        buffer[i++]=ordinal;buffer[i++]=x;buffer[i++]=y;buffer[i++]=z;
      },opts);return i/STRIDE;
    }
    function observeState(s){
        const u=s.up/rowTicks,next=s.lifting?s.tower.rowsBuildOrder[s.build]:null;
        const rowPhase=s.dwell?'seating':s.lifting?'climbing':'waiting';
        return {towerId:s.tower.towerId,count:s.tower.count,phase:s.phase,raised:s.build,layers:s.tower.rowsBuildOrder.length,
          up:eased(u),rowClock:u,rowPhase,yaw:next?angularPosition(next,u):0,seatingTicksLeft:s.dwell,
          x:s.x,z:s.z,receipt:s.receipt,blocked:s.blocked};
    }
    function inspectState(index){
      const s=states[index];return s?observeState(s):undefined;
    }
    function inspect(){
      const owners={magazine:0,onLift:0,accepted:0};
      const snapshot=states.map(s=>{
        const built=s.tower.rowsBuildOrder.slice(0,s.build+(s.lifting?1:0)).reduce((n,r)=>n+r.pieces.length,0);
        if(s.receipt!==null)owners.accepted+=s.tower.count;
        else {owners.onLift+=built;owners.magazine+=s.tower.count-built;}
        return observeState(s);
      });
      return {awardId:p.awardId,tick:tickNo,total:p.total,geometry:{...B},aperture:{...aperture},owners,states:snapshot,
        lastEvent:lastEvent?{...lastEvent, ...(lastEvent.medalIds?{medalIds:[...lastEvent.medalIds]}:{})}:null};
    }
    function drain(){return events.splice(0).map(e=>({...e,...(e.medalIds?{medalIds:[...e.medalIds]}:{})}));}
    return Object.freeze({tick,inspect,inspectState,visitPoses,fillPoses,drain});
  }
  const api=Object.freeze({makePlan,makeRise,LIMITS});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_TOWER_FLOOR_RISE=api;
})(typeof window==='object'?window:null);

(function(){
'use strict';
// Physical central storage collar and real floor-rise reservation. The
// collar has an outer cylindrical wall; during a tower departure its front
// half opens. No money or lottery behavior lives in this module.
const sweep=window.__JUN_SWEEP_COLLAR,rise=window.__JUN_TOWER_FLOOR_RISE,SX=.72/154,SZ=.288/34,H=.00315,R=.048,C={x:0,z:2.90+.146+.012,r:.146,height:.045},EPS=1e-9;
const X=x=>(x-180)*SX,Z=y=>2.612+(y-87)*SZ,oldX=x=>180+x/SX,oldZ=z=>87+(z-2.612)/SZ;
function clearCircle(q,r=C.r){const x=q.x-C.x,z=q.z-C.z,d=r+q.r-EPS;return Math.abs(x)>=d||Math.abs(z)>=d||Math.hypot(x,z)>=d;}
const guarded=(x,z,mode)=>mode==='closed'||mode==='rear'&&z<=C.z+EPS;
function guardMove({from,to,vel,r,mode='closed'}={}){
 if(mode==='open')return {to,vel,hit:null};const a=[from.x-C.x,from.z-C.z],b=[to.x-from.x,to.z-from.z],rad=C.r+r,rr=rad*rad,bb=b[0]*b[0]+b[1]*b[1],ab=a[0]*b[0]+a[1]*b[1],g=a[0]*a[0]+a[1]*a[1]-rr;let time=null;
 if(g>=-EPS&&bb>0&&ab<0){const d=ab*ab-bb*g;if(d>=0){const t=(-ab-Math.sqrt(d))/bb;if(t>=-EPS&&t<=1+EPS)time=Math.max(0,Math.min(1,t));}}
 if(time===null){if(g< -EPS&&guarded(from.x,from.z,mode)){const d=Math.hypot(...a);if(d<1e-10)return {pass:false,reason:'undefined physical guard normal at collar center'};const nx=a[0]/d,nz=a[1]/d,rel=nx*vel.x+nz*vel.z;return {to:{x:C.x+nx*rad,z:C.z+nz*rad},vel:{x:vel.x-Math.min(0,rel)*nx,z:vel.z-Math.min(0,rel)*nz},hit:null,correction:{amount:rad-d,normal:[nx,nz]}};}return {to,vel,hit:null};}
 const x=a[0]+b[0]*time,z=a[1]+b[1]*time;if(!guarded(x+C.x,z+C.z,mode))return{to,vel,hit:null};const d=Math.hypot(x,z),nx=x/d,nz=z/d,normal=(b[0]*nx+b[1]*nz),remain=1-time;
 const u=vel.x*nx+vel.z*nz,newV={x:vel.x-1.12*Math.min(0,u)*nx,z:vel.z-1.12*Math.min(0,u)*nz};const dx=b[0]-Math.min(0,normal)*nx,dz=b[1]-Math.min(0,normal)*nz;
 return {to:{x:C.x+x+dx*remain,z:C.z+z+dz*remain},vel:newV,hit:{fraction:time,point:{x:C.x+nx*C.r,z:C.z+nz*C.r},normal:[nx,nz],closing:u,impulse:-1.12*Math.min(0,u),from,to,contactCenter:{x:C.x+x,z:C.z+z}}};}
function makePort({ownerId,geometryOf,radiusOf,accept,transition=()=>{}}){if(typeof ownerId!=='function'||typeof geometryOf!=='function'||typeof accept!=='function')throw Error('tower port dependencies');let seq=0,mode='idle',pending=[],active=null,prior=new Set(),allTowers=new Set(),clock=0,clearFront=null,clearHeight=null,contactAssist=false,assistCount=0,lastAssistInput=-Infinity;
 const field={mainHalf:.72,mainBack:Z(40),mainLip:Z(292),mainY:0,carriageForward:2.9};
 const apertureClear=(coins,ignore=null)=>coins.every(c=>{if(ignore&&ignore.has(c))return true;const q=geometryOf(c);return !q||q.y-q.h>C.height+1e-8||clearCircle(q);});
 function reserve(objects){if(!Array.isArray(objects)||objects.length!==8||objects.filter(c=>c.kind==='red10').length!==1||objects.filter(c=>c.kind==='medal').length!==7)throw Error('unchanged ordinary eight reward');const ids=objects.map(ownerId);if(ids.some(i=>!Number.isSafeInteger(i)||i<=0)||new Set(ids).size!==8)throw Error('real owner IDs required');const awardId='lift'+(++seq),by=new Map(ids.map((id,i)=>[awardId+':'+id,objects[i]])),plan=rise.makePlan({awardId,pieces:[...by.keys()].map(medalId=>({medalId,amount:1}))});pending.push({awardId,by,lift:rise.makeRise({plan,field,lift:{x:C.x,z:C.z},rowTicks:18,seatingTicks:3,twistDegrees:9})});transition({type:'tower-reserved',awardId,ids});}
 function priorSafe(coins,front=sweep.TARGET,margin=.015){for(const c of allTowers){if(!coins.includes(c)){allTowers.delete(c);continue;}const q=geometryOf(c);if(q&&q.active&&sweep.closest(q,front).signed<q.r+margin)return false;}return true;}
 // Full footprint remains solid while the blade sinks smoothly into the
 // deck. Unlike a horizontal retreat, a cleared aperture cannot refill
 // from the side until the blade is physically stored below the floor.
 function bladeFrontLimit(coins,from,wanted){let diameter=0;for(const c of coins)diameter=Math.max(diameter,2*radiusOf(c));let limit=wanted;for(const c of allTowers){if(!coins.includes(c))continue;const q=geometryOf(c);if(!q||!q.active||q.z<sweep.BACK-q.r-EPS)continue;const dx=Math.max(0,Math.abs(q.x)-sweep.HALF),R=q.r+diameter+.012;if(dx>=R)continue;limit=Math.min(limit,q.z-Math.sqrt(Math.max(0,R*R-dx*dx)));}return Math.max(from,limit);}
 // A real overload clutch stops the visible blade at the first actual
 // existing finite front-contact surface. The drive can apply pressure at
 // that contact, but the plate does not advance until the real body moves.
 function contactFrontLimit(coins,from,wanted,dt){let front=wanted;for(const c of coins){const q=geometryOf(c);if(!q||q.y-q.h>=sweep.C.height-EPS||q.y+q.h<=0||q.z+q.r<from-EPS)continue;const rr=c.kind==='medal'||c.kind==='red10'?q.r:sweep.sphereSideRadius(q.r,sweep.C.height);const x1=q.x+c.vx*SX*dt,z1=q.z+c.vy*SZ*dt,x0=q.x,near=x0*x1<=0?0:Math.min(Math.abs(x0),Math.abs(x1)),dx=Math.max(0,near-sweep.HALF);if(dx>=rr)continue;const surface=Math.min(q.z,z1)-Math.sqrt(Math.max(0,rr*rr-dx*dx));front=Math.min(front,Math.max(from,surface));}return front-from<=EPS?from:front;}
 function planClear(coins,dt,pusher0,pusher1,acceptedInputs){if(mode!=='idle'&&mode!=='departing'&&mode!=='clearing'&&mode!=='stowing')return null;if(!pending.length&&!active)return null;const from=contactAssist&&clearFront!==null?clearFront:Math.max(clearFront??pusher0,pusher0),starting=mode==='departing'||mode==='idle';// Only a blocked pending tower can engage the already visible clearance
 // plate's contact assist. Its extra forward travel is powered solely by
 // the ordinary pusher's actual forward stroke (and never exceeds its
 // forward displacement or existing clearance speed). A stored blade has
 // a completely legal initial footprint; no body is moved to start it.
 const blockedAtStart=starting&&bladeFrontLimit(coins,from,sweep.TARGET)<sweep.TARGET-EPS,assistStart=blockedAtStart;
 if(starting&&(!priorSafe(coins,from)||apertureClear(coins)||coins.some(c=>{const q=geometryOf(c);return q&&!q.active&&q.y-q.h<sweep.C.height&&sweep.closest(q,from).signed<q.r-EPS;})))return null;
 if(assistStart&&(!Number.isSafeInteger(acceptedInputs)||assistCount>=4||acceptedInputs-lastAssistInput<4||pusher1<=pusher0+EPS))return null;
 const direct=starting?assistStart:contactAssist,drive=direct?Math.min(sweep.SPEED*dt,Math.max(0,pusher1-pusher0)):sweep.SPEED*dt;
 let stow=mode==='stowing'||mode==='clearing'&&!direct&&!priorSafe(coins,from),wanted=Math.min(sweep.TARGET,direct?from+drive:Math.max(from+drive,pusher1)),limit=direct?from:bladeFrontLimit(coins,from,wanted);
 if(mode==='clearing'&&!stow&&!direct&&wanted>from+EPS&&limit<=from+EPS)stow=true;
 const to=direct?from:(stow?Math.max(from,pusher1):Math.max(pusher1,limit)),h0=clearHeight??sweep.C.height,h1=stow?Math.max(0,h0-.30*dt):h0;
 return{front0:from,front1:to,dt,half:sweep.HALF,back:sweep.BACK,target:sweep.TARGET,height:h1,height0:h0,newlyStarted:starting,stow,beginStow:stow&&mode!=='stowing',pusher1,pusher0,direct,assistStart,acceptedInputs,drive,motorV:0,bodyFront1:to,interlocked:!stow&&to<wanted-EPS};}

 function advanceDirectBlade(coins,p){if(!p?.direct||p.stow||!(p.drive>EPS))return;const from=p.front0,wanted=Math.min(sweep.TARGET,from+p.drive),to=contactFrontLimit(coins,from,wanted,0);let min=Infinity;const contactIds=[];
  for(const c of coins){const q=geometryOf(c);if(!q||q.y-q.h>=p.height-EPS||q.y+q.h<=0)continue;const rr=c.kind==='medal'||c.kind==='red10'?q.r:sweep.sphereSideRadius(q.r,p.height),near=sweep.closest(q,to),gap=near.signed-rr;min=Math.min(min,gap);if(gap<=2.5e-5+EPS&&near.feature.startsWith('front'))contactIds.push(ownerId(c));}
  if(min<-.0002-EPS){p.front1=from;p.motorV=0;p.interlocked=true;transition({type:'tower-clutch-actuator-interlocked',from,wanted,to,minimum:min,contactIds});return;}
  p.front1=to;p.motorV=to>=p.pusher1-EPS?p.drive/p.dt:0;p.interlocked=to<wanted-EPS;p.actuatedAfterBodies=true;transition({type:'tower-clutch-actuator-travel',from,wanted,to,minimum:Number.isFinite(min)?min:null,contactIds,drive:p.drive,pusher0:p.pusher0,pusher1:p.pusher1,motorV:p.motorV,correction:0});}
 function commitClear(coins,p){if(!p)return;if(p.newlyStarted){mode='clearing';contactAssist=p.assistStart;if(contactAssist){assistCount++;lastAssistInput=p.acceptedInputs;}transition({type:'tower-clearer-start',front:p.front0,target:p.target,prior:[...allTowers].map(ownerId),direct:contactAssist,attempt:assistCount,input:p.acceptedInputs});}if(p.beginStow){mode='stowing';transition({type:'tower-clearer-retract-start',reason:'prior physical body approaching clearance',front:p.front0,height:p.height0});}clearFront=p.front1;clearHeight=p.height;if(!p.stow&&clearFront>=sweep.TARGET-EPS&&(contactAssist||apertureClear(coins)&&priorSafe(coins))){mode='stowing';transition({type:'tower-clearer-retract-start',reason:contactAssist?'actual contact assist reached its finite end':'actual aperture and prior clear',front:clearFront,height:clearHeight});}if(p.stow&&clearHeight<=EPS){const clear=apertureClear(coins);transition({type:'tower-clearer-retracted',reason:clear?'actual aperture clear after vertical storage':'aperture reoccupied during physical storage',front:clearFront,height:clearHeight});mode=clear?'closed':'departing';clearFront=null;clearHeight=null;contactAssist=false;if(clear)prior.clear();}}
 function noteClearance(e){transition(e);}
 function run(coins,dt){if(mode==='clearing'||mode==='stowing'){clock=0;return;}if(!active&&!pending.length){if(mode==='departing'||mode==='closed'){mode='idle';prior.clear();}clock=0;return;}clock+=dt*120;let turns=Math.min(4,Math.floor(clock));clock-=turns;while(turns-->0){if(!active){if(mode==='departing'||mode==='idle'){if(!pending.length||!apertureClear(coins))continue;mode='closed';prior.clear();transition({type:'tower-hatch-closed'});}if(!pending.length)continue;active=pending.shift();assistCount=0;lastAssistInput=-Infinity;}
 const q=active;const changed=q.lift.tick({canLift:()=>mode==='closed'&&apertureClear(coins),acceptTower:r=>{const bodies=r.tower.rowsBottomUp.flatMap(row=>row.pieces.map(p=>({c:q.by.get(p.medalId),id:ownerId(q.by.get(p.medalId)),x:r.pose.x+p.dx,y:r.pose.y+(row.level+.5)*rise.LIMITS.thickness,z:r.pose.z+p.dz,r:R,h:H,level:row.level,slot:p.slot,yaw:row.level%2?Math.PI*24/180:0})));if(!apertureClear(coins)||!accept(bodies,coins,q.awardId))return false;prior=new Set(bodies.map(b=>b.c));for(const c of prior)allTowers.add(c);mode='departing';transition({type:'tower-admitted',awardId:q.awardId,ids:bodies.map(b=>b.id),bodies:bodies.map(({c,...b})=>b)});return true;}});for(const e of q.lift.drain())transition({...e,awardId:q.awardId});if(q.lift.inspect().owners.accepted===8)active=null;}}
 return {reserve,step:run,planClear,advanceDirectBlade,commitClear,noteClearance,reset(){seq=0;mode='idle';pending=[];active=null;prior.clear();allTowers.clear();clock=0;clearFront=null;clearHeight=null;contactAssist=false;assistCount=0;lastAssistInput=-Infinity;},guardMode:()=>mode==='idle'||mode==='departing'||mode==='clearing'||mode==='stowing'?'open':mode,priorHas:c=>allTowers.has(c),pendingCount:()=>pending.length*8+(active?8:0),poses(fn){if(active)active.lift.visitPoses((ordinal,x,y,z,p,yaw)=>fn(active.by.get(p.medalId),{x,y,z,yaw,level:p.level,slot:p.slot,id:ownerId(active.by.get(p.medalId))}));},inspect:()=>({mode,clearer:clearFront===null?null:{front:clearFront,half:sweep.HALF,back:sweep.BACK,height:clearHeight},allTowerIds:[...allTowers].map(ownerId),pending:pending.map(q=>q.awardId),active:active?.lift.inspect()??null,prior:[...prior].map(ownerId)})};}
window.__JUN_TOWER_PORT={makePort,guardMove,clearCircle,C,X,Z,oldX,oldZ,SX,SZ,R,H};

})();
(function(){
'use strict';
// Actual unsupported COM on a finite coin at a straight horizontal lip.
// Motion is planar rigid pitch about the real contact line (no lateral
// teleport). The contact reaction and friction determine pivot/slip/free.
const R=.048,H=.00315,G=9.81*2.6/.66,I=(3*R*R+4*H*H)/12,mu=1.42/G;
const ext=t=>({y:R*Math.abs(Math.sin(t))+H*Math.abs(Math.cos(t)),z:R*Math.abs(Math.cos(t))+H*Math.abs(Math.sin(t))});
function floorGap(y,z,t){const n=[Math.sin(t),Math.cos(t)],q=[Math.cos(t),-Math.sin(t)],axes=[[1,0],[0,1],n,q,n.map(v=>-v),q.map(v=>-v)];let best=-Infinity;for(const a of axes)if(a[0]>=-1e-14&&a[1]>=-1e-14){const h=R*Math.abs(a[0]*q[0]+a[1]*q[1])+H*Math.abs(a[0]*n[0]+a[1]*n[1]);best=Math.max(best,a[0]*z+a[1]*y-h);}return best;}
function physicalEdge({id,x,z,y=H,vz=0,vx=0,lip,receiver=-.075}={}){
 if(typeof id!=='string'||![x,z,y,vz,vx,lip,receiver].every(Number.isFinite)||Math.abs(y-H)>1e-8||!(z>lip&&z<=lip+R+1e-8)||Math.abs(vx)>.003||Math.abs(vz)>.12)throw Error('actual horizontal overhang state required');
 const d=z-lip,dir=1,q=[Math.min(d,R),0,vz,0,0],rows=[],ev=[],dt=1/2400;let time=0,mode='slip',theta=0,omega=0,free=null,normal=0,fric=0,stop=null,work=0,maxPen=0,prev=null,maxTheta=0;
 const energy=(a)=>{const[u,t,v,w]=a;return .5*((v+H*w)**2+(u*w)**2+I*w*w)+G*(H*Math.cos(t)-u*Math.sin(t));};const E0=energy(q)+vx*vx*.5;
 function stat(a){const[u,t,v,w]=a,alpha=G*(H*Math.sin(t)+u*Math.cos(t))/(I+H*H+u*u),N=G*Math.cos(t)-2*v*w-u*alpha-H*w*w,F=H*alpha-u*w*w-G*Math.sin(t);return{alpha,N,F};}
 function slip(a,sign){const[u,t,v,w]=a,co=Math.cos(t),si=Math.sin(t),aa=H-mu*sign*u,bb=H*H+u*u+I,v1=u*w*w+G*si-mu*sign*(G*co-2*v*w-H*w*w),v2=G*(H*si+u*co)-2*u*v*w,det=bb-H*aa,alpha=(v2-H*v1)/det,acc=v1-aa*alpha,N=G*co-2*v*w-u*alpha-H*w*w,F=-mu*sign*N;return{alpha,N,F,acc};}
 const deriv=(a,sg,pinned)=>{if(pinned){const p=stat(a);return[0,a[3],0,p.alpha,0];}const p=slip(a,sg);return[a[2],a[3],p.acc,p.alpha,p.F*a[2]];};
 const advance=(a,h,sg,pinned)=>{const add=(a,k,h)=>a.map((v,i)=>v+k[i]*h),k1=deriv(a,sg,pinned),k2=deriv(add(a,k1,h*.5),sg,pinned),k3=deriv(add(a,k2,h*.5),sg,pinned),k4=deriv(add(a,k3,h),sg,pinned);return a.map((v,i)=>v+h*(k1[i]+2*k2[i]+2*k3[i]+k4[i])/6);};
 const state=()=>{if(free)return{x:x+vx*time,y:free.y,z:lip+free.z,vx,vy:free.vy,vz:free.vz,theta:free.theta,omega:free.omega};const[u,t,v,w]=q,c=Math.cos(t),s=Math.sin(t),a=v+H*w,b=-u*w;return{x:x+vx*time,y:H*c-u*s,z:lip+u*c+H*s,vx,vy:-a*s+b*c,vz:a*c+b*s,theta:t,omega:w};};
 function snap(){const a=state(),g=floorGap(a.y,a.z-lip,a.theta),ee=ext(a.theta);maxTheta=Math.max(maxTheta,Math.abs(a.theta));maxPen=Math.max(maxPen,Math.max(0,-g));const e=.5*(a.vx*a.vx+a.vy*a.vy+a.vz*a.vz+I*a.omega*a.omega)+G*a.y;return{t:time,mode,...a,gap:g,normal,friction:fric,work:q[4],energyResidual:e-E0-q[4],extent:ee};}
 function release(reason){const a=state();free={y:a.y,z:a.z-lip,vy:a.vy,vz:a.vz,theta:a.theta,omega:a.omega};mode='free';ev.push({type:'physical-lip-release',reason,t:time,pose:a});normal=fric=0;}
 if(d>=R-1e-9&&vz>=0){release('actual cap rim at departure edge');}
 rows.push(snap());
 for(let k=0;k<2400;k++){
  let h=dt;prev=rows.at(-1);
  if(!free){const s=stat(q);let pinned=Math.abs(q[2])<1e-8&&s.N>0&&Math.abs(s.F)<=mu*s.N+1e-10,sg=Math.abs(q[2])>1e-8?Math.sign(q[2]):Math.sign(-s.F)||1;mode=pinned?'pivot':'slip';
   const classify=a=>{const p=pinned?stat(a):slip(a,sg);if(a[0]>=R-1e-10)return 'actual face rim';if(a[1]>=Math.PI*.5-1e-9||a[1]<-1e-9)return 'secondary edge';if(p.N<=0)return 'normal compression lost';if(pinned&&Math.abs(p.F)>mu*p.N+1e-9)return 'friction slip';if(!pinned&&a[2]*sg< -1e-9)return 'zero slip';return null;};
   const v=advance(q,h,sg,pinned),why=classify(v);if(why){let lo=0,hi=h;for(let j=0;j<36;j++){const m=(lo+hi)*.5;if(classify(advance(q,m,sg,pinned)))hi=m;else lo=m;}const a=advance(q,lo,sg,pinned);for(let i=0;i<q.length;i++)q[i]=a[i];time+=lo;const p=pinned?stat(q):slip(q,sg);normal=p.N;fric=p.F;if(why==='normal compression lost'||why==='actual face rim'){release(why);h-=lo;}else if(why==='friction slip'||why==='zero slip'){if(why==='zero slip')q[2]=0;if(lo<1e-10){stop={reason:'unresolved switching',why,time};break;}rows.push(snap());continue;}else{stop={reason:why,time};break;}}
   else{for(let i=0;i<q.length;i++)q[i]=v[i];time+=h;const p=pinned?stat(q):slip(q,sg);normal=p.N;fric=p.F;rows.push(snap());continue;}}
  if(free){free.y+=free.vy*h-.5*G*h*h;free.z+=free.vz*h;free.vy-=G*h;free.theta+=free.omega*h;time+=h;const a=snap();
   // The entire finite cross-section against the floor quadrant, including
   // rotation: endpoint Lipschitz bound certifies the intervening interval.
   const L=Math.max(Math.hypot(prev.vy,prev.vz),Math.hypot(a.vy,a.vz))+(R+H)*Math.max(Math.abs(prev.omega),Math.abs(a.omega));const bound=Math.max(0,-Math.min(prev.gap,a.gap))+L*h*.5;if(bound>.0002){ // sharpen by sampling the analytic ballistic segment
    const M=Math.max(2,Math.ceil(L*h/.00008));let min=Math.min(prev.gap,a.gap);for(let j=1;j<M;j++){const e=h*j/M,yy=a.y-a.vy*e-.5*G*e*e,zz=a.z-a.vz*e,tt=a.theta-a.omega*e;min=Math.min(min,floorGap(yy,zz-lip,tt));}const b=Math.max(0,-min)+L*h/M*.5;if(b>.0002){stop={reason:'real floor quadrant collision',bound:b,time};break;}maxPen=Math.max(maxPen,b);}else maxPen=Math.max(maxPen,bound);
   rows.push(a);if(a.y+a.extent.y<receiver&&a.z-a.extent.z>=lip-EPS){ev.push({type:'whole finite receiver crossing',t:time,pose:a,receiver});return {pass:true,id,rows,events:ev,initial:rows[0],final:a,maxPen,maxTheta,energyResidual:Math.max(...rows.map(q=>Math.abs(q.energyResidual))) };}if(a.y+a.extent.y<receiver-.1&&a.z-a.extent.z<lip-EPS){stop={reason:'receiver geometry outside front',time};break;}}
 }
 return {pass:false,id,rows,events:ev,initial:rows[0],final:rows.at(-1),maxPen,maxTheta,stop};}
const EPS=1e-9;
window.__JUN_EDGE_ROLL={physicalEdge,floorGap,ext};

})();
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
function makeUpperTray({contact=()=>{},transition=null,hatchMode=()=>'open',clearerPlan=()=>null}={}){
 const {abs:num_abs,ceil:num_ceil,cos:num_cos,exp:num_exp,floor:num_floor,hypot:num_hypot,max:num_max,min:num_min,sin:num_sin,sqrt:num_sqrt}=Math;
 const SX=.72/154,SZ=.288/34,D=.0063,H=D/2,G=9.81*2.6/.66,DECK=.30,BEVEL=.065,SLOPE=1.2,COVER=2.324,HALF=.72,LIP=2.612+(292-87)*SZ,EPS=1e-9,CELL=.15,TOL=.000025,active=new Map,ids=new WeakMap,detached=new Map,supportedDetached=new Map;let seq=0,queue=null,towerSweepCache=[],towerSphereCache=[],towerSweepBounds=null,towerOldBounds=null,towerCells=new Map,legacyFailure=false,latest={maxOverlap:0,badSupport:0,violation:false},lastMetrics={};
 const front=t=>2.756+.144*num_sin(2.4*t),xWorld=x=>(x-180)*SX,zWorld=y=>2.612+(y-87)*SZ,xOld=x=>180+x/SX,zOld=z=>87+(z-2.612)/SZ,radius=c=>c.r*SX,clamp=(q,a,b)=>num_max(a,num_min(b,q));
 const isDisc=c=>c.kind==='medal'||c.kind==='red10';const sphereSection=(r,y)=>{const dy=num_max(0,num_abs(r-y)-H);return dy<r?num_sqrt(num_max(0,r*r-dy*dy)):null;};const contactRadius=(c,b)=>isDisc(c)?radius(c):sphereSection(radius(c),b.y);const floorSpherePair=(a,b)=>a.sphere?!!b.tower:b.sphere?!!a.tower:true;const spherePairRadius=(a,b)=>a.sphere?sphereSection(a.wallR,b.y):b.sphere?sphereSection(b.wallR,a.y):null;const actualSphereGap=(a,b)=>{const p=a.sphere?a:b,q=a.sphere?b:a,h=num_hypot(p.x-q.x,p.z-q.z);return num_hypot(num_max(0,h-q.r),num_max(0,num_abs(p.wallR-q.y)-H))-p.wallR;};
 const sphereKernel=(()=>{const EPS=1e-12;
function gap(p,r,h,s){return num_hypot(num_max(0,num_hypot(p[0],p[2])-r),num_max(0,num_abs(p[1])-h))-s;}
function sphereCylinderSweep(from,to,r,h,s){
 if(!Array.isArray(from)||!Array.isArray(to)||from.length!==3||to.length!==3||![...from,...to,r,h,s].every(Number.isFinite)||num_min(r,h,s)<=0)throw Error('finite sphere/cylinder sweep');
 const d=to.map((v,i)=>v-from[i]),point=t=>from.map((v,i)=>v+d[i]*t),g0=gap(from,r,h,s),g1=gap(to,r,h,s);
 if(g0<-2.5e-5-EPS)return {hit:false,invalid:true,g0,g1,reason:'initial physical sphere/cylinder penetration'};
 const reach=r+s;if(num_min(from[0],to[0])>reach||num_max(from[0],to[0])< -reach||num_min(from[2],to[2])>reach||num_max(from[2],to[2])< -reach||num_min(from[1],to[1])>s+h||num_max(from[1],to[1])< -s-h)return{hit:false,g0,g1,min:num_min(g0,g1),boundOnly:true};
 function derivative(t){const px=from[0]+d[0]*t,py=from[1]+d[1]*t,pz=from[2]+d[2]*t,w=num_hypot(px,pz),x=num_max(0,w-r),y=num_max(0,num_abs(py)-h);return 2*(w?x*(px*d[0]+pz*d[2])/w:0)+2*y*Math.sign(py)*d[1];}const gapAt=t=>num_hypot(num_max(0,num_hypot(from[0]+d[0]*t,from[2]+d[2]*t)-r),num_max(0,num_abs(from[1]+d[1]*t)-h))-s;
 let minAt=0;if(derivative(0)<0){if(derivative(1)<=0)minAt=1;else{let a=0,b=1;for(let i=0;i<38;i++){const m=(a+b)*.5;if(derivative(m)<0)a=m;else b=m;}minAt=(a+b)*.5;}}
 const min=gapAt(minAt);if(min>=-EPS||minAt===0&&g1>=g0-EPS||g0<0&&min>=g0-1e-10)return {hit:false,g0,g1,min,minAt};
 let t=0;if(g0>EPS){let a=0,b=minAt;for(let i=0;i<44;i++){const m=(a+b)*.5;if(gapAt(m)>0)a=m;else b=m;}t=(a+b)*.5;}
 const p=point(t),w=num_hypot(p[0],p[2]),u=num_max(0,w-r),v=Math.sign(p[1])*num_max(0,num_abs(p[1])-h),l=num_hypot(u,v);if(l<EPS)return{hit:false,invalid:true,reason:'degenerate finite contact normal',g0,g1,min,minAt};
 const n=[w?u*p[0]/(w*l):0,v/l,w?u*p[2]/(w*l):0];return {hit:true,t,relative:p,normal:n,contactGap:gap(p,r,h,s),g0,g1,min,minAt};
}
function sphereCylinderImpulse(vDisc,vSphere,n,verticalFree,e=.03){
 const rel=(vDisc[0]-vSphere[0])*n[0]+(verticalFree?vDisc[1]*n[1]:0)+(vDisc[2]-vSphere[2])*n[2],den=2*(n[0]**2+n[2]**2)+(verticalFree?n[1]**2:0);
 if(rel>=0)return{disc:vDisc.slice(),sphere:vSphere.slice(),rel,impulse:0};
 if(den<EPS)return{invalid:true,rel,reason:'unsupported constrained contact normal'};
 const j=-(1+e)*rel/den,disc=[vDisc[0]+j*n[0],vDisc[1]+(verticalFree?j*n[1]:0),vDisc[2]+j*n[2]],sphere=[vSphere[0]-j*n[0],0,vSphere[2]-j*n[2]],energy=(a,b)=>.5*(a[0]**2+a[1]**2+a[2]**2+b[0]**2+b[2]**2);
 return {disc,sphere,rel,impulse:j,energyBefore:energy(vDisc,vSphere),energyAfter:energy(disc,sphere)};
}
return {sphereCylinderSweep,sphereCylinderImpulse,gap};})();
 const id=c=>{if(!ids.has(c))ids.set(c,++seq);return ids.get(c);};
 const sync=(c,s)=>{c.x=xOld(s.x);c.y=zOld(s.z);c.vx=s.vx/SX;c.vy=s.vz/SZ;};

 // One physical representation for a moving coin, a static proxy and a
 // restored coin. Its backing game object stays the owner throughout.
 const fixedProxies=new WeakMap;
 function trayBody(q){return{c:q.c,id:q.id,x:q.x,y:q.y,z:q.z,r:q.r,vx:q.vx,vy:q.vy,vz:q.vz,layer:q.layer,mode:q.mode,angle:q.angle,support:q.support,solid:q.solid,tower:q.tower,sphere:q.sphere,fixed:q.fixed,wallR:q.wallR,
  ox:undefined,oy:undefined,oz:undefined,px:undefined,py:undefined,pz:undefined,gx:undefined,gy:undefined,gz:undefined,cx:undefined,cz:undefined,plate:undefined,floor:undefined,newCap:undefined,newGround:undefined,newPlate:undefined,pathLip:undefined,pathVy:undefined,floorTravel:undefined,bladeSupported:undefined,clockIsland:undefined,airSpherePath:undefined,spherePath:undefined,towerMoved:undefined,towerEdge:q.towerEdge,towerLipEligible:q.towerLipEligible,edgePath:q.edgePath,edgeAt:q.edgeAt,edgeTheta:q.edgeTheta,edgeTry:q.edgeTry,pendingCapHandoff:q.pendingCapHandoff};}
 function fixedProxy(c,x=xWorld(c.x),z=zWorld(c.y)){let b=fixedProxies.get(c);const r=radius(c);if(!b){b=trayBody({c,id:id(c),x,y:H,z,r,vy:0,vx:c.vx*SX,vz:c.vy*SZ,layer:'lower',mode:'fixed',fixed:true,solid:true,sphere:!isDisc(c),wallR:r});fixedProxies.set(c,b);}else{b.x=x;b.z=z;b.y=H;b.r=r;b.wallR=r;b.vx=c.vx*SX;b.vz=c.vy*SZ;b.vy=0;b.ox=b.oz=b.oy=undefined;b.solid=true;b.towerMoved=undefined;b.sphere=!isDisc(c);b.clockIsland=null;}return b;}
 // Use a squared-distance bound away from the floating-point boundary;
 // resort to the original native norm for every marginal comparison.
 function nearer(x,z,r){const d=x*x+z*z,q=r*r;return d<q-1e-12?true:d>q+1e-12?false:num_hypot(x,z)<r;}
 function farther(x,z,r){const d=x*x+z*z,q=r*r;return d>q+1e-12?true:d<q-1e-12?false:num_hypot(x,z)>r;}
 function seed(c,row){if(active.has(c)||c.kind!=='medal')throw Error('one original opening medal owner');const r=radius(c),x=xWorld(c.x),z=row===0?front(0)-r-.019:front(0)-.205;if(num_abs(x)+r>HALF||z-r<COVER||z+r>front(0))throw Error('opening upper geometry');for(const b of active.values())if(nearer(x-b.x,z-b.z,r+b.r-EPS))throw Error('opening upper interpenetration');const b=trayBody({c,id:id(c),x,z,y:DECK+H,r,vx:0,vz:0,vy:0,layer:'upper',mode:'plate',angle:0,support:null});active.set(c,b);sync(c,b);emit(b,'opening-upper-owner',{physicalSameObject:true,row,r:b.r,legalUpperFront:front(0)});return b.id;}
 function emit(b,type,details={}){if(transition){const e={id:b.id,type,layer:b.layer,x:b.x,z:b.z,height:b.y,mode:b.mode,...details};if(queue)queue.push({type:'event',e});else transition(e);}}
 function sound(...args){if(queue)queue.push({type:'sound',args});else contact(...args);}
 function admit(c){if(active.has(c)||c.kind!=='medal')throw Error('one paid medal owner');const r=radius(c),b=trayBody({c,id:id(c),x:clamp(xWorld(c.x),-HALF+r,HALF-r),z:clamp(COVER+.188+(c.y-66)*.0012,COVER+r+.002,2.54),y:.64+H,r,vx:c.vx*SX,vz:c.vy*SZ,vy:0,layer:'upper',mode:'flight',angle:0,support:null});active.set(c,b);sync(c,b);return b.id;}
 function admitTower(bodies,coins,group){
  if(!Array.isArray(bodies)||bodies.length!==8||bodies.some(b=>active.has(b.c)||coins.includes(b.c)||id(b.c)!==b.id))return false;
  const ordered=bodies.slice().sort((a,b)=>a.level-b.level||a.slot-b.slot),map=new Map;
  for(const b of ordered){if(num_abs(b.x)+b.r>HALF||b.z-b.r<front(0)||b.z+b.r>LIP)return false;
   for(const c of coins){const q=active.get(c),x=q?q.x:xWorld(c.x),z=q?q.z:zWorld(c.y),y=q?q.y:H,r=q?q.r:radius(c),h=(c.kind==='medal'||c.kind==='red10')?H:r;if(num_abs(y-b.y)<h+H-EPS&&nearer(x-b.x,z-b.z,r+b.r-EPS))return false;}
   const dn=b.level?ordered.filter(q=>q.level===b.level-1&&!farther(q.x-b.x,q.z-b.z,q.r-EPS)).sort((a,c)=>num_hypot(a.x-b.x,a.z-b.z)-num_hypot(c.x-b.x,c.z-b.z))[0]:null;
   if(b.level&&!dn)return false;
   const q=trayBody({c:b.c,id:b.id,x:b.x,y:b.y,z:b.z,r:b.r,vx:0,vz:0,vy:0,layer:'lower',mode:b.level?'cap':'tower-floor',angle:0,support:dn?.c||null,solid:true,tower:group});map.set(b.c,q);
  }
  for(const b of ordered){const q=map.get(b.c);b.c.r=b.r/SX;b.c.spin=b.yaw;coins.push(b.c);active.set(b.c,q);sync(b.c,q);emit(q,'tower-physical-admission',{tower:group,level:b.level,slot:b.slot,supportId:q.support?id(q.support):null,physicalSameObject:true});}
  return true;
 }
 const overlap=(a,b)=>((a.x-b.x)**2+(a.z-b.z)**2)<(a.r+b.r-EPS)**2;
 function setPlane(b,y){if(b.y<y)b.y=y;if(b.vy<0)b.vy=0;b.solid=true;}
 function projected(b,dx,dz,f,towerContact=false){if(b.fixed&&!towerContact)return[0,0];if(b.fixed&&towerContact){b.towerMoved=true;if(dz>0&&b.z>=LIP-1e-6)dz=0;}const e=.00006,rWall=b.wallR??b.r;if(dx>0&&HALF-rWall-b.x<e||dx<0&&b.x+HALF-rWall<e)dx=0;if(dz<0){if(b.layer==='upper'&&b.y-H>=DECK-TOL&&b.z-(COVER+b.r)<e)dz=0;else if(b.layer!=='receiver'&&b.y-H<DECK-TOL&&b.y+H>0&&b.z>=f-.12&&b.z-(f+b.r)<e)dz=0;}return[dx,dz];}
 function bounds(b,f,v){if(b.fixed){if(b.towerMoved){const r=b.wallR??b.r;b.x=clamp(b.x,-HALF+r,HALF-r);b.z=num_min(LIP,b.z);if(b.z>=f-.12&&b.z<f+r)b.z=f+r;}return;}if(b.x < -HALF+b.r){b.x=-HALF+b.r;b.vx=num_max(0,b.vx);}if(b.x>HALF-b.r){b.x=HALF-b.r;b.vx=num_min(0,b.vx);}
  if(b.layer==='upper'&&b.y-H>=DECK-TOL&&b.z<COVER+b.r){b.z=COVER+b.r;b.vz=num_max(0,b.vz);}
  if(b.layer!=='receiver'&&b.y-H<DECK-TOL&&b.y+H>0&&b.z>=f-.12&&b.z<f+b.r){b.z=f+b.r;b.vz=num_max(b.vz,v);}
  if(b.plate&&b.z-b.r<=f+EPS&&b.z+b.r>=COVER-EPS)setPlane(b,DECK+H);
  if(b.tower&&b.floor&&!b.towerLipEligible&&b.pz<=LIP+EPS&&b.z>LIP+EPS)b.z=LIP; if(b.tower&&b.floor&&b.pz-b.r<=LIP+EPS&&b.z-b.r>LIP+EPS)b.z=LIP+b.r; if(b.floor&&b.z-b.r<=LIP+EPS)setPlane(b,H);
 }
 function adjust(b,tx,tz,dt,mu){const dx=tx-b.vx,dz=tz-b.vz,d=num_hypot(dx,dz),q=d?num_min(1,mu*G*dt/d):0;b.vx+=dx*q;b.vz+=dz*q;}
 function horizontal(a,b,nx,nz){const rel=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(rel>=0)return;const mass=2,j=-rel*1.03/mass;if(!a.fixed){a.vx+=j*nx;a.vz+=j*nz;}if(!b.fixed){b.vx-=j*nx;b.vz-=j*nz;}if(a.fixed){a.vx+=j*nx;a.vz+=j*nz;}if(b.fixed){b.vx-=j*nx;b.vz-=j*nz;}if(rel<-.035){if(!a.fixed)sound(a.c,b.c,-rel,nx);else if(!b.fixed)sound(b.c,a.c,-rel,-nx);}}
 function vertical(up,dn){const rel=up.vy-dn.vy;if(rel>=0)return 0;const invUp=up.fixed?0:1,invDn=dn.fixed||dn.solid?0:1,j=-rel/(invUp+invDn||1);if(invUp)up.vy+=j;if(invDn)dn.vy-=j;else up.solid=true;return j;}
 function capFriction(up,dn,dt,j=0,load=1){const dx=dn.vx-up.vx,dz=dn.vz-up.vz,d=num_hypot(dx,dz),k=d?num_min(.5, .10*(j+load*G*dt)/d):0,dvx=dx*k,dvz=dz*k;up.vx+=dvx;up.vz+=dvz;dn.vx-=dvx;dn.vz-=dvz;}
 const leanDirections=Array.from({length:24},(_,i)=>[num_cos(i*Math.PI/12),num_sin(i*Math.PI/12)]);
 // Lens-circle intersections are properties of this support at this instant.
 // Keep the direction loop's arithmetic and the witnessed contact data intact.
 function lensGeometry(ax,az,ar,q){const dx=q.x-ax,dz=q.z-az,d=num_hypot(dx,dz);if(d<=EPS)return null;const k=(ar*ar-q.r*q.r+d*d)/(2*d),h=num_sqrt(num_max(0,ar*ar-k*k)),ex=dx/d,ez=dz/d;return [ax+k*ex,az+k*ez,h,ex,ez];}
 function lensSupport(ax,az,ar,q,nx,nz,g){const x=ax+ar*nx,z=az+ar*nz;if((x-q.x)**2+(z-q.z)**2<=q.r*q.r+1e-14)return nx*x+nz*z;const u=q.x+q.r*nx,v=q.z+q.r*nz;if((u-ax)**2+(v-az)**2<=ar*ar+1e-14)return nx*u+nz*v;if(!g)return nx*ax+nz*az+num_min(ar,q.r);return nx*g[0]+nz*g[1]+g[2]*num_abs(-nx*g[4]+nz*g[3]);}
 // Inner-hull certificate: only actual points strictly inside a real overlap
 // patch can enter this hull. A COM inside its hull cannot have a separating
 // direction in the original support sweep. All other cases run that sweep.
 function bridgeContains(ax,az,ar,cx,cz,patches,lens){if(patches.length<2)return false;const pts=[];
  function add(x,z,q){if((x-ax)**2+(z-az)**2<=ar*ar-1e-15&&(x-q.x)**2+(z-q.z)**2<=q.r*q.r-1e-15)pts.push([x,z]);}
  for(let i=0;i<patches.length;i++){const q=patches[i],g=lens[i];if(!g)continue;const ex=g[3],ez=g[4],d=num_hypot(q.x-ax,q.z-az),mid=.5*(num_max(-ar,d-q.r)+num_min(ar,d+q.r)),mx=ax+mid*ex,mz=az+mid*ez;
   add(mx,mz,q);const h=g[2],px=g[0],pz=g[1];for(const sign of [-1,1]){const x=px+sign*h*ez,z=pz-sign*h*ex;add(x+(mx-x)*1e-5,z+(mz-z)*1e-5,q);}}
  if(pts.length<3)return false;pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);const lo=[],hi=[];for(const p of pts){while(lo.length>=2&&orient(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(hi.length>=2&&orient(hi[hi.length-2],hi[hi.length-1],p)<=0)hi.pop();hi.push(p);}hi.pop();lo.pop();const hull=lo.concat(hi);if(hull.length<3)return false;const com=[cx,cz];let last=hull[hull.length-1];for(const q of hull){if(orient(last,q,com)<=1e-13)return false;last=q;}return true;}
 function certifiedTowerLean(b,bs,cx,cz,dn){const ax=b.ox,az=b.oz,ar=b.r,inside=(cx-ax)**2+(cz-az)**2<=ar*ar+EPS;
  // Finding a single real patch containing the COM certifies the same null
  // result regardless of scan order. Use the selected actual support first.
  if(inside&&dn!==b&&!dn.sphere&&dn.layer==='lower'&&(dn.fixed||dn.solid)){const x=dn.ox??dn.x,y=dn.oy??dn.y,z=dn.oz??dn.z;if(num_abs(b.oy-y-D)<=.00015&&nearer(ax-x,az-z,ar+dn.r-EPS)&&(cx-x)**2+(cz-z)**2<=dn.r*dn.r+EPS)return null;}
  const patches=[];for(const q of bs){if(q===b||q.sphere||q.layer!=='lower'||!q.fixed&&!q.solid)continue;const x=q.ox??q.x,y=q.oy??q.y,z=q.oz??q.z;if(num_abs(b.oy-y-D)>.00015||!nearer(ax-x,az-z,ar+q.r-EPS))continue;// Every actual contact patch, including structural supports, is included in the same convex hull.
  if((cx-ax)**2+(cz-az)**2<=ar*ar+EPS&&(cx-x)**2+(cz-z)**2<=q.r*q.r+EPS)return null;patches.push({id:q.id,x,z,r:q.r});}
  if(!patches.length)return null;const lens=patches.map(q=>lensGeometry(ax,az,ar,q));if(bridgeContains(ax,az,ar,cx,cz,patches,lens))return null;let best=null,margin=.0002;const dirs=leanDirections.slice(),offerDir=(x,z)=>{const d=num_hypot(x,z);if(d>EPS)dirs.push([x/d,z/d]);};offerDir(cx-ax,cz-az);for(const q of patches)offerDir(cx-q.x,cz-q.z);for(const [nx,nz] of dirs){let bound=-Infinity;for(let i=0;i<patches.length;i++)bound=num_max(bound,lensSupport(ax,az,ar,patches[i],nx,nz,lens[i]));const gap=nx*cx+nz*cz-bound;if(gap>margin){margin=gap;best={normal:[nx,nz],margin:gap,bound,com:[cx,cz],upper:[ax,az,ar],patches};}}return best;}
 function normalPoint(up,dn){const x=up.x-dn.x,z=up.z-dn.z,d=num_hypot(x,z),k=d?num_min(1,dn.r/d):0;return[dn.x+x*k,dn.y+H,dn.z+z*k];}
 // The stationary central lift collar is a finite circular raised object.
 // Its sloped roof sheds upper-fed medals, rather than deleting them or
 // letting a normal medal occupy the inner lifting ring.
 function clearingGeometry(b,dt,offset,outerDt){const all=clearerPlan();if(!all||b.tower&&!all.direct||b.fixed&&!b.towerMoved)return null;const q=b.fixed?0:offset/outerDt,w=b.fixed?0:num_min(1,(offset+dt)/outerDt),S=window.__JUN_SWEEP_COLLAR;return {S,front0:all.front0+(all.front1-all.front0)*q,front1:all.front0+(all.front1-all.front0)*w,h0:all.height0+(all.height-all.height0)*q,h1:all.height0+(all.height-all.height0)*w};}
 function clearingContact(b,dt,offset,outerDt,correctionOnly=false){const a=clearingGeometry(b,dt,offset,outerDt);if(!a)return;const {S,front0,front1,h0,h1}=a,inside=(x,z,f)=>S.closest({x,z},f).signed<b.r+EPS,inside0=inside(b.ox,b.oz,front0);if(correctionOnly&&h1<=EPS)return;
  if(b.sphere&&clearerPlan()?.direct){const r=S.sphereSideRadius(b.wallR,correctionOnly?h1:num_max(h0,h1));if(r<=EPS)return;const from=correctionOnly?{x:b.x,z:b.z}:{x:b.ox,z:b.oz},to={x:b.x,z:b.z},p=S.move({from,to,vel:{x:b.vx,z:b.vz},r,front0,front1,dt,correctionOnly});b.x=p.to.x;b.z=p.to.z;b.vx=p.vel.x;b.vz=p.vel.z;if(p.hit&&!correctionOnly)emit(b,'tower-clearer-sphere-side-contact',{...p.hit,sphereRadius:b.wallR,sectionRadius:r,bladeHeight:num_max(h0,h1)});if(p.correction)emit(b,'tower-clearer-active-correction',{...p.correction,sphereRadius:b.wallR,sectionRadius:r});return;}
  // Flat steel top. A true descending finite coin over the footprint hits
  // the actual top plane before its side can enter the steel volume.
  if(!correctionOnly){const hit=S.roofCross({from:{x:b.ox,y:b.oy,z:b.oz},to:{x:b.px,y:b.py,z:b.pz},r:b.r,h:H,front0,front1,height0:h0,height1:h1});if(hit){const {fraction:u,x,z,height:y}=hit,wall=(h1-h0)/dt,rel=b.vy-wall;if(rel<0){const j=-1.02*rel;b.vy+=j;b.x=x+b.vx*dt*(1-u);b.z=z+b.vz*dt*(1-u);b.y=y+H+b.vy*dt*(1-u);b.px=b.x;b.py=b.y;b.pz=b.z;b.pathLip=true;b.pathVy=b.vy;b.bladeSupported=true;emit(b,'tower-clearer-roof-contact',{fraction:u,point:[x,y,z],normal:[0,1,0],impulse:j,relative:rel,wallVelocity:wall});}}}

  if((b.bladeSupported||inside0&&b.oy-H>=h0-EPS)&&inside(b.x,b.z,front1)&&b.y-H<h1+EPS){b.y=num_max(b.y,h1+H);if(b.vy<(h1-h0)/dt)b.vy=(h1-h0)/dt;b.solid=true;b.bladeSupported=true;return;}
  if(!correctionOnly&&inside0&&b.oy-H>=h0-EPS)return;
  if(b.y-H<h1-EPS&&b.y+H>0){const from=correctionOnly?{x:b.x,z:b.z}:{x:b.ox,z:b.oz},to={x:b.x,z:b.z},p=S.move({from,to,vel:{x:b.vx,z:b.vz},r:b.r,front0,front1,dt,correctionOnly});if(!correctionOnly&&p.hit&&!S.sideAllowed({fromY:b.oy,toY:b.py,h:H,height0:h0,height1:h1,fraction:p.hit.fraction}))return;if(b.tower&&p.correction&&p.correction.amount>.0002){const e=Error('direct prior blade requires unresolved correction');e.physical={tower:b.id,correction:p.correction,pose:[b.x,b.y,b.z],from,to,front0,front1};throw e;}b.x=p.to.x;b.z=p.to.z;b.vx=p.vel.x;b.vz=p.vel.z;if(!correctionOnly&&p.hit){b.px=b.x;b.pz=b.z;b.pathLip=true;emit(b,b.tower?'tower-clearer-direct-tower-contact':'tower-clearer-active-contact',{...p.hit,tower:b.tower||null,height:b.y,radius:b.r,bladeHeight:h1});}if(p.correction)emit(b,'tower-clearer-active-correction',p.correction);}
 }
 function clipBladeBody(b,x,z,dt,offset,outerDt){const a=clearingGeometry(b,dt,offset,outerDt);if(!a||a.h1<=EPS||b.y-H>=a.h1-EPS||b.y+H<=0)return;const {S,front1}=a,r=b.sphere&&clearerPlan()?.direct?S.sphereSideRadius(b.wallR,a.h1):b.r;if(r<=EPS)return;const p=S.clip({from:{x,z},to:{x:b.x,z:b.z},r,front:front1});if(b.tower&&p.correction&&p.correction.amount>.0002){const e=Error('direct prior blade position overlaps');e.physical={tower:b.id,correction:p.correction,pose:[b.x,b.y,b.z],previous:[x,z],front:front1};throw e;}b.x=p.to.x;b.z=p.to.z;if(p.correction)emit(b,'tower-clearer-active-position-overlap',p.correction);if(p.hit){emit(b,'tower-clearer-active-position-constraint',{fraction:p.hit.fraction,feature:p.hit.feature,normal:p.hit.normal});}}
 function hatch(b,f,dt,correctionOnly=false){if((b.fixed&&!b.towerMoved)||b.tower||hatchMode()==='open')return;const p=window.__JUN_TOWER_PORT,C=p.C,mode=hatchMode();if(b.y-H>C.height+EPS&&b.oy-H>C.height+EPS&&b.py-H>C.height+EPS)return;const d0=num_hypot(b.ox-C.x,b.oz-C.z),d1=num_hypot(b.px-C.x,b.pz-C.z);if(mode==='rear'&&b.oz>C.z&&b.pz>C.z)return;if(correctionOnly&&!nearer(b.x-C.x,b.z-C.z,C.r+b.r))return;
  const surface=d=>C.height*num_max(0,1-num_max(0,d-b.r)/C.r),a=b.oy-H-surface(d0),z=b.py-H-surface(d1);
  if(!correctionOnly&&a>=-EPS&&z<0&&d1<C.r+b.r){let lo=0,hi=1;for(let i=0;i<24;i++){const q=(lo+hi)*.5,x=b.ox+(b.px-b.ox)*q,zz=b.oz+(b.pz-b.oz)*q,y=b.oy+(b.py-b.oy)*q;if(y-H-surface(num_hypot(x-C.x,zz-C.z))>=0)lo=q;else hi=q;}const q=(lo+hi)*.5,x=b.ox+(b.px-b.ox)*q,zz=b.oz+(b.pz-b.oz)*q,y=b.oy+(b.py-b.oy)*q,d=num_hypot(x-C.x,zz-C.z)||1,rx=(x-C.x)/d,rz=(zz-C.z)/d,s=C.height/C.r,N=num_hypot(1,s),nx=s*rx/N,nz=s*rz/N,ny=1/N,rel=b.vx*nx+b.vy*ny+b.vz*nz;
   if(rel<0){const j=-1.06*rel;b.vx+=nx*j;b.vy+=ny*j;b.vz+=nz*j;b.x=x+b.vx*dt*(1-q);b.z=zz+b.vz*dt*(1-q);b.y=y+b.vy*dt*(1-q);b.px=b.x;b.pz=b.z;b.py=b.y;b.pathLip=true;b.pathVy=b.vy;emit(b,'hatch-roof-contact',{point:[x,surface(d),zz],normal:[nx,ny,nz],impulse:j,fraction:q});}
  }
  if(b.y-H<=C.height+EPS&&b.y+H>0){const d=num_hypot(b.x-C.x,b.z-C.z),h=surface(d);if(b.y-H<h-EPS&&d<C.r+b.r){if(b.y-H<.0064){const r=p.guardMove({from:{x:b.x,z:b.z},to:{x:b.x,z:b.z},vel:{x:b.vx,z:b.vz},r:b.r,mode});if(r.pass===false)throw Error(r.reason);b.x=r.to.x;b.z=r.to.z;b.vx=r.vel.x;b.vz=r.vel.z;}else{b.y=h+H;if(b.vy<0)b.vy=0;}}}
 }
 const NX=20,NZ=48,head=new Int32Array(NX*NZ),next=new Int32Array(2048),headMoving=new Int32Array(NX*NZ),nextMoving=new Int32Array(2048),neighborCells=Array.from({length:NX*NZ},(_,k)=>{const cx=k%NX,cz=num_floor(k/NX),q=[];for(let z=num_max(0,cz-1);z<=num_min(NZ-1,cz+1);z++)for(let x=num_max(0,cx-1);x<=num_min(NX-1,cx+1);x++)q.push(z*NX+x);return q;}),pI=new Int32Array(65536),pJ=new Int32Array(65536),dirtySweep=new Uint8Array(next.length),bodyPositionRevision=new Uint32Array(next.length),pairPositionA=new Int32Array(pI.length),pairPositionB=new Int32Array(pJ.length),boundaryMemo=new Float64Array(next.length*6),boundaryMemoFlags=new Uint8Array(next.length),boundaryMemoValid=new Uint8Array(next.length);
 function bevel(b,f0,f,dt){
  if(b.fixed||b.plate||b.layer!=='upper'||b.oy-H<DECK-SLOPE*BEVEL-EPS)return;
  const a=b.oy-H-DECK+SLOPE*(b.oz-b.r-f0),z=b.py-H-DECK+SLOPE*(b.pz-b.r-f);if(a< -1e-7||z>0||a<=z)return;
  const q=clamp(a/(a-z),0,1),edge=f0+(f-f0)*q,x=b.ox+(b.px-b.ox)*q,y=b.oy+(b.py-b.oy)*q,cz=b.oz+(b.pz-b.oz)*q,relz=cz-b.r-edge;
  if(relz< -EPS||relz>BEVEL+EPS||num_abs(x)>HALF-b.r+EPS)return;
  const N=num_hypot(1,SLOPE),ny=1/N,nz=SLOPE/N,pv=(f-f0)/dt,relative=b.vy*ny+(b.vz-pv)*nz;if(relative>=-EPS)return;
  const j=-1.06*relative,old=.5*(b.vy*b.vy+b.vz*b.vz),vy=b.vy+j*ny,vz=b.vz+j*nz,next=.5*(vy*vy+vz*vz),work=j*nz*pv;if(next-old-work>1e-8)throw Error('bevel contact energy');
  const rem=dt*(1-q);b.x=x+b.vx*rem;b.y=y+vy*rem;b.z=cz+vz*rem;b.vy=vy;b.vz=vz;b.px=b.x;b.py=b.y;b.pz=b.z;b.pathVy=vy;b.pathLip=true;
  const end=b.z-b.r-f;if(end>=0&&end<=BEVEL){const floor=DECK-SLOPE*end+H;if(b.y<floor){b.y=floor;b.py=floor;}}
  emit(b,'bevel-contact',{point:[x,DECK-SLOPE*relz,cz-b.r],edge,normal:[0,ny,nz],fraction:q,impulse:j,energyBefore:old,energyAfter:next,work,loss:next-old-work,bevelDepth:BEVEL});sound(b.c,null,j,0);
 }
 // Keep the original broad pairs and their order for legacy diagnostics.
 // Discs separated by more than D+2*g cannot touch until at least one of
 // their recorded Y coordinates has moved by g. Always keep sphere pairs.
 const solveIdx=new Uint32Array(pI.length),g=.004;let solveN=0;
 const pgX=new Float64Array(next.length),pgY=new Float64Array(next.length),pgZ=new Float64Array(next.length),pgR=new Float64Array(next.length),pgOY=new Float64Array(next.length),pgPY=new Float64Array(next.length),pgCell=new Uint16Array(next.length),pgFlags=new Uint8Array(next.length);
 // A cap crossing changes relative height. If neither body has any
 // actual vertical drift, d0===d1 exactly and the pair cannot cross.
 // In sparse-fall frames enumerate only pairs incident to a changing body,
 // then restore the exact existing sweep order (these crossings couple).

 // This interval tree only rejects pairs whose physical old/new height
 // bounds make a finite cap crossing impossible, not resting contacts.
 const crossLo=new Float64Array(next.length*4+8),crossHi=new Float64Array(next.length*4+8),crossOrder=[],crossQueue=new Int32Array(128);
 function denseHeightCross(bs,full){const ids=crossOrder,events=[];ids.length=0;for(let i=0;i<bs.length;i++){const b=bs[i];if(!b.pathLip&&!b.sphere)ids.push(i);if(!full){const xx=num_floor((b.x+1.1)/CELL),zz=num_floor((b.z-2)/CELL);pgCell[i]=(zz<0?0:zz>=NZ?NZ-1:zz)*NX+(xx<0?0:xx>=NX?NX-1:xx);}}
  ids.sort((x,y)=>bs[x].oy-bs[y].oy||x-y);let B=1;while(B<ids.length)B*=2;for(let p=0;p<B;p++){const b=p<ids.length?bs[ids[p]]:null;crossLo[B+p]=b?b.oy:Infinity;crossHi[B+p]=b?b.py:-Infinity;}
  for(let k=B-1;k;k--){crossLo[k]=crossLo[2*k];crossHi[k]=num_max(crossHi[2*k],crossHi[2*k+1]);}
  for(let q=0;q<ids.length;q++){const i=ids[q],u=bs[i];if(u.fixed)continue;const lim=u.oy-D+EPS+1e-12,need=u.py-D-1e-12;let sp=1;crossQueue[0]=1;while(sp){const k=crossQueue[--sp];if(crossLo[k]>lim||crossHi[k]<need)continue;if(k<B){crossQueue[sp++]=k*2+1;crossQueue[sp++]=k*2;continue;}
    const j=ids[k-B],l=bs[j];if(i===j)continue;const d0=u.oy-l.oy,d1=u.py-l.py;if(d0<D-EPS||d1>=D||d0<=d1)continue;
    const a=i<j?i:j,b=i<j?j:i;if(full){if(l.fixed&&(u.oy-H<D-EPS||u.py-H>=D||u.oy<=u.py))continue;const r=u.r+l.r+EPS;if(num_max(u.ox,u.px)+r<num_min(l.ox,l.px)||num_min(u.ox,u.px)-r>num_max(l.ox,l.px)||num_max(u.oz,u.pz)+r<num_min(l.oz,l.pz)||num_min(u.oz,u.pz)-r>num_max(l.oz,l.pz))continue;}
    else{const A=pgCell[a],B=pgCell[b];if(num_abs(A%NX-B%NX)>1||num_abs(num_floor(A/NX)-num_floor(B/NX))>1)continue;const dx=u.x-l.x,dz=u.z-l.z,r=u.r+l.r+.018;if(dx*dx+dz*dz>=r*r)continue;}events.push([a,b]);}}
  events.sort(full?(a,b)=>a[0]-b[0]||a[1]-b[1]:(a,b)=>a[0]-b[0]||pgCell[a[1]]-pgCell[b[1]]||b[1]-a[1]);if(events.length>pI.length)throw Error('physical pair capacity');for(let k=0;k<events.length;k++){pI[k]=events[k][0];pJ[k]=events[k][1];}return events.length;}
 function sparseCapPairs(bs,full){const lift=[];for(let i=0;i<bs.length;i++)if(bs[i].oy!==bs[i].py)lift.push(i);if(lift.length*8>bs.length)return denseHeightCross(bs,full);if(!lift.length)return 0;const events=[];
  const ci=q=>{const ix=num_floor((q.x+1.1)/CELL),iz=num_floor((q.z-2)/CELL);return (iz<0?0:iz>=NZ?NZ-1:iz)*NX+(ix<0?0:ix>=NX?NX-1:ix);};if(!full)for(let i=0;i<bs.length;i++)pgCell[i]=ci(bs[i]);
  for(const h of lift){const moving=bs[h];for(let k=0;k<bs.length;k++){if(k===h||k<h&&bs[k].oy!==bs[k].py)continue;const i=h<k?h:k,j=h<k?k:h,a=bs[i],b=bs[j];if(a.sphere||b.sphere||a.fixed&&b.fixed)continue;
   const up=a.oy>=b.oy?a:b,dn=up===a?b:a,d0=up.oy-dn.oy,d1=up.py-dn.py;if(up.fixed||up.pathLip||dn.pathLip||d0<D-EPS||d1>=D||d0<=d1)continue;
   if(full){if(a.fixed||b.fixed){const u=a.fixed?b:a;if(u.fixed||u.pathLip||u.oy-H<D-EPS||u.py-H>=D||u.oy<=u.py)continue;}const r=up.r+dn.r+EPS;if(num_max(up.ox,up.px)+r<num_min(dn.ox,dn.px)||num_min(up.ox,up.px)-r>num_max(dn.ox,dn.px)||num_max(up.oz,up.pz)+r<num_min(dn.oz,dn.pz)||num_min(up.oz,up.pz)-r>num_max(dn.oz,dn.pz))continue;}
   else{const A=pgCell[i],B=pgCell[j];if(num_abs(A%NX-B%NX)>1||num_abs(num_floor(A/NX)-num_floor(B/NX))>1)continue;const dx=a.x-b.x,dz=a.z-b.z,r=a.r+b.r+.018;if(dx*dx+dz*dz>=r*r)continue;}
   events.push([i,j]);}}
  events.sort(full?(a,b)=>a[0]-b[0]||a[1]-b[1]:(a,b)=>a[0]-b[0]||pgCell[a[1]]-pgCell[b[1]]||b[1]-a[1]);if(events.length>pI.length)throw Error('physical pair capacity');for(let k=0;k<events.length;k++){pI[k]=events[k][0];pJ[k]=events[k][1];}return events.length;}
 // A disc pair with no current vertical penetration cannot act.
 // While all actual Y coordinates are unchanged, enumerate just the
 // currently admissible projection candidates. A single vertical change
 // immediately reopens original order *after* the current pair.
 const verticalSlots=new Uint32Array(pI.length);
 function actualSlabList(bs,n,packed){let used=0;for(let pos=0;pos<n;pos++){const k=packed?solveIdx[pos]:pos,ia=pI[k],ib=pJ[k];if((pgFlags[ia]|pgFlags[ib])&2||D-num_abs(pgY[ia]-pgY[ib])>TOL)verticalSlots[used++]=pos;}return used;}
 function getPairs(bodies,remember=false,full=false,crossOnly=false){if(remember)solveN=0;if(bodies.length>next.length)throw Error('active contact index capacity');if(crossOnly){const count=sparseCapPairs(bodies,full);if(count>=0)return count;}let n=0;if(full){const moving=[],movingY=[],landing=[],landingSet=new Uint8Array(bodies.length);for(let i=0;i<bodies.length;i++){const a=bodies[i];if(a.fixed)continue;moving.push(i);if(a.oy!==a.py)movingY.push(i);if(!a.pathLip&&a.oy-H>=D-EPS&&a.py-H<D&&a.oy>a.py){landing.push(i);landingSet[i]=1;}}for(let i=0,m=0,l=0,y=0;i<bodies.length;i++){while(y<movingY.length&&movingY[y]<=i)y++;while(m<moving.length&&moving[m]<=i)m++;while(l<landing.length&&landing[l]<=i)l++;const fixed=bodies[i].fixed,all=!fixed&&landingSet[i],flat=bodies[i].oy===bodies[i].py,list=fixed?landing:flat?movingY:moving,start=all?i+1:fixed?l:flat?y:m,end=all?bodies.length:list.length;for(let pos=start;pos<end;pos++){const j=all?pos:list[pos];const a=bodies[i],b=bodies[j];if(a.sphere||b.sphere)continue;const up=a.oy>=b.oy?a:b,dn=up===a?b:a,d0=up.oy-dn.oy,d1=up.py-dn.py;if(up.fixed||up.pathLip||dn.pathLip||d0<D-EPS||d1>=D||d0<=d1)continue;const r=up.r+dn.r+EPS;if(num_max(up.ox,up.px)+r<num_min(dn.ox,dn.px)||num_min(up.ox,up.px)-r>num_max(dn.ox,dn.px)||num_max(up.oz,up.pz)+r<num_min(dn.oz,dn.pz)||num_min(up.oz,up.pz)-r>num_max(dn.oz,dn.pz))continue;if(n>=pI.length)throw Error('physical pair capacity');pI[n]=i;pJ[n++]=j;}}return n;}
  head.fill(-1);headMoving.fill(-1);for(let i=0;i<bodies.length;i++){const a=bodies[i],xx=num_floor((a.x+1.1)/CELL),zz=num_floor((a.z-2.0)/CELL),x=xx<0?0:xx>=NX?NX-1:xx,z=zz<0?0:zz>=NZ?NZ-1:zz,k=z*NX+x;next[i]=head[k];head[k]=i;if(!a.fixed){nextMoving[i]=headMoving[k];headMoving[k]=i;}a.cx=x;a.cz=z;pgCell[i]=k;pgX[i]=a.x;pgZ[i]=a.z;pgY[i]=a.y;pgR[i]=a.r;pgFlags[i]=(a.fixed?1:0)|(a.sphere?2:0)|(a.tower?4:0)|(a.pathLip?8:0);pgOY[i]=a.oy;if(crossOnly)pgPY[i]=a.py;if(remember){a.gx=a.x;a.gz=a.z;a.gy=a.y;}}
  for(let i=0;i<bodies.length;i++){const fl=pgFlags[i],fixed=fl&1,heads=fixed?headMoving:head,links=fixed?nextMoving:next,cells=neighborCells[pgCell[i]],x=pgX[i],z=pgZ[i],y=pgY[i],r=pgR[i],oy=pgOY[i],py=pgPY[i];for(let k=0;k<cells.length;k++)for(let j=heads[cells[k]];j>i;j=links[j]){const fj=pgFlags[j];if(fl&2?!(fj&4):fj&2&&!(fl&4))continue;
   if(crossOnly){if((fl|fj)&10)continue;const dy=oy-pgOY[j],sign=dy>=0?1:-1,d0=sign*dy,d1=sign*(py-pgPY[j]);if((sign>0?fl:fj)&1||d0<D-EPS||d1>=D||d0<=d1)continue;}
   const dx=x-pgX[j],dz=z-pgZ[j],rr=r+pgR[j]+.018;if(dx*dx+dz*dz>=rr*rr)continue;if(n>=pI.length)throw Error('physical pair capacity');if(remember&&((fl|fj)&2||num_abs(y-pgY[j])<=D+2*g+1e-12))solveIdx[solveN++]=n;pI[n]=i;pJ[n++]=j;}}

  return n;
 }
 function allContacts(bodies,existing=null,compact=false){let m=0,worst=null;const count=existing===null?getPairs(bodies):compact?solveN:existing;for(let ii=0;ii<count;ii++){const i=compact?solveIdx[ii]:ii,a=bodies[pI[i]],b=bodies[pJ[i]];if(a.sphere||b.sphere){const penetration=-actualSphereGap(a,b);if(penetration>m){m=penetration;worst=[a.id,b.id];}continue;}const v=D-num_abs(a.y-b.y);if(v<=m)continue;const dx=a.x-b.x,dz=a.z-b.z,bound=a.r+b.r-m+1e-12;if(bound>0&&dx*dx+dz*dz>bound*bound)continue;const r=a.r+b.r-num_hypot(dx,dz);if(r>0&&num_min(v,r)>m){m=num_min(v,r);worst=[a.id,b.id];}}return[m,worst];}
 // Edge-domain ownership is transferred only by an actual raw floor
 // trajectory over the front lip, then the finite coin pitches and falls.
 // Do not run horizontal-disc constraints on its tilted shape.
 const ed=window.__JUN_EDGE_ROLL;
 function edgeGap(p,q){const a=[0,num_cos(p.theta),num_sin(p.theta)],b=q.edgeTheta!==undefined?[0,num_cos(q.edgeTheta),num_sin(q.edgeTheta)]:[0,1,0],d=[q.x-p.x,q.y-p.y,q.z-p.z],dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2],mag=u=>num_hypot(...u),cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],axis=[d,[1,0,0],[0,1,0],[0,0,1],a,b,cross(a,b)];let max=-Infinity;for(const u of axis){const m=mag(u);if(!m)continue;const n=u.map(v=>v/m),extent=(axis,r,h)=>{const v=num_min(1,num_abs(dot(axis,n)));return h*v+r*num_sqrt(num_max(0,1-v*v));},g=num_abs(dot(d,n))-extent(a,.048,H)-(q.ball?q.r:extent(b,q.r,H));max=num_max(max,g);}return max;}
 function edgeOthers(coins,b){return coins.filter(c=>c!==b.c).map(c=>{const q=active.get(c),ball=!(c.kind==='medal'||c.kind==='red10');return q?{x:q.x,y:q.y,z:q.z,r:q.r,edgeTheta:q.edgeTheta,ball:false,id:q.id,vx:q.vx,vz:q.vz,vy:q.vy}:{x:xWorld(c.x),y:ball?radius(c):H,z:zWorld(c.y),r:radius(c),ball,id:id(c),vx:c.vx*SX,vz:c.vy*SZ,vy:0};});}
 function edgeClear(path,from,to,others,strict=false){const rows=path.rows.filter(p=>p.t>=from-1/2400&&p.t<=to+1/2400);if(!rows.length)return true;let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity,zmin=Infinity,zmax=-Infinity;for(const p of rows){xmin=num_min(xmin,p.x);xmax=num_max(xmax,p.x);ymin=num_min(ymin,p.y);ymax=num_max(ymax,p.y);zmin=num_min(zmin,p.z);zmax=num_max(zmax,p.z);}for(const q of others){const span=to-from,speed=num_hypot(q.vx||0,q.vy||0,q.vz||0),margin=strict?.05+speed*span:.0003,r=.048+q.r+margin,h=.048+(q.ball?q.r:H)+margin;if(q.x<xmin-r||q.x>xmax+r||q.y<ymin-h||q.y>ymax+h||q.z<zmin-r||q.z>zmax+r)continue;const near=rows.some(p=>num_abs(p.x-q.x)<.048+q.r+margin&&num_abs(p.z-q.z)<.048+q.r+margin&&num_abs(p.y-q.y)<.048+(q.ball?q.r:H)+margin);if(!near)continue;for(const p of rows){const g=edgeGap(p,q);if(g<margin)return false;}}return true;}
 function startEdge(b,coins,t){if(!b.tower||b.edgePath||!b.towerLipEligible||b.z<=LIP+1e-7||num_abs(b.y-H)>.0001||num_abs(b.vx)>1e-7||num_abs(b.vz)>.12||t<(b.edgeTry||0)||[...active.values()].some(q=>q.support===b.c))return false;b.edgeTry=t+.075;if(b.z>LIP+.048+1e-8)return false;const others=edgeOthers(coins,b),initial={x:b.x,y:H,z:LIP+num_min(b.z-LIP,.048),theta:0};for(const q of others){if(num_abs(initial.x-q.x)<.048+q.r+.05&&num_abs(initial.z-q.z)<.048+q.r+.05&&num_abs(initial.y-q.y)<.048+(q.ball?q.r:H)+.05&&edgeGap(initial,q)<.05)return false;}let path;try{path=ed.physicalEdge({id:String(b.id),x:b.x,z:b.z,y:H,vx:b.vx,vz:b.vz,lip:LIP});}catch(e){return false;}if(!path.pass||path.maxPen>.0002||path.energyResidual>1e-7||!edgeClear(path,0,path.final.t,others,true))return false;b.edgePath=path;b.edgeAt=0;b.edgeTheta=0;b.mode='tower-edge-roll';b.support=null;emit(b,'tower-edge-physical-start',{lip:LIP,eligible:b.towerLipEligible,overhang:b.z-LIP,initial:path.initial,energyResidual:path.energyResidual,geometryBound:path.maxPen,rotation:path.maxTheta});return true;}
 function advanceEdge(b,coins,dt,handed){const path=b.edgePath,t0=b.edgeAt,t1=num_min(path.final.t,t0+dt);if(!edgeClear(path,t0,t1,edgeOthers(coins,b)))throw Object.assign(Error('tower edge path encountered a physical neighbor'),{upperUncommitted:true});let k=0;while(k+1<path.rows.length&&path.rows[k+1].t<t1)k++;const p=path.rows[k],q=path.rows[num_min(k+1,path.rows.length-1)],v=q.t>p.t?(t1-p.t)/(q.t-p.t):0,lerp=n=>p[n]+(q[n]-p[n])*v;b.x=lerp('x');b.y=lerp('y');b.z=lerp('z');b.vx=lerp('vx');b.vy=lerp('vy');b.vz=lerp('vz');b.edgeTheta=lerp('theta');b.angle=num_abs(b.edgeTheta);b.mode='tower-edge-roll';b.edgeAt=t1;sync(b.c,b);
  if(t1>=path.final.t-1e-12){const q=path.final;emit(b,'tower-real-front-edge',{physicalSameObject:true,tower:b.tower,eligible:b.towerLipEligible,release:path.events.find(e=>e.type==='physical-lip-release'),geometryBound:path.maxPen});emit(b,'receiver-handoff',{physicalSameObject:true,tower:b.tower,plane:-.075,actualFiniteReceiver:q,edgeProof:path.events,geometryBound:path.maxPen,energyResidual:path.energyResidual});active.delete(b.c);handed.add(b.c);handed.finiteReceived.add(b.c);}}
 // Supported horizontal tower coins have a genuine planar degree of
 // freedom: solve the first finite sphere/cylinder contact before endpoint
 // projection. The vertical normal is borne by the already-established
 // floor or real cap. Sphere centers remain fixed during this split segment;
 // their equal-opposite velocity is retained for the ordinary lower step.
 // A correction demanded by a separate medal pair must not move a tower
 // cylinder through a sphere (or the sphere through another tower). Use
 // the same true height-dependent shape and the existing TOL; these are
 // position constraints, never movement/lottery/receiver witnesses.
 function sphereProjected(b,dx,dz,f,towerContact,partner,spheres,towers){const base=projected(b,dx,dz,f,towerContact);if(!spheres.length||!towers.length||(!b.sphere&&!b.tower)||num_abs(base[0])+num_abs(base[1])<=EPS)return base;const normals=[];
  for(const q of b.sphere?towers:spheres){if(q===partner)continue;const d=num_hypot(b.x-q.x,b.z-q.z);if(d<=EPS)continue;const g=actualSphereGap(b,q);if(g<=TOL+EPS)normals.push([(b.x-q.x)/d,(b.z-q.z)/d]);}
  if(!normals.length)return base;const e=.00006,r=b.wallR??b.r;
  if(HALF-r-b.x<e)normals.push([-1,0]);if(b.x+HALF-r<e)normals.push([1,0]);
  if(b.fixed&&b.z>=LIP-1e-6)normals.push([0,-1]);if(b.layer==='upper'&&b.y-H>=DECK-TOL&&b.z-(COVER+b.r)<e||b.layer!=='receiver'&&b.y-H<DECK-TOL&&b.y+H>0&&b.z>=f-.12&&b.z-(f+b.r)<e)normals.push([0,1]);
  const feasible=(x,z)=>normals.every(n=>n[0]*x+n[1]*z>=-1e-12);if(feasible(base[0],base[1]))return base;let out=[0,0],best=base[0]**2+base[1]**2;
  for(const n of normals){const inward=base[0]*n[0]+base[1]*n[1];if(inward>=0)continue;const x=base[0]-inward*n[0],z=base[1]-inward*n[1],d=(x-base[0])**2+(z-base[1])**2;if(d<best&&feasible(x,z)){out=[x,z];best=d;}}return out;
 }
 // A vertical stacking correction may only use an available physical
 // direction. If a nearby sphere occupies the proposed higher slab, keep
 // the true sphere boundary and let the existing side contact solve the
 // two discs instead of snapping the upper cylinder into solid material.
 function verticalSphereAllowed(b,dy,spheres){if(!b.tower||!spheres.length||num_abs(dy)<=EPS)return true;for(const q of spheres){const sr=q.wallR,dx=b.x-q.x,dz=b.z-q.z,reach=b.r+sr+TOL;if(num_abs(dx)>reach||num_abs(dz)>reach)continue;const h=num_max(0,num_hypot(dx,dz)-b.r),y0=b.y-sr,y1=b.y+dy-sr,near=y0*y1<=0?0:num_min(num_abs(y0),num_abs(y1)),g0=num_hypot(h,num_max(0,num_abs(y0)-H))-sr,gm=num_hypot(h,num_max(0,near-H))-sr,allowed=num_min(-TOL,g0);if(gm<allowed-1e-10){if(transition)emit(b,'tower-cap-vertical-sphere-block',{sphere:q.id,sphereCenter:[q.x,sr,q.z],sphereRadius:sr,from:[b.x,b.y,b.z],proposed:[b.x,b.y+dy,b.z],g0,gm,allowed});return false;}}return true;
 }
 function horizontalSphereFraction(a,b,am,bm,spheres,towers){if(!spheres.length||!towers.length||!a.sphere&&!a.tower&&!b.sphere&&!b.tower)return 1;let fraction=1,witness=null;const motion=q=>q===a?am:q===b?bm:[0,0],seen=new Set;
  function offer(disc,sphere){const key=disc.id+':'+sphere.id;if(seen.has(key))return;seen.add(key);const dm=motion(disc),sm=motion(sphere),x=disc.x-sphere.x,z=disc.z-sphere.z,u=dm[0]-sm[0],v=dm[1]-sm[1],aa=u*u+v*v;if(aa<=EPS*EPS)return;
   const sr=sphere.wallR,dy=num_max(0,num_abs(sr-disc.y)-H),rad=disc.r,reach=rad+sr;if(dy>=sr||num_min(x,x+u)>reach||num_max(x,x+u)<-reach||num_min(z,z+v)>reach||num_max(z,z+v)<-reach)return;const t=clamp(-(x*u+z*v)/aa,0,1),h0=num_hypot(x,z),hm=num_hypot(x+u*t,z+v*t),g0=num_hypot(num_max(0,h0-rad),dy)-sr,gm=num_hypot(num_max(0,hm-rad),dy)-sr;
   if(g0<-.0002-EPS){const error=Error('sphere position constraint starts beyond tolerance');error.physical={tower:disc.id,sphere:sphere.id,g0,pose:[disc.x,disc.y,disc.z],spherePose:[sphere.x,sr,sphere.z],initial:[disc.ox,disc.oy,disc.oz],raw:[disc.px,disc.py,disc.pz],atCorrection:{solid:disc.solid,floor:disc.floor,supportId:disc.support?id(disc.support):null,newCap:disc.newCap?{base:disc.newCap.dn.id,t:disc.newCap.fraction,j:disc.newCap.impulse}:null,clock:!!disc.clockIsland,segments:disc.spherePath||null}};error.clockRetry=[disc.id,sphere.id];throw error;}
   const allowed=num_min(-TOL,g0);if(gm>=allowed-1e-10)return;const limit=sr+allowed;if(limit<=dy)return;const rr=rad+num_sqrt(num_max(0,limit*limit-dy*dy)),bb=x*u+z*v,cc=x*x+z*z-rr*rr,discQ=bb*bb-aa*cc;
   if(bb>=0||discQ<0)return;const f=clamp(cc<=0?0:(-bb-num_sqrt(num_max(0,discQ)))/aa,0,1);
   if(f<fraction){fraction=f;witness={disc,sphere,from:[disc.x,disc.y,disc.z],proposed:[disc.x+dm[0],disc.y,disc.z+dm[1]],sphereFrom:[sphere.x,sr,sphere.z],sphereProposed:[sphere.x+sm[0],sr,sphere.z+sm[1]],g0,gm,allowed,fraction:f};}
  }
  if(a.tower)for(const q of spheres)offer(a,q);if(b.tower)for(const q of spheres)offer(b,q);if(a.sphere)for(const q of towers)offer(q,a);if(b.sphere)for(const q of towers)offer(q,b);
  if(witness&&transition){const {disc,sphere,...w}=witness;emit(disc,'tower-sphere-projection-limited',{sphere:sphere.id,...w});}return fraction;
 }
 function supportedSpherePathCone(b,bs,at,vx,vz){const normals=[];for(const q of bs){if(!q.sphere)continue;const sr=q.wallR,dx=at[0]-q.x,dz=at[2]-q.z,d=num_hypot(dx,dz);if(d<=EPS)continue;const g=sphereKernel.gap([dx,at[1]-sr,dz],b.r,H,sr);if(g<=TOL+EPS)normals.push({id:q.id,normal:[dx/d,dz/d],gap:g});}
  const feasible=(x,z)=>normals.every(q=>q.normal[0]*x+q.normal[1]*z>=-1e-12);if(feasible(vx,vz))return{x:vx,z:vz,normals};let out={x:0,z:0,normals},best=vx*vx+vz*vz;for(const q of normals){const n=q.normal,inward=vx*n[0]+vz*n[1];if(inward>=0)continue;const x=vx-inward*n[0],z=vz-inward*n[1],d=(x-vx)**2+(z-vz)**2;if(d<best&&feasible(x,z)){best=d;out={x,z,normals};}}return out;
 }
 function supportedSphereSweep(b,bs,dt){if(!bs.length||!b.tower||!b.solid||num_abs(b.oy-b.py)>EPS||num_abs(b.vy)>EPS)return;
  let from=[b.ox,b.oy,b.oz],to=[b.px,b.py,b.pz],elapsed=0,remain=dt,segments=[],hitAny=false,lastProof=null;
  for(let iter=0;iter<8;iter++){let best=null;
   for(const q of bs){if(!q.sphere)continue;const sr=q.wallR,reach=b.r+sr;if(num_min(from[0],to[0])-reach>q.x||num_max(from[0],to[0])+reach<q.x||num_min(from[2],to[2])-reach>q.z||num_max(from[2],to[2])+reach<q.z||num_abs(from[1]-sr)>sr+H)continue;
    const relative=p=>[p[0]-q.x,p[1]-sr,p[2]-q.z],proof=sphereKernel.sphereCylinderSweep(relative(from),relative(to),b.r,H,sr);
    if(proof.invalid){const error=Error('sphere cylinder initial contact invalid');error.physical={tower:b.id,sphere:q.id,proof,from,to};throw error;}if(!proof.hit)continue;
    if(!best||proof.t<best.proof.t-EPS||num_abs(proof.t-best.proof.t)<=EPS&&q.id<best.q.id)best={q,proof};}
   if(!best){segments.push({from:from.slice(),to:to.slice(),offset:elapsed,duration:remain});from=to;remain=0;break;}
   hitAny=true;const {q,proof}=best,sr=q.wallR,n=proof.normal,used=remain*proof.t,at=from.map((v,i)=>v+(to[i]-v)*proof.t);
   segments.push({from:from.slice(),to:at.slice(),offset:elapsed,duration:used});elapsed+=used;remain-=used;
   const impulse=sphereKernel.sphereCylinderImpulse([b.vx,b.vy,b.vz],[q.vx,0,q.vz],n,false);
   if(impulse.invalid){const error=Error('unresolved constrained sphere normal');error.physical={tower:b.id,sphere:q.id,normal:n,pose:at,impulse};throw error;}
   [b.vx,b.vy,b.vz]=impulse.disc;[q.vx,,q.vz]=impulse.sphere;
   const contactPoint=[q.x+sr*n[0],sr+sr*n[1],q.z+sr*n[2]],supportId=b.support?id(b.support):null;
   if(transition)emit(b,'tower-supported-sphere-first-contact',{sphere:q.id,sphereKind:q.c.kind,sphereRadius:sr,discRadius:b.r,discCenter:at,sphereCenter:[q.x,sr,q.z],contactPoint,normal:n,fraction:proof.t,outerOffset:elapsed,contactGap:proof.contactGap,actualFrom:from,proposedTo:to,supportId,actualFloor:!!b.floor,impulse:impulse.impulse,relative:impulse.rel,energyBefore:impulse.energyBefore,energyAfter:impulse.energyAfter});
   from=at;if(remain<=EPS){remain=0;break;}
   // The true post-impact velocities are kept. Only the position path is
   // clipped to the tangent of the sphere fixed in this substep.
   const cone=supportedSpherePathCone(b,bs,at,b.vx,b.vz),vx=cone.x,vz=cone.z;lastProof={sphere:q.id,proof,impulse,cone,at,from:from.slice(),to:to.slice(),remaining:remain,spherePose:[q.x,q.wallR,q.z]};if(transition&&(vx!==b.vx||vz!==b.vz))emit(b,'tower-supported-sphere-path-cone',{pose:at,physicalVelocity:[b.vx,b.vz],pathVelocity:[vx,vz],constraints:cone.normals});
   to=[at[0]+vx*remain,at[1],at[2]+vz*remain];if(num_hypot(to[0]-at[0],to[2]-at[2])<=EPS){segments.push({from:at.slice(),to:at.slice(),offset:elapsed,duration:remain});remain=0;break;}
  }
  if(remain>EPS){const error=Error('supported sphere contact event budget');error.physical={tower:b.id,remain,segments,lastProof};throw error;}
  if(hitAny){b.spherePath=segments;b.x=from[0];b.y=from[1];b.z=from[2];b.px=b.x;b.py=b.y;b.pz=b.z;b.pathVy=b.vy;}
 }

 // Only activate this solver on a real 3D first contact of an unsupported
 // lower tower coin with a sphere. No substitute tower, random event or snap.
 function synchronizedAirIsland(bs,towerBodies,externalSpheres,dt,f,deferSphere,seedContact){if(!externalSpheres.length||!towerBodies.length)return;
  let hit=false;for(const b of towerBodies){if(b.layer!=='lower'||b.solid)continue;for(const q of externalSpheres){const r=b.r+q.wallR;if(num_min(b.ox,b.px)-r>q.x||num_max(b.ox,b.px)+r<q.x||num_min(b.oz,b.pz)-r>q.z||num_max(b.oz,b.pz)+r<q.z)continue;const target=[q.x,q.wallR,q.z],rel=[b.ox-target[0],b.oy-target[1],b.oz-target[2]],end=[b.px-target[0],b.py-target[1],b.pz-target[2]],proof=sphereKernel.sphereCylinderSweep(rel,end,b.r,H,q.wallR);if(proof.hit){hit=true;break;}}if(hit)break;}if(!hit&&!deferSphere?.size&&!seedContact?.size)return;
  const fail=(reason,details)=>{const e=Error('finite common-clock island: '+reason);e.splitAir=true;e.physical={reason,details};throw e;};
  const frame={bodies:bs.map(q=>({entity:q,id:q.id,r:q.r,wallR:q.wallR,tower:!!q.tower,solid:!!q.solid,fixed:!!q.fixed,sphere:!!q.sphere,floor:!!q.floor,plate:!!q.plate,layer:q.layer,from:[q.ox,q.oy,q.oz],raw:[q.px,q.py,q.pz],position:[q.x,q.y,q.z],velocity:[q.vx,q.vy,q.vz],prior:q.spherePath||null}))},kernel=sphereKernel,T=1e-10,skin=TOL,repr=1e-9;
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],plus=(a,b,k)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]],xyz=[1,1,1],xz=[1,0,1],zero=[0,0,0];
const bodies=frame.bodies.filter(b=>b.layer==='lower'||b.sphere).map(q=>{const sphere=q.sphere,p=sphere?[q.from[0],q.wallR,q.from[2]]:q.from.slice(),v=sphere?zero.slice():sub(q.raw,q.from).map(x=>x/dt);return {...q,p,v,w:q.velocity.slice(),inv:q.sphere?xz:q.fixed?zero:xyz,move:q.fixed?zero:xyz};});
const coins=bodies.filter(b=>!b.sphere),spheres=bodies.filter(b=>b.sphere),active=new Set,history=[];
function sphereInfo(a,b){const dx=a.p[0]-b.p[0],dz=a.p[2]-b.p[2],dy=a.p[1]-b.p[1],rh=num_hypot(dx,dz),ex=num_max(0,rh-a.r),ey=Math.sign(dy)*num_max(0,num_abs(dy)-H),l=num_hypot(ex,ey);return {g:l-b.wallR,n:[rh&&l?ex*dx/(rh*l):0,l?ey/l:0,rh&&l?ex*dz/(rh*l):0]};}
function broad(a,b,remaining){const reach=a.r+(b.sphere?b.wallR:b.r),x=a.p[0]-b.p[0],z=a.p[2]-b.p[2],u=(a.v[0]-b.v[0])*remaining,v=(a.v[2]-b.v[2])*remaining;return num_min(x,x+u)<=reach+skin&&num_max(x,x+u)>=-reach-skin&&num_min(z,z+v)<=reach+skin&&num_max(z,z+v)>=-reach-skin;}
function sphereTOI(a,b,h){if(!broad(a,b,h))return null;const rel=sub(a.p,b.p),to=plus(rel,sub(a.v,b.v),h),g=sphereInfo(a,b);if(g.g<=repr&&dot(sub(a.v,b.v),g.n)>=-T&&dot(sub(a.v,b.v),g.n)*h>=-1e-12)return null;const proof=kernel.sphereCylinderSweep(rel,to,a.r,H,b.wallR);if(proof.invalid)throw Error('invalid start sphere '+[a.id,b.id,g.g]);return proof.hit?proof.t*h:null;}
for(const a of coins)if(a.tower&&(!a.solid||deferSphere?.has(a.id)))for(const b of spheres)if(sphereTOI(a,b,dt)!==null){active.add(a);active.add(b);}
if(seedContact)for(const q of bodies)if(seedContact.has(q.id))active.add(q);for(let i=0;i<coins.length;i++)coins[i].ci=i;for(let j=0;j<spheres.length;j++)spheres[j].si=j;const initially=[...active];groupAt(initially);const firstIds=[...active].map(o=>o.id);if(!firstIds.length)return null;
function capPair(a,b){const up=a.p[1]>=b.p[1]?a:b,dn=up===a?b:a;return {up,dn,d:up.p[1]-dn.p[1]-D};}
function capTOI(a,b,h){if(a.fixed&&b.fixed||!broad(a,b,h))return null;const {up,dn,d}=capPair(a,b),speed=up.v[1]-dn.v[1];if(d< -skin||speed>=-T||speed*h>=-1e-12)return null;const t=num_max(0,d/-speed);if(t>h)return null;const x=up.p[0]-dn.p[0]+(up.v[0]-dn.v[0])*t,z=up.p[2]-dn.p[2]+(up.v[2]-dn.v[2])*t;return x*x+z*z<(up.r+dn.r-1e-9)**2?t:null;}
function groupAt(seeds){const reach=new Set(seeds),todo=[...reach],rows=[],seen=new Set,coinCount=coins.length,sphereCount=spheres.length,capBase=coinCount*sphereCount;
  function visit(a,b,orb){const key=orb?a.ci*sphereCount+b.si:capBase+a.ci*coinCount+b.ci;if(seen.has(key))return;seen.add(key);let e;if(orb){const {g,n}=sphereInfo(a,b);if(g>repr||g< -skin-1e-8)return;e={a,b,n,k:'orb',g,key};}
   else{if(a.fixed&&b.fixed)return;const {up,dn,d}=capPair(a,b);if(d< -skin-1e-8||d>repr||!nearer(up.p[0]-dn.p[0],up.p[2]-dn.p[2],up.r+dn.r-1e-9))return;e={a:up,b:dn,n:[0,1,0],k:'cap',g:d,key};}
   rows.push(e);if(!reach.has(a)){reach.add(a);todo.push(a);}if(!reach.has(b)){reach.add(b);todo.push(b);}}
  for(let i=0;i<todo.length;i++){const q=todo[i];if(q.sphere){for(const a of coins)if(a.tower)visit(a,q,true);}else{if(q.tower)for(const b of spheres)visit(q,b,true);for(const b of coins)if(b!==q){if(q.ci<b.ci)visit(q,b,false);else visit(b,q,false);}}}
  for(const q of reach)active.add(q);rows.sort((a,b)=>a.key-b.key);return rows;}
function solve(edges,field,mob,phys){const impulses=edges.map(e=>{const va=e.a[field],vb=e.b[field],ia=e.a[mob],ib=e.b[mob],n=e.n,den=n[0]*n[0]*(ia[0]+ib[0])+n[1]*n[1]*(ia[1]+ib[1])+n[2]*n[2]*(ia[2]+ib[2]);return{e,l:0,va,vb,ia,ib,n,den,target:phys&&e.k==='orb'?-.03*num_min(0,(va[0]-vb[0])*n[0]+(va[1]-vb[1])*n[1]+(va[2]-vb[2])*n[2]):0};});
 let maxerr=Infinity,passes=0;for(;passes<8192;passes++){for(const c of impulses){const {n,va,vb,ia,ib,den}=c;if(den<1e-14)continue;const rel=(va[0]-vb[0])*n[0]+(va[1]-vb[1])*n[1]+(va[2]-vb[2])*n[2],newL=num_max(0,c.l+(c.target-rel)/den),dl=newL-c.l;if(dl){for(let k=0;k<3;k++){va[k]+=dl*n[k]*ia[k];vb[k]-=dl*n[k]*ib[k];}c.l=newL;}}
 maxerr=0;for(const c of impulses){const {va,vb,n}=c,rel=((va[0]-vb[0])*n[0]+(va[1]-vb[1])*n[1]+(va[2]-vb[2])*n[2])-c.target;maxerr=num_max(maxerr,c.l>1e-12?num_abs(rel):num_max(0,-rel));}if(maxerr<3e-11)break;}
 if(maxerr>=3e-11)throw Error('unresolved manifold '+field+' '+maxerr+' '+passes);return {passes,err:maxerr,applied:impulses.filter(c=>c.l>1e-12).map(c=>({a:c.e.a.id,b:c.e.b.id,k:c.e.k,l:c.l}))};}
function advance(t){for(const b of bodies){const f=b.p;b.p=plus(b.p,b.v,t);if(b.tower&&t>0){b.segs??=[];b.segs.push({from:f.slice(),to:b.p.slice(),offset:elapsed,duration:t});}}}
function energy(){return bodies.reduce((sum,b)=>sum+(b.fixed&&!b.sphere?0:.5*dot(b.w,b.w)),0);}
const capWitness=new Map;let elapsed=0,last=-1,zeroSteps=0,minSphere=Infinity,peakEnergyGain=0,why=null;
try{for(let step=0;step<512&&elapsed<dt-1e-12;step++){
 const h=dt-elapsed,events=[];for(const a of coins)if(a.tower)for(const b of spheres)if(active.has(a)||active.has(b)){const t=sphereTOI(a,b,h);if(t!==null)events.push({a,b,k:'orb',t});}
 for(let i=0;i<coins.length;i++)for(let j=i+1;j<coins.length;j++){const a=coins[i],b=coins[j];if(!active.has(a)&&!active.has(b))continue;const t=capTOI(a,b,h);if(t!==null)events.push({a,b,k:'cap',t});}
 events.sort((a,b)=>a.t-b.t||a.a.id-b.a.id||a.b.id-b.b.id);const h1=events.length?events[0].t:h;
 // Independently verify actual finite sphere gap along accepted intervals.
 for(const a of coins)if(a.tower)for(const b of spheres)if((active.has(a)||active.has(b))&&broad(a,b,h1)){const rel=sub(a.p,b.p),proof=kernel.sphereCylinderSweep(rel,plus(rel,sub(a.v,b.v),h1),a.r,H,b.wallR),g0=kernel.gap(rel,a.r,H,b.wallR),gmin=proof.min??num_min(proof.g0,proof.g1);minSphere=num_min(minSphere,gmin);if(proof.invalid||gmin<num_min(0,g0)-1e-9)throw Error('crossed finite orb '+[a.id,b.id,g0,gmin]);}
 advance(h1);elapsed+=h1;if(!events.length)break;const seed=events.filter(e=>e.t<=h1+1e-12).flatMap(e=>[e.a,e.b]),rows=groupAt(seed),old=new Map;for(const q of active)old.set(q,q.w.slice());
 const e0=energy(),phys=solve(rows,'w','inv',true);peakEnergyGain=num_max(peakEnergyGain,energy()-e0);for(const q of active)if(!q.fixed)q.v=plus(q.v,sub(q.w,old.get(q)),1);const geom=solve(rows,'v','move',false);
 for(const e of rows)if(e.k==='cap'&&(e.a.tower||e.b.tower)){const imp=phys.applied.find(v=>v.a===e.a.id&&v.b===e.b.id&&v.k==='cap')?.l||0;if(imp>0||events[0].k==='cap'&&(e.a===events[0].a||e.a===events[0].b)&&(e.b===events[0].a||e.b===events[0].b))capWitness.set(e.a.id,{upper:e.a.id,lower:e.b.id,t:elapsed,p:e.a.p.slice(),q:e.b.p.slice(),imp});}
 history.push({t:elapsed,first:[events[0].k,events[0].a.id,events[0].b.id],contacts:rows.map(q=>[q.k,q.a.id,q.b.id]),phys,geom});
 if(elapsed-last<1e-13){if(++zeroSteps>4)throw Error('true same-clock manifold did not advance');}else zeroSteps=0;last=elapsed;
 }if(elapsed<dt-1e-12)throw Error('event budget exhausted');}catch(e){why=String(e);}

  if(why)fail(why,{elapsed,dt,firstIds,history:history.slice(-2)});if(peakEnergyGain>1e-7||minSphere< -TOL-1e-9)fail('invalid finite reaction',{peakEnergyGain,minSphere});
  // Each body is still the game's original owner. Demand actual free-flight
  // geometry on this first integration scope. Exotic pre-existing surfaces
  // stay uncommitted instead of becoming fabricated cap/receiver contacts.
  const affectedPrior=[...active].filter(q=>q.prior).map(q=>q.id);if(affectedPrior.length){const e=Error('replay true prior contact on its original clock');e.deferOrb=affectedPrior;throw e;}
  for(const q of active){const b=q.entity;if(q.sphere)continue;if(q.fixed)continue;
   if(!q.tower||q.prior||q.floor||q.plate||q.raw.some((x,i)=>x!==q.position[i]))fail('other active trajectory requires temporal merge',{id:q.id,floor:q.floor,plate:q.plate,prior:!!q.prior});
   for(const sg of q.segs||[])for(const pos of [sg.from,sg.to])if(pos[1]<H-TOL&&pos[2]-q.r<=LIP+EPS||pos[1]>DECK-H+EPS||num_abs(pos[0])+q.r>HALF+TOL||pos[2]<f+q.r-TOL)fail('ordinary plate, wall or floor intersects airborne replay',{id:q.id,pos});}
  const cohort=new Set([...active].map(q=>q.entity));
  for(const q of active){const b=q.entity;if(!q.sphere&&!q.fixed){[b.x,b.y,b.z]=q.p;b.px=b.x;b.py=b.y;b.pz=b.z;b.spherePath=q.segs;b.airSpherePath=true;b.pathVy=q.w[1];}
   [b.vx,b.vy,b.vz]=q.w;b.clockIsland=cohort;}
  for(const ev of capWitness.values()){const upper=bodies.find(q=>q.id===ev.upper),lower=bodies.find(q=>q.id===ev.lower);if(!upper||!lower||upper.fixed)continue;const up=upper.entity,dn=lower.entity;if(num_abs(up.y-dn.y-D)>.00015||!overlap(up,dn))continue;up.newCap={dn,already:up.support===dn.c,fraction:ev.t/dt,upper:ev.p,lower:ev.q,impulse:ev.imp};}
  if(transition)for(const ev of history){const q=bodies.find(b=>b.id===ev.first[1]);emit(q.entity,'tower-common-clock-contact',{time:ev.t,dt,first:ev.first,contacts:ev.contacts,physical:ev.phys,drift:ev.geom});}
 }
 const localCoinCells=new Uint8Array(4096),localCoinOrigins=new Uint8Array(4096);
 function micro(coins,t,dt,onMove,onCorrection,handed,offset,outerDt,deferSphere,seedContact){const f0=front(t),f=front(t+dt),pv=(f-f0)/dt,hasHatch=hatchMode()!=='open',hasClearer=!!clearerPlan(),owned=new Set(coins),all=[...active.values()];for(const b of all)if(!owned.has(b.c))throw Error('lost upper owner');for(const b of all)if(b.edgePath)advanceEdge(b,coins,dt,handed);const bs=[...active.values()].filter(b=>!b.edgePath);
  // Old lower stable owners are finite kinematic cap/side obstacles during
  // this split step. Equal-opposite horizontal impulse updates their
  // existing velocities; their original lower solver advances them once.
  const low=bs.filter(b=>b.y-H<.12||b.layer==='lower'),lowCells=localCoinCells,otherCells=new Set;lowCells.fill(0);localCoinOrigins.fill(0);for(const b of low){const xx=num_floor(b.x/CELL),zz=num_floor(b.z/CELL),slot=xx+64*zz;if(slot>=0&&slot<lowCells.length){if(localCoinOrigins[slot])continue;localCoinOrigins[slot]=1;}for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){const k=xx+u+64*(zz+v);if(k>=0&&k<lowCells.length)lowCells[k]=1;else otherCells.add(k);}}const proxy=fixedProxy,omitted=[],floorTower=bs.some(b=>b.tower&&!b.edgePath);if(low.length)for(const c of coins)if(!active.has(c)&&!handed.finiteReceived.has(c)&&(isDisc(c)||floorTower)){const x=xWorld(c.x),z=zWorld(c.y),k=num_floor(x/CELL)+64*num_floor(z/CELL);if((k>=0&&k<lowCells.length?lowCells[k]:otherCells.has(k)))bs.push(proxy(c,x,z));else omitted.push(c);}
  const by=new Map(bs.map(b=>[b.c,b])),load=new Map,movingBodies=bs.filter(b=>!b.fixed),sphereBodies=bs.filter(b=>b.sphere),towerBodies=bs.filter(b=>b.tower&&!b.edgePath);
  // Recover only a real resting cap contact already present at t=0 (actual
  // planes coincide, horizontal footprints intersect and relative vertical
  // velocity is zero). Do not let that coin fall and then project it back
  // to a higher sphere cross-section at the end of the same step.
  const leanBins=new Map,leanBinWidth=D/2,emptyLean=[];
  // certifiedTowerLean reads q.oy before or after initBody(q). Preserve both
  // possible heights and the original list order, testing the exact predicate
  // again against the live bodies. No support or separating direction removed.
  if(towerBodies.length)for(const q of bs){if(q.sphere)continue;for(const y of(q.oy===undefined||q.oy===q.y?[q.y]:[q.y,q.oy])){const lo=num_floor((y-.000150000002)/leanBinWidth),hi=num_floor((y+.000150000002)/leanBinWidth);for(let k=lo;k<=hi;k++){let v=leanBins.get(k);if(!v)leanBins.set(k,v=[]);if(v[v.length-1]!==q)v.push(q);}}}
  const supportBins=new Map;if(towerBodies.length)for(const q of bs){if(q.sphere||q.layer!=='lower'||!q.fixed&&!q.solid)continue;const bin=num_floor(q.y/1e-7);let ary=supportBins.get(bin);if(!ary)supportBins.set(bin,ary=[]);ary.push(q);}for(const b of towerBodies){if(b.support||b.layer!=='lower'||num_abs(b.vy)>EPS)continue;let best=null,bestDistance=Infinity;const bin=num_floor((b.y-D)/1e-7);for(let k=bin-1;k<=bin+1;k++)for(const q of supportBins.get(k)||[]){if(q===b||num_abs(b.vy-q.vy)>EPS||num_abs(b.y-q.y-D)>1e-8)continue;const d=num_hypot(b.x-q.x,b.z-q.z);if(d>=b.r+q.r-EPS)continue;if(d<bestDistance-EPS||num_abs(d-bestDistance)<=EPS&&(!best||q.id<best.id)){best=q;bestDistance=d;}}if(best){b.support=best.c;if(transition)emit(b,'tower-real-resting-cap-contact',{supportId:best.id,disc:[b.x,b.y,b.z],supportCenter:[best.x,best.y,best.z],radii:[b.r,best.r],verticalGap:b.y-best.y-D,overlap:b.r+best.r-bestDistance,relativeY:b.vy-best.vy,fraction:0,correction:0});}}
  for(const b of movingBodies)load.set(b.c,{mass:1,x:b.x,z:b.z,y:b.y});for(const b of movingBodies.slice().sort((a,b)=>b.y-a.y)){const p=b.support&&by.get(b.support),q=load.get(b.c),r=p&&load.get(p.c);if(r&&num_abs(b.y-p.y-D)<.00015&&overlap(b,p)){r.mass+=q.mass;r.x+=q.x;r.z+=q.z;r.y+=q.y;}}
  // Establish static supports from bottom to top, independent of ID order.
  function initBody(b){b.ox=b.x;b.oy=b.y;b.oz=b.z;b.px=b.x;b.py=b.y;b.pz=b.z;b.solid=!!b.fixed;b.plate=false;b.floor=false;b.newCap=null;b.newGround=null;b.newPlate=false;b.pathLip=false;b.floorTravel=null;b.bladeSupported=false;b.clockIsland=null;if(b.tower){b.airSpherePath=false;b.spherePath=null;}}for(const b of bs)if(b.fixed)initBody(b);for(const b of movingBodies.sort((a,b)=>a.y-b.y||a.id-b.id)){initBody(b);
   let dn=b.support&&by.get(b.support),cap=dn&&num_abs(b.y-dn.y-D)<=.0001&&overlap(b,dn);const plate=b.layer==='upper'&&num_abs(b.y-DECK-H)<=.0001&&b.z-b.r<=f0+EPS&&b.z+b.r>=COVER-EPS;
   // A genuine lower support patch can survive when the previously selected
   // moving tower member leaves. Select that already-contacting static cap
   // BEFORE gravity, never simulate a false fall and snap the coin back up.
   // Require exact t=0 height, original physical footprint overlap and
   // still-valid current support. No arbitrary re-stacking or displacement.
   if(!cap&&b.tower&&b.support&&b.layer==='lower'&&num_abs(b.vy)<=EPS){let base=null,dist=Infinity;const bin=num_floor((b.y-D)/1e-7);for(let k=bin-1;k<=bin+1;k++)for(const q of supportBins.get(k)||[]){if(q===b||!q.fixed||q.sphere||num_abs(b.y-q.oy-D)>1e-8||num_abs(b.y-q.y-D)>.0001||num_abs(b.vy-q.vy)>EPS||!overlap(b,q))continue;const d=num_hypot(b.x-q.ox,b.z-q.oz);if(d>=b.r+q.r-EPS)continue;if(d<dist-EPS||num_abs(d-dist)<=EPS&&(!base||q.id<base.id)){base=q;dist=d;}}if(base){const before=b.support?ids.get(b.support):null;b.support=base.c;dn=base;cap=true;if(transition)emit(b,'tower-real-alternate-resting-cap',{previousSupport:before,supportId:base.id,disc:[b.x,b.y,b.z],supportCenter:[base.ox,base.oy,base.oz],currentCenter:[base.x,base.y,base.z],radii:[b.r,base.r],verticalGap:b.y-base.oy-D,overlap:b.r+base.r-dist,relativeY:b.vy-base.vy,fraction:0,correction:0});}}

   if(plate){b.plate=true;b.solid=true;b.vy=0;const q=load.get(b.c);adjust(b,0,pv,dt,(pv>=0?.45:.095)*num_min(3,q?.mass??1));if(b.z>f0||(q&&q.z/q.mass>f0))b.vz+=G*.13*dt;}
   else if(b.tower&&b.layer==='lower'&&num_abs(b.y-H)<=.0001&&b.z-b.r<=LIP+EPS){b.floor=true;b.solid=true;b.vy=0;const q=load.get(b.c),mass=q?.mass??1;if(mass===1){ // Same flat metal on the same lower tray uses the ordinary deck's damping law.
     const after=num_exp(-4.2*dt),ratio=(1-after)/4.2;b.floorTravel=[b.vx*ratio,b.vz*ratio];b.vx*=after;b.vz*=after;
    }else{const speed=num_hypot(b.vx,b.vz),decel=1.42*num_min(3,mass),moving=speed?num_min(dt,speed/decel):0,dist=speed*moving-.5*decel*moving*moving,ratio=speed?dist/speed:0;b.floorTravel=[b.vx*ratio,b.vz*ratio];const after=speed?num_max(0,1-decel*moving/speed):0;b.vx*=after;b.vz*=after;}}
   else if(cap){b.solid=!!dn.solid||!!dn.fixed;b.vy=0;const q=load.get(b.c),cx=q.x/q.mass,cz=q.z/q.mass;capFriction(b,dn,dt,0,num_min(q.mass,4));if(!b.tower&&(farther(cx-dn.x,cz-dn.z,dn.r)||farther(cx-b.x,cz-b.z,b.r))){const dx=cx-dn.x,dz=cz-dn.z,d=num_hypot(dx,dz)||1;b.vx+=dx/d*G*.16*dt;b.vz+=dz/d*G*.16*dt;}else if(b.tower){const proof=certifiedTowerLean(b,leanBins.get(num_floor((b.oy-D)/leanBinWidth))||emptyLean,cx,cz,dn);if(proof){const dv=G*.16*dt;b.vx+=proof.normal[0]*dv;b.vz+=proof.normal[1]*dv;if(transition)emit(b,'tower-cap-gravity-lean',{...proof,deltaV:dv,load:q.mass});}}}
   else{b.support=null;b.vy-=G*dt;}
   b.x+=b.floorTravel?b.floorTravel[0]:b.vx*dt;b.y+=b.vy*dt;b.z+=b.floorTravel?b.floorTravel[1]:b.vz*dt;b.px=b.x;b.py=b.y;b.pz=b.z;b.pathVy=b.vy;if(b.tower&&!deferSphere?.has(b.id))supportedSphereSweep(b,sphereBodies,dt);
   if(b.plate&&b.z-b.r>f+EPS){b.plate=false;b.solid=false;b.mode='fall';b.vy=num_min(0,b.vy);emit(b,'support-release',{reason:'actual upper footprint clears moving front'});}
   if(!b.plate&&b.oy-H>=DECK-EPS&&b.py-H<=DECK&&b.pathVy<0){const q=(b.oy-H-DECK)/(b.oy-b.py),x=b.ox+(b.px-b.ox)*q,z=b.oz+(b.pz-b.oz)*q,edge=f0+(f-f0)*q;if(x-b.r>=-HALF-EPS&&x+b.r<=HALF+EPS&&z-b.r<=edge+EPS&&z+b.r>=COVER-EPS){b.plate=true;b.layer='upper';b.newPlate=true;b.mode='plate';setPlane(b,DECK+H);emit(b,'plate-contact',{plane:DECK,crossing:[x,DECK,z],fraction:q});sound(b.c,null,-b.pathVy,0);}}
   bevel(b,f0,f,dt);if(hasHatch)hatch(b,f,dt);if(hasClearer)clearingContact(b,dt,offset,outerDt);
   if(b.tower&&b.pz>LIP+EPS){const path=b.spherePath||[{from:[b.ox,b.oy,b.oz],to:[b.px,b.py,b.pz]}];for(const s of path){if(s.from[2]<=LIP+EPS&&s.to[2]>LIP+EPS){const q=(LIP-s.from[2])/(s.to[2]-s.from[2]);b.towerLipEligible={from:s.from,to:s.to,fraction:q,lip:LIP};emit(b,'tower-actual-COM-overhang',b.towerLipEligible);}}}
   if(b.tower&&b.floor&&b.z-b.r>LIP+EPS){b.floor=false;b.solid=false;b.mode='fall';emit(b,'tower-floor-release',{lip:LIP,rawFrom:[b.ox,b.oy,b.oz],rawTo:[b.px,b.py,b.pz],actualClear:b.pz-b.r-LIP});}
   if(!b.tower&&!b.plate&&b.oy-H>=-EPS&&b.py-H<=0&&b.pathVy<0&&b.pz<=LIP+EPS){b.floor=true;b.newGround={from:[b.ox,b.oy,b.oz],to:[b.px,b.py,b.pz]};setPlane(b,H);}else if(b.tower&&!b.plate&&b.oy-H>=-EPS&&b.py-H<=0&&b.pathVy<0){const fraction=clamp((b.oy-H)/(b.oy-b.py),0,1),cx=b.ox+(b.px-b.ox)*fraction,cz=b.oz+(b.pz-b.oz)*fraction;if(cz-b.r<=LIP+EPS){b.newGround={from:[b.ox,b.oy,b.oz],to:[b.px,b.py,b.pz],fraction,crossing:[cx,0,cz],finiteRear:cz-b.r};setPlane(b,H);b.floor=b.pz-b.r<=LIP+EPS;emit(b,'tower-finite-lip-floor-contact',{...b.newGround,lip:LIP,wholeClearAtEnd:!b.floor});if(!b.floor){b.solid=false;b.mode='fall';emit(b,'tower-floor-release',{lip:LIP,rawFrom:[b.ox,b.oy,b.oz],rawTo:[b.px,b.py,b.pz],actualClear:b.pz-b.r-LIP,afterFloorContact:true});}}}
   bounds(b,f,pv);
  }
  synchronizedAirIsland(bs,towerBodies,sphereBodies,dt,f,deferSphere,seedContact);
  let pairs=getPairs(bs,false,bs.some(b=>!b.fixed&&farther(b.px-b.ox,b.pz-b.oz,.009)),true);
  // True relative vertical cap crossing from the integrated, unprojected
  // segments, against the same radius and thickness used by the solve.
  function crossed(up,dn){if(up.clockIsland?.has(dn))return;if(up.fixed||up.pathLip||dn.pathLip)return;const d0=up.oy-dn.oy,d1=up.py-dn.py;if(d0<D-EPS||d1>=D||d0<=d1)return;const q=clamp((d0-D)/(d0-d1),0,1),ux=up.ox+(up.px-up.ox)*q,uz=up.oz+(up.pz-up.oz)*q,dx=dn.ox+(dn.px-dn.ox)*q,dz=dn.oz+(dn.pz-dn.oz)*q;if(!nearer(ux-dx,uz-dz,up.r+dn.r-EPS))return;
   const dy=D-(up.y-dn.y);if(dy>0){if(dn.fixed||dn.solid)up.y+=dy;else{up.y+=dy*.5;dn.y-=dy*.5;}}const imp=vertical(up,dn);const already=up.support===dn.c&&num_abs(d0-D)<.00015;up.newCap={dn,already,fraction:q,upper:[ux,up.oy+(up.py-up.oy)*q,uz],lower:[dx,dn.oy+(dn.py-dn.oy)*q,dz],impulse:imp};if(imp>0&&!already){capFriction(up,dn,dt,imp);sound(up.c,dn.c,imp,0);}}
  for(let i=0;i<pairs;i++){const a=bs[pI[i]],b=bs[pJ[i]];if(a.sphere||b.sphere)continue;if(a.oy>=b.oy)crossed(a,b);else crossed(b,a);}
  let iterations=0,peakProjection=0,rebuilds=0;pairs=getPairs(bs,true);let compactPairs=solveN<pairs*.8;const dirty=dirtySweep,allBounds=hasHatch||hasClearer,revision=bodyPositionRevision;revision.fill(0,0,bs.length);pairPositionA.fill(-1,0,pairs);pairPositionB.fill(-1,0,pairs);boundaryMemoValid.fill(0,0,bs.length);const boundaryFlags=b=>(b.solid?1:0)|(b.bladeSupported?2:0)|(b.towerMoved?4:0)|(b.floor?8:0)|(b.plate?16:0);let yCount=0,yDirty=true;for(let pass=0;pass<96;pass++){iterations++;const baseCount=compactPairs?solveN:pairs;if(yDirty){yCount=baseCount>=128?actualSlabList(bs,baseCount,compactPairs):baseCount;yDirty=false;}let tight=yCount<baseCount*.72;dirty.fill(pass===0||allBounds?1:0,0,bs.length);let max=0;for(let kk=0,limit=tight?yCount:baseCount;kk<limit;kk++){const slot=pass&1?limit-1-kk:kk,ordinal=tight?verticalSlots[slot]:slot,k=compactPairs?solveIdx[ordinal]:ordinal,ia=pI[k],ib=pJ[k];if(pairPositionA[k]===revision[ia]&&pairPositionB[k]===revision[ib])continue;pairPositionA[k]=revision[ia];pairPositionB[k]=revision[ib];const sa=pgFlags[ia]&2,sb=pgFlags[ib]&2,sphere=!!(sa|sb),dy=pgY[ia]-pgY[ib],vert=sphere?Infinity:D-num_abs(dy);if(vert<=TOL)continue;const section=sphere?sphereSection((sa?bs[ia]:bs[ib]).wallR,sa?pgY[ib]:pgY[ia]):null;if(sphere&&section===null)continue;const dx=pgX[ia]-pgX[ib],dz=pgZ[ia]-pgZ[ib],rs=sphere?section+(sa?pgR[ib]:pgR[ia]):pgR[ia]+pgR[ib],bound=rs-TOL+1e-12;if(bound>0&&dx*dx+dz*dz>=bound*bound)continue;const d=num_hypot(dx,dz),rad=rs-d;if(rad<=TOL)continue;const a=bs[ia],b=bs[ib],prev=pgOY[ia]-pgOY[ib];pairPositionA[k]=pairPositionB[k]=-1;const ax0=a.x,ay0=a.y,az0=a.z,bx0=b.x,by0=b.y,bz0=b.z;dirty[ia]=dirty[ib]=1;max=num_max(max,num_min(vert,rad));const up=prev>0?a:b,dn=up===a?b:a;
    const proposesVertical=!sphere&&!up.fixed&&(num_abs(prev)>=D*.8||num_abs(dy)>D*.5&&vert<rad),towerPair=!!(up.tower||dn.tower),actualCap=!towerPair||up.support===dn.c||up.newCap?.dn===dn,verticalWanted=proposesVertical&&actualCap,delta=verticalWanted?D-(up.y-dn.y)+EPS:0,oneSided=dn.fixed||dn.solid;
    // A supported layer keeps its same physical owner and support plane.
    // A previously unsupported tower member may obtain a NEW cap support
    // only from the unprojected descending contact recorded by crossed().
    // Side overlap alone must not manufacture a new stratum or postpone
    // real collapse. The ordinary non-tower pair behavior is untouched.
    if(proposesVertical&&!actualCap&&transition)emit(up.tower?up:dn,'tower-unwitnessed-cap-side-contact',{upper:up.id,lower:dn.id,upperPose:[up.x,up.y,up.z],lowerPose:[dn.x,dn.y,dn.z],priorSeparation:prev,actualSupport:up.support?id(up.support):null,actualCrossing:up.newCap?.dn?.id??null,correction:0});if(verticalWanted&&verticalSphereAllowed(up,oneSided?delta:delta*.5,sphereBodies)&&(oneSided||verticalSphereAllowed(dn,-delta*.5,sphereBodies))){if(oneSided){up.y+=delta;}else{up.y+=delta*.5;dn.y-=delta*.5;}vertical(up,dn);}
    else{const nx=d>EPS?dx/d:1,nz=d>EPS?dz/d:0,need=rad+EPS,sphereCoupled=!!(sphereBodies.length&&towerBodies.length&&(a.tower||a.sphere||b.tower||b.sphere)),A=sphereCoupled&&(a.tower||a.sphere)?sphereProjected(a,nx,nz,f,!!b.tower,b,sphereBodies,towerBodies):projected(a,nx,nz,f,!!b.tower),B=sphereCoupled&&(b.tower||b.sphere)?sphereProjected(b,-nx,-nz,f,!!a.tower,a,sphereBodies,towerBodies):projected(b,-nx,-nz,f,!!a.tower),den=nx*(A[0]-B[0])+nz*(A[1]-B[1]);if(den>1e-12){const k=need/den,ax=a.x,az=a.z,bx=b.x,bz=b.z;if(sphereCoupled){const am=[A[0]*k,A[1]*k],bm=[B[0]*k,B[1]*k],portion=horizontalSphereFraction(a,b,am,bm,sphereBodies,towerBodies);a.x+=am[0]*portion;a.z+=am[1]*portion;b.x+=bm[0]*portion;b.z+=bm[1]*portion;}else{a.x+=A[0]*k;a.z+=A[1]*k;b.x+=B[0]*k;b.z+=B[1]*k;}if(hasClearer){clipBladeBody(a,ax,az,dt,offset,outerDt);clipBladeBody(b,bx,bz,dt,offset,outerDt);}}horizontal(a,b,nx,nz);}if(a.x!==ax0||a.y!==ay0||a.z!==az0){revision[ia]++;pgX[ia]=a.x;pgY[ia]=a.y;pgZ[ia]=a.z;}if(b.x!==bx0||b.y!==by0||b.z!==bz0){revision[ib]++;pgX[ib]=b.x;pgY[ib]=b.y;pgZ[ib]=b.z;}if(a.y!==ay0||b.y!==by0){yDirty=true;if(tight){tight=false;limit=baseCount;kk=pass&1?baseCount-1-ordinal:ordinal;}}
   // No omitted pair acted before this point. If a real constraint moves
   // a body past g, continue at the very next ORIGINAL pair (also on reverse
   // passes) then use the full list until the next spatial rebuild.
   if(compactPairs&&(num_abs(a.y-a.gy)>g||num_abs(b.y-b.gy)>g)){yDirty=true;tight=false;compactPairs=false;limit=pairs;kk=pass&1?pairs-1-k:k;}
   }for(let i=0;i<bs.length;i++){if(!dirty[i])continue;const b=bs[i];if(b.fixed&&!b.towerMoved)continue;const x0=b.x,y0=b.y,z0=b.z,vx0=b.vx,vy0=b.vy,vz0=b.vz,k=6*i,flags=boundaryFlags(b);if(allBounds&&boundaryMemoValid[i]&&boundaryMemoFlags[i]===flags&&boundaryMemo[k]===x0&&boundaryMemo[k+1]===y0&&boundaryMemo[k+2]===z0&&boundaryMemo[k+3]===vx0&&boundaryMemo[k+4]===vy0&&boundaryMemo[k+5]===vz0)continue;const eventCount=queue.length;bounds(b,f,pv);if(hasHatch)hatch(b,f,dt,true);if(hasClearer)clearingContact(b,dt,offset,outerDt,true);if(b.x!==x0||b.y!==y0||b.z!==z0){revision[i]++;pgX[i]=b.x;pgY[i]=b.y;pgZ[i]=b.z;}if(b.y!==y0)yDirty=true;if(compactPairs&&num_abs(b.y-b.gy)>g){compactPairs=false;yDirty=true;}if(allBounds&&b.x===x0&&b.y===y0&&b.z===z0&&b.vx===vx0&&b.vy===vy0&&b.vz===vz0&&boundaryFlags(b)===flags&&queue.length===eventCount){boundaryMemoValid[i]=1;boundaryMemoFlags[i]=flags;boundaryMemo[k]=x0;boundaryMemo[k+1]=y0;boundaryMemo[k+2]=z0;boundaryMemo[k+3]=vx0;boundaryMemo[k+4]=vy0;boundaryMemo[k+5]=vz0;}else boundaryMemoValid[i]=0;}peakProjection=num_max(peakProjection,max);if(max<=TOL)break;if(bs.some(b=>(!b.fixed||b.towerMoved)&&farther(b.x-b.gx,b.z-b.gz,.0085))){pairs=getPairs(bs,true);compactPairs=solveN<pairs*.8;pairPositionA.fill(-1,0,pairs);pairPositionB.fill(-1,0,pairs);yDirty=true;rebuilds++;}
  }
  const omittedRisk=omitted.length&&bs.some(b=>!b.fixed&&((b.y-H<.0064&&b.oy-H>=.12)||farther(b.x-b.ox,b.z-b.oz,.14)));const validCache=!omittedRisk&&bs.every(b=>b.fixed&&!b.towerMoved||!farther(b.x-b.gx,b.z-b.gz,.0085));const [pen,worst]=allContacts(omittedRisk?[...bs,...omitted.map(c=>proxy(c))]:bs,validCache?pairs:null,validCache&&compactPairs);latest={maxOverlap:pen,overlapPair:worst,badSupport:0,owners:active.size,checks:pairs};lastMetrics={iterations,rebuilds,peakProjection,finalPen:pen,obstacles:bs.filter(b=>b.fixed).length,omitted:omitted.length};
  // Actual committed support and physical unprojected gate evidence. No
  // visual or overlap correction passes through the original slot meter.
  for(const b of bs){if(b.fixed){if(b.towerMoved){sync(b.c,b);onCorrection?.(b.c,zOld(b.oz),zOld(b.oz));}else{b.c.vx=b.vx/SX;b.c.vy=b.vz/SZ;}continue;}const oldX=xOld(b.ox),oldZ=zOld(b.oz),integratedY=zOld(b.pz),integratedX=xOld(b.px);
   if(b.spherePath&&zOld(b.z)>=138){for(const s of b.spherePath){const fromY=zOld(s.from[2]),toY=zOld(s.to[2]);if(fromY<138&&toY>=138&&s.duration>EPS){b.c.x=xOld(s.to[0]);b.c.y=toY;onMove?.(b.c,xOld(s.from[0]),fromY,s.from[1]-H,s.to[1]-H,{offset:offset+s.offset,duration:s.duration,outerDt,vy:b.airSpherePath?(s.to[1]-s.from[1])/s.duration:0,gravity:0});}}}else if(!b.pathLip&&(b.layer==='lower'||b.mode==='fall'||b.oy-H<DECK)&&integratedY>=138&&oldZ<138&&zOld(b.z)>=138){b.c.x=integratedX;b.c.y=integratedY;onMove?.(b.c,oldX,oldZ,b.oy-H,b.py-H,{offset,duration:dt,outerDt,vy:b.pathVy,gravity:0});}
   if(!b.pathLip&&b.oy-H>.124&&b.py-H<=.124&&b.py<b.oy&&b.y-H<=.124&&(oldZ>=138-4||integratedY>=138-4)){
    const q=(b.oy-H-.124)/(b.oy-b.py),xx=xOld(b.ox+(b.px-b.ox)*q),zz=zOld(b.oz+(b.pz-b.oz)*q);
    b.c.x=xx;b.c.y=zz;onMove?.(b.c,oldX,oldZ,b.oy-H,b.py-H,{kind:'descend',offset,duration:dt,outerDt,fraction:q,fromHeight:b.oy-H,toHeight:b.py-H,correctedHeight:b.y-H,correctedShift:num_hypot(b.x-b.px,b.y-b.py,b.z-b.pz),forward:integratedY-oldZ});
   }
   let dn=b.support&&by.get(b.support);if(b.newCap){const c=b.newCap,st=c.dn;if(num_abs(b.y-st.y-D)<=.00015&&overlap(b,st)){b.support=st.c;b.layer=st.layer;dn=st;if(!c.already)emit(b,'cap-contact',{supportId:st.id,point:normalPoint(b,st),crossingUpper:c.upper,crossingBase:c.lower,fraction:c.fraction,impulse:c.impulse});}}
   if(dn&&num_abs(b.y-dn.y-D)<=.00015&&overlap(b,dn)){b.mode=!farther(b.x-dn.x,b.z-dn.z,dn.r)?'cap':'lean';b.layer=dn.layer;b.angle=b.mode==='lean'?.05:0;}
   else if(b.tower&&b.floor&&num_abs(b.y-H)<=.00015&&b.z-b.r<=LIP+EPS){b.mode='tower-floor';b.layer='lower';b.support=null;b.angle=0;}
   else if(b.plate&&num_abs(b.y-DECK-H)<=.00015&&b.z-b.r<=f+EPS){b.mode=b.z<=f?'plate':'lip';b.layer='upper';b.support=null;b.angle=b.mode==='lip'?.07:0;}
   else{if(b.support){emit(b,'support-release',{supportId:id(b.support)});b.support=null;}b.mode='fall';b.angle=num_min(.20,b.angle+.015);}
   if((b.mode==='cap'||b.mode==='lean')&&(!dn||!overlap(b,dn)||num_abs(b.y-dn.y-D)>.00015))latest.badSupport++;if((b.mode==='plate'||b.mode==='lip')&&(num_abs(b.y-DECK-H)>.00015||b.z-b.r>f+EPS))latest.badSupport++;sync(b.c,b);onCorrection?.(b.c,oldZ,integratedY);
   // Scope of this first production-oriented stage: genuine upper tray
   // through the first real lower contact. The same old owner joins the
   // existing stable lower pusher immediately after a verified lower cap
   // impact, not after an arbitrary timer or projected payout.
   if(!b.tower&&b.newCap&&b.newCap.dn.fixed&&b.newCap.dn.layer==='lower'&&num_abs(b.y-b.newCap.dn.y-D)<=.00015&&overlap(b,b.newCap.dn)&&b.z<=LIP-EPS){b.pendingCapHandoff={support:b.newCap.dn.c,supportId:b.newCap.dn.id,contactFraction:b.newCap.fraction,point:normalPoint(b,b.newCap.dn)};}
   if(b.pendingCapHandoff){const p=b.pendingCapHandoff;if(!dn||!dn.fixed||b.support!==p.support||num_abs(b.y-dn.y-D)>.00015||!overlap(b,dn))b.pendingCapHandoff=null;else if(b.z<=LIP-EPS&&![...active.values()].some(q=>q.tower&&num_abs(q.y-H)<D-EPS&&nearer(b.x-q.x,b.z-q.z,b.r+q.r-EPS))){b.layer='lower';active.delete(b.c);emit(b,'lower-cap-handoff',{supportId:p.supportId,physicalSameObject:true,point:b.newCap?normalPoint(b,dn):p.point,contactFraction:p.contactFraction,...(!b.newCap?{deferredUntilFlatClear:true}:{} )});handed.add(b.c);continue;}}

   if(b.tower&&b.newGround&&num_abs(b.y-H)<=.00015&&b.z<=LIP+EPS&&!b.support){b.layer='lower';b.mode='tower-floor';emit(b,'tower-lower-floor-contact',b.newGround);}
   if(!b.tower&&b.newGround&&num_abs(b.y-H)<=.00015&&b.z<=LIP+EPS&&!b.support){b.layer='lower';emit(b,'lower-floor-contact',b.newGround);active.delete(b.c);emit(b,'lower-handoff',{physicalSameObject:true});handed.add(b.c);continue;}
   if(b.tower&&b.oy-H>=-EPS&&b.py-H<0&&b.y-H<0){const q=(b.oy-H)/(b.oy-b.py),x=b.ox+(b.px-b.ox)*q,z=b.oz+(b.pz-b.oz)*q;if(z-b.r>=LIP-EPS){b.towerEdge={x,z,fraction:q,from:[b.ox,b.oy,b.oz],to:[b.px,b.py,b.pz],lip:LIP};emit(b,'tower-real-front-edge',b.towerEdge);}}
   if(b.towerLipEligible&&!b.edgePath&&b.z<=LIP+EPS){emit(b,'tower-overhang-return',{previous:b.towerLipEligible});b.towerLipEligible=null;}
   if(b.tower&&b.floor&&b.z>LIP+EPS&&startEdge(b,coins,t+dt))continue;
   if(b.towerEdge&&b.y-H>=0){emit(b,'tower-front-return',{previous:b.towerEdge});b.towerEdge=null;}
   if(b.tower&&b.y+H<-.075-EPS&&!b.towerEdge&&!b.edgePath){const err=Error('finite tower receiver missing true front-edge witness');err.physical={id:b.id,tower:b.tower,from:[b.ox,b.oy,b.oz],raw:[b.px,b.py,b.pz],committed:[b.x,b.y,b.z],velocity:[b.vx,b.vy,b.vz],lip:LIP,r:b.r};throw err;}
   const terminalExtent=b.tower?H:-H; if(b.z-b.r>LIP-EPS&&b.oy+terminalExtent>=-.075-EPS&&b.py+terminalExtent<-.075&&b.y+terminalExtent<-.075){const q=(b.oy+terminalExtent+.075)/(b.oy-b.py),x=b.ox+(b.px-b.ox)*q,z=b.oz+(b.pz-b.oz)*q;if(!b.tower||(b.towerEdge&&z-b.r>=LIP-EPS&&num_abs(x)+b.r<=HALF+EPS)){b.layer='lower';active.delete(b.c);emit(b,'receiver-handoff',{physicalSameObject:true,plane:-.075,tower:b.tower,edge:b.towerEdge||null,actualFrom:[b.ox,b.oy,b.oz],actualTo:[b.px,b.py,b.pz],crossing:[x,-.075,z],wholeFinite:!!b.tower,axis:[0,1,0],fraction:q,correction:num_hypot(b.x-b.px,b.y-b.py,b.z-b.pz)});handed.add(b.c);handed.finiteReceived.add(b.c);}}
   
  }
 }

 // Live snapshots have distinct storage per rollback depth. The fast path
 // copies scalar data, not a fresh object per coin; restoration reproduces
 // the same entity, optional fields and Map insertion order on a failed step.
 const snapPool=[];
 function snapBody(R,i){const k=i*8,j=i*14,a=R.nums,p=R.refs,c=p[j];return [c,{c,id:a[k],x:a[k+1],y:a[k+2],z:a[k+3],r:a[k+4],vx:a[k+5],vy:a[k+6],vz:a[k+7],layer:p[j+1],mode:p[j+2],angle:p[j+3],support:p[j+4],solid:p[j+5],tower:p[j+6],towerEdge:p[j+7],towerLipEligible:p[j+8],edgePath:p[j+9],edgeAt:p[j+10],edgeTheta:p[j+11],edgeTry:p[j+12],pendingCapHandoff:p[j+13]}];}
 function step(coins,t,dt,onMove,onCorrection){legacyFailure=false;
  const n=num_max(1,num_ceil(dt*60)),handed=new Set;handed.finiteReceived=new Set;if(!(dt>0))return handed;if(!active.size){supportedDetached.clear();towerSweepCache=[];towerSphereCache=[];latest={maxOverlap:0,overlapPair:null,badSupport:0,owners:0,checks:0};lastMetrics={splits:0,accepted:0,peakProjection:0};return handed;}for(const c of coins)id(c);
  const snap=(depth=0)=>{let R=snapPool[depth];if(!R){R=snapPool[depth]={refs:[],coinRefs:[],handed:[],nums:new Float64Array(0),coinState:new Float64Array(0),get body(){return Array.from({length:this.count},(_,i)=>snapBody(this,i));}};}
   R.count=active.size;R.latest=latest;R.lastMetrics=lastMetrics;R.refs.length=R.count*14;if(R.nums.length<R.count*8)R.nums=new Float64Array((R.count*8+511)&~511);let i=0;
   for(const b of active.values()){const k=i*8,j=i*14,p=R.refs,a=R.nums;a[k]=b.id;a[k+1]=b.x;a[k+2]=b.y;a[k+3]=b.z;a[k+4]=b.r;a[k+5]=b.vx;a[k+6]=b.vy;a[k+7]=b.vz;p[j]=b.c;p[j+1]=b.layer;p[j+2]=b.mode;p[j+3]=b.angle;p[j+4]=b.support;p[j+5]=b.solid;p[j+6]=b.tower;p[j+7]=b.towerEdge;p[j+8]=b.towerLipEligible;p[j+9]=b.edgePath;p[j+10]=b.edgeAt;p[j+11]=b.edgeTheta;p[j+12]=b.edgeTry;p[j+13]=b.pendingCapHandoff;i++;}
   if(R.coinState.length<coins.length*4)R.coinState=new Float64Array((coins.length*4+255)&~255);const q=R.coinState;R.coinRefs.length=coins.length;for(let i=0;i<coins.length;i++){const c=coins[i],k=4*i;R.coinRefs[i]=c;q[k]=c.x;q[k+1]=c.y;q[k+2]=c.vx;q[k+3]=c.vy;}R.handed.length=0;for(const c of handed)R.handed.push(c);return R;};
  function restore(s){active.clear();for(let i=0;i<s.count;i++){const [c,b]=snapBody(s,i);active.set(c,trayBody(b));}for(let i=0;i<s.coinRefs.length;i++){const c=s.coinRefs[i],k=i*4;c.x=s.coinState[k];c.y=s.coinState[k+1];c.vx=s.coinState[k+2];c.vy=s.coinState[k+3];}handed.clear();for(const c of s.handed)handed.add(c);latest=s.latest;lastMetrics=s.lastMetrics;}
  const outer=snap();queue=[];let maximum=0,worst=null,badSupport=0,splits=0,accepted=0,peakProjection=0;
  const move=(c,...args)=>queue.push({type:'move',c,x:c.x,y:c.y,args}),correct=(c,oldZ,rawZ)=>{if(c.y>=138||oldZ>=138||rawZ>=138)queue.push({type:'correct',c,x:c.x,y:c.y});};
  function commit(at,h,offset,level,priorSnapshot=null){const prior=priorSnapshot??snap(level+1),mark=queue.length,handBefore=handed.size?[...handed]:null,recvBefore=handed.finiteReceived.size?[...handed.finiteReceived]:null;let air=null,defer=null,seedContact=null;for(;;){try{micro(coins,at,h,move,correct,handed,offset,dt,defer,seedContact);break;}catch(e){if(e.clockRetry){seedContact??=new Set;const before=seedContact.size;for(const id of e.clockRetry)seedContact.add(id);if(seedContact.size===before){air=e;break;}restore(prior);queue.length=mark;handed.clear();handed.finiteReceived.clear();if(handBefore)for(const c of handBefore)handed.add(c);if(recvBefore)for(const c of recvBefore)handed.finiteReceived.add(c);continue;}if(e.deferOrb){defer??=new Set;const before=defer.size;for(const id of e.deferOrb)defer.add(id);if(defer.size===before||defer.size>prior.count)throw Error('duplicate deferred physical owner');restore(prior);queue.length=mark;handed.clear();handed.finiteReceived.clear();if(handBefore)for(const c of handBefore)handed.add(c);if(recvBefore)for(const c of recvBefore)handed.finiteReceived.add(c);continue;}if(!e.splitAir)throw e;air=e;break;}}if(air||latest.maxOverlap>.0002||latest.badSupport>0){const failed={...latest,metrics:lastMetrics};restore(prior);queue.length=mark;handed.clear();handed.finiteReceived.clear();if(handBefore)for(const c of handBefore)handed.add(c);if(recvBefore)for(const c of recvBefore)handed.finiteReceived.add(c);if(level>=4){if(air)throw air;const err=Error('upper physical transaction unresolved '+JSON.stringify(failed));err.physical={at,h,offset,failed,states:prior.body.map(([c,b])=>({id:b.id,x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,mode:b.mode,layer:b.layer,r:b.r,support:b.support?id(b.support):null})),owners:prior.coinRefs.map((c,i)=>({id:id(c),x:prior.coinState[i*4],y:prior.coinState[i*4+1],vx:prior.coinState[i*4+2],vy:prior.coinState[i*4+3],kind:c.kind,r:c.r}))};throw err;}splits++;commit(at,h*.5,offset,level+1,prior);commit(at+h*.5,h*.5,offset+h*.5,level+1);return;}
   accepted++;peakProjection=num_max(peakProjection,lastMetrics.peakProjection);if(latest.maxOverlap>maximum){maximum=latest.maxOverlap;worst=latest.overlapPair;}badSupport=num_max(badSupport,latest.badSupport);}
  try{for(let k=0;k<n;k++)commit(t-dt+k*dt/n,dt/n,k*dt/n,0,k===0?outer:null);}catch(e){restore(outer);queue=null;e.upperUncommitted=true;throw e;}
  const q=queue;queue=null;const sounded=new Set;for(const e of q){if(e.type==='event')transition?.(e.e);else if(e.type==='sound'){if(!sounded.has(e.args[0])){sounded.add(e.args[0]);contact(...e.args);}}else{const x=e.c.x,y=e.c.y;e.c.x=e.x;e.c.y=e.y;if(e.type==='move')onMove?.(e.c,...e.args);else onCorrection?.(e.c);e.c.x=x;e.c.y=y;}}
  detachSettled(coins,handed);refreshTowerSweep();latest={...latest,maxOverlap:maximum,overlapPair:worst,badSupport};lastMetrics={...lastMetrics,splits,accepted,peakProjection};return handed;
 }

 const emptyTowerCells=[];function towerLocal(x,z,ex,ez,r){if(r>.08)return towerSweepCache;const xx=num_floor(x/CELL),zz=num_floor(z/CELL);if(xx!==num_floor(ex/CELL)||zz!==num_floor(ez/CELL))return towerSweepCache;return towerCells.get(xx+64*zz)||emptyTowerCells;}
 function towerNear(x,z,ex,ez,r){const q=towerSweepBounds;return !!q&&!(num_max(x,ex)+r<q.xmin-EPS||num_min(x,ex)-r>q.xmax+EPS||num_max(z,ez)+r<q.zmin-EPS||num_min(z,ez)-r>q.zmax+EPS)&&towerLocal(x,z,ex,ez,r).length>0;}
 function towerAllFor(c){return isDisc(c)?towerSweepCache:towerSphereCache.filter(b=>contactRadius(c,b)!==null);}
 function towerLocalFor(c,x,z,ex,ez,r){if(isDisc(c))return towerLocal(x,z,ex,ez,r);return towerSphereCache.filter(b=>{const section=contactRadius(c,b);return section!==null&&num_max(x,ex)+section+b.r>=b.x-EPS&&num_min(x,ex)-section-b.r<=b.x+EPS&&num_max(z,ez)+section+b.r>=b.z-EPS&&num_min(z,ez)-section-b.r<=b.z+EPS;});}
 function towerNearFor(c,x,z,ex,ez,r){if(isDisc(c))return towerNear(x,z,ex,ez,r);return towerSphereCache.some(b=>{const section=contactRadius(c,b);return section!==null&&num_max(x,ex)+section+b.r>=b.x-EPS&&num_min(x,ex)-section-b.r<=b.x+EPS&&num_max(z,ez)+section+b.r>=b.z-EPS&&num_min(z,ez)-section-b.r<=b.z+EPS;});}
 const TOWER_CONTACT_SLOP=.00005;
 // The carried ordinary-disc radial tolerance cannot be used unchanged for
 // a sphere touching a raised cylinder. Convert the existing stricter
 // finite sphere gap TOL to the exact horizontal cross-section allowance.
 // Keep the ordinary-disc law identical and never loosen its boundary.
 function radialContactSlop(c,b){if(isDisc(c))return TOWER_CONTACT_SLOP;const sr=radius(c),dy=num_max(0,num_abs(sr-b.y)-H),section=sphereSection(sr,b.y);if(section===null)return 0;const exact=num_max(0,section-num_sqrt(num_max(0,(sr-TOL)*(sr-TOL)-dy*dy)));return num_min(TOWER_CONTACT_SLOP,exact);}
 // The accepted limit is actual geometric penetration AND actual
 // translation, not radial-section depth (which overstates true sphere
 // contact depth on a raised cylinder). The numerical .0002 bound and
 // existing stricter .000025 sphere boundary remain unchanged.
 function towerInitialLegal(c,x,z,r){let worst=null,max=0,radialMax=0;const wallR=radius(c);for(const b of towerLocalFor(c,x,z,x,z,r)){const rd=contactRadius(c,b)+b.r,dx=x-b.x,dz=z-b.z;if(num_abs(dx)>rd||num_abs(dz)>rd)continue;const distance=num_hypot(dx,dz),d=rd-distance;if(d>radialContactSlop(c,b)){const sr=wallR,dy=num_max(0,num_abs(sr-b.y)-H),pen=isDisc(c)?d:sr-num_hypot(num_max(0,distance-b.r),dy);if(pen>max){max=pen;radialMax=d;worst=b;}}}if(!worst)return null;let best=null,dist=Infinity;const circles=towerAllFor(c).map(b=>({b,x:b.x,z:b.z,r:contactRadius(c,b)+b.r-radialContactSlop(c,b)*.8}));const offer=(px,pz)=>{const d=(px-x)**2+(pz-z)**2;if(px< -HALF+wallR-EPS||px>HALF-wallR+EPS||d>=dist||circles.some(q=>nearer(px-q.x,pz-q.z,q.r-EPS)))return;dist=d;best={x:px,z:pz};};for(const q of circles){for(const wx of [-HALF+wallR,HALF-wallR]){const dx=wx-q.x;if(num_abs(dx)<=q.r+EPS){const hz=num_sqrt(num_max(0,q.r*q.r-dx*dx));offer(wx,q.z+hz);offer(wx,q.z-hz);}}const dx=x-q.x,dz=z-q.z,d=num_hypot(dx,dz);if(d>EPS)offer(q.x+q.r*dx/d,q.z+q.r*dz/d);else for(const n of [[1,0],[-1,0],[0,1],[0,-1]])offer(q.x+n[0]*q.r,q.z+n[1]*q.r);}
  for(let i=0;i<circles.length;i++)for(let j=i+1;j<circles.length;j++){const a=circles[i],b=circles[j],dx=b.x-a.x,dz=b.z-a.z,d=num_hypot(dx,dz);if(d<=EPS||d>a.r+b.r+EPS||d<num_abs(a.r-b.r)-EPS)continue;const u=(a.r*a.r-b.r*b.r+d*d)/(2*d),v=num_sqrt(num_max(0,a.r*a.r-u*u)),px=a.x+u*dx/d,pz=a.z+u*dz/d;offer(px-v*dz/d,pz+v*dx/d);offer(px+v*dz/d,pz-v*dx/d);}
  if(!best||dist>.0002*.0002||max>.0002){legacyFailure=true;emit(worst,'tower-legacy-unresolved-start',{driver:id(c),amount:max,radialAmount:radialMax,required:num_sqrt(dist)});return{x,z,amount:max,blocked:true};}emit(worst,'tower-legacy-position-overlap',{driver:id(c),amount:max,radialAmount:radialMax,translation:num_sqrt(dist),normal:[(best.x-x)/num_sqrt(dist||1),0,(best.z-z)/num_sqrt(dist||1)]});return{...best,amount:num_max(max,num_sqrt(dist))};}
 function refreshSupportedDetached(){supportedDetached.clear();for(const b of active.values()){if(!b.tower||!b.support||!detached.has(b.support)||b.edgePath)continue;let a=supportedDetached.get(b.support);if(!a)supportedDetached.set(b.support,a=[]);a.push(b);}}
 function refreshTowerSweep(){refreshSupportedDetached();towerSphereCache=[...active.values()].filter(b=>b.tower&&!b.edgePath&&b.y+H>=0);towerSweepCache=[...active.values()].filter(b=>b.tower&&num_abs(b.y-H)<=.00015);towerSweepBounds=null;for(const b of towerSweepCache){if(!towerSweepBounds)towerSweepBounds={xmin:b.x-b.r,xmax:b.x+b.r,zmin:b.z-b.r,zmax:b.z+b.r};else{const q=towerSweepBounds;q.xmin=num_min(q.xmin,b.x-b.r);q.xmax=num_max(q.xmax,b.x+b.r);q.zmin=num_min(q.zmin,b.z-b.r);q.zmax=num_max(q.zmax,b.z+b.r);}}towerOldBounds=towerSweepBounds&&{xmin:xOld(towerSweepBounds.xmin),xmax:xOld(towerSweepBounds.xmax),zmin:zOld(towerSweepBounds.zmin),zmax:zOld(towerSweepBounds.zmax)};towerCells.clear();for(const b of towerSweepCache){const d=b.r+.0802;for(let xx=num_floor((b.x-d)/CELL);xx<=num_floor((b.x+d)/CELL);xx++)for(let zz=num_floor((b.z-d)/CELL);zz<=num_floor((b.z+d)/CELL);zz++){const k=xx+64*zz;let q=towerCells.get(k);if(!q)towerCells.set(k,q=[]);q.push(b);}}}
 // Structural members remain in the finite solver until their actual flat
 // footprint leaves the central annulus, supports no other object, and is
 // disjoint from every other structurally-owned tower piece. Only the
 // already committed pose/velocity/physical radius pass to the established
 // ordinary lower-deck engine. No position, velocity or economic adjustment.
 function finiteTransferGap(x,y,z,r,c){const sr=radius(c),h=num_hypot(x-xWorld(c.x),z-zWorld(c.y));if(c.kind==='medal'||c.kind==='red10')return h-r-sr;const dx=num_max(0,h-r),dy=num_max(0,num_abs(sr-y)-H);return num_hypot(dx,dy)-sr;}
 // Structural ownership describes actual support, not membership of an
 // original shaft or an arbitrary distance from it. A flat connected
 // component with no actual cap/support dependency becomes the ordinary
 // lower solver's same unmodified physical IDs at the committed pose.
 // A real tilted/overhanging/supporting body remains in the finite domain.
 function detachSettled(coins,handed){if(!active.size)return;const C=window.__JUN_TOWER_PORT.C,all=[...active.values()],structural=all.filter(q=>q.tower);if(!structural.length)return;
  const candidates=new Set,oldGaps=new Map;
  const structuralGap=(a,b)=>b.edgePath?num_hypot(a.x-b.x,a.y-b.y,a.z-b.z)-num_hypot(a.r,H)-num_hypot(b.r,H):num_max(num_hypot(a.x-b.x,a.z-b.z)-a.r-b.r,num_abs(a.y-b.y)-D);
  const isRealSupport=(b,q)=>q!==b&&(q.support===b.c||q.solid&&q.support&&num_abs(q.y-b.y-D)<=.00015&&nearer(q.x-b.x,q.z-b.z,q.r+b.r-EPS));const verticalSupport=(b,q)=>isRealSupport(b,q)&&!q.edgePath&&q.solid&&num_abs(q.y-b.y-D)<=TOL&&nearer(q.x-b.x,q.z-b.z,q.r+b.r-EPS);
  for(const b of structural){if(b.edgePath||b.mode!=='tower-floor'||!b.floor||num_abs(b.y-H)>.0001||num_abs(b.vy)>EPS||b.angle!==0||b.support||b.z-b.r>=LIP-EPS||all.some(q=>isRealSupport(b,q)&&!verticalSupport(b,q)))continue;
   let oldGap=Infinity,oldWitness=null;for(const c of coins){if(c===b.c||active.has(c)||handed.finiteReceived.has(c))continue;const g=finiteTransferGap(b.x,b.y,b.z,b.r,c);if(g<oldGap){oldGap=g;oldWitness={id:ids.get(c),kind:c.kind,x:xWorld(c.x),z:zWorld(c.y),r:radius(c)};}if(oldGap< -TOL-EPS)break;}if(oldGap< -TOL-EPS)continue;candidates.add(b);oldGaps.set(b,{oldGap,oldWitness});}
  let changed=true;while(changed&&candidates.size){changed=false;for(const b of candidates){for(const q of structural){if(q===b||verticalSupport(b,q))continue;const g=structuralGap(b,q),loose=candidates.has(q);if(loose?g< -TOL-EPS:g<=.0002){candidates.delete(b);changed=true;break;}}}}
  const batch=[...candidates].map(b=>b.id);for(const b of candidates){let gap=Infinity,looseGap=Infinity;for(const q of structural){if(q===b||verticalSupport(b,q))continue;const g=structuralGap(b,q);if(candidates.has(q))looseGap=num_min(looseGap,g);else gap=num_min(gap,g);}const {oldGap,oldWitness}=oldGaps.get(b),supports=all.filter(q=>verticalSupport(b,q)).map(q=>({id:q.id,selected:q.support===b.c,pose:[q.x,q.y,q.z],radius:q.r,verticalGap:q.y-b.y-D,overlap:q.r+b.r-num_hypot(q.x-b.x,q.z-b.z)})),meta={tower:b.tower,id:b.id,r:b.r,pose:[b.x,b.y,b.z],velocity:[b.vx,b.vy,b.vz],pending:null};detached.set(b.c,meta);active.delete(b.c);handed.add(b.c);emit(b,supports.length?'tower-supported-base-handoff':'tower-detached-flat-handoff',{tower:b.tower,physicalSameObject:true,pose:meta.pose,velocity:meta.velocity,radius:b.r,legacy:[b.c.x,b.c.y,b.c.vx,b.c.vy,b.c.r],structuralGap:Number.isFinite(gap)?gap:null,looseContactGap:Number.isFinite(looseGap)?looseGap:null,looseBatch:batch,oldGap:Number.isFinite(oldGap)?oldGap:null,oldWitness,ringClear:num_hypot(b.x-C.x,b.z-C.z)-b.r-C.r,detachmentBasis:supports.length?'real-flat-base-retains-finite-cap-contact':'independent-flat-supported-component',supportCount:supports.length,supports,support:null,correction:0});}}

 function supportedCorrection(c,x0,y0,x1,y1){const base=detached.get(c),caps=supportedDetached.get(c);if(!base||!caps?.length)return{x:x1,y:y1,limited:false};const x=xWorld(x0),z=zWorld(y0),ex=xWorld(x1),ez=zWorld(y1),u=ex-x,v=ez-z,A=u*u+v*v;let fraction=1,actor=null;if(A<=0)return{x:x1,y:y1,limited:false};for(const q of caps){if(q.support!==c)continue;const dx=x-q.x,dz=z-q.z,R=q.r+base.r-2*EPS,B=dx*u+dz*v,C=dx*dx+dz*dz-R*R;if(C>2*R*TOL+TOL*TOL){legacyFailure=true;transition?.({type:"tower-supported-base-correction-start-unresolved",id:q.id,base:base.id,gap:num_hypot(dx,dz)-R});continue;}if(num_hypot(ex-q.x,ez-q.z)<=R)continue;const d=B*B-A*C,t=C>0&&B>=0?0:(-B+num_sqrt(num_max(0,d)))/A;if(t<fraction){fraction=clamp(t,0,1);actor=q;}}
  if(!actor)return{x:x1,y:y1,limited:false};const px=x+u*fraction,pz=z+v*fraction;if(transition)emit(actor,'tower-supported-base-position-limit',{base:base.id,from:[x,H,z],to:[ex,H,ez],actual:[px,H,pz],fraction,cap:[actor.x,actor.y,actor.z],radii:[base.r,actor.r],correctionOnly:true});return{x:xOld(px),y:zOld(pz),limited:true};}
 function observeSupportedBase(c,segments){const base=detached.get(c),caps=supportedDetached.get(c);if(!base||!caps?.length)return;for(const q of caps){if(q.support!==c)continue;const R=q.r+base.r;let released=false;for(const m of segments||[]){const x=m.from[0],z=m.from[1],ex=m.to[0],ez=m.to[1],dx=x-q.x,dz=z-q.z,u=ex-x,v=ez-z,A=u*u+v*v,d0=num_hypot(dx,dz),d1=num_hypot(ex-q.x,ez-q.z);if(d0>R+1e-7){legacyFailure=true;transition?.({type:'tower-supported-base-unwitnessed-release',id:q.id,base:base.id,from:m.from,to:m.to,gap:d0-R});break;}if(d1<R-EPS||A<=0)continue;const B=dx*u+dz*v,C=dx*dx+dz*dz-R*R,D=B*B-A*C;if(D<0)continue;const f=clamp((-B+num_sqrt(D))/A,0,1),px=x+u*f,pz=z+v*f;if(num_abs(num_hypot(px-q.x,pz-q.z)-R)>1e-7){legacyFailure=true;transition?.({type:"tower-supported-base-release-root-unresolved",id:q.id,base:base.id,actual:[px,pz],gap:num_hypot(px-q.x,pz-q.z)-R});continue;}q.support=null;q.solid=false;q.mode='fall';q.angle=0;released=true;emit(q,'tower-supported-base-actual-release',{base:base.id,cap:[q.x,q.y,q.z],radii:[base.r,q.r],baseFrom:[x,H,z],baseTo:[ex,H,ez],actualBase:[px,H,pz],fraction:f,outerFraction:(m.start||0)+(m.duration??1)*f,verticalGap:q.y-H-D,correction:0});break;}
  if(!released&&q.support===c&&num_hypot(xWorld(c.x)-q.x,zWorld(c.y)-q.z)>R+TOL){legacyFailure=true;transition?.({type:'tower-supported-base-unwitnessed-release',id:q.id,base:base.id,pose:[xWorld(c.x),H,zWorld(c.y)],cap:[q.x,q.y,q.z],gap:num_hypot(xWorld(c.x)-q.x,zWorld(c.y)-q.z)-R});}}
  const live=caps.filter(q=>q.support===c);if(live.length)supportedDetached.set(c,live);else supportedDetached.delete(c);}
 function verifySupportedDetached(){for(const [c,caps] of supportedDetached){const base=detached.get(c);if(!base)continue;for(const q of caps)if(q.support===c){const gap=num_hypot(xWorld(c.x)-q.x,zWorld(c.y)-q.z)-base.r-q.r;if(gap>TOL||num_abs(q.y-H-D)>.00015){legacyFailure=true;transition?.({type:'tower-supported-base-post-correction-unresolved',id:q.id,base:base.id,gap,vertical:q.y-H-D});}}}}
 // Record the TRUE pre-correction velocity path crossing the front lip.
 // A pair separation or wall correction is never a terminal witness.
 function detachedBoundary(c){const q=detached.get(c);return q?zOld(LIP+q.r):292;}
 function observeDetachedLip(c,x0,y0){const q=detached.get(c);if(!q)return;const a=zWorld(y0),b=zWorld(c.y),boundary=LIP+q.r;if(a<=boundary+EPS&&b>boundary+EPS&&b>a){const fraction=clamp((boundary-a)/(b-a),0,1);q.pending={from:[xWorld(x0),H,a],to:[xWorld(c.x),H,b],fraction,lip:LIP,boundary,radius:q.r,wholeRear:true};}else if(b<=boundary+EPS)q.pending=null;}
 function reacquireDetached(c,coins){const q=detached.get(c);if(!q||zWorld(c.y)<=LIP+q.r+EPS)return false;const w=q.pending;if(!w){legacyFailure=true;return false;}const x=xWorld(c.x),z=zWorld(c.y),r=q.r;let gap=Infinity;for(const p of coins){if(p===c)continue;const b=active.get(p);if(b){if(num_abs(b.y-H)>=D-EPS)continue;gap=num_min(gap,num_hypot(x-b.x,z-b.z)-r-b.r);}else gap=num_min(gap,finiteTransferGap(x,H,z,r,p));}
  if(gap< -TOL-EPS){ // Stop at the witnessed domain boundary, not a projected payout.
   const xx=w.from[0]+(w.to[0]-w.from[0])*w.fraction;c.x=xOld(xx);c.y=zOld(LIP+q.r);q.pending=null;if(transition)transition({type:'tower-detached-lip-wait',id:q.id,tower:q.tower,witness:w,clearance:gap,pose:[xx,H,LIP+q.r]});return false;}
  const b=trayBody({c,id:q.id,x,z,y:H,r,vx:c.vx*SX,vz:c.vy*SZ,vy:0,layer:'lower',mode:'fall',angle:0,support:null,solid:false,tower:q.tower,towerLipEligible:w});detached.delete(c);active.set(c,b);refreshTowerSweep();emit(b,'tower-detached-edge-reacquire',{tower:q.tower,physicalSameObject:true,witness:w,pose:[x,H,z],velocity:[b.vx,0,b.vz],radius:r,clearance:Number.isFinite(gap)?gap:null,correction:0});return true;}
 function towerMayBlock(c,x0,y0,x1,y1){if(!isDisc(c))return towerNearFor(c,xWorld(x0),zWorld(y0),xWorld(x1),zWorld(y1),radius(c));const q=towerOldBounds;if(!q||!towerSweepCache.length)return false;const rx=c.r+1e-5,rz=c.r*SX/SZ+1e-5;return !(num_max(x0,x1)+rx<q.xmin||num_min(x0,x1)-rx>q.xmax||num_max(y0,y1)+rz<q.zmin||num_min(y0,y1)-rz>q.zmax)&&towerLocal(xWorld(x0),zWorld(y0),xWorld(x1),zWorld(y1),radius(c)).length>0; }
 function ringNear(x,z,ex,ez,r){const C=window.__JUN_TOWER_PORT.C,R=C.r+r;return num_max(x,ex)+R>=C.x-EPS&&num_min(x,ex)-R<=C.x+EPS&&num_max(z,ez)+R>=C.z-EPS&&num_min(z,ez)-R<=C.z+EPS;}
 function ringHitAlong(x,z,ex,ez,r){if(!ringNear(x,z,ex,ez,r))return null;const C=window.__JUN_TOWER_PORT.C,R=C.r+r,dx=x-C.x,dz=z-C.z,u=ex-x,v=ez-z,A=u*u+v*v,B=dx*u+dz*v,d=num_hypot(dx,dz),g=d-R;if(A<=0||B>=-R*1e-10)return null;if(g< -TOL-EPS){legacyFailure=true;return null;}const discriminant=B*B-A*(dx*dx+dz*dz-R*R);if(discriminant<0&&g>EPS)return null;const t=g<=EPS?0:(-B-num_sqrt(discriminant))/A;if(t< -EPS||t>1+EPS)return null;const q=clamp(t,0,1),px=x+q*u,pz=z+q*v,dd=num_hypot(px-C.x,pz-C.z);return {t:q,n:[(px-C.x)/(dd||1),(pz-C.z)/(dd||1)],radius:R};}
 function jointRingInitial(c,x,z,r){const C=window.__JUN_TOWER_PORT.C,rad=C.r+r,gr=rad-num_hypot(x-C.x,z-C.z),wallR=radius(c);if(!ringNear(x,z,x,z,r))return towerInitialLegal(c,x,z,r);const bs=towerLocalFor(c,x,z,x,z,r);let max=num_max(0,gr),requires=gr>TOL;
  for(const b of bs){const rr=contactRadius(c,b)+b.r,d=num_hypot(x-b.x,z-b.z),pen=rr-d;if(pen>radialContactSlop(c,b)){requires=true;if(isDisc(c))max=num_max(max,pen);else{const dy=num_max(0,num_abs(r-b.y)-H);max=num_max(max,r-num_hypot(num_max(0,d-b.r),dy));}}}if(!requires)return null;
  const circles=[{x:C.x,z:C.z,r:rad-TOL*.8},...towerAllFor(c).map(b=>({x:b.x,z:b.z,r:contactRadius(c,b)+b.r-radialContactSlop(c,b)*.8}))];let best=null,dist=Infinity;
  const offer=(px,pz)=>{const d=(px-x)**2+(pz-z)**2;if(px< -HALF+wallR-EPS||px>HALF-wallR+EPS||d>=dist||circles.some(q=>nearer(px-q.x,pz-q.z,q.r-EPS)))return;dist=d;best={x:px,z:pz};};
  for(const q of circles){for(const wx of [-HALF+wallR,HALF-wallR]){const dx=wx-q.x;if(num_abs(dx)<=q.r+EPS){const hz=num_sqrt(num_max(0,q.r*q.r-dx*dx));offer(wx,q.z+hz);offer(wx,q.z-hz);}}const dx=x-q.x,dz=z-q.z,d=num_hypot(dx,dz);if(d>EPS)offer(q.x+q.r*dx/d,q.z+q.r*dz/d);else for(const n of [[1,0],[-1,0],[0,1],[0,-1]])offer(q.x+n[0]*q.r,q.z+n[1]*q.r);}
  for(let i=0;i<circles.length;i++)for(let j=i+1;j<circles.length;j++){const a=circles[i],b=circles[j],dx=b.x-a.x,dz=b.z-a.z,d=num_hypot(dx,dz);if(d<=EPS||d>a.r+b.r+EPS||d<num_abs(a.r-b.r)-EPS)continue;const u=(a.r*a.r-b.r*b.r+d*d)/(2*d),v=num_sqrt(num_max(0,a.r*a.r-u*u)),px=a.x+u*dx/d,pz=a.z+u*dz/d;offer(px-v*dz/d,pz+v*dx/d);offer(px+v*dz/d,pz-v*dx/d);}
  if(!best||dist>.0002*.0002||max>.0002){legacyFailure=true;transition?.({type:'tower-ring-unresolved-start',id:id(c),pose:[x,z],amount:max,required:num_sqrt(dist)});return{x,z,amount:max,blocked:true};}transition?.({type:'tower-ring-position-overlap',id:id(c),pose:[x,z],actual:[best.x,best.z],amount:max,translation:num_sqrt(dist)});return {...best,amount:num_max(max,num_sqrt(dist))};}
 function towerPointClip(c,x0,y0,x1,y1,ring=false){if((!ring&&!(isDisc(c)?towerSweepCache.length:towerSphereCache.length))||active.has(c))return null;let x=xWorld(x0),z=zWorld(y0),ex=xWorld(x1),ez=zWorld(y1),r=radius(c);if(!towerNearFor(c,x,z,ex,ez,r)&&(!ring||!ringNear(x,z,ex,ez,r)))return null;const u=ex-x,v=ez-z,adjust=ring?jointRingInitial(c,x,z,r):towerInitialLegal(c,x,z,r);if(adjust){if(adjust.blocked)return{x:x0,y:y0,corrected:true,maxCorrection:adjust.amount,blocked:true};x=adjust.x;z=adjust.z;ex=x+u;ez=z+v;}const hit=towerHitAlong(c,x,z,ex,ez,r),rh=ring?ringHitAlong(x,z,ex,ez,r):null;if(rh&&(!hit||rh.t<hit.t-EPS)){const px=x+(ex-x)*rh.t,pz=z+(ez-z)*rh.t;transition?.({type:"tower-ring-position-constraint",id:id(c),fraction:rh.t,normal:rh.n,from:[x,z],to:[ex,ez],actual:[px,pz],radius:r});return{x:xOld(px),y:zOld(pz),corrected:!!adjust,maxCorrection:adjust?.amount||0};}if(hit){const {t,b}=hit,px=x+(ex-x)*t,pz=z+(ez-z)*t,d=num_hypot(px-b.x,pz-b.z),nx=(px-b.x)/(d||1),nz=(pz-b.z)/(d||1);if(transition)emit(b,'tower-legacy-position-constraint',{driver:id(c),fraction:t,normal:[nx,0,nz],from:[x,H,z],to:[ex,H,ez],actualCenter:[px,H,pz],radii:[contactRadius(c,b),b.r]});return{x:xOld(px),y:zOld(pz),corrected:!!adjust,maxCorrection:adjust?.amount||0};}return adjust?{x:xOld(ex),y:zOld(ez),corrected:true,maxCorrection:adjust.amount}:null;}
 function towerHitAlong(c,x,z,ex,ez,r){if(!towerNearFor(c,x,z,ex,ez,r))return null;let hit=null;const u=ex-x,v=ez-z,A=u*u+v*v;if(A<=0)return null;for(const b of towerLocalFor(c,x,z,ex,ez,r)){const dx=x-b.x,dz=z-b.z,rd=contactRadius(c,b)+b.r;if(num_abs(dx)>rd+num_abs(u)+EPS||num_abs(dz)>rd+num_abs(v)+EPS)continue;const B=dx*u+dz*v,C=dx*dx+dz*dz-rd*rd;if(B>=-rd*1e-10)continue;const gap=num_hypot(dx,dz)-rd;if(gap< -radialContactSlop(c,b)-EPS){legacyFailure=true;emit(b,'tower-legacy-unresolved-start',{amount:-gap});continue;}const D=B*B-A*C;if(D<0&&gap>EPS)continue;const t=gap<=EPS?0:(-B-num_sqrt(D))/A;if(t< -EPS||t>1+EPS)continue;const q=clamp(t,0,1);if(!hit||q<hit.t-EPS||num_abs(q-hit.t)<=EPS&&b.id<hit.b.id)hit={t:q,b};}return hit;}
 function coupledSpherePosition(c,x0,y0,x1,y1,plan,bladeAt){const S=window.__JUN_SWEEP_COLLAR,r=radius(c),front=bladeAt===0?plan.front0:plan.front1,height=bladeAt===0?plan.height0:plan.height,br=S.sphereSideRadius(r,height);let x=xWorld(x0),z=zWorld(y0),ex=xWorld(x1),ez=zWorld(y1),u=ex-x,v=ez-z;const original=[x,z];let correction=0;
  const allowed=(a,b)=>towerLocalFor(c,a,b,a,b,r).every(q=>num_hypot(a-q.x,b-q.z)>=contactRadius(c,q)+q.r-radialContactSlop(c,q)-EPS);
  const adjust=towerInitialLegal(c,x,z,r);if(adjust){if(adjust.blocked)return{x:x0,y:y0,blocked:true};const amount=num_hypot(adjust.x-x,adjust.z-z);x=adjust.x;z=adjust.z;correction=amount;}
  if(br>EPS){const q=S.closest({x,z},front),g=q.signed-br;if(g<0){const nx=q.normal[0],nz=q.normal[1],a=x-g*nx,b=z-g*nz;if(!allowed(a,b)||num_hypot(a-original[0],b-original[1])>.0002){legacyFailure=true;return{x:x0,y:y0,blocked:true};}x=a;z=b;correction=num_hypot(x-original[0],z-original[1]);}}
  if(!allowed(x,z)||correction>.0002){legacyFailure=true;return{x:x0,y:y0,blocked:true};}ex=x+u;ez=z+v;
  const tHit=towerHitAlong(c,x,z,ex,ez,r),bHit=br>EPS?S.clip({from:{x,z},to:{x:ex,z:ez},r:br,front}):null;let fraction=1,feature=null;if(tHit){fraction=tHit.t;feature='tower';}if(bHit?.hit&&bHit.hit.fraction<fraction){fraction=bHit.hit.fraction;feature='blade';}const px=x+u*fraction,pz=z+v*fraction;
  if(!allowed(px,pz)||br>EPS&&S.closest({x:px,z:pz},front).signed<br-TOL-EPS){legacyFailure=true;return{x:x0,y:y0,blocked:true};}
  if(transition&&feature)transition({type:'tower-coupled-sphere-position-constraint',id:id(c),feature,fraction,from:[x,r,z],to:[ex,r,ez],actual:[px,r,pz],front,sectionRadius:br,correction});return{x:xOld(px),y:zOld(pz),correction};}
 function towerWallAlong(x,ex,r){const lo=-HALF+r,hi=HALF-r;if(ex<lo-EPS&&x>=lo-EPS&&ex<x)return{t:clamp((lo-x)/(ex-x),0,1),n:1,x:lo};if(ex>hi+EPS&&x<=hi+EPS&&ex>x)return{t:clamp((hi-x)/(ex-x),0,1),n:-1,x:hi};return null;}
 function towerCone(c,x,z,r,vx,vz,plan,t,wallR=r,bladeR=r,ring=false){const constraints=[];if(ring){const C=window.__JUN_TOWER_PORT.C,dx=x-C.x,dz=z-C.z,d=num_hypot(dx,dz);if(d>EPS&&d<=C.r+r+TOL+EPS)constraints.push({n:[dx/d,dz/d],w:0});}if(x<=-HALF+wallR+TOWER_CONTACT_SLOP+EPS)constraints.push({n:[1,0],w:0});if(x>=HALF-wallR-TOWER_CONTACT_SLOP-EPS)constraints.push({n:[-1,0],w:0});for(const b of towerLocalFor(c,x,z,x,z,r)){const dx=x-b.x,dz=z-b.z,rd=contactRadius(c,b)+b.r,lim=rd+TOWER_CONTACT_SLOP+EPS;if(num_abs(dx)>lim||num_abs(dz)>lim)continue;const d=num_hypot(dx,dz);if(d<=lim&&d>EPS)constraints.push({n:[dx/d,dz/d],w:0});}if(plan){const S=window.__JUN_SWEEP_COLLAR,f=plan.front0+(plan.front1-plan.front0)*t,q=S.closest({x,z},f);if(bladeR>EPS&&q.signed<=bladeR+TOWER_CONTACT_SLOP+EPS){const w=q.feature.startsWith('front')?(plan.front1-plan.front0)/plan.dt*q.normal[1]:0;constraints.push({n:q.normal,w});}}
  if(!constraints.length)return{x:vx,z:vz,work:0,constraints};const feasible=(a,b)=>constraints.every(q=>a*q.n[0]+b*q.n[1]>=q.w-1e-10);if(feasible(vx,vz))return{x:vx,z:vz,work:0,constraints};let result=null,best=Infinity;const offer=(a,b,work)=>{const d=(a-vx)**2+(b-vz)**2;if(d<best&&feasible(a,b)){best=d;result={x:a,z:b,work,constraints};}};if(feasible(0,0))offer(0,0,0);for(let i=0;i<constraints.length;i++){const a=constraints[i],n=a.n,l=a.w-vx*n[0]-vz*n[1];if(l>=-1e-10)offer(vx+l*n[0],vz+l*n[1],num_max(0,l)*a.w);for(let j=i+1;j<constraints.length;j++){const b=constraints[j],m=b.n,d=n[0]*m[1]-n[1]*m[0];if(num_abs(d)<1e-12)continue;const xx=(a.w*m[1]-n[1]*b.w)/d,zz=(n[0]*b.w-a.w*m[0])/d,dx=xx-vx,dz=zz-vz,la=(dx*m[1]-m[0]*dz)/d,lb=(n[0]*dz-dx*n[1])/d;if(la>=-1e-10&&lb>=-1e-10)offer(xx,zz,num_max(0,la)*a.w+num_max(0,lb)*b.w);}}if(!result){legacyFailure=true;return{x:0,z:0,work:0,constraints,blocked:true};}return result;}
 function observeTowerSide(c,x0,y0,dt,offset=0,outerDt=dt,combined=false,ring=false){if((!ring&&!(isDisc(c)?towerSweepCache.length:towerSphereCache.length))||active.has(c)||!(dt>0))return null;let x=xWorld(x0),z=zWorld(y0),ex=xWorld(c.x),ez=zWorld(c.y),r=radius(c),wallR=radius(c),cvx=c.vx*SX,cvz=c.vy*SZ,elapsed=0,remaining=dt,segments=[],first=null,changed=false;const plan=combined?clearerPlan():null,S=window.__JUN_SWEEP_COLLAR,bladeR=plan&&!isDisc(c)?S.sphereSideRadius(r,num_max(plan.height0,plan.height)):r;
  if(!towerNearFor(c,x,z,ex,ez,r)&&(!ring||!ringNear(x,z,ex,ez,r))&&(!plan||num_max(x,ex)+r< -plan.half-EPS||num_min(x,ex)-r>plan.half+EPS||num_max(z,ez)+r<plan.back-EPS||num_min(z,ez)-r>num_max(plan.front0,plan.front1)+EPS))return null;const p=towerPointClip(c,x0,y0,x0,y0,ring);if(p){if(p.blocked){c.x=p.x;c.y=p.y;return{segments:[],initialCorrection:true};}const xx=xWorld(p.x),zz=zWorld(p.y);ex+=xx-x;ez+=zz-z;x=xx;z=zz;changed=true;}
  if(plan&&bladeR>EPS){const f=plan.front0+(plan.front1-plan.front0)*offset/outerDt,q=S.move({from:{x,z},to:{x,z},vel:{x:cvx,z:cvz},r:bladeR,front0:f,front1:f,dt:1,correctionOnly:true});if(q.correction){if(q.correction.amount>.0002){legacyFailure=true;return{segments:[],initialCorrection:true};}if(transition)transition({type:'tower-clearer-legacy-correction',id:id(c),kind:c.kind,...q.correction});ex+=q.to.x-x;ez+=q.to.z-z;x=q.to.x;z=q.to.z;changed=true;}}
  for(let k=0;k<12;k++){const hit=towerHitAlong(c,x,z,ex,ez,r),wall=towerWallAlong(x,ex,wallR),rh=ring?ringHitAlong(x,z,ex,ez,r):null,t0=(offset+elapsed)/outerDt,t1=(offset+elapsed+remaining)/outerDt;let blade=null;if(plan&&bladeR>EPS){const bf0=plan.front0+(plan.front1-plan.front0)*t0,bf1=plan.front0+(plan.front1-plan.front0)*t1,q=S.move({from:{x,z},to:{x:ex,z:ez},vel:{x:cvx,z:cvz},r:bladeR,front0:bf0,front1:bf1,dt:remaining});if(q.hit&&!(q.hit.fraction<1e-9&&q.hit.relative>=-1e-10))blade=q.hit;}
   const useRing=!!rh&&(!hit||rh.t<hit.t-EPS)&&(!blade||rh.t<blade.fraction-EPS)&&(!wall||rh.t<wall.t-EPS),useWall=!useRing&&!!wall&&(!hit||wall.t<hit.t-EPS)&&(!blade||wall.t<blade.fraction-EPS),useBlade=!useRing&&!useWall&&!!blade&&(!hit||blade.fraction<hit.t-EPS);if(!hit&&!blade&&!wall&&!rh){if(!changed)return null;segments.push({from:[x,z],to:[ex,ez],start:elapsed/dt,duration:remaining/dt});x=ex;z=ez;remaining=0;break;}changed=true;const t=useRing?rh.t:useWall?wall.t:useBlade?blade.fraction:hit.t,u=ex-x,v=ez-z,px=useWall?wall.x:x+u*t,pz=z+v*t;segments.push({from:[x,z],to:[px,pz],start:elapsed/dt,duration:remaining*t/dt});elapsed+=remaining*t;remaining*=1-t;if(!first)first={fraction:elapsed/dt,x:xOld(px),y:zOld(pz)};
   let nvx=cvx,nvz=cvz,actor=null;if(useRing){const [nx,nz]=rh.n,rel=cvx*nx+cvz*nz,j=-1.12*num_min(0,rel);nvx+=j*nx;nvz+=j*nz;transition?.({type:"tower-ring-motion-contact",id:id(c),fraction:t,outerFraction:(offset+elapsed)/outerDt,normal:[nx,nz],relative:rel,impulse:j,from:[x,z],to:[ex,ez],actual:[px,pz],radius:r,old:[cvx,cvz],after:[nvx,nvz],energyBefore:.5*(cvx*cvx+cvz*cvz),energyAfter:.5*(nvx*nvx+nvz*nvz),work:0});}else if(useWall){const rel=cvx*wall.n,j=-1.4*num_min(0,rel);nvx+=j*wall.n;if(transition)transition({type:'tower-coupled-sidewall-contact',id:id(c),fraction:t,outerFraction:(offset+elapsed)/outerDt,normal:[wall.n,0],contactCenter:[px,H,pz],from:[x,H,z],to:[ex,H,ez],relative:rel,impulse:j,energyBefore:.5*(cvx*cvx+cvz*cvz),energyAfter:.5*(nvx*nvx+nvz*nvz),work:0});}else if(useBlade){const h=blade;nvx+=h.impulse*h.normal[0];nvz+=h.impulse*h.normal[1];if(transition)transition({type:'tower-clearer-legacy-contact',id:id(c),kind:c.kind,...h,outerFraction:(offset+elapsed)/outerDt});}else{const b=hit.b;actor=b;const d=num_hypot(px-b.x,pz-b.z),nx=(px-b.x)/(d||1),nz=(pz-b.z)/(d||1),rel=(cvx-b.vx)*nx+(cvz-b.vz)*nz,j=-num_min(0,rel)*1.03*.5,old=[cvx,cvz,b.vx,b.vz];nvx+=j*nx;nvz+=j*nz;b.vx-=j*nx;b.vz-=j*nz;const after=[nvx,nvz,b.vx,b.vz];if(transition&&j>0)emit(b,'tower-real-driver-contact',{driver:id(c),driverKind:c.kind,driverSphereRadius:isDisc(c)?null:wallR,actualContactRadius:contactRadius(c,b),contactSlabY:b.y,fraction:t,outerFraction:(offset+elapsed)/outerDt,driverFrom:[x,H,z],driverTo:[ex,H,ez],towerPose:[b.x,b.y,b.z],actualCenter:[px,H,pz],radii:[contactRadius(c,b),b.r],normal:[nx,0,nz],impulse:j,relative:rel,old,after,energyBefore:.5*old.reduce((s,k)=>s+k*k,0),energyAfter:.5*after.reduce((s,k)=>s+k*k,0),actualRemainder:[px+nvx*remaining,H,pz+nvz*remaining]});else if(transition)emit(b,'tower-driver-touch-constraint',{driver:id(c),fraction:t,driverFrom:[x,H,z],driverTo:[ex,H,ez],actualCenter:[px,H,pz],normal:[nx,0,nz]});}
   const cone=towerCone(c,px,pz,r,nvx,nvz,plan,(offset+elapsed)/outerDt,wallR,bladeR,ring);if(cone.blocked){if(actor)emit(actor,'tower-driver-cone-unresolved',{driver:id(c),remaining});x=px;z=pz;cvx=cvz=0;remaining=0;break;}if(transition&&(cone.x!==nvx||cone.z!==nvz)){const details={driver:id(c),constraints:cone.constraints,before:[nvx,nvz],after:[cone.x,cone.z],energyBefore:.5*(nvx*nvx+nvz*nvz),energyAfter:.5*(cone.x*cone.x+cone.z*cone.z),work:cone.work};if(actor)emit(actor,'tower-driver-contact-cone',details);else if(transition)transition({type:'tower-driver-contact-cone',id:id(c),...details});}
   x=px;z=pz;cvx=cone.x;cvz=cone.z;ex=x+cvx*remaining;ez=z+cvz*remaining;if(remaining<=1e-12||num_hypot(ex-x,ez-z)<EPS){remaining=0;break;}}
  if(remaining>1e-12){legacyFailure=true;emit((isDisc(c)?towerSweepCache:towerSphereCache)[0],'tower-driver-budget-unresolved',{driver:id(c),remaining});cvx=cvz=0;}c.x=xOld(x);c.y=zOld(z);c.vx=cvx/SX;c.vy=cvz/SZ;return{...(first||{fraction:0,x:xOld(x),y:zOld(z)}),segments,initialCorrection:!!p};}

 // The actual front stays at the clutch limit. A motor impulse can only be
 // delivered at a finite blade contact during the main forward stroke.
 // Work is bounded by the commanded contact-plane velocity and actual
 // impulse; no position or receiver is altered here. The existing next
 // physical step moves the coin under the resulting velocity.
 function transmitBladeContactMotor(legacy,excluded,plan){if(!plan?.direct||plan.stow||!(plan.motorV>EPS)||!plan.height)return;const S=window.__JUN_SWEEP_COLLAR;
  const candidates=[],nearFront=(x,z,r)=>!(z<plan.front1-r-EPS||z>plan.front1+r+TOL+EPS||num_abs(x)>plan.half+r+TOL+EPS);for(const b of active.values())if(b.tower&&!b.edgePath&&b.y-H<plan.height-EPS&&b.y+H>0&&nearFront(b.x,b.z,b.r))candidates.push({b,c:b.c,id:b.id,x:b.x,y:b.y,z:b.z,r:b.r,vx:b.vx,vz:b.vz});for(const c of legacy)if(!active.has(c)&&!excluded.has(c)){const full=radius(c),sphere=!isDisc(c),r=sphere?S.sphereSideRadius(full,plan.height):full,x=xWorld(c.x),z=zWorld(c.y);if(r>EPS&&nearFront(x,z,r))candidates.push({b:null,c,id:ids.get(c),x,y:sphere?full:H,z,r,fullRadius:full,sphere,vx:c.vx*SX,vz:c.vy*SZ});}
  candidates.sort((a,b)=>a.id-b.id);for(const q of candidates){const near=S.closest(q,plan.front1),gap=near.signed-q.r,nx=near.normal[0],nz=near.normal[1];if(gap>TOL+EPS||nz<=EPS||!near.feature.startsWith('front'))continue;if(gap<-.0002-EPS){legacyFailure=true;continue;}const w=plan.motorV*nz,rel=q.vx*nx+q.vz*nz-w;if(rel>=-1e-9)continue;const j=-rel,vx=q.vx+j*nx,vz=q.vz+j*nz;if(q.b){q.b.vx=vx;q.b.vz=vz;}q.c.vx=vx/SX;q.c.vy=vz/SZ;// A ball's centre stays on the existing actual lower floor. At the short
 // blade's real edge the 3D normal has a vertical component balanced by
 // that support. Resolve only its true horizontal normal component;
 // the actual 3D impulse and work remain explicit, with no position shift.
 const scale=q.sphere?q.r/q.fullRadius:1,contactY=q.sphere?num_min(q.fullRadius,plan.height):q.y,ny=q.sphere?(q.fullRadius-contactY)/q.fullRadius:0;
 const e={id:q.id,tower:q.b?.tower||null,type:'tower-blade-clutch-contact',gap,normal:[nx*scale,ny,nz*scale],horizontalNormal:[nx,nz],point:near.point,pointY:contactY,pose:[q.x,q.y,q.z],radius:q.r,sphereRadius:q.sphere?q.fullRadius:null,front:plan.front1,bladeHeight:plan.height,pusher0:plan.pusher0,pusher1:plan.pusher1,motorV:plan.motorV,actualFront0:plan.front0,actualFront1:plan.front1,relative:rel*scale,horizontalRelative:rel,impulse:j/scale,horizontalImpulse:j,old:[q.vx,q.vz],after:[vx,vz],work:j*w,energyBefore:.5*(q.vx*q.vx+q.vz*q.vz),energyAfter:.5*(vx*vx+vz*vz),correction:0};if(transition)transition(e);}
  // Carry real contact velocity through actual touching retained tower
  // floor and ordinary lower pieces, never through a position correction.
  const pairs=[];for(const b of towerSweepCache){if(b.mode!=='tower-floor'||!b.solid||b.support||!active.has(b.c))continue;for(const c of legacy){if(active.has(c)||excluded.has(c)||!isDisc(c))continue;const x=xWorld(c.x),z=zWorld(c.y),r=radius(c),dx=x-b.x,dz=z-b.z,lim=r+b.r+TOL+EPS;if(num_abs(dx)>lim||num_abs(dz)>lim)continue;const d=num_hypot(dx,dz),gap=d-r-b.r;if(d<=EPS||gap>TOL+EPS||gap<-.0002-EPS)continue;pairs.push({b,c,id:ids.get(c),nx:dx/d,nz:dz/d,gap,x,z,r});}}pairs.sort((a,b)=>a.b.id-b.b.id||a.id-b.id);for(let pass=0;pass<4;pass++){let changed=false;for(let k=0;k<pairs.length;k++){const q=pairs[pass&1?pairs.length-1-k:k],{b,c,nx,nz}=q,vx=c.vx*SX,vz=c.vy*SZ,bx=b.vx,bz=b.vz,rel=(vx-bx)*nx+(vz-bz)*nz;if(rel>=-1e-9)continue;const j=-rel*.5,ax=vx+j*nx,az=vz+j*nz,tx=bx-j*nx,tz=bz-j*nz;c.vx=ax/SX;c.vy=az/SZ;b.vx=tx;b.vz=tz;b.c.vx=tx/SX;b.c.vy=tz/SZ;changed=true;if(transition)emit(b,'tower-blade-clutch-resting-contact',{driver:q.id,pass,gap:q.gap,normal:[nx,0,nz],relative:rel,impulse:j,radii:[b.r,q.r],towerPose:[b.x,b.y,b.z],driverPose:[q.x,H,q.z],old:[vx,vz,bx,bz],after:[ax,az,tx,tz],energyBefore:.5*(vx*vx+vz*vz+bx*bx+bz*bz),energyAfter:.5*(ax*ax+az*az+tx*tx+tz*tz),correction:0});}if(!changed)break;}}
 function audit(){return {...latest,metrics:lastMetrics};}
 function view(c){const b=active.get(c);return b?{id:b.id,mode:b.mode,layer:b.layer,height:b.y-H,angle:b.angle,supportId:b.support?ids.get(b.support):null,x:b.x,z:b.z,r:b.r,tower:b.tower,edgeTheta:b.edgeTheta}:null;}
 return {admit,admitTower,hasSupportedDetached:c=>supportedDetached.has(c),supportedCorrection,observeSupportedBase,verifySupportedDetached,transmitBladeContactMotor,coupledSpherePosition,observeTowerSide,towerPointClip,towerMayBlock,detachedHas:c=>detached.has(c),detachedBoundary,observeDetachedLip,reacquireDetached,inspectDetached:()=>[...detached].map(([c,q])=>({id:q.id,tower:q.tower,r:q.r,x:c.x,y:c.y,vx:c.vx,vy:c.vy,pending:q.pending})),physicalRadius:c=>active.get(c)?.r??radius(c),hasTowerFloor:()=>towerSweepCache.length>0,hasTowerContact:()=>towerSphereCache.length>0||towerSweepCache.length>0,legacyFailed:()=>legacyFailure,seed,reset:()=>{active.clear();detached.clear();supportedDetached.clear();towerSweepCache=[];towerSphereCache=[];latest={maxOverlap:0,badSupport:0,owners:0};},step,audit,has:c=>active.has(c),view,id,ownerId:c=>ids.get(c),count:()=>active.size,inspect:()=>[...active].map(([c,b])=>({...view(c),vx:b.vx,vz:b.vz,vy:b.vy,legacy:{x:c.x,y:c.y}})),geometry:{SX,SZ,D,H,G,DECK,COVER,HALF,LIP,front,xWorld,zWorld,xOld,zOld}};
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
      upperTray.observeDetachedLip(c,x0,y0);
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
    let towerPort,activeSweepPlan=null,deferredPrizes=[]; const towerApi=window.__JUN_TOWER_PORT;
    const upperTray = makeUpperTray({ hatchMode:()=>towerPort?.guardMode()||'closed',clearerPlan:()=>activeSweepPlan, contact: (a,b,speed,side) => {
      const v = Math.max(0, speed * 160);
      noteMedalImpact(a,v,side < 0 ? -1 : 1,performance.now());
      if (b) noteMedalImpact(b,v,side < 0 ? 1 : -1,performance.now());
    } });
    const towerGeometry=c=>{const v=upperTray.view(c),medal=c.kind==='medal'||c.kind==='red10';return v?{x:v.x,z:v.z,y:v.height+upperTray.geometry.H,r:v.r,h:upperTray.geometry.H,active:true}:{x:towerApi.X(c.x),z:towerApi.Z(c.y),y:medal?upperTray.geometry.H:c.r*upperTray.geometry.SX,r:c.r*upperTray.geometry.SX,h:medal?upperTray.geometry.H:c.r*upperTray.geometry.SX};};
    towerPort=towerApi.makePort({ownerId:c=>upperTray.ownerId(c),geometryOf:towerGeometry,radiusOf:c=>upperTray.physicalRadius(c),accept:(b,coin,g)=>upperTray.admitTower(b,coin,g)});
    function hatchLower(c,x0,y0,correctionOnly=false){if(towerPort.priorHas(c)&&!upperTray.detachedHas(c)||!activeSweepPlan&&towerPort.guardMode()==='open')return null;if(correctionOnly&&!activeSweepPlan&&towerPort.guardMode()==='closed'&&upperTray.hasTowerContact()){const q=upperTray.towerPointClip(c,c.x,c.y,c.x,c.y,true);if(q){c.x=q.x;c.y=q.y;}return null;}if(activeSweepPlan&&!activeSweepPlan.cancel){const s=window.__JUN_SWEEP_COLLAR,a=activeSweepPlan,from={x:towerApi.X(x0),z:towerApi.Z(y0)},to={x:towerApi.X(c.x),z:towerApi.Z(c.y)},v={x:c.vx*towerApi.SX,z:c.vy*towerApi.SZ},rr=a.direct&&c.kind!=='medal'&&c.kind!=='red10'?s.sphereSideRadius(c.r*towerApi.SX,correctionOnly?a.height:Math.max(a.height0,a.height)):c.r*towerApi.SX;if(rr<=1e-9)return null;const p=s.move({from,to,vel:v,r:rr,front0:a.front0,front1:a.front1,dt:a.dt,correctionOnly});c.x=towerApi.oldX(p.to.x);c.y=towerApi.oldZ(p.to.z);c.vx=p.vel.x/towerApi.SX;c.vy=p.vel.z/towerApi.SZ;if(p.hit)towerPort.noteClearance({type:'tower-clearer-legacy-contact',id:upperTray.ownerId(c),kind:c.kind,...p.hit});if(p.correction)towerPort.noteClearance({type:'tower-clearer-legacy-correction',id:upperTray.ownerId(c),kind:c.kind,...p.correction});return p;}const sx=towerApi.SX,sz=towerApi.SZ,from={x:towerApi.X(x0),z:towerApi.Z(y0)},to={x:towerApi.X(c.x),z:towerApi.Z(c.y)},vel={x:c.vx*sx,z:c.vy*sz},rad=c.r*sx,mode=towerPort.guardMode(),safe=Math.hypot(from.x-towerApi.C.x,from.z-towerApi.C.z)>towerApi.C.r+rad+Math.hypot(to.x-from.x,to.z-from.z)+1e-9,p=(mode==='open'||safe)?{to,vel,hit:null}:towerApi.guardMove({from,to,vel,r:rad,mode});if(p.pass===false)throw Error(p.reason);c.x=towerApi.oldX(p.to.x);c.y=towerApi.oldZ(p.to.z);c.vx=p.vel.x/sx;c.vy=p.vel.z/sz;return p;}
    function clearerMayBlock(c,x0,y0,x1,y1){const a=activeSweepPlan;if(!a||a.cancel)return false;const r=c.r*towerApi.SX+1e-7;return !(Math.max(x0,x1)<towerApi.oldX(-a.half-r)||Math.min(x0,x1)>towerApi.oldX(a.half+r)||Math.max(y0,y1)<towerApi.oldZ(a.back-r)||Math.min(y0,y1)>towerApi.oldZ(a.front1+r));}
    function clipClearerShift(c,dx,dy,bladeAt=1){const a=activeSweepPlan;if(!a||a.cancel||towerPort.priorHas(c)&&!upperTray.detachedHas(c)||!clearerMayBlock(c,c.x,c.y,c.x+dx,c.y+dy)){c.x+=dx;c.y+=dy;return;}const S=window.__JUN_SWEEP_COLLAR,x=c.x,y=c.y,from={x:towerApi.X(x),z:towerApi.Z(y)},to={x:towerApi.X(x+dx),z:towerApi.Z(y+dy)},rr=a.direct&&c.kind!=='medal'&&c.kind!=='red10'?S.sphereSideRadius(c.r*towerApi.SX,bladeAt===0?a.height0:a.height):c.r*towerApi.SX;if(rr<=1e-9){c.x+=dx;c.y+=dy;return;}const p=S.clip({from,to,r:rr,front:bladeAt===0?a.front0:a.front1});if(p.hit){c.x=towerApi.oldX(p.to.x);c.y=towerApi.oldZ(p.to.z);towerPort.noteClearance({type:'tower-clearer-position-constraint',id:upperTray.ownerId(c),kind:c.kind,feature:p.hit.feature,fraction:p.hit.fraction,normal:p.hit.normal});if(p.correction)towerPort.noteClearance({type:'tower-clearer-position-overlap',id:upperTray.ownerId(c),kind:c.kind,...p.correction});}else if(p.correction){c.x=towerApi.oldX(p.to.x);c.y=towerApi.oldZ(p.to.z);towerPort.noteClearance({type:'tower-clearer-position-overlap',id:upperTray.ownerId(c),kind:c.kind,...p.correction});}else{c.x+=dx;c.y+=dy;}}
    function clipLowerShift(c,dx,dy,bladeAt=1){if(upperTray.detachedHas(c)||upperTray.hasTowerContact()&&upperTray.towerMayBlock(c,c.x,c.y,c.x+dx,c.y+dy)){const lo=26+c.r,hi=334-c.r,tx=c.x+dx;if(c.x>=lo-1e-8&&c.x<=hi+1e-8)dx=Math.max(lo,Math.min(hi,tx))-c.x;else if(c.x<lo&&dx<0||c.x>hi&&dx>0)dx=0;}if(upperTray.detachedHas(c))dy=Math.min(dy,upperTray.detachedBoundary(c)-c.y);const x=c.x,y=c.y;const supportLimit=upperTray.supportedCorrection(c,x,y,x+dx,y+dy),tx=supportLimit.x,ty=supportLimit.y;dx=tx-x;dy=ty-y;if(!activeSweepPlan&&towerPort.guardMode()==='closed'&&upperTray.hasTowerContact()){const q=upperTray.towerPointClip(c,x,y,tx,ty,true);c.x=q?q.x:tx;c.y=q?q.y:ty;return;}if(!upperTray.towerMayBlock(c,x,y,tx,ty)&&!clearerMayBlock(c,x,y,tx,ty)){c.x=tx;c.y=ty;return;}if(activeSweepPlan?.direct&&c.kind!=='medal'&&c.kind!=='red10'&&upperTray.hasTowerContact()){const q=upperTray.coupledSpherePosition(c,x,y,tx,ty,activeSweepPlan,bladeAt);c.x=q.x;c.y=q.y;return;}const hit=upperTray.towerPointClip(c,x,y,tx,ty);if(hit&&!activeSweepPlan){c.x=hit.x;c.y=hit.y;return;}clipClearerShift(c,hit?hit.x-x:dx,hit?hit.y-y:dy,bladeAt);if(activeSweepPlan&&upperTray.hasTowerFloor()){const q=upperTray.towerPointClip(c,c.x,c.y,c.x,c.y);if(q){c.x=q.x;c.y=q.y;}}}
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
        visualFinish: visualMetalFinish(coin),
        vx: coin.vx * lip.scale, vy: Math.max(0, coin.vy),
        spin: coin.spin, label, color, start: performance.now()
      });
    };
    function prizeObstruction(c){const q=towerGeometry(c),a=activeSweepPlan,blade=a&&!a.cancel?{front:a.front1,height:a.height}:towerPort.inspect().clearer,S=window.__JUN_SWEEP_COLLAR;if(blade&&blade.height>1e-9&&q.y-q.h<blade.height-1e-9&&S.closest(q,blade.front).signed<q.r+1e-9)return 'sweep-blade';for(const p of coins){if(!towerPort.priorHas(p)||upperTray.detachedHas(p))continue;const v=upperTray.view(p),g=towerGeometry(p),vertical=v&&v.angle>1e-9?Math.max(g.h,g.r*Math.sin(Math.min(Math.PI/2,Math.abs(v.angle)))+g.h):g.h;if(Math.abs(q.y-g.y)<q.h+vertical+1e-9&&Math.hypot(q.x-g.x,q.z-g.z)<q.r+g.r+1e-9)return 'prior-tower';}return null;}
    function putLegacyPrize(c,meter=false){upperTray.id(c);const reason=prizeObstruction(c);if(reason){deferredPrizes.push({c,meter});towerPort.noteClearance({type:'tower-clearer-prize-held',id:upperTray.ownerId(c),kind:c.kind,reason,pose:[c.x,c.y,c.r]});return;}coins.push(c);if(meter)trackChecker(c);}
    function releaseDeferredPrizes(){if(!deferredPrizes.length)return;const waiting=[];for(const q of deferredPrizes){if(prizeObstruction(q.c)){waiting.push(q);continue;}coins.push(q.c);if(q.meter)trackChecker(q.c);towerPort.noteClearance({type:'tower-clearer-prize-released',id:upperTray.ownerId(q.c),kind:q.c.kind,pose:[q.c.x,q.c.y,q.c.r]});}deferredPrizes=waiting;}
    const showerCoins = (n, kind = 'medal') => {
      for (let i = 0; i < n; i++) {
        const c = { x: rand(70, 290), y: rand(64, 96), vx: rand(-30, 30), vy: rand(20, 90),
          r: kind === 'medal' ? rand(11, 12.5) : 15, kind, spin: rand(0, 6.28) };
        putLegacyPrize(c,true);
      }
    };
    const spawnSpecial = (kind) => {
      const c = { x: rand(90, 270), y: 72, vx: rand(-16, 16), vy: 40, r: 15, kind, spin: 0 }; putLegacyPrize(c);
    };
    const seedPile = () => {
      upperTray.reset(); towerPort.reset(); deferredPrizes=[]; coins.length = 0;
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
    // Exact ordered lower-deck broad phase. A 3x3 cell neighborhood is
    // at least two maximum radii wide per cell. Any real projection crossing
    // a boundary immediately updates that same owner's mask for the next pair.
    const deckN=16,deckCell=new Uint16Array(2048),deckMasks=new Uint32Array(16*16*64),deckNear=Array.from({length:256},(_,k)=>{const x=k%16,y=k>>4,v=[];for(let j=Math.max(0,y-1);j<=Math.min(15,y+1);j++)for(let i=Math.max(0,x-1);i<=Math.min(15,x+1);i++)v.push(16*j+i);return v;}),deckFloor=Math.floor,deckClz=Math.clz32;let deckSize,deckW;
    function lowerCell(b){const x=deckFloor(b.x/deckSize),y=deckFloor(b.y/deckSize);return(x<=0?0:x>=15?15:x)+16*(y<=0?0:y>=15?15:y);}
    function writeDeck(q,i,put){const w=i>>>5,mask=1<<(i&31),near=deckNear[q];if(put){for(let j=0;j<near.length;j++)deckMasks[near[j]*deckW+w]|=mask;}else{for(let j=0;j<near.length;j++)deckMasks[near[j]*deckW+w]&=~mask;}}
    function buildDeck(bs){if(bs.length<48||bs.length>2048)return false;deckW=(bs.length+31)>>>5;deckSize=2;for(const q of bs)deckSize=Math.max(deckSize,2*q.r+1e-8);deckMasks.fill(0,0,256*deckW);for(let i=0;i<bs.length;i++){const q=deckCell[i]=lowerCell(bs[i]);writeDeck(q,i,true);}return true;}
    function movedDeck(i,b){const was=deckCell[i],at=lowerCell(b);if(was!==at){writeDeck(was,i,false);writeDeck(at,i,true);deckCell[i]=at;}}
    function nextOnDeck(i,j,n){const off=deckW*deckCell[i];let w=j>>>5;if(w>=deckW)return n;let v=deckMasks[off+w]&(-1<<(j&31));while(!v){if(++w>=deckW)return n;v=deckMasks[off+w];}return 32*w+31-deckClz(v&-v);}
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
      activeSweepPlan=towerPort.planClear(coins,dt,upperTray.geometry.front(clockBefore),upperTray.geometry.front(pusherT),dropTotal);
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
        activeSweepPlan=null;if (error && error.upperUncommitted) { pusherT=clockBefore; dropCd=cooldownBefore; }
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
          const targetY=plateY+c.r;if(activeSweepPlan&&!activeSweepPlan.cancel||towerPort.guardMode()==='closed'&&upperTray.hasTowerContact()||upperTray.hasSupportedDetached(c)){clipLowerShift(c,0,targetY-c.y,0);}else{const blocked=upperTray.towerPointClip(c,c.x,c.y,c.x,targetY);if(blocked){c.x=blocked.x;c.y=blocked.y;}else c.y=targetY;}
          if (plateVel > 0) c.vy = Math.max(c.vy, plateVel);
        }
        const xBefore = c.x, yBefore = c.y,supportTracked=upperTray.hasSupportedDetached(c);let supportSegments=null;
        c.x += c.vx * dt; c.y += c.vy * dt;
        const ringCombined=!activeSweepPlan&&towerPort.guardMode()==='closed'&&upperTray.hasTowerContact()&&(!towerPort.priorHas(c)||upperTray.detachedHas(c)),combined=activeSweepPlan&&(upperTray.hasTowerFloor()&&(c.kind==='medal'||c.kind==='red10')||activeSweepPlan.direct&&upperTray.hasTowerContact()&&c.kind!=='medal'&&c.kind!=='red10'),hatchHit=combined||ringCombined?null:hatchLower(c,xBefore,yBefore),towerHit=!hatchHit?.hit&&!hatchHit?.correction?upperTray.observeTowerSide(c,xBefore,yBefore,dt,0,dt,!!combined,ringCombined):null; // true swept contacts, never a projection-generated gate
        if(hatchHit?.hit){const hx=c.x,hy=c.y,hit=hatchHit.hit;c.x=towerApi.oldX(hit.contactCenter.x);c.y=towerApi.oldZ(hit.contactCenter.z);const before=hits.length,fx=hatchHit.initialCorrection&&hit.from?towerApi.oldX(hit.from.x):xBefore,fy=hatchHit.initialCorrection&&hit.from?towerApi.oldZ(hit.from.z):yBefore;witnessChecker(c,fx,fy,hits);if(hits.length>before)hits.at(-1).fraction*=hit.fraction;const cx=c.x,cy=c.y,raw=hatchHit.correction&&hit.actualRemainder;if(supportTracked)supportSegments=[{from:[towerApi.X(fx),towerApi.Z(fy)],to:[towerApi.X(cx),towerApi.Z(cy)],start:0,duration:hit.fraction}];c.x=raw?towerApi.oldX(raw.x):hx;c.y=raw?towerApi.oldZ(raw.z):hy;const post=upperTray.observeTowerSide(c,cx,cy,dt*(1-hit.fraction));if(post){const ex=c.x,ey=c.y;if(supportTracked)for(const seg of post.segments)supportSegments.push({...seg,start:hit.fraction+(1-hit.fraction)*seg.start,duration:(1-hit.fraction)*seg.duration});for(const seg of post.segments){c.x=towerApi.oldX(seg.to[0]);c.y=towerApi.oldZ(seg.to[1]);const n=hits.length;witnessChecker(c,towerApi.oldX(seg.from[0]),towerApi.oldZ(seg.from[1]),hits);if(hits.length>n)hits.at(-1).fraction=hit.fraction+(1-hit.fraction)*(seg.start+seg.duration*hits.at(-1).fraction);}c.x=ex;c.y=ey;}else{if(supportTracked)supportSegments.push({from:[towerApi.X(cx),towerApi.Z(cy)],to:[towerApi.X(c.x),towerApi.Z(c.y)],start:hit.fraction,duration:1-hit.fraction});const n=hits.length;witnessChecker(c,cx,cy,hits);c.x=hx;c.y=hy;if(raw)rejectCheckerCorrection(c);if(hits.length>n)hits.at(-1).fraction=hit.fraction+(1-hit.fraction)*hits.at(-1).fraction;}}
        else if(towerHit){const x=c.x,y=c.y;if(supportTracked)supportSegments=towerHit.segments;for(const seg of towerHit.segments){c.x=towerApi.oldX(seg.to[0]);c.y=towerApi.oldZ(seg.to[1]);const b1=hits.length;witnessChecker(c,towerApi.oldX(seg.from[0]),towerApi.oldZ(seg.from[1]),hits);if(hits.length>b1)hits.at(-1).fraction=seg.start+seg.duration*hits.at(-1).fraction;}c.x=x;c.y=y;}
        else if(!hatchHit?.correction){witnessChecker(c, xBefore, yBefore, hits);if(supportTracked)supportSegments=[{from:[towerApi.X(xBefore),towerApi.Z(yBefore)],to:[towerApi.X(c.x),towerApi.Z(c.y)],start:0,duration:1}];}if(supportTracked)upperTray.observeSupportedBase(c,supportSegments||[]);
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
        upperTray.reacquireDetached(c,coins);
      }
      // coin-coin collisions (pile behaviour)
      const legacyPairCoins=coins.filter(c=>!upperTray.has(c)&&!upperHandoff.finiteReceived.has(c)),towerWallActive=upperTray.hasTowerFloor(),pairConstraints=!!(activeSweepPlan&&!activeSweepPlan.cancel||upperTray.hasTowerContact()),ringPairs=!activeSweepPlan&&towerPort.guardMode()==='closed'&&upperTray.hasTowerContact(),ringMay=(c,x,y)=>{const R=towerApi.C.r+c.r*towerApi.SX,xx=towerApi.X(c.x),zz=towerApi.Z(c.y),ex=towerApi.X(x),ez=towerApi.Z(y);return Math.max(xx,ex)+R>=towerApi.C.x&&Math.min(xx,ex)-R<=towerApi.C.x&&Math.max(zz,ez)+R>=towerApi.C.z&&Math.min(zz,ez)-R<=towerApi.C.z;};
      const deckOn=buildDeck(legacyPairCoins);
      for (let i=0;i<legacyPairCoins.length;i++){
        const a=legacyPairCoins[i];
        for(let j=deckOn?nextOnDeck(i,i+1,legacyPairCoins.length):i+1;j<legacyPairCoins.length;j=deckOn?nextOnDeck(i,j+1,legacyPairCoins.length):j+1){const b=legacyPairCoins[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const min = a.r + b.r - 2.5, d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < min * min) {
            const d = Math.sqrt(d2), push = (min - d) / d * 0.5;
            if(upperTray.hasSupportedDetached(a)||upperTray.hasSupportedDetached(b)||upperTray.detachedHas(a)&&a.y-dy*push>upperTray.detachedBoundary(a)||upperTray.detachedHas(b)&&b.y+dy*push>upperTray.detachedBoundary(b)||upperTray.detachedHas(a)&&(a.x-dx*push<26+a.r||a.x-dx*push>334-a.r)||upperTray.detachedHas(b)&&(b.x+dx*push<26+b.r||b.x+dx*push>334-b.r)||ringPairs&&(ringMay(a,a.x-dx*push,a.y-dy*push)||ringMay(b,b.x+dx*push,b.y+dy*push))||pairConstraints&&(upperTray.towerMayBlock(a,a.x,a.y,a.x-dx*push,a.y-dy*push)||upperTray.towerMayBlock(b,b.x,b.y,b.x+dx*push,b.y+dy*push)||clearerMayBlock(a,a.x,a.y,a.x-dx*push,a.y-dy*push)||clearerMayBlock(b,b.x,b.y,b.x+dx*push,b.y+dy*push))){const ux=dx/d,uy=dy/d,ax=a.x,ay=a.y,bx=b.x,by=b.y;clipLowerShift(a,-dx*push,-dy*push);clipLowerShift(b,dx*push,dy*push);let missing=2*d*push-(-(a.x-ax)*ux-(a.y-ay)*uy+(b.x-bx)*ux+(b.y-by)*uy);if(missing>1e-8){const x=b.x,y=b.y;clipLowerShift(b,ux*missing,uy*missing);missing-=(b.x-x)*ux+(b.y-y)*uy;if(missing>1e-8)clipLowerShift(a,-ux*missing,-uy*missing);}}else{a.x -= dx * push; a.y -= dy * push;b.x += dx * push; b.y += dy * push;}
            if(deckOn){movedDeck(i,a);movedDeck(j,b);}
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
      for (const c of coins) {if(!upperTray.has(c)&&!upperHandoff.has(c))hatchLower(c,c.x,c.y,true);if(!upperTray.has(c)&&!upperHandoff.has(c)&&c.y<=(upperTray.detachedHas(c)?upperTray.detachedBoundary(c):292)){const q=upperTray.towerPointClip(c,c.x,c.y,c.x,c.y);if(q){c.x=q.x;c.y=q.y;}}rejectCheckerCorrection(c);}
      upperTray.verifySupportedDetached();if(!upperTray.legacyFailed()){towerPort.advanceDirectBlade(coins,activeSweepPlan);upperTray.transmitBladeContactMotor(legacyPairCoins,upperHandoff,activeSweepPlan);}
      if(upperTray.legacyFailed()){activeSweepPlan=null;medalPhysicsPaused=true;stopDrops();stopMedalSound();msg='盤面の安全確認のため投入を停止しました。街へ戻ってから再入店してください。';if(bodyEl)render();return false;}
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        if (!upperTray.has(c) && !upperTray.detachedHas(c) && c.y > 292) {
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
                celebrate('潮鋼  •  灯台点灯', '中央リフト準備   /   赤メダルは 10 枚分', '#75f5ff', 2);
                msg = '🗼 灯台の玉3個！中央リフトでメダルタワーを準備。';
                const towerPieces=[];for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
                  const piece = { x: 132 + col * 24 + row * 5, y: 196 + row * 17, vx: 0, vy: 0,
                    r: 12.5, kind: row === 1 && col === 1 ? 'red10' : 'medal', spin: 0 }; towerPieces.push(piece); upperTray.id(piece);
                }
                towerPort.reserve(towerPieces);cabinetCue('tower', 'jackpotFanfare');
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
      towerPort.commitClear(coins,activeSweepPlan);activeSweepPlan=null;towerPort.step(coins,dt);releaseDeferredPrizes();
      if (coins.length+towerPort.pendingCount()+deferredPrizes.length < 52) { // attendant tops up the back rows
        for (let i = 0; i < 12; i++) { const c = { x: 52 + i * 24 + rand(-3, 3), y: 140 + rand(-3, 3), vx: 0, vy: 0, r: rand(11, 12.5), kind: 'medal', spin: 0 }; putLegacyPrize(c); }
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
    const chipFaces = new Map();
    const chipFaceRadii = [3.2, 13, 22, 28, 34, 39];
    const chipEdges = chipFaceRadii.map(ry => Math.round(6.6 * Math.sqrt(1 - (ry / 40) ** 2) + 1.45));
    // A fixed cabinet light reflects across a spinning, individually worn medal.
    // Only the visual texture is selected from a read-only real owner ID.
    function visualMetalFinish(coin) {
      if (coin.visualFinish === 0 || coin.visualFinish === 1) return coin.visualFinish;
      const id = coin._liftId ?? upperTray.ownerId(coin);
      return Number.isSafeInteger(id) ? Math.imul(id ^ 0x9e3779b9, 0x85ebca6b) >>> 31 : 0;
    }
    // Limit render-only canvas memory; the draw-path remains one sprite per medal.
    const cacheMedalTile = (cache, key, tile, limit) => {
      if (cache.size >= limit) cache.delete(cache.keys().next().value);
      cache.set(key, tile);
    };
    function chipFace(material, facet, finish, angle) {
      const key = ((material * 2 + finish) * 8 + facet) * 6 + angle;
      if (chipFaces.has(key)) return chipFaces.get(key);
      const face = document.createElement('canvas');
      face.width = face.height = 80;
      const brush = face.getContext('2d');
      const layer = brush.createImageData(80, 80);
      const metal = [[175, 137, 79], [162, 175, 184], [154, 59, 40]][material];
      const tint = [[255, 235, 191], [231, 245, 255], [255, 204, 163]][material];
      const theta = Math.PI * facet / 4;
      const cx = Math.cos(theta), sx = Math.sin(theta);
      // The camera-facing axis stays fixed as the metal's hairline rotates.
      // Changing the actual face angle alone changes the reflected light incidence.
      const glancing = 1 - chipFaceRadii[angle] / 40;
      for (let v = 0; v < 80; v++) for (let u = 0; u < 80; u++) {
        const x = (u - 39.5) / 39.5, y = (v - 39.5) / 39.5;
        const radius = Math.hypot(x, y);
        if (radius > 1) continue;
        const strip = .866 * x + .5 * y;
        const broad = Math.exp(-((strip + .27 - .18 * glancing) ** 2) / (.115 + .07 * finish));
        const line = Math.exp(-((strip - .64 + .19 * glancing) ** 2) / (.045 + .04 * finish));
        const sweep = (.46 - .10 * finish + .08 * glancing) * broad +
          (.16 - .045 * finish) * line;
        // Turn local metal coordinates as an object moves, not the cabinet reflection.
        const localX = cx * x + sx * y, localY = -sx * x + cx * y;
        const ux = Math.round((localX + 1) * 39.5), uy = Math.round((localY + 1) * 39.5);
        const wear = (Math.imul(ux + 1 + finish * 3, 73417) ^ Math.imul(uy + 1, 113147)) & 31;
        const turned = Math.cos(radius * 151 + wear * .031) * (.014 + .009 * finish);
        const scratchLine = Math.abs(.53 * localX + .85 * localY + .18);
        const scratch = finish && Math.abs(.85 * localX - .53 * localY) < .55
          ? .027 * Math.exp(-((scratchLine - .013) ** 2) / .00018) -
            .033 * Math.exp(-(scratchLine ** 2) / .00012) : 0;
        const collar = radius > .94 ? -.15 : radius > .91 ? .19 :
          radius > .87 ? -.075 : radius > .835 ? .10 : 0;
        const ambient = .72 - y * .095 - .04 * finish + (wear - 15.5) * (.0012 + .0011 * finish) +
          turned + scratch + collar;
        const index = (v * 80 + u) * 4;
        for (let c = 0; c < 3; c++) layer.data[index + c] = metal[c] * ambient + tint[c] * sweep;
        layer.data[index + 3] = Math.min(255, (1 - radius) * 6200);
      }
      brush.putImageData(layer, 0, 0);
      // A nearly unmarked arcade medal: the shallow strike only catches glancing room light.
      // Keep the metal field, bead collar and milled edge as the dominant features.
      const dark = ['#62421988','#43576288','#692c2588'][material];
      const light = ['#fff4c486','#f4fcff9a','#ffceaa99'][material];
      brush.save();
      brush.translate(40, 40);
      brush.rotate(theta);
      const facing = Math.max(0, cx * .866 + sx * .5);
      const reliefOpacity = .025 + .095 * facing * facing;
      const stamp = (dx, dy, color) => {
        brush.save(); brush.translate(dx, dy);
        brush.globalAlpha = reliefOpacity;
        brush.strokeStyle = color; brush.lineWidth = .72; brush.lineCap = 'round';
        brush.beginPath(); brush.arc(0, 0, 23.7, 0, Math.PI * 2); brush.stroke();
        for (let j = -1; j <= 1; j++) {
          const y = j * 7;
          brush.beginPath(); brush.moveTo(-14, y);
          brush.bezierCurveTo(-7, y - 5.8, 1, y + 5.8, 14, y);
          brush.stroke();
        }
        brush.restore();
      };
      stamp(.28, .32, dark);
      stamp(-.24, -.28, light);
      // Fine collar punch marks read only where sprite scale permits; the outer metal rim stays clean.
      for (let j = 0; j < 32; j++) {
        const a = j * Math.PI / 16;
        brush.strokeStyle = j % 4 === 0 ? light : dark;
        brush.lineWidth = .85;
        brush.beginPath(); brush.moveTo(28.1 * Math.cos(a), 28.1 * Math.sin(a));
        brush.lineTo(30.0 * Math.cos(a), 30.0 * Math.sin(a)); brush.stroke();
      }
      brush.restore();
      cacheMedalTile(chipFaces, key, face, 48);
      return face;
    }
    const chipImage = (coin, facet, angle = 2, shadow = false) => {
      const material = coin.kind === 'red10' ? 2 : coin.silver ? 1 : 0;
      const finish = visualMetalFinish(coin);
      const key = (((angle * 8 + facet) * 3 + material) * 2 + Number(shadow)) * 2 + finish;
      if (chips.has(key)) return chips.get(key);
      const image = document.createElement('canvas');
      image.width = 96; image.height = 84;
      const pen = image.getContext('2d', { alpha: true });
      const [rim, bevel, floor] = [
        ['#cfa45d', '#fbe1a6', '#503918'],
        ['#aebcc6', '#f2fafc', '#384b59'],
        ['#ca7457', '#f5c5a4', '#4d2722']
      ][material];
      const rx = 40, ry = chipFaceRadii[angle];
      const edge = chipEdges[angle];
      const cy = 36 - edge * .5;
      pen.translate(48, cy);
      const oval = (y, scale, fill) => {
        pen.beginPath(); pen.ellipse(0, y, rx * scale, ry * scale, 0, 0, Math.PI * 2);
        pen.fillStyle = fill; pen.fill();
      };
      const steel = pen.createLinearGradient(-rx, -5, rx, 5);
      for (const [at, col] of [[0, floor],[.14, rim],[.32, bevel],[.47, rim],[.73, floor],[.88, rim],[1, floor]]) {
        steel.addColorStop(at, col);
      }
      if (shadow) {
        // A soft cast penumbra plus a narrow, close contact shadow; same original sprite footprint.
        pen.beginPath(); pen.ellipse(2.5, edge + 5.2, rx * .95, ry * .67, 0, 0, Math.PI * 2);
        pen.fillStyle = '#0a080638'; pen.fill();
        pen.beginPath(); pen.ellipse(.8, edge + 2.6, rx * .91, ry * .65, 0, 0, Math.PI * 2);
        pen.fillStyle = '#0a08064b'; pen.fill();
      }
      oval(edge, 1, floor);
      for (let height = edge; height >= 0; height--) oval(height, .997, steel);
      // Closely spaced milling on the exposed near edge; glints follow the material/facet.
      pen.lineWidth = .78;
      for (let i = 1; i < 48; i++) {
        const a = i * Math.PI / 48;
        const x = Math.cos(a) * (rx - .6), y = Math.sin(a) * ry;
        // The milling catches the fixed case light; worn edges scatter it more softly.
        const glint = (i % 7 < 2) && Math.cos(a) > -.52;
        pen.strokeStyle = glint ? (finish ? '#fff6df55' : '#fff6df79') : '#251b1678';
        pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x, y + edge * .91); pen.stroke();
      }
      oval(0, 1, bevel);
      oval(0, .974, floor);
      oval(0, .946, rim);
      pen.drawImage(chipFace(material, facet, finish, angle), -rx * .929, -ry * .929, rx * 1.858, ry * 1.858);
      cacheMedalTile(chips, key, image, 288);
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
      bgGrad(ctx, '#29141d', '#160e15');
      // One directional gradient in the original floor draw, not an extra overlay or extra pass.
      // Warm fixed case lighting glints along the same brushed steel and true projected floor.
      const bedLight = ctx.createLinearGradient(37, 80, 324, 236);
      bedLight.addColorStop(0, '#575044'); bedLight.addColorStop(.24, '#41403e');
      bedLight.addColorStop(.47, '#282a30'); bedLight.addColorStop(.70, '#4c4842');
      bedLight.addColorStop(1, '#25262b');
      deck(26, 334, 56, 292, bedLight);
      for (let y = 114; y < 292; y += 9) deck(26, 334, y, y + .43, '#eae1d010');
      for (const side of [1, -1]) {
        ctx.save(); ctx.translate(180, 0); ctx.scale(side, 1);
        stroke(115, 73, 168, 264, '#170910', 18);
        stroke(115, 73, 168, 264, gradient(73, 264, '#783039', '#3c101e', '#8b323a', '#3a111b'), 14);
        stroke(115, 73, 168, 264, gradient(73, 264, '#f1d7a3', '#a16b3c', '#78603b', '#e1bb73', '#75502b'), 11);
        stroke(110, 73, 163, 264, '#fff0bd', 1.1);
        stroke(117, 73, 170, 264, '#36201b', 1.6);
        for (let i = 0; i < 4; i++) {
          const x = 119 + i * 13, y = 86 + i * 47;
          disc(x, y, 2.4, '#442919');
          disc(x - .4, y - .55, 1.35, '#efe9da');
          stroke(x - .9, y + .4, x + .8, y - .7, '#655745', .65);
        }
        ctx.restore();
      }
      // Front cross-member tracks the existing collision edge exactly:
      // same old sinusoid, no approximation or independent moving layer.
      const front = 104 + Math.sin(pusherT * 2.4) * 17;
      const left = project(28, front), right = project(332, front);
      deck(28, 332, front, front + 17, gradient(left.y, left.y + 14, '#080f14ad', '#080f1400'));
      ctx.save(); ctx.translate(0, -9.6);
      deck(28, 332, 56, front, gradient(76, left.y, '#5b5e61', '#a8a8a4', '#e3ded1', '#9b9da0'));
      for (let i = 0; i < 4; i++) {
        const depth = front - 4 - i * 5;
        deck(30, 330, depth, depth + .51, i === 0 ? '#fff2ce99' : '#faf5e64d');
      }
      panel(left.x, left.y - 2, right.x - left.x, 9, 2, gradient(left.y - 2, left.y + 7,
        '#f9f3dc', '#c2b8a8', '#777a7e', '#3b3c40', '#24262a'));
      stroke(left.x + 2, left.y + .1, right.x - 2, left.y + .1, '#fff6df', .75);
      stroke(left.x + 2, left.y + 6, right.x - 2, left.y + 6, '#8a8176', .7);
      for (const x of [left.x + 11, right.x - 11]) {
        disc(x, left.y + 3.4, 2.6, '#3d3430'); disc(x - .4, left.y + 2.9, 1.65, '#e7e5d9');
        stroke(x - 1, left.y + 4.2, x + 1, left.y + 2.6, '#635d55', .8);
      }
      ctx.restore();
      // The physical .065-world bevel uses the same projection as its
      // actual collision plane, not a separate moving decorative strip.
      const bevelEnd=front+.065/upperTray.geometry.SZ,bl=project(28,bevelEnd),br=project(332,bevelEnd),topY=left.y-9.6,bottomY=bl.y-(.30-1.2*.065)*32;
      ctx.fillStyle=gradient(topY,bottomY,'#f4eedd','#b4aba1','#64696d');ctx.beginPath();ctx.moveTo(left.x,topY);ctx.lineTo(right.x,topY);ctx.lineTo(br.x,bottomY);ctx.lineTo(bl.x,bottomY);ctx.closePath();ctx.fill();
      stroke(left.x,topY,right.x,topY,'#fff2d6',.65);stroke(bl.x,bottomY,br.x,bottomY,'#4e4a48',.75);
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
      const hatchC=towerApi.C,cm=towerPort.guardMode(),towerPose=towerPort.inspect();
      // Local vertical projection follows the very same cabinet camera's
      // transverse and longitudinal scale. Real medal thickness is no
      // longer flattened to a fraction of a pixel on the tower.
      const towerDepth=187/236/towerApi.SZ, towerHeightScale=p=>Math.sqrt(Math.max(0,(p.scale/towerApi.SX)**2-towerDepth*towerDepth));
      const hatchPoint=(r,a,h=0)=>{const p=project(towerApi.oldX(hatchC.x+r*Math.cos(a)),towerApi.oldZ(hatchC.z+r*Math.sin(a)));return{x:p.x,y:p.y-h*towerHeightScale(p)};};
      const hatchShape=(r,h,start=0,end=Math.PI*2)=>{ctx.beginPath();for(let i=0;i<=48;i++){const a=start+(end-start)*i/48,p=hatchPoint(r,a,h);if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}if(end-start>6)ctx.closePath();};
      ctx.save();const hc=project(towerApi.oldX(hatchC.x),towerApi.oldZ(hatchC.z)),rimH=cm==='closed'?hatchC.height:0;
      hatchShape(hatchC.r+.006,0);ctx.fillStyle='#0a1218';ctx.fill();hatchShape(hatchC.r,0);ctx.fillStyle=gradient(hc.y-8,hc.y+9,'#ded3a5','#5d5b45','#bb9970','#40352b');ctx.fill();ctx.lineWidth=.8;ctx.strokeStyle='#f3e4bb';ctx.stroke();
      if(rimH>0){ctx.beginPath();for(let i=0;i<=24;i++){const a=Math.PI*i/24,p=hatchPoint(hatchC.r,a,rimH);if(!i)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}for(let i=24;i>=0;i--){const a=Math.PI*i/24,p=hatchPoint(hatchC.r,a,0);ctx.lineTo(p.x,p.y);}ctx.closePath();ctx.fillStyle=gradient(hc.y-rimH*towerHeightScale(hc),hc.y+12,'#a79362','#6e5a35','#d7b87b','#322a23');ctx.fill();ctx.strokeStyle='#423226';ctx.lineWidth=.7;ctx.stroke();}
      hatchShape(hatchC.r,rimH);ctx.fillStyle=gradient(hc.y-22,hc.y+8,'#f8e6a9','#b49a60','#776141','#f1dca1');ctx.fill();ctx.strokeStyle='#f6e5b0';ctx.lineWidth=1;ctx.stroke();
      hatchShape(hatchC.r-.011,rimH+.0005);ctx.fillStyle=gradient(hc.y-20,hc.y+10,'#09161e','#12252b','#354a48','#111a20');ctx.fill();ctx.lineWidth=1.2;ctx.strokeStyle='#433626';ctx.stroke();
      const yaw=towerPose.active?.states?.[0]?.yaw||0;for(let i=0;i<8;i++){const a=i*Math.PI/4+yaw,q=hatchPoint(hatchC.r-.006,a,rimH+.001);disc(q.x,q.y,1.12,'#41342a');disc(q.x-.21,q.y-.26,.55,'#e5c98f');}
      ctx.restore();
      // The clearing blade is painted from the exact world footprint and
      // committed vertical position. The old broad carriage occludes its
      // rear section; the exposed chrome edge lowers continuously into the
      // same deck surface when the central aperture is actually clear.
      const blade=towerPose.clearer;if(blade&&blade.front>=Math.max(blade.back,upperTray.geometry.front(pusherT))){const z0=Math.max(blade.back,upperTray.geometry.front(pusherT)),z1=blade.front,h=blade.height;
        const point=(x,z,y)=>{const p=project(towerApi.oldX(x),towerApi.oldZ(z));return{x:p.x,y:p.y-y*towerHeightScale(p)};};
        const a=point(-blade.half,z0,h),b=point(blade.half,z0,h),c=point(blade.half,z1,h),d=point(-blade.half,z1,h),e=point(blade.half,z1,0),f=point(-blade.half,z1,0);
        ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(c.x,c.y);ctx.lineTo(e.x,e.y);ctx.lineTo(f.x,f.y);ctx.closePath();ctx.fillStyle=gradient(Math.min(d.y,c.y),Math.max(e.y,f.y),'#ece0b6','#8b7353','#43372d');ctx.fill();ctx.strokeStyle='#473529';ctx.lineWidth=.7;ctx.stroke();
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();ctx.fillStyle=gradient(a.y,d.y,'#c0b997','#8d8164','#f0d396','#5e4a2b');ctx.fill();ctx.strokeStyle='#f4e5b2';ctx.lineWidth=.7;ctx.stroke();
      }
      const visibleLift=[];towerPort.poses((c,p)=>{if(p.y+upperTray.geometry.H>0)visibleLift.push({...c,x:towerApi.oldX(p.x),y:towerApi.oldZ(p.z),r:towerApi.R/towerApi.SX,spin:p.yaw,_liftId:p.id,_liftLevel:p.level,_liftWorld:[p.x,p.y,p.z],_liftView:{height:p.y-upperTray.geometry.H,angle:0,r:towerApi.R,tower:'lifting',visible:Math.min(1,(p.y+upperTray.geometry.H)/(2*upperTray.geometry.H))}});});
      // Actual supporting lower row paints before its crown, including
      // the phase where the next finite group rises beneath the first one.
      for(const c of visibleLift){let base=null,best=Infinity;for(const q of visibleLift){if(q._liftLevel!==c._liftLevel-1)continue;const d=Math.hypot(q._liftWorld[0]-c._liftWorld[0],q._liftWorld[2]-c._liftWorld[2]);if(d>=2*towerApi.R)continue;if(d<best||d===best&&(!base||q._liftId<base._liftId)){best=d;base=q;}}if(base)c._liftView.drawBaseId=base._liftId;}
      const sorted = [...coins,...visibleLift].sort((a,b)=>a.y-b.y||((a._liftView?.height||0)-(b._liftView?.height||0)));
      // Read-only real support order: a cap always paints over its actual
      // supporting same-ID medal. Existing lower ordering is unchanged.
      if (upperTray.count()||visibleLift.length) {
        const byId=new Map,seen=new Set,visiting=new Set,arr=[];
        for(const c of sorted){const id=c._liftId??upperTray.ownerId?.(c);if(id!==undefined)byId.set(id,c);}
        const visit=c=>{if(seen.has(c)||visiting.has(c))return;visiting.add(c);const v=c._liftView||upperTray.view(c);const base=byId.get(v?.drawBaseId??v?.supportId);if(base)visit(base);visiting.delete(c);seen.add(c);arr.push(c);};
        for(const c of sorted)visit(c);sorted.splice(0,sorted.length,...arr);
      }
      for (const c of sorted) {
        const p = project(c.x, c.y);
        const radius = c.r * p.scale;
        const upper = c._liftView||upperTray.view(c);
        const progress = upper ? 1 : !quiet && c.launched ? clamp((now - c.launched) / 165, 0, 1) : 1;
        const towerVertical=upper?.tower?towerHeightScale(p):32;
        const x = p.x, y = upper ? p.y - upper.height * towerVertical : 76 + (p.y - 76) * progress;
        const ball = ballPaint[c.kind];
        if (!ball) {
          const facet = quiet ? 0 : Math.round(c.spin * 4 / Math.PI) & 7;
          // Once landed, a disk's face is the very same projected footprint
          // that the deck solver uses. Prevent visually disconnected disks
          // when their true radii touch/overlap. Only the display is changed.
          const physicalAxis=upper?.edgeTheta,deckRy=physicalAxis!==undefined?upper.r*Math.abs(towerDepth*Math.cos(physicalAxis)+towerVertical*Math.sin(physicalAxis)):upper?upper.r/upperTray.geometry.SZ*187/236:c.r*187/236,edgeRy=physicalAxis!==undefined?upperTray.geometry.H*Math.abs(towerDepth*Math.sin(physicalAxis)-towerVertical*Math.cos(physicalAxis)):0;
          const restingAngle = deckRy / radius > .91 ? 5 : 4;
          let tilt, height, top;
          // The vast majority of medals have settled. Skip air-angle trig,
          // blend arithmetic and repeated edge geometry for those objects.
          if (progress === 1) {
            tilt = upper && !upper.tower && !quiet && upper.angle > 0 ? clamp(Math.round(restingAngle + upper.angle * 6), restingAngle, 5) : restingAngle;
            height = physicalAxis===undefined?84*deckRy/chipFaceRadii[tilt]:84*(deckRy+edgeRy)/(chipFaceRadii[tilt]+chipEdges[tilt]*.5);
            top = (36 + chipEdges[tilt] * .5) / 84 * height;
          } else {
            const settle = clamp((progress - .60) / .40, 0, 1);
            const airAngle = 2 * progress + (1 - progress) * (.5 + 3 * Math.abs(Math.cos(progress * 5)));
            tilt = Math.round(airAngle * (1 - settle) + restingAngle * settle);
            const ry = chipFaceRadii[tilt];
            height = radius * 2.05 * (1 - settle) + 84 * deckRy / ry * settle;
            top = radius * .90 * (1 - settle) + (36 + chipEdges[tilt] * .5) / 84 * height * settle;
          }
          const touch = !quiet && progress === 1 && upper?.edgeTheta===undefined && !c._liftView && !towerPort.priorHas(c) && medalRock.get(c);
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
          } else if(c._liftView){
            // The fraction is the actual finite thickness above y=0, not
            // a free animation timer or fake extra medal.
            ctx.save();ctx.beginPath();ctx.rect(x-radius*1.25,y-top,radius*2.5,height-(chipEdges[tilt]*height/84)*(1-c._liftView.visible));ctx.clip();ctx.drawImage(chipImage(c,facet,tilt,true),x-radius*1.20,y-top,radius*2.40,height);ctx.restore();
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
        type(scene.detail.startsWith('中央リフト準備')&&!towerPort.pendingCount()?'タワー形成済   /   赤メダルは 10 枚分':scene.detail, 180, 43, 11, pale, 152);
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
    const drawSmart = (() => {
      // Presentation only: the 56 native pin centres, seven native score ranges,
      // return tokens and ball positions all come from the existing round.
      // Paint the cabinet once per visit; never sample game RNG or mutate a round.
      const density = 2, R = 8.5, gap = 44.6;
      let plate = null, silver = null, brass = null;
      const gradient = (g,x,y,x2,y2,stops) => {
        const v=g.createLinearGradient(x,y,x2,y2);
        stops.forEach(([at,c])=>v.addColorStop(at,c));return v;
      };
      const panel = (g,x,y,w,h,r,color,edge) => {
        g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();
        if(edge){g.strokeStyle=edge;g.lineWidth=.7;g.stroke();}
      };
      const ellipse = (g,x,y,rx,ry,color) => {
        g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=color;g.fill();
      };
      const line = (g,x,y,u,v,ink,width=1) => {
        g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=ink;g.lineWidth=width;g.stroke();
      };
      const type = (g,t,x,y,size,ink,weight=700,family='sans-serif') => {
        g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
        g.font=weight+' '+size+'px '+(family==='serif'?'"Noto Serif CJK JP", "Yu Mincho", serif':'"Noto Sans CJK JP", "Yu Gothic", sans-serif');g.fillText(t,x,y);
      };
      const canvas = (w,h) => {
        const b=document.createElement('canvas');b.width=w*density;b.height=h*density;
        const g=b.getContext('2d');g.scale(density,density);return [b,g];
      };
      const frame = (g,x,y,w,h,r) => panel(g,x,y,w,h,r,gradient(g,x,y,x+w,y+h,[
        [0,'#754222'],[.13,'#d5a968'],[.25,'#fff0b4'],[.36,'#946032'],[.59,'#dbb277'],[.81,'#674323'],[1,'#d3b37e']
      ]),'#f2d5a2');
      const pin = (g,p) => {
        const {x,y}=p,r=4.4;
        ellipse(g,x+1.4,y+2.6,r*1.22,r*.94,'#37241467');
        ellipse(g,x,y+1.65,r,r*.95,'#6b4424');
        ellipse(g,x,y,r,r,gradient(g,x-r,y-r,x+r,y+r,[
          [0,'#ffedac'],[.22,'#a87737'],[.40,'#fbdd97'],[.54,'#865d31'],[.77,'#cc9d56'],[1,'#634020']
        ]));
        ellipse(g,x-.43,y-.53,r*.73,r*.76,gradient(g,x-r,y-r,x+r,y+r,[
          [0,'#9f723c'],[.31,'#fff0b0'],[.64,'#c8974d'],[1,'#966035']
        ]));
        ellipse(g,x-1.25,y-1.5,1.1,.55,'#fff4cb');
      };
      const screw=(g,x,y)=>{
        ellipse(g,x+.7,y+1,3.3,3.4,'#351e15');
        ellipse(g,x,y,3.2,3.2,gradient(g,x-3,y-3,x+3,y+3,[[0,'#f9f1d0'],[.42,'#a78c69'],[1,'#5a4630']]));
        line(g,x-1.5,y+.9,x+1.4,y-.9,'#514535',.8);
      };
      function makePlate(){
        const [image,g]=canvas(W,H);
        g.fillStyle=gradient(g,0,0,W,H,[[0,'#321c17'],[.46,'#783e29'],[1,'#241713']]);g.fillRect(0,0,W,H);
        panel(g,3,2,354,296,13,'#241a14','#91643d');frame(g,5,4,350,292,11);
        panel(g,10,9,340,282,8,gradient(g,10,9,350,290,[[0,'#692b22'],[.34,'#3b2923'],[.65,'#6c3a2a'],[1,'#2a1b19']]),'#69472d');
        // Lacquered wood playfield seen through glass, with fine grain.
        panel(g,15,51,330,228,5,gradient(g,8,49,337,279,[[0,'#b28051'],[.25,'#e5bc81'],[.51,'#f1d297'],[.79,'#c69357'],[1,'#956034']]),'#edcf96');
        g.save();g.beginPath();g.rect(16,53,328,224);g.clip();
        for(let i=0;i<137;i++){
          const y=53+i*1.7,phase=i*.49;
          g.beginPath();g.moveTo(16,y);
          g.bezierCurveTo(100,y+Math.sin(phase)*2.7,244,y+Math.sin(phase+2)*1.9,344,y+Math.sin(phase)*.8);
          g.strokeStyle=i%5===0?'#fff6d241':'#7846211c';g.lineWidth=i%5===0?.48:.36;g.stroke();
        }
        // Thin printed decorations below the lacquer, away from play markings.
        g.globalAlpha=.25;
        for(const dir of [-1,1]){
          const x=180+dir*145;
          for(let i=0;i<3;i++){g.beginPath();g.ellipse(x,188,10+i*4,25+i*7,0,-1.2,1.4);g.strokeStyle='#71492a';g.lineWidth=.6;g.stroke();}
        }
        g.restore();
        // Rail edges stay outside the native centre limits 24..336.
        for(const x of [16,340]){
          panel(g,x-2,54,6,220,2,gradient(g,x-2,0,x+4,0,[[0,'#573a28'],[.38,'#fdedc1'],[.57,'#a48351'],[1,'#65513a']]));
          line(g,x,56,x,267,'#f6dfad',.55);
        }
        // Top is a real score-token counter, not a second ball path.
        panel(g,14,8,332,45,7,'#27332d','#d6a36b');
        frame(g,17,11,326,16,4);
        panel(g,20,12,320,14,3,'#263b34','#a87d50');
        type(g,'尾 道 温 泉   /   玉 あ そ び',180,19,11.5,'#f8e9bd',800,'serif');
        panel(g,19,28,322,24,4,gradient(g,0,28,0,52,[[0,'#071c1e'],[.31,'#243d37'],[1,'#0f1c1a']]),'#c8a66f');
        line(g,22,50,338,50,'#9e8050',1);
        // All actual pins: identical centres and visible 4.4px radius.
        for(const p of sbPins)pin(g,p);
        // Bottom collection mouth geometry matches floor((x-24)/44.6).
        panel(g,19,255,322,25,5,gradient(g,0,255,0,280,[[0,'#986238'],[.14,'#e1b67e'],[.33,'#30251b'],[1,'#140f10']]),'#f0d29c');
        sbPockets.forEach((value,i)=>{
          const left=24+i*gap,right=Math.min(336.2,left+gap),mid=(left+right)/2;
          const w=right-left;
          panel(g,left+1,257,w-2,21,3,value===100?'#6e2c23':'#15413a','#b98c56');
          panel(g,left+3,258,w-6,11,2,gradient(g,0,258,0,270,[[0,'#0d1716'],[.37,'#18231e'],[1,'#775632']]));
          line(g,left+4,259,right-4,259,'#f5dab0',.7);
          if(i>0)line(g,left,257,left,278,'#e2bc80',.75);
          type(g,String(value),mid,273.5,12.5,'#ffe9bc',900);
        });
        panel(g,13,281,334,11,3,'#2a3027','#ac8353');
        for(const x of [15,345])for(const y of [13,286])screw(g,x,y);
        // Reflections run in the glass margin, not over the pin field or labels.
        line(g,17,58,17,251,'#fff9e55c',.7);
        line(g,343,57,343,251,'#fff9e540',.7);
        return image;
      }
      function makeSilver(){
        // Small raster sprite of a spherical polished steel ball with reflected
        // ceiling strips and dark equator; moves only with the real native ball.
        const size=24,[image,g]=canvas(size,size),x=12,y=12,r=R;
        const v=g.createRadialGradient(x-r*.34,y-r*.4,.35,x+.3,y+.6,r);
        [[0,'#fff'],[.21,'#e7f5fa'],[.43,'#9eb2b9'],[.64,'#385460'],[.84,'#b2b7b3'],[.96,'#e7e1c6'],[1,'#30383a']].forEach(([at,c])=>v.addColorStop(at,c));
        ellipse(g,x,y,r,r,v);g.save();g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.clip();
        ellipse(g,x+r*.2,y+r*.52,r*.92,r*.27,'#ffedcb64');
        ellipse(g,x-r*.19,y-r*.50,r*.45,r*.19,'#fbffffca');
        ellipse(g,x+r*.34,y-r*.25,r*.19,r*.09,'#f4ffffbb');
        g.restore();
        g.beginPath();g.arc(x,y,r-.2,0,Math.PI*2);g.strokeStyle='#18262966';g.lineWidth=.42;g.stroke();
        return image;
      }
      function makeBrass(){
        const [image,g]=canvas(14,14),x=7,y=7;
        ellipse(g,x,y+.64,4.9,3.8,'#5e421f');
        ellipse(g,x,y,4.9,3.8,gradient(g,2,3,12,10,[[0,'#805521'],[.28,'#fff0b2'],[.52,'#af8040'],[.77,'#e9c581'],[1,'#54391e']]));
        ellipse(g,x,y,4.0,2.9,'#c59a5c');
        ellipse(g,x,y-.18,3.7,2.5,gradient(g,4,4,10,9,[[0,'#97703d'],[.46,'#f4d7a0'],[1,'#946a31']]));
        return image;
      }
      return ctx => {
        if(!plate){plate=makePlate();silver=makeSilver();brass=makeBrass();}
        ctx.save();
        ctx.drawImage(plate,0,0,W,H);
        ctx.save();ctx.beginPath();ctx.rect(20,28,320,24);ctx.clip();
        for(const t of sbTray)if(t.delay<=0||t.done){
          ellipse(ctx,t.x+1,t.y+1,5,3.2,'#05090961');
          ctx.drawImage(brass,t.x-7,t.y-7,14,14);
        }
        ctx.restore();
        line(ctx,22,29,338,29,'#ffe8b43b',1);
        const quiet=quietCabinet();
        sbPockets.forEach((value,i)=>{
          const remaining=sbGate[i],x=46+i*gap;
          if(remaining>0){
            const left=24+i*gap,right=Math.min(336.2,left+gap),w=right-left;
            panel(ctx,left+2,258,w-4,19,3,gradient(ctx,0,258,0,277,[[0,'#ad7035'],[.34,'#f6cf7c'],[1,'#986025']]),'#ffedb8');
            type(ctx,String(value),(left+right)/2,272.5,12.5,'#37291f',900);
          }
          for(const sign of [-1,1]){
            // Preserve precisely the native gate pivots, angle and quiet mode.
            ctx.save();ctx.translate(x+sign*18,257);
            ctx.rotate(sign*(remaining>0 && !quiet ? .68*Math.sin(remaining/.42*Math.PI) : -.32));
            panel(ctx,-2,-12,4,14,1.8,'#79502b','#b58b52');
            panel(ctx,-1,-12,2,11,1,'#f9de9c');
            ctx.restore();
          }
        });
        type(ctx,'残り '+sbLeft+'球   '+sbScore+'点   '+(sbActive?'獲得予定 ':'獲得 ')+sbTray.length+'枚',180,286.8,9.8,'#ffedc2',800);
        for(const b of sbBalls){
          ellipse(ctx,b.x+1.6,b.y+2.0,R*1.02,R*.83,'#38291c50');
          ctx.drawImage(silver,b.x-12,b.y-12,24,24);
        }
        ctx.restore();
      };
    })();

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
    const hasPaidSmart=core.mode==='free'&&!!core.startSmartPhysical;
    let trialView = null, priorTrialTab = 'medal', priorTrialScroll = 0, trialOpener = null, trialEpoch = 0;
    const TABS = [
      ['medal', '🪙 メダル'], ['smart', '🎯 スマート'], ['rhythm', '🎵 音ゲー'],
      ['peak', '噴火峰'], ['crane', '🧸 クレーン'], ['air', '🏒 ホッケー']
    ];
    // Keep the canvas, selected button and live region mounted for the whole visit.
    const messages = {
      medal: msg, smart: '旧式得点台：強さを調整して10球を発射。合計12点ごとにメダル1枚。',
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
        <div id="gcMachinePicker" data-shiogane-legacy role="group" aria-label="ゲーム選択">
          <style>
            #gcMachinePicker{box-sizing:border-box;color:#f4efe1;min-width:0;text-align:left}
            #gcMachinePicker *{box-sizing:border-box}
            #gcMachinePicker .gcShelfTop{display:flex;align-items:baseline;justify-content:space-between;gap:6px;flex-wrap:wrap;margin:0 0 5px;font-weight:700}
            #gcMachinePicker .gcShelfTop b{font-size:14px;color:#fff1cb}
            #gcMachinePicker .gcShelfTop span{font-size:11px;color:#d2c5af}
            #gcMachinePicker .gcShelf{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
            #gcMachinePicker .gcTabBtn{display:grid;position:relative;align-content:start;min-width:0;min-height:44px;padding:0 0 4px;gap:0;border:1px solid #806c53;border-radius:6px;overflow:hidden;background:#182027;color:#f4efe1;text-align:left;font:inherit;line-height:1.2;box-shadow:none;text-shadow:none;touch-action:manipulation}
            #gcMachinePicker .gcTabBtn[aria-pressed=true]{border-color:#f4c273;background:#302820;box-shadow:inset 0 0 0 1px #f4c273}
            #gcMachinePicker .gcTabBtn[aria-pressed=true]::after{content:"選択中";position:absolute;top:1px;right:1px;border-radius:0 3px 0 3px;background:#ffe3a2;color:#2a1b0e;font-size:10px;font-weight:700;padding:1px 3px}
            #gcMachinePicker .gcTabBtn:focus-visible{outline:3px solid #7de2f1;outline-offset:1px;z-index:1}
            #gcMachinePicker .gcArt{display:block;width:100%;height:clamp(25px,7vw,38px);object-fit:cover;background:#292c2c;border-bottom:1px solid #806c53}
            #gcMachinePicker .gcName,#gcMachinePicker .gcFare,#gcMachinePicker .gcHow{display:block;min-width:0;padding:0 4px;overflow-wrap:anywhere;white-space:normal}
            #gcMachinePicker .gcName{margin:3px 0 0;font-size:13px;font-weight:750;letter-spacing:.015em}
            #gcMachinePicker .gcFare{margin-top:2px;color:#ffe0a1;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}
            #gcMachinePicker .gcHow{margin-top:1px;color:#e1dfd8;font-size:11px;font-weight:500}
          </style>
          <div class="gcShelfTop"><b>筐体を選ぶ</b><span>選ぶだけなら消費なし</span></div>
          <div class="gcShelf">${(()=>{const plaques={"medal":["潮鋼","1枚／投入","狙いを決めて投入","data:image/webp;base64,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"],"smart":["玉あそび","20枚／10球","強さを決めて弾く","data:image/webp;base64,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"],"rhythm":["DOPA BEAT","20枚／32秒","判定線でタップ","data:image/webp;base64,UklGRn4FAABXRUJQVlA4IHIFAACwJQCdASrcAFgAPnk2lkikoqKhKlHLOJAPCWUAzpXwfRekD/iTFVvMH+MyTvzp6Zeg/4q2N3+m8ovsz9B9q3ewOHfzSbT+TD6m9GgSbQn5mrfUmTtsA52JF21ihA9QrR3lpycHWHjOmxmL+b1S7uEGl1TmTEMmIaKuNvHAjkpJS/8vns80u9pyZg5AYW+YtDUZ+dsLR15nMdldodt1mrOLvJIz28GzXoa1YX2yAJ6TBpp1yrCAAHvtDwLf1lwL/rtg+t7Msezl6JKuRe/HKVX8LuS/3MkwQvQ02hDOMQ8u17TOXEfkXKqVneFaKM7SqxZ9H5Z3kfNIxd35rnlLinY1BYngMn/qOjsG3c+jUYB/SCWXDfDtdSwJ5+tBfrskOAnnatP3LByTiBkN7SsQvUmgl6VKZ5EAAP72amvgh8YY+/yOwhuyx/GE1Xvw3whSNiCklgOf4qbjyY/H94g4O1p+JZnOlvyukJYdWUtthPYNqGYP8XTTHehY909PCetbp77OHaayc/CyjGvq6obKRef8rEdcs2Dyrh3sZTumAqmOPs8y1ZIPJ1pPsdp26mutBpnkSZGVJaV8wI6Np3dwqlz5n0U0XkStkSCaT0g1U2NzcCMaOzXo9uuFAT7e+MlPpPCsEjlskHWE7Z+EO1Nhx4Wem4zIApDQvLRpqUYEXu80aCMgTbGjU9KOtjxM41rb4we66l0Iq59YNiOqrUmBiPSv7oK4qzpx2aZbqvpB5zaIs8/U8iE5XQX5wzod8tkErAiOaSrtWkJHuwrI33P/9VScB5ryh8tM6cs/XOs1JWSSnaEcB+JjUo1JFktIwzMNHLgzxNB1d2j9aaTdT38NB1D4RSBct3dXAnP366vCYhRLsK0JbZ5zhMJpo3P5jmEdvb3b9P+fUCN7lSlRP4V260jMMRECaipJnNBXPUS1VeR2IDiPjfg9YydVK9zuddQcHS+nBpguZHSzi4QUD7puJ/sczsTN2a3AjGv8PoJTTRk4sNQxI3mGb5Sl+y7p62kEmoT3WwiTSOiBFfKZ6XWyMnuVLP35oc0YWfhsNPOcPoh17h6sJLx4/opyItSq8+xS0OHlKzBAgt5cglJ6h1moeoX3QLN4XzfetBPaasfj5sIM6srkuzVKIO4rrnSL/b/kdcHC9+fNfTSFADIxvXcvocUVRgJlJToWGPQ2X3ezdE6awi6985/69TEf1k31h4v65x9o+YpcNyJmXGfRdCRmvvJmasaAEo+vmmvKmvt8GQks6kBCHNRIeCL1K/6HiArthbrZvIfGuOsYk1fTM5DRwB9oFRCRfQbJ3kjn378Tmz1fBiFysG/I3u8nNJk05kSaXQwD+46cAJZkNmRczwDdWW4/SMKGYh4fcc0u+2vw3Z5hTaSuLu/BqK1AbpFZftHFQhWyZgDszgEY7cNjfFx/JjZbnDkY7zwaXvjbVoLdh2t6Vvy3c7rsSjfRYg+Odt/xef+PIDQJCx/quNUTfoaQNXeHbOIUVwyI/Zqfbhw+LVYoyx32jJG+86MzKp4uxZceejW8koxKcufx2qCTfaEoO/5Z66pucTQz22oPs6sam78kpOiGhu2PrZwgE2iqbucKlm/Mo/yfcncTBANjTXNJZTYvTlDf7ObUz8GpE/SwaDJwj4AmiEHmchgV7J9KvHG83w6XP5cNW1v3Ryot+hH0wm2kCxV9H28O70r3ZjHIj/5SIMB7sp+pTXQUk+kVgE+XPwzTXaowzCJNmSezY6MF79bCxXMG6DVWwdP+6/J6neoUSFK774B1HnzL3uU7HJilSf/K68AvMnlgDpOIlKOZdBnOsLW93IcJTM18K/0SljFEPN2hMlY4ozhqZGxYjBsm5AAAAA=="],"peak":["噴火峰","1〜20枚／発","金の穴を狙う","data:image/webp;base64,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"],"crane":["クレーン","15枚／回","左右で爪を合わす","data:image/webp;base64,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"],"air":["ホッケー","20枚／対戦","赤いパドルを動かす","data:image/webp;base64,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"]};return TABS.map(([id,label])=>{
            const row=plaques[id];
            if(!row)return `<button type="button" class="mg-btn ${tab===id?'gold':'dark'} gcTabBtn" data-tab="${id}" aria-pressed="${tab===id}">${label}</button>`;
            const [title,fee,hint,image]=row;
            return `<button type="button" class="mg-btn ${tab===id?'gold':'dark'} gcTabBtn" data-tab="${id}" aria-pressed="${tab===id}" aria-label="${label}・${title}、${fee}、${hint}"><img alt="" aria-hidden="true" class="gcArt" width="220" height="88" src="${image}"><span class="gcName">${title}</span><span class="gcFare">${fee}</span><span class="gcHow">${hint}</span></button>`;
          }).join('')})()}</div>
        </div>
        <div id="gcTrialStrip" data-shiogane-legacy style="display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px">
          ${hasTrial ? '<button type="button" class="mg-btn dark" id="gcShioganeTrial" aria-controls="shioganeTrialHost">潮鋼タワー（お試し）</button>' : ''}
          ${hasPaidSmart ? '<button type="button" class="mg-btn gold" id="gcSmartPaid" style="display:none;min-height:48px">瀬戸の鈴・正式20枚 / 10球</button>' : ''}
          <button type="button" class="mg-btn" id="gcPinOpen" aria-controls="shioganeTrialHost">港灯ピンボール</button>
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
      on('#gcPinOpen', () => openTrial('pin'));
      on('#gcSmartTrial', () => openTrial('bell'));
      on('#gcSmartPaid', () => openTrial('bell-paid'));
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
      if(running?.paidView)rpg.setSubViewReturn?.(null);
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
      const pin = cabinet === 'pin';
      const paidBell=cabinet==='bell-paid',bell=cabinet==='bell'||paidBell,crane=cabinet==='crane';
      if(paidBell&&!hasPaidSmart)return;
      if (closed || tab === trialTab) return;
      if (pin ? tab !== 'medal' : bell ? tab !== 'smart' : crane ? tab !== 'crane' || !hasCraneTrial || !craneTrialApi.ready()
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
      trialOpener = bodyEl.querySelector(pin ? '#gcPinOpen' : paidBell?'#gcSmartPaid':bell ? '#gcSmartTrial' : crane ? '#gcCranePhysicsPractice' : '#gcShioganeTrial');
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
        if (pin) {
          view = window.HarborPin.mount(bodyEl.querySelector('#shioganeTrialHost'), { onBack, quiet: quietCabinet, sfx: core.sfx });
        } else if (bell) {
          view = mountBell(bodyEl.querySelector('#shioganeTrialHost'), { onBack, quiet: quietCabinet, sfx:core.sfx, paid:paidBell?core:null, onStarted:()=>{played=true;} });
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
      if(view?.paidView)rpg.setSubViewReturn?.(()=>view.requestExit(),'← 集計して台選び');
      if (!trialView) {
        finishTrial();
        rpg.showToast?.('試遊台を開けませんでした。');
      }
    }
    function mountControls() {
      const smart = tab === 'smart', crane = tab === 'crane' && hasCraneTrial;
      bodyEl.querySelector('#gcPinOpen').hidden = tab !== 'medal';
      bodyEl.querySelector('#gcSmartTrial').style.display = smart ? 'block' : 'none';
      const paidEntry=bodyEl.querySelector('#gcSmartPaid');if(paidEntry){paidEntry.style.display=smart?'block':'none';paidEntry.disabled=!core.smartPhysicalStatus().available||sbActive;}
      const craneEntry = bodyEl.querySelector('#gcCranePhysicsPractice');
      if (craneEntry) craneEntry.style.display = crane ? 'block' : 'none';
      bodyEl.querySelector('#gcTrialStrip').hidden = tab !== 'medal' && !hasTrial && !smart && !crane;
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
            <button class="mg-btn gold" id="gcSbStart">旧式得点台 10球 (-20)</button>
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
      // One deliberate primary press/release owns the shot even if the
      // scrollable UI moves under the finger. Do not count its compat click.
      const launchButton = bodyEl.querySelector('#gcSbLaunch');
      let launchPress = null, springPullActive = false;
      const launchReady = () => !closed && tab === 'smart' && sbActive && sbLeft > 0 &&
        launchButton && !launchButton.disabled;
      if (launchButton) {
        const wander = e => launchPress && Math.hypot(e.clientX-launchPress.x,e.clientY-launchPress.y)>12;
        const dropPress = e => {
          if (launchPress?.id !== e.pointerId) return;
          launchPress = null;
        };
        launchButton.addEventListener('pointerdown', e => {
          if (!e.isPrimary || e.button !== 0 || launchPress || springPullActive || !launchReady()) return;
          launchButton.setPointerCapture(e.pointerId);
          launchPress = { id:e.pointerId, x:e.clientX, y:e.clientY, moved:false };
        });
        launchButton.addEventListener('pointermove', e => {
          if (launchPress?.id === e.pointerId && wander(e)) launchPress.moved = true;
        });
        launchButton.addEventListener('pointerup', e => {
          if (launchPress?.id !== e.pointerId) return;
          const fire = e.isPrimary && e.button === 0 && !launchPress.moved &&
            !wander(e) && !springPullActive && launchReady();
          launchPress = null;
          if (fire) launchSmart();
        });
        launchButton.addEventListener('pointercancel', dropPress);
        launchButton.addEventListener('lostpointercapture', dropPress);
        launchButton.addEventListener('click', e => {
          // A zero-detail non-pointer click is keyboard/assistive activation.
          // Touch/pen/mouse compat clicks, including touch-origin detail zero,
          // cannot be a second launch after the pointerup.
          if (e.detail !== 0 || e.pointerType || e.sourceCapabilities?.firesTouchEvents ||
              launchPress || springPullActive || !launchReady()) return;
          launchSmart();
        });
      }
      const spring = bodyEl.querySelector('#gcSpring');
      if (spring) {
        let pull = null;
        const reset = () => {
          spring.firstElementChild.style.transform = '';
          pull = null; springPullActive = false;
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
          if (closed || tab !== 'smart' || !sbActive || !sbLeft || pull || launchPress || !e.isPrimary || e.button !== 0) return;
          spring.setPointerCapture(e.pointerId);
          pull = { id: e.pointerId, x: e.clientX, before: power.value }; springPullActive = true;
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
    function medalStatusText(){if(tab!=='medal'||medalPhysicsPaused)return msg;const parts=[];if(towerPort.pendingCount())parts.push('タワー準備中 '+towerPort.pendingCount()+'枚');if(deferredPrizes.length)parts.push('賞品搬送待ち '+deferredPrizes.length+'個');return parts.length?parts.join(' ・ '):msg==='🗼 灯台の玉3個！中央リフトでメダルタワーを準備。'?'🗼 タワーが盤面に登場！崩して落とせ！':msg;}
    function render() {
      renderMedalCount();
      bodyEl.querySelector('#gcWallet').textContent = '財布 ¥' + core.getSave().walletYen.toLocaleString();
      const status = bodyEl.querySelector('#gcMsg');
      const notice=medalStatusText();if(status.textContent!==notice)status.textContent=notice;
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
        const official=bodyEl.querySelector('#gcSmartPaid');if(official)official.disabled=sbActive||!core.smartPhysicalStatus().available;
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
      if(core.hasActiveSmartPhysical?.()){tab='smart';msg=messages.smart;played=true;}
      mountControls();
      if(core.hasActiveSmartPhysical?.())openTrial('bell-paid');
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
          const notice=medalStatusText();if(m&&m.textContent!==notice)m.textContent=notice;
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
  const {bellDeck,bellTrayView,createBellSession}=window.__JUN_SMART_PHYSICAL_V1;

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
    const tray=[[245,382],[263,374],[272,358],[280,343],[297,334]];
    const trayFloor=[[73,363],[252,363],[265,374],[254,401],[73,401],[66,382]];
    path(trayFloor,'#ad7947');
    path([[76,365],[250,365],[262,374],[251,399],[76,399],[69,382]],
      grad(0,334,0,375,'#3e3328','#172827','#18201f','#4c3220'));
    path([[76,366],[250,366],[261,375]],'#f3cc83',1.2);
    path([[76,399],[251,399],[261,375]],'#765032',1.2);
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
    // Physical return acknowledgement: computed only from the solver's received balls.
    // The tray representation has its own real inventory IDs, but cannot change payout or audio.
    let seenSession = null, lastReceived = 0, returnAt = -Infinity;
    const exit = pt(...d.returnRail[d.returnRail.length-1], 0);
    const returnBezel = grad(exit.x-9,exit.y-9,exit.x+9,exit.y+9,
      '#624324','#ffe5a3','#a06d39','#5a381e');
    function drawPayout(s, quiet, session) {
      const received = s.won - s.pending;
      if (seenSession !== session || received < lastReceived) {
        seenSession = session; lastReceived = received; returnAt = -Infinity;
      } else if (received > lastReceived) {
        // Bezel confirms an actual arrival at the tray, never a scheduled ball.
        lastReceived = received; returnAt = s.ticks;
      }
      const arrived = s.ticks - returnAt < (quiet ? 72 : 48);
      const sending = s.pending > 0;
      g.save();
      // A real return-rail endpoint surrounds the existing exit. Paint a ring, not another ball.
      g.beginPath(); g.ellipse(exit.x,exit.y,9.7,6.9,0,0,Math.PI*2);
      g.strokeStyle=returnBezel; g.lineWidth=3; g.stroke();
      if (sending || arrived) {
        g.beginPath(); g.ellipse(exit.x,exit.y,9.7,6.9,0,0,Math.PI*2);
        g.strokeStyle=arrived?'#d2fff0':'#ffcc6c'; g.lineWidth=1.7; g.stroke();
      }
      // A brass-framed counter on the cabinet's lower apron, below the actual balls/rail.
      // High contrast for the small mobile glass; fixed layout even when a payout begins.
      g.beginPath();g.roundRect(62,376,217,22,4);
      g.fillStyle='#231b14';g.fill();g.strokeStyle='#b68c4f';g.lineWidth=1.3;g.stroke();
      g.beginPath();g.roundRect(66,379,209,16,2);
      g.fillStyle=arrived?'#163e35':'#142823';g.fill();
      g.fillStyle=arrived?'#bbffdd':sending?'#ffde8c':'#dbd3b5';
      g.beginPath();g.arc(76,387,3.4,0,Math.PI*2);g.fill();
      g.font='800 12px system-ui';g.textBaseline='middle';g.textAlign='left';
      g.fillText('払出待ち',84,387);
      g.font='900 17px system-ui';g.textAlign='right';
      g.fillStyle=sending?'#ffe5a4':'#e4ddc5';g.fillText(String(s.pending),158,387,29);
      g.fillStyle='#bfa46d';g.fillRect(166,381,1,12);
      g.font='800 12px system-ui';g.textAlign='left';g.fillStyle='#dbd3b5';g.fillText('受取累計',173,387);
      g.font='900 17px system-ui';g.textAlign='right';g.fillStyle=arrived?'#c5ffdf':'#f7e5ae';
      g.fillText(String(received),269,387,43);
      g.restore();
    }
    return (s,quiet,session=s) => {
      g.drawImage(plate,0,0,W,H);
      if (s.mode==='free') drawLamps(bellLampMask(s));
      // The same physical capture that rings the bell lights the struck pocket.
      // Quiet mode keeps a brief steady rim instead of a travelling highlight.
      s.pulse.forEach((at,index)=>{
        const age=s.ticks-at, span=quiet?72:112;
        if (age<0 || age>=span) return;
        const hole=d.wells[index], p=pt(hole.x,hole.y), r=17.9*p.k;
        g.save();
        g.globalAlpha=quiet?1:Math.max(.2,1-age/span);
        g.beginPath();g.ellipse(p.x,p.y,r,r*.89,0,0,Math.PI*2);
        g.lineWidth=2.7*p.k;g.strokeStyle='#ffdc78';g.stroke();
        g.beginPath();g.ellipse(p.x,p.y,r-1.5*p.k,(r-1.5*p.k)*.89,0,0,Math.PI*2);
        g.lineWidth=1.2*p.k;g.strokeStyle='#fff4cb';g.stroke();
        g.restore();
      });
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
      drawPayout(s,quiet,session);
      const stored=bellTrayView(s);
      g.save();
      path(trayFloor,'#0000');g.clip();
      for(const b of stored.balls.slice().sort((a,b)=>a.y-b.y||a.id-b.id)) globe(b.x,b.y,b.spin,.77);
      g.restore();
      // The right lip leads to covered inventory. The label is the exact hidden count.
      g.save();g.beginPath();g.roundRect(5,376,53,22,4);g.fillStyle='#231b14';g.fill();
      g.strokeStyle='#b68c4f';g.lineWidth=1.1;g.stroke();
      g.fillStyle='#e7d7b1';g.font='700 9px system-ui';g.textAlign='left';g.textBaseline='middle';
      g.fillText('庫内',10,387);g.textAlign='right';g.font='900 15px system-ui';
      g.fillText(String(stored.covered),53,387,28);g.restore();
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

  function mountBell(host, { onBack, quiet, sfx, paid=null, onStarted=()=>{} }) {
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
        #bellLampsReadout,#bellPayoutReadout,#bellTrayReadout{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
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
        #bellCabinet[data-paid='true']{width:min(100%,720px)}
        #bellCabinet[data-paid='true'] #bellShoot{min-height:54px}
        @media(orientation:landscape) and (max-height:600px){#bellCabinet[data-paid='true']{display:grid;grid-template-columns:minmax(0,1fr) minmax(215px,38%);align-items:center}#bellCabinet[data-paid='true'] .bell-top,#bellCabinet[data-paid='true'] #bellPaidBalance,#bellCabinet[data-paid='true'] .bell-hud,#bellCabinet[data-paid='true'] #bellLamps{grid-column:1/-1}#bellCabinet[data-paid='true'] #bellBoard{width:min(100%,max(170px,calc(90dvh - 110px))); --bell-trim:0px}#bellCabinet[data-paid='true'] .bell-panel{padding:5px;align-self:center}#bellCabinet[data-paid='true'] #bellShoot{min-height:44px}}
        </style>
        <div class="bell-top">
          <div class="bell-mark"><small>ONOMICHI • SMART BALL</small>瀬戸の<i>鈴</i></div>
          <button type="button" id="bellBack">台選びに戻る</button>
        </div>
        ${paid?'<div id="bellPaidBalance" style="margin:2px 8px 4px;color:#153d33;font-weight:900;display:flex;justify-content:space-between;gap:5px"><span>ゲーム内メダル <b id="bellMedals">—</b></span><span>返球待ち <b id="bellPending">0球</b></span></div>':''}
        <div class="bell-hud">
          <span>残り<b id="bellClock">60秒</b></span>
          <span>持ち球<b id="bellLeft">30</b></span>
          <span><em id="bellStat" style="font-style:normal">預け</em><b id="bellCount">0</b></span>
          <span id="bellPayoutReadout" role="status" aria-live="polite" aria-atomic="true"></span>
          <span id="bellTrayReadout" aria-live="polite" aria-atomic="true"></span>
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
    if(paid)root.dataset.paid='true';
    const panel = $('Operate'), actions = $('Actions'), card = $('Card');
    const status = $('Status'), clock = $('Clock'), held = $('Left'), count = $('Count');
    const pct = $('Percent'), fill = $('Fill'), board = $('Board'), note = $('Note');
    const paint = makeBellPainter(board);
    let round=null,paidID=null,paidReceipt=null,paidFailed=false,starting=false,carry=0,lastCheckpointTick=-1;
    const Phys=window.__JUN_SMART_PHYSICAL_V1;
    if(paid){$('Free').hidden=true;textInitial();}
    function textInitial(){const q=paid.smartPhysicalStatus();$('Heading').textContent='正式台 20枚・10球';$('Summary').textContent='60秒 / 中央＋3球・周囲＋2球。\n終了時 2球→3枚（端数切捨て）。未発射取消は20枚返却。';$('Timed').textContent='20枚で遊ぶ';$('Timed').disabled=!q.available||q.balance<20;$('Medals').textContent=q.balance+'枚';$('Note').textContent='ゲーム内メダル専用・無料練習は台選びへ。遊技中は同じブラウザで再開してください。端末移行は精算後に。';}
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
    const ready=()=>paid&&round?(!paidFailed&&s.phase==='live'&&s.left>0&&s.feed===1&&!s.balls.some(b=>b.track!==undefined)):s.ready();
    const failPaid=()=>{paidFailed=true;owner=null;shoot.setAttribute('aria-disabled','true');finish.disabled=deposit.disabled=true;text(status,'保存を再確認してください。再読み込みして同じ回を再開できます。');};
    const copyState=()=>{if(round)s=round.state();};
    const checkpoint=()=>{if(!paid||!round||paidReceipt)return true;if(paidFailed)return false;const cp=round.snapshot();if(!paid.checkpointSmartPhysical(paidID,cp)){failPaid();return false;}lastCheckpointTick=cp.tick;return true;};
    const act=(kind,accessible=false)=>{if(!paid||!round)return kind==='accessible'?(s.press()&&s.release(true)):kind==='release'?s.release(accessible):s[kind]();if(paidFailed)return false;const changed=round.act(kind);copyState();if(changed&&!checkpoint())return false;return changed;};
    function activatePaid(active){paidID=active.id;round=Phys.round.resume(active.checkpoint,(name,v)=>{try{cue(name,v)}catch(_){}});copyState();lastCheckpointTick=s.ticks;paidReceipt=null;paidFailed=false;carry=0;last=performance.now();owner=null;card.hidden=true;panel.hidden=actions.hidden=false;deposit.hidden=false;lamps.hidden=true;text($('Stat'),'預け');text(note,'20枚 / 10球・60秒 ｜ 終了時 2球→3枚');onStarted();if(s.held)act('cancel');update();paint(s,quiet(),paidID||s);if(!paidFailed)shoot.focus({preventScroll:true});}
    async function startPaid(){if(starting||disposed||round&&!paidReceipt)return;starting=true;$('Timed').disabled=true;try{const q=await paid.startSmartPhysical(()=>!disposed);if(!q?.active){text($('Summary'),'開始できませんでした。メダル残高と保存権限を確認してください。');$('Timed').disabled=false;return;}if(!disposed)activatePaid(q.active);}catch(_){if(!disposed){text($('Summary'),'保存の確定を確認できません。再読み込みしてください。');$('Timed').disabled=false;}}finally{starting=false;}}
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
      if(paid){const q=paid.smartPhysicalStatus();text($('Medals'),q.balance+'枚');text($('Pending'),s.pending+'球');if(paidFailed)return;}
      text(clock,timed||paid ? Math.max(0,Math.ceil(60-s.ticks/240))+'秒' : '∞');
      text(held,s.left);
      text(count,timed ? s.hits : s.bank);
      text($('PayoutReadout'),'払い出し待ち '+s.pending+'球、受取累計 '+(s.won-s.pending)+'球');
      const stored=bellTrayView(s);
      text($('TrayReadout'),'受け皿 '+stored.balls.length+'球、庫内 '+stored.covered+'球、装填 '+(stored.feedId?1:0)+'球');
      if (s.phase==='over') {
        owner=null;
        if(paid){if(!paidReceipt){if(!checkpoint())return;paidReceipt=paid.settleSmartPhysical(paidID);if(!paidReceipt){failPaid();return;}}panel.hidden=actions.hidden=true;text($('Heading'),paidReceipt.kind==='unused_cancel'?'未発射取消':'精算完了');text($('Summary'),'投入 '+paidReceipt.cost+'枚 / 受取 '+paidReceipt.amount+'枚 / 差引 '+(paidReceipt.net>0?'+':'')+paidReceipt.net+'枚\n手元'+s.left+'球・預け'+s.bank+'球');text(note,'メダル残高 '+paid.smartPhysicalStatus().balance+'枚');text($('Medals'),paid.smartPhysicalStatus().balance+'枚');$('Timed').disabled=paid.smartPhysicalStatus().balance<20;text($('Timed'),'もう一度 20枚');card.hidden=false;return;}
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
      const canLaunch=ready();
      if (!canLaunch) readyAt=Infinity;
      else if (readyAt===Infinity) readyAt=performance.now();
      if (shoot.getAttribute('aria-disabled')!==String(!canLaunch)) shoot.setAttribute('aria-disabled',String(!canLaunch));
      if (shoot.getAttribute('aria-pressed')!==String(s.held)) shoot.setAttribute('aria-pressed',String(s.held));
      text(shoot,ending?'集計中':s.held?'離す':canLaunch?'発射':s.left?'装填中':'待機中');
      text(status,ending?(s.pending?'最後の球を払い出し中…':'最後の球を集計中…'):s.held?(typeof owner==='number'?'離して発射・外すと取消':'離して発射・Escで取消'):s.last && s.ticks-s.lastAt<260?s.last:
        canLaunch?'長押しして離す（Space）':s.left?'発射口へ球を送っています':s.pending?'球を払い出し中':'盤上の球を待っています');
      finish.disabled=ending;
      if (!timed) {
        deposit.disabled=ending || s.held || s.left<2;
        text(deposit,s.left<2?'預ける':Math.min(s.left-1,5)+'球預ける');
      }
    };
    const start = mode => {
      if(paid){startPaid();return;}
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
      paint(s,quiet(),paidID||s);
      shoot.focus({preventScroll:true});
    };
    const sync = () => {
      const now=performance.now();
      if (!disposed && !document.hidden && !paidFailed && (s.phase==='live'||s.phase==='draining')) {
        if(paid&&round){carry+=Math.min(1,Math.max(0,(now-last)/1000))*240;const n=Math.floor(carry);carry-=n;if(n){round.advanceTicks(n);copyState();if(s.ticks-lastCheckpointTick>=240&&!checkpoint()){last=now;return;}}}else s.advance((now-last)/1000);
        update();
      }
      last=now;
    };
    function begin(id, event) {
      // A queued press cannot borrow the frame in which the ball arrives.
      // Both the displayed state and the original input time must be ready.
      const at=event.timeStamp || performance.now();
      if (disposed || owner!==null || !ready() || at < readyAt) return false;
      sync();
      if (!act('press')) return false;
      pressedAt=at;
      owner=id; update(); return true;
    }
    function cancel() {
      owner=null; act('cancel');
      if (s.phase==='live') update();
    }
    function release(id, event) {
      if (owner!==id) return;
      if ((event.timeStamp || performance.now()) - pressedAt < 50) { cancel(); return; }
      sync();
      owner=null;
      act('release');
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
      if(paid){if(e.detail===0&&owner===null&&!paidFailed&&ready()){sync();if(ready())act('accessible');update();}return;}
      if (e.detail===0 && begin('assist',e)) {
        owner=null;
        s.release(true);
        update();
      }
    };
    $('Timed').onclick=()=>start('timed');
    $('Free').onclick=()=>start('free');
    function requestExit(){if(!paid||!round||paidReceipt){onBack();return;}if(paidFailed)return;sync();if(s.phase==='live'){cancel();act('finish');update();}else if(s.phase==='over')update();}
    $('Back').onclick=requestExit;
    deposit.onclick=()=>{
      sync();
      if (s.phase!=='live') return;
      act('deposit'); update();
      shoot.focus({preventScroll:true});
    };
    finish.onclick=()=>{
      sync();
      if (s.phase!=='live') return;
      cancel(); act('finish'); update();
    };
    if(paid&&paid.smartPhysicalStatus().active)activatePaid(paid.smartPhysicalStatus().active);else{paint(s,quiet(),paidID||s);$('Timed').focus({preventScroll:true});}
    window.addEventListener('blur',cancel);
    document.addEventListener('visibilitychange',visibility);
    return {
      paidView:!!paid,requestExit,
      frame() {
        if (disposed || document.hidden || paidFailed || s.phase==='preview'||s.phase==='over') return;
        sync(); paint(s,quiet(),paidID||s);
      },
      dispose() {
        if(paid&&round&&!paidReceipt&&!paidFailed){act('cancel');checkpoint();}
        disposed=true; owner=null;
        window.removeEventListener('blur',cancel);
        document.removeEventListener('visibilitychange',visibility);
        root.remove();
      }
    };
  }

  window.__JUN_CENTER = { openCenter };
})();
