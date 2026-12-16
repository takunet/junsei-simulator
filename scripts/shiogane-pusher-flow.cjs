'use strict';
const assert=require('node:assert/strict');
const C=require('../src/shiogane/same-width/equal-core.js');
require('../src/shiogane/same-width/scene-seed.js');
const stock=globalThis.__LAB_EQUAL_SEED;
const g=C.geometry,guide=g.passiveGuide;
assert.equal(g.carriageHalf,g.mainHalf);
assert(Math.abs(2*g.carriageHalf-15*C.diameter)<1e-9);
assert(Math.abs(g.carriageForward-g.carriageHome-3*C.diameter)<1e-9);
assert(Math.abs(g.carriageForward-g.coverFrontZ-6*C.diameter)<1e-9);
assert(guide.backZ<g.entryZ&&g.entryZ<guide.frontZ&&guide.frontZ+C.radius<g.carriageHome);
assert(guide.y>g.carriageY+C.thickness&&guide.slope>0&&guide.halfWidth<g.carriageHalf);
assert.equal(stock.checkers.length,2);
for(const slot of stock.checkers)
  assert(slot.z-slot.depth/2>g.carriageForward&&Math.abs(slot.x)>g.liftAperture.width/2+C.radius);
const initial=stock.generate({count:60,seed:7619}),session='pusher-core-ci';
const b=C.create({initial,session,checkers:stock.checkers});
const phase=new Map(),terminals=new Set(),counts={land:0,drop:0,left:0,right:0,outlet:0};
for(let t=0,n=0;t<8200;t++){
  if(n<50&&t%90===0){
    const shot=b.insert({session,activation:'tap:'+n,x:[-.49,.49,-.47,.51][n%4]});
    assert(shot.ok);phase.set(shot.key,{insert:t});n++;
  }
  b.tick(C.step);
  for(const e of b.drain()){
    const p=phase.get(e.key);
    if(e.type==='guide-contact'&&p){assert(e.tick>p.insert);p.guide=e.tick;}
    if(e.type==='land-carriage'&&p){assert(e.tick>=p.guide);p.top=e.tick;counts.land++;}
    if(e.type==='carrier-edge'&&p){assert(e.tick>=p.top);p.edge=e.tick;}
    if(e.type==='land-main'&&p){assert(e.tick>p.edge);p.bottom=e.tick;counts.drop++;}
    if(e.type==='checker'||e.type==='outlet'){
      assert(!terminals.has(e.key));terminals.add(e.key);
      if(e.type==='checker'){
        if(p){assert(e.tick>p.bottom);assert(e.tick>e.entryTick);}
        counts[e.side]++;
      } else counts.outlet++;
    }
  }
}
assert.equal(counts.land,50);
assert(counts.drop>=30&&counts.left>0&&counts.right>0);
assert.equal(b.inspect().counts.total,initial.length+50);
assert.equal(b.inspect().counts.active+terminals.size,initial.length+50);
console.log('SHIOGANE_PUSHER_FEED_CONSERVATION_OK',JSON.stringify(counts));
