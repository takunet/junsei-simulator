/* Fictional arcade trial checker-slot; renderer, time, odds and economy are external. */
(function (root,factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JunseiCheckerSlot = api;
})(typeof globalThis !== 'undefined' ? globalThis : this,function () {
  'use strict';

  const KINDS = Object.freeze(['miss','medals','orb','777']);
  const safe = (v,min,max) => Number.isSafeInteger(v) && v >= min && v <= max;
  const validId = v => (typeof v === 'string' && v.length > 0 && v.length <= 128) || safe(v,0,Number.MAX_SAFE_INTEGER);
  const spinMsOk = v => Number.isFinite(v) && v > 0 && v <= 60000;

  function normalizeOutcome(value) {
    if (!value || !KINDS.includes(value.kind)) return null;
    if (value.kind === 'medals') {
      if (!safe(value.amount,1,10000)) return null;
      return {kind:value.kind,amount:value.amount};
    }
    return {kind:value.kind};
  }

  // Integer weights are a caller policy, not inferred arcade rates. No default PRNG.
  function weightedSelector({weights,medalAmount,rng}) {
    const entries = KINDS.map(kind => ({kind,weight:weights?.[kind]}));
    if (typeof rng !== 'function' || entries.some(x=>!safe(x.weight,0,Number.MAX_SAFE_INTEGER)))
      throw new TypeError('explicit non-negative integer weights and a dedicated RNG are required');
    const total = entries.reduce((n,x)=>n + x.weight,0);
    if (!safe(total,1,Number.MAX_SAFE_INTEGER) || !safe(medalAmount,1,10000)) throw new RangeError('weights or medalAmount');
    return function choose() {
      const sample = rng();
      if (!(sample >= 0 && sample < 1) || !Number.isFinite(sample)) throw new RangeError('RNG must return [0,1)');
      let roll = Math.min(total - 1,Math.floor(sample*total));
      for (const {kind, weight} of entries) {
        if (roll < weight) return kind === 'medals' ? {kind,amount:medalAmount} : {kind};
        roll -= weight;
      }
      throw new Error('unreachable weighted choice');
    };
  }

  function createCheckerSlot({sessionId,spinMs,burstSpinMs=spinMs,burstThreshold=8,selectOutcome} = {}) {
    if (typeof sessionId !== 'string' || sessionId.length > 64 || !validId(sessionId) ||
        !spinMsOk(spinMs) || !spinMsOk(burstSpinMs) || burstSpinMs>spinMs || !safe(burstThreshold,2,4096) || typeof selectOutcome !== 'function') throw new TypeError('sessionId, spinMs and selectOutcome required');
    let time = 0, running = true, active = null, seq = 0, busy = false;
    let queue = [], head = 0, outbox = [], deliveredHead = 0, settled = 0, delivered = 0;
    let pendingPrizes = 0, maxWaiting = 0, duplicateHits = 0;
    const seen = new Set(), hits = {left:0,right:0}, tally = {miss:0,medals:0,orb:0,'777':0};
    const copy = value => ({...value});
    const projectActive = active => active && {
      spinId:active.spinId,startedAt:active.startedAt,dueAt:active.dueAt,
      progress:Math.min(1,Math.max(0,(time-active.startedAt)/active.duration)),
    };
    const snapshot = () => ({
      running,logicalMs:time,active:projectActive(active),waiting:queue.length-head,
      hitCount:seq,settled,prizeCount:pendingPrizes+delivered,pendingPrizes,delivered,maxWaiting,
      duplicateHits,hits:copy(hits),outcomes:copy(tally),
    });
    const response = (ok,effects = [],reason) => ({ok,effects,state:snapshot(),...(reason ? {reason} : {})});
    function run(fn) {
      if (busy) return response(false,[],'busy');
      busy = true;
      try { return fn(); } finally { busy = false; }
    }
    function pull(at,effects) {
      if (active || head >= queue.length) return;
      const duration=queue.length-head>=burstThreshold?burstSpinMs:spinMs;
      const next = queue[head++];
      active = {...next,startedAt:Math.max(at,next.at),duration};
      active.dueAt = active.startedAt + duration;
      effects.push({type:'spin-started',spinId:next.spinId,at:active.startedAt});
      if (head > 1024 && head*2 >= queue.length) { queue = queue.slice(head); head = 0; }
    }
    function acceptHit(event) {
      return run(() => {
        const {medalId,hole} = event || {};
        if (!validId(medalId) || (hole !== 'left' && hole !== 'right')) return response(false,[],'invalid-checker-hit');
        // Normalize an ID from a physics adapter or a dataset, so 4 and "4" are the same body.
        const key = String(medalId);
        if (seen.has(key)) { duplicateHits++; return response(false,[],'duplicate-checker-hit'); }
        seen.add(key);
        hits[hole]++;
        const n = ++seq, spinId = sessionId + '/spin/' + n;
        queue.push({medalId:key,hole,n,spinId,at:time});
        const effects = [{type:'spin-queued',spinId,medalId:key,hole,at:time}];
        if (running) pull(time,effects);
        maxWaiting = Math.max(maxWaiting,queue.length-head);
        return response(true,effects);
      });
    }
    function buildPrize(active,outcome) {
      const prizeId = sessionId + '/checker-prize/' + active.n;
      const ids = {prizeId,spinId:active.spinId,medalId:active.medalId};
      if (outcome.kind === '777') return {type:'request-satellite',...ids};
      if (outcome.kind === 'orb') return {type:'spawn-orb',...ids,orbId:sessionId + '/checker-orb/' + active.n};
      if (outcome.kind === 'medals') return {type:'spawn-medals',...ids,batchId:prizeId,amount:outcome.amount};
      return null;
    }
    function advance(ms,budget = 256) {
      return run(() => {
        if (!Number.isFinite(ms) || ms < 0 || !Number.isSafeInteger(Math.floor(time+ms)) ||
            !safe(budget,1,4096)) return response(false,[],'invalid-clock');
        const effects = [];
        // No invisible elapsed time while hidden/paused. Real arrivals may still be buffered.
        if (!running) return response(true,effects);
        const prior = time;
        time += ms;
        pull(prior,effects);
        let count = 0;
        while (active && active.dueAt <= time && count < budget) {
          const request = {spinId:active.spinId,medalId:active.medalId,hole:active.hole,sequence:active.n};
          let outcome;
          try { outcome = normalizeOutcome(selectOutcome(request)); } catch (_) { return response(false,effects,'draw-policy-error'); }
          if (!outcome) return response(false,effects,'invalid-outcome');
          const prize = buildPrize(active,outcome);
          const due = active.dueAt;
          if (prize) {
            outbox.push(prize);
            pendingPrizes++;
          }
          settled++;
          tally[outcome.kind]++;
          effects.push({type:'spin-settled',spinId:active.spinId,medalId:active.medalId,outcome:outcome.kind,at:due,prizeId:prize?.prizeId ?? null});
          active = null;
          count++;
          // Previous result is committed and prize persists before changing the active spin.
          pull(due,effects);
        }
        return response(true,effects);
      });
    }
    function setRunning(flag) {
      return run(() => {
        if (typeof flag !== 'boolean') return response(false,[],'invalid-running-flag');
        running = flag;
        const effects = [];
        if (running) pull(time,effects);
        return response(true,effects);
      });
    }
    function peek() { return outbox[deliveredHead] ? copy(outbox[deliveredHead]) : null; }
    function ack(prizeId) {
      return run(() => {
        if (!outbox[deliveredHead] || outbox[deliveredHead].prizeId !== prizeId)
          return response(false,[],'unknown-or-out-of-order-prize');
        deliveredHead++;
        pendingPrizes--;
        delivered++;
        if (deliveredHead > 1024 && deliveredHead*2 >= outbox.length) {
          outbox = outbox.slice(deliveredHead);
          deliveredHead = 0;
        }
        return response(true,[{type:'prize-acknowledged',prizeId}]);
      });
    }
    return Object.freeze({
      snapshot,
      physics:Object.freeze({hit:acceptHit}),
      clock:Object.freeze({advance,setRunning}),
      delivery:Object.freeze({peek,ack}),
    });
  }

  return Object.freeze({createCheckerSlot,weightedSelector,KINDS});
});
