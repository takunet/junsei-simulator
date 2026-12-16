'use strict';
const a=require('node:assert/strict');
const E=require('../src/shiogane/same-width/center-lift-board.js');
const A=require('../src/shiogane/same-width/rising-award.js');
require('../src/shiogane/same-width/scene-seed.js');
const session='occupied-build-test',defs=globalThis.__LAB_EQUAL_SEED;
const m=E.create({session,settings:{initial:[{x:0,z:3.214,stage:'main'},{x:.12,z:3.197,stage:'main'}],checkers:defs.checkers}});
const n=[1000,400],plans=n.map((medals,i)=>A.makeTowerManifest({towerId:'earned-'+(i+1),medals}));
a(m.reserveRise({session,awardId:'already-won',towers:plans.map(v=>({towerId:v.towerId,pieces:v.pieces,liftPieces:v.liftPieces,liftLayers:v.liftLayers.map(o=>o.pieces)}))}).ok);
const evidence={contacts:new Set(),rows:0,lastZ:0,held:false,first:null,second:false,began:0,beamReturn:false};
for(let t=0;t<6000;t++){
  m.tick(E.core.step);
  const s=m.inspect();
  if(s.liftSweep?.mode==='clearing'){
    a(s.liftSafetyHold);
    if(s.liftSweep.z<evidence.lastZ-1e-7)evidence.lastZ=0;
    a(s.liftSweep.z>=evidence.lastZ);
    evidence.lastZ=s.liftSweep.z;
    if(!evidence.held){a.equal(m.insert({session,x:0,activation:'during-guard'}).ok,false);evidence.held=true;}
  }
  if(s.liftSweep?.mode==='returning')evidence.beamReturn=true;
  for(const e of m.drain()){
    if(e.type==='lift-clearance-contact'){a.equal(e.origin,'initial');a(!e.towerId);evidence.contacts.add(e.key);}
    if(e.type==='tower-lift-progress'&&e.phase==='raising'&&e.towerId==='earned-1')evidence.rows++;
    if(e.type==='outlet'&&!evidence.first)a.fail('no direct receiver credit from the clearance blade');
    if(e.type==='tower-built'&&e.towerId==='earned-1'){
      evidence.first=e;const r=s.coins.filter(p=>p.towerId==='earned-1');a.equal(r.length,1000);
      a(r.every(p=>Math.abs(p.x)<.15&&Math.abs(p.z-3.08)<.15));a.equal(s.liftSweep,null);
    } else if(e.type==='tower-built')evidence.second=true;
  }
  if(evidence.first&&s.tick>evidence.first.tick+160)break;
}
a(evidence.contacts.size>=2);a(evidence.beamReturn);
a.equal(evidence.rows,167);
a(evidence.held&&evidence.first&&!evidence.second);
a(m.insert({session,x:0,activation:'after-standing'}).ok);
a.equal(m.inspect().counts.total,1003);
console.log('SHIOGANE_BLOCKED_HATCH_TO_REAL_1000_OK',JSON.stringify({swept:[...evidence.contacts],rows:evidence.rows,stood:evidence.first.tick,nextStillWaiting:true,normalInputRecovered:true}));
