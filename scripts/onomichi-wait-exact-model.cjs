'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const raw=fs.readFileSync(path.join(root,'src/rpg_hub.js'),'utf8');
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root,'src/onomichi_town_clock.js'),'utf8'),ctx);
const clock=ctx.__JUN_TOWN_CLOCK;
const legacy=(day=1,slot=0)=>({gameMode:'free',day,rpg:{timeSlot:slot}});
const state=(day,offset)=>{
 const at=clock.plan(legacy(day),offset).to;
 return {gameMode:'free',day,walletYen:50200,rentArrears:0,
   rpg:{timeSlot:at.slot,townClockAt:at.stamp,hp:80,portDays:{food:{lots:[{expires:day+1}]}}}};
};
let checks=0;
for(let offset=0;offset<1440;offset++){
 const s=state(15,offset);
 const at=clock.read(s), left=at.minutesToNextBoundary, wall=d=>(at.wallMinute+d+1440)%1440;
 Object.freeze(s.rpg);Object.freeze(s);
 assert.equal(clock.planInSlot(s,wall(0)),null);
 assert.equal(clock.planInSlot(s,wall(-1)),null);
 assert.equal(clock.planInSlot(s,wall(left)),null);
 if(left===1)assert.equal(clock.planInSlot(s,wall(1)),null);
 else{
  for(const n of [1,left-1]){
   const p=clock.planInSlot(s,wall(n));
   assert.equal(p.to.stamp,at.stamp+n);assert.equal(p.to.day,15);assert.equal(p.to.slot,at.slot);
   assert.equal(p.boundaries.length,0);
  }
 }
 checks++;
}
for(const bad of [null,undefined,Infinity,NaN,'60',-1,1440,61.5]){
 assert.equal(clock.planInSlot(legacy(),bad),null,JSON.stringify(bad));
}
assert.equal(clock.planInSlot({gameMode:'story',day:1,rpg:{timeSlot:0}},544),null);
assert.equal(clock.planInSlot(state(1000000,1439),540),null);
assert.equal(clock.planInSlot(legacy(),541).from.source,'slot-start');
assert.equal(clock.planInSlot(legacy(),541).to.label,'09:01');

const f=raw.indexOf('  function commitExactTownWait('),e=raw.indexOf('  function exactWaitOverlayOpen(',f);
assert.ok(f>=0&&e>f);
let s, writes=0, persisted=true, editable=true, mode='free';
const rig=vm.createContext({window:{__JUN_TOWN_CLOCK:clock},freeLife:()=>mode==='free',
 core:{getSave:()=>s,canReplaceSave:()=>editable,persist:(mark)=>{assert.equal(mark,false);writes++;return persisted;}},
 advanceTimeSlot:()=>{throw Error('must never enter legacy slot or dawn logic');},
 maybeTriggerRandomHappening:()=>{throw Error('must never draw a street event');}
});
vm.runInContext(raw.slice(f,e)+'\nthis.commit=commitExactTownWait;',rig);
const redacted=(s)=>JSON.stringify({...s,rpg:{...s.rpg,townClockAt:undefined}});
const forbidCabinet=(s)=>Object.defineProperty(s,'clockMin',{
 get(){throw Error('cabinet clock read');},set(){throw Error('cabinet clock write');}
});
{
 s=state(7,895);forbidCabinet(s);
 const snap=redacted(s),tick=clock.read(s).stamp;
 const p=rig.commit(s,tick,0);
 assert.equal(p.label,'00:00');assert.equal(p.saved,true);
 assert.equal(s.day,7);assert.equal(s.rpg.timeSlot,3);assert.equal(redacted(s),snap);assert.equal(writes,1);
 assert.equal(rig.commit(s,tick,1),null,'stale/duplicate commit does not write');
 assert.equal(writes,1);
}
for(const day of [7,15,105,1000000]){
 s=state(day,1420);forbidCabinet(s);
 const old=redacted(s),tick=clock.read(s).stamp,count=writes;
 assert.equal(rig.commit(s,tick,540),null,'09:00 including rent/pay mornings cannot run');
 assert.equal(writes,count);
 assert.equal(rig.commit(s,tick,539).label,'08:59');
 assert.equal(redacted(s),old);assert.equal(s.day,day);assert.equal(writes,count+1);
}
{
 s=legacy();forbidCabinet(s);
 const tick=clock.read(s).stamp, count=writes;
 assert.equal(rig.commit({...s},tick,541),null,'replaced save must not be changed');
 mode='story';assert.equal(rig.commit(s,tick,541),null);
 mode='free';editable=false;assert.equal(rig.commit(s,tick,541),null);
 assert.equal(Object.hasOwn(s.rpg,'townClockAt'),false);
 assert.equal(writes,count);
 editable=true;persisted=false;
 assert.equal(rig.commit(s,tick,541).saved,false);
 assert.equal(clock.read(s).label,'09:01','existing unconfirmed persistence semantics retained');
 assert.equal(writes,count+1);
}
console.log('ONOMICHI_EXACT_WAIT_MODEL_OK',checks,'minute boundaries; no cabinet/ledger calls; old and protected saves');
