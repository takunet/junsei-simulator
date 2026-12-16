/* Fixed 365-day in-game calendar. No wall clock, storage or gameplay RNG.
 * Seasonal tendencies are stylized, not a real-world forecast: compare the
 * JMA Fukuyama normals (wet early summer; dry winters, no permanent snow).
 * https://www.data.jma.go.jp/stats/etrn/view/nml_sfc_ym.php?block_no=47767&prec_no=67
 */
(() => {
  'use strict';

  const WEEK='月火水木金土日';
  const LENGTHS=Object.freeze([31,28,31,30,31,30,31,31,30,31,30,31]);
  const YEAR=365;
  const SEASONS=['春','夏','秋','冬'];
  const SEASON_KEYS=['spring','summer','autumn','winter'];
  const STORY_SKY=['晴れ','晴れ','雨','くもり','晴れ','くもり','晴れ','雨','晴れ','晴れ','くもり','晴れ','雨','くもり','晴れ'];
  const MODES=['clear','cloudy','drizzle','rain','thunder','fog'];
  const FORECAST={
    clear:   {label:'晴れ',legacyLabel:'晴れ',description:'対岸の輪郭がくっきり。水面に光が戻る。',wet:0,fog:0,cloud:.07,wind:.13},
    cloudy:  {label:'くもり',legacyLabel:'くもり',description:'雲が広がり、柔らかな光が坂を包む。',wet:0,fog:.06,cloud:.71,wind:.25},
    drizzle: {label:'小雨',legacyLabel:'雨',description:'細かな雨。石畳と船の手すりが少しずつ濡れる。',wet:.35,fog:.16,cloud:.87,wind:.34},
    rain:    {label:'大雨',legacyLabel:'雨',description:'雨脚が強い。軒下の音が水道まで響く。',wet:.83,fog:.25,cloud:.98,wind:.64},
    thunder: {label:'雷雨',legacyLabel:'雨',description:'雨雲に雷。港の灯りがにじんで見える。',wet:1,fog:.32,cloud:1,wind:.85},
    fog:     {label:'霧',legacyLabel:'くもり',description:'水道から白い霧。対岸が少しずつ遠ざかる。',wet:0,fog:.85,cloud:.58,wind:.08}
  };
  for (const id of MODES) FORECAST[id]=Object.freeze({...FORECAST[id],id});
  const STORY_WEATHER={
    '晴れ':FORECAST.clear,
    'くもり':FORECAST.cloudy,
    '雨':Object.freeze({...FORECAST.rain,label:'雨'})
  };

  // Relative weights, ordered like MODES. These tune game variety, not
  // frequencies taken from the meteorological observation table.
  const MONTH_SKY=[
    [61,25, 8, 3, 1, 2], [56,28, 9, 3, 1, 3], [53,27,11, 5, 1, 3],
    [54,25,12, 6, 1, 2], [55,23,12, 7, 1, 2], [31,32,23,10, 2, 2],
    [38,27,17,12, 4, 2], [56,22,10, 6, 5, 1], [49,24,13, 9, 3, 2],
    [57,24,11, 5, 1, 2], [60,23, 9, 4, 1, 3], [62,24, 8, 3, 1, 2]
  ];

  const STORIES=[
    {id:'first-ferry',title:'初渡しの朝',month:1,startDate:1,endDate:3,location:'窓辺から尾道水道',locId:'locHome',slots:[0,1],
      description:'年が明けた水道を、小さな船がいつも通り渡っていく。',scene:'朝いちばんの船が、冷えた水面に白い航跡を残した。',shelter:'かすむ対岸の手前で、船の灯りがゆっくり横切った。',accent:'#9dc8d8'},
    {id:'sakura',title:'花の坂道',month:4,startDate:1,endDate:10,location:'窓辺から坂の並木',locId:'locHome',slots:[0,1,2],
      description:'坂の並木が淡い色に変わる。窓辺から風の向きがよく見える。',scene:'窓を少し開けると、一枚の花びらが電線を越えてきた。',shelter:'雨に濡れた石段に、花びらが一枚ずつ貼りついていた。',accent:'#eeabc0'},
    {id:'summer-lanterns',title:'宵の灯籠',month:8,startDate:7,endDate:12,location:'窓辺から港の灯り',locId:'locHome',slots:[2,3],
      description:'夕涼みの時刻。港の手すりに、小さな夏の灯りが並ぶ。',scene:'港で一つずつ灯った明かりが、水面を細い線に分けていった。',shelter:'窓の雨粒を通すと、軒下の灯りがまるい輪ににじんだ。',accent:'#f2bd77'},
    {id:'autumn-leaves',title:'秋色の石段',month:11,startDate:12,endDate:20,location:'窓辺から坂の石段',locId:'locHome',slots:[0,1,2],
      description:'石段の角に赤や黄の落ち葉がたまり、いつもの坂が少し違って見える。',scene:'黄葉が風に巻かれ、石段を一段ずつのぼるように跳ねていった。',shelter:'霧の中、濡れた石段の黄葉だけが明るく残っていた。',accent:'#dba25a'},
    {id:'winter-hours',title:'冬の窓灯り',month:12,startDate:24,endDate:31,location:'窓辺から坂の家々',locId:'locHome',slots:[2,3,4],
      description:'日暮れが早い坂。家々にともる窓の色を数えてみる。',scene:'夕闇で窓の色だけが残った。古い硝子の向こうに湯気が見えた。',shelter:'曇った窓を拭くと、向こうの家の小さな灯りが戻った。',accent:'#edbe8c'}
  ].map(x=>Object.freeze({...x,slots:Object.freeze(x.slots)}));

  // Fictional game schedule, not the dates of the real-world festival.
  const FIREWORKS=Object.freeze({id:'channel-fireworks',title:'尾道水道の花火大会',month:7,
    location:'尾道駅前・海岸通り',locId:'locQuay',slots:Object.freeze([3]),
    description:'7月第2土曜の夜、向島の向こうに菊や柳の花火がひらく。大雨・雷雨・濃霧の場合は翌日に順延。',
    accent:'#efbf9a'});
  const FIREWORKS_POSTPONED=Object.freeze({...FIREWORKS,title:'尾道水道の花火大会（翌日に順延）',
    description:'悪天候のため、打ち上げは明日の夜21:00。明日も荒天なら今年は中止。'});
  const FIREWORKS_CANCELLED=Object.freeze({...FIREWORKS,title:'尾道水道の花火大会（中止）',
    description:'順延日も悪天候のため、今年の打ち上げは中止。'});

  const positiveDay=day=>Number.isSafeInteger(day) && day>0 ? Math.min(day,100000000) : 1;
  const hash=(n,salt)=>{
    let x=(n^salt)>>>0;
    x=Math.imul(x^(x>>>16),0x7feb352d);
    x=Math.imul(x^(x>>>15),0x846ca68b);
    return ((x^(x>>>16))>>>0)/4294967296;
  };

  function date(day=1, mode='free') {
    day=positiveDay(day);
    const zero=day-1;
    const year=1+Math.floor(zero/YEAR);
    const dayOfYear=zero%YEAR+1;
    let dayInMonth=dayOfYear, month=1;
    while (dayInMonth>LENGTHS[month-1]) dayInMonth-=LENGTHS[month++-1];
    const weekdayIndex=zero%7;
    const weekday=WEEK[weekdayIndex];
    const seasonIndex=mode==='story' ? Math.floor(zero/15)%4 : (Math.floor((month%12)/3)+3)%4;
    const holiday=mode!=='story' && month===1 && dayInMonth===1 ? '年始' : null;
    const shortLabel=month+'月'+dayInMonth+'日（'+weekday+'）';
    return {day,year,dayOfYear,month,date:dayInMonth,weekday,weekdayIndex,weekdayLabel:weekday+'曜日',
      season:SEASONS[seasonIndex],seasonId:SEASON_KEYS[seasonIndex],weekend:weekdayIndex>=5,holiday,shortLabel,
      label:mode==='story'?'DAY '+day+'（'+weekday+'）':year+'年目 '+shortLabel};
  }

  function weather(day=1, mode='free') {
    const d=positiveDay(day);
    if (mode==='story') {
      const n=d-1;
      return STORY_WEATHER[STORY_SKY[(n+Math.floor(n/15)*4)%STORY_SKY.length]];
    }
    const front=hash(Math.floor((d-1)/3)+1,0xb88541c7);
    const local=hash(d,0xa43173ad);
    // Several consecutive days can share a front. A second seeded sample
    // (independent of iteration order) sometimes breaks the local pattern.
    let roll=(hash(d,0x8bc16d63)<.57 ? front : local)*100;
    const weights=MONTH_SKY[date(d).month-1];
    for (let i=0;i<weights.length;i++) {
      roll-=weights[i];
      if (roll<0) return FORECAST[MODES[i]];
    }
    return FORECAST.fog;
  }

  function fireworks(day=1,mode='free') {
    if(mode==='story') return null;
    const d=date(day);
    if(d.month!==7||d.date<8||d.date>15)return null;
    const first=monthStart(d.year,7);
    const scheduled=first+(5-date(first).weekdayIndex+7)%7+7;
    const blocked=x=>['rain','thunder','fog'].includes(weather(x).id);
    if(d.day===scheduled) {
      return blocked(scheduled)?{status:'postponed',event:FIREWORKS_POSTPONED}:{status:'open',event:FIREWORKS};
    }
    if(d.day===scheduled+1&&blocked(scheduled)) {
      return blocked(d.day)?{status:'cancelled',event:FIREWORKS_CANCELLED}:{status:'open',event:FIREWORKS};
    }
    return null;
  }

  function event(day=1,mode='free') {
    if (mode==='story') return null;
    const d=date(day);
    return fireworks(day,mode)?.event || STORIES.find(x=>x.month===d.month && d.date>=x.startDate && d.date<=x.endDate) || null;
  }

  function forecast(day=1, count=4, mode='free') {
    const base=positiveDay(day);
    const size=Number.isSafeInteger(count)?Math.max(0,Math.min(14,count)):4;
    return Array.from({length:size},(_,offset)=>{
      const current=positiveDay(base+offset);
      return {day:current,date:date(current,mode),weather:weather(current,mode),event:event(current,mode)};
    });
  }

  function monthStart(year,month) {
    if (!Number.isSafeInteger(year)||!Number.isSafeInteger(month)||year<1||month<1||month>12) return null;
    const day=1+(year-1)*YEAR+LENGTHS.slice(0,month-1).reduce((sum,len)=>sum+len,0);
    return Number.isSafeInteger(day) ? positiveDay(day) : null;
  }

  globalThis.__JUN_LIFE_CALENDAR=Object.freeze({date,weather,event,fireworks,forecast,monthStart,daysInMonth:LENGTHS});
})();
