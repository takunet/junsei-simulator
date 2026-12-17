'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');

const src = readFileSync(join(__dirname, '../src/game_center.js'), 'utf8');
const beg = src.indexOf('  const bellDeck = {');
const end = src.indexOf('  function makeBellPainter(', beg);
assert(beg >= 0 && end > beg);
const {bellDeck: d, createBellSession: make} = vm.runInNewContext(
  src.slice(beg,end) + '\n;({bellDeck,createBellSession})',
  {clamp: (x,lo,hi) => Math.min(hi,Math.max(lo,x))}
);
const tick = s => s.advance(1 / 240);
const run = (s,n) => { for (let i=0;i<n;i++) tick(s); };

const moved = make('free');
const from = moved.wings[0].x1;
run(moved, 80);
assert.notEqual(moved.wings[0].x1, from);
for (const w of moved.wings) assert(Math.abs(Math.hypot(w.x1-w.x,w.y1-w.y)-14)<1e-10);
const wg=moved.wings[0], ball = {id:61, x:wg.x1+4, y:wg.y1+7, vx:-35, vy:-90, spin:0};
moved.balls.push(ball);
tick(moved);
assert(ball.vy>-60, 'real moving arm changed incoming velocity');

const cues = [], s = make('free', (...ev) => cues.push(ev));
s.left = 0;
const well = d.wells[2];
s.balls.push({id:1,x:well.x,y:well.y,vx:0,vy:0,spin:0});
tick(s);
assert.equal(s.hits,1);
assert.equal(s.won,3);
assert.equal(s.left,0);
assert.equal(s.pending,3);
assert.deepEqual(cues,[['bell',3]]);
s.finish();
assert.equal(s.phase,'draining');
const exitTicks=[];
for (let i=0;i<720 && s.phase==='draining';i++) {
  const before = s.left;
  tick(s);
  if (s.left !== before) exitTicks.push(s.ticks);
  assert.equal(s.left+s.pending,3);
}
assert.equal(s.phase,'over');
assert.equal(s.left,3);
assert.equal(s.pending,0);
assert.equal(exitTicks.length,3);
assert(exitTicks[0]>60 && exitTicks[1]-exitTicks[0]===72 && exitTicks[2]-exitTicks[1]===72);
assert.deepEqual(cues,[['bell',3],['return'],['return'],['return']]);
run(s,720);
assert.equal(s.left,3);

const deadline = make('timed');
const ext = d.wells[0];
run(deadline, 14399);
deadline.balls.push({id:1,x:ext.x,y:ext.y,vx:0,vy:0,spin:0});
tick(deadline);
assert.equal(deadline.phase,'draining');
assert.equal(deadline.pending,2);
run(deadline, 720);
assert.equal(deadline.phase,'over');
assert.equal(deadline.left,32);

const natural = make('free');
const strokes = [];
for (let i=0;i<30 && natural.phase==='live';i++) {
  for (let n=0; n<2000 && !natural.ready(); n++) tick(natural);
  if (!natural.ready()) break;
  assert(natural.press());
  const stroke=24+(i*33)%205;
  run(natural,stroke);
  strokes.push(stroke);
  assert(natural.release());
  run(natural,720);
  assert.equal(natural.left+natural.bank+natural.pending,30-natural.shots+natural.won);
  assert.equal(natural.hits+natural.missed+natural.balls.length,natural.shots);
}
assert(natural.hits>0);
console.log('SMART_BALL_PHYSICAL_OK', {exitTicks,naturalShots:natural.shots,naturalHits:natural.hits,strokes});
