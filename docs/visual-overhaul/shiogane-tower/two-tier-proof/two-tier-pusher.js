/* Original short-format arcade deck physics. Its events are observations, not
 * account receipts. No game RNG, wager, cash, credits, storage or integrations. */
((root)=>{
  'use strict';
  const H=1/120,TAU=Math.PI*2,R=.048,T=.0063,earthScale=9.81*2.60/.660;
  const G=Object.freeze({topY:.30,topBack:.30,topLip:1.72,topHalf:1.20,
    carrierY:.416,upperHome:.78,upperForward:1.45,lowerHome:1.68,lowerForward:2.72,
    mainY:0,mainBack:.34,mainLip:3.34,mainHalf:1.30,receiveY:-.64,end:4.37,
    entryY:.78,entryZ:.95,entryHalf:1.10,mouthX:.44,period:2.35});
  const MAX=240,MAX_STEP=20,CELL=.105,BX=28,BZ=42;
  const fields=['entry','upper','upper-air','lower','lower-air','outlet'];
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const toward=(v,n,max)=>v<n?Math.min(n,v+max):Math.max(n,v-max);
  const finite=(value,fallback)=>Number.isFinite(value)?value:fallback;
  const validKey=k=>typeof k==='string'&&/^[a-z0-9:_-]{1,64}$/i.test(k);
  function reseed(seed){
    let x=seed>>>0;
    return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
  }
  function defaults(){
    const a=[];
    for(const x of [-.62,-.28,0,.30,.64])a.push({x,z:.50,where:'carrier'});
    for(const x of [-.36,0,.36])for(const z of [1.19,1.30,1.40,1.50])a.push({x,z,where:'upper'});
    for(const x of [-.88,-.66,-.44,-.22,.22,.44,.66,.88])for(let j=0;j<3;j++)
      a.push({x:x+(j%2)*.035,z:2.25+j*.19+.10*Math.abs(x),where:'lower'});
    // Close-packed centre seed row: lower transport only starts when the
    // first transferred pieces bridge the gap between its tail and blade.
    for(let z=2.24;z<3.24;z+=.101)a.push({x:0,z,where:'lower'});
    return a;
  }
  function create({seed=413,initial=defaults(),maxCoins=MAX,motor=true,gravity=earthScale}={}){
    if(!Array.isArray(initial)||initial.length>MAX)throw Error('invalid initial deck');
    if(!Number.isFinite(gravity)||gravity<5||gravity>43)throw Error('gravity outside calibration range');
    const cap=clamp(Math.trunc(finite(maxCoins,MAX)),1,MAX);
    if(initial.length>cap)throw Error('initial deck exceeds fixed body cap');
    const random=reseed(seed),pieces=[],byKey=new Map(),activations=new Set();
    const counts={initial:0,inserted:0},exits={center:0,left:0,right:0},events=[];
    let f=0,carry=0,phase=0,upperFace=G.upperHome,lowerFace=G.lowerHome,trayTouch=0,serial=0,live=0,contacts={upper:0,lower:0};
    const heads=new Int16Array(BX*BZ),links=new Int16Array(MAX);
    function mark(type,p,data={}){
      events.push({id:p.key+':'+type,type,key:p.key,origin:p.origin,tick:f,x:p.x,y:p.y,z:p.z,...data});
    }
    function newBody(origin,x,y,z,stage,support,tilt,extra={}){
      if(live>=cap)throw Error('too many active bodies');
      const key=(origin==='initial'?'base:':'coin:')+ ++serial;
      const p={key,k:serial,origin,x,y,z,vx:0,vy:0,vz:0,tilt,spin:random()*TAU,
        roll:0,stage,support,tone:Math.floor(random()*5),lane:null,landTick:null,...extra};
      if(stage!=='outlet')pieces.push(p);
      byKey.set(key,p);counts[origin]++;live++;
      return p;
    }
    for(const e of initial){
      if(!e||!Number.isFinite(e.x)||!Number.isFinite(e.z)||!['carrier','upper','lower'].includes(e.where))throw Error('invalid seeded medal pose');
      const level=e.where==='lower'?G.mainY:e.where==='carrier'?G.carrierY:G.topY;
      const half=e.where==='lower'?G.mainHalf:G.topHalf;
      const back=e.where==='lower'?G.mainBack:G.topBack;
      const end=e.where==='lower'?G.mainLip:e.where==='carrier'?G.upperHome:G.topLip;
      if(Math.abs(e.x)>half-R||e.z<back+R||e.z>end-R*.25)throw Error('seeded medal outside initial support');
      newBody('initial',e.x,level+T*.5,e.z,e.where==='lower'?'lower':'upper',e.where,0);
    }
    function insert({activation,x=0}={}){
      if(!validKey(activation)||!Number.isFinite(x))return {ok:false,reason:'invalid-input'};
      if(activations.has(activation))return {ok:false,reason:'duplicate-input'};
      if(live>=cap||byKey.size>=8192)return {ok:false,reason:'capacity'};
      activations.add(activation);
      const p=newBody('inserted',clamp(x,-G.entryHalf,G.entryHalf),G.entryY,G.entryZ,'entry',null,
        .19+(random()-.5)*.16,{vy:-.42,vz:.14,roll:-.55});
      mark('insert',p,{activation});
      return {ok:true,key:p.key};
    }
    function supportHeight(p){return T*.5*Math.abs(Math.cos(p.tilt))+R*Math.abs(Math.sin(p.tilt));}
    function mouth(x){return x< -G.mouthX?'left':x>G.mouthX?'right':'center';}
    function advanceStage(p,prev){
      if(p.stage==='upper'&&p.z>G.topLip+R*.30&&prev.z<=G.topLip+R*.30){
        // Capture the literal edge crossing even if the coin keeps its centre
        // of mass above the plane for the first frames of its rotation.
        p.stage='upper-air';p.support=null;
        p.vy=Math.min(p.vy,0);
        p.roll+=clamp(Math.abs(p.vz)*2.3+.13,.13,1.75);
        mark('upper-lip',p,{lip:G.topLip,previousZ:prev.z});
      }
      if(p.stage==='lower'&&p.z>G.mainLip+R*.30&&prev.z<=G.mainLip+R*.30){
        p.stage='lower-air';p.support=null;
        p.vy=Math.min(p.vy,0);p.roll+=clamp(Math.abs(p.vz)*2+.11,.11,1.50);
        mark('lower-lip',p,{lip:G.mainLip,previousZ:prev.z});
      }
    }
    function plane(p,prev,support,y){
      const h=supportHeight(p);
      if(p.y>y+h+1e-8||prev.y<y+h-.030)return false;
      // Rest exactly on the same named surface; the changing cylinder tilt
      // changes its support height continuously, never snaps between tiers.
      p.y=y+h;
      const v=p.vy;
      if(v<-.57){
        p.vy=-v*.14;
        p.roll=(p.roll+v*.71)*.66;
      }else{
        p.vy=0;
        p.roll+=(0-p.tilt)*36*H;
        p.roll*=Math.exp(-12*H);
        p.tilt=toward(p.tilt,0,.75*H);
      }
      p.support=support;
      return true;
    }
    function face(p,z,previous,vel,side,was){
      if(vel<=0||p.stage!==side||p.y>(side==='upper'?G.carrierY-.012:G.mainY+.08)||p.support==='carrier'
        ||was.z<previous-R*.80||p.z>=z+R)return;
      p.z=z+R;
      p.vz=Math.max(p.vz,vel*.96);
      if(Math.abs(p.x)<.001&&p.spin>.4)p.vx+=Math.sin(p.spin)*.001;
      p.roll=Math.min(p.roll+.07,1.6);contacts[side]++;
    }
    function move(p,oldUpper,oldLower){
      const was={x:p.x,y:p.y,z:p.z};
      const support=p.support,upV=(upperFace-oldUpper)/H,lowV=(lowerFace-oldLower)/H;
      p.support=null;
      const onCarrier=support==='carrier'&&p.z<=oldUpper+R*.30;
      const solid=support!==null&&Math.abs(p.vy)<.06;
      // A moving carrier applies tangential friction, not position copying.
      // Slip builds naturally when the actuator reverses underneath a disc.
      if(solid){
        p.vz=toward(p.vz,onCarrier?upV:0,H*(onCarrier?1.20:(p.stage==='lower'?1.55:1.95)));
        p.vx=toward(p.vx,0,H*1.95);
      }
      p.x+=p.vx*H;p.z+=p.vz*H;p.vy-=gravity*H;p.y+=p.vy*H;
      p.tilt=clamp(p.tilt+p.roll*H,-1.47,1.47);
      p.spin=(p.spin+(p.roll+.20*Math.hypot(p.vx,p.vz))*H+TAU)%TAU;
      if(!solid)p.roll*=.995;
      const half=(p.stage==='entry'||p.stage==='upper')?G.topHalf:G.mainHalf;
      if(Math.abs(p.x)>half-R){p.x=clamp(p.x,-half+R,half-R);p.vx*=-.20;}
      const back=p.stage==='entry'||p.stage==='upper'?G.topBack:G.mainBack;
      if(p.z<back+R){p.z=back+R;p.vz=Math.max(0,p.vz)*.1;}
      if(p.stage==='entry'||p.stage==='upper'){
        // Tilt is the only vertical projection. A moving carrier can neither
        // catch bodies through its floor nor promote them from the lower deck.
        if(p.z<=upperFace+R*.27&&p.z>=G.topBack&&plane(p,was,'carrier',G.carrierY)){
          if(p.stage==='entry'){p.stage='upper';mark('land-upper',p,{support:'carrier'});}
        }else{
          face(p,upperFace,oldUpper,upV,'upper',was);
          if(p.z<=G.topLip+R*.30&&plane(p,was,'upper',G.topY)&&p.stage==='entry'){
            p.stage='upper';mark('land-upper',p,{support:'upper'});
          }
        }
      }else if(p.stage==='upper-air'||p.stage==='lower'){
        if(p.stage==='lower')face(p,lowerFace,oldLower,lowV,'lower',was);
        if(p.z<=G.mainLip+R*.30&&plane(p,was,'lower',G.mainY)&&p.stage==='upper-air'){
          p.stage='lower';p.landTick=f;mark('land-lower',p,{support:'lower'});
          // A body may land behind the lower front face, under the upper
          // shelf. A later stroke can reach it; it is not moved to the face.
        }
      }else if(p.stage==='lower-air'){
        if(p.z>G.end-R){p.z=G.end-R;p.vz=-Math.abs(p.vz)*.26;}
        if(plane(p,was,'receiver',G.receiveY)){
          p.stage='outlet';p.lane=mouth(p.x);
          p.vx=p.vy=p.vz=0;p.roll=0;p.tilt=0;
          exits[p.lane]++;trayTouch++;live--;
          mark('outlet',p,{lane:p.lane,support:'receiver'});
        }
      }
      advanceStage(p,was);
    }
    function circleFill(){
      heads.fill(-1);
      for(let i=0;i<pieces.length;i++){
        const p=pieces[i];
        if(p.stage==='outlet')continue;
        const gx=clamp(Math.floor((p.x+1.37)/CELL),0,BX-1),gz=clamp(Math.floor(p.z/CELL),0,BZ-1);
        for(let j=Math.max(0,gz-1);j<=Math.min(BZ-1,gz+1);j++){
          for(let x=Math.max(0,gx-1);x<=Math.min(BX-1,gx+1);x++){
            for(let at=heads[j*BX+x];at!==-1;at=links[at]){
              const q=pieces[at];
              if(Math.abs(p.y-q.y)>supportHeight(p)+supportHeight(q)+.004)continue;
              let dx=p.x-q.x,dz=p.z-q.z,len=Math.hypot(dx,dz);
              if(len>=2*R)continue;
              if(len<R*1.55&&Math.abs(p.y-q.y)>T*.50&&Math.abs(p.tilt)+Math.abs(q.tilt)<.38){
                const top=p.y>q.y?p:q,bottom=top===p?q:p;
                if(top.vy<=.12){
                  const level=bottom.y+(supportHeight(top)+supportHeight(bottom))*.91;
                  if(top.y<level&&top.y>level-T*2.5){
                    top.y=level;
                    top.vy=Math.max(0,bottom.vy*.65);
                    top.vz=toward(top.vz,bottom.vz,H*.85);
                    top.vx=toward(top.vx,bottom.vx,H*.85);
                  }
                }
                continue;
              }
              if(len<1e-7){dx=(p.k-q.k)%2?.6:-.6;dz=.8;len=1;}
              const nx=dx/len,nz=dz/len,sep=2*R-Math.hypot(p.x-q.x,p.z-q.z);
              const oldP={z:p.z},oldQ={z:q.z};
              const correction=clamp(sep*.47,0,.014);
              p.x+=nx*correction;q.x-=nx*correction;p.z+=nz*correction;q.z-=nz*correction;
              const rel=(p.vx-q.vx)*nx+(p.vz-q.vz)*nz;
              if(rel<0){
                const push=Math.min(.35,-rel*.54);
                p.vx+=nx*push;q.vx-=nx*push;p.vz+=nz*push;q.vz-=nz*push;
                // Uneven edge strikes produce a mild visible tick and yaw.
                p.roll+=Math.min(.30,push*.34);q.roll-=Math.min(.30,push*.21);
              }
              advanceStage(p,oldP);advanceStage(q,oldQ);
            }
          }
        }
        links[i]=heads[gz*BX+gx];heads[gz*BX+gx]=i;
      }
      for(const p of pieces){
        const half=p.stage==='upper'||p.stage==='entry'?G.topHalf:G.mainHalf;
        p.x=clamp(p.x,-half+R,half-R);
      }
    }
    function step(){
      f++;
      const oldU=upperFace,oldL=lowerFace;
      phase=motor?(f*H/G.period)%1:0;
      const stroke=(1-Math.cos(phase*TAU))*.5;
      upperFace=G.upperHome+(G.upperForward-G.upperHome)*stroke;
      lowerFace=G.lowerHome+(G.lowerForward-G.lowerHome)*stroke;
      for(const p of pieces)if(p.stage!=='outlet')move(p,oldU,oldL);
      circleFill();
      if(pieces.some(p=>p.stage==='outlet')){
        for(let i=pieces.length-1;i>=0;i--)if(pieces[i].stage==='outlet')pieces.splice(i,1);
      }
    }
    function tick(seconds){
      carry=Math.min(MAX_STEP*H,carry+clamp(finite(seconds,0),0,MAX_STEP*H));
      let n=0;
      while(carry+1e-10>=H&&n<MAX_STEP){carry-=H;step();n++;}
      carry=Math.max(0,carry);
      return n;
    }
    function inspect(){
      const inventory={};for(const field of fields)inventory[field]=0;
      for(const p of byKey.values())inventory[p.stage]++;
      const pose=p=>({key:p.key,origin:p.origin,x:p.x,y:p.y,z:p.z,tilt:p.tilt,spin:p.spin,tone:p.tone,
        stage:p.stage,support:p.support,lane:p.lane});
      return {tick:f,time:f*H,mechanism:{upperFace,lowerFace,phase,contacts:{...contacts}},
        geometry:G,gravity,coins:pieces.map(pose),lastOutlet:[...byKey.values()].filter(p=>p.stage==='outlet').slice(-32).map(pose),
        counts:{...counts,total:byKey.size,live,trayTouch,inventory,outlets:{...exits}},
        observations:events.map(e=>({...e}))};
    }
    function drain(){const a=events.splice(0);return a.map(e=>({...e}));}
    return Object.freeze({insert,tick,inspect,drain});
  }
  const api=Object.freeze({create,geometry:G,step:H,gravity:earthScale,radius:R,diameter:2*R,thickness:T,
    design:{fieldMillimeters:660,medalMillimeters:24.4,medalThicknessMillimeters:1.6}});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_TWO_TIER_PUSHER=api;
})(globalThis);
