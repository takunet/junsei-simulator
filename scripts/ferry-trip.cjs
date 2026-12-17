'use strict';
const assert = require('node:assert/strict');
const {createTrip,ROUTE_MS} = require('../src/onomichi_ferry');
Math.random=()=>{throw new Error('The demonstration ferry must not consume the shared RNG.');};
const s=createTrip(), t=()=>s.snapshot();
assert.equal(t().phase,'pier');
assert.equal(t().side,0);
assert.equal(t().z,-22);
for(const action of ['visitShop','soda','tote','leaveShop'])assert.equal(s.input(action),false);
assert.equal(s.input('look'),false);
assert.equal(s.input('land'),false);
assert.equal(s.advance(1e6),false);
assert.equal(s.input('board'),true);
assert.equal(s.input('board'),false);
assert.equal(s.input('visitShop'),false);
assert.equal(s.input('skip'),false);
assert.equal(s.input('cancel'),true);
assert.equal(s.input('board'),true);
assert.equal(s.input('depart'),true);
assert.equal(t().dest,1);
assert.equal(s.input('visitShop'),false);
assert.equal(s.input('land'),false);
assert.equal(s.advance(-6),false);
assert.equal(s.advance(Infinity),false);
assert.equal(t().progress,0);
let last=-22, speeds=[];
for(let i=0;i<10;i++){
 const progress=s.advance(ROUTE_MS/10), now=t();
 assert.equal(progress,i===9);
 assert.ok(now.z>last);
 last=now.z;
 speeds.push(now.speed);
}
assert.ok(speeds[4]>speeds[0]&&speeds[8]<speeds[4]);
assert.equal(t().phase,'moored');
assert.equal(t().side,0,'cannot be counted ashore before explicitly disembarking');
assert.equal(t().z,22);
assert.equal(s.input('visitShop'),false,'only after leaving the ferry and reaching the lookout');
assert.equal(s.input('land'),true);
assert.equal(t().side,1);
assert.equal(s.input('visitShop'),false,'the shop is not on the pier');
assert.equal(s.input('look'),true);
const visit=trip=>{
 const view=trip.snapshot(), press=(action)=>assert.equal(trip.input(action),true,action);
 const noChange=(phase,shopItem)=>assert.deepEqual(trip.snapshot(),{...view,phase,shopItem});
 assert.equal(view.side,1);assert.equal(view.observation,true);
 press('visitShop');noChange('shop',null);
 for(const action of ['boardBike','visitShop','ride','look','board','depart','land','skip','brake','pedal','cancel']){
   assert.equal(trip.input(action),false,action);
 }
 assert.equal(trip.advance(250000),false,'stationary shop must not advance the ride');
 press('soda');noChange('shop','soda');
 press('soda');noChange('shop',null);
 press('tote');noChange('shop','tote');
 press('leaveShop');noChange('pier',null);
 press('visitShop');noChange('shop',null);
 press('leaveShop');noChange('pier',null);
};
visit(s);
assert.equal(t().observation,true);
assert.equal(s.input('board'),false);
assert.equal(s.input('look'),true);
assert.equal(s.input('board'),true);
assert.equal(s.input('depart'),true);
s.advance(ROUTE_MS*.5);
assert.ok(Math.abs(t().z)<.000001);
assert.equal(t().dir,-1);
assert.equal(s.input('skip'),true);
assert.equal(t().z,-22);
assert.equal(s.input('land'),true);
assert.equal(t().side,0);
assert.equal(t().dest,1);
assert.equal(t().progress,0);
assert.equal(createTrip().snapshot().sequence,0,'new entry resets this local trial');
console.log('FERRY_TRIP_OK');

// Exercise the actual lender, not a second simulated bicycle. Only the street
// HUD element receiving the mount/dismount click is stubbed here.
const save=Object.freeze({walletYen:3500});
const core={mode:'free',getSave:()=>save};
let toggle;
const stub=()=>({dataset:{},append(){},setAttribute(){},addEventListener(name,handler){
  if(this.id==='junBikeToggle'&&name==='click')toggle=handler;
}});
const canvas={isConnected:true,parentElement:stub(),dataset:{townWebgl:'active'},focus(){}};
const env={Math,window:{__JUN_CORE:core,addEventListener(){}},
  document:{createElement:stub,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},
  MutationObserver:class{}};
