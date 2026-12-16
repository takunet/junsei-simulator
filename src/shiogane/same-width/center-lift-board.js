/* Scoped physical integration: a real six-wide tier, its stage lift, and the
 * board that receives the exact unrenamed medal IDs. Never pays a reward. */
((root,factory)=>{
 'use strict';
 const api=factory(typeof module==='object'&&module.exports?{
   Core:require('./equal-core.js'),Rise:require('./floor-rise.js'),Spill:require('./strata-spill.js'),Space:require('./lift-space.js')
 }: {Core:root.__JUN_SHIOGANE_EQUAL_CORE,Rise:root.__JUN_TOWER_FLOOR_RISE,Spill:root.__JUN_TOWER_STRATA_SPILL,Space:root.__JUN_TOWER_LIFT_SPACE});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.__JUN_SHIOGANE_CENTER_LIFT_BOARD=api;
})(globalThis,(deps)=>{
 'use strict';
 const {Core,Rise,Spill,Space}=deps;
 const X=0,Z=3.08,D=.294,R=D*.5,HALF=.72,SAFE=/^[A-Za-z0-9:_-]{1,50}$/;
 const id=v=>typeof v==='string'&&SAFE.test(v);
 const exact=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 const code=(ok,reason)=>({ok,...reason?{reason}:{}});
 function create({session,settings={},openingSteps=18,rowTicks=10}={}){
  if(!Core||!Rise||!Spill||!Space||!id(session)||Core.geometry.mainHalf!==HALF||Core.geometry.carriageHalf!==HALF||
    !Number.isInteger(openingSteps)||openingSteps<4||openingSteps>120)throw Error('exact same-width geometry and lift required');
  let board,lift=null,group=null,shutter=0,closed=false,lastBuilt=0,compactAfterStep=null;
  const messages=[],protectedIds=new Set(),applied=new Set(),handoff=new Map();
  const clearance=Core.geometry.liftSweep;
  let blade=null,clearAgain=0,secured=false,settleUntil=0,assistCount=0,inputsSinceAssist=0;
  const ASSIST_LIMIT=4,ASSIST_RETRY_INPUTS=4,END_SWEEP_LIMIT=3,END_SETTLE_TICKS=180,END_SWEEP_GAP=420;
  let finalSweepAt=Infinity,finalSweeps=0,finalSweepWitness=null;
  const finalSweepResults=[];
  const aperture=Object.freeze({...Core.geometry.liftAperture,x:X,z:Z});
  function strataAdapter(cfg){
    const use=handoff.get(cfg.id);
    if(!use)throw Error('unwitnessed initial tower');
    const spill=Spill.makeSpill({tower:use.tower,pose:use.pose,field:cfg.geometry});
    const parts=use.tower.rowsBottomUp.slice(1).flatMap(o=>o.pieces);
    const keys=new Map(parts.map(p=>[p.ordinal,p.medalId]));
    const previous=new Map(parts.map(p=>[p.medalId,{x:cfg.x+p.dx,y:cfg.geometry.mainY+Core.thickness*(p.level+.5),z:cfg.z+p.dz}]));
    const buf=new Float64Array(parts.length*4);
    return {inspect:spill.inspect,tick(e){
      spill.physical(e);
      const release=[];
      spill.offer({freeBudget:e.freeBudget,maxLayers:4,accept(packet){
        release.push(...packet.members);
        for(const p of packet.members)previous.delete(p.key);
        return true;
      }});
      const n=spill.fillPoses(buf),poses=[];
      for(let i=0;i<n;i++){
        const at=i*4,key=keys.get(buf[at]),x=buf[at+1],y=buf[at+2],z=buf[at+3],old=previous.get(key);
        if(!old)throw Error('constrained medal identity not seeded');
        const f=v=>Math.max(-21,Math.min(21,v));
        const p={key,x,y,z,vx:f((x-old.x)/Core.step),vy:f((y-old.y)/Core.step),vz:f((z-old.z)/Core.step),tilt:0,bank:0,spin:0};
        previous.set(key,p);poses.push(p);
      }
      const s=spill.inspect();return {poses,release,phase:s.waiting||release.length?'falling':s.rigged?s.lean>.08?'leaning':'standing':'released'};
    }};
  }
  board=Core.create({...settings,session,stagedTowerAdmission:true,makeTower:strataAdapter});
  function reserveRise(r){
    compactAfterStep=null;
    if(closed||r?.session!==session)return code(false,'not-this-visit');
    if(group)return code(false,'busy');
    if(!id(r.awardId)||applied.has(r.awardId)||!Array.isArray(r.towers)||r.towers.length<1||r.towers.length>3)return code(false,'invalid-award');
    const s=board.inspect();
    const occupied=new Set([...protectedIds,...s.coins.map(p=>p.key),...s.lastOutlet.map(p=>p.key),...(s.orbs||[]).map(p=>p.orbId)]);
    let plan;
    try{
      const rows=r.towers.map(t=>{
        if(!id(t.towerId)||!Array.isArray(t.pieces)||!Array.isArray(t.liftPieces)||t.pieces.length!==t.liftPieces.length||t.pieces.length>1000||
           !Array.isArray(t.liftLayers)||!exact(t.liftLayers.flat().map(p=>p.medalId),t.liftPieces.map(p=>p.medalId))||
           new Set(t.pieces.map(p=>p.medalId)).size!==t.pieces.length||
           t.pieces.some(p=>!id(p.medalId)||p.amount!==1||occupied.has(p.medalId))||
           t.liftPieces.some(p=>p.amount!==1||!t.pieces.some(q=>q.medalId===p.medalId)))throw Error('unverified planned tower');
        return {towerId:t.towerId,pieces:t.liftPieces,liftLayers:t.liftLayers};
      });
      plan=Rise.makePlan({awardId:r.awardId,towers:rows});
      // Caller supplied W-bottom order is checked, never re-labelled by the lift.
      if(plan.towers.some((t,i)=>!exact(t.rowsBottomUp.flatMap(q=>q.pieces.map(p=>p.medalId)),r.towers[i].pieces.map(p=>p.medalId))))
        return code(false,'row-order-not-physical');
      if(s.counts.total+plan.total>4096)return code(false,'capacity');
      lift=Rise.makeRise({plan,field:s.geometry,lift:{x:X,z:Z},rowTicks});
    }catch(_){return code(false,'invalid-physical-manifest');}
    const towers=r.towers.map(t=>Object.freeze({towerId:t.towerId,pieces:Object.freeze(t.pieces.map(p=>Object.freeze({...p})))}));
    group={awardId:r.awardId,towers,plan,index:0,lastRow:0,assembly:false,blocked:false};
    applied.add(r.awardId);for(const p of plan.pieces)protectedIds.add(p.medalId);
    return {ok:true,status:'queued',session,awardId:r.awardId,tick:s.tick,towers};
  }
  function planState(){return lift?.inspectState(group?.index||0);}
  function sweepProtected(p){
    // Origin is used for settlement. The real board owns structural support.
    const protectedNow=board.liftSweepProtected?.(p.key);
    return typeof protectedNow==='boolean'?protectedNow:!!p.towerId;
  }
  function touchesBladeEnvelope(p){
    if(['outlet','checker-received','checker-air','lower-air'].includes(p.stage))return false;
    const {radius,thickness}=Core,C=clearance;
    if(Math.abs(p.x-C.x)>C.halfWidth+radius||p.z<C.rearZ-radius||p.z>C.frontZ+radius)return false;
    const n=Math.abs(Math.cos(p.tilt||0)*Math.cos(p.bank||0));
    const half=thickness*.5*n+radius*Math.sqrt(Math.max(0,1-n*n));
    return p.y+half>=C.y0&&p.y-half<=C.y1;
  }
  function mobileBlocker(s,block){
    if(!clearance||!['medal-occupies-space','orb-occupies-space'].includes(block.reason))return false;
    // Don't start a sweep that can meet a live supporting body. Detached
    // medals outside the actual sweep do not veto clearing the opening.
    if(s.coins.some(p=>touchesBladeEnvelope(p)&&sweepProtected(p)))return false;
    if(block.reason==='orb-occupies-space')return s.orbs?.some(p=>p.orbId===block.key&&p.phase==='main');
    return s.coins.some(p=>p.key===block.key&&!sweepProtected(p)&&['main','upper-air'].includes(p.stage));
  }
  function finishInputs(scope){
    if(closed||scope!==session||Number.isFinite(finalSweepAt))return false;
    // Let the last legally inserted medal land before any final sweep.
    finalSweepAt=board.inspect({diagnostics:false}).tick+END_SETTLE_TICKS;
    return true;
  }
  function finalBlocker(s,block){
    if(lastBuilt===0||finalSweeps>=END_SWEEP_LIMIT||s.tick<finalSweepAt||
       block.reason!=='medal-occupies-space'||(s.supply?.pendingMedals??0)>0||
       s.coins.some(p=>p.stage==='entry'||p.stage==='upper-air'))return null;
    const p=s.coins.find(x=>x.key===block.key);
    // Only a settled, free member on the fixed deck. Use the leading
    // circular envelope, not merely a box around the entire blade stroke.
    if(!p||p.stage!=='main'||p.asleep!==true||!touchesBladeEnvelope(p)||sweepProtected(p))return null;
    const C=clearance,r=Core.radius,dx=Math.max(0,Math.abs(p.x-C.x)-C.halfWidth);
    if(dx>=r)return null;
    const reach=Math.sqrt(r*r-dx*dx);
    return p.z>=C.rearZ+reach-.005&&p.z<=C.frontZ+reach?p:null;
  }
  function assistAvailable(s,block){return assistCount<ASSIST_LIMIT||!!finalBlocker(s,block);}
  function logFinalSweep(s){
    if(!finalSweepWitness)return;
    const w=finalSweepWitness,p=s.coins.find(x=>x.key===w.key);
    const distance=p?Math.hypot(p.x-w.x,p.y-w.y,p.z-w.z):null;
    finalSweepResults.push({...w,endTick:s.tick,distance,result:!p?'left-live-deck':distance<.001?'unchanged':'moved'});
    finalSweepWitness=null;
  }
  function advanceBlade(){
    if(!blade)return;
    const C=clearance;
    if(blade.mode==='clearing'){
      const oldZ=blade.z;
      blade.t++;
      const u=blade.t/C.steps,p=u*u*(3-2*u);
      blade.z=C.rearZ+(C.frontZ-C.rearZ)*p;
      if(!board.setLiftSweep(oldZ,blade.z))throw Error('invalid lift blade motion');
      return;
    }
    blade.t++;
    blade.z=C.frontZ-(C.frontZ-C.rearZ)*blade.t/C.resetSteps;
  }
  function raise(s){
    if(!group)return;
    const active=group.plan.towers[group.index], before=planState();
    if(!active||!before)throw Error('invalid active stage tower');
    if(blade){
      if(blade.mode==='clearing'&&blade.t>=clearance.steps){blade.mode='returning';blade.t=0;}
      if(blade.mode==='returning'&&blade.t>=clearance.resetSteps){
        logFinalSweep(s);blade=null;clearAgain=s.tick+50;
      }
      if(blade)return;
    }
    const body={x:X,y:0,z:Z,height:active.height,radius:active.radius};
    const space=(w,operation)=>Space.checkSpace({snapshot:s,from:w.from,to:w.to,shutter,operation}).ok;
    if(before.phase==='await-receipt')shutter=Math.max(0,shutter-1/openingSteps);
    else if(shutter<1){
      const verified=Space.checkSpace({snapshot:s,from:body,to:body,shutter:1,operation:'lift'});
      if(!secured){
        group.blocked=!verified.ok;
        if(s.mechanism.carriageZ<=2.895&&s.mechanism.velocity<=0&&(verified.ok||assistAvailable(s,verified)&&mobileBlocker(s,verified))){
          secured=true;settleUntil=s.tick+84;board.setLiftSafetyHold(true);
        }
        return;
      }
      if(s.tick<settleUntil)return;
      if(!verified.ok){
        group.blocked=true;
        if(s.tick>=clearAgain&&assistAvailable(s,verified)&&mobileBlocker(s,verified)){
          if(assistCount<ASSIST_LIMIT)assistCount++;
          else{
            const target=finalBlocker(s,verified);
            finalSweepWitness={towerId:active.towerId,key:target.key,startTick:s.tick,x:target.x,y:target.y,z:target.z};
            finalSweeps++;finalSweepAt=s.tick+END_SWEEP_GAP;
          }
          blade={mode:'clearing',t:0,z:clearance.rearZ};
        }
        else if(s.tick>=clearAgain){secured=false;board.setLiftSafetyHold(false);}
        return;
      }
      group.blocked=false;shutter=Math.min(1,shutter+1/openingSteps);
    }
    lift.tick({
      canLift(w){const ok=space(w,'lift');group.blocked=!ok;return ok;},
      acceptTower({tower,pose}){
        if(shutter!==0||pose.x!==X||pose.z!==Z||!space({from:pose,to:pose},'receive'))return false;
        const approved=group.towers[group.index];
        if(tower.towerId!==approved.towerId)return false;
        const map=tower.rowsBottomUp;
        const supports=map[0].pieces.map(p=>({slot:p.slot,dx:p.dx,dz:p.dz}));
        const layout=map.slice(1).flatMap(q=>q.pieces.map(p=>({slot:p.slot,dx:p.dx,dz:p.dz,row:q.level,
          under:[p.slot,q.level%2?(p.slot+1)%6:(p.slot+5)%6]})));
        handoff.set(tower.towerId,{tower,pose});
        const r=board.buildTower({session,towerId:tower.towerId,pieces:approved.pieces,supports,layout,x:X,z:Z});
        handoff.delete(tower.towerId);
        if(r?.ok!==true){
          if(['capacity','blocked-placement'].includes(r.reason)){
            // The closed hatch supports the exact completed stack. A full
            // physical inventory must be movable so room can actually open.
            if(r.reason==='capacity'){secured=false;board.setLiftSafetyHold(false);}
            return false;
          }
          throw Error('standing tower admission rejected: '+r.reason);
        }
        if(r.session!==session||r.tick!==s.tick||r.towerId!==tower.towerId||!exact(r.pieces.map(p=>p.medalId),approved.pieces.map(p=>p.medalId)))
          throw Error('standing tower receipt diverged');
        lastBuilt=s.tick;
        return true;
      },
    });
    for(const e of lift.drain()){
      if(e.type==='row-raised'){
        group.lastRow++;
        messages.push({type:'tower-lift-progress',session,awardId:group.awardId,towerId:active.towerId,tick:s.tick,
          phase:'raising',layersSeen:group.lastRow,totalLayers:active.rowsBuildOrder.length,
          piecesVisible:active.rowsBuildOrder.slice(0,group.lastRow).reduce((a,b)=>a+b.pieces.length,0),medalIds:e.medalIds});
      }else if(e.type==='height-complete'){
        group.assembly=true;
        messages.push({type:'tower-lift-progress',session,awardId:group.awardId,towerId:active.towerId,tick:s.tick,
          phase:'assembled',layersSeen:group.lastRow,totalLayers:active.rowsBuildOrder.length,piecesVisible:active.count});
      }else if(e.type==='parked'){
        const q=group.towers[group.index];
        messages.push({type:'tower-built',session,awardId:group.awardId,towerId:q.towerId,tick:s.tick,phase:'standing',pieces:q.pieces});
        group.index++;shutter=0;group.lastRow=0;group.assembly=false;secured=false;assistCount=0;inputsSinceAssist=0;finalSweeps=0;board.setLiftSafetyHold(false);
        if(group.index===group.towers.length){group=null;lift=null;}
      }
    }
  }
  function inspect({diagnostics=true}={}){
    const s=diagnostics||!compactAfterStep?board.inspect({diagnostics}):compactAfterStep,state=planState();
    if(!diagnostics)compactAfterStep=null; // single-use, never expose a stale render observation
    const construction=group&&state&&(!group.blocked||shutter>0||group.lastRow>0)?{
      towerId:state.towerId,blocked:group.blocked,phase:state.phase==='await-receipt'?'close':shutter<1?'open':'rise',shutter,
      raised:group.lastRow,layerCount:state.layers,yaw:state.yaw??0,rowPhase:state.rowPhase,rowClock:state.rowClock,
    }:null;
    const segments=[];
    if(lift&&(shutter>0||state?.phase==='await-receipt'))lift.visitPoses((ordinal,x,y,z,p,yaw)=>segments.push({key:p.medalId,x,y,z,spin:yaw??0,yaw:yaw??0,tilt:0,bank:0,
      tone:3,finish:'silver',stage:'lift',support:'lift',towerId:state?.towerId}),{includeUnder:true});
    if(construction)construction.pieceIds=segments.map(o=>o.key);
    return {...s,...(diagnostics&&finalSweepResults.length?{finalSweepResults:finalSweepResults.map(e=>({...e}))}:{}),liftAperture:aperture,construction,liftSafetyHold:secured,liftSweep:blade?{active:true,x:clearance.x,z:blade.z,halfWidth:clearance.halfWidth,y0:clearance.y0,y1:clearance.y1,mode:blade.mode}:null,coins:s.coins.concat(segments)};
  }
  return Object.freeze({
    inspect,reserveRise,finishInputs,spawnOrb(req){compactAfterStep=null;return board.spawnOrb(req);},
    spawnMedals(req){compactAfterStep=null;return board.spawnMedals(req);},
    tick(dt){
      compactAfterStep=null;
      if(closed)return 0;
      if(blade)advanceBlade();
      const elapsed=board.tick(dt);
      if(elapsed>1&&group)throw Error('lift requires one real physical step');
      if(elapsed===1&&group){
        const observation=board.inspect({diagnostics:false});
        raise(observation);
        // A handoff registers body IDs and changes the underlying core on this
        // same tick; validate it from a fresh inspection instead.
        if(lastBuilt!==observation.tick)compactAfterStep=observation;
      }
      return elapsed;
    },
    insert(req){
      if(secured||blade||shutter>0)return code(false,'lift-moving');
      compactAfterStep=null;
      const e=board.insert(req);
      if(e?.ok&&assistCount>=ASSIST_LIMIT&&++inputsSinceAssist>=ASSIST_RETRY_INPUTS){
        assistCount=0;inputsSinceAssist=0;
      }
      return e;
    },
    drain(){compactAfterStep=null;const a=board.drain().filter(e=>e.type!=='tower-built'||e.tick!==lastBuilt);return a.concat(messages.splice(0));},
    close(s){if(closed||s!==session)return false;closed=true;compactAfterStep=null;lift=null;group=null;blade=null;applied.clear();protectedIds.clear();messages.length=0;return board.close(s);},
  });
 }
 return Object.freeze({create,core:Core,aperture:Object.freeze({...Core?.geometry?.liftAperture,x:X,z:Z})});
});
