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
