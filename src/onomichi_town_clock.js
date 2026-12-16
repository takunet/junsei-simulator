/* Free-life town clock: a pure adapter and planner, intentionally not wired in.
 * A stamp is an integer minute since DAY 1 at 09:00. It is not the cabinet
 * clock, real time, or an instruction to apply a charge. A caller performs
 * existing slot/day transitions, checks for interruptions, and owns saving. */
(() => {
  'use strict';

  const WAKE=9*60, DAY_MINUTES=24*60;
  // 09:00, 13:00, 17:00, 21:00, and 01:00 (still the same game day).
  // The last slot has eight wall-clock hours; the others have four.
  const STARTS=Object.freeze([0,240,480,720,960]);
  const MAX_DAY=1000000; // The existing Free-life save validator's upper limit.
  const MAX_STAMP=MAX_DAY*DAY_MINUTES-1;
  const MAX_PLAN_MINUTES=7*DAY_MINUTES; // Bound a single plan's work; never round a request.
  const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const inRange=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const own=(v,key)=>Object.prototype.hasOwnProperty.call(v,key);
  const pad=n=>String(n).padStart(2,'0');

  function position(stamp,source) {
    const day=Math.floor(stamp/DAY_MINUTES)+1;
    const minutesSinceWake=stamp%DAY_MINUTES;
    let slot=0;
    while (slot+1<STARTS.length&&STARTS[slot+1]<=minutesSinceWake) slot++;
    const wallMinute=(WAKE+minutesSinceWake)%DAY_MINUTES;
    return Object.freeze({day,slot,stamp,minutesSinceWake,wallMinute,
      label:pad(Math.floor(wallMinute/60))+':'+pad(wallMinute%60),
      minutesToNextBoundary:(STARTS[slot+1]??DAY_MINUTES)-minutesSinceWake,source});
  }

  // Incomplete/unrecognized saves are not actionable. A valid old save needs
  // no migration: its existing day and timeSlot already locate the slot start.
  function read(save) {
    if (!object(save)||save.gameMode!=='free') return null;
    const day=save.day, rpg=save.rpg;
    if (!inRange(day,1,MAX_DAY)||!object(rpg)) return null;
    const slot=rpg.timeSlot;
    if (!inRange(slot,0,STARTS.length-1)) return null;
    const stamp=own(rpg,'townClockAt')?rpg.townClockAt:undefined;
    if (inRange(stamp,0,MAX_STAMP)) {
      const value=position(stamp,'town');
      if (value.day===day&&value.slot===slot) return value;
    }
    return position((day-1)*DAY_MINUTES+STARTS[slot],'slot-start');
  }

  // Crossing is (from, to]. An exact arrival counts; starting on a boundary
  // does not. A 'morning' is also one ordinary slot transition on the caller's
  // side: do not run both a slot and a day transition for a single edge.
  function plan(save,minutes) {
    if (!inRange(minutes,0,MAX_PLAN_MINUTES)) return null;
    const from=read(save);
    if (!from||from.stamp+minutes>MAX_STAMP) return null;
    const endStamp=from.stamp+minutes, boundaries=[];
    let edge=from;
    while (edge.stamp+edge.minutesToNextBoundary<=endStamp) {
      const next=position(edge.stamp+edge.minutesToNextBoundary,'planned');
      const kind=edge.day===next.day?'slot':'morning';
      boundaries.push(Object.freeze({kind,at:next.stamp,fromDay:edge.day,fromSlot:edge.slot,
        day:next.day,slot:next.slot,label:next.label}));
      edge=next;
    }
    return Object.freeze({from,to:minutes===0?from:position(endStamp,'planned'),
      boundaries:Object.freeze(boundaries)});
  }

  // An explicit wall time is available only strictly inside the current slot.
  // Modulo handles 23:xx -> 00:xx without treating midnight as a new game day.
  function planInSlot(save,wallMinute) {
    if (!inRange(wallMinute,0,DAY_MINUTES-1)) return null;
    const from=read(save);
    if (!from) return null;
    const minutes=(wallMinute-from.wallMinute+DAY_MINUTES)%DAY_MINUTES;
    if (minutes===0||minutes>=from.minutesToNextBoundary) return null;
    const route=plan(save,minutes);
    return route&&route.boundaries.length===0 ? route : null;
  }

  globalThis.__JUN_TOWN_CLOCK=Object.freeze({read,plan,planInSlot,maxPlanMinutes:MAX_PLAN_MINUTES});
})();
