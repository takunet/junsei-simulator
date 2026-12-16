/* Pure tests: no DOM, storage, actual clock, build changes or browser. */
'use strict';
const assert=require('node:assert/strict');
require('../src/onomichi_town_clock.js');
const {read,plan,maxPlanMinutes}=globalThis.__JUN_TOWN_CLOCK;
const make=(day,slot,stamp)=>Object.freeze({gameMode:'free',day,clockMin:1365.5,
  rpg:Object.freeze({timeSlot:slot,...(stamp===undefined?{}:{townClockAt:stamp})})});
const picked=p=>[p.day,p.slot,p.label,p.stamp,p.minutesToNextBoundary,p.source];
const edges=p=>p.boundaries.map(b=>[b.kind,b.at,b.fromDay,b.fromSlot,b.day,b.slot,b.label]);
const expectedSlots=[
  [1,0,'09:00',0,240,'slot-start'],[1,1,'13:00',240,240,'slot-start'],
  [1,2,'17:00',480,240,'slot-start'],[1,3,'21:00',720,240,'slot-start'],
  [1,4,'01:00',960,480,'slot-start'],
];
assert.deepEqual(expectedSlots.map((x,i)=>picked(read(make(1,i)))),expectedSlots);

// Stored town minutes must agree with both compatibility fields.
assert.deepEqual(picked(read(make(1,0,0))),[1,0,'09:00',0,240,'town']);
assert.deepEqual(picked(read(make(2,1,1681))),[2,1,'13:01',1681,239,'town']);
assert.deepEqual(picked(read(make(2,1,241))),[2,1,'13:00',1680,240,'slot-start']);
assert.deepEqual(picked(read(make(1,0,240))),expectedSlots[0]);
for(const invalid of [null,NaN,Infinity,-1,1.5,'100',{},Number.MAX_SAFE_INTEGER]){
  const v=make(1,0,invalid);
  assert.deepEqual(picked(read(v)),expectedSlots[0]);
  assert.equal(v.rpg.townClockAt,invalid,'validation must not migrate or rewrite data');
}
const inherited=Object.assign(Object.create({townClockAt:70}),{timeSlot:0});
assert.deepEqual(picked(read({gameMode:'free',day:1,rpg:inherited})),expectedSlots[0]);
for(const invalid of [null,{},[],make(0,0),make(1000001,0),make(1,-1),make(1,5),make(1,'2'),
  {gameMode:'free',day:1,rpg:[]},{gameMode:'free',day:1}]){
  assert.equal(read(invalid),null);assert.equal(plan(invalid,15),null);
}
const story={gameMode:'story',day:59,get rpg(){throw new Error('must not inspect Story state');}};
assert.equal(read(story),null);assert.equal(plan(story,1440),null);
assert.equal(read({day:1,rpg:{timeSlot:0,townClockAt:10}}),null,'legacy Story has no gameMode');
const cabinet={gameMode:'free',day:1,rpg:{timeSlot:3,townClockAt:881},
  get clockMin(){throw new Error('must not read the cabinet clock');},
  get walletYen(){throw new Error('must not read player finances');}};
assert.equal(plan(cabinet,1).to.label,'23:42');

// Midnight, the start of the deep-night slot, and the next game day differ.
assert.deepEqual(picked(plan(make(1,3,899),1).to),[1,3,'00:00',900,60,'planned']);
assert.deepEqual(edges(plan(make(1,3,899),1)),[]);
assert.deepEqual(edges(plan(make(1,3,959),1)),[['slot',960,1,3,1,4,'01:00']]);
assert.deepEqual(edges(plan(make(1,4,1439),1)),[['morning',1440,1,4,2,0,'09:00']]);
assert.equal(plan(make(1,4,1439),1).to.minutesToNextBoundary,240);

const full=plan(make(1,0),1440);
assert.deepEqual(edges(full),[
  ['slot',240,1,0,1,1,'13:00'],['slot',480,1,1,1,2,'17:00'],
  ['slot',720,1,2,1,3,'21:00'],['slot',960,1,3,1,4,'01:00'],
  ['morning',1440,1,4,2,0,'09:00'],
]);
assert.equal(full.to.day,2);
assert.equal(full.boundaries.filter(e=>e.kind==='morning').length,1);
assert.deepEqual(edges(plan(make(1,4,1440-1),1+240)),[
  ['morning',1440,1,4,2,0,'09:00'],['slot',1680,2,0,2,1,'13:00'],
]);
assert.deepEqual(edges(plan(make(1,1,240),0)),[]);
assert.deepEqual(edges(plan(make(1,1,240),1)),[]);
assert.equal(plan(make(1,1,240),0).to.label,'13:00');
assert.ok(Object.isFrozen(full)&&Object.isFrozen(full.from)&&Object.isFrozen(full.to)&&
  Object.isFrozen(full.boundaries)&&full.boundaries.every(Object.isFrozen));

const limit=plan(make(1,0,0),maxPlanMinutes);
assert.equal(limit.boundaries.length,35);
assert.equal(new Set(limit.boundaries.map(e=>e.at)).size,35);
assert.equal(limit.boundaries.filter(e=>e.kind==='morning').length,7);
assert.equal(limit.to.day,8);
for(const bad of [-1,0.25,NaN,Infinity,'15',maxPlanMinutes+1]) assert.equal(plan(make(1,0,0),bad),null);
assert.equal(plan(make(1000000,4,1439999999),1),null,'cannot wrap to an invalid save day');

// Partitioning a plan at its destination or re-planning after a stop preserves
// the same ordered crossings. The midpoint is reconstructed from public fields.
const route=plan(make(365,3,364*1440+722),4300);
const mid=plan(make(365,3,364*1440+722),1645);
const rest=plan(make(mid.to.day,mid.to.slot,mid.to.stamp),4300-1645);
assert.deepEqual(route.to,rest.to);
assert.deepEqual(edges(route),[...edges(mid),...edges(rest)]);
assert.ok(route.boundaries.some(e=>e.day===366&&e.kind==='morning'));
assert.equal(route.to.stamp-route.from.stamp,4300);

// Fixed progression without wall time or gameplay entropy.
const oldNow=Date.now, oldRandom=Math.random;
try{
  Date.now=Math.random=()=>{throw new Error('uses wall time or RNG');};
  for(let stamp=0;stamp<2880;stamp++){
    const d=Math.floor(stamp/1440)+1, n=stamp%1440;
    const slot=n<240?0:n<480?1:n<720?2:n<960?3:4;
    const save=make(d,slot,stamp), from=read(save), result=plan(save,1);
    assert.equal(from.stamp,stamp);assert.equal(from.slot,slot);
    assert.equal(result.to.wallMinute,(540+(stamp+1)%1440)%1440);
    assert.equal(result.boundaries.length,from.minutesToNextBoundary===1?1:0);
    assert.equal(save.rpg.townClockAt,stamp);
  }
}finally{Date.now=oldNow;Math.random=oldRandom;}
console.log('ONOMICHI_TOWN_CLOCK_OK: minute pairs, slot edges, 09:00 day rollover, old/Story isolation, pure planning');
