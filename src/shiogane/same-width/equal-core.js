/* Independent mechanical pusher. Exactly one translating solid carries the
 * feed and pushes the fixed lower deck. No game rules, economy or storage. */
((root)=>{
  'use strict';
  const H=1/120,D=.096,R=D/2,T=.0063,G0=9.81*2.60/.660,TAU=2*Math.PI;
  const SUPPLY=Object.freeze({openLead:18,spacing:16,orbRadius:.108,maxBatch:96,maxOrbActive:3,maxRemembered:4096});
  const COLORS=Object.freeze(['aqua','amber','violet']);
  const feedId=s=>typeof s==='string'&&/^[a-zA-Z0-9:_\/-]{1,128}$/.test(s);
  const COVER=Object.freeze({frontZ:2.324,visibleHalf:.72,roofY:.50});
  const LIFT=Object.freeze({x:0,z:3.08,width:.398,depth:.398,clearance:.221});
  const GUIDE=Object.freeze({y:.415,center:2.46,slope:.23,halfDepth:.107,backZ:2.353,frontZ:2.478,halfWidth:.675,bounce:.06});
  const LIFT_SWEEP=Object.freeze({x:0,rearZ:2.904,frontZ:3.345,halfWidth:.215,y0:0,y1:.105,depth:.008,steps:155,resetSteps:42});
  const F=Object.freeze({carriageY:.30,carriageDepth:.576,chassisDepth:1.94,carriageHalf:.72,carriageHome:2.612,carriageForward:2.900,
    carriageCover:COVER,coverFrontZ:COVER.frontZ,maxExposedDepth:.576,minExposedDepth:.288,
    fixedStripper:Object.freeze({xHalf:.72,z:2.324,baseY:.30,topY:.365}),
    mainY:0,mainBack:.34,mainLip:3.78,mainHalf:.72,receiveY:-.64,end:4.81,
    visibleFallDepth:.13,liftAperture:LIFT,liftSweep:LIFT_SWEEP,
    passiveGuide:GUIDE,entryY:.76,entryZ:2.46,entryHalf:.668,orbEntryHalf:.608,mouthX:.44,period:2.35});
  const CELL=.104,GRID_X=30,GRID_Z=52;
  const stages=['checker-air','checker-received','shaft','entry','carrier','upper-air','main','lower-air','outlet'];
  const valid=s=>typeof s==='string'&&/^[a-zA-Z0-9:_-]{1,64}$/.test(s);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const approach=(v,n,s)=>v<n?Math.min(v+s,n):Math.max(v-s,n);
  const sign=x=>x<0?-1:x>0?1:0;
  function seeded(s){let n=s>>>0;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
  const faceAt=(offset)=>F.carriageHome+(F.carriageForward-F.carriageHome)*(1-Math.cos(offset*TAU))*.5;
  const stock=Object.freeze([
    {x:-.46,z:2.43,stage:'carrier'},{x:.51,z:2.48,stage:'carrier'}
  ].map(Object.freeze));
  function create({seed=413,session='visit-1',initial=stock,phaseOffset=0,motor=true,traction=2.10,
    mainDrag=1.42,max=520,contactIterations=6,assemblies=[],makeTower=null,orbs=[],checkers=[],stagedTowerAdmission=false,medalFeed=.01,orbFeed=.01,orbTraction=1.80,stripper=false}={}){
    if(typeof stagedTowerAdmission!=='boolean'||typeof stripper!=='boolean'||![medalFeed,orbFeed].every(x=>Number.isFinite(x)&&x>=0&&x<=1)||
        !Number.isFinite(orbTraction)||orbTraction<.50||orbTraction>3)throw Error('invalid bench feed settings');
    if(!valid(session)||!Array.isArray(checkers)||!Array.isArray(orbs)||!Array.isArray(assemblies)||assemblies.length>2||(assemblies.length&&typeof makeTower!=='function')||!Array.isArray(initial)||initial.length>max||max>600||
        !Number.isFinite(traction)||traction<.50||traction>10||
        !Number.isFinite(mainDrag)||mainDrag<.3||mainDrag>8||!Number.isFinite(phaseOffset)||!Number.isSafeInteger(contactIterations)||contactIterations<1||contactIterations>8)
      throw Error('invalid independent trial');
    const random=seeded(seed),registry=new Map(),seen=new Set(),events=[],coins=[],rigs=[];
    const batches=new Set(),receipts=new Set(),reserved=new Set(),orbHistory=new Set(orbs.map(q=>q?.orbId));
    const pending=[],cancelled=[],supplyStats={acceptedMedals:0,acceptedOrbs:0,releasedMedals:0,releasedOrbs:0,
      cancelledMedals:0,cancelledOrbs:0,completedBatches:0,cancelledBatches:0,blockedTicks:0,pendingMedals:0,pendingOrbs:0};
    const sources={initial:0,inserted:0},lanes={left:0,center:0,right:0};
    let frame=0,credit=0,phase=((phaseOffset%1)+1)%1,carriageZ=faceAt(phase),velocity=0,closed=false;
    let nextFeedTick=0,supplyUsed=false,sweepStep=null,motorTicks=0,liftSafetyHold=false;
    let liftPadRigs=null,liftSweepHolds=null;
    let turn=0,contacts=0,travel=0,next=0,transfers=0,shaftCount=0;
    const forceLinks=[],seenLinks=new Set(),towerContacts=new Map(),peaks={lowerDirect:0,lowerChain:0,pairImpulse:0,
      projectedPairOffset:0,stationaryPlaneCorrection:0,maxResidualBelowPlane:0,deepOcclusionCorrections:0};
    const profile={broadChecks:0,narrowChecks:0,physicalContacts:0,stackSupports:0,moveCalls:0,sleeps:0,wakes:0,positionalCandidates:0,positionalCorrections:0,positionalWake:0};
    const heads=new Int16Array(GRID_X*GRID_Z),nextSlot=new Int16Array(max),candidate=[];
    const budget=new Float64Array(max);
    const stackGrid=new Int16Array(GRID_X*GRID_Z),stackNext=new Int16Array(max),stackClaims=new Map();
    function wake(p,reason='physical-contact'){
      if(p.asleep){profile.wakes++;p.asleep=false;p.wakeCount++;p.wakeReason=reason;}p.quiet=0;
    }
    function makeOrbLayer(seeds){
      const lib=typeof module==='object'&&module.exports?require('./equal-orbs.js'):root.__JUN_SHIOGANE_EQUAL_ORBS;
      if(!lib?.makeOrbLayer)return null;
      return lib.makeOrbLayer({geometry:F,step:H,gravity:G0,radius:R,thickness:T,orbs:seeds,session,wake,entrySpeed:orbFeed,ride:orbTraction,stripper});
    }
    let orbLayer=orbs.length?makeOrbLayer(orbs):null;
    if(orbs.length&&!orbLayer)throw Error('missing physical orb layer');
    const catcher=Array.isArray(checkers)&&checkers.length>0;
    const slots=new Set(),checkerSides={left:0,right:0};
    let checkerBefore=null;
    if(checkers.length>2)throw Error('at most two independent checker holes');
    const holes=checkers.map(q=>{
      const {side,x,z,width,depth,checkerY}=q||{};
      if(!['left','right'].includes(side)||slots.has(side)||![x,z,width,depth,checkerY].every(Number.isFinite)||
        width<D+.014||depth<D+.014||width>.38||depth>.42||Math.abs(x)+width*.5>=F.mainHalf||
        z-depth*.5<=F.mainBack||z+depth*.5>=F.mainLip||checkerY>=F.mainY-.04||checkerY<=F.receiveY)
        throw Error('invalid checker hole geometry');
      slots.add(side);
      return Object.freeze({side,x,z,width,depth,checkerY});
    });
    if(holes.length===2&&Math.abs(holes[0].x-holes[1].x)<(holes[0].width+holes[1].width)*.5&&
        Math.abs(holes[0].z-holes[1].z)<(holes[0].depth+holes[1].depth)*.5)
      throw Error('checker holes may not overlap');
    function contains(h,x,z){return Math.abs(x-h.x)<=h.width*.5-R&&Math.abs(z-h.z)<=h.depth*.5-R;}
    function startCheckerFalls(){
      if(!checkerBefore)return;
      for(const p of coins){
        if(p.stage!=='main'||p.support!=='main'||p.y>F.mainY+.059)continue;
        const old=checkerBefore.get(p.key);
        if(!old||old.stage!=='main')continue;
        const h=holes.find(o=>contains(o,p.x,p.z)&&!contains(o,old.x,old.z));
        if(!h)continue;
        p.checker={hole:h,entryTick:frame,entryX:p.x,entryZ:p.z,previousX:old.x,previousZ:old.z};
        p.stage='checker-air';p.support=null;p.stackKey=null;
        p.vy=Math.min(0,p.vy);p.vx*=.23;p.vz*=.23;p.roll+=.31;
        wake(p,'actual-checker-rim-crossing');
      }
    }
    function dropChecker(p){
      const mark=p.checker,h=mark.hole,oldY=p.y;
      p.vy-=G0*H;p.y+=p.vy*H;
      p.x=clamp(p.x+p.vx*H,h.x-h.width*.5+R,h.x+h.width*.5-R);
      p.z=clamp(p.z+p.vz*H,h.z-h.depth*.5+R,h.z+h.depth*.5-R);
      p.tilt=clamp(p.tilt+p.roll*H,-1.47,1.47);p.spin=(p.spin+TAU+p.roll*H)%TAU;
      if(oldY>h.checkerY&&p.y<=h.checkerY&&frame>mark.entryTick){
        const arrived=p.vy;p.y=h.checkerY;
        p.stage='checker-received';p.support='checker-receiver';
        p.vx=p.vy=p.vz=0;checkerSides[h.side]++;
        record('checker',p,{medalKey:p.key,side:h.side,entryTick:mark.entryTick,
          entryX:mark.entryX,entryZ:mark.entryZ,previousX:mark.previousX,previousZ:mark.previousZ,
          checkerY:h.checkerY,support:p.support,arrivalVelocityY:arrived});
      }
    }
    const requireSession=scope=>!closed&&scope===session;
    const knownBody=id=>registry.has(id)||reserved.has(id)||orbHistory.has(id);
    const activeMedals=()=>coins.length+(stagedTowerAdmission?0:shaftCount)+supplyStats.pendingMedals;
    const seenMedals=()=>registry.size+supplyStats.pendingMedals;
    function feedClear(x,radius,onlySupplied=false){
      return !coins.some(p=>(!onlySupplied||p.supply)&&p.stage==='entry'&&
        Math.abs(p.y-F.entryY)<radius+R+.025&&Math.abs(p.x-x)<radius+R+.012&&
        Math.abs(p.z-F.entryZ)<radius+R+.012)&&
        !orbLayer?.occupiedEntry({x,y:F.entryY,z:F.entryZ,radius});
    }
    function queueSupply(kind,raw){
      const {session:epoch,receiptId,batchId,x=0,pieceIds,orbId,color='aqua'}=raw||{};
      if(!requireSession(epoch))return {ok:false,reason:'not-this-visit'};
      const isOrb=kind==='orb',kids=isOrb?[orbId]:pieceIds;
      if(!feedId(receiptId)||!feedId(batchId)||!Array.isArray(kids)||!kids.length||
         kids.length>SUPPLY.maxBatch||!Array.from(kids).every(feedId)||!Number.isFinite(x)||Math.abs(x)>(isOrb?F.orbEntryHalf:F.entryHalf)||
         (isOrb&&!COLORS.includes(color)))return {ok:false,reason:'invalid-supply'};
      if(receipts.has(receiptId)||batches.has(batchId)||new Set(kids).size!==kids.length||kids.some(knownBody))
        return {ok:false,reason:'duplicate-id'};
      if(batches.size>=SUPPLY.maxRemembered||
        (isOrb?(orbHistory.size+supplyStats.pendingOrbs>=SUPPLY.maxRemembered||
          (orbLayer?.activeCount()||0)+supplyStats.pendingOrbs>=SUPPLY.maxOrbActive):
          (activeMedals()+kids.length>max||seenMedals()+kids.length>SUPPLY.maxRemembered)))
        return {ok:false,reason:'capacity',retryable:true};
      if(isOrb&&!orbLayer)orbLayer=makeOrbLayer([]);
      if(isOrb&&!orbLayer)return {ok:false,reason:'missing-orb-physics'};
      const ids=Object.freeze(kids.slice()), meta=Object.freeze({session,receiptId,batchId,kind,pieceIds:ids,
        openTick:frame,earliestReleaseTick:frame+SUPPLY.openLead});
      // Validate the whole manifest before touching any ID, random state,
      // reservation or event. Capacity rejection leaves retry fully clean.
      receipts.add(receiptId);batches.add(batchId);ids.forEach(id=>reserved.add(id));supplyUsed=true;
      if(isOrb){supplyStats.acceptedOrbs++;supplyStats.pendingOrbs++;}
      else{supplyStats.acceptedMedals+=ids.length;supplyStats.pendingMedals+=ids.length;}
      pending.push({meta,x,color,index:0});
      events.push(Object.freeze({type:'supply-queued',id:'supply-queued:'+batchId,tick:frame,...meta}));
      return Object.freeze({ok:true,status:'queued',tick:frame,...meta});
    }
    const spawnOrb=raw=>queueSupply('orb',raw);
    const spawnMedals=raw=>queueSupply('medals',raw);
    function releaseFeed(){
      const first=pending[0];
      if(!first||frame<nextFeedTick||frame<first.meta.earliestReleaseTick)return;
      const {meta,x,color,index}=first,isOrb=meta.kind==='orb',key=meta.pieceIds[index];
      const r=isOrb?SUPPLY.orbRadius:R;
      if(!feedClear(x,r)){supplyStats.blockedTicks++;return;}
      const supply=Object.freeze({receiptId:meta.receiptId,batchId:meta.batchId,openTick:meta.openTick,releaseTick:frame});
      if(isOrb){
        if(!orbLayer.releaseAtEntry({orbId:key,color,x,radius:r,supply}))throw Error('validated orb supply could not enter');
        orbHistory.add(key);supplyStats.pendingOrbs--;supplyStats.releasedOrbs++;
      }else{
        newCoin('supplied',x,F.entryY,F.entryZ,'entry',null,{vy:-.30,vz:medalFeed,tilt:.16,roll:.11,supply},key);
        supplyStats.pendingMedals--;supplyStats.releasedMedals++;
      }
      reserved.delete(key);nextFeedTick=frame+SUPPLY.spacing;
      events.push(Object.freeze({type:'supply-release',id:'supply-release:'+key,...meta,pieceIds:Object.freeze([key]),
        index,tick:frame,releaseTick:frame,x,y:F.entryY,z:F.entryZ,
        ...(isOrb?{orbId:key,color}:{medalKey:key})}));
      first.index++;
      if(first.index===meta.pieceIds.length){
        pending.shift();supplyStats.completedBatches++;
        events.push(Object.freeze({type:'supply-complete',id:'supply-complete:'+meta.batchId,
          ...meta,tick:frame,releaseTick:frame}));
      }
    }
    function record(type,p,more={}){
      const id=type==='ride-reversal'?p.key+':'+type+':'+turn:p.key+':'+type;
      events.push({id,type,key:p.key,origin:p.origin,...(p.supply?{receiptId:p.supply.receiptId,batchId:p.supply.batchId,supply:p.supply}:{}),...(p.towerBase?{towerId:p.towerBase}:{}),session,tick:frame,
        x:p.x,y:p.y,z:p.z,carriageZ,carriageVelocity:velocity,discVelocityZ:p.vz,relativeZ:p.z-carriageZ,...more});
    }
    function newCoin(origin,x,y,z,stage,support,v={},stableKey=null){
      let key=stableKey;
      if(key===null){
        do{key=(origin==='initial'?'base:':'coin:')+ ++next;}while(knownBody(key));
      }else if(registry.has(key))throw Error('duplicate committed physical key');
      const tone=Math.floor(random()*5),spin=random()*TAU;
      const p={key,origin,x,y,z,vx:0,vy:0,vz:0,roll:0,tilt:0,bank:0,angular:0,spin,tone,stage,support,
        firstMainPush:false,mainEntry:null,drivenBy:null,linkFrame:null,lane:null,stackKey:null,asleep:false,quiet:0,wakeCount:0,wakeReason:null,rideDistance:0,rideForward:0,rideBackward:0,rideTurns:0,...v};
      if(stage!=='shaft')coins.push(p);else shaftCount++;
      registry.set(key,p);sources[origin]=(sources[origin]||0)+1;
      return p;
    }
    for(const p of initial){
      if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||!['carrier','main'].includes(p.stage))throw Error('invalid initial body');
      const on=p.stage==='carrier';
      const left=on?carriageZ-F.carriageDepth:F.mainBack,right=on?carriageZ:F.mainLip;
      if(p.z<left+R||p.z>right-R*.25||Math.abs(p.x)>(on?F.carriageHalf:F.mainHalf)-R)
        throw Error('seeded body outside its initial support');
      if(!on&&holes.some(h=>contains(h,p.x,p.z)))throw Error('initial medal may not start inside a checker hole');
      const tier=p.tier??0;
      if(!Number.isSafeInteger(tier)||tier<0||tier>5)throw Error('invalid initial support layer');
      const y=(on?F.carriageY:F.mainY)+T*(.5+tier);
      const lower=tier>0?coins.findLast(q=>q.stage===p.stage&&Math.abs(q.y-(y-T))<1e-7&&
        Math.hypot(p.x-q.x,p.z-q.z)<D*.45):null;
      // Give an already-stacked seed only the actual one-layer support under
      // it. No overlap, artificial impulse or unilateral stability lock.
      newCoin('initial',p.x,y,p.z,p.stage,tier===0?p.stage:lower?'stack':null,
        lower?{stackKey:lower.key,priorStack:lower.key}:{});
    }
    for(const raw of assemblies){
      const {id,x,z,count}=raw||{};
      if(!valid(id)||rigs.some(t=>t.id===id)||!Number.isFinite(x)||!Number.isFinite(z)||
        !Number.isSafeInteger(count)||count<3||count>180||registry.size+count>max||
        Math.abs(x)>F.mainHalf-R||z<F.mainBack+R||z>F.mainLip-R*.28||
        coins.some(q=>q.stage==='main'&&Math.hypot(x-q.x,z-q.z)<D-.001))
        throw Error('invalid previously funded tower assembly');
      const base=newCoin('initial',x,F.mainY+T*.5,z,'main','main',{towerBase:id,tone:3,finish:'silver'});
      const parts=[];
      for(let i=1;i<count;i++)parts.push(newCoin('initial',x,F.mainY+T*(i+.5),z,'shaft','tower',{
        towerBase:id,tone:3,finish:'silver'
      }));
      const assigned=Object.freeze(parts.map(p=>p.key));
      const config=Object.freeze({id,baseKey:base.key,ids:assigned,x,y:base.y,z,count,fixedStep:H,
        reference:Object.freeze({radius:R,diameter:D,thickness:T,gravity:G0}),geometry:F,seed});
      const adapter=makeTower(config);
      if(!adapter||typeof adapter.tick!=='function')throw Error('bad tower assembly adapter');
      registerRig({id,base,parts,ids:new Set(assigned),adapter,released:0,phase:'standing',lastTipped:null});
    }
    function insert({session:epoch,activation,x=0}={}){
      if(!requireSession(epoch))return {ok:false,reason:'not-this-visit'};
      if(!valid(activation)||!Number.isFinite(x))return {ok:false,reason:'invalid-input'};
      if(seen.has(activation))return {ok:false,reason:'duplicate-input'};
      if(activeMedals()>=max||seenMedals()>=SUPPLY.maxRemembered)return {ok:false,reason:'capacity'};
      const aim=clamp(x,-F.entryHalf,F.entryHalf);
      if(supplyUsed&&!feedClear(aim,R,true))return {ok:false,reason:'entry-busy',retryable:true};
      seen.add(activation);
      const p=newCoin('inserted',aim,F.entryY,F.entryZ,'entry',null,
        {vy:-.30,vz:medalFeed,tilt:.16,roll:.11});
      record('insert',p,{activation});return {ok:true,key:p.key};
    }
    function buildTower({session:epoch,towerId,pieces,x,z,supports,layout}={}){
      if(!requireSession(epoch))return {ok:false,reason:'not-this-visit'};
      if(!valid(towerId)||!Array.isArray(pieces)||pieces.length<(stagedTowerAdmission?1:3)||pieces.length>(stagedTowerAdmission?1000:360)||
        !Number.isFinite(x)||!Number.isFinite(z))return {ok:false,reason:'invalid-manifest'};
      if(rigs.some(t=>t.id===towerId))return {ok:false,reason:'duplicate-id'};
      const order=pieces.map(p=>p?.amount===1&&valid(p.medalId)?p.medalId:null);
      if(order.includes(null))return {ok:false,reason:'invalid-manifest'};
      if(new Set(order).size!==order.length||order.some(knownBody))return {ok:false,reason:'duplicate-id'};
      if((stagedTowerAdmission?(supports?.length??1):pieces.length)+activeMedals()>max||seenMedals()+pieces.length>SUPPLY.maxRemembered||
         rigs.filter(t=>t.ids.size>0).length>=(stagedTowerAdmission?3:2))return {ok:false,reason:'capacity'};
      if(typeof makeTower!=='function')return {ok:false,reason:'unsupported-layout'};
      const pads=supports??[{dx:0,dz:0,slot:0}];
      if(!Array.isArray(pads)||pads.length<1||pads.length>6||(stagedTowerAdmission?pads.length>order.length:pads.length>=order.length))return {ok:false,reason:'unsupported-layout'};
      const map=layout??Array.from({length:order.length-pads.length},(_,i)=>({dx:0,dz:0,row:i+1,slot:0,under:[0]}));
      if(!Array.isArray(map)||map.length!==order.length-pads.length)return {ok:false,reason:'unsupported-layout'};
      const every=(p)=>p&&[p.dx,p.dz].every(Number.isFinite)&&Math.hypot(p.dx,p.dz)<.36;
      if(!pads.every(p=>every(p)&&Number.isSafeInteger(p.slot)&&p.slot>=0&&p.slot<(stagedTowerAdmission?6:pads.length))||
         new Set(pads.map(p=>p.slot)).size!==pads.length||!map.every(p=>every(p)&&
          Number.isSafeInteger(p.row)&&p.row>0&&p.row<=179&&Number.isSafeInteger(p.slot)&&p.slot>=0&&p.slot<6))
        return {ok:false,reason:'unsupported-layout'};
      const supportsSorted=stagedTowerAdmission?pads.slice():pads.slice().sort((a,b)=>a.slot-b.slot);
      for(let i=0;i<supportsSorted.length;i++)for(let j=0;j<i;j++)
        if(Math.hypot(supportsSorted[i].dx-supportsSorted[j].dx,supportsSorted[i].dz-supportsSorted[j].dz)<D-.001)
          return {ok:false,reason:'unsupported-layout'};
      const initialBase=supportsSorted.map((p,i)=>Object.freeze({key:order[i],slot:p.slot,
        x:x+p.dx,y:F.mainY+T*.5,z:z+p.dz,dx:p.dx,dz:p.dz}));
      for(const p of initialBase){
        if(Math.abs(p.x)>F.mainHalf-R||p.z<F.mainBack+R||p.z>F.mainLip-R*.28||
           Math.abs(p.x)<F.carriageHalf+R&&p.z<carriageZ+R||
           holes.some(h=>contains(h,p.x,p.z))||
           coins.some(c=>c.stage==='main'&&c.y<F.mainY+.15&&Math.hypot(c.x-p.x,c.z-p.z)<D-.001))
          return {ok:false,reason:'blocked-placement'};
      }
      if(map.some(p=>Math.abs(x+p.dx)>F.mainHalf-R||z+p.dz>F.mainLip+R*.05))
        return {ok:false,reason:'blocked-placement'};
      const upper=Object.freeze(map.map(item=>Object.freeze({dx:item.dx,dz:item.dz,row:item.row,slot:item.slot,
        under:Object.freeze(Array.isArray(item.under)?item.under.slice():[])})));
      const assigned=Object.freeze(order.slice(pads.length));
      const config=Object.freeze({id:towerId,baseKey:initialBase[0].key,bases:Object.freeze(initialBase.slice()),
        ids:assigned,x,y:F.mainY+T*.5,z,count:order.length,fixedStep:H,layout:upper,supports:Object.freeze(supportsSorted.map(p=>Object.freeze({...p}))),
        reference:Object.freeze({radius:R,diameter:D,thickness:T,gravity:G0}),geometry:F,seed});
      let adapter;
      try{adapter=makeTower(config);}catch(_){return {ok:false,reason:'unsupported-layout'};}
      if(!adapter||typeof adapter.tick!=='function')return {ok:false,reason:'unsupported-layout'};
      // From this point all capacities, shapes, coordinates, IDs and adapter
      // construction have passed. There is no internal award or partial insert.
      const bases=initialBase.map(p=>newCoin('built',p.x,p.y,p.z,'main','main',{towerBase:towerId,tone:3,finish:'silver'},p.key));
      const parts=upper.map((p,i)=>newCoin('built',x+p.dx,F.mainY+T*(p.row+.5),z+p.dz,'shaft','tower',
        {towerBase:towerId,tone:3,finish:'silver'},assigned[i]));
      const base=bases[0];
      const manifest=Object.freeze(order.map(medalId=>Object.freeze({medalId,amount:1})));
      registerRig({id:towerId,base,bases,parts,ids:new Set(assigned),adapter,released:0,phase:'standing',lastTipped:null});
      record('tower-built',base,{id:'tower-built:'+towerId,towerId,pieces:manifest});
      return Object.freeze({ok:true,status:'registered',session,tick:frame,towerId,pieces:manifest});
    }
    const normalY=p=>Math.abs(Math.cos(p.tilt)*Math.cos(p.bank));
    function radiusY(p){const y=normalY(p);return T*.5*y+R*Math.sqrt(Math.max(0,1-y*y));}
    function touchPlane(p,old,y,support){
      const r=radiusY(p);
      if(p.y>y+r+1e-8||old.y<y+r-.030)return false;
      // Only the crossed vertical plane is projected out. No position change
      // along x/z when a medallion lands or leaves either supporting surface.
      peaks.stationaryPlaneCorrection=Math.max(peaks.stationaryPlaneCorrection,y+r-p.y);
      p.y=y+r;p.support=support;p.stackKey=null;
      if(p.vy<-.59){
        p.vy*=-.12;p.roll=(p.roll-.37)*.55;
      }else{
        p.vy=0;p.roll=(p.roll-p.tilt*30*H)*.88;p.angular=(p.angular-p.bank*22*H)*.91;
        p.tilt=approach(p.tilt,0,H*.68);p.bank=approach(p.bank,0,H*.60);p.y=y+radiusY(p);
      }
      return true;
    }
    function edge(p,old,oldFace){
      if(p.stage==='carrier'&&p.z>carriageZ+R*.27&&old.z<=oldFace+R*.27){
        p.stage='upper-air';p.support=null;p.stackKey=null;wake(p);p.vy=Math.min(0,p.vy);
        p.roll+=.42+Math.abs(p.vz)*.57;
        record('carrier-edge',p,{oldZ:old.z,oldCarriageZ:oldFace,rideDistance:p.rideDistance,rideForward:p.rideForward,rideBackward:p.rideBackward,rideTurns:p.rideTurns});
      }
      if(p.stage==='main'&&p.support==='main'&&p.z>F.mainLip-R*.50&&p.vz>.18)
        p.roll+=clamp((p.z-F.mainLip+R*.50)/R,0,1)*4.8*H;
      if(p.stage==='main'&&p.z>F.mainLip+R*.27&&old.z<=F.mainLip+R*.27){
        p.stage='lower-air';p.support=null;p.stackKey=null;wake(p);p.vy=Math.min(0,p.vy);p.roll+=.65+Math.max(0,p.vz)*.44;
        record('main-edge',p,{oldZ:old.z,lip:F.mainLip});
      }
    }
    function face(p,old,oldFace){
      // The solid volume below the moving ceiling is the very same linear
      // carriage. It does not chase separately, and cannot pull the coins
      // on its backstroke. The passed face is literally the top edge above.
      const target=carriageZ+R,signedBefore=old.z-(oldFace+R);
      if(Math.abs(p.x)>F.carriageHalf+R*.32||p.y-radiusY(p)>F.carriageY-.013||
        signedBefore<-.006||p.z>=target||p.vz>=velocity+.010)return;
      wake(p,'swept-carriage-contact');
      // Only a body approaching the one-sided swept face is constrained. A
      // body already behind it can't be projected across the whole plate.
      p.z=target;
      if(velocity<=0){
        p.vz=Math.max(p.vz,velocity+(velocity-p.vz)*.08);
        return; // no forward drive on the return stroke
      }
      p.vz=Math.max(p.vz,velocity*.94);
      p.roll+=.085;contacts++;
      if(p.stage==='main'){
        if(p.towerBase){
          if(!towerContacts.has(p.key))towerContacts.set(p.key,[]);
          towerContacts.get(p.key).push(Object.freeze({tick:frame,other:'single-carriage',x:p.x,y:p.y,z:p.z,
            nx:0,nz:1,impulse:velocity,type:'carriage-face'}));
        }
        peaks.lowerDirect=Math.max(peaks.lowerDirect,p.vz);
        p.drivenBy=p.key;p.linkFrame=frame;
        if(!p.firstMainPush){
          p.firstMainPush=true;
          record('same-face-contact',p,{surface:'single-carriage-front',oldCarriageZ:oldFace});
        }
      }
    }
    function touchStripper(p,old){
      if(!stripper||p.stage!=='carrier')return;
      const w=F.fixedStripper, r=radiusY(p);
      if(Math.abs(p.x)>w.xHalf+R||p.y-r>w.topY||p.y+r<w.baseY)return;
      const front=w.z+R,back=w.z-R;
      const cameFromFront=old.z>=front-1e-7&&p.z<front&&p.vz<0;
      const cameFromBack=old.z<=back+1e-7&&p.z>back&&p.vz>0;
      if(!cameFromFront&&!cameFromBack)return;
      const incoming=p.vz;
      p.z=cameFromFront?front:back;p.vz*=-.09;
      p.strips=(p.strips||0)+1;
      record('cover-stripper-contact',p,{direction:cameFromFront?'retreat':'advance',
        fixedZ:w.z,oldZ:old.z,incomingZSpeed:incoming,id:p.key+':strip:'+p.strips});
    }
    function guideContact(p,old){
      if(p.stage!=='entry'||Math.abs(p.x)>GUIDE.halfWidth||p.z<GUIDE.backZ||p.z>GUIDE.frontZ)return;
      const floor=z=>GUIDE.y-GUIDE.slope*(z-GUIDE.center);
      const r=radiusY(p),a=old.y-floor(old.z)-r,b=p.y-floor(p.z)-r;
      if(a<0||b>0||p.vy>=0)return;
      const inv=1/Math.sqrt(1+GUIDE.slope*GUIDE.slope),ny=inv,nz=GUIDE.slope*inv;
      const vn=p.vy*ny+p.vz*nz;
      if(vn>=0)return;
      // An actual gravity-fed, inclined guide above the moving shelf.
      // A normal-only, energy-dissipating impact redirects the drop.
      const impulse=-(1+GUIDE.bounce)*vn;
      p.vy+=impulse*ny;p.vz+=impulse*nz;
      p.y+=-b*inv*ny;p.z+=-b*inv*nz;
      const sequence=p.guideContact=(p.guideContact||0)+1;
      if(sequence===1)record('guide-contact',p,{impulse});
    }
    function touchStackSwept(p,old){
      if((p.stage!=='entry'&&p.stage!=='upper-air')||p.vy>=0||old.y<=p.y)return false;
      const entering=p.stage==='entry',surface=entering?'carrier':'main',r=radiusY(p),dy=old.y-p.y;
      let best=null;
      for(const q of coins){
        if(q===p||q.stage!==surface||q.y>=old.y-.003||
          Math.abs(p.x-q.x)>D||Math.abs(p.z-q.z)>D||
          Math.abs(q.tilt)+Math.abs(q.bank)>.32)continue;
        const y=q.y+radiusY(q)+r;
        if(old.y<y-.002||p.y>y)continue;
        const t=clamp((old.y-y)/dy,0,1);
        const x=old.x+(p.x-old.x)*t,z=old.z+(p.z-old.z)*t;
        if(Math.hypot(x-q.x,z-q.z)>D*.74)continue;
        if(!best||t<best.t)best={q,y,t,x,z};
      }
      if(!best)return false;
      const q=best.q,incoming=p.vy;
      // At the first contacted layer the closing normal speed is dissipated;
      // no horizontal impulse or move to a prescribed location.
      p.y=best.y;p.vy=Math.max(q.vy,0);p.support='stack';p.stackKey=q.key;p.priorStack=q.key;
      p.roll*=.78;p.angular*=.78;
      p.stage=surface;if(!entering)p.mainEntry=frame;
      profile.sweptStackLandings=(profile.sweptStackLandings||0)+1;
      record(entering?'land-carriage':'land-main',p,{support:'stack',stackKey:q.key,
        fixedImpactFraction:best.t,verticalBeforeImpact:incoming,ceilingY:best.y});
      return true;
    }
    function registerRig(rig){
      rigs.push(rig);
      // Read physical ownership, not tower provenance. Once released, the
      // upper medals keep their original ID and tower attribution forever.
      const pads=liftPadRigs??=new WeakMap();
      if(rig.bases)for(const base of rig.bases)pads.set(base,rig);
      else pads.set(rig.base,rig);
    }
    function protectedFromLiftSweep(p){
      if(!shaftCount)return false;
      while(p){
        // Pending packets still belong to the shaft until actual free-body
        // admission. Only live load-bearing pads protect free bodies.
        if(p.stage==='shaft')return true;
        if(p.stage!=='main'&&p.stage!=='carrier')return false;
        const rig=liftPadRigs?.get(p);
        if(rig?.ids.size){
          const n=rig.lastAudit?.rigged;
          if(!Number.isSafeInteger(n)||n!==0)return true;
        }
        // A currently verified stack can pass support up from a live pad.
        // A historical priorStack (or a moved-away neighbour) cannot.
        const q=p.support==='stack'?registry.get(p.stackKey):null;
        if(!q||q.stage!==p.stage||q.y>=p.y||
          Math.hypot(p.x-q.x,p.z-q.z)>D*.74||
          Math.abs(p.y-(q.y+(radiusY(p)+radiusY(q))*.995))>.007)return false;
        p=q;
      }
      return false;
    }
    function liftSweepProtected(key){
      const p=!closed?registry.get(key):null;
      return p?protectedFromLiftSweep(p):undefined;
    }
    // Signed one-sided collision against the real low lift clearance blade.
    // Bounds come from cabinet geometry; never teleports or credits bodies.
    function setLiftSafetyHold(active){liftSafetyHold=active===true;}
    function setLiftSweep(oldZ,z){
      const q=F.liftSweep,d=z-oldZ;
      if(!Number.isFinite(oldZ)||!Number.isFinite(z)||oldZ<q.rearZ-1e-8||z>q.frontZ+1e-8||d<0||d>.009)return false;
      sweepStep={...q,oldZ,z,vz:d/H};return true;
    }
    function clearanceContact(p,oldZ,held){
      const q=sweepStep;
      if(!q||held?.has(p)||p.stage!=='main'&&p.stage!=='upper-air'||p.y-radiusY(p)>q.y1||
        p.y+radiusY(p)<q.y0)return;
      const x=Math.max(0,Math.abs(p.x-q.x)-q.halfWidth);
      if(x>=R)return;
      const rr=Math.sqrt(R*R-x*x),prior=q.oldZ+rr,target=q.z+rr;
      if(oldZ<prior-.005||p.z>=target||p.vz>q.vz+.015)return;
      wake(p,'lift-clearance-blade');
      p.z=target;p.vz=Math.max(p.vz,q.vz*.92);
      if(!p.sweptOnce){p.sweptOnce=true;record('lift-clearance-contact',p,{support:'physical-blade',speed:q.vz});}
    }
    function move(p,oldFace,reversal){
      if(p.stage==='checker-air'){dropChecker(p);return;}
      if(p.stage==='checker-received')return;
      if(p.asleep){
        const supportAwake=p.support==='stack'&&!registry.get(p.stackKey)?.asleep;
        const meetsNose=velocity>0&&p.stage==='main'&&p.z>=oldFace-R*.64&&p.z<=carriageZ+R&&
          Math.abs(p.x)<=F.carriageHalf+R*.32;
        if(supportAwake||meetsNose)wake(p,supportAwake?'support-moved':'approaching-swept-face');else return;
      }
      profile.moveCalls++;
      const old={x:p.x,y:p.y,z:p.z};
      const wasSupport=p.support;
      p.preVerticalY=old.y;
      p.priorStack=wasSupport==='stack'?p.stackKey:null;
      const on=wasSupport==='carrier'||wasSupport==='stack'&&p.stage==='carrier';
      const stopped=wasSupport==='main'||wasSupport==='stack'&&p.stage==='main';
      if(on){
        p.vz=approach(p.vz,velocity,traction*H);
        p.vx=approach(p.vx,0,1.9*H);
      }else if(stopped){
        p.vz=approach(p.vz,0,mainDrag*H);p.vx=approach(p.vx,0,mainDrag*H);
      }
      p.support=null;p.stackKey=null;
      p.x+=p.vx*H;p.z+=p.vz*H;p.vy-=G0*H;p.y+=p.vy*H;
      p.tilt=clamp(p.tilt+p.roll*H,-1.47,1.47);p.bank=clamp(p.bank+p.angular*H,-.8,.8);
      p.spin=(p.spin+(p.roll+p.angular)*H+TAU)%TAU;
      guideContact(p,old);
      touchStackSwept(p,old);
      if(p.stage==='carrier'||p.stage==='entry'){
        touchStripper(p,old);
        const rear=carriageZ-F.carriageDepth;
        if(p.stage==='carrier'&&p.z<rear+R&&old.z>oldFace-F.carriageDepth-R*.65){
          p.z=rear+R;p.vz=Math.max(velocity,p.vz); // moving rear is part of the same solid
        }
        if(p.z<=carriageZ+R*.27&&p.z>=rear-R*.12&&touchPlane(p,old,F.carriageY,'carrier')){
          if(p.stage==='entry'){p.stage='carrier';record('land-carriage',p,{support:'carrier'});}
          if(on){
            const travelZ=p.z-old.z;
            p.rideDistance+=Math.abs(travelZ);
            p.rideForward+=Math.max(0,travelZ);p.rideBackward+=Math.max(0,-travelZ);
            travel+=Math.abs(travelZ);
            if(reversal){p.rideTurns++;record('ride-reversal',p,{support:'carrier',velocity});}
          }
        }
      }else if(p.stage==='main'||p.stage==='upper-air'){
        face(p,old,oldFace);
        if(p.z<=F.mainLip+R*.27&&touchPlane(p,old,F.mainY,'main')&&p.stage==='upper-air'){
          p.stage='main';p.mainEntry=frame;record('land-main',p,{support:'main'});
        }
      }else if(p.stage==='lower-air'){
        if(p.z>F.end-R){p.z=F.end-R;p.vz*=-.20;}
        if(touchPlane(p,old,F.receiveY,'receiver')){
          p.stage='outlet';p.lane=p.x< -F.mouthX?'left':p.x>F.mouthX?'right':'center';
          p.vx=p.vy=p.vz=0;p.tilt=p.bank=0;lanes[p.lane]++;record('outlet',p,{support:'receiver',lane:p.lane});
        }
      }
      if(p.stage==='main'&&p.z<F.mainBack+R){
        p.z=F.mainBack+R;p.vz=Math.max(0,p.vz)*.16; // fixed rear guard, not part of the carriage pose
      }
      const wide=(p.stage==='carrier'||p.stage==='entry')?F.carriageHalf:F.mainHalf;
      if(Math.abs(p.x)>wide-R){p.x=clamp(p.x,-wide+R,wide-R);p.vx*=-.18;}
      edge(p,old,oldFace);
    }
    function stackAlternative(high,low,stand){
      const xx=clamp(Math.floor((high.x+1.49)/CELL),0,GRID_X-1),zz=clamp(Math.floor((high.z+.36)/CELL),0,GRID_Z-1);
      const prior=high.preVerticalY??high.y;
      for(let iz=Math.max(0,zz-1);iz<=Math.min(GRID_Z-1,zz+1);iz++)
      for(let ix=Math.max(0,xx-1);ix<=Math.min(GRID_X-1,xx+1);ix++)
      for(let j=stackGrid[iz*GRID_X+ix];j>=0;j=stackNext[j]){
        const p=coins[j];
        if(p===high||p===low||p.stage!==low.stage||p.y<=low.y+T*.33||p.y>=prior-T*.20||
          Math.hypot(p.x-high.x,p.z-high.z)>D*.73||
          Math.abs(p.tilt)+Math.abs(high.tilt)+Math.abs(p.bank)+Math.abs(high.bank)>.39)continue;
        const top=p.y+(radiusY(high)+radiusY(p))*.995;
        // Select only a real higher support whose plane the medal crossed,
        // or was resting on, this step. No position/velocity is set here.
        if(top>stand+T*.33&&prior>=top-.0026&&high.y<=top+.004)return true;
      }
      return false;
    }
    function stackClaim(lower,upper,target){
      let reservations=stackClaims.get(lower.key);
      if(!reservations){reservations=[];stackClaims.set(lower.key,reservations);}
      for(const taken of reservations){
        if(taken.p===upper||Math.abs(taken.y-target)>.0044||
          Math.hypot(taken.p.x-upper.x,taken.p.z-upper.z)>=D-.0007)continue;
        // Distinct degrees of support on one host are allowed only if their
        // actual cylinder footprints do not overlap in the same plane.
        const old=taken.p.stackKey||taken.p.priorStack;
        if(old!==lower.key||Math.hypot(taken.p.x-lower.x,taken.p.z-lower.z)>D*.74)continue;
        profile.stackClaimConflicts=(profile.stackClaimConflicts||0)+1;
        return false;
      }
      if(!reservations.some(q=>q.p===upper))reservations.push({p:upper,y:target});
      return true;
    }
    function contactPairs(){
      stackGrid.fill(-1);stackClaims.clear();
      for(const p of coins){
        const under=registry.get(p.stackKey||p.priorStack);
        if(!under||p.stage!==under.stage||Math.hypot(p.x-under.x,p.z-under.z)>D*.73)continue;
        const target=under.y+(radiusY(under)+radiusY(p))*.995;
        if(Math.abs(target-p.y)<.007)stackClaim(under,p,target);
      }
      for(let j=0;j<coins.length;j++){
        const p=coins[j];if(p.stage!=='main'&&p.stage!=='carrier')continue;
        const xx=clamp(Math.floor((p.x+1.49)/CELL),0,GRID_X-1),zz=clamp(Math.floor((p.z+.36)/CELL),0,GRID_Z-1);
        const bucket=zz*GRID_X+xx;stackNext[j]=stackGrid[bucket];stackGrid[bucket]=j;
      }
      budget.fill(.022);
      heads.fill(-1);
      for(let i=0;i<coins.length;i++){
        const p=coins[i];if(p.stage==='outlet'||p.stage==='checker-air'||p.stage==='checker-received')continue;
        const x=clamp(Math.floor((p.x+1.49)/CELL),0,GRID_X-1),z=clamp(Math.floor((p.z+.36)/CELL),0,GRID_Z-1);
        candidate.length=0;
        for(let iz=Math.max(0,z-1);iz<=Math.min(GRID_Z-1,z+1);iz++)
          for(let ix=Math.max(0,x-1);ix<=Math.min(GRID_X-1,x+1);ix++)
            for(let j=heads[iz*GRID_X+ix];j>=0;j=nextSlot[j])candidate.push(j);
        // Match the fixed input/index ordering; elapsed milliseconds are
        // instrumentation only and can never change or shuffle a contact.
        candidate.sort((a,b)=>a-b);
        for(const j of candidate){
          const q=coins[j];profile.broadChecks++;
          if((p.asleep&&q.asleep)||Math.abs(p.y-q.y)>.104)continue;
          let dx=p.x-q.x,dz=p.z-q.z,d2=dx*dx+dz*dz;
          if(d2>=D*D)continue;
          profile.narrowChecks++;
          const h0=radiusY(p)+radiusY(q),dy=Math.abs(p.y-q.y);
          if(dy>h0+.006)continue;
          const close=d2<D*D*.54,flat=Math.abs(p.tilt)+Math.abs(q.tilt)+Math.abs(p.bank)+Math.abs(q.bank)<.38;
          const coPlanar=p.stage===q.stage&&(p.stage==='main'||p.stage==='carrier');
          const landingOnPile=(p.stage==='upper-air'&&q.stage==='main')||(q.stage==='upper-air'&&p.stage==='main')||
            (p.stage==='entry'&&q.stage==='carrier')||(q.stage==='entry'&&p.stage==='carrier');
          if(close&&flat&&dy>T*.40&&(coPlanar||landingOnPile)){
            const high=p.y>=q.y?p:q,low=high===p?q:p,stand=low.y+h0*.995;
            if(high.vy<=.15&&high.y>=stand-.013&&high.y<=stand+.004){
              if(stackAlternative(high,low,stand))continue;
              const preferred=registry.get(high.stackKey||high.priorStack);
              if(preferred&&preferred!==low&&preferred.stage===low.stage&&preferred.y>low.y+T*.40&&
                 Math.hypot(preferred.x-high.x,preferred.z-high.z)<D*.70){
                const home=preferred.y+(radiusY(preferred)+radiusY(high))*.995;
                if(high.y>=home-.009&&high.y<=home+.006)continue;
              }
              if(stackClaim(low,high,stand)){
              if(Math.abs(high.y-stand)>.003)wake(high);
              if(high.asleep&&(
                Math.abs(high.y-stand)>.00002||Math.abs(low.vx)+Math.abs(low.vz)>.003))
                wake(high,'stack-contact');
              if(!high.asleep){
                high.y=stand;high.vy=Math.max(0,low.vy*.55);
                high.vz=approach(high.vz,low.vz,H*1.6);high.vx=approach(high.vx,low.vx,H*1.6);
              }
              if(!high.asleep){
                high.roll*=.82;high.angular*=.84;
                high.tilt=approach(high.tilt,low.tilt,H*.42);high.bank=approach(high.bank,low.bank,H*.42);
              }
              if(high.stage==='upper-air'){
                high.stage='main';high.mainEntry=frame;
                record('land-main',high,{support:'stack',stackKey:low.key});
              }else if(high.stage==='entry'){
                high.stage='carrier';
                record('land-carriage',high,{support:'stack',stackKey:low.key});
              }
              high.support='stack';high.stackKey=low.key;profile.stackSupports++;
              continue;
              }
            }
          }
          profile.physicalContacts++;
          if(d2<1e-10){dx=0;dz=1;d2=1;}
          const d=Math.sqrt(d2),nx=dx/d,nz=dz/d;
          const beforeP={z:p.z},beforeQ={z:q.z};
          const actual=Math.hypot(p.x-q.x,p.z-q.z);
          const correction=clamp((D-actual-.0005)*.46,0,.018);
          peaks.projectedPairOffset=Math.max(peaks.projectedPairOffset,correction);
          const kp=Math.min(correction,budget[i]),kq=Math.min(correction,budget[j]);
          function separate(u,xd,zd){
            if(u.stage==='carrier'||u.stage==='main')return shiftLimited(u,xd,zd);
            u.x+=xd;u.z+=zd;return Math.hypot(xd,zd);
          }
          const am=separate(p,nx*kp,nz*kp),bm=separate(q,-nx*kq,-nz*kq);
          budget[i]-=am;budget[j]-=bm;
          if(am>.0009||am>1e-9&&p.asleep)wake(p,'coin-penetration-contact');
          if(bm>.0009||bm>1e-9&&q.asleep)wake(q,'coin-penetration-contact');
          const rel=(p.vx-q.vx)*nx+(p.vz-q.vz)*nz;
          if(rel<0){
            const impulse=Math.min(.32,-rel*.51),pAdvance=nz*impulse,qAdvance=-pAdvance;
            peaks.pairImpulse=Math.max(peaks.pairImpulse,impulse);
            if(impulse>.015||impulse>.00005&&p.asleep)wake(p,'coin-impulse');
            if(impulse>.015||impulse>.00005&&q.asleep)wake(q,'coin-impulse');
            if(!p.asleep){p.vx+=nx*impulse;p.vz+=pAdvance;}
            if(!q.asleep){q.vx-=nx*impulse;q.vz+=qAdvance;}
            if(p.stage==='main'&&q.stage==='main'&&Math.abs(pAdvance)>.016){
              const to=pAdvance>0?p:q,from=to===p?q:p,delta=Math.abs(pAdvance);
              if(from.drivenBy&&frame-from.linkFrame<=18&&from.z<to.z-.008){
                const id=from.key+'>'+to.key;
                peaks.lowerChain=Math.max(peaks.lowerChain,delta);
                to.drivenBy=from.drivenBy;to.linkFrame=frame;
                if(!seenLinks.has(id)){
                  seenLinks.add(id);transfers++;
                  forceLinks.push({id,from:from.key,to:to.key,directSource:from.drivenBy,tick:frame,
                    sourceTick:from.linkFrame,deltaForward:delta,carriageZ,carriageVelocity:velocity,
                    fromZ:from.z,toZ:to.z});
                }
              }
            }
            if(coPlanar){if(!p.asleep)p.angular-=nx*impulse*.42;if(!q.asleep)q.angular+=nx*impulse*.38;}
            if(impulse>.005)for(const [base,other,sense] of [[p,q,1],[q,p,-1]]){
              if(!base.towerBase)continue;
              if(!towerContacts.has(base.key))towerContacts.set(base.key,[]);
              towerContacts.get(base.key).push(Object.freeze({tick:frame,other:other.key,x:base.x,y:base.y,z:base.z,
                nx:nx*sense,nz:nz*sense,impulse,type:'free-medal'}));
            }
          }
          edge(p,beforeP,carriageZ);edge(q,beforeQ,carriageZ);
        }
        const bucket=z*GRID_X+x;nextSlot[i]=heads[bucket];heads[bucket]=i;
      }
    }
    function liftProjectionFraction(p,x,z,xx,zz){
      const blade=sweepStep,L=blade.halfWidth;
      const u=x-blade.x,v=z-blade.z,dx=xx-x,dz=zz-z;
      // This one-sided solid is active only in the already-authorized
      // forward blade step. Never recover bodies that started behind it.
      if(v<0||Math.min(v,v+dz)>=R||
        Math.min(u,u+dx)>L+R||Math.max(u,u+dx)<-L-R||
        liftSweepHolds?.has(p))return 1;
      const vertical=radiusY(p);
      if(p.y-vertical>blade.y1||p.y+vertical<blade.y0)return 1;
      const epsilon=1e-12;
      const over=Math.max(0,Math.abs(u)-L);
      if(over<R&&v<Math.sqrt(R*R-over*over)-epsilon)return 1;
      if(shaftCount&&protectedFromLiftSweep(p))return 1;
      const magnitude=dx*dx+dz*dz;
      if(!magnitude)return 1;
      let first=1;
      // Straight section, then the two rounded medal-center envelopes.
      // Return a fraction of the requested separation, never a new push.
      if(dz<0&&v>=R-epsilon){
        const t=v<R?0:(R-v)/dz;
        if(t>=0&&t<first&&Math.abs(u+dx*t)<=L+epsilon)first=Math.max(0,t);
      }
      for(let side=-1;side<=1;side+=2){
        const sx=u-side*L,along=sx*dx+v*dz;
        const disc=along*along-magnitude*(sx*sx+v*v-R*R);
        if(along>=0||disc<=0)continue;
        let t=(-along-Math.sqrt(disc))/magnitude;
        if(t<0&&Math.abs(sx*sx+v*v-R*R)<=2*R*epsilon)t=0;
        if(t<0||t>=first||side*(u+dx*t)<L-epsilon||v+dz*t<-epsilon)continue;
        first=Math.max(0,t);
      }
      return first;
    }
    function shiftLimited(p,dx,dz){
      const x=p.x,z=p.z,stage=p.stage,half=stage==='main'?F.mainHalf:F.carriageHalf;
      let xx=clamp(x+dx,-half+R,half-R);
      let back=stage==='main'?F.mainBack+R:carriageZ-F.carriageDepth+R;
      if(stage==='main'&&Math.abs(x)<=F.carriageHalf&&z>=carriageZ+R-.012&&z<carriageZ+2*R)
        back=Math.max(back,carriageZ+R-.003);
      let zz=Math.max(Math.min(z,back),z+dz);
      if(sweepStep&&stage==='main'){
        const fraction=liftProjectionFraction(p,x,z,xx,zz);
        if(fraction<1){xx=x+(xx-x)*fraction;zz=z+(zz-z)*fraction;}
      }
      const moved=Math.hypot(xx-x,zz-z);
      if(p.asleep&&moved<.00007)return 0; // leave sleeping coordinates exactly unchanged
      p.x=xx;p.z=zz;return moved;
    }
    function solveSameLayer(){
      // Positional contact solve after the moving-body impulse pass and the
      // floor projection. The worst prior fault was two nearly motionless
      // medals, one sleeping, on the exact same lower plane. This correction
      // never sets velocity or wakes a medal unless another body touches it.
      for(let iter=0;iter<contactIterations;iter++){
        heads.fill(-1);
        let moved=0;
        for(let i=0;i<coins.length;i++){
          const p=coins[i];
          if(p.stage!=='main'&&p.stage!=='carrier')continue;
          const x=clamp(Math.floor((p.x+1.49)/CELL),0,GRID_X-1),z=clamp(Math.floor((p.z+.36)/CELL),0,GRID_Z-1);
          for(let zi=Math.max(0,z-1);zi<=Math.min(GRID_Z-1,z+1);zi++)
          for(let xi=Math.max(0,x-1);xi<=Math.min(GRID_X-1,x+1);xi++)
          for(let j=heads[zi*GRID_X+xi];j>=0;j=nextSlot[j]){
            const q=coins[j];profile.positionalCandidates++;
            if(p.stage!==q.stage||Math.abs(p.y-q.y)>.0036||
              Math.abs(p.tilt)+Math.abs(q.tilt)+Math.abs(p.bank)+Math.abs(q.bank)>.18)continue;
            const dx=p.x-q.x,dz=p.z-q.z,d2=dx*dx+dz*dz,limit=D-.0007;
            if(d2>=limit*limit)continue;
            const dist=Math.sqrt(d2),error=limit-dist;
            if(p.asleep&&q.asleep&&error<.006)continue;
            const nx=dist>1e-7?dx/dist:0,nz=dist>1e-7?dz/dist:1;
            const kick=Math.min(.013,error*.49);
            const beforeP={z:p.z},beforeQ={z:q.z};
            const kp=Math.min(kick,budget[i]),kq=Math.min(kick,budget[j]);
            const a=shiftLimited(p,nx*kp,nz*kp),b=shiftLimited(q,-nx*kq,-nz*kq);
            budget[i]-=a;budget[j]-=b;
            if(a>1e-9&&p.asleep){profile.positionalWake++;wake(p,'measured-coplanar-overlap');}
            else if(a>.0007)wake(p,'measured-coplanar-overlap');
            if(b>1e-9&&q.asleep){profile.positionalWake++;wake(q,'measured-coplanar-overlap');}
            else if(b>.0007)wake(q,'measured-coplanar-overlap');
            if(a+b<.00005)continue;
            profile.positionalCorrections++;moved++;
            edge(p,beforeP,carriageZ);edge(q,beforeQ,carriageZ);
          }
          if(p.stage==='main'||p.stage==='carrier'){
            const bucket=z*GRID_X+x;nextSlot[i]=heads[bucket];heads[bucket]=i;
          }
        }
        if(!moved)break;
      }
    }
    function supportAuditAndSleep(p){
      if(p.stage!=='main'&&p.stage!=='carrier')return;
      const isDeck=p.stage==='main',floor=(isDeck?F.mainY:F.carriageY)+radiusY(p);
      if(p.y<floor){
        peaks.maxResidualBelowPlane=Math.max(peaks.maxResidualBelowPlane,floor-p.y);
        if(floor-p.y>.012)peaks.deepOcclusionCorrections++;
        // Positive material support projection only. Count it separately;
        // false below-floor stability is not accepted as a good run.
        p.y=floor;p.vy=Math.max(0,p.vy);
        if(!p.support)p.support=p.stage;
      }
      if(p.asleep||!isDeck)return;
      const stable=(p.support==='main'||p.support==='stack'&&registry.get(p.stackKey)?.asleep)&&
          Math.abs(p.vx)+Math.abs(p.vz)+Math.abs(p.vy)<.006&&
          Math.abs(p.tilt)+Math.abs(p.bank)+Math.abs(p.roll)+Math.abs(p.angular)<.012;
      p.quiet=stable?p.quiet+1:0;
      if(p.quiet>=82){p.asleep=true;p.vx=p.vz=p.vy=p.roll=p.angular=0;profile.sleeps++;}
    }
    function readTowerBase(p){
      return Object.freeze({key:p.key,x:p.x,y:p.y,z:p.z,vx:p.vx,vy:p.vy,vz:p.vz,spin:p.spin,tilt:p.tilt,
        bank:p.bank,roll:p.roll,angular:p.angular,stackKey:p.stackKey,
        stage:p.stage,support:p.support,drivenBy:p.drivenBy,linkFrame:p.linkFrame});
    }
    function updateTowers(){
      if(!shaftCount)return;
      for(const rig of rigs){
        if(!rig.ids.size)continue;
        const input=Object.freeze({
          tick:frame,dt:H,geometry:F,freeBudget:Math.max(0,max-coins.length-supplyStats.pendingMedals),carriageZ,carriageVelocity:velocity,base:readTowerBase(rig.base),
          bases:Object.freeze((rig.bases||[rig.base]).map(readTowerBase)),
          contacts:Object.freeze((rig.bases||[rig.base]).flatMap(base=>
            (towerContacts.get(base.key)||[]).map(hit=>Object.freeze({...hit,baseKey:base.key}))))
        });
        const raw=rig.adapter.tick(input);
        const observed=typeof rig.adapter.inspect==='function'?rig.adapter.inspect():null;
        const res=Array.isArray(raw)?{release:raw,poses:rig.adapter.poses(),
          phase:observed?.phase||observed?.state||rig.phase}:raw;
        rig.lastAudit=observed;
        if(stagedTowerAdmission&&res?.release?.length>input.freeBudget)throw Error('staged tower exceeded the free-body capacity');
        if(!res||!Array.isArray(res.poses)||!Array.isArray(res.release))
          throw Error('tower adapter failed the fixed-step contract');
        const keys=new Set();
        for(const p of [...res.poses,...res.release]){
          if(!p||typeof p.key!=='string'||keys.has(p.key)||!rig.ids.has(p.key)||
             ![p.x,p.y,p.z,p.vx,p.vy,p.vz,p.tilt,p.bank,p.spin].every(Number.isFinite)||
             Math.abs(p.x)>F.mainHalf+.14||p.y<F.receiveY-.015||p.y>3.0||
             p.z<F.mainBack-.16||p.z>F.end+.08){
            throw Error('unsafe tower member pose or duplicate release');
          }
          const before=registry.get(p.key);
          if(before.stage!=='shaft'||Math.hypot(p.x-before.x,p.y-before.y,p.z-before.z)>.19)
            throw Error('tower member vanished or made a pose jump');
          keys.add(p.key);
        }
        if(keys.size!==rig.ids.size)throw Error('partial rig update omitted a funded ID');
        const assign=(pose)=>{
          const p=registry.get(pose.key);
          for(const k of ['x','y','z','vx','vy','vz','tilt','bank','spin'])p[k]=pose[k];
          for(const key of ['roll','angular'])if(Number.isFinite(pose[key]))p[key]=pose[key];
          return p;
        };
        for(const p of res.poses)assign(p);
        if(typeof res.phase==='string'&&res.phase!==rig.phase){
          rig.phase=res.phase;
          record('shaft-'+({standing:'standing',sliding:'sliding',leaning:'leaning',falling:'falling',released:'released'}[res.phase]||'pose'),
            rig.base,{assembly:rig.id,id:rig.base.key+':phase:'+frame});
        }
        if(res.release.length&&!rig.lastTipped){
          record('shaft-release',rig.base,{assembly:rig.id,parts:res.release.map(p=>p.key)});
          rig.lastTipped=frame;
        }
        for(const pose of res.release){
          const p=assign(pose);rig.ids.delete(p.key);shaftCount--;rig.released++;p.support=null;p.stackKey=null;
          p.stage=p.z>F.mainLip+R*.27?'lower-air':'main';
          p.asleep=false;p.quiet=0;
          coins.push(p);
          record('shaft-piece-release',p,{assembly:rig.id,supportedBy:rig.base.key});
          if(p.stage==='lower-air')record('main-edge',p,{via:'shaft-over-front',lip:F.mainLip});
        }
      }
    }
    function step(){
      frame++;
      towerContacts.clear();
      checkerBefore=catcher?new Map(coins.filter(p=>p.stage==='main').map(p=>[p.key,{x:p.x,z:p.z,stage:p.stage}])):null;
      const old=carriageZ,prev=velocity;
      if(motor&&!liftSafetyHold){motorTicks++;phase=(phaseOffset+motorTicks*H/F.period)%1;}
      carriageZ=faceAt(phase);velocity=(carriageZ-old)/H;
      const reversal=sign(prev)!==0&&sign(velocity)!==0&&sign(prev)!==sign(velocity);
      if(reversal)turn++;
      // Movement clears stackKey before recreating contacts. The blade
      // must respect the same live support witness that admitted this step.
      let held=null;
      if(sweepStep&&shaftCount){
        held=liftSweepHolds??=new Set();
        for(const p of coins)if(protectedFromLiftSweep(p))held.add(p);
      }
      for(const p of coins)if(p.stage!=='outlet'){const before=p.z;move(p,old,reversal);clearanceContact(p,before,held);}
      if(coins.length>1)contactPairs();
      for(const p of coins){
        const w=p.stage==='carrier'||p.stage==='entry'?F.carriageHalf:F.mainHalf;
        if(Math.abs(p.x)>w-R){
          const limit=clamp(p.x,-w+R,w-R);
          if(!p.asleep||Math.abs(limit-p.x)>.00007){wake(p,'side-wall-contact');p.x=limit;p.vx*=-.16;}
        }
        supportAuditAndSleep(p);
      }
      solveSameLayer();
      held?.clear();
      startCheckerFalls();
      // The orb consumes the exact same end-of-step velocities as the
      // original independent bridge. Its actual impulses are applied to
      // free bodies once. Tower support then observes, never reapplies, them.
      if(orbLayer){
        orbLayer.advance({coins,carriageZ,oldCarriageZ:old,velocity,tick:frame,sweep:sweepStep});
        events.push(...orbLayer.drain());
      }
      updateTowers(); // release after contact; never move a free body in the same fixed step twice
      for(let i=coins.length-1;i>=0;i--)
        if(coins[i].stage==='outlet'||coins[i].stage==='checker-received')coins.splice(i,1);
      checkerBefore=null;sweepStep=null;
      if(!liftSafetyHold)releaseFeed(); // Spawn at exact aperture coordinates after existing bodies finish this tick.
    }
    function tick(seconds){
      if(closed)return 0;
      credit=Math.min(20*H,credit+clamp(Number.isFinite(seconds)?seconds:0,0,20*H));
      let n=0;
      while(credit+1e-10>=H&&n<20){credit-=H;step();n++;}
      credit=Math.max(0,credit);return n;
    }
    // Keep property order and presence identical for the authoritative and
    // diagnostic projections; avoid per-medal conditional spread objects.
    function coinPose(p){
      const q={key:p.key,origin:p.origin,x:p.x,y:p.y,z:p.z,tilt:p.tilt,bank:p.bank,spin:p.spin,tone:p.tone};
      if(p.supply)q.supply=p.supply;
      if(p.towerBase){q.finish=p.finish;q.towerId=p.towerBase;}
      q.vx=p.vx;q.vy=p.vy;q.vz=p.vz;q.stage=p.stage;q.support=p.support;q.stackKey=p.stackKey;q.asleep=p.asleep;
      q.wakeCount=p.wakeCount;q.wakeReason=p.wakeReason;q.lane=p.lane;q.rideDistance=p.rideDistance;
      q.rideForward=p.rideForward;q.rideBackward=p.rideBackward;q.rideTurns=p.rideTurns;
      return q;
    }
    function inspect({diagnostics=true}={}){
      const inventory=diagnostics?Object.fromEntries(stages.filter(k=>(k!=='shaft'||rigs.length)&&
        (catcher||!k.startsWith('checker-'))).map(k=>[k,0])):null;
      if(inventory)for(const p of registry.values())inventory[p.stage]++;
      const visible=coins.map(coinPose),outlets=[];
      const shaftKeys=[];
      for(const p of registry.values()){
        if(p.stage==='outlet')outlets.push(p);
        else if(rigs.length&&p.stage==='shaft'){
          visible.push(coinPose(p));if(diagnostics)shaftKeys.push(p.key);
        }
      }
      return {session,closed,tick:frame,time:frame*H,geometry:F,mechanism:{carriageZ,velocity,phase,turn,exposedDepth:carriageZ-COVER.frontZ,stripper},
        ...(diagnostics?{observations:events.map(e=>({...e})),chains:forceLinks.map(e=>({...e})),contactsAudit:{...peaks,transfers},profile:{...profile,sleeping:coins.filter(p=>p.asleep).length}}:{}),
        ...(orbLayer?{orbs:orbLayer.inspect()}:{}),
        ...(supplyUsed?{supply:{...supplyStats,queue:pending.map(q=>({...q.meta,remaining:q.meta.pieceIds.slice(q.index)})),cancelled:cancelled.slice()}}:{}),
        ...(catcher?{checkers:holes,checkerReceipts:{...checkerSides}}:{}),
        coins:visible,
        ...(rigs.length?{...(diagnostics?{shaftKeys:shaftKeys}:{}),
          towers:rigs.map(r=>({id:r.id,baseKey:r.base.key,pieceIds:[...(r.bases||[r.base]).map(p=>p.key),...r.parts.map(p=>p.key)],remaining:r.ids.size,released:r.released,phase:r.phase,audit:r.lastAudit}))}:{}),
        lastOutlet:outlets.slice(-24).map(coinPose),
        counts:{...sources,total:registry.size,active:coins.length+shaftCount,...(rigs.length?{freeBodies:coins.length,shaftCount}:{}),...(inventory?{inventory}:{}),outlets:{...lanes},
          ...(catcher?{checker:checkerSides.left+checkerSides.right}:{}),contacts,carriedDistance:travel}};
    }
    function drain(){return events.splice(0).map(e=>({...e}));}
    function close(scope){
      if(!requireSession(scope))return false;
      closed=true;orbLayer?.close();events.splice(0);credit=0;
      supplyStats.cancelledMedals+=supplyStats.pendingMedals;
      supplyStats.cancelledOrbs+=supplyStats.pendingOrbs;
      supplyStats.cancelledBatches+=pending.length;
      for(const q of pending)cancelled.push(Object.freeze({...q.meta,cancelTick:frame,
        releasedIds:Object.freeze(q.meta.pieceIds.slice(0,q.index)),
        cancelledIds:Object.freeze(q.meta.pieceIds.slice(q.index))}));
      supplyStats.pendingMedals=supplyStats.pendingOrbs=0;pending.length=0;reserved.clear();
      return true;
    }
    return Object.freeze({insert,tick,inspect,drain,close,buildTower,spawnOrb,spawnMedals,setLiftSweep,setLiftSafetyHold,liftSweepProtected});
  }
  const api=Object.freeze({create,geometry:F,step:H,gravity:G0,radius:R,diameter:D,thickness:T,supply:SUPPLY});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_SHIOGANE_EQUAL_CORE=api;
})(globalThis);
