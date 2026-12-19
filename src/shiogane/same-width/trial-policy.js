/* Fixed trial-only settings. Fresh local entropy per visit; no external access, wallet or save state. */
((root,factory)=>{
 const policy=factory();
 if(typeof module==='object'&&module.exports){module.exports=policy;return;}
 const deps={Board:root.__JUN_SHIOGANE_CENTER_LIFT_BOARD,factory:root.__JUN_SHIOGANE_PROVIDER_FACTORY,
   W:root.JunseiTowerW,Rising:root.JunseiRisingAward,Checker:root.JunseiCheckerSlot,
   CheckerLink:root.__JUN_SHIOGANE_CHECKER_LINK,SupplyLink:root.__JUN_SHIOGANE_SUPPLY_LINK,
   RiseLink:root.__JUN_SHIOGANE_RISE_LINK,scene:root.__LAB_EQUAL_SEED};
 if(Object.values(deps).every(Boolean)&&typeof root.crypto?.getRandomValues==='function')
   root.__JUN_SHIOGANE_TRIAL_PROVIDER=policy.makeEntrance(deps,root.crypto);
})(globalThis,()=>{
 'use strict';
 const spec=Object.freeze({id:'shiogane-trial-v1',trialTokens:72,minLatencyMs:700,burstLatencyMs:140,burstThreshold:8,medalAmount:4,
   weights:Object.freeze({miss:640,medals:280,orb:70,'777':10}),
   boardCount:60,boardCarrier:8,jackpotUnit:200});
 const satellite=Object.freeze(['jackpot','miss','miss','bonus','miss','jackpot','miss','miss']
   .map((kind,i)=>Object.freeze({id:'s'+i,kind})));
 const jackpot=Object.freeze(['miss','gain','miss','miss','gain','miss','miss','gain','miss','miss']
   .map((kind,i)=>Object.freeze({id:'j'+i,kind})));
 const u32=n=>Number.isInteger(n)&&n>=0&&n<=0xffffffff;
 function seedStream(seed,salt){
   if(!u32(seed))throw new TypeError('exact visit entropy word required');
   let v=(seed^salt)>>>0;v=Math.imul(v^(v>>>16),0x21f0aaad)>>>0;v=Math.imul(v^(v>>>15),0x735a2d97)>>>0;v=(v^(v>>>15))>>>0;
   if(!v)v=0x94d049bb;
   return ()=>{
     v^=v<<13;v^=v>>>17;v^=v<<5;
     return (v>>>0)/4294967296;
   };
 }
 function secureVisitSeed(crypto){
   if(typeof crypto?.getRandomValues!=='function')throw Error('No local entropy for a new trial');
   return crypto.getRandomValues(new Uint32Array(1))[0];
 }
 function createVisit({
   Board, factory, W, Rising, Checker, CheckerLink, SupplyLink,RiseLink,scene,
   seed,sceneSeed=7619,fieldCount=spec.boardCount,leads=true,stripper=false,
 }={}){
   if(!u32(sceneSeed)||!u32(seed))throw TypeError('bounded release visit seed required');
   const selection=seedStream(seed,0x2d7e5b41),sDraw=seedStream(seed,0x51c9cd12),jDraw=seedStream(seed,0xa4be21f7);
   const physics=seedStream(seed,0xc6f20493),spin=Checker.weightedSelector({weights:spec.weights,medalAmount:spec.medalAmount,
    rng:selection});
   const opts=Object.freeze({initial:scene.generate({count:fieldCount,seed:sceneSeed,leads}),checkers:scene.checkers,stripper,
    seed:(physics()*4294967296)>>>0});
   const make=()=>({satellitePockets:satellite,jackpotPockets:jackpot,selectPocket(req){
     const sample=(req.kind==='satellite'?sDraw:jDraw)();const row=req.pockets[Math.floor(sample*req.pockets.length)];
     if(!row)throw Error('no valid stage pocket');return row.id;
   },jackpotCredit:()=>spec.jackpotUnit,planAward:Rising.planForFrozenW,resetSatellite:'keep'});
   return factory.createProvider({core:Board.core,createRules:W.createTowerWRules,trialTokens:spec.trialTokens,maxConcurrentTowers:3,stock:opts.initial.length,strictStock:true,
     rise:{link:RiseLink,makeManifest:Rising.makeTowerManifest},
     rulesConfig:make,createBoard({session}){
       return Board.create({session,settings:opts});
     },checker:{link:CheckerLink,supplyLink:SupplyLink,createSlot:Checker.createCheckerSlot,hz:120,
     config:()=>({spinMs:spec.minLatencyMs,burstSpinMs:spec.burstLatencyMs,burstThreshold:spec.burstThreshold,selectOutcome:spin}),verifyHit:CheckerLink.physicalProof(scene.checkers,Board.core.radius),
     spawnOrb:(b,r)=>b.spawnOrb({...r,x:0,color:'aqua'}),
     spawnMedals:(b,r)=>b.spawnMedals({...r,x:0})
   }});
 }
 function makeEntrance(deps,crypto){
   return Object.freeze({kind:'wide-release-trial',stock:(deps.fieldCount??spec.boardCount)+spec.boardCarrier,trialTokens:spec.trialTokens,
     physicalTower:true,officialLoop:true,checkerPresentation:true,core:deps.Board.core,
     create({session,boardAudio=false}={}){
       const seed=secureVisitSeed(crypto);
       const scenePick=seedStream(seed,0xa69371d5)();
       const sceneSeed=[7619,7627,7643][Math.floor(scenePick*3)];
       return createVisit({...deps,seed,sceneSeed}).create({session,boardAudio});
     }});
 }
 return Object.freeze({spec,seedStream,secureVisitSeed,createVisit,makeEntrance});
});
