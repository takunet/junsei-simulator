/* Pure model regression; no browser, timers, wall time, or production save. */
const assert = require('node:assert/strict');
require('../src/onomichi_fishing.js');
const { create, fishNames }=globalThis.__JUN_FISHING;
assert.deepEqual(fishNames,['アジ','シロギス','カサゴ','メバル','アナゴ','マダイ']);

const terminal=g=>['miss','landed'].includes(g.snapshot().phase);
function until(g, fn, act=()=>{}, seconds=75) {
  for (let i=0; i<seconds*20; i++) {
    const s=g.snapshot();
    if (fn(s) || terminal(g)) return s;
    for (const key of ['distance','tension','stamina','baitPulse','depth']) assert.ok(s[key]>=0 && s[key]<=1, key);
    assert.ok(Math.abs(s.pull)<=1 && Math.abs(s.drift)<=1);
    act(s);
    g.tick(.05);
  }
  throw Error('Phase did not resolve: '+g.snapshot().phase);
}

function round({seed=0,slot=2,weather='晴れ',rig='float',bait,depth,assisted=false,power,chum=true}={}) {
  const g=create({seed,slot,weather,assisted});
  assert.equal(g.configure({rig,bait:bait ?? ({float:'krill',jig:'worm',minnow:'none'})[rig],depth}),true);
  assert.equal(g.cast(power ?? g.snapshot().idealPower),true);
  const bite=until(g,s=>s.phase==='bite',s=>{
    if (s.phase!=='wait') return;
    if (chum && s.phaseTime>.4 && s.baitPulse<=.34 && s.chumLeft) g.chum();
    g.setReel(s.distance>.18 && (rig==='jig' ? s.phaseTime%1.08<.28 : rig==='minnow' ? s.phaseTime%1.35<.56 : false));
  });
  return {g,bite};
}

function finish(g) {
  const hook=until(g,s=>s.biteReady);
  assert.equal(hook.biteReady,true);
  assert.equal(g.strike(),true);
  assert.equal(g.net(),false,'cannot immediately net a fresh fish');
  return until(g,s=>s.phase==='landed',s=>{
    g.setReel(s.tension<.23 || (s.tension<.74 && s.pull<.49));
    if (s.landable) g.net();
  });
}

// Seeded, read-only snapshots and equivalent time subdivision.
{
  const a=create({seed:715}),b=create({seed:715});
  assert.equal(a.abort(),false);
  assert.equal(a.snapshot().started,false);
  a.configure({rig:'jig',depth:'bottom'}); b.configure({rig:'jig',depth:'bottom'});
  a.cast(); b.cast(.82);
  assert.equal(a.cast(.5),false);
  assert.equal(a.configure({rig:'minnow'}),false);
  for (let i=0;i<16;i++) a.tick(.25);
  for (let i=0;i<240;i++) b.tick(1/60);
  assert.deepEqual(a.snapshot(),b.snapshot());
  const copy=a.snapshot(); copy.distance=-100;
  assert.notEqual(a.snapshot().distance,copy.distance);
  a.tick(NaN); a.tick(-2);
  assert.equal(a.snapshot().phase,b.snapshot().phase);
  assert.equal(a.abort(),true);
  const ended=a.snapshot(); a.tick(60);
  assert.deepEqual(a.snapshot(),ended);
  assert.equal(ended.reason,'aborted'); assert.equal(a.abort(),false);
  assert.equal(a.chum(),false); assert.equal(a.strike(),false); assert.equal(a.setDrag(.4),false);
}

// Explicitly injected RNG touches neither Math.random nor the clock.
{
  let draws=0;
  const g=create({rng:()=>{draws++;return .25}});
  g.snapshot();g.configure({depth:'surface'});g.tick(.5);
  assert.equal(draws,0);
  assert.equal(g.cast(NaN),false);
  assert.equal(g.cast(.64),true);
  assert.equal(draws,4);
  assert.equal(g.chum(),true); assert.equal(g.chum(),false);
  assert.equal(g.snapshot().chumLeft,1);
  g.tick(1);
  assert.equal(draws,4);
  assert.equal(g.snapshot().started,true);
}

const caught=new Set();
for (const rig of ['float','jig','minnow']) for (const assisted of [false,true]) {
  for (let i=0;i<25;i++) {
    const {g,bite}=round({seed:i*321847,slot:i%5,rig,assisted,weather:['晴れ','くもり','雨'][i%3]});
    assert.equal(bite.phase,'bite',rig+' must produce a bite');
    assert.equal(bite.biteReady,assisted);
    if (!assisted) assert.equal(g.strike(),false,'the small first twitch is not the hook window');
    const land=finish(g);
    assert.equal(land.phase,'landed',rig+' must be landable');
    assert.ok(land.fishId>=0 && land.fishId<6);
    caught.add(land.fishId);
    assert.equal(g.net(),false,'landing is a one-time transition');
    g.tick(1); assert.deepEqual(g.snapshot(),land);
  }
}
assert.deepEqual([...caught].sort(),[0,1,2,3,4,5]);

{
  const {g,bite}=round({rig:'jig'});
  const help=round({rig:'jig',assisted:true}).bite;
  assert.ok(help.biteTimeLeft>bite.biteTimeLeft && help.elapsed<bite.elapsed);
  assert.equal(until(g,s=>s.phase==='miss').reason,'late_strike');
}
{
  const {g}=round({rig:'jig'});
  until(g,s=>s.biteReady); assert.equal(g.strike(),true);
  g.setDrag(1); g.setReel(true);
  const end=until(g,s=>s.phase==='miss');
  assert.equal(end.reason,'line_break');
  assert.ok(end.tension>.96);
}
{
  const quiet=round({rig:'jig',bait:'none',depth:'surface',weather:'雨',power:0,chum:false}).bite;
  assert.equal(quiet.reason,'no_bite');
  const day=round({rig:'jig'}).bite;
  const rain=round({rig:'jig',weather:'雨'}).bite;
  const night=round({rig:'jig',slot:4}).bite;
  const empty=round({rig:'jig',chum:false}).bite;
  assert.ok(day.elapsed<rain.elapsed && day.elapsed<empty.elapsed);
  assert.notEqual(day.fishId,rain.fishId);
  assert.notEqual(day.fishId,night.fishId);
  assert.notEqual(day.fishId,empty.fishId);
  const a=round({seed:5,bait:'krill',chum:false}).bite, b=round({seed:5,bait:'worm',chum:false}).bite;
  assert.notEqual(a.fishId,b.fishId);
}
console.log('ONOMICHI_FISHING_OK 150 fixed-seed lands; 3 rigs, 6 species, weather/time/bait effects, missed strike and break');
