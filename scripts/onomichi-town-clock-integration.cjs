/* Node integration for the actual runtime clock/slot and reserved-shift
 * handlers, evaluated with a synthetic core and no DOM, browser or storage.
 * Optional TOWN_CLOCK_BASE_HUB compares the Story trace to the prior source. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const source=file=>fs.readFileSync(path.join(root,'src',file),'utf8');
const hubSource=source('rpg_hub.js'),careerSource=source('onomichi_career.js');
require('../src/onomichi_town_clock.js');
const clock=globalThis.__JUN_TOWN_CLOCK;

function excerpt(raw,first,last){
  const start=raw.indexOf(first), end=raw.indexOf(last,start+first.length);
  assert.ok(start>=0&&end>start,'integration excerpt must be updated with the runtime code: '+first);
  return raw.slice(start,end);
}
function fixture({mode='free',day=1,slot=0,stamp,wallet=50000,debt=0}={}){
  const s={day,clockMin:1344.25,walletYen:wallet,junDebt:debt,rentArrears:0,yamikinDebt:0,
    sanity:80,todayBallsDelta:17,blacklistDaysLeft:3,rpg:{timeSlot:slot,hp:67,
      pocketCooldown:2,parentLoanCooldown:4,parentsBanDays:3,parlorHeat:5,momFoodDays:0,diary:[]}};
  if(mode==='free')s.gameMode='free';
  if(stamp!==undefined)s.rpg.townClockAt=stamp;
  return s;
}
function rig(s,{mode=s.gameMode||'story',editable=true,saved=true,raw=hubSource,streetEvent=false,model=clock}={}){
  const log=[],writes=[];
  const core={mode,getSave:()=>s,getTotalDebt:()=>s.junDebt,canReplaceSave:()=>editable,
    persist(indicator){
      log.push('persist:'+indicator);
      writes.push(JSON.parse(JSON.stringify(s)));return saved;
    },
    syncAll:()=>log.push('sync'),sfx:{cashCount:()=>log.push('pay-sfx')}};
  const vmContext=vm.createContext({core,
    window:{__JUN_TOWN_CLOCK:model,__JUN_PORT:{syncFood:()=>{log.push('food');return '';}}},
    TIME_SLOTS:[0,1,2,3,4],DEADLINE_DAY:60,freeLife:()=>mode==='free',ensureRpgState:()=>s.rpg,
    clampHp:n=>Math.min(100,Math.max(0,n)),addDiary:text=>{log.push('diary:'+text);s.rpg.diary.unshift(text);},
    housingRent:()=>28000,getMonthlyIncome:()=>120000,
    maybeTriggerRandomHappening(){log.push('legacy-event');if(streetEvent)s.rpg.diary.unshift('街の出来事');},
    shiftPsyche:()=>log.push('hospital-psyche'),
    showToast:text=>log.push('toast:'+text),renderHub:()=>log.push('render'),
    checkSpecialEndings:()=>{log.push('endings');return false;},
    showMorningWakeup:(notes,done)=>{log.push('wakeup');vmContext.wake=done;},
    closeSubView:()=>log.push('close'),openDeadlineJudgmentModal:()=>log.push('deadline'),
    openCollectorThreatModal:()=>log.push('collector'),openHomeView:()=>log.push('home')});
  const first=raw.includes('  const TOWN_SHORT_WAIT=')?'  const TOWN_SHORT_WAIT=':'  function advanceTimeSlot(';
  const defs=excerpt(raw,first,'  function getJunAvatarSVG(');
  vm.runInContext(defs+
    '\nglobalThis.runner={advanceTimeSlot,waitTownMinutes:typeof waitTownMinutes===\'function\'?waitTownMinutes:null};',
    vmContext,{filename:'runtime clock and advanceTimeSlot'});
  return {s,core,log,writes,vmContext,step:vmContext.runner.advanceTimeSlot,wait:vmContext.runner.waitTownMinutes};
}
const effects=(log,k)=>log.filter(x=>x===k).length;
function dontUseCabinet(s){
  Object.defineProperty(s,'clockMin',{enumerable:false,configurable:true,
    get(){throw Error('new town action read the cabinet clock');},
    set(){throw Error('new town action wrote the cabinet clock');}});
}

{
  const s=fixture({slot:3,stamp:895}), w=rig(s);dontUseCabinet(s);
  assert.equal(w.wait(),true);
  assert.equal(clock.read(s).label,'00:10');
  assert.deepEqual([s.day,s.rpg.timeSlot,s.walletYen,s.rpg.hp],[1,3,50000,67]);
  assert.equal(w.writes.length,1);
  assert.equal(w.writes[0].rpg.townClockAt,910,'save includes exact minutes');
  assert.equal(effects(w.log,'legacy-event'),0);
  assert.equal(effects(w.log,'food'),0);
  assert.equal(clock.read(w.writes[0]).label,'00:10','serialized data restores the same readout');
}
{
  const s=fixture(), w=rig(s);dontUseCabinet(s);
  for (const invalid of [0, 5, 16, 61, '30', NaN, Infinity, null]) assert.equal(w.wait(invalid),false);
  assert.equal(w.writes.length,0);
  assert.equal(w.wait(30),true);assert.equal(clock.read(s).label,'09:30');
  assert.equal(w.wait(60),true);assert.equal(clock.read(s).label,'10:30');
  assert.deepEqual([s.day,s.rpg.timeSlot,s.walletYen,s.rpg.hp],[1,0,50000,67]);
  assert.equal(effects(w.log,'legacy-event'),0);
}
{
  const s=fixture({day:7,slot:4,stamp:6*1440+1410,debt:600000}),w=rig(s);dontUseCabinet(s);
  assert.equal(w.wait(60),true);
  assert.deepEqual([s.day,s.rpg.timeSlot,clock.read(s).label,s.walletYen],[8,0,'09:00',21000]);
  assert.equal(effects(w.log,'food'),1);
  assert.equal(effects(w.log,'wakeup'),1);
  assert.equal(w.writes.length,1);
}

{
  const s=fixture({slot:3,stamp:950}), w=rig(s);dontUseCabinet(s);
  assert.equal(w.wait(),true);
  assert.equal(clock.read(s).label,'01:00','short wait stops at the next boundary');
  assert.deepEqual([s.day,s.rpg.timeSlot,s.rpg.townClockAt,s.walletYen],[1,4,960,50000]);
  assert.equal(effects(w.log,'legacy-event'),1);
  assert.equal(effects(w.log,'food'),0);
  assert.equal(w.writes.length,1);
  assert.equal(w.wait(),true);
  assert.equal(clock.read(s).label,'01:15');
  assert.equal(effects(w.log,'legacy-event'),1,'no new random action on later minutes');
}
{
  const s=fixture({day:7,slot:4,stamp:6*1440+1435,debt:600000}), w=rig(s);dontUseCabinet(s);
  assert.equal(w.wait(),true);
  assert.deepEqual([s.day,s.rpg.timeSlot,clock.read(s).label,s.walletYen,s.junDebt,s.rpg.hp],
    [8,0,'09:00',21000,603600,81]);
  assert.deepEqual([s.rpg.pocketCooldown,s.blacklistDaysLeft],[1,2]);
  assert.equal(effects(w.log,'food'),1);
  assert.equal(effects(w.log,'wakeup'),1);
  assert.equal(effects(w.log,'legacy-event'),0);
  assert.equal(w.writes.length,1);
  assert.equal(w.writes[0].rpg.townClockAt,7*1440);
  assert.equal(w.wait(),true);
  assert.equal(clock.read(s).label,'09:15');
  assert.deepEqual([s.day,s.walletYen,s.junDebt,s.rpg.hp],[8,21000,603600,81]);
  assert.equal(effects(w.log,'food'),1);
  assert.equal(effects(w.log,'wakeup'),1);
}
{
  const s=fixture({day:15,slot:4,stamp:14*1440+1439}), w=rig(s);dontUseCabinet(s);
  assert.equal(w.wait(),true);
  assert.deepEqual([s.day,s.walletYen,clock.read(s).label],[16,109000,'09:00']);
  assert.equal(effects(w.log,'pay-sfx'),1);
  assert.equal(w.wait(),true);
  assert.equal(effects(w.log,'pay-sfx'),1);
}
{
  const old=fixture({day:2,slot:1}), w=rig(old);
  const before=JSON.stringify(old);
  assert.equal(clock.read(old).label,'13:00');
  assert.equal(JSON.stringify(old),before,'display never writes an old save');
  w.step(1);
  assert.deepEqual([old.day,old.rpg.timeSlot,old.clockMin,Object.hasOwn(old.rpg,'townClockAt')],[2,2,1020,false]);
  assert.equal(w.writes.length,1);
  assert.equal(w.wait(),true);
  assert.equal(clock.read(old).label,'17:15');
  assert.equal(old.clockMin,1020);
  w.step(1);
  assert.deepEqual([old.rpg.timeSlot,clock.read(old).label,old.clockMin],[3,'21:00',1260],
    'whole-slot operation keeps its existing anchor and cabinet behavior');
  assert.equal(old.rpg.townClockAt,1440+720);
}
{
  for(const mode of ['free','story']){
    const s=fixture({mode}),w=rig(s,{editable:false});
    const before=JSON.stringify(s);
    assert.equal(w.wait(),false);assert.equal(w.writes.length,0);assert.equal(JSON.stringify(s),before);
  }
  const s=fixture(), noConfirmation=rig(s,{saved:false});
  assert.equal(noConfirmation.wait(),true);
  assert.equal(clock.read(s).label,'09:15');
  assert.match(noConfirmation.log.find(x=>x.startsWith('toast:')),/保存を確認できませんでした/);
  // The existing save broker can still enqueue IndexedDB when its synchronous
  // fallbacks fail; do not roll back only the in-memory stamp in that case.
  assert.equal(noConfirmation.writes[0].rpg.townClockAt,s.rpg.townClockAt);
  const cap=fixture({day:1000000,slot:4,stamp:1439999999}), stopped=rig(cap);
  assert.equal(stopped.wait(),false);assert.equal(stopped.writes.length,0);assert.equal(cap.day,1000000);
}

{
  const story=fixture({mode:'story',day:59,slot:4,debt:700000}),w=rig(story);
  assert.equal(w.wait(),false);
  w.step(1);
  assert.deepEqual([story.day,story.rpg.timeSlot,story.clockMin,story.walletYen],[60,0,540,49000]);
  assert.equal(Object.hasOwn(story.rpg,'townClockAt'),false);
  assert.equal(effects(w.log,'food'),0);assert.equal(effects(w.log,'deadline'),1);
  if(process.env.TOWN_CLOCK_BASE_HUB){
    const before=fs.readFileSync(process.env.TOWN_CLOCK_BASE_HUB,'utf8');
    for(const sample of [[7,4,1],[9,4,1],[14,4,3],[15,4,1],[59,4,1],[12,0,2]]){
      const [day,slot,steps]=sample;
      const a=rig(fixture({mode:'story',day,slot,debt:700000}),{raw:before});
      const b=rig(fixture({mode:'story',day,slot,debt:700000}));
      a.step(steps);b.step(steps);
      assert.deepEqual(b.writes,a.writes,'Story save snapshots remain the same as the base');
      assert.deepEqual(b.log,a.log,'Story event/run order remains the same as the base');
    }
  }
}

{
  const raw=excerpt(careerSource,'      function waitForShift(expected){','      function render(moveFocus=');
  const test=(streetEvent,letterAppt=false)=>{
    const s=fixture({slot:0,stamp:45}), w=rig(s,{streetEvent});
    const booking={id:'corner',day:1,slot:2,n:1};
    const context=()=>({day:s.day,slot:s.rpg.timeSlot,save:s,rpg:s.rpg,record:{booking}});
    const vmContext=vm.createContext({context,window:{__JUN_RPG:{advanceTimeSlot:w.step}},
      same:(a,b)=>a.id===b.id&&a.day===b.day&&a.slot===b.slot&&a.n===b.n,
      letterCheckpoint:()=>letterAppt,document:{querySelector:()=>null},render:()=>{},refreshMeta:()=>{}});
    vm.runInContext('let feedback;\n'+raw+'\nthis.invoke=expected=>{waitForShift(expected);return feedback;};',vmContext);
    const feedback=vmContext.invoke({...booking});
    assert.deepEqual(booking,{id:'corner',day:1,slot:2,n:1},'waiting does not alter the reservation');
    return {s,w,feedback};
  };
  const clean=test(false);
  assert.match(clean.feedback,/勤務の時間/);
  assert.deepEqual([clean.s.day,clean.s.rpg.timeSlot,clock.read(clean.s).label],[1,2,'17:00']);
  assert.equal(effects(clean.w.log,'legacy-event'),2);
  const stopped=test(true);
  assert.match(stopped.feedback,/ここで時間を止めました/);
  assert.deepEqual([stopped.s.day,stopped.s.rpg.timeSlot,clock.read(stopped.s).label],[1,1,'13:00']);
  assert.equal(effects(stopped.w.log,'legacy-event'),1);
  const letter=test(false,true);
  assert.match(letter.feedback,/まずスマホを確認/);
  assert.equal(clock.read(letter.s).label,'09:45');assert.equal(letter.w.writes.length,0);
}

const phone=source('onomichi_ui.js'),build=source('build.js');
assert.match(phone,/core\.mode==='free'\?window\.__JUN_TOWN_CLOCK\?\.read\(s\):null/);
assert.match(hubSource,/townClock \? slot\.label\.split/);
assert.match(build,/\$\{townClockJs\}\\n\\n\$\{rpgHubJs\}/);
console.log('ONOMICHI_TOWN_CLOCK_INTEGRATION_OK: short waits, cabinet isolation, 09:00 once, Story and shift traces');
