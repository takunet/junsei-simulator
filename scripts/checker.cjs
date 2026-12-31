// Exercise the cabinet closure without adding test hooks to the game bundle.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../src/game_center.js'), 'utf8');
// Reproduce the official source dependency order in this otherwise isolated VM.
const smartPrelude = source.includes('window.__JUN_SMART_PHYSICAL_V1')
  ? fs.readFileSync(require.resolve('../src/smart-physical-v1.js'), 'utf8') + '\n;window.__JUN_SMART_PHYSICAL_V1=globalThis.__JUN_SMART_PHYSICAL_V1;\n'
  : '';
let now = 1;
let close;
const save = { medals: 100 };
const window = {
  towerJournal: [],
  __JUN_CORE: { getSave: () => save, persist() {}, sfx: {} },
  __JUN_RPG: {
    clampHp: hp => hp, addDiary() {}, advanceTimeSlot() {},
    ensureRpgState: () => save,
    openSubView(title, mount, exit) { close = exit; }
  },
  addEventListener() {}, removeEventListener() {}
};
const math = Object.create(Math);
math.random = () => 0.5;
vm.runInNewContext(smartPrelude + source.replace('return {admit,admitTower,hasSupportedDetached:', `return {__testTerminal(c){const b=active.get(c);if(!b?.tower)throw Error('fixture requires an actual accepted tower medal');const identity=b.id;active.delete(c);refreshTowerSweep();if(ids.get(c)!==identity)throw Error('fixture owner changed');return identity;},admit,admitTower,hasSupportedDetached:`).replace('towerPort=towerApi.makePort({ownerId:',`towerPort=towerApi.makePort({transition:e=>window.towerJournal.push(e),ownerId:`).replace('micro(coins,at,h,move,correct,handed,offset,dt,defer,seedContact);break;', 'micro(coins,at,h,move,correct,handed,offset,dt,defer,seedContact);if(window.__rejectUpperTest){window.__rejectUpperTest=false;throw Error(\"fixture uncommitted physical step\");}break;').replace('const stepSmart =', `
  window.board = { coins, stepMedal, track: trackChecker, upper: upperTray, towerPort, fixtureClearAperture(){const removed=[];for(let i=coins.length-1;i>=0;i--){const c=coins[i];if(upperTray.has(c)||towerApi.clearCircle(towerGeometry(c)))continue;removed.push(upperTray.ownerId(c));coins.splice(i,1);}return removed;}, clearFixture(){upperTray.reset();coins.length=0;}, paused:()=>medalPhysicsPaused, faultState:()=>JSON.stringify({pusherT,dropCd,medals:r.medals,slotQueue,slotSpinUntil,slotResult,dropTotal,checkerWaiting,coins:coins.map(c=>[upperTray.ownerId(c),c.kind,c.x,c.y,c.vx,c.vy,c.r]),upper:upperTray.inspect()}), active: () => checkerActive, queue: () => [...checkerWaiting], pending: () => [slotQueue, slotResult] };
  const stepSmart =`).replace('function render() {', `
    window.cabinet = {
      ah, stepAir, peak, stepPeak, launchPeak, settlePeak,
      startAir() { tab = 'air'; ahActive = true; ah.pause = 0; }
    };
    function render() { return;`), { window, performance: { now: () => now }, Math: math, clearInterval });

function enter() {
  window.__JUN_CENTER.openCenter();
  return window.board;
}
function coin(kind, y, x = 180) {
  return { kind, x, y, r: 12, vx: 0, vy: 0, spin: 0 };
}
function tick(ms, roll = 0.9, dt = 0) {
  now += ms;
  math.random = () => roll;
  window.board.stepMedal(dt);
}

