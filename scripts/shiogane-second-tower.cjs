'use strict';
// Natural W route with one fixed local-entropy word, not a forced prize.
// Run from scripts/ in the repo; SHIOGANE_SOURCE can select an exact alternate
// src/shiogane/same-width tree. --expect-waiting is for the published control.
// --tail90 keeps the same 72 shots, but observes 90 more game seconds separately.
const assert=require('node:assert/strict');
const path=require('node:path');
const flags=new Set(process.argv.slice(2));
assert([...flags].every(x=>['--expect-waiting','--tail90'].includes(x)));
const waiting=flags.has('--expect-waiting'),tail=flags.has('--tail90');
assert(!(waiting&&tail));
const source=path.resolve(process.env.SHIOGANE_SOURCE||path.join(__dirname,'../src/shiogane/same-width'));
const load=n=>require(path.join(source,n+'.js'));
const BASE=load('center-lift-board'),W=load('tower-w-rules'),POLICY=load('trial-policy');
load('scene-seed');
const seed=44563,session='natural-second-tower',step=BASE.core.step,cap=tail?36000:33000;
const manifest=new Map(),staged=new Map(),built=new Map(),acknowledged=new Set(),terminal=new Map(),
 edge=new Map(),paid=new Map(),stock=new Set(),inserted=new Set(),gifts=new Set(),released=new Set();
const awards=[],draws=[],provenance=new Map(),holdChanges=[];
let board,rules,sceneSeed,entropyCalls=0,stepNo=0,serial=0,lastInput=-1,before72=null,
 blockObserved=false,afterFirstWait=null,openingObserved=false,hold=false,priorPhase=null;
