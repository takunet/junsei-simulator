'use strict';
// Isolated mechanics prototype for the virtual medal arcade. No wallet, store,
// RNG, real payment or game save access. The view provides qualified events.
const MAX_TOWERS = 4;
const MAX_ROUNDS = 5;
const acceptedEvents = new Set(['orbCaptured','satelliteSettled','cradleSettled','sweep','groupCrossed','leave']);
const integer = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi;
function makeSession() {
  return {phase:'field', orbs:0, rounds:0, cueLayers:0, towers:[], nextTower:1,
    seen:[], fieldStock:0, tray:0, returned:0, house:0};
}
function transition(s, event) {
  const reject = code => ({state:s, code});
  const next = (state, code = 'ok') => ({state, code});
  if (!event || typeof event !== 'object' || !acceptedEvents.has(event.kind)) return reject('unknown');
  if (s.phase === 'closed') return reject('closed');
  if (event.kind === 'leave') {
    return next({...s,phase:'closed', house:s.house+s.fieldStock, fieldStock:0,
      towers:s.towers.map(t => ({...t, stock:0, phase:'cleared'}))});
  }
  if (typeof event.key!=='string' || !/^[A-Za-z0-9:-]{1,64}$/.test(event.key)) return reject('invalid-key');
  if (s.seen.includes(event.key)) return reject('duplicate');
  // Safety cap for a single isolated run; never silently evict an event ID.
  if (s.seen.length >= 8192) return reject('session-limit');
  const accept = state => next({...state,seen:s.seen.concat(event.key)});
  if (event.kind==='orbCaptured') {
    if (s.phase!=='field') return reject('not-field');
    const orbs=s.orbs+1;
    return accept({...s,orbs,phase:orbs===3?'satellite':'field'});
  }
  if (event.kind==='satelliteSettled') {
    if (s.phase!=='satellite' || !['build','reroute'].includes(event.outcome)) return reject('not-satellite');
    if (event.outcome==='reroute') return accept({...s,orbs:0,phase:'field'});
    if (s.towers.filter(t=>t.stock>0).length>=MAX_TOWERS) return reject('all-bays-full');
    return accept({...s,orbs:0,phase:'cradle',rounds:0,cueLayers:0});
  }
  if(event.kind==='cradleSettled') {
    if (s.phase!=='cradle' || !integer(event.visualLayers,0,32) ||
        !integer(event.mockPieces,0,64) ||
        (typeof event.finish!=='boolean')) return reject('not-cradle');
    // Hypothetical values here are meant for art/acceptance rehearsals only.
    const base=s.towers.find(t=>t.id===s.nextTower);
    const tower=base||{id:s.nextTower, phase:'building', stock:0, layers:0, seenGroups:[]};
    const updated={...tower,stock:tower.stock+event.mockPieces,layers:tower.layers+event.visualLayers};
    const rounds=s.rounds+1, end=event.finish || rounds>=MAX_ROUNDS;
    updated.phase=end ? (updated.stock>0?'standing':'cleared') : 'building';
    const towers=s.towers.filter(t=>t.id!==updated.id).concat(updated);
    return accept({...s,phase:end?'field':'cradle', rounds,cueLayers:updated.layers,
      nextTower:s.nextTower+(end?1:0),towers,fieldStock:s.fieldStock+event.mockPieces,
      returned:s.returned+event.mockPieces});
  }
  const t=s.towers.find(t=>t.id===event.tower);
  if (!t) return reject('not-tower');
  const replace=(updated,changed={})=>accept({...s,...changed,towers:s.towers.map(t=>t.id===updated.id?updated:t)});
  if (event.kind==='sweep') {
    if (t.phase!=='standing' || event.support!=='over-edge') return reject('still-supported');
    // A sweep changes simulation phase. It does NOT award anything.
    return replace({...t,phase:'falling'});
  }
  if (event.kind==='groupCrossed') {
    if (t.phase!=='falling' || !integer(event.pieces,1,t.stock) ||
        !['tray','side'].includes(event.lane)) return reject('not-crossed');
    if (!integer(event.group,0,4095) || t.seenGroups.includes(event.group)) return reject('group-duplicate');
    const stock=t.stock-event.pieces;
    return replace({...t,stock,phase:stock?'falling':'cleared',seenGroups:t.seenGroups.concat(event.group)},
      {fieldStock:s.fieldStock-event.pieces,tray:s.tray+(event.lane==='tray'?event.pieces:0),
       house:s.house+(event.lane==='side'?event.pieces:0)});
  }
  return reject('unknown');
}
module.exports={makeSession,transition,MAX_TOWERS,MAX_ROUNDS};
