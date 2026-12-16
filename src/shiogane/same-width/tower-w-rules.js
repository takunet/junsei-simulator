/* Independent, non-redeemable W-style rule prototype; no DOM, input, IO or default odds. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JunseiTowerW = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ORBS_PER_SATELLITE = 3;
  const FRAGMENTS_PER_STEP = 6;
  const STANDARD_TOWER_TIERS = Object.freeze([200, 300, 500, 1000]);
  const MAX_TOWERS_PER_AWARD = STANDARD_TOWER_TIERS.length;
  const STANDARD_TOWER_TOTAL = STANDARD_TOWER_TIERS.reduce((n, value) => n + value, 0);
  const MAX_DOUBLE_WIN = 9999;
  const MAX_BRICKS = 198;
  const MAX_CONTINUES = 3;
  const SATELLITE_KINDS = new Set(['miss', 'jackpot', 'bonus']);
  const JACKPOT_KINDS = new Set(['miss', 'gain', 'party']);
  const OUTLETS = new Set(['player', 'left', 'right']);

  const safeInteger = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
  const idOk = v => (typeof v === 'string' && v.length > 0 && v.length <= 128) ||
    safeInteger(v, 0, Number.MAX_SAFE_INTEGER);
  const textId = v => typeof v === 'string' && idOk(v);
  const copyPockets = values => values.map(x => ({id:x.id, kind:x.kind}));
  function preparePockets(values, kinds, name) {
    if (!Array.isArray(values) || values.length < 2 || values.length > 128) throw new TypeError(name);
    const seen = new Set();
    return values.map(x => {
      if (!x || !textId(x.id) || !kinds.has(x.kind) || seen.has(x.id)) throw new TypeError(name);
      seen.add(x.id);
      return {id:x.id, kind:x.kind};
    });
  }

  // Only amounts exactly accounted for by the four published standard milestones.
  // The physical disposition of other amounts is not inferred from these milestones.
  function verifiedTierPlan(total) {
    const sums = [200, 500, 1000, 2000];
    if (total === 0) return {towers:[], looseMedals:0};
    const i = sums.indexOf(total);
    return i < 0 ? null : {towers:STANDARD_TOWER_TIERS.slice(0,i + 1), looseMedals:0};
  }

  function createTowerWRules(config = {}) {
    const {
      satellitePockets, jackpotPockets, selectPocket, jackpotCredit,
      planAward, resetSatellite, continueLimit, initialBricks = 0,
    } = config;
    const initialSatellite = preparePockets(satellitePockets,SATELLITE_KINDS,'satellitePockets');
    const jackpotBoard = preparePockets(jackpotPockets,JACKPOT_KINDS,'jackpotPockets');
    if (!initialSatellite.some(x => x.kind === 'jackpot') || !initialSatellite.some(x => x.kind === 'miss'))
      throw new TypeError('satellitePockets require jackpot and miss');
    if (!jackpotBoard.some(x => x.kind === 'gain') || !jackpotBoard.some(x => x.kind === 'miss'))
      throw new TypeError('jackpotPockets require gain and miss');
    if (typeof selectPocket !== 'function' || typeof jackpotCredit !== 'function' || typeof planAward !== 'function')
      throw new TypeError('selectPocket, jackpotCredit and planAward are required (no default probabilities or award policy)');
    if (resetSatellite !== 'on-jackpot' && resetSatellite !== 'keep') throw new TypeError('resetSatellite policy required');
    if (!safeInteger(initialBricks,0,MAX_BRICKS)) throw new RangeError('initialBricks');
    const limits = {satellite:continueLimit?.satellite ?? 0,jackpot:continueLimit?.jackpot ?? 0};
    if (!safeInteger(limits.satellite,0,MAX_CONTINUES) || !safeInteger(limits.jackpot,0,MAX_CONTINUES))
      throw new RangeError('continueLimit (free local prototype only)');

    let sequence = 0, phase = 'field', round = null, pendingDraw = null;
    let board = copyPockets(initialSatellite), bricks = initialBricks, fragments = 0;
    let nextDouble = false, recovered = 0, sideLoss = 0, busy = false;
    const physicalOrbs = new Map(), prizeBodies = new Map(), incomingAwards = new Set();
    let choice = null;
    const steps = [], requests = [], towers = new Map(), looseAwards = new Map();

    function snapshot() {
      return {
        phase, stepCount:steps.length, queuedChallenges:requests.length,
        round:round && {
          id:round.id, kind:round.kind, trigger:round.trigger, drawCount:round.drawCount,
          continueUsed:round.continueUsed, medals:round.medals, bricks:round.bricks,
          double:round.double, stepQualities:round.stepQualities.slice(),
        },
        pendingDraw:pendingDraw && {...pendingDraw,pockets:copyPockets(pendingDraw.pockets)},
        satellitePockets:copyPockets(board), bricks, fragments, nextDouble,
        towers:Array.from(towers.values(),t => ({...t})),
        looseAwards:Array.from(looseAwards.values(),l => ({...l})),
        recovered, sideLoss,
      };
    }

    function push(effects,type,detail = {}) { effects.push({type,...detail}); }
    const no = reason => ({ok:false,reason,effects:[],state:snapshot()});
    function act(operation) {
      if (busy) return no('busy');
      busy = true;
      try {
        const effects = [], reason = operation(effects);
        return reason ? no(reason) : {ok:true,effects,state:snapshot()};
      } finally { busy = false; }
    }

    const freshId = prefix => prefix + '-' + (++sequence);

    function prepareDraw(effects) {
      const {id:roundId,kind} = round;
      phase = kind;
      choice = null;
      pendingDraw = {id:freshId('draw'),roundId,kind,pockets:copyPockets(kind === 'satellite' ? board : jackpotBoard)};
      push(effects,'draw-ready',{drawId:pendingDraw.id,roundId,kind});
    }

    function start(kind, stepQualities, trigger, effects) {
      round = {
        id:freshId('round'),kind,trigger,stepQualities,drawCount:0,
        continueUsed:0,medals:0,bricks:kind === 'jackpot' ? bricks : 0,
        double:kind === 'jackpot' && nextDouble,
      };
      if (kind === 'jackpot') {
        // Lock and consume only the bricks / double present at the start of this JPC.
        // Awards earned during the draw are for the next JPC.
        bricks = 0;
        nextDouble = false;
        if (resetSatellite === 'on-jackpot') board = copyPockets(initialSatellite);
      }
      push(effects,'round-started',{roundId:round.id,kind,trigger,stepQualities:[...stepQualities],double:round.double});
      prepareDraw(effects);
    }

    function startWaiting(effects) {
      if (round || !requests.length) return;
      const request = requests.shift();
      start(request.kind,request.qualities,request.trigger,effects);
    }

    function addStep(quality, source, effects) {
      steps.push(quality);
      push(effects,'step-earned',{quality,source,count:steps.length});
      if (steps.length === ORBS_PER_SATELLITE) {
        requests.push({kind:'satellite',qualities:steps.splice(0, ORBS_PER_SATELLITE),trigger:'steps'});
        push(effects,'challenge-queued',{kind:'satellite',source});
      }
      startWaiting(effects);
    }

    function capForRound() { return round.double ? MAX_DOUBLE_WIN : STANDARD_TOWER_TOTAL; }
    function physicalTotal(medals = round.medals) { return Math.min(capForRound(),medals + round.bricks); }

    // Run external policy before changing round data, to avoid partial commits on bad configuration.
    function resolveAwardPlan(medals = round.medals) {
      const total = physicalTotal(medals);
      if (!total) return {towers:[],looseMedals:0};
      const input = {total,jackpotMedals:medals,bricks:round.bricks,double:round.double};
      let plan;
      try { plan = planAward(input); } catch (_) { return null; }
      if (!plan || !Array.isArray(plan.towers) || plan.towers.length > MAX_TOWERS_PER_AWARD ||
          !plan.towers.every(n => safeInteger(n,1,STANDARD_TOWER_TIERS[MAX_TOWERS_PER_AWARD - 1])) ||
          !safeInteger(plan.looseMedals,0,total) ||
          !safeInteger(plan.towers.reduce((n,x) => n + x,0),0,STANDARD_TOWER_TOTAL) ||
          plan.towers.reduce((n,x) => n + x,plan.looseMedals) !== total) return null;
      return {towers:plan.towers.slice(),looseMedals:plan.looseMedals};
    }

    function finishRound(effects, plan) {
      const {id:roundId, kind} = round;
      if (kind === 'jackpot') {
        const total = physicalTotal();
        push(effects,'jackpot-finished',{roundId,total,towerCount:plan.towers.length,looseMedals:plan.looseMedals});
        for (let i = 0; i < plan.towers.length; i++) {
          const tower = {
            towerId:freshId('tower'),roundId,sequence:i + 1,medals:plan.towers[i],
            status:'requested',remaining:plan.towers[i],recovered:0,sideLoss:0,tipped:false,
          };
          towers.set(tower.towerId,tower);
          push(effects,'build-tower',{towerId:tower.towerId,roundId,sequence:tower.sequence,medals:tower.medals});
        }
        if (plan.looseMedals) {
          const looseAwardId = freshId('loose');
          looseAwards.set(looseAwardId,{looseAwardId,roundId,medals:plan.looseMedals,status:'requested',remaining:plan.looseMedals,recovered:0,sideLoss:0});
          push(effects,'drop-loose-medals',{looseAwardId,roundId,medals:plan.looseMedals});
        }
      }
      push(effects,'round-finished',{roundId,kind});
      round = null;
      pendingDraw = null;
      phase = 'field';
      startWaiting(effects);
    }

    function applyDraw(drawId) {
      return act(effects => {
        if (!pendingDraw || drawId !== pendingDraw.id) return 'stale-draw';
        const {kind} = pendingDraw;
        const request = {
          ...pendingDraw,pockets:copyPockets(pendingDraw.pockets),drawNumber:round.drawCount + 1,
          stepQualities:[...round.stepQualities],medals:round.medals,bricks:round.bricks,double:round.double,
        };
        if (!choice) {
          let pocketId;
          try { pocketId = selectPocket(request); } catch (_) { return 'draw-policy-error'; }
          const picked = pendingDraw.pockets.find(x => x.id === pocketId);
          if (!picked) return 'invalid-pocket';
          // A valid selected pocket is immutable even if its credit/plan adapter fails.
          // Do not reveal it in snapshot, and never re-sample it on retry.
          choice = {picked,add:null};
        }
        const {picked} = choice, pocketId = picked.id;
        let plan = null, nextMedals = round.medals;
        if (picked.kind === 'gain') {
          if (choice.add === null) {
            let add;
            try { add = jackpotCredit({...request,pocketId}); } catch (_) { return 'credit-policy-error'; }
            if (!safeInteger(add,1,MAX_DOUBLE_WIN)) return 'invalid-credit';
            choice.add = add;
          }
          nextMedals = Math.min(capForRound(),round.medals + choice.add);
        }
        const canContinue = picked.kind === 'miss' && round.continueUsed < limits[kind];
        const winCap = picked.kind === 'gain' && physicalTotal(nextMedals) === capForRound();
        if (kind === 'jackpot' && (winCap || (picked.kind === 'miss' && !canContinue))) {
          plan = resolveAwardPlan(nextMedals);
          if (!plan) return 'invalid-award-plan';
        }
        const roundId = round.id;
        round.drawCount++;
        pendingDraw = null;
        choice = null;
        push(effects,'draw-resolved',{drawId,roundId,kind,pocketId,pocketKind:picked.kind});
        if (kind === 'satellite') {
          if (picked.kind === 'jackpot') {
            const qualifiers = round.stepQualities.slice();
            finishRoundWithoutDrain(effects);
            start('jackpot',qualifiers,'satellite',effects);
          } else if (picked.kind === 'bonus') {
            push(effects,'satellite-bonus',{roundId,pocketId});
            finishRound(effects,null);
          } else {
            // Only this previously losing pocket changes; the board is kept for the next attempt.
            const pocket = board.find(x => x.id === pocketId);
            pocket.kind = 'jackpot';
            push(effects,'satellite-pocket-upgraded',{roundId,pocketId});
            if (canContinue) offerContinue(effects);
            else finishRound(effects,null);
          }
        } else if (picked.kind === 'gain') {
          const before = round.medals;
          round.medals = nextMedals;
          push(effects,'jackpot-medals',{roundId,added:round.medals - before,total:round.medals});
          // Stop at the selected win cap; do not draw more when there is no award to add.
          if (winCap) finishRound(effects,plan);
          else prepareDraw(effects);
        } else if (picked.kind === 'party') {
          push(effects,'jackpot-party-pocket',{roundId,pocketId});
          prepareDraw(effects);
        } else if (canContinue) offerContinue(effects);
        else finishRound(effects,plan);
      });
    }

    function finishRoundWithoutDrain(effects) {
      push(effects,'round-finished',{roundId:round.id,kind:round.kind});
      // Transition immediately to this JPC, not another queued satellite.
      round = null;
    }

    function offerContinue(effects) {
      phase = 'continue';
      push(effects,'continue-offered',{roundId:round.id,kind:round.kind,remaining:limits[round.kind] - round.continueUsed});
    }

    function resolveContinue(roundId, yes) {
      return act(effects => {
        if (phase !== 'continue' || round.id !== roundId) return 'stale-continue';
        let plan = null;
        if (!yes && round.kind === 'jackpot' && !(plan = resolveAwardPlan())) return 'invalid-award-plan';
        if (yes) {
          round.continueUsed++;
          push(effects,'continue-accepted',{roundId,kind:round.kind,used:round.continueUsed});
          prepareDraw(effects);
        } else finishRound(effects,plan);
      });
    }

    const controls = Object.freeze({
      declineContinue:roundId => resolveContinue(roundId,false),
      takeFreeContinue:roundId => resolveContinue(roundId,true),
    });

    const schedule = Object.freeze({resolveDraw:applyDraw});

    function acceptBuilt(source,pieces,effects,event,sourceKey,sourceId) {
      if (!source) return 'unknown-prize-source';
      if (source.status !== 'requested') return 'prize-source-already-built';
      if (!Array.isArray(pieces) || pieces.length < 1 || pieces.length > source.medals)
        return 'invalid-medal-manifest';
      const added = new Map();
      let sum = 0;
      for (const piece of pieces) {
        const {medalId,amount = 1} = piece || {};
        if (!idOk(medalId) || !safeInteger(amount,1,source.medals)) return 'invalid-medal-manifest';
        if (prizeBodies.has(medalId) || added.has(medalId)) return 'duplicate-medal-id';
        sum += amount;
        if (sum > source.medals) return 'medal-manifest-mismatch';
        added.set(medalId,{source,amount,exited:false});
      }
      if (sum !== source.medals) return 'medal-manifest-mismatch';
      for (const [key,value] of added) prizeBodies.set(key,value);
      source.status = 'live';
      push(effects,event,{[sourceKey]:sourceId,medals:source.medals});
    }

    const physics = Object.freeze({
      registerOrb(orbId,quality = 'normal') {
        return act(() => {
          if (!idOk(orbId) || !['normal','high'].includes(quality)) return 'invalid-orb';
          if (physicalOrbs.has(orbId)) return 'duplicate-orb';
          physicalOrbs.set(orbId,{quality,collected:false});
        });
      },
      collectOrb(event) {
        return act(effects => {
          const {orbId,outlet} = event || {};
          if (!idOk(orbId) || !OUTLETS.has(outlet)) return 'invalid-orb-exit';
          const orb = physicalOrbs.get(orbId);
          if (!orb) return 'unknown-orb';
          if (orb.collected) return 'duplicate-orb-exit';
          orb.collected = true;
          push(effects,'orb-exited',{orbId,outlet});
          if (outlet === 'player') addStep(orb.quality,'orb',effects);
        });
      },
      towerBuilt(event) {
        return act(effects => {
          const {towerId,pieces} = event || {};
          return acceptBuilt(towers.get(towerId),pieces,effects,'tower-built','towerId',towerId);
        });
      },
      looseMedalsBuilt(event) {
        return act(effects => {
          const {looseAwardId,pieces} = event || {};
          return acceptBuilt(looseAwards.get(looseAwardId),pieces,effects,'loose-medals-built','looseAwardId',looseAwardId);
        });
      },
      towerTipped(event) {
        return act(effects => {
          const {towerId} = event || {}, tower = towers.get(towerId);
          if (!tower || tower.status === 'requested') return 'tower-not-built';
          if (tower.tipped) return 'tower-already-tipped';
          tower.tipped = true;
          push(effects,'tower-tipped',{towerId});
        });
      },
      recoverMedal(event) {
        return act(effects => {
          const {medalId,towerId,looseAwardId,outlet,amount:reportedAmount} = event || {};
          if (!idOk(medalId) || !OUTLETS.has(outlet) || (towerId == null) === (looseAwardId == null))
            return 'invalid-medal-exit';
          const source = towerId != null ? towers.get(towerId) : looseAwards.get(looseAwardId);
          if (!source || source.status === 'requested') return 'medal-source-not-live';
          const body = prizeBodies.get(medalId);
          if (!body || body.source !== source) return 'unregistered-medal-source';
          if (body.exited) return 'duplicate-medal-exit';
          const {amount} = body;
          if (reportedAmount != null && reportedAmount !== amount) return 'medal-weight-mismatch';
          if (amount > source.remaining) return 'medal-budget-exceeded';
          body.exited = true;
          source.remaining -= amount;
          if (outlet === 'player') {
            recovered += amount;
            source.recovered += amount;
            push(effects,'medal-recovered',{medalId,towerId,looseAwardId,amount});
          } else {
            sideLoss += amount;
            source.sideLoss += amount;
            push(effects,'medal-missed',{medalId,towerId,looseAwardId,outlet,amount});
          }
          if (source.remaining === 0) {
            source.status = 'settled';
            push(effects,towerId != null ? 'tower-settled' : 'loose-medals-settled',{
              towerId,looseAwardId,recovered:source.recovered,sideLoss:source.sideLoss,
            });
          }
        });
      },
    });

    // Trusted game-adapter awards only; no player/DOM operation can issue these.
    const awards = Object.freeze({
      record(event) {
        return act(effects => {
          const {awardId,kind,amount,quality = 'normal'} = event || {};
          if (!idOk(awardId)) return 'invalid-award-id';
          if (incomingAwards.has(awardId)) return 'duplicate-award';
          if ((kind === 'fragment' && !safeInteger(amount,1,FRAGMENTS_PER_STEP)) ||
              (kind === 'brick' && !safeInteger(amount,1,MAX_BRICKS)) ||
              (kind === 'direct-jackpot' && !['normal','high'].includes(quality)) ||
              !['fragment','brick','double','direct-jackpot','checker-satellite'].includes(kind)) return 'invalid-award';
          incomingAwards.add(awardId);
          if (kind === 'fragment') {
            fragments += amount;
            while (fragments >= FRAGMENTS_PER_STEP) {
              fragments -= FRAGMENTS_PER_STEP;
              addStep('high','fragments',effects);
            }
            push(effects,'fragments-updated',{fragments});
          } else if (kind === 'brick') {
            bricks = Math.min(MAX_BRICKS,bricks + amount);
            push(effects,'bricks-updated',{bricks});
          } else if (kind === 'double') {
            nextDouble = true;
            push(effects,'double-queued');
          } else if (kind === 'checker-satellite') {
            // This new trial has a 777 satellite trigger. It is not SEGA's direct JPC.
            // No imaginary orb, high quality step or immediate jackpot/medal credit.
            requests.push({kind:'satellite',qualities:[],trigger:'checker-777'});
            push(effects,'challenge-queued',{kind:'satellite',source:'checker-777'});
            startWaiting(effects);
          } else {
            requests.push({kind:'jackpot',qualities:[quality],trigger:'direct'});
            push(effects,'challenge-queued',{kind:'jackpot',source:'direct'});
            startWaiting(effects);
          }
        });
      },
    });

    return Object.freeze({snapshot,controls,schedule,physics,awards});
  }

  return Object.freeze({
    createTowerWRules,verifiedTierPlan,
    ORBS_PER_SATELLITE,FRAGMENTS_PER_STEP,STANDARD_TOWER_TIERS,STANDARD_TOWER_TOTAL,MAX_DOUBLE_WIN,
  });
});
