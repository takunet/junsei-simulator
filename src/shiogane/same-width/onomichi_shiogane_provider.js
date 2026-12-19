/* Dependency-injected offline trial wiring. The factory never opens a game,
 * registers a production provider, chooses odds, or writes persisted state. */
((root,factory)=>{
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_SHIOGANE_PROVIDER_FACTORY=api;
})(globalThis,()=>{
  'use strict';
  const token=/^[a-zA-Z0-9:_-]{1,64}$/;
  const recheck=.12, maxQueue=24, maxObserved=4096, maxBurst=1400;
  const lanes=new Set(['left','center','right']);
  const isId=x=>typeof x==='string'&&token.test(x);
  const integer=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
  const copyRows=rows=>Array.isArray(rows)?rows.map(p=>({...p})):[];
  function createProvider({core,createBoard,createRules,rulesConfig,planTower,planLoose,
    maxConcurrentTowers,trialTokens,stock=200,strictStock=false,checker,rise}={}){
    if(!core||!core.geometry||!['mainLip','receiveY'].every(k=>Number.isFinite(core.geometry[k]))||
      ![createBoard,createRules,rulesConfig,rise?rise.makeManifest:planTower].every(f=>typeof f==='function')||
      !integer(maxConcurrentTowers,1,4)||!integer(trialTokens,1,512)||!integer(stock,1,520)||typeof strictStock!=='boolean')
      throw new TypeError('explicit trial board, rules, policies, counts and capacity required');
    if(checker&&(!integer(checker.hz,1,1000)||![checker.link?.create,checker.createSlot,checker.config,
      checker.verifyHit,checker.spawnOrb,checker.spawnMedals].every(f=>typeof f==='function')))
      throw new TypeError('explicit checker authority, proof and physical spawn transports required');
    if(checker?.supplyLink&&typeof checker.supplyLink.create!=='function')throw Error('invalid physical supply protocol');
    if(rise&&typeof rise.link?.create!=='function')throw Error('invalid physical center lift adapter');
    const g=core.geometry;
    function create({session,boardAudio=false}={}){
      if(!isId(session))throw new TypeError('invalid trial session');
      const config=rulesConfig(Object.freeze({session}));
      if(!config||Object.values(config.continueLimit||{}).some(n=>n!==0))
        throw new TypeError('unconfigured or unsupported free-continue policy');
      const rules=createRules(config);
      if(!rules?.snapshot||!rules?.physics?.towerBuilt||!rules.schedule?.resolveDraw)
        throw new TypeError('unsupported trial rule authority');
      const board=createBoard(Object.freeze({session,stock}));
      if(!['insert','tick','inspect','drain',rise?'reserveRise':'buildTower','close'].every(k=>typeof board?.[k]==='function')){
        try{board?.close?.(session);}catch(_){}
        throw new TypeError('board missing dynamic tower transport');
      }
      let closed=false,failed=null,snapshot=null,result='',elapsed=0,afterBuild=0,receiptAttempt=0;
      let regularRecovered=0,spent=0,lastDraw=null,checkerLink=null,supplyLink=null,riseLink=null,elapsedCredit=0;
      const witnessedMedals=new Set(),checkerMedals=new Map(),checkerOrbs=new Set();
      const physicalStep=checker?1/checker.hz:0;
      const orbIds=new Map(),manifest=new Map(),requests=[],byRequest=new Set(),seenOutlets=new Set(),
        phaseActivations=new Set(),resolvedDraws=new Set(),inputs=new Set(),toUi=[],completed=new Set(),edgeProof=new Map();
      const response=(ok,reason)=>Object.freeze({ok,...reason?{reason}:{}});
      const scope=id=>!closed&&!failed&&id===session;
      function abort(why){
        if(!failed){failed=why;requests.length=0;toUi.length=0;}
        return response(false,failed);
      }
      function refresh(){
        // The per-step authority does not need accumulated diagnostic history.
        const frame=board.inspect({diagnostics:false});
        if(!frame||frame.session!==session||!integer(frame.tick,0,Number.MAX_SAFE_INTEGER)||
          (!Array.isArray(frame.coins)||!frame.mechanism||snapshot&&frame.tick<snapshot.tick))return abort('unrecognized-board-observation');
        snapshot=frame;
        return response(true);
      }
      function rememberMedals(){
        if(!checker)return;
        for(const p of snapshot.coins){
          if(isId(p?.key)&&p.stage!=='lift')witnessedMedals.add(p.key);
          if(witnessedMedals.size>maxObserved)throw Error('witnessed medal registry full');
        }
      }
      try{
        if(!refresh().ok)throw Error(failed);
        if(strictStock&&(snapshot.tick!==0||snapshot.counts?.initial!==stock||snapshot.counts?.total!==stock))
          throw Error('trial stock does not match physical inventory');
        rememberMedals();
        if(rise)riseLink=rise.link.create({session,commit:req=>board.reserveRise(req),makeManifest:rise.makeManifest,
          knownMedal:k=>manifest.has(k)||seenOutlets.has(k)||snapshot.coins.some(c=>c.key===k),
          arrived(towerId,keys){
            if(manifest.size+keys.length>maxObserved||keys.some(k=>manifest.has(k)||seenOutlets.has(k)))return response(false,'duplicate-or-full-lift-manifest');
            const r=rules.physics.towerBuilt({towerId,pieces:keys.map(medalId=>({medalId,amount:1}))});
            if(r?.ok!==true)return response(false,r?.reason);
            for(const key of keys)manifest.set(key,Object.freeze({towerId,amount:1}));
            return effects(r);
          }});
        if(checker){
          if(!rules.awards?.record)throw Error('checker-satellite rule adapter missing');
          if(checker.supplyLink)supplyLink=checker.supplyLink.create({session,geometry:g,seedRegistry:k=>
            witnessedMedals.has(k)||manifest.has(k)||seenOutlets.has(k)||orbIds.has(k)||(snapshot.orbs||[]).some(o=>o.orbId===k)});
          checkerLink=checker.link.create({session,hz:checker.hz,initialTick:snapshot.tick,createSlot:checker.createSlot,
            config:checker.config,verifyHit:checker.verifyHit,deliver:deliverChecker,
            exists:k=>witnessedMedals.has(k)&&!seenOutlets.has(k)});
        }
      }catch(e){try{board.close(session);}catch(_){}throw e;}
      function observeOrbs(){
        for(const o of snapshot.orbs||[]){
          const k=o?.orbId;
          if(!isId(k)||o.session!==session||!['main','lower-air','received'].includes(o.phase))continue;
          if(!orbIds.has(k)){
            if(orbIds.size>=maxObserved)return abort('orb-registry-limit');
            const quality=o.quality==='high'?'high':'normal';
            const ack=rules.physics.registerOrb(k,quality);
            if(ack?.ok!==true)return abort('orb-registration-refused');
            orbIds.set(k,quality);
          }
        }
        return response(true);
      }
      function effects(outcome){
        if(!outcome?.ok)return response(false,outcome?.reason||'rules-refused');
        for(const e of outcome.effects||[]){
          switch(e.type){
            case 'draw-resolved':
              lastDraw=Object.freeze({kind:e.kind,pocketId:e.pocketId,pocketKind:e.pocketKind,drawId:e.drawId});
              if(e.kind==='satellite'&&e.pocketKind==='jackpot')result='lighthouse';
              else if(e.pocketKind==='miss')result='back-to-field';
              break;
            case 'build-tower':
            case 'drop-loose-medals':{
              const loose=e.type==='drop-loose-medals',id=loose?e.looseAwardId:e.towerId;
              if(!isId(id)||!integer(e.medals,1,9999)||byRequest.has(id))return abort('invalid-build-instruction');
              if(requests.length>=maxQueue)return abort('build-queue-cap');
              byRequest.add(id);requests.push(Object.freeze({loose,id,roundId:e.roundId,medals:e.medals,sequence:e.sequence}));
              result='queued';break;
            }
            case 'tower-built':
              result='erected';break;
            case 'tower-settled':
            case 'loose-medals-settled':
              completed.add(e.towerId||e.looseAwardId);break;
          }
        }
        return response(true);
      }
      // Board claims are accepted only with an actual outlet type and physical
      // evidence. There is no UI call to grant an orb or a medal.
      function inReceiver(e){
        return e?.session===session&&e.support==='receiver'&&integer(e.tick,1,snapshot.tick)&&
          Number.isFinite(e.z)&&e.z>=(g.mainBack??0)&&e.z<=(g.end??Infinity)&&Number.isFinite(e.y);
      }
      function rememberEdge(e){
        if(e.session!==session||!isId(e.key)||!integer(e.tick,1,snapshot.tick)||seenOutlets.has(e.key)||
           !Number.isFinite(e.z)||e.z<g.mainLip||e.lip!==g.mainLip||
           !(Number.isFinite(e.oldZ)&&e.oldZ<=g.mainLip+.05||e.via==='shaft-over-front'))return;
        if(!edgeProof.has(e.key)&&edgeProof.size>=maxObserved)throw Error('physical edge registry full');
        edgeProof.set(e.key,e.tick);
      }
      function orbOutlet(e){
        if(!inReceiver(e)||e.z<g.mainLip||!isId(e.orbId)||!orbIds.has(e.orbId)||!integer(e.edgeTick,1,e.tick-1)||(e.lane!=null&&!lanes.has(e.lane)))return;
        const orb=(snapshot.orbs||[]).find(o=>o.orbId===e.orbId);
        if(!orb||orb.phase!=='received'||orb.edge?.tick!==e.edgeTick||!Number.isFinite(orb.radius)||
          e.y>g.receiveY+orb.radius+.025)return;
        const out=e.lane==='left'||e.lane==='right'?e.lane:'player';
        const res=rules.physics.collectOrb({orbId:e.orbId,outlet:out});
        if(res?.ok)effects(res);
      }
      function awardVisible(e,amount,source='field'){
        if(toUi.length>=maxBurst)return abort('outlet-message-cap');
        // Only the center collector is the player. Side chutes are not
        // called "recovered" even though the same solver measured them.
        toUi.push(Object.freeze({type:'outlet',session,key:e.key,lane:'center',support:'receiver',amount,source}));
      }
      function medalOutlet(e){
        if(!inReceiver(e)||!isId(e.key)||!lanes.has(e.lane)||e.y>g.receiveY+.071||seenOutlets.has(e.key)||
           !integer(edgeProof.get(e.key),1,e.tick-1))return;
        const prize=manifest.get(e.key);
        if(prize){
          // Different unit or explicit source mismatch does not burn the ID.
          if((e.towerId!=null&&e.towerId!==prize.towerId)||(e.looseAwardId!=null&&e.looseAwardId!==prize.looseAwardId)||
            (e.amount!=null&&e.amount!==prize.amount))return;
          const source=prize.towerId?{towerId:prize.towerId}:{looseAwardId:prize.looseAwardId};
          const out=e.lane==='center'?'player':e.lane;
          const report=rules.physics.recoverMedal({medalId:e.key,...source,outlet:out,amount:prize.amount});
          if(!report?.ok)return;
          seenOutlets.add(e.key);edgeProof.delete(e.key);effects(report);
          const paid=report.effects.find(p=>p.type==='medal-recovered'&&p.medalId===e.key);
          if(paid)awardVisible(e,paid.amount,prize.towerId?'tower':'field');
          return;
        }
        if(e.towerId!=null||e.looseAwardId!=null||e.amount!=null&&e.amount!==1)return;
        const released=supplyLink?.releasedMedal(e.key),checked=checkerMedals.get(e.key);
        if(released){
          if(e.origin!=='supplied'||e.receiptId!==released.receiptId||e.batchId!==released.batchId||!witnessedMedals.has(e.key))return;
        }else if(checked){
          if(e.origin!=='checker'||e.prizeId!==checked||!witnessedMedals.has(e.key))return;
        }else if(!['initial','inserted'].includes(e.origin))return;
        if(seenOutlets.size>=maxObserved)return abort('medal-exit-registry-limit');
        seenOutlets.add(e.key);edgeProof.delete(e.key);
        if(e.lane==='center'){regularRecovered++;awardVisible(e,1);}
      }
      const checkerSides={left:0,right:0};
      function checkerHit(e,before){
        if(!checkerLink)return;
        const key=e.medalKey??e.key,hole=e.side??e.hole;
        if(!isId(key)||e.key!=null&&e.key!==key||e.hole!=null&&e.hole!==hole||
          !Number.isFinite(e.x)||!Number.isFinite(e.y)||!Number.isFinite(e.z)||
          !integer(e.entryTick,1,e.tick-1))return;
        const prize=manifest.get(key);
        if(prize&&((e.towerId!=null&&e.towerId!==prize.towerId)||(e.looseAwardId!=null&&e.looseAwardId!==prize.looseAwardId)))return;
        if(!checkerLink.hit({...e,medalId:key,hole},{before,frame:snapshot.tick}))return;
        if(hole==='left'||hole==='right')checkerSides[hole]++;
        seenOutlets.add(key);edgeProof.delete(key);
        // Checker slots consume a physical medal; tower stock loses that same
        // piece, never a player recovery. Keep the capacity accounting honest.
        if(prize){
          const source=prize.towerId?{towerId:prize.towerId}:{looseAwardId:prize.looseAwardId};
          const report=rules.physics.recoverMedal({medalId:key,...source,outlet:hole,amount:prize.amount});
          if(report?.ok!==true)throw Error('checker sink did not match registered award');
          effects(report);
        }
      }
      function deliverChecker(e,tick){
        if(e.type==='request-satellite'){
          const report=rules.awards.record({kind:'checker-satellite',awardId:e.prizeId});
          return report?.reason==='duplicate-award'?response(true):effects(report);
        }
        const orb=e.type==='spawn-orb';
        if(!orb&&e.type!=='spawn-medals')return response(false,'unrecognized-prize');
        // Checker authority uses slash-delimited event IDs. Physical entities
        // use deterministic short keys compatible with the board, not a second RNG.
        const seq=e.prizeId.match(/\/checker-prize\/([1-9][0-9]*)$/)?.[1];
        if(!seq)return response(false,'invalid-prize-id');
        const orbId='checker-orb:'+seq;
        const keys=orb?[]:Array.from({length:e.amount},(_,i)=>'checker-medal:'+seq+':'+(i+1));
        if(!orb&&(keys.length>maxObserved-checkerMedals.size||keys.some(k=>checkerMedals.has(k)||manifest.has(k)||
           witnessedMedals.has(k)||seenOutlets.has(k))))return response(false,'occupied-checker-stock');
        if(orb&&(checkerOrbs.has(orbId)||orbIds.has(orbId)||checkerOrbs.size>=maxObserved))return response(false,'occupied-checker-orb');
        if(supplyLink){
          const receiptId=e.spinId,batchId='supply-b:'+seq,kind=orb?'orb':'medals';
          const pieceIds=orb?[orbId]:keys;
          const state=Object.freeze({session,receiptId,batchId,...(orb?{orbId}:{pieceIds:Object.freeze(pieceIds.slice())})});
          return supplyLink.reserve({tick,receiptId,batchId,kind,pieceIds,
            commit:()=>(orb?checker.spawnOrb:checker.spawnMedals)(board,state)});
        }
        const req=Object.freeze({session,tick,prizeId:e.prizeId,...(orb?{orbId}:{pieces:Object.freeze(keys.map(medalId=>Object.freeze({medalId,amount:1})))})});
        const r=(orb?checker.spawnOrb:checker.spawnMedals)(board,req);
        if(r?.ok!==true)return response(false,r?.reason||'unknown-spawn-failure');
        if(r.session!==session||r.prizeId!==e.prizeId||r.tick!==tick)return response(false,'stale-checker-spawn-receipt');
        if(orb){
          if(r.orbId!==orbId)return response(false,'wrong-orb-receipt');
          checkerOrbs.add(orbId);
        }else{
          const got=piecesFor(r.pieces,keys.length);
          if(!got||got.size!==keys.length||keys.some(k=>got.get(k)!==1))return response(false,'wrong-checker-medal-receipt');
          for(const key of keys)checkerMedals.set(key,e.prizeId);
        }
        return response(true);
      }
      let contactsForSound=0, landingsForSound=0;
      function track(event,before){
        // Copy only existing witnessed contacts and landings. Never add
        // solver events, inspect more history, or alter their authority.
        if(boardAudio&&event?.session===session&&integer(event.tick,before+1,snapshot.tick)){
          if(event.type==='same-face-contact'||event.type==='land-carriage')
            contactsForSound=Math.min(5,contactsForSound+1);
          else if(event.type==='land-main')landingsForSound=Math.min(5,landingsForSound+1);
        }
        if(event?.type==='orb-outlet')orbOutlet(event);
        else if(event?.type==='outlet')medalOutlet(event);
        else if(event?.type==='main-edge')rememberEdge(event);
        else if(event?.type==='checker')checkerHit(event,before);
        else if(event?.type==='supply-release'||event?.type==='supply-complete')supplyLink?.track(event,snapshot);
        else if(event?.type==='tower-lift-progress'||event?.type==='tower-built')riseLink?.track(event,snapshot);
        else if(event?.type==='tower-tipped'&&event.session===session&&isId(event.towerId)){
          const r=rules.physics.towerTipped({towerId:event.towerId});
          if(r?.ok)effects(r);
        }
      }
      function piecesFor(input,whole){
        if(!Array.isArray(input)||input.length<1||input.length>Math.min(maxObserved,whole))return null;
        let sum=0;
        const list=new Map();
        for(const {medalId,amount=1} of input){
          if(!isId(medalId)||list.has(medalId)||!integer(amount,1,whole))return null;
          list.set(medalId,amount);
          sum+=amount;if(sum>whole)return null;
        }
        return sum===whole?list:null;
      }
      function capacity(){
        // Track conservatively by live receipts when no independent
        // shaft occupancy manifest has been implemented by this board.
        return rules.snapshot().towers.filter(s=>s.status==='live').length;
      }
      function prepareBuild(){
        if(closed||failed||!requests.length||elapsed<afterBuild)return;
        const e=requests[0];
        if(riseLink&&!e.loose){
          const group=[];
          for(const row of requests){if(row.loose||row.roundId!==e.roundId)break;group.push(row);}
          if(riseLink.progress()||capacity()>=maxConcurrentTowers)return;
          afterBuild=elapsed+recheck;
          const receipt=riseLink.reserve(group,snapshot.tick);
          if(receipt.ok){requests.splice(0,group.length);result='queued';}
          else if(!['capacity','blocked-placement','busy'].includes(receipt.reason))abort('unverified-rise-reservation');
          return;
        }
        if(!e.loose&&capacity()>=maxConcurrentTowers)return;
        const f=e.loose?planLoose:planTower;
        const dispatch=e.loose?board.buildLoose:board.buildTower;
        if(typeof f!=='function'||typeof dispatch!=='function')return abort('unsupported-award-transport');
        afterBuild=elapsed+recheck;
        try{
          const pose=f(e,Object.freeze({session,attempt:++receiptAttempt,tick:snapshot.tick,geometry:g}));
          if(!pose||pose.defer===true)return;
          const expected=piecesFor(pose.pieces,e.medals);
          const living=new Set(snapshot.coins.map(p=>p.key));
          if(!expected||[...expected.keys()].some(id=>manifest.has(id)||seenOutlets.has(id)||living.has(id))||
            manifest.size+expected.size>maxObserved||![pose.x,pose.z].every(Number.isFinite))return abort('invalid-proposed-manifest');
          const id=e.loose?{looseAwardId:e.id}:{towerId:e.id};
          const accepted=dispatch.call(board,{session,...id,x:pose.x,z:pose.z,configuration:pose.configuration,
            supports:pose.supports,layout:pose.layout,pieces:[...expected].map(([medalId,amount])=>({medalId,amount}))});
          if(accepted?.ok!==true){
            if(['capacity','blocked-placement','busy'].includes(accepted?.reason))return;
            return abort('board-refused-build');
          }
          const actual=piecesFor(accepted.pieces,e.medals);
          if(accepted.session!==session||accepted[e.loose?'looseAwardId':'towerId']!==e.id||
            !integer(accepted.tick,snapshot.tick,snapshot.tick+1)||!actual||expected.size!==actual.size||
            [...actual].some(([k,n])=>expected.get(k)!==n))return abort('unverified-build-receipt');
          const r=(e.loose?rules.physics.looseMedalsBuilt:rules.physics.towerBuilt)({...id,
            pieces:[...actual].map(([medalId,amount])=>({medalId,amount}))});
          if(!r?.ok)return abort('rules-rejected-build');
          for(const [k,n] of actual)manifest.set(k,Object.freeze({...id,amount:n}));
          requests.shift();
          effects(r);
        }catch(_){return abort('board-build-error');}
      }
      function advanceBoard(n){
        const before=snapshot.tick,frames=board.tick(n);
        if(!refresh().ok||!observeOrbs().ok)return 0;
        if(checkerLink&&(!integer(frames,0,1)||snapshot.tick-before!==frames)){
          abort('physical-checker-clock-mismatch');return 0;
        }
        rememberMedals();
        const list=board.drain();
        if(!Array.isArray(list)||list.length>maxBurst){abort('board-event-burst');return 0;}
        for(const event of list){if(failed)break;track(event,before);}
        if(failed)return 0;
        checkerLink?.pump(snapshot.tick);
        prepareBuild();
        return integer(frames,0,20)?frames:0;
      }
      function tick(seconds){
        if(closed||failed||!Number.isFinite(seconds)||seconds<0)return 0;
        try{
          if(!checkerLink){const n=Math.min(seconds,20/120);elapsed+=n;return advanceBoard(n);}
          // Checker prizes may contact the very next physical step. Recovering
          // and delivering on fixed ticks makes paint cadences irrelevant.
          elapsedCredit=Math.min(20*physicalStep,elapsedCredit+seconds);
          let n=0;
          while(!failed&&elapsedCredit+1e-10>=physicalStep&&n<20){
            elapsedCredit-=physicalStep;elapsed+=physicalStep;
            const performed=advanceBoard(physicalStep);
            if(!performed){if(!failed)abort('physical-checker-stalled');return n;}
            n+=performed;
          }
          elapsedCredit=Math.max(0,elapsedCredit);
          return n;
        }catch(_){abort('board-step-error');return 0;}
      }
      function insert({session:id,activation,x}={}){
        if(!scope(id)||!isId(activation)||!Number.isFinite(x))return response(false,'closed-or-invalid');
        if(spent>=trialTokens)return response(false,'trial-limit');
        if(rules.snapshot().phase!=='field'||inputs.has(activation)||phaseActivations.has(activation))return response(false,'wrong-stage-or-duplicate');
        try{
          const accepted=board.insert({session,activation,x});
          if(accepted?.ok===true){
            spent++;inputs.add(activation);
            if(spent===trialTokens)board.finishInputs?.(session);
          }
          return response(accepted?.ok===true,accepted?.ok===true?null:'board-refused-input');
        }catch(_){return abort('board-input-error');}
      }
      function startStage({session:id,activation,drawId}={}){
        if(!scope(id)||!isId(activation)||!isId(drawId)||inputs.has(activation)||phaseActivations.has(activation)||resolvedDraws.has(drawId))
          return response(false,'closed-or-duplicate');
        const expect=rules.snapshot().pendingDraw;
        if(!expect||expect.id!==drawId||!['satellite','jackpot'].includes(expect.kind))return response(false,'stale-draw');
        try{
          const sat=rules.schedule.resolveDraw(drawId);
          if(!sat?.ok)return response(false,sat?.reason||'draw-refused');
          resolvedDraws.add(drawId);phaseActivations.add(activation);
          return effects(sat);
        }catch(_){return abort('draw-error');}
      }
      function inspect(){
        const f=snapshot;
        if(!f||closed)return null;
        // A projection, not the solver, rules instance or special commands.
        const geo=f.geometry??g;
        const geometry=Object.fromEntries(['entryHalf','safeEntryHalf','mainHalf','mainLip','carriageHalf'].filter(k=>Number.isFinite(geo[k])).map(k=>[k,geo[k]]));
        return {session,tick:f.tick,geometry,mechanism:{...f.mechanism},coins:copyRows(f.coins),lastOutlet:copyRows(f.lastOutlet),
          orbs:copyRows(f.orbs),assemblies:copyRows(f.assemblies??f.towers),construction:f.construction?{...f.construction}:null,liftSweep:f.liftSweep?{...f.liftSweep}:null,liftSafetyHold:!!f.liftSafetyHold,liftAperture:f.liftAperture?{...f.liftAperture}:null,checkers:copyRows(f.checkers)};
      }
      function progress(){
        if(closed)return null;
        const s=rules.snapshot(),draw=s.pendingDraw;
        const publicPockets=list=>Object.freeze((list||[]).map(p=>Object.freeze({id:p.id,kind:p.kind})));
        return Object.freeze({phase:s.phase,orbs:s.round?.kind==='satellite'&&s.round.trigger==='steps'?3:s.stepCount,
          challengeTrigger:s.round?.trigger==='checker-777'?'checker-777':null,
          pendingDraw:!failed&&draw?Object.freeze({kind:draw.kind,id:draw.id,pockets:publicPockets(draw.pockets)}):null,
          satellitePockets:publicPockets(s.satellitePockets),lastDraw,
          // A blocked slot must not freeze the older playable physical tower.
          preparingLift:!!snapshot?.liftSweep?.active||!!(snapshot?.liftSafetyHold&&!snapshot.construction?.shutter),
          constructing:!!snapshot?.liftSweep?.active||!!snapshot?.liftSafetyHold||!!(snapshot?.construction&&snapshot.construction.shutter>0)||!!(snapshot?.assemblies??snapshot?.towers)?.some(x=>x.status==='building'||x.phase==='building'),
          towerRise:riseLink?.progress()??null,
          checker:checkerLink?Object.freeze({...checkerLink.progress(),...checkerSides,activeSupply:supplyLink?.progress()??null}):null,
          result,awaitingBuild:requests.length,physicallyBuilt:manifest.size,settled:completed.size,
          recovered:regularRecovered+s.recovered,failed:!!failed});
      }
      function drain(){return closed||failed?[]:toUi.splice(0);}
      function close(id){
        if(closed||id!==session)return false;
        closed=true;
        requests.length=0;toUi.length=0;
        orbIds.clear();manifest.clear();byRequest.clear();seenOutlets.clear();phaseActivations.clear();resolvedDraws.clear();inputs.clear();completed.clear();
        checkerLink?.close();checkerLink=null;supplyLink?.close();supplyLink=null;riseLink?.close();riseLink=null;witnessedMedals.clear();checkerMedals.clear();checkerOrbs.clear();edgeProof.clear();
        snapshot=null;
        try{board.close(session);}catch(_){}
        return true;
      }
      // These are presentation messages only. Refusal or consumption does not
      // alter authoritative results or real physical delivery.
      const peekChecker=()=>closed||failed?null:checkerLink?.peek()??null;
      const ackChecker=(id)=>!closed&&!failed&&checkerLink?.acknowledge(id)===true;
      const drainSupply=()=>closed||failed?[]:supplyLink?.drain()??[];
      const drainBoardSound=()=>{
        if(closed||failed||!boardAudio||!(contactsForSound||landingsForSound))return null;
        const counts={contacts:contactsForSound,landings:landingsForSound};
        contactsForSound=landingsForSound=0;
        return counts;
      };
      return Object.freeze({tick,insert,inspect,drain,progress,startStage,close,peekChecker,ackChecker,drainSupply,drainBoardSound});
    }
    // Deliberately not an eligible global product provider. Approval is a
    // separate integration artifact after actual board/cycle verification.
    return Object.freeze({kind:'wide-experimental-trial',stock,physicalTower:false,officialLoop:false,trialTokens,core,create});
  }
  return Object.freeze({createProvider});
});
