'use strict';
// No-stakes deterministic acceptance/negative-control harness; not a legacy balance test.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { create, STEP, geometry } = require('../src/onomichi_crane_physics.js');
const placed = (fields = {}) => [{ key: 'the-bear', model: 'bear', x: .13, z: -.20, ...fields }];
function step(m, n) { for (let i = 0; i < n; ++i) assert.equal(m.tick(STEP), 1); }
function command(m, visit, x, z, activation = 'A') {
  assert.deepEqual(m.aim({ session: visit, x, z }), { ok: true, x, z });
  step(m, 240);
  assert(m.inspect().aim.settled);
  assert.equal(m.start({ session: visit, activation }).ok, true);
}
function summary(label, events, value = {}) {
  if (process.env.CRANE_PREVIEW_PROOF) console.log(JSON.stringify({ label, value, events: events.filter(x => x.type !== 'mechanism') }));
}
const types = rows => rows.map(e => e.type);
test('XYZ aimed prize carries above the deck, crosses the lip, then reaches the real receiver once', () => {
  const session = 'center', m = create({ session });
  command(m, session, .14, .17);
  let seen = [], carry;
  for (let i = 0; i < 1400; i++) {
    step(m, 1);
    seen = seen.concat(m.drain());
    const view = m.inspect();
    const piece = view.pieces.find(p => p.key === 'bear-sand');
    if (view.phase === 'carry' && Math.abs(piece.x - .14) > .1 && Math.abs(piece.z - .17) > .05) carry ??= view;
    const receipt = seen.some(e => e.type === 'practice-receipt');
    assert.equal(view.practiceCollected, receipt ? 1 : 0);
    if (!receipt) assert.notEqual(piece.state, 'received');
  }
  assert(carry && carry.mechanism.headY > .9 && carry.mechanism.wireLength > 0 && carry.mechanism.wireLength < .26);
  const [accepted, grip, release, edge, receipt] = seen.filter(e => e.type !== 'mechanism');
  assert.deepEqual(types([accepted, grip, release, edge, receipt]), ['accepted', 'gripped', 'released', 'outlet-edge', 'practice-receipt']);
  assert(accepted.tick < grip.tick && grip.tick < release.tick && release.tick < edge.tick && edge.tick < receipt.tick);
  for (const e of [grip, release, edge, receipt]) assert.equal(e.key, 'bear-sand');
  assert.equal(edge.edge.y, geometry.floorY); assert.equal(receipt.receiver.y, geometry.receiverY);
  assert(edge.edge.vy < 0 && receipt.receiver.vy < edge.edge.vy);
  assert.deepEqual(receipt.edge, edge.edge);
  assert.equal(receipt.receiptId, session + '/bear-sand');
  assert.equal(m.inspect().phase, 'idle'); assert.deepEqual(m.drain(), []);
  step(m, 120);
  assert.deepEqual(m.drain(), []); assert.equal(m.inspect().practiceCollected, 1);
  summary('real-mouth-and-tray', seen, { carryTick: carry.tick, gripX: grip.x, movedX: carry.pieces[0].x });
});
test('the same X at wrong Z lowers, closes, raises and comes back empty', () => {
  const session = 'depth', m = create({ session, initial: placed() });
  command(m, session, .13, .19);
  step(m, 1300);
  const rows = m.drain();
  assert.deepEqual(types(rows.filter(e => e.type !== 'mechanism')), ['accepted', 'empty-grip']);
  assert.equal(m.inspect().pieces[0].z, -.20);
  assert.equal(m.inspect().practiceCollected, 0);
  summary('same-X-miss-Z', rows);
});
test('same grip geometry: weaker cloth slips out mid-lift and keeps its moved pose on the next attempt', () => {
  const weak = create({ session: 'weak', initial: placed({ mu: .28 }) });
  const firm = create({ session: 'firm', initial: placed({ mu: .56 }) });
  command(weak, 'weak', .066, -.20); command(firm, 'firm', .066, -.20);
  step(weak, 1300); step(firm, 1300);
  const a = weak.drain(), b = firm.drain();
  assert.equal(a.find(x => x.type === 'gripped').tick, b.find(x => x.type === 'gripped').tick);
  const slip = a.find(x => x.type === 'slipped');
  const land = a.find(x => x.type === 'landed');
  assert(slip && land && land.tick > slip.tick && slip.y > .20);
  assert.equal(slip.phase, 'raise'); assert.equal(weak.inspect().practiceCollected, 0);
  assert.equal(firm.inspect().practiceCollected, 1);
  const before = weak.inspect().pieces[0];
  assert.equal(before.state, 'deck'); assert(Math.hypot(before.x - .13, before.z + .2) > .025);
  command(weak, 'weak', before.x, before.z, 'B');
  assert.deepEqual(weak.inspect().pieces[0], before);
  summary('cloth-slip-mid-lift-retained', a, before);
  summary('firm-cloth-only-variable', b);
});
test('the delivered but oversized object rests on the rim, never generating mouth or receiver claims', () => {
  const session = 'wide', m = create({ session, initial: placed({ halfX: .235 }) });
  command(m, session, .13, -.20); step(m, 1450);
  const rows = m.drain(), p = m.inspect().pieces[0];
  assert(rows.some(x => x.type === 'released') && rows.some(x => x.type === 'landed'));
  assert.deepEqual(rows.filter(e => e.type === 'outlet-edge' || e.type === 'practice-receipt'), []);
  assert.equal(p.state, 'deck'); assert.equal(p.y, p.halfY);
  assert(Math.abs(p.x - geometry.outletX) < .03 && Math.abs(p.z - geometry.outletZ) < .03);
  assert.equal(m.inspect().practiceCollected, 0);
  summary('wide-rim-blocks', rows);
});
test('cross-visit, duplicate, busy and close-while-receiver-pending cannot duplicate a result', () => {
  const old = create({ session: 'v1', initial: placed() });
  assert.equal(old.start({ session: 'stale', activation: 'A' }).reason, 'inactive-visit');
  assert.equal(old.nudge({ session: 'v1', dx: .03, dz: -.04 }).ok, true);
  assert.equal(old.start({ session: 'v1', activation: 'A' }).reason, 'aim-moving');
  command(old, 'v1', .13, -.20);
  assert.equal(old.start({ session: 'v1', activation: 'A' }).reason, 'already-started');
  assert.equal(old.start({ session: 'v1', activation: 'B' }).reason, 'busy');
  assert.equal(old.close('foreign'), false);
  let gotEdge = null;
  for (let i = 0; i < 1400 && !gotEdge; i++) {
    step(old, 1); gotEdge = old.drain().find(x => x.type === 'outlet-edge');
  }
  assert(gotEdge); assert.equal(old.inspect().practiceCollected, 0);
  assert.equal(old.close('v1'), true); assert.equal(old.close('v1'), false);
  assert.equal(old.tick(.05), 0); assert.deepEqual(old.drain(), []);
  const fresh = create({ session: 'v2', initial: placed() });
  assert.equal(fresh.start({ session: 'v1', activation: 'A' }).reason, 'inactive-visit');
  command(fresh, 'v2', .13, -.20);
  step(fresh, 1400);
  const result = fresh.drain().filter(e => e.type === 'practice-receipt');
  assert.equal(result.length, 1); assert.equal(result[0].receiptId, 'v2/the-bear');
  summary('closed-mid-chute-new-visit', result, { earliestOldEdge: gotEdge.tick });
});
test('grouped input frames stay exact; invalid clocks and huge gaps do not advance beyond 50 ms', () => {
  const make = grouping => {
    const m = create({ session: 'fixed' });
    assert.equal(m.aim({ session: 'fixed', x: .14, z: .17 }).ok, true);
    for (let i = 0; i < 240 / grouping; i++) assert.equal(m.tick(STEP * grouping), grouping);
    assert.equal(m.start({ session: 'fixed', activation: 'A' }).ok, true);
    for (let i = 0; i < 1440 / grouping; i++) assert.equal(m.tick(STEP * grouping), grouping);
    return { scene: m.inspect(), events: m.drain() };
  };
  const normal = make(1);
  for (const g of [2, 4, 6]) assert.deepEqual(make(g), normal);
  const m = create({ session: 'bounded' });
  for (const bad of [-1, NaN, Infinity, 0]) assert.equal(m.tick(bad), 0);
  assert.equal(m.tick(120), 6);
  summary('exact-120-60-30-20Hz', [], { sha256: createHash('sha256').update(JSON.stringify(normal)).digest('hex') });
});
test('layout verifier rejects manufactured chute starts and malformed identifiers and snapshots cannot mutate authority', () => {
  assert.throws(() => create({ session: 'bad/visit' }), /visit/);
  assert.throws(() => create({ session: 'v1', initial: placed({ x: geometry.outletX, z: geometry.outletZ }) }), /outlet/);
  assert.throws(() => create({ session: 'v1', initial: [...placed(), ...placed()] }), /piece/);
  assert.throws(() => create({ session: 'v1', initial: placed({ comX: .123 }) }), /centre of mass/);
  const m = create({ session: 'mutate', initial: placed() });
  const scene = m.inspect(); scene.pieces[0].x = 100; scene.field.halfX = 100; scene.mechanism.headY = -1;
  assert.equal(m.inspect().pieces[0].x, .13);
  assert.equal(m.inspect().mechanism.headY, geometry.upperY);
  assert.equal(m.inspect().field.halfX, geometry.halfX);
});