require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../src/onomichi_bicycle'),'utf8'),env);
const model=env.window.__JUN_BICYCLE;
const walker={junX:model.racks[0].x,junZ:model.racks[0].z};
const town=model.create(walker,{canvas});
town.tick(0);
const lease=town.takeFerryBike, rack=town.snapshot;
assert.equal(lease(),null);
assert.equal(toggle(),true);
assert.equal(town.leaveForTravel('locHalows'),undefined);
assert.equal(rack().dock,'home');
assert.equal(toggle(),true);
const arrive=town.leaveForTravel('locQuay');
assert.equal(rack().dock,'home','an interrupted approach does not deliver the bike');
assert.equal(lease(),null);
arrive();
assert.equal(rack().dock,'station');
assert.equal(rack().mounted,false);
canvas.dataset.townWebgl='inactive';assert.equal(lease(),null);
canvas.dataset.townWebgl='active';
core.mode='story';assert.equal(lease(),null);
core.mode='free';
assert.equal(createTrip().input('boardBike'),false);
const press=(trip,...keys)=>keys.forEach(key=>assert.equal(trip.input(key),true,key));
const ferry=createTrip(lease);
press(ferry,'boardBike');
assert.equal(lease(),null,'no second lender while the loan is on deck');
assert.equal(ferry.input('boardBike'),false);
press(ferry,'cancel');
assert.equal(rack().canBoard,true);
press(ferry,'board','depart','skip','land','look','look','board','depart','skip','land');
assert.equal(rack().onFerry,false,'the foot passenger never borrows a bike');
for(const cadence of [1000/60,1000/30,100]){
  press(ferry,'boardBike','depart','skip','land');
  assert.equal(ferry.input('land'),false);
  assert.equal(ferry.input('boardBike'),false);
  assert.equal(ferry.input('look'),false);
  press(ferry,'ride');
  ferry.advance(900);
  const moving=ferry.snapshot();
  assert.ok(moving.coast>0&&moving.velocity>0&&moving.spin>0&&moving.crank>0);
  assert.equal(ferry.input('board'),false);
  assert.equal(ferry.input('visitShop'),false);
  press(ferry,'brake');ferry.advance(800);
  const stopped=ferry.snapshot();
  assert.equal(ferry.input('visitShop'),false,'stopping mid-route does not teleport to the shop');
  assert.ok(stopped.coast>moving.coast&&stopped.velocity===0,'braking is not a teleport');
  ferry.advance(800);
  assert.deepEqual(ferry.snapshot(),stopped);
  press(ferry,'pedal');
  for(let n=0;n<2;n++){
    if(n)press(ferry,'ride');
    for(let i=0;i<10000/cadence&&ferry.snapshot().phase==='riding';i++)ferry.advance(cadence);
    assert.equal(ferry.snapshot().phase,'pier');
    assert.equal(ferry.snapshot().coast,1-n);
    assert.equal(ferry.snapshot().velocity,0);
    if(!n){
      assert.equal(ferry.input('board'),false,'no ship at the lookout');
      visit(ferry);
      assert.equal(lease(),null,'browsing cannot unlock a second bike');
    }
  }
  press(ferry,'board','cancel');
  assert.equal(rack().onFerry,true,'on the island the same bicycle stays with the player');
  press(ferry,'board','depart','skip');
  assert.equal(rack().onFerry,true);
  press(ferry,'land');
  assert.equal(rack().canBoard,true,'only landing at the station returns the loan');
}
const full=['boardBike','depart','skip','land','ride','skip','ride','skip','board','depart','skip','land'];
for(let n=0;n<=full.length;n++){
  const local=createTrip(lease);
  press(local,...full.slice(0,n));
  local.dispose();local.dispose();
  assert.equal(rack().canBoard,true);
  assert.equal(local.input('boardBike'),false);
  assert.equal(local.advance(50000),false);
}
const unmountAtShop=createTrip(lease);
press(unmountAtShop,'boardBike','depart','skip','land','ride','skip','visitShop','soda');
assert.equal(rack().onFerry,true);
unmountAtShop.dispose();unmountAtShop.dispose();
assert.equal(rack().canBoard,true);
for(const action of ['visitShop','soda','tote','leaveShop','ride'])assert.equal(unmountAtShop.input(action),false);
console.log('FERRY_SHOP_OK',JSON.stringify({foot:true,bike:true,blockedPhases:true,looks:2,oneLoan:true,dispose:true,noRandom:true}));
console.log('FERRY_BICYCLE_OK',JSON.stringify({cadences:3,interruptions:full.length+1,dock:rack().dock}));

// A failed write must not mutate a legacy save, and a concurrent confirmation
// must not spend a second time even while the durable commit is waiting.
(async()=>{
  const {SODA,settleSoda,hasSoda}=require('../src/onomichi_ferry');
  let save={day:8,walletYen:2*SODA.price,rpg:{hp:99,timeSlot:2,diary:[],unrelated:{kept:true}}};
  const previous=structuredClone(save);
  let release,passed=false;
  const core={mode:'free',getSave:()=>save,persistHousingReplacement:(old,next,verify)=>
    new Promise(resolve=>{release=()=>{if(passed&&save===old&&verify()){save=next;resolve(true);}else resolve(false);};})};
  assert.equal(hasSoda(save),false);
  const declined=settleSoda(core,'carry');release();
  assert.equal((await declined).ok,false);
  assert.deepEqual(save,previous,'failed save leaves wallet, diary, bag and HP unchanged');
  passed=true;
  let open=true;
  const closed=settleSoda(core,'carry',()=>open);open=false;release();
  assert.equal((await closed).ok,false);
  assert.deepEqual(save,previous,'a closed checkout cannot settle later');
  const charged=settleSoda(core,'carry');
  assert.equal((await settleSoda(core,'here')).ok,false,'concurrent second buy refused');
  release();assert.equal((await charged).ok,true);assert.equal(save.walletYen,SODA.price);
  assert.equal(hasSoda(save),true);assert.equal(save.rpg.hp,99);
  const onSite=settleSoda(core,'here');release();
  assert.equal((await onSite).recovered,1);assert.equal(hasSoda(save),true,'on-site purchase leaves carried bottle alone');
  const fromBag=settleSoda(core,'bag');release();
  assert.equal((await fromBag).ok,true);assert.equal(save.walletYen,0);assert.equal(hasSoda(save),false);
  assert.deepEqual(save.rpg.unrelated,{kept:true});
  assert.equal(save.rpg.timeSlot,2);
  assert.equal(save.cashLedger.length,2);
  assert.equal((await settleSoda(core,'bag')).ok,false);
  console.log('FERRY_SODA_SETTLEMENT_OK rollback, stale checkout, concurrent confirmation, HP cap, ledger and carried bottle');
})().catch(e=>{console.error(e);process.exitCode=1;});
