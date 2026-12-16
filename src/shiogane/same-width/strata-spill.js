/* 1000個の実IDを持つ薄層拘束と、狭盤の自由体上限への明示受け渡し。 */
((root)=>{
  'use strict';
  const F=typeof module==='object'&&module.exports?require('./floor-rise.js'):root.__JUN_TOWER_FLOOR_RISE;
  const {step:H,radius:R,thickness:T,orbit:ORBIT}=F.LIMITS;
  const G=9.81*2.60/.660,FIELD={mainY:0,mainLip:3.78,mainBack:.34,mainHalf:1.36},SLOTS=6,S=8,POSE=4;
  const finite=Number.isFinite,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const med=a=>{a.sort((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])*.5;};
  function deckPad(b,d){
    if(b.stage!=='main'||b.z<d.mainBack-R*.1||b.z>d.mainLip+R*.27||Math.abs(b.x)>d.mainHalf+R*.1)return false;
    if(b.support==='stack')return b.y>=d.mainY+T*.30;
    const c=Math.abs(Math.cos(b.tilt??0)*Math.cos(b.bank??0));
    const radius=T*.5*c+R*Math.sqrt(Math.max(0,1-c*c));
    return Math.abs(b.y-radius-d.mainY)<.002&&Math.abs(b.vy)<.12||
      b.support==='main'&&Math.abs(b.y-radius-d.mainY)<.012&&b.vy>-.35;
  }
  const gapToSegment=(x,z,x0,z0,x1,z1)=>{
    const dx=x1-x0,dz=z1-z0,sq=dx*dx+dz*dz;
    const w=sq>1e-10?clamp(((x-x0)*dx+(z-z0)*dz)/sq,0,1):0;
    return Math.hypot(x-x0-w*dx,z-z0-w*dz);
  };
  function matrix(x,z){
    const q=Math.hypot(x,z),ux=q>1e-10?x/q:0,uz=q>1e-10?z/q:0,k=1-Math.cos(q),s=Math.sin(q);
    return {ax:ux*s,ay:1-k,az:uz*s,xx:1-k*ux*ux,xz:-k*ux*uz,zz:1-k*uz*uz,yx:-ux*s,yz:-uz*s};
  }
  function makeSpill({tower,pose,field}={}){
    const D={...FIELD,...field};
    if(!tower||!Array.isArray(tower.rowsBottomUp)||!tower.rowsBottomUp.length||
      !pose||![pose.x,pose.y,pose.z,D.mainY,D.mainHalf,D.mainBack,D.mainLip].every(finite))throw Error('spill: invalid parked tower');
    if(tower.count>1000||tower.count<1||tower.rowsBottomUp.length>167)throw Error('spill: invalid parked count');
    const feet=tower.rowsBottomUp[0].pieces.slice(),baseIDs=new Set(feet.map(p=>p.medalId));
    if(feet.length<1||feet.length>6||baseIDs.size!==feet.length)throw Error('spill: invalid six pad base');
    const r=tower.rowsBottomUp.slice(1),upper=r.flatMap(b=>b.pieces),N=upper.length;
    if(N+feet.length!==tower.count||new Set([...baseIDs,...upper.map(c=>c.medalId)]).size!==tower.count)
      throw Error('spill: invalid upper registry');
    const rowIndexes=r.map(()=>new Int16Array(6).fill(-1));
    const dominant=new Int8Array(N),alternate=new Int8Array(N);
    upper.forEach((q,i)=>{
      if(q.level<1||q.level>r.length||q.slot<0||q.slot>=6||rowIndexes[q.level-1][q.slot]!==-1)
        throw Error('spill: invalid row slot');
      rowIndexes[q.level-1][q.slot]=i;
      dominant[i]=q.slot;alternate[i]=q.level%2?(q.slot+1)%6:(q.slot+5)%6;
    });
    const owners=new Uint8Array(N); // 0 attached, 1 constrained for admission, 2 received by free solver
    const p=new Float64Array(N*S),prev=new Float64Array(N*3),qOutstanding=[];
    let x=pose.x,y=pose.y+T*.5,z=pose.z,ax=0,az=0,wx=0,wz=0,svx=0,svz=0,slipX=0,slipZ=0;
    let bvx=0,bvy=0,bvz=0,tick=null,rigged=N,waiting=0,received=0,maxLean=0,source=null,sequence=0;
    const history=[];
    function pos(){
      const m=matrix(ax,az),tilt=Math.atan2(m.az,m.ay),bank=-Math.atan2(m.ax,Math.hypot(m.ay,m.az));
      for(let i=0;i<N;i++)if(owners[i]===0){
        const a=upper[i],n=i*S,h=T*a.level;
        p[n]=x+a.dx*m.xx+a.dz*m.xz+h*m.ax;p[n+1]=y+a.dx*m.yx+a.dz*m.yz+h*m.ay;
        p[n+2]=z+a.dx*m.xz+a.dz*m.zz+h*m.az;p[n+6]=tilt;p[n+7]=bank;
      }
    }
    pos();
    for(let i=0;i<N;i++){prev[i*3]=p[i*S];prev[i*3+1]=p[i*S+1];prev[i*3+2]=p[i*S+2];}
    function physical({tick:step,bases,contacts=[]}={}){
      if(!Number.isSafeInteger(step)||step<0)throw Error('spill: invalid fixed tick');
      if(step===tick)return 0;
      if(tick!==null&&step!==tick+1)throw Error('spill: one contact update per fixed tick');
      if(!Array.isArray(bases)||bases.length!==baseIDs.size||new Set(bases.map(b=>b.key)).size!==baseIDs.size||
        bases.some(b=>!baseIDs.has(b.key)||![b.x,b.y,b.z,b.vx,b.vy,b.vz].every(finite))||
        !Array.isArray(contacts))throw Error('spill: invalid real pad witnesses');
      tick=step;
      if(!rigged)return 0;
      const pads=new Array(6).fill(null),tx=[],ty=[],tz=[],dx=[],dy=[],dz=[];
      for(const f of feet){
        const b=bases.find(q=>q.key===f.medalId);
        if(!deckPad(b,D))continue;
        pads[f.slot]=b;tx.push(b.x-f.dx);ty.push(b.y);tz.push(b.z-f.dz);dx.push(b.vx);dy.push(b.vy);dz.push(b.vz);
      }
      const c=contacts.findLast(c=>c.tick===step&&baseIDs.has(c.baseKey)&&finite(c.impulse)&&c.impulse>0);
      if(c)source={...c};
      const nvx=dx.length>=2?med(dx):bvx,nvy=dy.length>=2?med(dy):bvy,nvz=dz.length>=2?med(dz):bvz;
      const kvx=nvx-bvx,kvy=nvy-bvy,kvz=nvz-bvz;
      const qx=tx.length>=2?med(tx)+slipX:x+bvx*H,qy=ty.length>=2?med(ty):y+bvy*H,qz=tz.length>=2?med(tz)+slipZ:z+bvz*H;
      const normal=clamp(G+kvy/H,0,G*2.8);
      svx-=kvx;svz-=kvz;const speed=Math.hypot(svx,svz),grip=normal*H*.34;
      if(speed<=grip){svx=0;svz=0;}else {svx*=1-grip/speed;svz*=1-grip/speed;}
      slipX+=svx*H;slipZ+=svz*H;
      const span=tower.height-T,arm=span*.5,I=span*span/3+(ORBIT+R)**2*.25;
      const lean=Math.hypot(ax,az),g=Math.min(1,lean*4.5)*(ORBIT+R)*Math.min(4,tx.length)*.25;
      wx=(wx+(-arm*kvx+normal*(arm*Math.sin(ax)-(lean>1e-9?g*ax/lean:0))*H)/I)*.988;
      wz=(wz+(-arm*kvz+normal*(arm*Math.sin(az)-(lean>1e-9?g*az/lean:0))*H)/I)*.988;
      ax=clamp(ax+wx*H,-.65,.65);az=clamp(az+wz*H,-.65,.65);
      x+=clamp(qx-x,-.020,.020)+svx*H;y=qy;z+=clamp(qz-z,-.020,.020)+svz*H;
      bvx=nvx;bvy=nvy;bvz=nvz;maxLean=Math.max(maxLean,Math.hypot(ax,az));
      pos();
      let newly=0,lastLevel=0,packet=[],affected=[];
      function commit(){
        if(!packet.length)return;
        qOutstanding.push({packetId:tower.towerId+':layer:'+lastLevel+':'+(++sequence),level:lastLevel,tick:step,ids:packet});
        affected.push(lastLevel);packet=[];
      }
      for(let i=0;i<N;i++)if(owners[i]===0){
        const a=upper[i],n=i*S;
        p[n+3]=(p[n]-prev[i*3])/H;p[n+4]=(p[n+1]-prev[i*3+1])/H;p[n+5]=(p[n+2]-prev[i*3+2])/H;
        prev[i*3]=p[n];prev[i*3+1]=p[n+1];prev[i*3+2]=p[n+2];
        const from=[dominant[i],alternate[i]];let count=0,px=0,pz=0,qx=0,qz=0;
        for(const k of from){
          let ux,uy,uz;
          if(a.level===1){
            const pad=pads[k];if(!pad)continue;ux=pad.x;uy=pad.y;uz=pad.z;
          }else{
            const j=rowIndexes[a.level-2][k];if(j<0||owners[j]!==0)continue;
            ux=p[j*S];uy=p[j*S+1];uz=p[j*S+2];
          }
          if(Math.hypot(p[n]-ux,p[n+2]-uz)>=R*1.78||Math.abs(p[n+1]-uy-T)>(a.level===1?.009:.015))continue;
          if(count===0){px=ux;pz=uz;}else{qx=ux;qz=uz;}count++;
        }
        const dist=count===2?gapToSegment(p[n],p[n+2],px,pz,qx,qz):count===1?Math.hypot(p[n]-px,p[n+2]-pz):Infinity;
        if(dist<=R*.985)continue;
        if(lastLevel!==a.level){commit();lastLevel=a.level;}
        owners[i]=1;packet.push(i);newly++;
      }
      commit();
      if(newly){
        rigged-=newly;waiting+=newly;
        history.push({tick:step,kind:tx.length?'support-boundary':'base-support-lost',count:newly,
          remaining:rigged,levels:affected,source:source?{...source}:null});
      }
      return newly;
    }
    function makePacket(q){
      return Object.freeze({packetId:q.packetId,towerId:tower.towerId,level:q.level,detachedAt:q.tick,
        members:Object.freeze(q.ids.map(i=>{
          const c=upper[i],n=i*S;
          return Object.freeze({key:c.medalId,medalId:c.medalId,amount:1,ordinal:c.ordinal,finish:'silver',
            x:p[n],y:p[n+1],z:p[n+2],vx:p[n+3],vy:p[n+4],vz:p[n+5],tilt:p[n+6],bank:p[n+7],spin:0});
        }))});
    }
    function offer({freeBudget,accept,maxLayers=4}={}){
      if(!Number.isSafeInteger(freeBudget)||freeBudget<0||!Number.isSafeInteger(maxLayers)||maxLayers<1||maxLayers>32||
        typeof accept!=='function')throw Error('spill: explicit free budget and receipt required');
      let count=0,layers=0;
      while(qOutstanding.length&&layers<maxLayers){
        const q=qOutstanding[0];if(q.ids.length>freeBudget-count)break;
        if(accept(makePacket(q))!==true)break;
        for(const i of q.ids){if(owners[i]!==1)throw Error('spill: duplicate receipt');owners[i]=2;}
        qOutstanding.shift();count+=q.ids.length;layers++;waiting-=q.ids.length;received+=q.ids.length;
      }
      return {count,layers,nextRequired:qOutstanding[0]?.ids.length??0};
    }
    function fillPoses(out){
      if(!(out instanceof Float32Array||out instanceof Float64Array)||out.length<(rigged+waiting)*POSE)
        throw Error('spill: numeric pose buffer too short');
      let n=0;
      for(let i=0;i<N;i++)if(owners[i]!==2){
        const j=i*S;out[n++]=upper[i].ordinal;out[n++]=p[j];out[n++]=p[j+1];out[n++]=p[j+2];
      }
      return n/POSE;
    }
    function inspect(){
      return {towerId:tower.towerId,count:tower.count,rigged,waiting,received,baseOwnedByBoard:feet.length,
        maxLean,lean:Math.hypot(ax,az),pose:{x,y,z},tick,
        nextRequired:qOutstanding[0]?.ids.length??0,nextPacketId:qOutstanding[0]?.packetId??null,
        history:history.map(e=>({...e,levels:[...e.levels],source:e.source?{...e.source}:null}))};
    }
    return Object.freeze({physical,offer,fillPoses,inspect});
  }
  const api=Object.freeze({makeSpill});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_TOWER_STRATA_SPILL=api;
})(typeof window==='object'?window:null);
