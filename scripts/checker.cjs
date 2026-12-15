// Exercise the cabinet closure without adding test hooks to the game bundle.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../src/game_center.js'), 'utf8');
let now = 1;
let close;
const save = { medals: 100 };
const window = {
  __JUN_CORE: { getSave: () => save, persist() {}, sfx: {} },
  __JUN_RPG: {
    ensureRpgState: () => save,
    openSubView(title, mount, exit) { close = exit; }
  },
  addEventListener() {}, removeEventListener() {}
};
const math = Object.create(Math);
math.random = () => 0.5;
vm.runInNewContext(source.replace('const stepSmart =', `
  window.board = { coins, stepMedal, pending: () => [slotQueue, slotResult] };
  const stepSmart =`), { window, performance: { now: () => now }, Math: math, clearInterval });

function enter() {
  window.__JUN_CENTER.openCenter();
  return window.board;
}
function coin(kind, y, x = 180) {
  return { kind, x, y, r: 12, vx: 0, vy: 0, spin: 0 };
}
function tick(ms, roll = 0.9) {
  now += ms;
  math.random = () => roll;
  window.board.stepMedal(0);
}

const board = enter();
const base = board.coins.length;
board.coins.push(coin('medal', 120, 165), coin('medal', 120, 195));
tick(1, 0.1);
assert.deepEqual(Array.from(board.pending()), [1, 'shower']);
tick(1400);
assert.equal(board.coins.length, base + 2);
tick(1);
assert.equal(board.coins.length, base + 14, 'queued miss must not erase shower');
assert.deepEqual(Array.from(board.pending()), [0, 'miss']);
tick(1401);
tick(2000);
assert.equal(board.coins.length, base + 14);
assert.equal(save.medals, 100);

close();
const streak = enter();
for (const x of [155, 180, 205]) streak.coins.push(coin("medal", 120, x));
tick(1, 0.4);
tick(1401, 0.61);
tick(1401, 0.7);
tick(1401);
tick(1401);
assert.deepEqual(Array.from(streak.coins.slice(base + 3), c => c.kind), ["orb", "fever", "chain"]);
assert.deepEqual(Array.from(streak.pending()), [0, ""]);
assert.equal(save.medals, 100);

close();
const single = enter();
single.coins.push(coin('medal', 120));
tick(1, 0.55);
tick(1401);
assert.equal(single.coins.at(-1).kind, 'jp');
assert.equal(single.coins.length, base + 2);
single.coins.at(-1).y = 300;
for (let i = 0; i < 6; i++) single.coins.push(coin('jp', 300, 65 + 30 * i));
tick(1);
assert.equal(save.medals, 140);
assert.equal(single.coins.length, base + 41);
tick(1500);
assert.equal(save.medals, 140);

close();
const leaving = enter();
leaving.coins.push(coin('medal', 120, 165), coin('medal', 120, 195));
tick(1, 0.1);
assert.deepEqual(Array.from(leaving.pending()), [1, 'shower']);
close();
const fresh = enter();
tick(3000);
assert.deepEqual(Array.from(fresh.pending()), [0, '']);
assert.equal(fresh.coins.length, base);
assert.equal(save.medals, 140);
console.log('CHECKER_OK');
