'use strict';
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const api=require('./two-tier-pusher.js'),G=api.geometry;
const hashes=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const r=(d)=>+d.toFixed(6),H=api.step;
assert.equal(api.diameter,.096);assert.equal(api.thickness,.0063);
assert.ok(Math.abs(2.60*24.4/660-api.diameter)<.0002);
assert.ok(Math.abs(2.60*1.6/660-api.thickness)<.00001);
function fire(m,frames,maxBatch,commands=[],visit=()=>{}){
  let now=m.inspect().tick,c=0;
  while(now<frames){
    if(commands[c]?.tick===now){
      assert.equal(m.insert(commands[c]).ok,true);
      c++;
    }
    const n=Math.min(maxBatch,frames-now,(commands[c]?.tick??frames)-now);
    m.tick(n*H);now+=n;
    visit(m.drain(),now,m);
  }
}
function verify(events,m){
  const stages=new Map(),eventIds=new Set(),origin=new Map();
  let firstFlight=null,firstLower=null,largestFall=0;
  for(const e of events){
    assert.ok(!eventIds.has(e.id),e.id+' repeated');eventIds.add(e.id);
    assert.ok([e.x,e.y,e.z].every(Number.isFinite)&&Number.isInteger(e.tick));
    assert.ok(['initial','inserted'].includes(e.origin));
    assert.ok(!origin.has(e.key)||origin.get(e.key)===e.origin);
    origin.set(e.key,e.origin);
    const record=stages.get(e.key)||[];
    assert.ok(record.length===0||e.tick>=record.at(-1).tick,'event order backwards');
    switch(e.type){
      case 'insert':assert.equal(record.length,0);assert.equal(e.origin,'inserted');assert.equal(e.y,G.entryY);break;
      case 'land-upper':assert.equal(record.at(-1)?.type,'insert');assert.ok(e.tick>record.at(-1).tick);break;
      case 'upper-lip':
        if(e.origin==='inserted')assert.equal(record.at(-1)?.type,'land-upper');
        assert.ok(e.z>G.topLip&&e.previousZ<=G.topLip+api.radius*.30);
        assert.ok(e.y>=G.topY-.018);
        if(firstFlight===null&&e.origin==='inserted')firstFlight=e;
        break;
      case 'land-lower':{
        const u=record.at(-1);
        assert.equal(u.type,'upper-lip');
        assert.ok(e.tick-u.tick>=13&&e.tick-u.tick<=20,'transfer skipped visible airborne frames');
        largestFall=Math.max(largestFall,e.tick-u.tick);
        assert.ok(e.y<G.topY-.17&&e.y>G.mainY&&e.z>G.topLip);
        if(firstFlight?.key===e.key)firstLower=e;
        break;
      }
      case 'lower-lip':
        if(e.origin==='inserted'||record.length)assert.equal(record.at(-1)?.type,'land-lower');
        assert.ok(e.z>G.mainLip&&e.previousZ<=G.mainLip+api.radius*.30);
        break;
      case 'outlet':
        assert.equal(record.at(-1)?.type,'lower-lip');
        assert.ok(e.tick-record.at(-1).tick>=19&&e.y<-.52&&e.z>G.mainLip);
        assert.equal(e.lane,e.x<-.44?'left':e.x>.44?'right':'center');
        break;
      default:throw Error('unexpected physical observation '+e.type);
    }
    record.push(e);stages.set(e.key,record);
  }
  const model=m.inspect(),cnt=model.counts;
  const fromEvents=events.filter(e=>e.type==='outlet');
  assert.equal(fromEvents.length,cnt.trayTouch);
  assert.equal(Object.values(cnt.outlets).reduce((a,b)=>a+b),cnt.trayTouch);
  assert.equal(Object.values(cnt.inventory).reduce((a,b)=>a+b),cnt.total);
  assert.equal(cnt.initial+cnt.inserted,cnt.total);
  assert.equal(cnt.live+cnt.trayTouch,cnt.total);
  assert.equal(new Set(model.coins.map(p=>p.key)).size,model.coins.length);
  assert.ok(model.coins.every(p=>Number.isFinite(p.y)&&p.y>-1&&p.z>=G.mainBack-.12&&p.z<G.end+.1));
  for(const coin of model.coins){
    if(origin.has(coin.key))assert.equal(coin.origin,origin.get(coin.key));
    if(coin.origin==='inserted'&&coin.stage==='lower')assert(stages.get(coin.key).some(e=>e.type==='land-lower'));
  }
  const fullReceipt=[...stages.values()].find(l=>l[0].origin==='inserted'&&l.at(-1).type==='outlet');
  assert.ok(fullReceipt,'one inserted body must reach the lower outlet naturally');
  assert.ok(firstLower.tick>firstFlight.tick);
  return {firstFlight,firstLower,largestFall,fullReceipt};
}
const lane=Array.from({length:100},(_,i)=>({tick:29+i*65,activation:'a'+i,x:0}));
const checks=[];
for(const cadence of [1,2,4]){
  const m=api.create({seed:413}),events=[],frames={};
  const initial=m.inspect();
  assert.ok(initial.coins.filter(p=>p.support==='carrier').length>=4);
  fire(m,10200,cadence,lane,(es,n,sim)=>{
    if(cadence===1){
      for(const e of es)if(e.origin==='inserted'&&e.type==='upper-lip'&&!frames.depart){frames.depart=e.key;}
      if(frames.depart&&!frames.flight&&sim.inspect().coins.some(c=>c.key===frames.depart&&c.stage==='upper-air'&&c.y<.23&&c.y>.09))
        frames.flight=sim.inspect().coins.find(c=>c.key===frames.depart);
    }
    events.push(...es);
  });
  const verdict=verify(events,m),s=m.inspect();
  if(cadence===1)assert.ok(frames.flight&&!frames.flight.support,'a visible unsupported frame actually exists');
  checks.push({hash:hashes([s,events]),counts:s.counts,
    timings:verdict.fullReceipt.map(e=>[e.type,e.tick,r(e.y),r(e.z)]),
    observedFlight:cadenceFlight(frames),maxUpperFallTicks:verdict.largestFall});
}
function cadenceFlight(frames){return frames.flight?.y??null;}
assert.equal(checks[0].hash,checks[1].hash);assert.equal(checks[1].hash,checks[2].hash);

const idle=api.create(),idleBefore=idle.inspect();
const idleTape=[];fire(idle,10800,4,[],es=>idleTape.push(...es));
assert.equal(idle.inspect().counts.inserted,0);
assert.equal(idle.inspect().counts.trayTouch,0);
assert.equal(idle.inspect().counts.total,idleBefore.counts.total);
assert.equal(idleTape.filter(e=>e.type==='outlet').length,0);
const unmoved=api.create({initial:[],motor:false}),emptyEvents=[];
fire(unmoved,240,4,[{activation:'one',x:.1,tick:0}],es=>emptyEvents.push(...es));
assert.deepEqual(emptyEvents.map(e=>e.type),['insert','land-upper']);
assert.equal(unmoved.insert({activation:'one',x:.7}).reason,'duplicate-input');
assert.equal(unmoved.inspect().counts.inserted,1);
assert.equal(unmoved.inspect().counts.inventory.upper,1);
assert.equal(unmoved.tick(500),20,'a suspended tab may not process an unbounded tick batch');
console.log('SHIOGANE_TWO_TIER_OK',JSON.stringify({scope:'Independent observation, no economic state',
  idleTicks:10800,identicalStepCadences:[120,60,30],...checks[0]}));
