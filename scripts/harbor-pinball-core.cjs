// Node 24. Fixed-time tests of the same dependency-free core used in the cabinet.
const assert = require('node:assert/strict');
require('../src/harbor_pinball_core.js');
const {create,table} = globalThis.HarborPinCore;
const H=1/240;
function shoot(game,ticks) {
  game.step(0,{plunger:true});
  for (let j=0;j<ticks;j++) game.step(H,{plunger:true});
  game.step(0,{});
  assert.equal(game.state.phase,'play');
}
function flight(fps) {
  const events=[],game=create(e=>events.push(e));
  for (let n=0;n<fps*3;n++) game.step(1/fps,{plunger:n<fps*.5,left:n>=fps*2});
  return {state:game.state,events};
}
assert.deepEqual(flight(30),flight(120));
assert.deepEqual(flight(144),flight(60));

{
  const events=[],g=create(e=>events.push(e));
  g.step(.1,{plunger:true});
  g.cancelPull();
  g.step(H,{});
  assert.equal(g.state.phase,'ready');
  assert.equal(g.state.power,0);
  assert.deepEqual(events,[]);
  for(let number=1;number<=3;number++){
    assert.equal(g.state.number,number);
    assert.equal(g.state.phase,'ready');
    shoot(g,216);
    for(let i=0;i<60*40 && ['play','drain'].includes(g.state.phase);i++)g.step(1/60,{});
  }
  assert.equal(g.state.phase,'over');
  assert.equal(events.filter(e=>e==='drain').length,3);
  assert.equal(events.filter(e=>e==='launch').length,3);
  const final=structuredClone(g.state);
  for(let i=0;i<300;i++)g.step(H,{plunger:i<100,left:true,right:true});
  assert.deepEqual(g.state,final);
}

for (const side of ['left','right']) {
  const g=create(),s=g.state;
  shoot(g,0);
  Object.assign(s.ball,{x:side==='left'?125:197,y:469,vx:0,vy:120});
  for(let i=0;i<12;i++)g.step(H,{[side]:true});
  assert.ok(s.ball.vy< -250,side+' rising flipper returns the ball');
}
{
  const g=create(),s=g.state;
  shoot(g,0);
  for(const p of table.lanes){
    Object.assign(s.ball,{x:p.x,y:p.y-.1,vx:0,vy:120});
    g.step(H,{});
  }
  assert.equal(s.score,950);
  assert.equal(s.multiplier,2);
  assert.deepEqual(s.lit,[false,false,false]);
  Object.assign(s.ball,{x:102,y:131.9,vx:0,vy:120});
  g.step(H,{});
  assert.equal(s.score,1150);
  assert.ok(s.ball.vy<0);
}

// Exercise every spring input length through a real hands-off drain.
// Use limits rather than exact scores because trig rounding varies by engine.
const hit=new Set(),times=[];
let maxHeight=0;
for(let pull=0;pull<=216;pull++){
  const g=create(e=>hit.add(e)),s=g.state;
  shoot(g,pull);
  const start=s.time;
  let top=560;
  for(let i=0;i<36*60 && s.phase==='play';i++){
    g.step(1/60,{});
    const b=s.ball;
    assert.ok(b.x>0 && b.x<350 && b.y>0);
    top=Math.min(top,b.y);
  }
  assert.equal(s.phase,'drain','stuck at pull tick '+pull);
  assert.ok(top<110,'failed launch');
  maxHeight=Math.max(top,maxHeight);
  times.push(s.time-start);
}
for(const e of ['lane','launch','drain','sling','bumper','rail'])assert.ok(hit.has(e),e);
console.log('PINBALL_CORE_OK',times.length,'launches, mean flight seconds',
  (times.reduce((a,b)=>a+b,0)/times.length).toFixed(2),'lowest apex y',maxHeight.toFixed(2));
