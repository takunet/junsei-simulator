/* Pure deterministic regression (no DOM, assets, layout, clock or save). */
const assert=require('node:assert/strict');
require('../src/onomichi_calendar.js');
const {date,weather,forecast,event,monthStart,daysInMonth}=globalThis.__JUN_LIFE_CALENDAR;

const prev=[date(1),date(31),date(32),date(59),date(60),date(365),date(366),date(730),date(731)];
assert.deepEqual(prev.map(d=>[d.year,d.month,d.date,d.weekday]),[
  [1,1,1,'月'],[1,1,31,'水'],[1,2,1,'木'],[1,2,28,'水'],[1,3,1,'木'],
  [1,12,31,'月'],[2,1,1,'火'],[2,12,31,'火'],[3,1,1,'水']
]);
assert.equal(date(0).day,1);
assert.equal(date(NaN).day,1);
assert.equal(date(366).holiday,'年始');
assert.equal(date(367).holiday,null);
assert.deepEqual([date(1).season,date(91).season,date(182).season,date(274).season],['冬','春','夏','秋']);
assert.equal(date(1).seasonId,'winter');
assert.equal(forecast(12,-3).length,0);
assert.equal(forecast(12,50000).length,14);
for(let year=1;year<=9;year++) for(let month=1;month<=12;month++){
  const first=monthStart(year,month);
  assert.equal(date(first).year,year);
  assert.equal(date(first).month,month);
  assert.equal(date(first).date,1);
  assert.equal(date(first+daysInMonth[month-1]-1).date,daysInMonth[month-1]);
}
for(let d=1;d<=366;d++) assert.equal(date(d+1).weekdayIndex,(date(d).weekdayIndex+1)%7);

const kinds=new Set(), festivals=new Set(), wetByMonth=Array(12).fill(0);
const before=Array.from({length:730},(_,i)=>{
  const d=i+1, w=weather(d), m=date(d);
  kinds.add(w.id);
  if(event(d))festivals.add(event(d).id);
  if(w.wet>0)wetByMonth[m.month-1]++;
  return JSON.stringify(w);
});
for(let d=730;d>0;d--)assert.equal(JSON.stringify(weather(d)),before[d-1],'call order cannot change forecasts');
for(let d of [17,58,311,361,364,365,366,730,945]){
  const predicted=forecast(d,10);
  assert.equal(predicted[0].day,d);
  for(const [n,p] of predicted.entries()){
    assert.deepEqual(p.date,date(d+n));
    assert.deepEqual(p.weather,weather(d+n));
    assert.deepEqual(p.event,event(d+n));
  }
}
assert.deepEqual([...kinds].sort(),['clear','cloudy','drizzle','fog','rain','thunder']);
assert.ok(wetByMonth[5]+wetByMonth[6]>wetByMonth[11]+wetByMonth[0],'the game has a wetter early summer than winter');
assert.deepEqual([...festivals].sort(),['autumn-leaves','channel-fireworks','first-ferry','sakura','summer-lanterns','winter-hours']);
assert.equal(event(1).id,'first-ferry');
assert.equal(event(3).id,'first-ferry');
assert.equal(event(4),null);
assert.equal(event(366).id,'first-ferry');
assert.equal(event(95).id,'sakura');
assert.equal(event(95,'story'),null);
assert.ok(Object.isFrozen(weather(1)));
assert.ok(Object.isFrozen(event(1).slots));

const legacy=['晴れ','晴れ','雨','くもり','晴れ','くもり','晴れ','雨','晴れ','晴れ','くもり','晴れ','雨','くもり','晴れ'];
for(let d=1;d<=60;d++){
  const n=d-1;
  assert.equal(weather(d,'story').legacyLabel,legacy[(n+Math.floor(n/15)*4)%legacy.length]);
  assert.equal(date(d,'story').season,['春','夏','秋','冬'][Math.floor(n/15)%4]);
  assert.equal(date(d,'story').weekday,'月火水木金土日'[n%7]);
}
const random=Math.random,wall=Date.now;
try{
  Math.random=Date.now=()=>{throw new Error('ambient randomness or wall time');};
  assert.equal(forecast(890,7).length,7);
}finally{Math.random=random;Date.now=wall}

console.log('ONOMICHI_CALENDAR_OK 730 deterministic weather days, six conditions, six recurring scenes, 60 story days unaltered');
