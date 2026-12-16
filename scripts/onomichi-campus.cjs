const assert=require('node:assert/strict');
require('../src/onomichi_campus.js');
const campus=globalThis.__JUN_CAMPUS;
const fresh=extra=>({gameMode:'free',day:365,walletYen:43210,rpg:{timeSlot:0,career:'student',hp:95,credits:48,diary:[],...extra}});
function fixture(s){
  let live=s;
  let slots=0, writes=0;
  const core={mode:s.gameMode,getSave:()=>live,canReplaceSave:()=>true,persist:()=>{writes++;return true}};
  const tick=n=>{
    slots+=n;
    while(n--){if(++live.rpg.timeSlot>=5){live.rpg.timeSlot=0;live.day++;}}
  };
  const note=text=>live.rpg.diary.push(text);
  const doIt=a=>campus.commit(core,campus.quote(live,a),tick,note);
  return {core,doIt,tick,note,slots:()=>slots,writes:()=>writes,save:()=>live,replace:s=>{live=s}};
}
assert.equal(campus.courses.length,6);
assert.equal(new Set(campus.courses.flatMap(c=>c.meetings.map(([w,s])=>w*5+s))).size,12,'classes do not overlap');
assert.deepEqual(campus.schedule(365).map(r=>r.courseId),['hillside','tides',null]);
assert.deepEqual(campus.schedule(366).map(r=>r.courseId),['household',null,'design']);
assert.ok(campus.schedule(371).every(r=>!r.courseId),'Sunday has no class');
assert.deepEqual(campus.schedule(372).map(r=>r.courseId),campus.schedule(365).map(r=>r.courseId));

const f=fixture(fresh()), before=JSON.stringify(f.save());
assert.equal(campus.status(f.save()).mode,'active');
assert.equal(campus.status(f.save()).recognized,48);
assert.equal(campus.status(f.save()).needs,2);
assert.equal(JSON.stringify(f.save()),before,'reading a legacy profile does not migrate it until an action');
const lecture={type:'attend',courseId:'hillside'};
const demo={type:'assessment',courseId:'hillside',answers:[0,1,2]};
const q=campus.quote(f.save(),lecture), other=campus.quote(f.save(),lecture);
assert.equal(q.ok,true);
assert.equal(campus.commit(f.core,q,f.tick,f.note).ok,true);
assert.equal(campus.commit(f.core,q,f.tick,f.note).ok,false,'no duplicate click');
assert.equal(campus.commit(f.core,other,f.tick,f.note).ok,false,'no stale parallel quote');
assert.equal(campus.quote(f.save(),demo).ok,false,'one attendance is not enough');
assert.equal(f.save().rpg.credits,48);
assert.equal(f.save().rpg.timeSlot,1);
assert.equal(f.save().rpg.hp,85);

f.replace(JSON.parse(JSON.stringify(f.save())));
const r=f.save(); r.day=368;r.rpg.timeSlot=1;
assert.equal(campus.status(r).records.hillside.meetings.length,1,'attendance carries across the 365→366 boundary');
assert.equal(f.doIt(lecture).ok,true);
assert.equal(campus.status(r).records.hillside.meetings.length,2);
assert.equal(r.rpg.credits,48);

r.day=369;r.rpg.timeSlot=0;
const fail=f.doIt({...demo,answers:[1,0,0]});
assert.equal(fail.ok,true);assert.equal(fail.added,0);
assert.equal(r.rpg.timeSlot,1);
assert.equal(campus.quote(r,demo).ok,false);
assert.match(campus.quote(r,demo).message,/明日以降/);

r.day=370;r.rpg.timeSlot=1;
const pass=f.doIt(demo);
assert.equal(pass.added,2);assert.equal(r.rpg.credits,50);
assert.equal(r.rpg.campus.records.hillside.score,3);
assert.equal(r.rpg.campus.records.hillside.passed,370);
assert.equal(campus.quote(r,demo).ok,false);
assert.equal(campus.status(r).canGraduate,false,'registrar closed Saturday');
r.day=372;r.rpg.timeSlot=0;
const graduate=f.doIt({type:'graduate'});
assert.equal(graduate.ok,true);
assert.equal(graduate.slots,0);
assert.equal(campus.status(r).mode,'graduated');
assert.equal(campus.status(r).graduatedOn,372);
assert.equal(r.rpg.timeSlot,0);
assert.equal(f.slots(),4);
assert.equal(r.walletYen,43210);
assert.equal(r.rpg.career,'student');
assert.equal(r.rpg.hp,59);
assert.equal(JSON.parse(JSON.stringify(r)).rpg.campus.graduatedOn,372);
assert.equal(campus.quote(r,lecture).ok,false);
assert.equal(campus.quote(r,{type:'graduate'}).ok,false);

const nightlife=fresh({timeSlot:3});
assert.equal(campus.quote(nightlife,lecture).ok,false);
const normalWork=fresh({career:'regular'});
assert.equal(campus.status(normalWork).mode,'former');assert.equal(campus.quote(normalWork,lecture).ok,false);
const expelled=fresh({expelledByCrime:true});
assert.equal(campus.status(expelled).mode,'blocked');assert.equal(campus.quote(expelled,lecture).ok,false);
const story=fresh();story.gameMode='story';
assert.equal(campus.status(story).mode,'story');
assert.equal(campus.quote(story,lecture).ok,false);
const future=fixture(fresh());future.core.canReplaceSave=()=>false;
assert.equal(future.doIt(lecture).ok,false);
assert.equal(future.save().rpg.campus,undefined);
const noHp=fresh({hp:4});
assert.equal(campus.quote(noHp,lecture).ok,false);
const prev=Math.random;
try{Math.random=()=>{throw Error('uses gameplay randomness');};assert.equal(campus.quote(fresh(),lecture).ok,true);}
finally{Math.random=prev;}
console.log('ONOMICHI_CAMPUS_OK six courses; old credits, two attendances, fail/retry/pass, 365→366, protected Story, no financial/career changes');