const deps={
 Board:{...BASE,create(o){
  const live=BASE.create(o);
  board=live;
  const begin=live.inspect({diagnostics:false});
  assert.equal(begin.counts.initial,68);
  for(const p of begin.coins)stock.add(p.key);
  return Object.freeze({...live,insert(req){
   const a=live.insert(req);
   if(a.ok){assert(!inserted.has(a.key));inserted.add(a.key);lastInput=stepNo;}
   return a;
  },reserveRise(req){
   const a=live.reserveRise(req);
   if(a.ok){
    const contents=req.towers.map(t=>[t.towerId,t.pieces.length]);
    assert.deepEqual(contents,[['tower-12',1000],['tower-13',400]]);
    assert.equal(awards.length,0);awards.push({tick:a.tick,id:req.awardId,contents});
    for(const t of req.towers){
     const ids=t.pieces.map(p=>p.medalId),planned=t.liftLayers.map(q=>q.map(p=>p.medalId));
     assert.deepEqual(planned.flat().toSorted(),ids.toSorted());
     assert(t.pieces.every(p=>p.amount===1));
     manifest.set(t.towerId,{ids,planned});staged.set(t.towerId,0);
     for(const k of ids){assert(!provenance.has(k));provenance.set(k,t.towerId);}
    }
   }
   return a;
  },drain(){
   const all=live.drain();
   for(const e of all){
    if(e.type==='tower-lift-progress'&&e.phase==='raising'){
     const next=staged.get(e.towerId),ref=manifest.get(e.towerId);
     assert(ref);assert.equal(e.layersSeen,next+1);assert.deepEqual(e.medalIds,ref.planned[next]);
     staged.set(e.towerId,next+1);
    }else if(e.type==='tower-built'){
     const m=manifest.get(e.towerId);
     assert(m&&!built.has(e.towerId));assert.equal(e.phase,'standing');
     assert.equal(staged.get(e.towerId),m.planned.length);
     assert.deepEqual(e.pieces.map(p=>p.medalId),m.ids);
     assert(e.pieces.every(p=>p.amount===1));
     const observation=live.inspect({diagnostics:false});
     const here=observation.coins.filter(p=>p.towerId===e.towerId);
     assert.equal(observation.tick,e.tick);
     assert.deepEqual(here.map(p=>p.key).toSorted(),m.ids.toSorted(),'not real physical pieces');
     assert(here.every(p=>p.origin==='built'&&['main','shaft'].includes(p.stage)));
     const base=here.filter(p=>p.stage==='main');
     assert.equal(base.length,6);assert(Math.abs(base.reduce((n,p)=>n+p.x,0)/base.length)<1e-10);
     assert(Math.abs(base.reduce((n,p)=>n+p.z,0)/base.length-3.08)<1e-10,'no lateral relocation during receipt');
     built.set(e.towerId,{tick:e.tick,n:m.ids.length,rows:m.planned.length});
    }else if(e.type==='shaft-piece-release'){
     assert.equal(provenance.get(e.key),e.towerId??e.assembly);
     assert(built.has(e.towerId??e.assembly)&&!released.has(e.key));released.add(e.key);
    }else if(e.type==='supply-release'&&e.kind==='medals'){
     assert.equal(e.pieceIds.length,1);
     const k=e.pieceIds[0];assert(!gifts.has(k));gifts.add(k);
    }else if(e.type==='main-edge'){
     if(!edge.has(e.key))edge.set(e.key,e.tick);
    }else if(e.type==='checker'||e.type==='outlet'){
     const id=e.key,tower=provenance.get(id);
     assert(!terminal.has(id),'double credit or double exit');
     if(e.type==='outlet')assert(edge.get(id)<e.tick);
     else assert(e.entryTick<e.tick);
     if(tower){assert(built.has(tower));assert.equal(e.towerId,tower);assert.equal(e.origin,'built');}
     else assert.equal(e.origin,stock.has(id)?'initial':inserted.has(id)?'inserted':gifts.has(id)?'supplied':'invalid-unregistered-source');
     terminal.set(id,{source:tower?'tower':'field',lane:e.type==='checker'?null:e.lane,tower});
    }
   }
   return all;
  }});
 }},
 W:{...W,createTowerWRules(conf){
  const native=W.createTowerWRules({...conf,selectPocket(req){
   const k=conf.selectPocket(req);draws.push(k);return k;
  }});
  rules=native;
  return Object.freeze({...native,physics:Object.freeze({...native.physics,towerBuilt(req){
   assert(built.has(req.towerId)&&!acknowledged.has(req.towerId));
   assert.deepEqual(req.pieces.map(p=>p.medalId),manifest.get(req.towerId).ids);
   const a=native.physics.towerBuilt(req);
   assert(a.ok);acknowledged.add(req.towerId);return a;
  }})});
 }},
 factory:load('onomichi_shiogane_provider'),Rising:load('rising-award'),Checker:load('checker-slot'),
 CheckerLink:load('onomichi_shiogane_checker_link'),SupplyLink:load('onomichi_shiogane_supply_link'),
 RiseLink:load('onomichi_shiogane_rise_link'),scene:{...globalThis.__LAB_EQUAL_SEED,generate(o){
  sceneSeed=o.seed;return globalThis.__LAB_EQUAL_SEED.generate(o);
 }},
};
assert.equal(POLICY.spec.trialTokens,72);
assert.equal(step,1/120);
const v=POLICY.makeEntrance(deps,{getRandomValues(a){
 assert(a instanceof Uint32Array&&a.length===1);assert.equal(++entropyCalls,1);a[0]=seed;return a;
}}).create({session});
const seenDraws=new Set();
function conserved(){
 const s=board.inspect({diagnostics:false}),p=v.progress(),w=rules.snapshot();
 const objects=s.coins.filter(x=>x.stage!=='lift');
 const live=new Map(objects.map(x=>[x.key,x]));
 assert.equal(objects.length,live.size);
 const expected=[...stock,...inserted,...gifts,...[...built.keys()].flatMap(id=>manifest.get(id).ids)];
 assert.equal(new Set(expected).size,expected.length);
 assert.equal(s.counts.total,expected.length);assert.equal(live.size+terminal.size,expected.length);
 for(const k of expected){
  assert(Number(live.has(k))+Number(terminal.has(k))===1,'lost or double-owned '+k);
  if(live.has(k))assert.equal(live.get(k).towerId,provenance.get(k));
 }
 const central=[...terminal].filter(([,x])=>x.lane==='center');
 assert.equal(p.recovered,central.length);
 assert.deepEqual([...paid.keys()].toSorted(),central.map(([k])=>k).toSorted());
 assert.equal(w.towers.length,manifest.size);
 for(const t of w.towers){
  const m=manifest.get(t.towerId);
  assert.equal(t.medals,m.ids.length);
  const b=built.get(t.towerId);
  if(!b){assert.equal(t.status,'requested');assert(m.ids.every(k=>!live.has(k)&&!terminal.has(k)));continue;}
  assert.equal(t.remaining,m.ids.filter(k=>live.has(k)).length);
  assert.equal(t.recovered,m.ids.filter(k=>terminal.get(k)?.lane==='center').length);
  assert.equal(t.sideLoss,m.ids.filter(k=>terminal.has(k)&&terminal.get(k).lane!=='center').length);
 }
 return {tick:s.tick,remaining:72-inserted.size,p,counts:s.counts,
  towers:w.towers.map(({towerId,medals,status,remaining,recovered,sideLoss})=>({towerId,medals,status,remaining,recovered,sideLoss})),
  lift:s.construction?.phase??null,hold:s.liftSafetyHold};
}
for(stepNo=0;stepNo<cap;stepNo++){
 const p=v.progress();
 if(stepNo%45===0&&p.pendingDraw&&!p.constructing&&!seenDraws.has(p.pendingDraw.id)){
  const id=p.pendingDraw.id;
  assert(v.startStage({session,activation:'stage-'+(++serial),drawId:id}).ok);seenDraws.add(id);
 }
 if(stepNo%90===0&&inserted.size<72&&p.phase==='field'&&!p.constructing){
  const xs=awards.length?[0,-.14,.10,0,.17,-.11,0]:[-.49,.49];
  v.insert({session,activation:'drop-'+(++serial),x:xs[inserted.size%xs.length]});
 }
 assert.equal(v.tick(step),1);
 const now=v.progress();
 assert.equal(now.failed,false);
 for(let e=v.peekChecker();e;e=v.peekChecker())assert(v.ackChecker(e.id));
 // Supply UI acknowledgement (display-only) is not a second physical feed.
 v.drainSupply();
 for(const e of v.drain()){
  const own=terminal.get(e.key);
  assert(!paid.has(e.key)&&own?.lane==='center');
  assert.equal(e.source,own.source);assert.equal(e.amount,1);assert.equal(e.support,'receiver');
  paid.set(e.key,stepNo+1);
 }
 const z=now.towerRise;
 if(!afterFirstWait&&z?.index===2&&z.phase==='waiting'){
  afterFirstWait=stepNo+1;
  const f=board.inspect({diagnostics:false}),g=f.geometry;
  blockObserved=f.coins.some(p=>p.towerId==='tower-12'&&p.stage==='main'&&
   Math.hypot(p.x-g.liftAperture.x,p.z-g.liftAperture.z)<.198);
 }
 if(z?.index===2&&z.phase==='raising')openingObserved=true;
 if(now.constructing!==hold||z?.phase!==priorPhase){
  hold=now.constructing;priorPhase=z?.phase;
  holdChanges.push([stepNo+1,inserted.size,hold,priorPhase??null]);
 }
 if(inserted.size===72&&!before72){
  before72=conserved();
  assert.equal(v.insert({session,activation:'no-over-budget',x:0}).reason,'trial-limit');
 }
 if(waiting&&before72&&stepNo-lastInput>=3600)break;
 if(!waiting&&built.size===2&&before72&&(!tail||stepNo-lastInput>=10800))break;
}
const end=conserved();
assert.equal(entropyCalls,1);assert.equal(sceneSeed,7619);
assert.equal(awards.length,1);assert.equal(awards[0].id,'round-3');
assert.deepEqual(draws.slice(0,9),['s0','j1','j1','j1','j1','j1','j7','j4','j2']);
assert.equal(provenance.size,1400);assert(before72,'normal 72 tokens not spent');assert(blockObserved);
assert(built.has('tower-12'));
const diagnostic={seed,sceneSeed,afterFirstWait,shots:inserted.size,first:built.get('tower-12'),second:built.get('tower-13'),
 buildIds:provenance.size,UIcenter:end.p.recovered,paidTower:[...paid.keys()].filter(k=>provenance.has(k)).length,
 endTick:end.tick,lastInput,tailTicks:end.tick-lastInput-1,cap,holdChanges,end:end.towers};
console.log(JSON.stringify(diagnostic));
if(waiting){
 assert.equal(built.size,1);assert.equal(acknowledged.size,1);
 assert(!openingObserved);assert.equal(end.p.towerRise.phase,'waiting');
 assert.equal(end.p.towerRise.layersSeen,0);
 assert.equal(end.p.towerRise.towerMedals,400);
}else{
 assert(openingObserved);assert.equal(built.size,2);assert.equal(acknowledged.size,2);
 assert.equal(end.p.physicallyBuilt,1400);
 assert.deepEqual([...built.values()].map(x=>[x.n,x.rows]),[[1000,167],[400,67]]);
 assert.equal(end.p.constructing,false);assert.equal(end.hold,false);
 assert.equal(end.p.towerRise,null);assert.equal(end.p.phase,'field');
 assert.equal(end.lift,null);
 if(tail)assert(end.tick-lastInput-1>=10800);
}
assert(v.close(session));assert(!v.close(session));assert.equal(v.tick(step),0);
assert.deepEqual(v.drain(),[]);
