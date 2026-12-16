/* Physical screen-only orbs for the R3 cabinet. Rules/payout/rendering are external. */
((root)=>{
  'use strict';
  const PALETTE=Object.freeze({aqua:'#54e1eb',amber:'#ffd076',violet:'#cdadf8'});
  const ID=/^[A-Za-z0-9:_-]{1,64}$/;
  const FEED_ID=/^[A-Za-z0-9:_\/-]{1,128}$/;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const finite=Number.isFinite;
  const round=(n)=>+n.toFixed(7);
  function makeOrbLayer({geometry:g,step:h,gravity,radius:coinR,thickness:coinT,orbs,session,wake,entrySpeed=.01,ride=1.80,stripper=false}){
    if(!g||![h,gravity,coinR,coinT].every(n=>finite(n)&&n>0)||!Array.isArray(orbs)||
      typeof session!=='string'||!ID.test(session)||orbs.length>3||typeof wake!=='function'||
      !['mainY','mainHalf','mainBack','mainLip','receiveY','end','carriageHalf','carriageY'].every(k=>finite(g[k]))||
      g.mainBack>=g.mainLip||g.end<=g.mainLip+.15||g.receiveY>=g.mainY)throw Error('invalid orb lane');
    const ids=new Set(),events=[],captured=new Set();
    const list=orbs.map(o=>{
      const {orbId,color,x,z,radius=.108}=o??{};
      if(typeof orbId!=='string'||!ID.test(orbId)||ids.has(orbId)||!Object.hasOwn(PALETTE,color)||
        ![x,z,radius].every(finite)||radius<.09||radius>.15||Math.abs(x)>g.mainHalf-radius||
        z<g.mainBack+radius||z>g.mainLip-.105)throw Error('bad orb placement');
      ids.add(orbId);
      return {orbId,color,x,y:g.mainY+radius,z,radius,vx:0,vy:0,vz:0,rollX:0,rollZ:0,phase:'main',
        coinContacts:0,faceContacts:0,lastContact:null,edge:null};
    });
    for(let i=0;i<list.length;i++)for(let j=0;j<i;j++){
      const a=list[i],b=list[j];
      if(Math.hypot(a.x-b.x,a.z-b.z)<a.radius+b.radius)throw Error('overlapping seed orbs');
    }
    let lastTick=0,closed=false;
    const live=list.slice();
    const activeCount=()=>live.length;
    function occupiedEntry({x,y,z,radius}){
      return live.some(b=>b.phase==='entry'&&Math.abs(b.x-x)<b.radius+radius+.012&&
        Math.abs(b.y-y)<b.radius+radius+.025&&Math.abs(b.z-z)<b.radius+radius+.012);
    }
    function releaseAtEntry({orbId,color,x,radius,supply}){
      if(closed||!FEED_ID.test(orbId)||ids.has(orbId)||activeCount()>=3||
        !Object.hasOwn(PALETTE,color)||!finite(x)||Math.abs(x)>(g.orbEntryHalf??g.entryHalf)||
        !finite(radius)||radius<.09||radius>.15||!supply)return false;
      ids.add(orbId);
      const b={orbId,color,x,y:g.entryY,z:g.entryZ,radius,vx:0,vy:-.30,vz:entrySpeed,rollX:0,rollZ:0,
        phase:'entry',coinContacts:0,faceContacts:0,lastContact:null,edge:null,supply,
        carrierLandTick:null,carrierExitTick:null,mainLandTick:null};
      list.push(b);live.push(b);
      return true;
    }
    const approach=(v,target,delta)=>v<target?Math.min(target,v+delta):Math.max(target,v-delta);
    function stageEvent(type,b,tick){
      events.push(Object.freeze({type,orbId:b.orbId,session,tick,x:b.x,y:b.y,z:b.z,
        ...(b.supply?{supply:b.supply}:{}),phase:b.phase}));
    }
    function touchStripper(b,tick){
      if(!stripper||b.phase!=='carrier')return;
      const w=g.fixedStripper,y=Math.max(w.baseY,Math.min(w.topY,b.y)),dy=b.y-y;
      if(Math.abs(b.x)>w.xHalf+b.radius||Math.abs(dy)>=b.radius)return;
      const rr=Math.sqrt(b.radius*b.radius-dy*dy),front=w.z+rr,back=w.z-rr;
      const a=b.previousZ>=front-1e-7&&b.z<front&&b.vz<0,d=b.previousZ<=back+1e-7&&b.z>back&&b.vz>0;
      if(!a&&!d)return;
      b.z=a?front:back;b.vz*=-.09;
      stageEvent('orb-cover-stripper-contact',b,tick);
    }
    function touchFeedGuide(b,oldY,tick){
      const q=g.passiveGuide;
      if(!q||b.phase!=='entry'||Math.abs(b.x)>q.halfWidth||b.vy>=0)return;
      const ny=1/Math.hypot(1,q.slope),nz=q.slope*ny,r=b.radius;
      const gap=(y,z)=>(y-q.y+q.slope*(z-q.center))*ny-r;
      const a=gap(oldY,b.previousZ),c=gap(b.y,b.z);
      if(a<0||c>0)return;
      const f=a/(a-c||1);
      const contactZ=b.previousZ+(b.z-b.previousZ)*f-r*nz;
      if(contactZ<q.backZ||contactZ>q.frontZ)return;
      const vn=b.vy*ny+b.vz*nz;
      if(vn>=0)return;
      const imp=-(1+q.bounce)*vn;
      b.vy+=imp*ny;b.vz+=imp*nz;
      b.y+=-c*ny;b.z+=-c*nz;
      b.guideContacts=(b.guideContacts||0)+1;
      if(b.guideContacts===1)stageEvent('orb-guide-contact',b,tick);
    }
    function advanceUpper(b,frame){
      const {coins,tick,carriageZ,oldCarriageZ,velocity}=frame;
      const oldY=b.y,r=b.radius,rear=carriageZ-g.carriageDepth;
      if(b.phase==='carrier'){
        b.vz=approach(b.vz,velocity,ride*h);
        b.vx=approach(b.vx,0,.58*h);
      }
      b.x+=b.vx*h;b.z+=b.vz*h;
      if(b.phase==='carrier'){
        touchStripper(b,tick);
        for(const p of coins)if(p.stage==='carrier'||p.stage==='entry')touchMedal(b,p,tick,true);
        if(b.z<rear+r&&b.previousZ>=oldCarriageZ-g.carriageDepth+r-.028){
          b.z=rear+r;b.vz=Math.max(b.vz,velocity);
        }
        if(b.z>carriageZ+r*.20&&b.previousZ<=oldCarriageZ+r*.20){
          b.phase='upper-air';b.vy=0;b.carrierExitTick=tick;stageEvent('orb-carrier-edge',b,tick);
        }
      }else{
        b.vy-=gravity*h;b.y+=b.vy*h;
        touchFeedGuide(b,oldY,tick);
        if(b.phase==='entry'&&b.z>=rear&&b.z<=carriageZ&&oldY>=g.carriageY+r&&b.y<=g.carriageY+r){
          b.y=g.carriageY+r;b.vy=0;b.phase='carrier';b.carrierLandTick=tick;
          stageEvent('orb-land-carrier',b,tick);
        }else if(b.phase==='upper-air'){
          for(const p of coins)touchMedal(b,p,tick);
          touchCarriageSolid(b,frame);
          if(b.phase==='upper-air'&&oldY>=g.mainY+r&&b.y<=g.mainY+r){
            b.y=g.mainY+r;b.vy=0;b.phase='main';b.mainLandTick=tick;stageEvent('orb-land-main',b,tick);
          }
        }
      }
      const wall=(b.phase==='carrier'||b.phase==='entry'?g.carriageHalf:g.mainHalf)-r;
      if(Math.abs(b.x)>wall){b.x=clamp(b.x,-wall,wall);b.vx*=-.22;}
    }
    // A hollow shell rolls more freely than the flat medals slide (R3 = 1.42).
    const ORB_MASS=1.26,REST=.14,DRAG=.30;
    function touchMedal(b,p,tick,upper=false){
      if(!upper&&p.stage!=='main'&&p.stage!=='upper-air'&&p.stage!=='lower-air')return;
      const xmax=b.radius+coinR+.006,dx=b.x-p.x,dz=b.z-p.z;
      if(Math.abs(dx)>xmax||Math.abs(dz)>xmax)return;
      // Horizontal cross section at the nearest point of the tilted medal's
      // vertical span. A flat coin only touches the narrow lower hemisphere.
      const c=Math.abs(Math.cos(p.tilt)*Math.cos(p.bank));
      const half=coinT*.5*c+coinR*Math.sqrt(Math.max(0,1-c*c));
      const vertical=Math.max(0,Math.abs(b.y-p.y)-half);
      if(vertical>=b.radius)return;
      const min=coinR+Math.sqrt(Math.max(0,b.radius*b.radius-vertical*vertical));
      const q=dx*dx+dz*dz;if(q>=min*min)return;
      const len=Math.sqrt(q),nx=len>1e-6?dx/len:0,nz=len>1e-6?dz/len:1;
      const rel=(b.vx-p.vx)*nx+(b.vz-p.vz)*nz;
      if(rel<-.008){
        const j=-(1+REST)*rel/(1+1/ORB_MASS);
        b.vx+=nx*j/ORB_MASS;b.vz+=nz*j/ORB_MASS;
        wake(p,'physical-orb-contact');p.vx-=nx*j;p.vz-=nz*j;
        b.coinContacts++;
        b.lastContact={kind:'medal',key:p.key,origin:p.origin,tick,impulse:round(j)};
      }
      // Only project the ball out. The core still owns the medal's supports,
      // edge crossing, key, events and restitution; don't rewrite its pose.
      const sep=Math.min(.012,Math.max(0,min-len-.0007)*.55);
      b.x+=nx*sep;b.z+=nz*sep;
    }
    function touchCarriageSolid(b,frame,transfer=true){
      if(!b.supply||!['upper-air','main'].includes(b.phase))return;
      const {carriageZ,oldCarriageZ,velocity,tick}=frame;
      const minZ=carriageZ-g.carriageDepth,maxZ=carriageZ,r=b.radius;
      if(b.z<minZ-r||b.z>maxZ+r||b.y>g.carriageY+r)return;
      // Sphere against the exact finite working deck/pusher solid. The top
      // corner can support a sphere momentarily, unlike a full-radius flat
      // clamp that either sends it forward or lets it hide under the plate.
      for(let i=0;i<2;i++){
        const qx=clamp(b.x,-g.carriageHalf,g.carriageHalf),qy=clamp(b.y,g.mainY,g.carriageY),
          qz=clamp(b.z,minZ,maxZ);
        const dx=b.x-qx,dy=b.y-qy,dz=b.z-qz,dist=Math.hypot(dx,dy,dz);
        if(dist>=r-1e-8)return;
        let nx,ny,nz,penetration;
        if(dist>1e-7){
          nx=dx/dist;ny=dy/dist;nz=dz/dist;penetration=r-dist;
        }else{
          // A body whose centre just crossed a boundary resolves back to the
          // approached finite face, never to a remote edge of the solid.
          const surfaces=[
            [g.carriageY-b.y,0,1,0,'top'],[maxZ-b.z,0,0,1,'front'],
            [b.z-minZ,0,0,-1,'rear'],[g.carriageHalf-b.x,1,0,0,'right'],[b.x+g.carriageHalf,-1,0,0,'left']
          ];
          if(b.previousZ>=oldCarriageZ-.006)surfaces[1][0]=Math.min(surfaces[1][0],.008);
          surfaces.sort((a,c)=>a[0]-c[0]);
          const [d,x,y,z,side]=surfaces[0];
          nx=x;ny=y;nz=z;
          penetration=r+(side==='front'?maxZ-b.z:d);
        }
        b.x+=nx*penetration;b.y+=ny*penetration;b.z+=nz*penetration;
        if(transfer&&i===0){
          const rel=b.vx*nx+b.vy*ny+(b.vz-velocity)*nz;
          if(rel<0){
            // A real contact impulse reflects normal relative velocity only.
            // No front acceleration in the absence of a contact.
            const j=-rel*1.06;
            b.vx+=nx*j;b.vy+=ny*j;b.vz+=nz*j;
            if(nz>.25)b.faceContacts++;
            b.lastContact={kind:'single-solid',tick,impulse:round(j*ORB_MASS)};
          }
          if(b.phase==='upper-air'&&ny>.85&&b.z<carriageZ&&b.vy<.20&&b.y>=g.carriageY+r-.004){
            b.phase='carrier';b.y=g.carriageY+r;b.vy=0;stageEvent('orb-recontact-carrier',b,tick);
          }
        }
      }
    }
    function touchFace(b,prevZ,frame){
      const {carriageZ,oldCarriageZ,velocity,tick}=frame;
      if(velocity<=0||b.y-b.radius>=g.carriageY||Math.abs(b.x)>g.carriageHalf+b.radius*.22||
        prevZ<oldCarriageZ+b.radius-.006||b.z>=carriageZ+b.radius)return;
      b.z=carriageZ+b.radius;
      const push=Math.max(0,velocity*.91-b.vz);
      if(push>0){
        b.vz+=push;b.faceContacts++;
        b.lastContact={kind:'carriage',tick,impulse:round(push*ORB_MASS)};
      }
    }
    function touchOrb(a,b,tick){
      const need=a.radius+b.radius,dx=b.x-a.x,dz=b.z-a.z,q=dx*dx+dz*dz;
      if(q>=need*need)return;
      const d=Math.sqrt(q),nx=d>1e-6?dx/d:1,nz=d>1e-6?dz/d:0;
      const rel=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;
      if(rel<-.008){
        const delta=-rel*(1+REST)*.5;
        a.vx-=nx*delta;a.vz-=nz*delta;b.vx+=nx*delta;b.vz+=nz*delta;
        a.lastContact={kind:'orb',other:b.orbId,tick,impulse:round(delta*ORB_MASS)};
        b.lastContact={kind:'orb',other:a.orbId,tick,impulse:round(delta*ORB_MASS)};
      }
      const move=Math.min(.014,Math.max(0,need-d-.0006)*.47);
      a.x-=nx*move;a.z-=nz*move;b.x+=nx*move;b.z+=nz*move;
    }
    function touchLiftSweep(b,q,tick){
      if(!q||b.phase!=='main'||b.y+b.radius<q.y0||b.y-b.radius>q.y1)return;
      const y=b.y-Math.max(q.y0,Math.min(q.y1,b.y)),x=Math.max(0,Math.abs(b.x-q.x)-q.halfWidth);
      const rr=b.radius*b.radius-x*x-y*y;
      if(rr<=0)return;
      const r=Math.sqrt(rr),prior=q.oldZ+r,target=q.z+r;
      if(b.previousZ<prior-.007||b.z>=target||b.vz>q.vz+.015)return;
      b.z=target;b.vz=Math.max(b.vz,q.vz*.92);
      if(!b.coverSwept){b.coverSwept=true;stageEvent('orb-lift-clearance-contact',b,tick);}
    }
    function advance(frame){
      if(closed)return;
      const {coins,tick}=frame;
      if(!Number.isSafeInteger(tick)||tick<=lastTick)return; // single fixed-step delivery
      lastTick=tick;
      for(const b of live){
        if(b.phase==='received')continue;
        b.previousX=b.x;b.previousZ=b.z;
        if(b.phase==='entry'||b.phase==='carrier'||b.phase==='upper-air'){
          advanceUpper(b,frame);
        }else if(b.phase==='main'){
          const speed=Math.hypot(b.vx,b.vz);
          const ratio=speed?Math.max(0,speed-DRAG*h)/speed:0;
          b.vx*=ratio;b.vz*=ratio;b.x+=b.vx*h;b.z+=b.vz*h;
          if(!b.supply)touchFace(b,b.previousZ,frame);
          for(const p of coins)touchMedal(b,p,tick);
          touchCarriageSolid(b,frame);
          touchLiftSweep(b,frame.sweep,tick);
        }else{
          const oldY=b.y;
          b.vy-=gravity*h;b.y+=b.vy*h;b.x+=b.vx*h;b.z+=b.vz*h;
          // The receiver is inside the sealed lower cavity, not the front
          // decorative lip or a line of mere x/z collision.
          if(b.z>g.end-b.radius){b.z=g.end-b.radius;b.vz=0;}
          const wall=g.mainHalf-b.radius;
          if(Math.abs(b.x)>wall){b.x=clamp(b.x,-wall,wall);b.vx*=-.22;}
          const floor=g.receiveY+b.radius;
          if(oldY>floor&&b.y<=floor&&b.z>=g.mainLip&&b.edge?.tick<tick){
            const arrivalVelocityY=b.vy;
            b.y=floor;b.vx=b.vy=b.vz=0;b.phase='received';
            if(!captured.has(b.orbId)){
              captured.add(b.orbId);
              events.push(Object.freeze({type:'orb-outlet',orbId:b.orbId,session,tick,
                x:b.x,y:b.y,z:b.z,...(b.supply?{receiptId:b.supply.receiptId,batchId:b.supply.batchId,supply:b.supply}:{}),support:'receiver',edgeTick:b.edge.tick,edgeZ:b.edge.z,arrivalVelocityY}));
            }
          }
        }
      }
      for(let i=0;i<live.length;i++)for(let j=0;j<i;j++){
        const a=live[i],b=live[j];
        if(a.phase===b.phase&&(a.phase==='main'||a.phase==='carrier'))touchOrb(a,b,tick);
      }
      for(const b of live){
        if(b.phase==='received')continue;
        // Pair depenetration can lead back into the carriage; solve the
        // geometry after the pair without applying a second contact impulse.
        touchCarriageSolid(b,frame,false);
        const wall=(b.phase==='carrier'||b.phase==='entry'?g.carriageHalf:g.mainHalf)-b.radius;
        if(Math.abs(b.x)>wall){b.x=clamp(b.x,-wall,wall);b.vx*=-.22;}
        if(b.phase==='main'&&b.z<g.mainBack+b.radius){b.z=g.mainBack+b.radius;b.vz=Math.max(0,b.vz)*.12;}
        if(b.phase==='main'&&b.previousZ<=g.mainLip&&b.z>g.mainLip){
          b.phase='lower-air';b.vy=0;b.edge={tick,x:b.x,y:b.y,z:b.z,vx:b.vx,vz:b.vz};
        }
        b.rollX+=(b.z-b.previousZ)/b.radius;b.rollZ-=(b.x-b.previousX)/b.radius;
      }
      for(let i=live.length-1;i>=0;i--)if(live[i].phase==='received')live.splice(i,1);
    }
    function inspect(){
      return list.map(b=>Object.freeze({orbId:b.orbId,session,color:b.color,tint:PALETTE[b.color],opacity:.78,
        radius:b.radius,x:b.x,y:b.y,z:b.z,rollX:b.rollX,rollZ:b.rollZ,vx:b.vx,vy:b.vy,vz:b.vz,phase:b.phase,
        visible:b.phase!=='received',coinContacts:b.coinContacts,faceContacts:b.faceContacts,
        ...(b.supply?{supply:b.supply,carrierLandTick:b.carrierLandTick,carrierExitTick:b.carrierExitTick,mainLandTick:b.mainLandTick}:{}),
        edge:b.edge&&{...b.edge},lastContact:b.lastContact&&{...b.lastContact}}));
    }
    function drain(){return closed?[]:events.splice(0);}
    function close(){closed=true;events.length=0;}
    return Object.freeze({advance,inspect,drain,close,activeCount,occupiedEntry,releaseAtEntry});
  }
  const api=Object.freeze({makeOrbLayer,PALETTE});
  if(typeof module==='object'&&module.exports)module.exports=api;else root.__JUN_SHIOGANE_EQUAL_ORBS=api;
})(globalThis);