// Tests must supply actual velocity-driven crossings. The old dt=0
// positional fixture is now explicitly checked as a rejected condition.
function crossing(board, x, y=136, vy=180) {
 const c=coin('medal',y,x);c.vy=vy;board.track(c);board.coins.push(c);return c;
}
const initial=enter();const initSave=save.medals;
assert.equal(initial.coins.length,82);assert.equal(initial.coins.filter(c=>c.kind==='medal').length,80);assert.equal(initial.coins.filter(c=>c.kind==='ball').length,2);const upperOpening=initial.upper.inspect();assert.equal(upperOpening.length,12);assert.equal(new Set(upperOpening.map(c=>c.id)).size,12);const f=initial.upper.geometry.front(0);for(let i=0;i<upperOpening.length;i++){const a=upperOpening[i];assert.equal(a.height,.3);assert(Math.abs(a.x)+a.r<=.72&&a.z-a.r>=2.324&&a.z+a.r<=f);for(let j=i+1;j<upperOpening.length;j++){const b=upperOpening[j];assert(Math.hypot(a.x-b.x,a.z-b.z)>=a.r+b.r-1e-9,'no material overlap at actual opening');}}
const initialPose=JSON.stringify(initial.coins.map(c=>[c.kind,c.x,c.y,c.vx,c.vy,c.r]));
for(let step=0;step<240;step++)tick(1,.5,0);
assert.equal(save.medals,initSave,'new opening cannot yield a medal from repeated zero-time correction');
assert.equal(JSON.stringify(initial.coins.map(c=>[c.kind,c.x,c.y,c.vx,c.vy,c.r])),initialPose,'opening has no hidden correction movement at zero-time');
assert.deepEqual(Array.from(initial.pending()),[0,'']);
close();
const bad=enter();
bad.coins.push(coin('medal',120,165),coin('medal',120,195));tick(1,.1);assert.deepEqual(Array.from(bad.pending()),[0,'']);
bad.clearFixture();const clip=crossing(bad,94,137,0);bad.coins.push(coin('medal',132,94));tick(1,.1,0);assert.deepEqual(Array.from(bad.pending()),[0,'']);assert(clip.y>=138,'fixture moved by overlap correction only');
clip.vy=80;tick(1,.1,1/60);assert.deepEqual(Array.from(bad.pending()),[0,'']);
const central=crossing(bad,180);const tooWide=crossing(bad,117);tick(1,.1,1/60);assert.deepEqual(Array.from(bad.pending()),[0,''],'center and rim-overlap miss');
close();
const repeated=enter();
const same=crossing(repeated,94);
tick(1,.9,1/60);assert.equal(repeated.active().side,'left');
const physicalId=repeated.active().id;
Object.assign(same,{x:266,y:136,vx:0,vy:180});repeated.track(same);
tick(1,.9,1/60);
assert.equal(repeated.active().id,physicalId,'one real object keeps one original acceptance');
assert.deepEqual(Array.from(repeated.pending()),[0,'miss'],'same body crossing other aperture cannot queue twice');
close();
const board = enter();
const base = board.coins.length;
const right=crossing(board,266,137,180),left=crossing(board,94,136,180);
tick(1, 0.1, 1/60);
assert.equal(board.active().side,'right');assert.equal(board.queue()[0].side,'left');assert(right.checked&&left.checked);
assert.deepEqual(Array.from(board.pending()), [1, 'shower']);
tick(1400);
assert.equal(board.coins.length, base + 2);
tick(1);
assert.equal(board.coins.length, base + 3, 'queued miss must not erase the actual 1-medal rain prize');
assert.deepEqual(Array.from(board.pending()), [0, 'miss']);
tick(1401);
tick(2000);
assert.equal(board.coins.length, base + 3);
assert.equal(save.medals, 100);

close();
const streak = enter();
for (const x of [82, 106, 266]) crossing(streak,x);
tick(1, 0.60, 1/60);
assert.equal(streak.active().id,13,'the 12 actual opening upper owners reserve the earlier IDs');
assert.deepEqual(Array.from(streak.queue(), h=>h.id),[streak.active().id+1,streak.active().id+2],'same-time FIFO follows physical insertion identities');
tick(1401, 0.70);
tick(1401, 0.73);
tick(1401);
tick(1401);
assert.deepEqual(Array.from(streak.coins.slice(base + 3), c => c.kind), ["orb", "fever", "chain"]);
assert.deepEqual(Array.from(streak.pending()), [0, ""]);
assert.equal(save.medals, 100);

close();
const single = enter();
crossing(single,94);
tick(1, 0.66, 1/60);
tick(1401);
assert.equal(single.coins.at(-1).kind, 'jp');
assert.equal(single.coins.length, base + 2);
single.coins.at(-1).y = 300;
for (let i = 0; i < 6; i++) single.coins.push(coin('jp', 300, 90 + 30 * i));
tick(1);
assert.equal(save.medals, 106);
assert.equal(single.coins.length, base + 7);
tick(1500);
assert.equal(save.medals, 106);

