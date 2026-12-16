'use strict';
const assert=require('node:assert/strict');
require('../src/onomichi_calendar.js');
require('../src/onomichi_fireworks.js');

const calendar=globalThis.__JUN_LIFE_CALENDAR, fw=globalThis.__JUN_CHANNEL_FIREWORKS;
assert.equal(calendar.date(195).shortLabel,'7月14日（土）');
assert.equal(calendar.fireworks(195).status,'open');
assert.equal(calendar.event(195,'story'),null);
assert.equal(calendar.event(194),null);
assert.equal(calendar.event(196),null);
assert.equal(calendar.event(222).id,'summer-lanterns','window event stays intact');
const states={};
for(let y=1;y<=120;y++){
  const first=calendar.monthStart(y,7);
  const second=first+(5-calendar.date(first).weekdayIndex+7)%7+7;
  const planned=calendar.fireworks(second);
  assert.ok(planned, 'second Saturday is always on the calendar');
  assert.equal(calendar.date(second).weekdayIndex,5);
  for(const day of [second,second+1]){
    const s=calendar.fireworks(day);
    if(s){
      states[s.status]??=day;
      assert.equal(calendar.forecast(day,1)[0].event.title,s.event.title);
      assert.equal(calendar.event(day).id,'channel-fireworks');
      if(s.status==='open')assert.ok(!['rain','thunder','fog'].includes(calendar.weather(day).id));
    }else assert.equal(day,second+1);
  }
}
assert.deepEqual(Object.keys(states).sort(),['cancelled','open','postponed']);
assert.equal(calendar.fireworks(states.postponed+1).status,'open','subsequent clear Sunday moves the event');
assert.equal(calendar.fireworks(states.cancelled-1).status,'postponed','rain on both days cancels');
const shots=fw.show(195,.2);
assert.deepEqual(shots,fw.show(195,.2));
assert.notDeepEqual(shots,fw.show(196,.2));
assert.equal(shots.length,6);
assert.deepEqual([...new Set(shots.map(s=>s.kind))],['chrysanthemum','ring','peony','willow']);
assert.ok(shots.every((s,i)=>s.soundAt>s.time&&(!i||s.time>shots[i-1].time)));
const test={vx:100,vy:-30,d:.8,g:30,w:0};
assert.deepEqual(fw.point(test,0),[0,0]);
const [x1,y1]=fw.point(test,1),[x2,y2]=fw.point(test,2);
assert.ok(x2-x1<x1&&x2>x1,'positive drag decelerates horizontal embers');
assert.ok(y1<0&&y2>y1,'gravity turns an upward shot down');
const save={day:195,rpg:{timeSlot:3},settings:{sound:false}};
const core={mode:'free',getSave:()=>save};
assert.equal(fw.availability(core,calendar).ready,true);
assert.deepEqual(save,{day:195,rpg:{timeSlot:3},settings:{sound:false}});
save.rpg.timeSlot=2;assert.equal(fw.availability(core,calendar).ready,false);
core.mode='story';assert.equal(fw.availability(core,calendar),null);
console.log('CHANNEL_FIREWORKS_MODEL_OK',states);
