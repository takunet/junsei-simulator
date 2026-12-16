// Fixed-step regression for the bicycle movement. No browser, clock, RNG,
// state migration or real-world traffic data is needed.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const sandbox={window:{},Math:Object.create(Math)};
sandbox.Math.random=()=>{throw Error('a bicycle frame cannot consume gameplay randomness')};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/onomichi_bicycle.js'),'utf8'),sandbox);
const {physics,supported,racks}=sandbox.window.__JUN_BICYCLE;
const bike=(rack=racks[0])=>({...rack,speed:0,steer:0,spin:0,crank:0,lean:0});
const step=(p,input,n,dt=1/60,test=supported)=>{
  const hits=[];
  for(let i=0;i<n;i++){
    hits.push(physics(p,input,dt,test));
    assert.ok(supported(p.x,p.z,p.yaw),'every ridden pose stays on the permitted road');
  }
  return hits.filter(Boolean).length;
};
const east={gas:1,heading:Math.PI/2},west={gas:1,heading:-Math.PI/2};
for(const rack of racks)assert.ok(supported(rack.x,rack.z,rack.yaw),'every dock has a valid exit');
assert.equal(supported(-5.35,-3.2,Math.PI),false,'no route through a store lot');
assert.equal(supported(0,-10.1,Math.PI),false,'no route through the shore');
const p=bike();
step(p,east,1);
assert.ok(p.speed>0&&p.speed<.5,'the bike starts from rest, not full speed');
step(p,east,41);
const peak=p.speed,beforeBrake=p.x;
assert.ok(peak>4&&p.x>-3);
step(p,{gas:0,braking:true},40);
assert.equal(p.speed,0);
const brakingDistance=p.x-beforeBrake;
assert.ok(brakingDistance>.4&&brakingDistance<1.9);
assert.ok(p.spin>0&&p.crank>0);
const coast=bike();step(coast,east,42);
step(coast,{gas:0},40);
assert.ok(coast.x>p.x && coast.speed>0,'release coasts longer than braking');
const bound=bike();assert.ok(step(bound,east,300)>0,'contact stops before the far curb');
assert.equal(bound.speed,0);
assert.ok(bound.x<8.56);
const turnaround=bound.x;
step(bound,west,240);
assert.ok(bound.x<turnaround-3,'can turn back after meeting a curb');
step(bound,{gas:0,braking:true},80);
assert.equal(bound.speed,0);
const turn=bike(racks[2]);step(turn,{gas:1,heading:0},63);
const heading=turn.yaw;
step(turn,east,25);
assert.ok(Math.abs(turn.yaw-heading)>.16,'handlebars produce heading change, not side-sliding');
assert.ok(Number.isFinite(turn.steer)&&Math.abs(turn.steer)<=.68);
const slow=bike(),fast=bike();
step(slow,east,36,1/30);step(fast,east,72,1/60);
assert.ok(Math.abs(slow.x-fast.x)<.17,'stable real-time distance at 30/60 Hz');
const safe=bike();
step(safe,east,210,1/30,(x,z,yaw)=>supported(x,z,yaw)&&x<0);
assert.ok(safe.x<0&&safe.speed===0,'an extra contact never tunnels through its stop plane');
console.log('BICYCLE_MODEL_OK',JSON.stringify({peak,brakingDistance,boundary:turnaround,returnX:bound.x}));