close();
const leaving = enter();
crossing(leaving,94);crossing(leaving,266);
tick(1, 0.1,1/60);
assert.deepEqual(Array.from(leaving.pending()), [1, 'shower']);
close();
const fresh = enter();
tick(3000);
assert.deepEqual(Array.from(fresh.pending()), [0, '']);
assert.equal(fresh.coins.length, base);
assert.equal(save.medals, 106);
// Economic policy: same physical terminal receives the one declared value.
close();
const tower=enter();const towerBase=tower.coins.length;
for(let i=0;i<3;i++)tower.coins.push(coin('orb',300,110+i*48));
const afterJP=save.medals;tick(1);
assert.equal(save.medals,afterJP,'three orbs create physical pieces, not direct wallet');
assert.equal(tower.coins.length,towerBase,'no board body until physically received');
assert.equal(tower.towerPort.pendingCount(),8,'unchanged eight real medal entitlement');
const reservation=window.towerJournal.filter(e=>e.type==='tower-reserved').at(-1);
assert.equal(reservation.ids.length,8);
assert.equal(new Set(reservation.ids).size,8);
const removed=tower.fixtureClearAperture();assert(removed.every(id=>!reservation.ids.includes(id)),'only pre-existing obstructing stock removed in fixture');
const beforePlacement=tower.coins.length,visible=new Set();
for(let i=0;i<180&&tower.towerPort.pendingCount();i++){
  tower.towerPort.step(tower.coins,1/120);
  tower.towerPort.poses((c,p)=>{if(p.y+0.00315>0)visible.add(p.id);});
}
assert.equal(tower.towerPort.pendingCount(),0,'real finite placement accepted');
assert.equal(tower.coins.length,beforePlacement+8,'eight physical board owners after actual receipt');
assert.equal(visible.size,8,'all eight original lift owners appeared');
const received=tower.coins.filter(c=>reservation.ids.includes(tower.upper.ownerId(c)));
assert.equal(received.length,8);assert.equal(received.filter(c=>c.kind==='red10').length,1);
assert.deepEqual(Array.from(received.map(c=>tower.upper.ownerId(c))).sort((a,b)=>a-b),Array.from(reservation.ids).sort((a,b)=>a-b));
assert(received.every(c=>tower.upper.has(c)),'actual physical tower owner exists');
assert.equal(save.medals,afterJP,'lift or receipt cannot directly add wallet');
const newTowerRed=received.find(c=>c.kind==='red10');
const redId=tower.upper.ownerId(newTowerRed);assert.equal(tower.upper.__testTerminal(newTowerRed),redId,'same actual red token forced to terminal in VM fixture');
newTowerRed.y=300;newTowerRed.x=180;tick(1);
assert(!tower.coins.includes(newTowerRed),'same body consumed only once at receipt');
assert.equal(save.medals,afterJP+10,'red medal still worth ten');
const chainCount=tower.coins.length;tower.coins.push(coin('chain',300,180));tick(1,0.40);
assert.equal(tower.coins.length,chainCount+3,'chain produces 2 medals + 1 special ball');
assert.equal(save.medals,afterJP+10);
const beforeFever=save.medals;tower.coins.push(coin('fever',300,180));tick(1);
tower.coins.push(coin('medal',300,180));tick(1);assert.equal(save.medals,beforeFever+2);
tick(5001);tower.coins.push(coin('medal',300,180));tick(1);assert.equal(save.medals,beforeFever+3);
const sideBefore=save.medals;tower.coins.push(coin('medal',300,83));tower.coins.push(coin('medal',300,277));tick(1);
assert.equal(save.medals,sideBefore,'both widened visible side channels nonpaying');
tower.coins.push(coin('medal',300,85));tower.coins.push(coin('medal',300,275));tick(1);
assert.equal(save.medals,sideBefore+2,'boundary inside still pays the original medal value');
close();enter();
// Force failure *after* an actual candidate microstep and require exact
// rollback plus a paused subsequent frame. The artificial hook exists
// solely in this test's VM copy; every old checker assertion remains.
close();const fault=enter(),faultBefore=fault.faultState();let faultRng=0;math.random=()=>{faultRng++;return .5;};window.__rejectUpperTest=true;
assert.equal(fault.stepMedal(1/60),false);assert(fault.paused());assert.equal(fault.faultState(),faultBefore);assert.equal(faultRng,0);assert.equal(fault.stepMedal(1/60),false);assert.equal(fault.faultState(),faultBefore);assert.equal(faultRng,0);
console.log('UPPER_ROLLBACK_OK');
close();
console.log('CHECKER_OK');

// Drive the same cabinet updates with controlled contacts and gate positions.
const cabinet = window.cabinet;
cabinet.startAir();
const { puck } = cabinet.ah;
for (const [y, vy] of [[23, -210], [277, 210]]) {
  Object.assign(puck, { x: 80, y, vx: 40, vy });
  cabinet.stepAir(.01);
  assert.equal(puck.x, 80.4, 'off-goal rebound keeps the puck on its trajectory');
  assert.equal(puck.vy, -vy);
  assert.equal(cabinet.ah.my + cabinet.ah.cpuScore, 0);
}
const beforeMatch = save.medals;
for (let goal = 1; goal <= 5; goal++) {
  cabinet.ah.pause = 0;
  Object.assign(puck, { x: 180, y: 23, vx: 0, vy: -220 });
  cabinet.stepAir(.01);
  assert.equal(cabinet.ah.my, goal);
}
cabinet.stepAir(.01);
assert.equal(save.medals, beforeMatch + 45);
assert.equal(cabinet.ah.over, true);

// One non-UP outcome at every depth, then a full climb to the top.
for (const [passes, prize] of [2, 7, 20, 60, 180, 540, 1000, 3000].entries()) {
  let index = 0;
  math.random = () => index++ < passes ? 0 : .5;
  const initial = save.medals;
  cabinet.peak.angle = 0;
  cabinet.launchPeak();
  cabinet.launchPeak();
  assert.equal(save.medals, initial - 10);
  for (let frame = 0; frame < 1100 && cabinet.peak.moving; frame++) cabinet.stepPeak(1 / 60);
  assert.equal(cabinet.peak.moving, false);
  cabinet.settlePeak();
  assert.equal(save.medals, initial - 10 + prize);
}
math.random = () => .5;
cabinet.peak.angle = 0;
const beforeExit = save.medals;
cabinet.launchPeak();
close();
cabinet.settlePeak();
assert.equal(save.medals, beforeExit - 8);
console.log('ARCADE_OK');

// Run the free-table contact and return-rail check in the same arcade gate.
require("./smart-ball-physical.cjs");
require("./checker-mouth.cjs");
