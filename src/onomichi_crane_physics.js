/* Isolated, no-stakes crane practice. One metre-scale XYZ model: Y up, +Z toward the glass.
 * No random source, currency, save, DOM, wall clock, or rendering dependency. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.__JUN_CRANE_PHYSICS = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const STEP = 1 / 120;
  const G = 9.81;
  const FIELD = Object.freeze({
    halfX: .84, halfZ: .64, railX: .735, railZ: .545,
    ceilingY: 1.315, upperY: 1.085, floorY: 0,
    outletX: -.535, outletZ: .405, outletHalfX: .221, outletHalfZ: .196, receiverY: -.428,
    minimumY: .045, maxOpen: .52,
  });
  const MAX_DELTA = .05;
  const clamp = (x, lo, hi) => x < lo ? lo : x > hi ? hi : x;
  const toward = (x, y, cap) => x + clamp(y - x, -cap, cap);
  const validId = key => typeof key === 'string' && /^[a-zA-Z0-9_.:-]{1,72}$/.test(key);
  const finite = Number.isFinite;
  const models = Object.freeze({
    bear: Object.freeze({ halfX: .111, halfY: .094, halfZ: .077, mass: .177, mu: .56, comX: .011, comZ: -.007 }),
    rabbit: Object.freeze({ halfX: .092, halfY: .121, halfZ: .079, mass: .175, mu: .59, comX: -.013, comZ: .014 }),
    seal: Object.freeze({ halfX: .133, halfY: .062, halfZ: .082, mass: .227, mu: .34, comX: .021, comZ: -.008 }),
    case: Object.freeze({ halfX: .101, halfY: .074, halfZ: .092, mass: .266, mu: .29, comX: .026, comZ: .011 }),
  });
  const layout = Object.freeze([
    Object.freeze({ key: 'bear-sand', model: 'bear', x: .14, z: .17, yaw: -.18, fabric: '#b78857' }),
    Object.freeze({ key: 'rabbit-berry', model: 'rabbit', x: .49, z: -.26, yaw: .26, fabric: '#ae7182' }),
    Object.freeze({ key: 'seal-blue', model: 'seal', x: -.31, z: -.24, yaw: -.25, fabric: '#8194a1' }),
    Object.freeze({ key: 'bear-oat', model: 'bear', x: .46, z: .39, yaw: -.32, fabric: '#c5b28f' }),
    Object.freeze({ key: 'rabbit-sage', model: 'rabbit', x: .08, z: -.43, yaw: -.14, fabric: '#81917c' }),
    Object.freeze({ key: 'bear-cocoa', model: 'bear', x: -.64, z: -.34, yaw: .1, fabric: '#96685b' }),
  ]);

  function reachAxis(axis, goal, maximum, acceleration, dt) {
    const dist = goal - axis.p;
    if (Math.abs(dist) < 1e-9 && Math.abs(axis.v) < acceleration * dt) { axis.p = goal; axis.v = 0; return; }
    const desire = Math.sign(dist) * Math.min(maximum, Math.sqrt(2 * acceleration * Math.abs(dist)));
    axis.v = toward(axis.v, desire, acceleration * dt);
    const step = axis.v * dt;
    if (Math.sign(step) === Math.sign(dist) && Math.abs(step) >= Math.abs(dist)) { axis.p = goal; axis.v = 0; }
    else axis.p += step;
  }
  function extent(p, yaw = p.yaw) {
    const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
    return [p.halfX * c + p.halfZ * s, p.halfX * s + p.halfZ * c];
  }
  function fits(p, x = p.x, z = p.z, yaw = p.yaw) {
    const [ex, ez] = extent(p, yaw);
    return Math.abs(x - FIELD.outletX) + ex <= FIELD.outletHalfX &&
      Math.abs(z - FIELD.outletZ) + ez <= FIELD.outletHalfZ;
  }
  function overlapsOutlet(p) {
    const [ex, ez] = extent(p);
    return Math.abs(p.x - FIELD.outletX) < FIELD.outletHalfX + ex &&
      Math.abs(p.z - FIELD.outletZ) < FIELD.outletHalfZ + ez;
  }
  function makePrizes(initial) {
    if (!Array.isArray(initial) || initial.length > 14) throw new TypeError('practice layout: 0..14 pieces');
    const keys = new Set();
    return initial.map(spec => {
      const model = models[spec?.model];
      if (!model || !validId(spec.key) || keys.has(spec.key)) throw new TypeError('practice layout: invalid piece');
      const p = { ...model, key: spec.key, model: spec.model };
      for (const [k, low, high] of [
        ['halfX', .048, .255], ['halfY', .035, .152], ['halfZ', .04, .23], ['mass', .09, .42],
        ['mu', .12, .9], ['comX', -.15, .15], ['comZ', -.15, .15],
      ]) {
        if (spec[k] !== undefined) {
          if (!finite(spec[k]) || spec[k] < low || spec[k] > high) throw new RangeError('practice dimensions: ' + k);
          p[k] = spec[k];
        }
      }
      if (Math.abs(p.comX) >= p.halfX || Math.abs(p.comZ) >= p.halfZ) throw new RangeError('centre of mass outside prize');
      const yaw = spec.yaw ?? 0;
      if (!finite(spec.x) || !finite(spec.z) || !finite(yaw) || Math.abs(yaw) > Math.PI * 2) throw new TypeError('practice layout: coordinates');
      Object.assign(p, { x: spec.x, y: p.halfY, z: spec.z, yaw, vx: 0, vy: 0, vz: 0, av: 0,
        fabric: typeof spec.fabric === 'string' && /^#[a-f\d]{6}$/i.test(spec.fabric) ? spec.fabric : '#a19083',
        state: 'deck', touchedBy: null, releaseKind: null, edge: null, slip: 0, support: null });
      const [ex, ez] = extent(p);
      if (Math.abs(p.x) + ex > FIELD.halfX || Math.abs(p.z) + ez > FIELD.halfZ || overlapsOutlet(p)) {
        throw new RangeError('practice layout: prize overlaps wall or outlet');
      }
      keys.add(spec.key);
      return p;
    });
  }

  function create({ session, initial = layout } = {}) {
    if (!validId(session)) throw new TypeError('valid practice visit required');
    const pieces = makePrizes(initial);
    const attempts = new Set(), collected = new Set(), events = [];
    let open = true, ticks = 0, credit = 0, seq = 0;
    let operation = null, phase = 'idle', phaseTick = 0, held = null, candidate = null;
    let aimX = 0, aimZ = 0, jaw = FIELD.maxOpen, moveY = FIELD.upperY;
    const railX = { p: 0, v: 0 }, railY = { p: FIELD.upperY, v: 0 }, railZ = { p: 0, v: 0 };
    const swayX = { p: 0, v: 0 }, swayZ = { p: 0, v: 0 };
    let headX = 0, headZ = 0, offsetX = 0, offsetZ = 0, yawAtGrip = 0;
    const reject = reason => ({ ok: false, reason });
    function publish(type, fields = {}) {
      const item = Object.freeze({ type, session, tick: ticks, sequence: ++seq, activation: operation, ...fields });
      events.push(item);
      return item;
    }
    function enter(next) {
      phase = next; phaseTick = ticks;
      publish('mechanism', { phase: next });
    }
    function gripProbe(p) {
      const dx = headX - p.x, dz = headZ - p.z;
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      const localX = dx * c + dz * s, localZ = dz * c - dx * s;
      const sx = Math.min(.148, p.halfX) * .96;
      const sz = Math.min(.125, p.halfZ) * .95;
      return { dx, dz, sx, sz, contact: Math.hypot(localX / sx, localZ / sz),
        comX: p.x + p.comX * c - p.comZ * s, comZ: p.z + p.comX * s + p.comZ * c };
    }
    function pick() {
      let best = null, rank = Infinity;
      for (const p of pieces) {
        if (p.state !== 'deck') continue;
        const probe = gripProbe(p);
        if (probe.contact > 1) continue;
        const score = probe.contact - (p.y + p.halfY) * 1.8;
        if (score < rank) { rank = score; best = p; }
      }
      return best;
    }
    function releases(p, reason) {
      held = null;
      p.state = 'air';
      p.releaseKind = reason;
      publish(reason === 'slip' ? 'slipped' : 'released', {
        key: p.key, x: p.x, y: p.y, z: p.z, vx: p.vx, vy: p.vy, vz: p.vz, slip: p.slip, phase,
      });
    }
    function swing(axis, dd, wire) {
      axis.v += (-24 * axis.p - 7.1 * axis.v - dd * wire * .26) * STEP;
      axis.p = clamp(axis.p + axis.v * STEP, -.04, .04);
    }
    function liftGrip(accX, accY, accZ) {
      const p = held;
      if (!p) return;
      const prevX = p.x, prevY = p.y, prevZ = p.z;
      const probe = gripProbe(p);
      const eccentricity = Math.hypot((probe.comX - headX) / probe.sx, (probe.comZ - headZ) / probe.sz);
      const normal = 12.0 * clamp(1 - Math.min(1.35, eccentricity) * .61, .13, 1);
      const effectiveFriction = p.mu * normal * (1 - Math.min(.5, p.slip * 4));
      const demand = p.mass * Math.hypot(G + accY, accX, accZ);
      if (demand > effectiveFriction) {
        const ds = Math.min(.16, (demand - effectiveFriction) / p.mass * .039) * STEP;
        const dx = probe.comX - headX, dz = probe.comZ - headZ;
        const len = Math.hypot(dx, dz);
        if (len > 1e-7) { offsetX += dx / len * ds * .63; offsetZ += dz / len * ds * .63; }
        p.slip += ds;
      }
      p.x = headX + offsetX;
      p.y = Math.max(p.halfY, railY.p - p.halfY - .023 - p.slip);
      p.z = headZ + offsetZ;
      p.vx = (p.x - prevX) / STEP; p.vy = (p.y - prevY) / STEP; p.vz = (p.z - prevZ) / STEP;
      const old = p.yaw;
      p.yaw = yawAtGrip + (swayX.p - swayZ.p) * 1.5 + p.slip * 1.7;
      p.av = (p.yaw - old) / STEP;
      if (p.slip > .041 || gripProbe(p).contact > 1.16) releases(p, 'slip');
    }
    function walls(p) {
      const [ex, ez] = extent(p);
      if (Math.abs(p.x) + ex > FIELD.halfX) {
        p.x = clamp(p.x, -FIELD.halfX + ex, FIELD.halfX - ex);
        p.vx *= -.23;
      }
      if (Math.abs(p.z) + ez > FIELD.halfZ) {
        p.z = clamp(p.z, -FIELD.halfZ + ez, FIELD.halfZ - ez);
        p.vz *= -.24;
      }
    }
    function deckSupport(p, prevY) {
      // Conservative top bearing for low-speed landings. No soft-body, crush, or cloth simulation.
      let result = null, top = 0;
      for (const q of pieces) {
        if (p === q || q.state !== 'deck' || q.support === p.key) continue;
        const qtop = q.y + q.halfY;
        const [ex, ez] = extent(q);
        if (qtop > top && prevY - p.halfY >= qtop && p.y - p.halfY <= qtop &&
          Math.abs(p.x - q.x) < ex * .75 && Math.abs(p.z - q.z) < ez * .75) { result = q; top = qtop; }
      }
      return { result, top };
    }
    function moveAir(p) {
      const ox = p.x, oy = p.y, oz = p.z, yawBefore = p.yaw;
      p.vy -= G * STEP;
      p.x += p.vx * STEP; p.y += p.vy * STEP; p.z += p.vz * STEP; p.yaw += p.av * STEP;
      p.vx *= .996; p.vz *= .996; p.av *= .984;
      walls(p);
      const prev = oy - p.halfY, next = p.y - p.halfY;
      const support = deckSupport(p, oy);
      if (support.result && p.vy < 0) {
        p.y = support.top + p.halfY; p.vy = 0; p.av *= .4; p.vx *= .20; p.vz *= .20;
        p.state = 'deck'; p.support = support.result.key;
        publish('landed', { key: p.key, activation: p.touchedBy, x: p.x, y: p.y, z: p.z, support: p.support });
        return;
      }
      if (p.vy < 0 && prev >= FIELD.floorY && next <= FIELD.floorY) {
        const alpha = (prev - FIELD.floorY) / (prev - next || 1);
        const atX = ox + (p.x - ox) * alpha, atZ = oz + (p.z - oz) * alpha;
        if (p.touchedBy && p.releaseKind && fits(p, atX, atZ, yawBefore + (p.yaw - yawBefore) * alpha) && fits(p)) {
          p.edge = Object.freeze({ tick: ticks, x: atX, y: FIELD.floorY, z: atZ, vy: p.vy });
          p.state = 'chute'; p.chuteYaw = p.yaw;
          publish('outlet-edge', { key: p.key, activation: p.touchedBy, edge: p.edge });
        } else {
          const speed = Math.abs(p.vy);
          p.y = p.halfY;
          if (speed > .76) { p.vy *= -.18; p.vx *= .45; p.vz *= .45; p.av *= .49; }
          else {
            p.vy = 0; p.vx *= .45; p.vz *= .45; p.av *= .46;
            p.state = 'deck'; p.support = null;
            publish('landed', { key: p.key, activation: p.touchedBy, x: p.x, y: p.y, z: p.z, support: 'cabinet-floor' });
          }
        }
      }
    }
    function moveChute(p) {
      const previous = p.y - p.halfY;
      p.vy -= G * STEP;
      p.x += p.vx * STEP; p.y += p.vy * STEP; p.z += p.vz * STEP; p.yaw += p.av * STEP;
      p.vx *= .91; p.vz *= .91; p.av *= .8;
      let [ex, ez] = extent(p);
      if (ex > FIELD.outletHalfX || ez > FIELD.outletHalfZ) {
        // Do not let a twisting piece grow through the wall. Restore its last fitting yaw.
        p.yaw = p.chuteYaw;
        p.av = 0; [ex, ez] = extent(p);
      }
      p.chuteYaw = p.yaw;
      const x = clamp(p.x, FIELD.outletX - FIELD.outletHalfX + ex, FIELD.outletX + FIELD.outletHalfX - ex);
      const z = clamp(p.z, FIELD.outletZ - FIELD.outletHalfZ + ez, FIELD.outletZ + FIELD.outletHalfZ - ez);
      if (x !== p.x) p.vx *= -.15;
      if (z !== p.z) p.vz *= -.15;
      p.x = x; p.z = z;
      if (previous > FIELD.receiverY && p.y - p.halfY <= FIELD.receiverY && p.edge && !collected.has(p.key)) {
        const v = p.vy;
        p.y = FIELD.receiverY + p.halfY;
        p.state = 'received'; p.vx = p.vy = p.vz = p.av = 0;
        collected.add(p.key);
        publish('practice-receipt', { receiptId: session + '/' + p.key, key: p.key, activation: p.touchedBy,
          edge: p.edge, receiver: Object.freeze({ tick: ticks, x: p.x, y: FIELD.receiverY, z: p.z, vy: v }) });
      }
    }
    function moveDeck(p) {
      if (p.support) {
        const support = pieces.find(q => q.key === p.support && q.state === 'deck');
        if (!support) { p.support = null; p.state = 'air'; return; }
      }
      if (Math.abs(p.vx) + Math.abs(p.vz) + Math.abs(p.av) < .006) { p.vx = p.vz = p.av = 0; return; }
      const oldX = p.x, oldZ = p.z;
      p.x += p.vx * STEP; p.z += p.vz * STEP; p.yaw += p.av * STEP;
      const friction = STEP * G * (.23 + p.mu * .68);
      p.vx = toward(p.vx, 0, friction); p.vz = toward(p.vz, 0, friction); p.av *= .83;
      walls(p);
      if (p.support) {
        const q = pieces.find(row => row.key === p.support);
        const [ex, ez] = extent(q);
        if (Math.abs(p.x - q.x) > ex * .64 || Math.abs(p.z - q.z) > ez * .64) { p.support = null; p.state = 'air'; }
      } else if (p.touchedBy && p.releaseKind && fits(p)) {
        // Bring a recently sliding piece onto the floor plane for the next downward crossing.
        p.y = p.halfY; p.vy = 0; p.state = 'air';
      } else {
        // A landed piece is allowed to move around a rim, but cannot teleport across the floor.
        if (!finite(p.x) || !finite(p.z)) { p.x = oldX; p.z = oldZ; p.vx = p.vz = 0; }
      }
    }
    function limitRail(axis, max) {
      if (Math.abs(axis.p) > max) { axis.p = clamp(axis.p, -max, max); axis.v = 0; }
    }
    function advance() {
      const oldVx = railX.v, oldVy = railY.v, oldVz = railZ.v;
      const carrying = phase === 'carry' || phase === 'opening';
      const home = phase === 'return';
      const still = !carrying && !home && phase !== 'idle';
      reachAxis(railX, carrying ? FIELD.outletX : home ? 0 : still ? railX.p : aimX, carrying ? .53 : .66, carrying ? 1.38 : 2.10, STEP);
      reachAxis(railZ, carrying ? FIELD.outletZ : home ? 0 : still ? railZ.p : aimZ, carrying ? .46 : .55, carrying ? 1.33 : 1.82, STEP);
      reachAxis(railY, phase === 'lower' || phase === 'closing' ? moveY : FIELD.upperY,
        phase === 'lower' ? .46 : .55, 1.90, STEP);
      limitRail(railX, FIELD.railX); limitRail(railZ, FIELD.railZ);
      const ax = clamp((railX.v - oldVx) / STEP, -2.5, 2.5);
      const ay = clamp((railY.v - oldVy) / STEP, -2.5, 2.5);
      const az = clamp((railZ.v - oldVz) / STEP, -2.5, 2.5);
      const wire = FIELD.ceilingY - railY.p;
      swing(swayX, ax, wire); swing(swayZ, az, wire);
      headX = railX.p + swayX.p; headZ = railZ.p + swayZ.p;
      jaw = toward(jaw, phase === 'closing' || phase === 'raise' || phase === 'carry' ? .139 : FIELD.maxOpen,
        (phase === 'opening' ? 1.44 : 1.09) * STEP);
      if (held) liftGrip(ax, ay, az);
      const age = ticks - phaseTick;
      if (phase === 'lower' && railY.p === moveY) enter('closing');
      else if (phase === 'closing' && age >= 45) {
        const p = candidate;
        if (p?.state === 'deck' && Math.abs(railY.p - (p.y + p.halfY + .023)) < .009 && gripProbe(p).contact <= 1) {
          held = p; p.state = 'held'; p.support = null; p.slip = 0; p.touchedBy = operation; p.releaseKind = null; p.edge = null;
          offsetX = p.x - headX; offsetZ = p.z - headZ; yawAtGrip = p.yaw;
          publish('gripped', { key: p.key, x: p.x, y: p.y, z: p.z, eccentricity: gripProbe(p).contact });
        } else publish('empty-grip');
        candidate = null;
        enter('raise');
      } else if (phase === 'raise' && railY.p === FIELD.upperY) enter(held ? 'carry' : 'return');
      else if (phase === 'carry' && !held) enter('return');
      else if (phase === 'carry' && railX.p === FIELD.outletX && railZ.p === FIELD.outletZ &&
        Math.abs(swayX.p) + Math.abs(swayZ.p) < .004 &&
        Math.abs(swayX.v) + Math.abs(swayZ.v) < .020) enter('opening');
      else if (phase === 'opening') {
        if (held && jaw >= .365) releases(held, 'jaw-open');
        if (age >= 57) enter('return');
      } else if (phase === 'return' && railX.p === 0 && railZ.p === 0 && railY.p === FIELD.upperY &&
        Math.abs(swayX.p) + Math.abs(swayZ.p) < .004 && !pieces.some(p => p.state === 'air' || p.state === 'chute')) {
        aimX = aimZ = 0; enter('idle'); operation = null;
      }
      for (const p of pieces) {
        if (p.state === 'air') moveAir(p);
        else if (p.state === 'chute') moveChute(p);
        else if (p.state === 'deck') moveDeck(p);
      }
    }
    function aim({ session: visit, x, z } = {}) {
      if (visit !== session || !open) return reject('inactive-visit');
      if (phase !== 'idle') return reject('busy');
      if (!finite(x) || !finite(z)) return reject('invalid-position');
      aimX = clamp(x, -FIELD.railX, FIELD.railX); aimZ = clamp(z, -FIELD.railZ, FIELD.railZ);
      return { ok: true, x: aimX, z: aimZ };
    }
    function nudge({ session: visit, dx, dz } = {}) {
      return aim({ session: visit, x: aimX + dx, z: aimZ + dz });
    }
    function settled() {
      return railX.p === aimX && railZ.p === aimZ && Math.abs(swayX.p) + Math.abs(swayZ.p) < .004 &&
        Math.abs(swayX.v) + Math.abs(swayZ.v) < .026;
    }
    function start({ session: visit, activation } = {}) {
      if (visit !== session || !open) return reject('inactive-visit');
      if (!validId(activation)) return reject('invalid-activation');
      if (attempts.has(activation)) return reject('already-started');
      if (phase !== 'idle') return reject('busy');
      if (!settled()) return reject('aim-moving');
      attempts.add(activation); operation = activation;
      candidate = pick(); moveY = candidate ? candidate.y + candidate.halfY + .023 : FIELD.minimumY;
      publish('accepted', { x: railX.p, z: railZ.p }); enter('lower');
      return { ok: true, tick: ticks };
    }
    function tick(seconds) {
      if (!open || !finite(seconds) || seconds <= 0) return 0;
      credit += Math.min(seconds, MAX_DELTA);
      let count = 0;
      while (credit + 1e-12 >= STEP) {
        credit = Math.max(0, credit - STEP);
        ticks++; count++;
        advance();
      }
      return count;
    }
    function inspect() {
      return {
        version: 1, session, open, tick: ticks, phase, phaseTick, activation: operation,
        field: { ...FIELD }, aim: { x: aimX, z: aimZ, settled: settled() },
        mechanism: { x: railX.p, z: railZ.p, headX, headY: railY.p, headZ, jaw,
          wireLength: Math.hypot(railY.p - FIELD.ceilingY, swayX.p, swayZ.p), winch: FIELD.ceilingY - railY.p,
          speedX: railX.v, speedY: railY.v, speedZ: railZ.v },
        pieces: pieces.map(p => ({ ...p })), practiceCollected: collected.size,
      };
    }
    function drain() { return events.splice(0); }
    function close(visit) {
      if (visit !== session || !open) return false;
      open = false; events.length = 0; return true;
    }
    return Object.freeze({ aim, nudge, start, tick, inspect, drain, close });
  }
  return Object.freeze({ create, STEP, geometry: FIELD, models, layout });
});
