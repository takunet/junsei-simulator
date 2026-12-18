/* Onomichi free-life campus. No tuition, scenario endings, job changes
 * or random grade rolls. Studies use the existing five-slot life clock.
 */
(() => {
  'use strict';
  const DEGREE=50;
  const WEEK='月火水木金土日';
  const HOURS=['09:00','13:00','17:00'];
  const LESSON_HP=10, ASSESS_HP=8;
  const ENROLLMENT={
    active:'在学中', graduated:'卒業済み', former:'在籍なし', blocked:'懲戒除籍', story:'ストーリー側の大学'
  };
  const courses=Object.freeze([
    {
      id:'hillside',title:'坂のまち地誌',room:'歴史資料室',meetings:[[0,0],[3,1]],credits:2,
      notes:['地誌は土地の形と暮らしを合わせて見る。上り坂では同じ距離でも移動時間が長くなりやすい。',
        '地図の縮尺が1:1,000なら、地図の1cmは現地の10m。比較するときは測定の始点と終点をそろえる。'],
      questions:[
        ['坂道を比較するときに補っておきたい情報は？',['歩く向きと高低差','標識の色だけ','日付を消した写真'],0],
        ['1:1,000の地図で3cm。実際は何m？',['3m','30m','300m'],1],
        ['二つの歩行経路を比較する前に、そろえる条件は？',['建物の色','測定者の靴の色','出発点と到着点'],2]
      ]
    },
    {
      id:'household',title:'暮らしの家計学',room:'演習室B',meetings:[[1,0],[4,1]],credits:2,
      notes:['月や週で繰り返す支出は、支払日と金額を先に見ると残る予算が分かる。',
        '財布と積立は別の残高。出ていくお金は引き、入ってくるお金は足して計算する。'],
      questions:[
        ['毎週の決まった支出を忘れない準備は？',['支払日と金額を控える','毎週の金額をばらばらに書く','支払日をすべて消す'],0],
        ['財布2,000円から600円払った。残りは？',['2,600円','1,400円','600円'],1],
        ['積立から財布へ移したとき、二つを合わせた額は？',['必ず増える','必ず半分になる','手数料がなければ同じ'],2]
      ]
    },
    {
      id:'tides',title:'尾道水道と船の往来',room:'港湾実習室',meetings:[[0,1],[2,2]],credits:2,
      notes:['潮位は水面の高さ、潮流は水の流れ。水面が高いからといって、いつも強く流れているわけではない。',
        '船の記録では観察した日時、場所、進む向きを分ける。'],
      questions:[
        ['「潮位」が表すものは？',['船の速さ','水面の高さ','風の方角'],1],
        ['写真と観察記録をつき合わせる手がかりは？',['日時・場所・進行方向','ファイル名の長さ','写っている色の数だけ'],0],
        ['水面が高いときの潮流は？',['常に強い','必ず止まる','高さだけでは決まらない'],2]
      ]
    },
    {
      id:'design',title:'案内のデザイン',room:'制作室',meetings:[[1,2],[5,0]],credits:2,
      notes:['案内は色の違いだけに頼らず、文字や形でも意味を伝える。初めて来る人が入口から読める順序を試す。',
        '案内に必要なのは次の操作を選ぶ情報。重要な文字は背景との明暗差を確保する。'],
      questions:[
        ['色を区別しにくい人にも案内する方法は？',['形と文字を併用する','似た色だけを増やす','文字をすべて隠す'],0],
        ['読みやすい文字を作る基本は？',['背景と文字を同じ明るさに','背景との明暗差をとる','文章をできるだけ小さくする'],1],
        ['通路の案内を試すとき、どこから見る？',['図面の裏側','案内の上からだけ','実際に人が入ってくる側'],2]
      ]
    },
    {
      id:'logistics',title:'商店街の流通',room:'流通実習室',meetings:[[2,0],[4,2]],credits:2,
      notes:['日持ちしない商品は期限の近い品から確かめる。必要数を数え、足りない数だけ発注する。',
        '在庫は当初の数に入荷を足し、売れた数や処分した数を引く。'],
      questions:[
        ['期限のある在庫を確かめる順番は？',['期限の近い品から','大きい品から','棚の色が濃い順'],0],
        ['在庫10、入荷4、販売3。残りはいくつ？',['7','11','17'],1],
        ['必要数12に対して在庫9。過不足なしにする発注数は？',['12','9','3'],2]
      ]
    },
    {
      id:'archive',title:'まちの記録法ゼミ',room:'図書閲覧室',meetings:[[3,0],[5,1]],credits:2,
      notes:['その場で見たことと、あとから考えた推測を分けて書く。',
        '資料には入手先や日付を添える。異なる資料で記述が違ったら、発行時期や目的を比べる。'],
      questions:[
        ['「赤い船が西へ進んだ」を自分で見た。これは？',['観察記録','未確認の推測','発行元不明の引用'],0],
        ['資料を再確認しやすくする記載は？',['自分の感想のみ','入手先と日付','書体の大きさだけ'],1],
        ['資料の記述が違うときの確認は？',['いつも短い方を採用','違う箇所を消す','それぞれの発行時期と目的を比べる'],2]
      ]
    }
  ].map(c=>Object.freeze({...c,meetings:Object.freeze(c.meetings.map(Object.freeze)),
    notes:Object.freeze(c.notes),questions:Object.freeze(c.questions.map(([q,a,i])=>Object.freeze([q,Object.freeze(a),i])))})));
  const byId=new Map(courses.map(c=>[c.id,c]));
  const weekGrid=Array.from({length:7},(_,weekday)=>HOURS.map((_,slot)=>
    courses.find(c=>c.meetings.some(([wd,ts])=>wd===weekday&&ts===slot)) || null));
  const tokens=new WeakMap();
  const number=(x,f=0,max=100000000)=>Number.isSafeInteger(x) && x>=0 ? Math.min(x,max) : f;
  const currentDay=s=>Math.max(1,number(s?.day,1));
  const slotOf=s=>number(s?.rpg?.timeSlot,0,4);
  const stamp=(day,slot)=>(day-1)*5+slot;
  const weekDay=day=>(Math.max(1,number(day,1))-1)%7;

  function schedule(day=1) {
    const weekday=weekDay(day);
    return HOURS.map((time,slot)=>{
      const course=weekGrid[weekday][slot];
      return {day,weekday,slot,time,courseId:course?.id||null,title:course?.title||null,room:course?.room||null};
    });
  }
  const classAt=(day,slot,id)=>weekGrid[weekDay(day)][slot]?.id===id;
  const historyDay=(n,last)=>Number.isSafeInteger(n)&&n>0&&n<=last?n:0;
  const physicalDay=(n)=>Math.floor(n/5)+1;

  function read(s) {
    if(s?.gameMode!=='free')return {recognized:0,earned:0,credits:0,records:{},lastAction:-1,graduatedOn:0};
    const r=s.rpg || {}, d=currentDay(s), todayStamp=stamp(d,slotOf(s));
    const raw=r.campus?.v===1 ? r.campus : null;
    const records={};
    let earned=0;
    for(const course of courses){
      const old=raw?.records?.[course.id];
      if(!old || typeof old!=='object')continue;
      const meetings=(Array.isArray(old.meetings)?old.meetings.slice(0,24):[]).filter(n=>
        Number.isSafeInteger(n) && n>=0 && n<=todayStamp && classAt(physicalDay(n),n%5,course.id));
      const unique=[...new Set(meetings)].sort((a,b)=>a-b).slice(0,2);
      const attempts=number(old.attempts,0,1000);
      const lastTry=attempts ? historyDay(old.lastTry,d) : 0;
      const score=attempts ? number(old.score,0,3) : 0;
      let passed=historyDay(old.passed,d);
      if(!lastTry || passed!==lastTry || score<2 || unique.length<2 || passed<physicalDay(unique.at(-1)))passed=0;
      if(passed)earned+=course.credits;
      if(unique.length || attempts)records[course.id]={meetings:unique,attempts,lastTry,score,passed};
    }
    const existing=number(r.credits,38,10000);
    const recognized=Math.max(number(raw?.recognized,0,10000),existing-earned);
    const credits=recognized+earned;
    const graduatedOn=credits>=DEGREE?historyDay(raw?.graduatedOn,d):0;
    const lastAction=Number.isSafeInteger(raw?.lastAction)&&raw.lastAction>=0&&raw.lastAction<=todayStamp ? raw.lastAction : -1;
    return {recognized,earned,credits,records,lastAction,graduatedOn};
  }

  function status(s) {
    const data=read(s);
    const day=currentDay(s),slot=slotOf(s);
    const mode=s?.gameMode!=='free'?'story':data.graduatedOn?'graduated':s.rpg?.expelledByCrime?'blocked'
      :s.rpg?.career==='student'?'active':'former';
    const office=slot<=2 && weekDay(day)!==6;
    return {...data,day,slot,timetable:schedule(day),regLabel:ENROLLMENT[mode],mode,office,target:DEGREE,
      needs:Math.max(0,DEGREE-data.credits),
      canGraduate:mode==='active'&&data.credits>=DEGREE&&slot<=1&&weekDay(day)<5};
  }
  const canVisit=s=>status(s).office;
  const label=s=>{
    const c=status(s);
    return c.mode==='active' ? (c.office ? '在学・'+c.credits+'単位' : '閉講・時間割のみ') : c.regLabel;
  };

  function assessEligibility(c,course,hp) {
    const r=c.records[course.id];
    if(!r || r.meetings.length<2)return '講義の出席が2回必要です。';
    if(r.passed)return 'この科目は修了済みです。';
    if(r.lastTry===c.day)return '同じ科目の課題は明日以降に再提出できます。';
    if(hp<ASSESS_HP)return '提出にはHPが '+ASSESS_HP+' 必要です。';
    return '';
  }
  function fingerprint(s) {
    const c=status(s);
    return JSON.stringify([s.gameMode,s.rpg.career,!!s.rpg.expelledByCrime,s.rpg.hp,c.day,c.slot,c.credits,c.records,c.lastAction,c.graduatedOn]);
  }
  const deny=message=>Object.freeze({ok:false,message});

  function quote(s,action={}) {
    if(!s?.rpg || !action)return deny('大学の情報を確認できません。');
    const c=status(s);
    if(c.mode!=='active')return deny('この操作は在学生のみ利用できます。');
    const type=action.type;
    const today=stamp(c.day,c.slot);
    const hp=number(s.rpg.hp);
    if(type==='graduate') {
      if(!c.canGraduate)return deny(c.credits<DEGREE?'卒業には50単位が必要です。':'教務窓口は平日の朝・昼に開きます。');
      const q=Object.freeze({ok:true,type,hpCost:0,slots:0});
      tokens.set(q,{save:s,stamp:fingerprint(s)});
      return q;
    }
    if(!c.office)return deny('いまは閉講時間です。朝・昼・夕方の開講時刻に来てください。');
    if(c.lastAction>=today)return deny('この時間帯の大学行動は済んでいます。');
    const course=byId.get(action.courseId);
    if(!course)return deny('履修する科目が見つかりません。');
    const record=c.records[course.id];
    if(type==='attend') {
      if(!classAt(c.day,c.slot,course.id))return deny('この時間の講義ではありません。');
      if(record?.passed)return deny('この科目は修了済みです。');
      if(record?.meetings.length>=2)return deny('出席は満たしています。課題を提出してください。');
      if(hp<LESSON_HP)return deny('出席にはHPが '+LESSON_HP+' 必要です。');
      const q=Object.freeze({ok:true,type,courseId:course.id,hpCost:LESSON_HP,slots:1});
      tokens.set(q,{save:s,stamp:fingerprint(s)});
      return q;
    }
    if(type==='assessment'){
      const why=assessEligibility(c,course,hp);
      if(why)return deny(why);
      const answers=action.answers;
      if(!Array.isArray(answers)||answers.length!==course.questions.length ||
        answers.some((n,i)=>!Number.isInteger(n)||n<0||n>=course.questions[i][1].length))return deny('すべての設問に答えてください。');
      const score=answers.reduce((n,x,i)=>n+Number(x===course.questions[i][2]),0);
      const q=Object.freeze({ok:true,type,courseId:course.id,score,pass:score>=2,hpCost:ASSESS_HP,slots:1});
      tokens.set(q,{save:s,stamp:fingerprint(s)});
      return q;
    }
    return deny('大学行動を選んでください。');
  }

  function commit(core,q,advance,diary) {
    const token=q&&tokens.get(q);
    if(!token)return deny('その操作はすでに実行済みか無効です。');
    tokens.delete(q);
    if(core?.mode!=='free'||core.canReplaceSave?.()===false)return deny('この状態では大学の記録を変更できません。');
    const s=core.getSave();
    if(s!==token.save||fingerprint(s)!==token.stamp)return deny('日時・体力・就学状況が変わりました。内容を確認し直してください。');
    if(q.slots && typeof advance!=='function')return deny('生活時計を利用できません。');
    const c=status(s);
    if(c.mode!=='active')return deny('この操作は在学生のみ利用できます。');
    const next={v:1,recognized:c.recognized,records:c.records,lastAction:c.lastAction,graduatedOn:0};
    let added=0, message='';
    if(q.type==='graduate'){
      next.graduatedOn=c.day;
      message='卒業が認定された。自由生活はそのまま続きます。仕事・給与・財布は変わりません。';
    }else{
      const course=byId.get(q.courseId);
      const row=next.records[q.courseId] || {meetings:[],attempts:0,lastTry:0,score:0,passed:0};
      next.records[q.courseId]=row;
      next.lastAction=stamp(c.day,c.slot);
      s.rpg.hp=Math.max(0,s.rpg.hp-q.hpCost);
      if(q.type==='attend'){
        row.meetings.push(next.lastAction);
        message=course.title+'に出席（'+row.meetings.length+'/2回）。';
      }else{
        row.attempts=Math.min(1000,row.attempts+1);row.lastTry=c.day;row.score=q.score;
        if(q.pass){row.passed=c.day;added=course.credits;}
        message=course.title+'の課題 '+q.score+'/3問。'+(q.pass ? added+'単位を取得。' : '不合格。明日から再提出できます。');
      }
    }
    s.rpg.campus=next;
    s.rpg.credits=c.credits+added;
    diary?.('大学｜'+message);
    if(q.slots)advance(q.slots);
    core.persist?.(false);
    return {ok:true,message,slots:q.slots,added};
  }

  function node(tag,cls,text) {
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text!==undefined)n.textContent=text;
    return n;
  }
  function btn(id,text,fn,tone='dark') {
    const b=node('button','mg-btn '+tone,text);
    b.id=id;b.type='button';
    b.onclick=event=>{if(b.isConnected&&!b.disabled)fn(event);};
    return b;
  }
  const dayText=day=>window.__JUN_LIFE_CALENDAR?.date(day,'free')?.label || ('DAY '+day+'（'+WEEK[weekDay(day)]+'）');

  // Original, compressed 3D perspective scene inspired by the public campus
  // map, not a scan, an official map, or a claim about actual bike gradients.
  // Existing campus timetable/attendance and save keep their own authority.
  const RIDE_LENGTH=82, climbClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const routeHeight=s=>s*.061+1.07*Math.sin(s*.0625);
  const routeX=s=>3.25*Math.sin(s*.09)+1.08*Math.sin(s*.17);
  const routeGrade=s=>(routeHeight(s+.5)-routeHeight(s-.5));
  function stepClimb(ride,dt,pedal,brake){
    const h=climbClamp(dt,0,.05);
    const force=brake ? -9 : (pedal?3.9:0)-.43-routeGrade(ride.s)*15-.61*ride.speed;
    ride.speed=climbClamp(ride.speed+h*force,0,5.5);
    ride.s=Math.min(RIDE_LENGTH,ride.s+ride.speed*h);
    if(ride.s===RIDE_LENGTH)ride.speed=0;
  }
  function drawCommute(canvas,phase,ride,t){
    const c=canvas.getContext('2d');if(!c)return;
    const w=canvas.width,h=canvas.height, m=w/2;
    const poly=(fill,...pts)=>{c.fillStyle=fill;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
    const box=(fill,x,y,a,b)=>{c.fillStyle=fill;c.fillRect(x,y,a,b);};
    const caption=(value,x,y,font,fill)=>{c.fillStyle=fill;c.font=font;c.textAlign='center';c.fillText(value,x,y);};
    const background=c.createLinearGradient(0,0,0,h);
    background.addColorStop(0,'#8cc0cb');background.addColorStop(.58,'#e2e5c5');background.addColorStop(1,'#a3a373');
    box(background,0,0,w,h);
    if(phase==='room'){
      const wall=c.createLinearGradient(0,0,w,h);wall.addColorStop(0,'#ede3d1');wall.addColorStop(.58,'#f8e3c6');wall.addColorStop(1,'#c5b49c');
      poly(wall,[0,h*.1],[w,h*.1],[w,h],[0,h]);
      const wood=c.createLinearGradient(0,h*.69,0,h);wood.addColorStop(0,'#b2a28b');wood.addColorStop(1,'#d4b791');
      poly(wood,[0,h*.68],[w,h*.68],[w,h],[0,h]);
      for(let i=0;i<15;i++)poly('#a49483',[w*(i-3)*.105,h],[w*(i-3)*.105+1,h],[m+(i-7)*w*.031,h*.685]);
      poly('#fff6e5',[0,0],[w,0],[w,h*.17],[0,h*.17]);
      poly('#dcd9ca',[0,h*.17],[w,h*.17],[w,h*.20],[0,h*.20]);
      for(const x of [.15,.68]){
        poly('#d3cac0',[w*x,h*.065],[w*(x+.21),h*.065],[w*(x+.24),h*.037],[w*(x-.015),h*.037]);
        poly('#fff9dd',[w*x,h*.07],[w*(x+.21),h*.07],[w*(x+.24),h*.046],[w*(x-.015),h*.046]);
      }
      poly('#8eadad',[0,h*.24],[w*.19,h*.31],[w*.19,h*.57],[0,h*.62]);
      poly('#d3e7df',[0,h*.24],[w*.19,h*.31],[w*.19,h*.38],[0,h*.33]);
      poly('#759575',[0,h*.50],[w*.057,h*.42],[w*.19,h*.52],[w*.19,h*.57],[0,h*.62]);
      poly('rgba(255,239,192,.24)',[0,h*.61],[w*.17,h*.55],[w*.68,h*.91],[w*.42,h]);
      for(let i=1;i<4;i++)poly('#dad6c3',[w*.047*i,h*(.24+.018*i)],[w*.047*i+4,h*(.24+.018*i)],[w*.047*i+4,h*(.62-.013*i)],[w*.047*i,h*(.62-.013*i)]);
      const chalk=c.createLinearGradient(m,0,m,h*.65);chalk.addColorStop(0,'#376360');chalk.addColorStop(1,'#234443');
      box('#886b52',w*.24,h*.26,w*.52,h*.23);
      box(chalk,w*.25,h*.275,w*.50,h*.20);
      caption('E棟  /  講義室',m,h*.368,'600 '+w*.031+'px system-ui','#ffeacd');
      caption('時間割を確認',m,h*.429,'400 '+w*.017+'px system-ui','#d2dccc');
      box('#d0bc98',w*.25,h*.474,w*.50,h*.013);
      box('#f4ead4',w*.56,h*.473,w*.033,h*.003);
      box('#d1bd8e',w*.425,h*.56,w*.15,h*.122);
      box('#8e7058',w*.435,h*.58,w*.13,h*.09);
      // Rows of desks: perspective, seat backs and metal supports.
      for(const [row,y] of [[0,.69],[1,.78],[2,.90]]){
        const desk=w*(.089+row*.028),spread=w*(.145+row*.037);
        for(let j=-2;j<=2;j++){
          const x=m+j*spread,Y=h*y;
          poly('rgba(74,70,57,.20)',[x-desk*.55,Y+24],[x+desk*.58,Y+24],[x+desk*.71,Y+32],[x-desk*.35,Y+32]);
          box('#555d57',x-desk*.38,Y+5,3,20);box('#555d57',x+desk*.36,Y+5,3,20);
          poly('#bd9473',[x-desk*.5,Y+7],[x+desk*.5,Y+7],[x+desk*.40,Y-6],[x-desk*.4,Y-6]);
          box('#e2c4a1',x-desk*.50,Y+6,desk,3);
          box('#88694c',x-desk*.50,Y+9,desk,4);
          box('#755b48',x-desk*.26,Y+14,desk*.52,10);
          box('#aa805c',x-desk*.26,Y+13,desk*.52,3);
        }
      }
      return;
    }
    // The grade term moves the true horizon, so distant rail and trees follow
    // the same bends and slope as the road and follow on approaching.
    const s=ride.s, horizon=h*.43, focal=w*.91, x0=routeX(s), y0=routeHeight(s)+1.77;
    const heading=(routeX(s+4)-x0)/4;
    const view=(z,x=0,up=0)=>{
      const d=Math.max(1,z-s), k=focal/(d+1);
      return [m+k*(routeX(z)-x0-heading*(z-s)+x),horizon-k*(routeHeight(z)+up-y0),k];
    };
    const sceneryShift=Math.sin(s*.025)*w*.11;
    poly('#aac4a2',[0,h*.56],[0,h*.36],[w*.17+sceneryShift,h*.26],[w*.29+sceneryShift,h*.19],
      [w*.45+sceneryShift,h*.34],[w*.7+sceneryShift,h*.22],[w,h*.37],[w,h]);
    poly('#7d9876',[0,h*.54],[0,h*.42],[w*.16+sceneryShift,h*.33],[w*.36+sceneryShift,h*.47],
      [w*.70+sceneryShift,h*.29],[w*.86+sceneryShift,h*.32],[w,h*.39],[w,h]);
    const urban=s<26;
    box(urban?'#8e9369':'#758764',0,h*.51,w,h*.49);
    const sample=2.5, start=Math.floor(s/sample)*sample+sample;
    function gate(z){
      const [x,y,k]=view(z,0,0);
      const scale=Math.min(k,w/13);
      // Building, slim entrance columns and offset name plate. The opening
      // remains visibly unobstructed rather than a wall across the road.
      box('#d4c5aa',x-2.95*scale,y-3.73*scale,8.84*scale,3.55*scale);
      box('#e5d9c1',x-3.03*scale,y-3.8*scale,9.02*scale,.22*scale);
      box('#b2ac98',x-2.95*scale,y-2.26*scale,8.84*scale,.14*scale);
      for(let row=0;row<2;row++)for(let i=0;i<6;i++){
        const U=x+(-2.65+i*1.31)*scale,V=y-(1.67+row*1.48)*scale;
        box('#547779',U,V,.84*scale,.73*scale);
        box('#9caa9f',U+.39*scale,V,.046*scale,.73*scale);
        poly('#769494',[U,V],[U+.74*scale,V],[U,V+.51*scale]);
      }
      box('#547371',x-1*scale,y-1.47*scale,2.14*scale,1.34*scale);
      box('#abbeb0',x+.03*scale,y-1.47*scale,.075*scale,1.34*scale);
      box('#e2d8c1',x-1.2*scale,y-1.71*scale,2.51*scale,.25*scale);
      caption('E 棟',x+.06*scale,y-1.79*scale,'bold '+Math.max(2,scale*.33)+'px system-ui','#374540');
      for(const side of [-1,1]){
        const a=x+side*4.35*scale;
        box('#6e766a',a+.63*scale,y-2.7*scale,.19*scale,2.62*scale);
        box('#b9b6a5',a,y-2.68*scale,.64*scale,2.62*scale);
        box('#e1d9bb',a-.03*scale,y-2.72*scale,.88*scale,.16*scale);
      }
      box('#4a574b',x-6.18*scale,y-1.08*scale,5.38*scale,1.05*scale);
      box('#d6ceb0',x-6.01*scale,y-.88*scale,5.04*scale,.49*scale);
      caption('尾道市立大学',x-3.49*scale,y-.52*scale,'bold '+Math.max(2,scale*.39)+'px system-ui','#314239');
    }
    for(let z=start+60;z>=start;z-=sample){
      const d=z-s; if(d<2)continue;
      const a=view(z,-2.28),b=view(z,2.28),cc=view(z+sample,2.28),dd=view(z+sample,-2.28);
      const stripe=Math.round(z/sample)%2;
      poly(stripe?'#4c5550':'#4e5752',a,b,cc,dd);
      for(const side of [-1,1]){
        poly('#aaa885',view(z,side*2.27),view(z,side*2.53),view(z+sample,side*2.53),view(z+sample,side*2.27));
        poly('#ddd9bc',view(z,side*1.98),view(z,side*2.025),view(z+sample,side*2.025),view(z+sample,side*1.98));
        const [x,y,k]=view(z,side*(3.12+stripe*.59));
        if(z<25){
          const wid=k*(1.8+stripe*.8),high=k*(2.4+stripe*.44),xx=x-wid*.5;
          box(side>0?'#dbc6a2':'#e2dbc3',xx,y-high,wid,high);
          poly('#5b5b51',[xx-wid*.13,y-high],[xx+wid*.31,y-high-k*.70],[xx+wid*1.07,y-high-k*.09],[xx+wid*1.08,y-high]);
          box('#4e6867',xx+wid*.14,y-high*.81,wid*.24,high*.27);
          box('#7c7260',xx+wid*.57,y-high*.36,wid*.25,high*.36);
        }else if(z<87){
          const tall=2.25+((Math.round(z)*17)%13)*.16;
          const sway=(z%7-3)*.09;
          const tree=c.createLinearGradient(x-k,0,x+k,0);
          tree.addColorStop(0,side>0?'#637f55':'#49694a');tree.addColorStop(.54,'#415e45');tree.addColorStop(1,'#305342');
          box('#74694d',x-k*.055,y-tall*k*.68,k*.11,tall*k*.68);
          for(const [layer,tip,width] of [[.58,1,.49],[.39,.84,.68],[.31,.67,.88]]){
            const py=y-layer*tall*k;
            poly(tree,[x+k*sway,y-tip*tall*k],[x+k*width*.91,py+k*.08],[x+k*.43*width,py+k*.14],[x-k*width,py],[x-k*width*.54,py-k*.18]);
            poly('rgba(172,190,131,.15)',[x+k*sway,y-tip*tall*k],[x+k*.10,py],[x-k*width,py],[x-k*width*.51,py-k*.34]);
          }
          if(side===1 && z<79){
            const post=view(z,side*2.54,.57), base=view(z,side*2.54), next=view(z+sample,side*2.54,.57);
            box('#e2e4ce',post[0]-k*.027,post[1],k*.054,base[1]-post[1]);
            poly('#c7cdba',post,[post[0],post[1]+k*.11],[next[0],next[1]+next[2]*.11],next);
          }
        }
      }
      if(stripe)poly('#a89166',view(z,-.022),view(z,.022),view(z+sample*.55,.022),view(z+sample*.55,-.022));
    }
    if(phase==='gate'||phase==='arrived'||s>49)gate(Math.max(s+6,RIDE_LENGTH+4));
    if(phase==='ride'){
      const bob=Math.sin(t*8)*Math.min(ride.speed*.21,1)*h*.015, cy=h*.94+bob, gap=w*.24;
      const bar=c.createLinearGradient(0,cy-7,0,cy+7);bar.addColorStop(0,'#e4e6d3');bar.addColorStop(.55,'#7e908d');bar.addColorStop(1,'#485962');
      c.strokeStyle=bar;c.lineCap='round';c.lineWidth=Math.max(5,w*.017);c.beginPath();
      c.moveTo(m-gap,cy-13);c.quadraticCurveTo(m-gap*.83,cy+13,m-gap*.29,cy+2);c.lineTo(m+gap*.29,cy+2);c.quadraticCurveTo(m+gap*.83,cy+13,m+gap,cy-13);c.stroke();
      for(const side of [-1,1]){
        const x=m+side*gap;
        c.strokeStyle='#344144';c.lineWidth=w*.027;c.beginPath();
        c.moveTo(x,cy-14);c.lineTo(x+side*w*.053,cy-24);c.stroke();
      }
      box('#3c4c51',m-w*.027,cy+2,w*.054,h*.08);
      box('#74888b',m-w*.018,cy+2,w*.036,h*.08);
      c.fillStyle='#b8aa77';c.beginPath();c.arc(m+w*.096,cy-6,w*.016,0,Math.PI*2);c.fill();
    }
  }

  function campusCommute(shell, backToAcademic) {
    const card=node('section','om-pocket-card');
    const title=node('h3','','久山田の坂を上る'); title.id='campusCommuteTitle';title.tabIndex=-1;
    const desc=node('p','','住宅地から山林を抜けて正門へ。地形を参考にしたゲーム内の短い通学コースです。');
    const statusLine=node('p','','');
    statusLine.setAttribute('role','status');
    const canvas=node('canvas','');
    canvas.width=648;canvas.height=330;canvas.style.cssText='display:block;width:100%;height:auto;max-width:680px;border-radius:.45rem;margin:.5rem auto;border:1px solid #667d79';
    canvas.setAttribute('aria-label','久山田の坂道を自転車で進む視点');
    const progress=node('progress','');
    progress.max=RIDE_LENGTH;progress.value=0;progress.setAttribute('aria-label','正門までの進み具合');
    progress.style.cssText='display:block;width:100%;max-width:680px;margin:.45rem auto;accent-color:#60c6b0';
    const controls=node('div','');controls.style.cssText='display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center';
    const ride={s:0,speed:0};let phase='ride',pedal=false,brake=false,raf=0,last=0;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const setPedal=on=>{pedal=on;go.setAttribute('aria-pressed',String(on));};
    function stop(){
      setPedal(false);brake=false;ride.speed=0;
      if(raf)cancelAnimationFrame(raf);
      raf=0;last=0;
    }
    const go=btn('campusPedalBtn','ペダルをこぐ',()=>{setPedal(!pedal);kick();},'cyan');
    go.setAttribute('aria-pressed','false');
    const brakeBtn=btn('campusBrakeBtn','ブレーキ',()=>{setPedal(false);brake=true;kick();});
    const park=btn('campusCommuteParkBtn','降りて駐輪する',()=>{phase='gate';pausePaint();},'cyan');
    const onward=btn('campusEnterRoomBtn','E棟の講義室へ',()=>{phase='room';pausePaint();},'cyan');
    const upNext=btn('campusCommuteScheduleBtn','時間割・出席へ',()=>{stop();backToAcademic();},'cyan');
    const exit=btn('campusExitRideBtn','大学の窓口に戻る',()=>{stop();backToAcademic();});
    for(const control of [go,brakeBtn,park,onward,upNext,exit])control.style.minHeight='44px';
    const stageNames={ride:'久山田の坂を上る',arrived:'尾道市立大学 ｜ 駐輪場',gate:'尾道市立大学 ｜ 正門',room:'尾道市立大学 ｜ E棟 講義室'};
    function pausePaint(){
      stop();title.textContent=stageNames[phase];
      desc.textContent=phase==='arrived'?'坂を上りきりました。正門脇の駐輪場に自転車を停めます。':phase==='gate'?'正門脇の駐輪場に停車しました。E棟に入れます。':phase==='room'?'窓側から教壇が見えます。現行の時間割に合う講義に出席できます。':'住宅地から山林を抜けて正門へ。地形を参考にしたゲーム内の短い通学コースです。';
      statusLine.textContent=phase==='arrived'?'正門前に着きました。':phase==='gate'?'自転車を駐輪しました。':phase==='room'?'講義室に到着しました。':'「ペダルをこぐ」を押すと走り出します。';
      canvas.setAttribute('aria-label',stageNames[phase]);
      progress.hidden=phase!=='ride';progress.style.display=phase==='ride'?'block':'none';
      controls.replaceChildren(...(phase==='ride'?[go,brakeBtn,exit]:phase==='arrived'?[park,exit]:phase==='gate'?[onward,exit]:[upNext,exit]));
      drawCommute(canvas,phase,ride,0);
      if(phase!=='ride')title.focus();
    }
    function frame(now){
      raf=0;
      if(!card.isConnected||document.visibilityState==='hidden'){stop();return;}
      // Integrate at most 0.25 s of slow frames in stable 50 ms steps.
      // Avoid freezing at a crawl on mobile or jumping after a tab sleep.
      let dt=last?climbClamp((now-last)*.001,0,.25):0;last=now;
      while(dt>1e-6){const step=Math.min(dt,.05);dt-=step;stepClimb(ride,step,pedal,brake);}
      const old=Math.trunc(progress.value), next=Math.trunc(ride.s);
      if(old!==next)progress.value=next;
      if(!motion.matches || old!==next)drawCommute(canvas,phase,ride,motion.matches?0:now*.001);
      if(ride.s>=RIDE_LENGTH){phase='arrived';pausePaint();return;}
      if(pedal || ride.speed>.02)raf=requestAnimationFrame(frame);
      else {brake=false;last=0;statusLine.textContent='停車中。ペダルで再開できます。';}
    }
    function kick(){
      if(phase!=='ride')return;
      if(pedal){brake=false; statusLine.textContent='自転車で通学中。ブレーキで止まれます。';}
      if(!raf)raf=requestAnimationFrame(frame);
    }
    card.append(title,desc,canvas,progress,controls,statusLine);
    shell.append(card);
    pausePaint();
    return stop;
  }

  const LECTURE_ENTER=2300, LECTURE_WRITE=4700, LECTURE_END=8200;
  function drawLecture(canvas,t,course,seat,reduce){
    const c=canvas.getContext('2d');if(!c)return;
    const w=canvas.width,h=canvas.height;
    c.save();
    if(seat){c.scale(1.09,1.04);c.translate(seat==='window'?-w*.011:-w*.066,-h*.011);}
    drawCommute(canvas,'room',{s:0,speed:0},0);
    if(seat){
      c.fillStyle=seat==='window'?'#486663':'#5b615a';
      c.fillRect(seat==='window'?0:w*.78,h*.94,w*.22,h*.06);
      c.fillStyle='#f0dfa7';c.fillRect(seat==='window'?w*.09:w*.89,h*.965,w*.026,2);
    }
    if(t<0){c.restore();return;}
    c.fillStyle='#335855';c.fillRect(w*.258,h*.291,w*.48,h*.178);
    const boardLine=(message,x,y,size,color)=>{
      c.fillStyle=color;c.textAlign='left';c.font='500 '+size+'px system-ui';
      c.fillText(message,x,y,w*.43);
    };
    boardLine(course.title,w*.28,h*.353,Math.round(w*.025),'#f4ead1');
    if(t>=LECTURE_ENTER){
      const ink=reduce?1:climbClamp((t-LECTURE_ENTER)/1800,0,1);
      c.fillStyle='#d8dcc7';c.fillRect(w*.28,h*.368,w*.33*ink,2);
      if(ink>.68)boardLine('今日の要点',w*.28,h*.436,Math.round(w*.017),'#d9e8d7');
    }
    const enter=reduce?1:climbClamp(t/1550,0,1), q=enter*enter*(3-2*enter);
    const x=w*(.11+.19*q),y=h*.657+(reduce?0:Math.sin(t*.019)*h*.008*(1-enter));
    const writing=t>=LECTURE_ENTER&&t<LECTURE_WRITE, arm=writing?(reduce?1:.6+Math.sin(t*.007)*.4):0;
    c.translate(x,y);c.scale(1.28,1.28);c.translate(-x,-y);
    const poly=(fill,points)=>{
      c.fillStyle=fill;c.beginPath();points.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fill();
    };
    c.fillStyle='rgba(42,46,39,.25)';c.beginPath();c.ellipse(x+4,y+2,24,4,0,0,Math.PI*2);c.fill();
    const stride=enter<1&&!reduce?Math.sin(t*.019)*6:0;
    c.strokeStyle='#303d45';c.lineWidth=7;c.lineCap='round';
    c.beginPath();c.moveTo(x-4,y-24);c.lineTo(x-5+stride,y);c.moveTo(x+5,y-24);c.lineTo(x+4-stride,y);c.stroke();
    poly('#526e72',[[x-12,y-45],[x+11,y-45],[x+10,y-21],[x-10,y-21]]);
    poly('#718a88',[[x-12,y-45],[x-6,y-45],[x-8,y-22],[x-11,y-21]]);
    poly('#e8d5b2',[[x-4,y-45],[x+5,y-45],[x+2,y-32]]);
    c.strokeStyle='#526e72';c.lineWidth=6;
    c.beginPath();c.moveTo(x+9,y-42);c.lineTo(x+16+arm*14,y-34-arm*21);c.stroke();
    c.fillStyle='#c6a88e';c.beginPath();c.arc(x+16+arm*14,y-34-arm*21,3.6,0,Math.PI*2);c.fill();
    if(writing){c.fillStyle='#f8eed8';c.fillRect(x+16+arm*14,y-39-arm*21,7,2);}
    c.fillStyle='#c6a88e';c.beginPath();c.arc(x,y-52,8.4,0,Math.PI*2);c.fill();
    c.fillStyle='#414747';c.beginPath();c.ellipse(x-1,y-56,8.8,5.4,-.09,0,Math.PI*2);c.fill();
    c.strokeStyle='#5b655f';c.lineWidth=1;c.beginPath();c.moveTo(x-5,y-53);c.lineTo(x+7,y-53);c.stroke();
    c.restore();
  }

  function campusLecture(shell,course,onFinish,onExit){
    const card=node('section','om-pocket-card');
    const compact=node('style','','#rpgSubView:has(#campusLectureHeading) #subGuideSlot{display:none}');
    const title=node('h3','',course.title+' ｜ 講義室');title.id='campusLectureHeading';title.tabIndex=-1;
    const intro=node('p','','席を選んで受講を始めます。出席を記録するとHP−'+LESSON_HP+'、時間1枠。途中で退出しても変化しません。');
    const phase=node('p','','窓側と廊下側から選べます。');phase.id='campusLecturePhase';phase.setAttribute('role','status');
    const canvas=node('canvas','');canvas.width=648;canvas.height=330;
    canvas.style.cssText='display:block;width:100%;height:auto;max-width:680px;border-radius:.45rem;margin:.4rem auto; border:1px solid #667d79';
    canvas.setAttribute('aria-label','講義室の様子');
    const choices=node('div','');choices.style.cssText='display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center';
    choices.setAttribute('role','group');choices.setAttribute('aria-label','座席');
    const actions=node('div','');actions.style.cssText='display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center';
    const detail=node('p','','');detail.id='campusLectureDetail';detail.setAttribute('aria-live','polite');detail.hidden=true;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let seat='',state='seat',elapsed=0,frame=0,last=0,lastPaint=-1,step=-1,noteTaken=false,asked=false;
    const live=()=>state!=='closed'&&card.isConnected;
    const currentText=[
      '先生が入室し、教壇へ向かいます。',
      '先生が板書を始めました。今日の要点を控えられます。',
      '先生の説明を聞いて、疑問点を質問できます。',
      '講義が終わりました。出席を記録するか選んでください。'
    ];
    const windowSide=btn('campusLectureWindowSeat','窓側の席',()=>select('window'));
    const aisle=btn('campusLectureAisleSeat','廊下側の席',()=>select('aisle'));
    const start=btn('campusLectureStartBtn','座って講義を始める',()=>{
      if(!live()||state!=='seat'||!seat)return;
      state='lecture';step=-1;choices.hidden=true;choices.style.display='none';start.hidden=true;skip.hidden=false;
      intro.textContent='ノートや質問を試せます。出席は講義の最後に記録します。';
      render(true);skip.focus();frame=requestAnimationFrame(tick);
    },'cyan');
    const skip=btn('campusLectureSkipBtn','講義を早送り',()=>{
      if(!live()||state!=='lecture')return;
      elapsed=LECTURE_END;finish();confirm.focus();
    });
    const note=btn('campusLectureNoteBtn','ノートを取る',()=>{
      if(!live()||noteTaken||elapsed<LECTURE_ENTER)return;
      noteTaken=true;note.disabled=true;detail.hidden=false;detail.textContent='ノート ｜ '+course.notes[0];
    },'cyan');
    const question=btn('campusLectureQuestionBtn','先生に質問する',()=>{
      if(!live()||asked||elapsed<LECTURE_WRITE)return;
      asked=true;question.disabled=true;detail.hidden=false;
      const [prompt,answers,right]=course.questions[0];
      detail.textContent='質問 ｜ '+prompt+'　先生：'+answers[right]+'です。';
    },'cyan');
    const confirm=btn('campusLectureConfirmBtn','出席を記録する',()=>{
      if(!live()||state!=='ready')return;
      cleanup();
      onFinish([noteTaken?'ノートを取りました。':'',asked?'先生に質問しました。':''].filter(Boolean).join(' '));
    },'gold');
    const back=btn('campusLectureExitBtn','出席せず戻る',()=>{
      if(!live())return;cleanup();onExit();
    });
    for(const b of [windowSide,aisle,start,skip,note,question,confirm,back])b.style.minHeight='44px';
    choices.append(windowSide,aisle);actions.append(start,skip,note,question,confirm,back);
    start.disabled=true;skip.hidden=note.hidden=question.hidden=confirm.hidden=true;
    windowSide.setAttribute('aria-pressed','false');aisle.setAttribute('aria-pressed','false');
    function select(value){
      if(!live()||state!=='seat')return;
      seat=value;start.disabled=false;
      windowSide.setAttribute('aria-pressed',String(seat==='window'));
      aisle.setAttribute('aria-pressed',String(seat==='aisle'));
      phase.textContent=seat==='window'?'窓側の席を選びました。':'廊下側の席を選びました。';
      drawLecture(canvas,-1,course,seat,reduce.matches);
    }
    function render(force=false){
      const next=elapsed>=LECTURE_END?3:elapsed>=LECTURE_WRITE?2:elapsed>=LECTURE_ENTER?1:0;
      const changed=next!==step;
      if(changed){
        step=next;phase.textContent=currentText[step];phase.dataset.lectureStep=String(step);
        note.hidden=step<1;question.hidden=step<2;
      }
      if(force||changed||(!reduce.matches&&elapsed-lastPaint>=100)){
        drawLecture(canvas,elapsed,course,seat,reduce.matches);lastPaint=elapsed;
      }
    }
    function tick(now){
      frame=0;
      if(!live()||state!=='lecture')return;
      if(last)elapsed+=Math.min(300,Math.max(0,now-last));
      last=now;
      if(elapsed>=LECTURE_END){finish();return;}
      render();frame=requestAnimationFrame(tick);
    }
    function finish(){
      if(frame)cancelAnimationFrame(frame);
      frame=0;state='ready';skip.hidden=true;confirm.hidden=false;render(true);
    }
    function pause(){last=0;}
    function cleanup(){
      state='closed';
      if(frame)cancelAnimationFrame(frame);
      frame=0;document.removeEventListener('visibilitychange',pause);
    }
    document.addEventListener('visibilitychange',pause);
    card.append(compact,title,intro,canvas,phase,detail,choices,actions);
    shell.append(card);drawLecture(canvas,-1,course,seat,reduce.matches);
    title.focus();
    return cleanup;
  }

  function open(core=window.__JUN_CORE,hub=window.__JUN_RPG,{commuteFromTown=false}={}) {
    if(core?.mode!=='free'||!hub?.openSubView)return false;
    let alive=true,busy=false,stopCommute=null,stopLecture=null;
    hub.openSubView('尾道 ｜ 大学キャンパス',(body,refresh)=>{
      let notice='', listedDay=currentDay(core.getSave()), view=commuteFromTown?'commute':'overview', topic=null;
      function run(action,activity='') {
        if(!alive||busy)return;
        const lecture=view==='lecture';
        busy=true;
        try {
          const q=quote(core.getSave(),action);
          const outcome=q.ok ? commit(core,q,n=>hub.advanceTimeSlot(n),text=>hub.addDiary(text)) : q;
          notice=(outcome.message || '')+(outcome.ok&&activity?' '+activity:'');
          if(outcome.ok){
            listedDay=currentDay(core.getSave());view=lecture?'lecture-result':'overview';topic=null;
            refresh?.();
          }else if(lecture){
            view='overview';topic=null;
          }
        } finally {
          busy=false;
        }
        if(alive&&body.isConnected){
          paint();
          body.querySelector('#campusStatus')?.focus();
        }
      }

      function paint() {
        const save=core.getSave(), c=status(save);
        const shell=node('section','om-pocket-sheet om-campus');
        shell.dataset.campusStatus=c.mode;
        shell.dataset.campusDay=c.day;
        const header=node('h2','','大学生活 ｜ '+c.regLabel);
        const announce=node('p','',notice);
        announce.id='campusStatus';announce.tabIndex=-1;
        announce.setAttribute('role','status');announce.setAttribute('aria-live','polite');
        if(view==='commute'){
          body.replaceChildren(shell);
          stopCommute=campusCommute(shell,()=>{
            stopCommute=null;view='overview';paint();
            (body.querySelector('#campusAttendBtn:not(:disabled)')||body.querySelector('#campusScheduleHeading'))?.scrollIntoView({block:'nearest'});
            (body.querySelector('#campusAttendBtn:not(:disabled)')||body.querySelector('#campusCommuteBtn'))?.focus({preventScroll:true});
          });
          body.querySelector('#campusCommuteTitle')?.focus();
          return;
        }
        if(view==='lecture'&&topic){
          body.replaceChildren(shell);
          stopLecture=campusLecture(shell,topic,activity=>{
            stopLecture=null;run({type:'attend',courseId:topic.id},activity);
          },()=>{
            stopLecture=null;topic=null;view='overview';paint();
            body.querySelector('#campusAttendBtn:not(:disabled)')?.focus();
          });
          return;
        }
        if(view==='lecture-result'){
          const result=node('section','om-pocket-card');
          result.append(node('h3','','受講結果'),announce,
            btn('campusLectureResultBackBtn','時間割に戻る',()=>{
              view='overview';paint();body.querySelector('#campusTomorrowBtn')?.focus();
            },'cyan'));
          shell.append(result);body.replaceChildren(shell);return;
        }
        shell.append(header,announce);
        if(view==='overview'){
          shell.append(btn('campusCommuteBtn','久山田の坂を自転車で上る',()=>{view='commute';paint();},'cyan'));
        }
        if(c.mode==='graduated'){
          const medal=node('section','om-pocket-card');
          medal.id='campusDiploma';
          medal.append(node('h3','','卒業認定 ｜ '+dayText(c.graduatedOn)),
            node('p','',c.credits+'単位で卒業しました。自由生活は続きます。仕事・給与は自動で変わりません。'),
            btn('campusCareerBtn','仕事の窓口を見に行く',()=>{
              hub.closeSubView();
              setTimeout(()=>document.getElementById('locCareer')?.click(),45);
            },'cyan'));
          shell.append(medal);
        }else if(c.mode!=='active'){
          shell.append(node('p','',c.mode==='blocked'?'懲戒除籍のため、新しい履修や提出はできません。':
            '現在は在籍していません。時間割と過去の学修記録は確認できます。授業を受けたり単位を得たりはできません。'));
        }else{
          const progress=node('section','om-pocket-card');
          progress.append(node('h3','','取得単位 '+c.credits+' / '+DEGREE),
            node('p','','既修認定 '+c.recognized+'単位 ／ 大学生活で取得 '+c.earned+'単位'),
            node('p','',c.needs ? '各科目は講義に2回出席し、課題に合格すると2単位。自由生活には除籍期限がありません。'
              : '卒業の必要単位を満たしました。平日09:00・13:00に教務窓口で申請できます。'));
          if(c.credits>=DEGREE){
            const finish=btn('campusGraduationReviewBtn','卒業手続きへ',()=>{view='graduate';paint();body.querySelector('#campusGraduateHeading')?.focus();},'gold');
            finish.disabled=!c.canGraduate;
            progress.append(finish);
          }
          shell.append(progress);
        }

        if(view==='graduate'&&c.canGraduate){
          const panel=node('section','om-pocket-card');
          const title=node('h3','','卒業申請を確認');
          title.id='campusGraduateHeading';title.tabIndex=-1;
          panel.append(title,node('p','','卒業後は履修できません。自由生活・仕事・給与・残高に変更はありません。提出で時間は進みません。'),
            btn('campusGraduateCancelBtn','やめる',()=>{view='overview';paint();} ),
            btn('campusGraduateBtn','卒業を申請する',()=>run({type:'graduate'}),'gold'));
          shell.append(panel);
          body.replaceChildren(shell);
          return;
        }
        if(view==='assessment'&&topic&&c.mode==='active'){
          const p=node('section','om-pocket-card');
          const title=node('h3','',topic.title+' ｜ 提出課題');
          title.id='campusAssessmentHeading';title.tabIndex=-1;
          p.append(title,node('p','','2問以上で合格。提出はHP−'+ASSESS_HP+'、時間1枠（約4時間）。不合格でも課題は翌日からやり直せます。'));
          const form=node('form','');
          form.id='campusAssessmentForm';
          for(const [i,[question,choices]] of topic.questions.entries()){
            const group=node('fieldset','om-pocket-card');
            const legend=node('legend','',(i+1)+'. '+question);
            group.append(legend);
            choices.forEach((answer,j)=>{
              const line=node('label','');
              line.style.cssText='display:flex;gap:.5rem;align-items:center;min-height:42px';
              const inp=node('input','');
              inp.type='radio';inp.name='campus-answer-'+i;inp.value=String(j);inp.required=true;
              line.append(inp,node('span','',answer));group.append(line);
            });
            form.append(group);
          }
          const send=btn('campusSubmitBtn','課題を提出する',()=>{},'gold');send.type='submit';
          const back=btn('campusAssessmentBackBtn','提出せず戻る',()=>{view='overview';paint();});
          form.append(back,send);
          form.onsubmit=e=>{
            e.preventDefault();
            if(!form.isConnected)return;
            const fields=new FormData(form);
            const answers=topic.questions.map((_,i)=>{
              const value=fields.get('campus-answer-'+i);
              return value===null ? -1 : Number(value);
            });
            run({type:'assessment',courseId:topic.id,answers});
          };
          p.append(form);shell.append(p);
          body.replaceChildren(shell);return;
        }

        const scheduleCard=node('section','om-pocket-card');
        const scheduleTitle=node('h3','',dayText(listedDay)+'の時間割');
        scheduleTitle.id='campusScheduleHeading';scheduleTitle.setAttribute('aria-live','polite');
        const shift=n=>{listedDay=Math.max(c.day,Math.min(c.day+6,listedDay+n));paint();
          (body.querySelector(n>0?'#campusTomorrowBtn:not(:disabled)':'#campusYesterdayBtn:not(:disabled)')
            || body.querySelector(n>0?'#campusYesterdayBtn:not(:disabled)':'#campusTomorrowBtn:not(:disabled)'))?.focus();};
        const prev=btn('campusYesterdayBtn','← 前の日',()=>shift(-1));
        const next=btn('campusTomorrowBtn','翌日 →',()=>shift(1));
        prev.disabled=listedDay<=c.day;next.disabled=listedDay>=c.day+6;
        scheduleCard.append(scheduleTitle,prev,next);
        if(!c.office&&listedDay===c.day)scheduleCard.append(node('p','','いまは閉講中です。時間割だけ確認できます。'));
        scheduleCard.append(node('p','','時刻が合う講義に出席できます。講義はHP−'+LESSON_HP+'、1枠（約4時間）。'));
        for(const row of schedule(listedDay)){
          const line=node('div','om-campus-slot');
          line.dataset.slot=row.slot;
          const time=node('strong','',row.time+'　'+(row.title||'講義なし'));
          if(listedDay===c.day&&row.slot===c.slot)time.setAttribute('aria-current','time');
          line.append(time);
          if(row.title)line.append(node('p','',row.room));
          if(row.courseId && listedDay===c.day && row.slot===c.slot && c.mode==='active'){
            const action={type:'attend',courseId:row.courseId};
            // To paint a button use the same availability conditions but
            // don't retain a quote or submit anything until the user acts.
            const availability=quote(save,action);
            const attend=btn('campusAttendBtn','この講義の教室へ',()=>{if(!alive||!line.isConnected)return;view='lecture';topic=byId.get(action.courseId);notice='';paint();},'cyan');
            attend.disabled=!availability.ok;
            line.append(attend);
            if(!availability.ok)line.append(node('p','',availability.message));
          }
          scheduleCard.append(line);
        }
        shell.append(scheduleCard);

        const studies=node('section','om-campus-records');
        studies.append(node('h3','','履修記録と課題'));
        for(const course of courses){
          const record=c.records[course.id];
          const card=node('section','om-pocket-card');
          card.dataset.campusCourse=course.id;
          const stateText=record?.passed
            ? '修了・'+course.credits+'単位／課題 '+record.score+'/3'
            : '出席 '+(record?.meetings.length||0)+'/2回'+(record?.attempts?' ／ 直近課題 '+record.score+'/3':'');
          card.append(node('h3','',course.title),node('p','',stateText));
          if(c.mode==='active'){
            const notes=node('details','');
            notes.append(node('summary','','講義ノートを読む'));
            for(const text of course.notes)notes.append(node('p','',text));
            const ask=btn('campusAssessment-'+course.id,'提出課題を開く',()=>{
              view='assessment';topic=course;notice='';paint();
              body.querySelector('#campusAssessmentHeading')?.focus();
            },'cyan');
            const why=!c.office ? '閉講中は提出できません。' : assessEligibility(c,course,number(save.rpg.hp));
            ask.disabled=!!why || c.lastAction>=stamp(c.day,c.slot);
            if(why)card.append(node('small','',why));
            card.append(notes,ask);
          }
          studies.append(card);
        }
        shell.append(studies);
        body.replaceChildren(shell);
      }
      paint();
    },()=>{stopCommute?.();stopLecture?.();alive=false;});
    return true;
  }

  globalThis.__JUN_CAMPUS=Object.freeze({courses,status,schedule,quote,commit,canVisit,label,open});
})();
