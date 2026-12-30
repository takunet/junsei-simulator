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
    const grade=ride.downhill?-routeGrade(RIDE_LENGTH-ride.s):routeGrade(ride.s);
    const force=brake ? -9 : (pedal?3.9:0)-.43-grade*15-.61*ride.speed;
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
    const roadAt=z=>ride.downhill?RIDE_LENGTH-z:z;
    const xAt=ride.downhill?z=>-routeX(roadAt(z)):routeX;
    const yAt=ride.downhill?z=>routeHeight(roadAt(z)):routeHeight;
    const s=ride.s, horizon=h*.43, focal=w*.91, x0=xAt(s), y0=yAt(s)+1.77;
    const heading=(xAt(s+4)-x0)/4;
    const view=(z,x=0,up=0)=>{
      const d=Math.max(1,z-s), k=focal/(d+1);
      return [m+k*(xAt(z)-x0-heading*(z-s)+x),horizon-k*(yAt(z)+up-y0),k];
    };
    const sceneryShift=Math.sin(roadAt(s)*.025)*w*.11;
    poly('#aac4a2',[0,h*.56],[0,h*.36],[w*.17+sceneryShift,h*.26],[w*.29+sceneryShift,h*.19],
      [w*.45+sceneryShift,h*.34],[w*.7+sceneryShift,h*.22],[w,h*.37],[w,h]);
    poly('#7d9876',[0,h*.54],[0,h*.42],[w*.16+sceneryShift,h*.33],[w*.36+sceneryShift,h*.47],
      [w*.70+sceneryShift,h*.29],[w*.86+sceneryShift,h*.32],[w,h*.39],[w,h]);
    const urban=roadAt(s)<26;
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
      const road=roadAt(z),stripe=Math.abs(Math.round(road/sample))%2;
      poly(stripe?'#4c5550':'#4e5752',a,b,cc,dd);
      for(const side of [-1,1]){
        poly('#aaa885',view(z,side*2.27),view(z,side*2.53),view(z+sample,side*2.53),view(z+sample,side*2.27));
        poly('#ddd9bc',view(z,side*1.98),view(z,side*2.025),view(z+sample,side*2.025),view(z+sample,side*1.98));
        const [x,y,k]=view(z,side*(3.12+stripe*.59));
        if(road<25){
          const wid=k*(1.8+stripe*.8),high=k*(2.4+stripe*.44),xx=x-wid*.5;
          box(side>0?'#dbc6a2':'#e2dbc3',xx,y-high,wid,high);
          poly('#5b5b51',[xx-wid*.13,y-high],[xx+wid*.31,y-high-k*.70],[xx+wid*1.07,y-high-k*.09],[xx+wid*1.08,y-high]);
          box('#4e6867',xx+wid*.14,y-high*.81,wid*.24,high*.27);
          box('#7c7260',xx+wid*.57,y-high*.36,wid*.25,high*.36);
        }else if(road<87){
          const tall=2.25+((Math.round(road)*17)%13)*.16;
          const sway=(road%7-3)*.09;
          const tree=c.createLinearGradient(x-k,0,x+k,0);
          tree.addColorStop(0,side>0?'#637f55':'#49694a');tree.addColorStop(.54,'#415e45');tree.addColorStop(1,'#305342');
          box('#74694d',x-k*.055,y-tall*k*.68,k*.11,tall*k*.68);
          for(const [layer,tip,width] of [[.58,1,.49],[.39,.84,.68],[.31,.67,.88]]){
            const py=y-layer*tall*k;
            poly(tree,[x+k*sway,y-tip*tall*k],[x+k*width*.91,py+k*.08],[x+k*.43*width,py+k*.14],[x-k*width,py],[x-k*width*.54,py-k*.18]);
            poly('rgba(172,190,131,.15)',[x+k*sway,y-tip*tall*k],[x+k*.10,py],[x-k*width,py],[x-k*width*.51,py-k*.34]);
          }
          if(side===(ride.downhill?-1:1) && road<79){
            const post=view(z,side*2.54,.57), base=view(z,side*2.54), next=view(z+sample,side*2.54,.57);
            box('#e2e4ce',post[0]-k*.027,post[1],k*.054,base[1]-post[1]);
            poly('#c7cdba',post,[post[0],post[1]+k*.11],[next[0],next[1]+next[2]*.11],next);
          }
        }
      }
      if(stripe)poly('#a89166',view(z,-.022),view(z,.022),view(z+sample*.55,.022),view(z+sample*.55,-.022));
    }
    if(!ride.downhill&&(phase==='gate'||phase==='arrived'||s>49))gate(Math.max(s+6,RIDE_LENGTH+4));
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

  function campusCommute(shell, backToAcademic, visitLibrary, visitCafeteria, {downhill=false, onPark, onDownhill, onTown}={}) {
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
    const ride={s:0,speed:0,downhill};let phase=downhill?'depart':'ride',pedal=false,brake=false,raf=0,last=0;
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
    const park=btn('campusCommuteParkBtn','降りて駐輪する',()=>{onPark?.();phase='gate';pausePaint();},'cyan');
    const onward=btn('campusEnterRoomBtn','E棟の講義室へ',()=>{phase='room';pausePaint();},'cyan');
    const library=btn('campusCommuteLibraryBtn','図書館の入口へ',()=>{stop();visitLibrary();},'cyan');
    const cafeteria=btn('campusCommuteCafeteriaBtn','学生会館・学食へ',()=>{stop();visitCafeteria();},'cyan');
    const upNext=btn('campusCommuteScheduleBtn','時間割・出席へ',()=>{stop();backToAcademic();},'cyan');
    const exit=btn('campusExitRideBtn','大学の窓口に戻る',()=>{stop();backToAcademic();});
    const descend=btn('campusRideBackBtn','駐輪場から坂を下る',()=>{stop();onDownhill?.();},'cyan');
    const depart=btn('campusDownhillStartBtn','自転車に乗る',()=>{phase='ride';pausePaint();go.focus();},'cyan');
    const town=btn('campusDownhillTownBtn','停めて街へ戻る',()=>{stop();onTown?.();},'cyan');
    for(const control of [go,brakeBtn,park,onward,library,cafeteria,upNext,exit,descend,depart,town])control.style.minHeight='44px';
    const stageNames={ride:'久山田の坂を上る',arrived:'尾道市立大学 ｜ 駐輪場',gate:'尾道市立大学 ｜ 正門',room:'尾道市立大学 ｜ E棟 講義室'};
    function pausePaint(){
      stop();
      if(downhill){
        title.textContent=phase==='depart'?'大学正門 ｜ 駐輪場':phase==='bottom'?'久山田の坂の麓 ｜ 停車中':'久山田の坂を下る';
        desc.textContent=phase==='depart'?'駐輪した貸出自転車で、来たときと同じ坂を街側へ下ります。':phase==='bottom'?'坂の麓に着きました。車道を外れてから街に戻ります。':'ペダルを止めても下り坂では進みます。必要なときはブレーキで停車できます。';
        statusLine.textContent=phase==='ride'?'「ペダルをこぐ」を押すと走り出します。':'';
        canvas.setAttribute('aria-label',title.textContent);
        progress.setAttribute('aria-label','坂の麓までの進み具合');
        progress.hidden=phase!=='ride';progress.style.display=phase==='ride'?'block':'none';
        controls.replaceChildren(...(phase==='depart'?[depart,exit]:phase==='bottom'?[town,exit]:[go,brakeBtn,exit]));
        drawCommute(canvas,phase,ride,0);title.focus();return;
      }
      title.textContent=stageNames[phase];
      desc.textContent=phase==='arrived'?'坂を上りきりました。正門脇の駐輪場に自転車を停めます。':phase==='gate'?'正門脇の駐輪場に停車しました。E棟に入れます。':phase==='room'?'窓側から教壇が見えます。現行の時間割に合う講義に出席できます。':'住宅地から山林を抜けて正門へ。地形を参考にしたゲーム内の短い通学コースです。';
      statusLine.textContent=phase==='arrived'?'正門前に着きました。':phase==='gate'?'自転車を駐輪しました。':phase==='room'?'講義室に到着しました。':'「ペダルをこぐ」を押すと走り出します。';
      canvas.setAttribute('aria-label',stageNames[phase]);
      progress.hidden=phase!=='ride';progress.style.display=phase==='ride'?'block':'none';
      controls.replaceChildren(...(phase==='ride'?[go,brakeBtn,exit]:phase==='arrived'?[park,exit]:phase==='gate'?[onward,library,...(globalThis.__JUN_CAFETERIA?[cafeteria]:[]),...(onDownhill?[descend]:[]),exit]:[upNext,exit]));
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
      if(ride.s>=RIDE_LENGTH){phase=downhill?'bottom':'arrived';pausePaint();return;}
      if(pedal || ride.speed>.02)raf=requestAnimationFrame(frame);
      else {brake=false;last=0;statusLine.textContent='停車中。ペダルで再開できます。';}
    }
    function kick(){
      if(phase!=='ride')return;
      if(pedal){brake=false; statusLine.textContent=(downhill?'街へ下校中。':'自転車で通学中。')+'ブレーキで止まれます。';}
      if(!raf)raf=requestAnimationFrame(frame);
    }
    card.append(title,desc,canvas,progress,controls,statusLine);
    shell.append(card);
    pausePaint();
    return stop;
  }

  // Original books: reading is session-only; the separate counter may issue a loan.
  const SHELF_BOOKS=[
    {id:'channel-light',title:'水道の光を読む',tag:'郷土資料',color:'#316c68',pages:[
      ['対岸までの距離','窓の向こうでは、同じ岸でも午前と夕方で違う色に見える。距離を比べたい日は、まず同じ窓に立つ。水面の光より、対岸の屋根を目印にすると見失いにくい。'],
      ['紙の上の航路','船の位置だけでなく、見た時刻と見る人の場所を書いておく。同じ頁を開いた別の人が、窓辺の景色をたどり直せる。'],
      ['余白の使い方','最後の行には、見えなかったものを書く。霧で見えない朝も、風で船が止まった午後も、抜けた記録ではなくその日の景色だ。']
    ]},
    {id:'hillside-sketch',title:'坂の町の線描帳',tag:'絵と地図',color:'#985940',pages:[
      ['坂の折れ目','角を曲がると、それまで屋根の陰にあった町が急に開けた。地図には一本の道でも、歩いている間には三つの風景があった。'],
      ['鉛筆で残す手がかり','石段を一本ずつ描く代わりに、手すりの切れ目と壁の影を先に記す。夕方も同じ場所に立って、影だけを薄い線で足した。'],
      ['次の人へ','線が途切れるところに、曲がる前に見えた店の軒をひとつ描いた。別の日にその坂を歩く人へ、小さな道案内になるように。']
    ]}
  ];
  const LOAN_DAYS=3;
  const loanBook=id=>SHELF_BOOKS.find(book=>book.id===id);
  function libraryLoan(save){
    const row=save?.rpg?.campusLibraryLoan;
    return row&&loanBook(row.id)&&Number.isSafeInteger(row.due)&&row.due>0&&row.due<=100000003 ? row : null;
  }
  const sameLoan=(a,b)=>a?.id===b?.id&&a?.due===b?.due;
  function loanDeadline(loan,day){
    const due=globalThis.__JUN_LIFE_CALENDAR?.date(loan.due)?.label || 'DAY '+loan.due;
    const left=loan.due-day;
    return '返却期限 '+due+' ｜ '+(left===0?'本日まで':left<0?'期限を'+(-left)+'日経過':'あと'+left+'日');
  }
  async function settleLibraryLoan(core,old,expected,book,formIsOpen){
    if(core?.mode!=='free'||!old?.rpg||(book ? !!expected : !expected)||
      typeof core.persistHousingReplacement!=='function'||!globalThis.navigator?.locks)return false;
    // Serialize this desk across tabs; the shared-head guard also checks for
    // newer non-library saves before the existing durable writer adopts the receipt.
    return navigator.locks.request('junsei-free-campus-library',{ifAvailable:true},lock=>{
      if(!lock||!formIsOpen()||core.getSave()!==old||
        !sameLoan(libraryLoan(old),expected)||core.canReplaceSave?.()===false)return false;
      const day=currentDay(old),rpg={...old.rpg};
      if(book)rpg.campusLibraryLoan={id:book.id,due:day+LOAN_DAYS};
      else delete rpg.campusLibraryLoan;
      return core.persistHousingReplacement(old,{...old,rpg},()=>formIsOpen()&&
        currentDay(old)===day&&sameLoan(libraryLoan(old),expected));
    });
  }
  function drawLibrary(canvas,stage,book,page,move=1,readingSeat='window'){
    const c=canvas.getContext('2d');if(!c)return;
    const w=canvas.width,h=canvas.height;
    const fill=(t,x,y,a,b)=>{c.fillStyle=t;c.fillRect(x,y,a,b);};
    const poly=(t,...xy)=>{c.fillStyle=t;c.beginPath();xy.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
    function gradient(x,y,a,b,cols){
      const g=c.createLinearGradient(x,y,a,b);for(const [p,q] of cols)g.addColorStop(p,q);return g;
    }
    const line=(t,a,b,x,y,n=1)=>{
      c.strokeStyle=t;c.lineWidth=n;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke();
    };
    const sky=gradient(0,0,0,238,[[0,'#9ec9d6'],[.55,'#c9e0d8'],[1,'#f0e9bd']]);
    function viewOutside(x,y,a,b){
      c.save();c.beginPath();c.rect(x,y,a,b);c.clip();fill(sky,x,y,a,b);
      poly('#9aab81',[x,y+b*.8],[x,y+b*.57],[x+a*.20,y+b*.32],[x+a*.31,y+b*.44],[x+a*.64,y+b*.38],[x+a*.77,y+b*.26],[x+a,y+b*.44],[x+a,y+b]);
      poly('#587f70',[x,y+b*.83],[x,y+b*.67],[x+a*.19,y+b*.53],[x+a*.44,y+b*.74],[x+a*.70,y+b*.51],[x+a,y+b*.62],[x+a,y+b]);
      fill(gradient(0,y+b*.77,0,y+b,[[0,'#99bebd'],[1,'#679da5']]),x,y+b*.77,a,b*.23);
      for(let i=0;i<10;i++)line('rgba(236,247,230,.29)',x+(i*37)%a,y+b*(.80+i*.014),x+(i*37)%a+18+i*2,y+b*(.80+i*.014));
      c.restore();
    }
    viewOutside(0,0,w,h);
    if(stage==='entrance'){
      poly('#ada98b',[0,259],[w,238],[w,h],[0,h]);
      poly('#e0d5ae',[116,269],[506,252],[615,h],[62,h]);
      for(let i=0;i<9;i++)line('#c0ae91',115+i*33,269,78+i*55,h);
      const brick=gradient(73,44,610,242,[[0,'#a9674e'],[.65,'#a16047'],[1,'#66392e']]);
      poly('#693f31',[90,55],[598,42],[630,69],[630,248],[90,263]);
      poly(brick,[83,57],[599,45],[599,238],[83,259]);
      fill('#2c474c',108,74,466,145);viewOutside(114,79,454,134);
      poly('rgba(227,247,240,.28)',[114,79],[246,79],[153,211],[114,211]);
      for(let i=0;i<11;i++)fill(brick,105+i*47,64,9,159);
      for(const y of [117,162,208])fill('#583b2d',104,y,478,4);
      poly('#d3be99',[83,224],[599,204],[620,215],[91,239]);
      poly('#493b34',[91,239],[619,215],[619,226],[91,248]);
      fill('#305354',279,163,122,87);viewOutside(284,167,112,80);
      fill('#4d5148',339,167,3,81);fill('#d0b492',332,215,4,13);fill('#d0b492',347,215,4,13);
      fill('#efe5ca',214,60,247,29);c.textAlign='center';c.font='700 16px system-ui';c.fillStyle='#44453a';c.fillText('大学附属図書館',337,80);
      return;
    }
    const desk=stage==='read', shelf=stage==='shelf'||stage==='chosen', returned=stage==='returned', loanCounter=stage.startsWith('loan-'),counter=loanCounter||stage==='return'||returned;
    const carrel=desk&&readingSeat==='carrel';
    const shift=shelf?(1-move)*30:0;
    c.save();c.translate(shift,0);
    if(carrel){
      // The quiet individual desk is a different point of view in the same library.
      // Natural oak dividers, a linen pinboard and a warm desk lamp; no new game state.
      fill(gradient(0,0,0,h,[[0,'#d7c4a1'],[.48,'#b9a17a'],[1,'#81694e']]),0,0,w,h);
      fill('#705b45',132,36,384,191);
      fill(gradient(142,44,501,225,[[0,'#c9b99a'],[.55,'#b1a185'],[1,'#9a8767']]),141,45,366,174);
      // Soft, fine linen weave instead of an empty flat wall.
      for(let y=48;y<217;y+=5)line('rgba(73,56,39,.075)',143,y,505,y);
      for(let x=144;x<506;x+=7)line('rgba(252,236,198,.09)',x,46,x,218);
      const ambience=c.createRadialGradient(467,153,12,467,153,178);
      ambience.addColorStop(0,'rgba(255,239,185,.27)');ambience.addColorStop(1,'rgba(255,239,185,0)');
      fill(ambience,141,45,366,174);
      // Thick dividers with rounded highlights and individual grain lines.
      const sideLeft=gradient(0,58,150,217,[[0,'#8d6745'],[.44,'#bc966f'],[1,'#98714c']]);
      const sideRight=gradient(648,58,500,220,[[0,'#805b3e'],[.5,'#b58c65'],[1,'#8e6647']]);
      poly('#654c36',[0,28],[147,78],[147,237],[0,289]);
      poly(sideLeft,[0,28],[143,79],[143,233],[0,283]);
      poly('#6b4d36',[648,25],[502,78],[502,237],[648,288]);
      poly(sideRight,[648,25],[506,79],[506,233],[648,282]);
      line('#e1bf8e',0,29,143,80,2);line('#e5c499',648,26,506,80,2);
      line('#62442d',143,80,143,233,2);line('#60442e',506,80,506,233,2);
      for(let i=0;i<12;i++){
        const y=47+i*17,q=79+i*12;
        line(i%3?'rgba(76,49,29,.13)':'rgba(250,220,167,.16)',0,y,141,Math.min(232,q));
        line(i%3?'rgba(70,45,30,.14)':'rgba(251,219,166,.17)',648,y,508,Math.min(232,q));
      }
      // A small wooden seat marker ties the enclosure to the building.
      fill('#7d634b',184,60,114,23);fill('#e3d5b8',186,62,110,19);
      c.fillStyle='#62513e';c.font='600 11px system-ui';c.textAlign='center';c.fillText('B-12',241,76);
      // Small countersunk fasteners, shown as physical fittings rather than icons.
      for(const [x,y] of [[191,71],[291,71],[137,92],[137,211],[511,92],[511,211]]){
        c.fillStyle='#78654b';c.beginPath();c.arc(x,y,2,0,2*Math.PI);c.fill();
        line('#d5bd8f',x-1,y+.5,x+1,y-.5,1);
      }
      poly('#6f5940',[143,218],[507,218],[551,238],[91,242]);
      poly('rgba(70,48,29,.18)',[143,225],[508,225],[529,246],[129,250]);
    }else{
    fill(gradient(0,0,0,h,[[0,'#f8ead0'],[.55,'#ddc9ab'],[1,'#b09978']]),-32,0,w+64,h);
    poly('#e3d6bc',[-32,0],[w+32,0],[432,77],[204,77]);
    poly('#eee1c7',[0,37],[655,37],[439,83],[203,83]);
    poly('#b09b7e',[-32,h],[w+32,h],[492,201],[133,201]);
    poly('rgba(253,230,167,.35)',[270,249],[522,202],[655,h],[438,h]);
    for(let i=0;i<18;i++)line('rgba(120,93,68,.29)',-80+i*51,h,194+i*16,201);
    for(let i=0;i<5;i++)line('rgba(124,99,75,.22)',0,217+i*i*5,660,217+i*i*5);
    fill('#70614f',365,62,259,145);
    viewOutside(371,68,247,134);
    for(let i=1;i<4;i++)fill('#625e50',369+i*62,66,3,138);
    fill('#5b6052',368,152,253,3);fill('#e6c6a0',364,200,260,5);
    poly('rgba(251,245,221,.28)',[376,69],[432,69],[471,202],[438,202]);
    fill('#f5edda',365,60,260,5);
    const woods=gradient(0,82,0,h,[[0,'#af825a'],[.6,'#866042'],[1,'#5b4033']]);
    const bookColors=['#6b665a','#33645f','#a78053','#7f573d','#9d9a70','#574d64','#566b77','#aa7156','#344c4e','#d0b37b'];
    function bookcase(x,y,a,b,seed){
      poly('rgba(64,49,36,.22)',[x,y+b],[x+a,y+b],[x+a+37,y+b+16],[x+32,y+b+16]);
      poly('#644a38',[x+a,y],[x+a+10,y+7],[x+a+10,y+b-7],[x+a,y+b]);
      fill(woods,x,y,a,b);fill('#5d4536',x+7,y+7,a-14,b-12);
      const row=b/3;
      for(let j=0;j<3;j++){
        let u=x+8,i=0;
        const base=y+(j+1)*row;
        while(u<x+a-15){
          const p=(i*13+seed+j*17)%10, k=Math.min(a+x-8-u,7+(p%5)*2), len=row*(.56+p*.026);
          fill(bookColors[p],u,base-len-4,k-1,len);
          fill('rgba(253,219,174,.20)',u+1,base-len-3,1,len-2);
          fill('rgba(37,24,16,.16)',u+k-3,base-len-4,2,len);
          if(k>8){fill('#dbc49a',u+2,base-16,k-5,2);fill('#b99e74',u+2,base-12,k-6,1);}
          u+=k;i++;
        }
        fill(woods,x,base-5,a,6);fill('#cb9b69',x,base-6,a,1);
      }
    }
    if(shelf){
      bookcase(2,32,359,244,7);
      fill('#e4ceaa',28,25,208,26);c.font='700 16px system-ui';c.textAlign='left';c.fillStyle='#4b463c';c.fillText('郷土資料  ／  閲覧の棚',38,43);
    }else if(desk||counter){
      bookcase(0,86,247,156,4);
      fill('#778c77',283,113,18,67);fill('#826553',279,174,25,19);
    }else{
      bookcase(36,51,249,201,8);bookcase(-12,105,77,184,2);
      fill('#756555',295,88,38,142);fill('#e7d2ac',301,90,25,44);
      fill('#bba98b',447,222,93,8);fill('#655345',454,230,5,34);fill('#655345',527,230,5,34);
    }
    }
    if(desk||counter||stage==='chosen'){
      const table=gradient(0,211,0,h,[[0,'#e2bd8c'],[.45,'#cb9d71'],[1,'#a87652']]);
      poly(table,[79,247],[556,222],[652,h],[0,h]);
      for(let i=0;i<38;i++){
        const y=244+i*3, inset=Math.max(0,80-i*5);
        line(i%3?'rgba(87,54,32,.14)':'rgba(253,221,170,.25)',inset,y,643-Math.max(0,87-i*5),y-i*.31);
      }
      if(carrel){
        // The lamp has a base, an articulated support, a shade and warm reflected light.
        // Draw once with the normal static desk, not on an idle animation loop.
        const pool=c.createRadialGradient(364,277,5,364,277,197);
        pool.addColorStop(0,'rgba(255,244,193,.29)');pool.addColorStop(.65,'rgba(255,229,168,.11)');pool.addColorStop(1,'rgba(255,229,168,0)');
        c.save();c.beginPath();c.moveTo(79,247);c.lineTo(556,222);c.lineTo(652,h);c.lineTo(0,h);c.closePath();c.clip();fill(pool,0,209,w,h-209);c.restore();
        const brass=gradient(515,0,546,0,[[0,'#716145'],[.25,'#d4bc80'],[.5,'#a48c59'],[.8,'#efe1a8'],[1,'#7c6947']]);
        c.save();c.fillStyle='rgba(53,37,23,.32)';c.beginPath();c.ellipse(549,259,37,8,-.10,0,2*Math.PI);c.fill();c.restore();
        c.fillStyle='#514d43';c.beginPath();c.ellipse(534,250,26,8,-.12,0,2*Math.PI);c.fill();
        c.fillStyle=brass;c.beginPath();c.ellipse(534,246,25,7,-.12,0,2*Math.PI);c.fill();
        line('#524e44',534,244,531,178,7);line(brass,534,244,531,178,4);
        line('#544c3a',531,179,496,137,8);line(brass,531,179,496,137,4);
        c.fillStyle=brass;c.beginPath();c.arc(531,179,5,0,2*Math.PI);c.fill();
        poly('#605e47',[486,120],[509,115],[523,133],[491,145],[456,137],[468,126]);
        poly(gradient(473,123,510,143,[[0,'#a89563'],[.6,'#ddd1a4'],[1,'#74694f']]),[486,121],[508,116],[520,132],[490,141],[457,136],[468,126]);
        poly('#fff0c7',[458,136],[490,141],[519,132],[511,138],[491,147],[461,141]);
        line('rgba(253,241,196,.8)',468,126,509,117,1.25);
        // Paper scrap and pencil rest belong to the seat, never to inventory.
        poly('#8c6a48',[21,317],[92,308],[116,341],[42,349]);
        poly('#f8e8c3',[23,315],[90,306],[113,337],[40,346]);
        for(let i=0;i<4;i++)line('rgba(100,77,47,.28)',38+i*4,319+i*5,88+i*2,312+i*5);
        line('#55705e',82,350,132,339,4);line('#bca375',78,350,85,349,2);
      }
      if(counter){
        c.shadowBlur=13;c.shadowColor='#6d453acc';fill('#86715a',215,253,235,62);c.shadowBlur=0;
        fill('#c7a883',221,257,223,49);
        c.fillStyle='#533d2f';c.textAlign='center';c.font='700 19px system-ui';c.fillText(returned?'返却済':'館内資料  返却台',333,290);
        if(loanCounter){
          fill('#2d514e',221,257,223,49);
          c.fillStyle='#f7efd9';c.fillText('館外貸出  ・  受付',333,289);
          fill('#445552',465,282,91,44);fill('#293936',468,287,85,33);
          fill('#93b495',477,291,67,7);fill('#c6dcd0',534,305,8,6);
          if(book){poly(book.color,[103,278],[170,269],[207,305],[131,319]);line('#e5d6b1',130,316,203,303,3);}
          if(stage==='loan-slip'||stage==='loan-returned'){
            poly('#fff2cf',[198,306],[345,307],[391,354],[229,354]);
            c.fillStyle='#53452c';c.font='600 14px serif';c.fillText(stage==='loan-slip'?'貸出票':'返却控え',291,330);
          }
        }
      }
      if(book&&!returned){
        c.shadowColor='#3b2e23b0';c.shadowBlur=16;
        if(desk){
          poly(book.color,[122,275],[304,244],[509,256],[548,341],[352,357],[124,342]);c.shadowBlur=0;
          const paper=gradient(131,0,523,0,[[0,'#f0dfb9'],[.39,'#fff0ca'],[.52,'#a58d6b'],[.6,'#f8edcd'],[1,'#ede2c4']]);
          poly(paper,[127,271],[307,244],[505,252],[535,331],[344,350],[131,335]);
          line('#bfa783',310,246,341,348,1.4);
          for(let i=0;i<10;i++){
            line('rgba(95,62,42,.25)',150+i*.65,282+i*5,287+i*1.4,267+i*5);
            line('rgba(95,62,42,.22)',345+i,269+i*5,487+i*1.7,265+i*5);
          }
          c.textAlign='center';c.fillStyle='#65523b';c.font='12px system-ui';c.fillText(String(page+1),496,323);
          if(move<1){
            const lift=Math.sin(Math.PI*move);
            const curl=gradient(322,0,495,0,[[0,'#b7a17c'],[.22,'#e9d7af'],[1,'#fff4d2']]);
            poly('rgba(79,47,31,.19)',[318,250],[325+151*lift,258],[357+134*lift,326],[340,349]);
            poly(curl,[314,249],[319+155*lift,251-38*lift],[347+155*lift,330-22*lift],[338,345]);
            line('rgba(120,92,54,.32)',317,251,341,347);
          }
        }else if(!counter){
          poly(book.color,[250,263],[418,232],[497,308],[317,335]);c.shadowBlur=0;
          poly('#e9d5ab',[316,330],[496,307],[496,315],[319,342]);line('#665145',319,340,496,315);
        }else c.shadowBlur=0;
      }
    }
    c.restore();
  }

  function campusLibrary(shell,core,onExit){
    const card=node('section','om-pocket-card');
    const style=node('style','',`
      #rpgSubView:has(#campusLibraryHeading) #subGuideSlot{display:none}
      #campusLibraryPaper p{margin:.22rem 0;color:#392d1a!important}
      #campusLibraryStatus{margin:.4rem 0;line-height:1.36}
      @media (max-width:420px) and (max-height:650px){
        #campusLibraryScene[data-room="read"]{max-width:218px!important}
        #campusLibraryPaper{padding:.38rem .55rem!important}
        #campusLibraryControls .mg-btn{margin-top:.15rem;min-width:76px;padding-left:.4rem;padding-right:.4rem}
      }`);
    const title=node('h3','','大学附属図書館');title.id='campusLibraryHeading';title.tabIndex=-1;
    const canvas=node('canvas','');canvas.width=648;canvas.height=358;canvas.id='campusLibraryScene';
    canvas.style.cssText='display:block;width:100%;height:auto;max-width:680px;margin:.35rem auto;border-radius:.45rem;border:1px solid #66827e';
    const statusLine=node('p','','');statusLine.id='campusLibraryStatus';statusLine.setAttribute('role','status');
    const paper=node('article','');paper.id='campusLibraryPaper';
    paper.style.cssText='background:linear-gradient(112deg,#fff3d5,#eee0be);color:#392d1a;padding:.55rem .7rem;border:1px solid #b59a70;border-radius:.35rem;box-shadow:0 3px 8px #1116;font-family:serif;line-height:1.57;font-size:.9rem';
    const controls=node('div','');controls.id='campusLibraryControls';controls.style.cssText='display:flex;flex-wrap:wrap;gap:.35rem;justify-content:center;align-items:center';
    let stage='entrance',selected=null,page=0,readingSeat='window',raf=0,started=0,closed=false,pending=false,notice='';
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const stateLabel={entrance:'大学附属図書館 ｜ 入口',hall:'図書館 ｜ 入退館ゲート',shelf:'図書館 ｜ 郷土資料の棚',chosen:'図書館 ｜ 手元の本',read:'図書館 ｜ 窓辺の閲覧席',return:'図書館 ｜ 返却台',returned:'図書館 ｜ 返却完了',
      'loan-counter':'図書館 ｜ 貸出カウンター','loan-confirm':'図書館 ｜ 館外貸出の確認','loan-slip':'図書館 ｜ 貸出票',
      'loan-return':'図書館 ｜ 館外返却の確認','loan-returned':'図書館 ｜ 館外返却完了'};
    const text={
      entrance:'ガラス扉の奥が図書館です。館内で読んだり、別の窓口で本を借りたりできます。',
      hall:'中に入ると木の書架と窓が見えます。郷土資料の棚まで歩いてみよう。',
      shelf:'棚から手に取る本を選びます。窓辺や個別の閲覧席へ持っていけます。',
      chosen:'本を手に取りました。窓辺か個別の閲覧席へ移動できます。',
      read:'窓辺で本を開きました。ページをめくるか、このまま静かに読めます。',
      return:'カウンターに館内資料の返却台があります。',
      returned:'館内資料を戻しました。別の本を選ぶこともできます。',
      'loan-counter':'この窓口で館外貸出の確認・返却ができます。ゲーム内では1冊、3日間までです。',
      'loan-confirm':'この本を借りますか？　確認後に貸出票が発行されます。',
      'loan-slip':'貸出の記録を保存しました。','loan-return':'貸出中の本を返しますか？',
      'loan-returned':'貸出の記録から本を返しました。'
    };
    let stopStudy=null;
    function done(){stopStudy?.();closed=true;if(raf)cancelAnimationFrame(raf);raf=0;}
    const leave=()=>{done();onExit();};
    const act=(id,label,fn,tone='dark')=>{
      const b=btn(id,label,()=>{if(!closed&&!pending)fn();},tone);b.style.minHeight='44px';b.disabled=pending;return b;
    };
    function move(to){stage=to;notice='';paint(true);}
    async function submitLoan(expected,book,back){
      if(pending)return;
      const old=core.getSave(),expectedStage=stage;
      pending=true;notice='窓口で確認しています…';paint();
      let ok=false;
      try{
        ok=await settleLibraryLoan(core,old,expected,book,()=>!closed&&card.isConnected&&stage===expectedStage);
      } catch (_) {}
      finally{pending=false;}
      if(closed||!card.isConnected)return;
      if(ok){move(book?'loan-slip':'loan-returned');return;}
      stage=back;notice='貸出記録を保存できませんでした。別タブで変更した場合は、再読み込みしてから窓口で確認してください。';
      paint(true);
    }
    function animate(now){
      raf=0;if(closed||!card.isConnected)return;
      if(!started)started=now;
      const t=Math.min(1,(now-started)/460);
      drawLibrary(canvas,stage,selected,page,t,readingSeat);
      if(t<1)raf=requestAnimationFrame(animate);
    }
    function paint(focus=false,flip=false){
      if(closed||!card.isConnected)return;
      if(raf)cancelAnimationFrame(raf);
      raf=0;started=0;
      const seatName=stage==='read'&&readingSeat==='carrel'?'図書館 ｜ 個別閲覧席':stateLabel[stage];
      title.textContent=seatName;canvas.dataset.room=stage;canvas.setAttribute('aria-label',seatName);
      const save=core.getSave(),now=currentDay(save),loan=libraryLoan(save);
      const receipt=stage==='loan-confirm'&&selected ? {id:selected.id,due:now+LOAN_DAYS} :
        (stage==='loan-counter'||stage==='loan-slip'||stage==='loan-return') ? loan : null;
      const depicted=receipt?loanBook(receipt.id):selected;
      statusLine.textContent=notice||(stage==='read'&&readingSeat==='carrel'?'木の仕切りと卓上灯のある席で本を開きました。静かにページをめくれます。':text[stage]);
      paper.hidden=stage!=='read'&&!receipt;
      if(receipt){
        paper.replaceChildren(node('strong','',loanBook(receipt.id).title),node('p','',loanDeadline(receipt,now)),
          node('small','',stage==='loan-confirm'?'貸出予定・確認前':'貸出中 ｜ 返却はこの窓口で'));
      }else if(!paper.hidden){
        const [label,body]=selected.pages[page];
        paper.replaceChildren(node('strong','',selected.title+' ｜ '+label),node('p','',body),node('small','',(page+1)+' / '+selected.pages.length+'頁'));
      }else paper.replaceChildren();
      let list=[];
      if(stage==='entrance')list=[act('campusLibraryEnterBtn','ガラス扉から入館',()=>move('hall'),'cyan')];
      if(stage==='hall')list=[act('campusLibraryShelfBtn','書架へ歩く',()=>move('shelf'),'cyan'),
        act('campusLibraryLoanDeskBtn',loan?'貸出・返却窓口（貸出中）':'貸出・返却窓口',()=>{selected=null;move('loan-counter');})];
      if(stage==='shelf')list=SHELF_BOOKS.map((b,i)=>act('campusLibraryBook-'+i,'「'+b.title+'」を取る',()=>{selected=b;page=0;move('chosen');},'cyan'));
      if(stage==='chosen'){
        statusLine.textContent=selected.tag+'「'+selected.title+'」を手に取りました。窓辺か個別の席を選べます。';
        const chooseSeat=seat=>{readingSeat=seat;move('read');};
        list=[act('campusLibraryDeskBtn','窓辺の閲覧席へ',()=>chooseSeat('window'),'cyan'),
          act('campusLibraryCarrelBtn','仕切りのある個別席へ',()=>chooseSeat('carrel'),'cyan'),act('campusLibraryReshelveBtn','選び直す',()=>{selected=null;move('shelf');}),
          act('campusLibraryTakeLoanBtn','館外貸出の窓口へ',()=>move(loan?'loan-counter':'loan-confirm'))];
      }
      if(stage==='read'){
        const step=(delta,focusId)=>{page+=delta;paint(false,true);card.querySelector('#'+focusId+':not(:disabled)')?.focus();};
        const prev=act('campusLibraryPrevBtn','前のページ',()=>step(-1,'campusLibraryPrevBtn'));
        const next=act('campusLibraryNextBtn','次のページ',()=>step(1,'campusLibraryNextBtn'),'cyan');
        prev.disabled=page===0;next.disabled=page===selected.pages.length-1;
        list=[prev,next,act('campusLibraryReturnBtn','返却台へ',()=>move('return'))];
      }
      if(stage==='return')list=[act('campusLibraryRestoreBtn','館内資料を戻す',()=>{selected=null;page=0;move('returned');},'gold'),act('campusLibraryResumeBtn','読み続ける',()=>move('read'))];
      if(stage==='returned')list=[act('campusLibraryBrowseAgainBtn','別の本を探す',()=>move('shelf'),'cyan')];
      const browse=()=>{selected=null;move('shelf');};
      const deskBack=()=>{selected=null;move('loan-counter');};
      if(stage==='loan-counter')list=[loan?act('campusLibraryBringBackBtn','返却手続きへ',()=>move('loan-return'),'cyan'):
        act('campusLibraryLoanShelfBtn','棚から本を選ぶ',browse,'cyan'),act('campusLibraryLoanHallBtn','館内へ戻る',()=>move('hall'))];
      if(stage==='loan-confirm')list=[act('campusLibraryIssueLoanBtn','この本を借りる',()=>submitLoan(null,selected,'loan-confirm'),'gold'),
        act('campusLibraryCancelLoanBtn','借りずに戻る',()=>move('chosen'))];
      if(stage==='loan-slip')list=[act('campusLibrarySlipDeskBtn','窓口に戻る',deskBack,'cyan')];
      if(stage==='loan-return')list=[act('campusLibraryFinishLoanBtn','この本を返す',()=>submitLoan(loan,null,'loan-counter'),'gold'),
        act('campusLibraryCancelReturnBtn','返さずに戻る',deskBack)];
      if(stage==='loan-returned')list=[act('campusLibraryAfterLoanBtn','別の本を探す',browse,'cyan'),act('campusLibrarySlipDeskBtn','窓口に戻る',deskBack)];
      controls.replaceChildren(...list,act('campusLibraryExitBtn',stage==='entrance'?'大学に戻る':'図書館を出る',leave));
      const animating=!reduced.matches&&((focus&&stage==='shelf')||flip);
      drawLibrary(canvas,stage,depicted,page,animating?0:1,readingSeat);
      if(animating)raf=requestAnimationFrame(animate);
      if(focus)title.focus();
      if(stage==='hall'&&globalThis.__JUN_CAMPUS_STUDY){
        controls.insertBefore(act('campusLibraryStudyBtn','自習室へ',()=>{
          card.hidden=true;
          stopStudy=globalThis.__JUN_CAMPUS_STUDY.mount(shell,()=>{
            stopStudy=null;card.hidden=false;paint();card.querySelector('#campusLibraryStudyBtn')?.focus();
          });
        }),controls.lastChild);
      }
    }
    card.append(style,title,canvas,statusLine,paper,controls);shell.append(card);paint(true);
    return done;
  }

  const LECTURE_ENTER=2300, LECTURE_WRITE=4700, LECTURE_END=8200;
  // Desk-level view used only by the lecture player. The pen and notebook are
  // pictures of the existing note action, not another academic reward.
  function drawLectureNotebook(c,w,h,course,seat,progress,writing,reduce){
    if(!seat)return;
    c.save();
    c.scale(w/648,h/330);c.translate(seat==='window'?-9:9,0);
    const polygon=(color,ps)=>{c.fillStyle=color;c.beginPath();ps.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
    const stroke=(color,width,...ps)=>{c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();ps.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
    const gradient=(x,y,a,b,stops)=>{const g=c.createLinearGradient(x,y,a,b);stops.forEach(([p,col])=>g.addColorStop(p,col));return g;};
    const wood=gradient(0,252,0,330,[[0,'#c2a080'],[.38,'#d2b28b'],[1,'#a67c59']]);
    polygon('#87684d',[[142,253],[514,253],[618,330],[36,330]]);
    polygon(wood,[[147,254],[511,254],[609,330],[45,330]]);
    stroke('#edd2a6',1.4,[152,255],[506,255]);
    for(let k=0;k<9;k++){const y=267+k*8;stroke('rgba(107,71,39,.13)',.8,[130-k*9,y],[505+k*8,y+2]);}
    polygon('rgba(67,48,32,.27)',[[220,261],[426,261],[467,329],[189,329]]);
    polygon('#466661',[[226,257],[418,257],[455,328],[194,328]]);
    polygon('#c4a982',[[230,257],[415,257],[448,326],[201,326]]);
    const paper=gradient(202,0,447,0,[[0,'#ece3c8'],[.40,'#fff4db'],[.50,'#c8b899'],[.59,'#fff6dc'],[1,'#eae0c4']]);
    polygon(paper,[[231,257],[414,257],[446,323],[203,323]]);
    stroke('#a7997e',1.1,[322,257],[324,323]);
    c.save();c.beginPath();c.moveTo(235,261);c.lineTo(411,261);c.lineTo(440,318);c.lineTo(209,318);c.closePath();c.clip();
    for(let i=0;i<6;i++){
      const y=269+i*8;
      stroke('#9cabb059',.65,[231-i*3,y],[315,y]);stroke('#9cabb059',.65,[333,y],[415+i*3,y]);
    }
    c.fillStyle='#607274';c.textAlign='left';c.font='600 8px system-ui';c.fillText('講義ノート',239,267,68);
    // The already visible course note supplies the ink, no synthetic content.
    const ink=Array.from(course.notes[0]||'').slice(0,36),shown=Math.ceil(ink.length*climbClamp(progress/.72,0,1));
    c.font='500 7.5px system-ui';c.fillStyle='#35536a';
    const writePoint=i=>[237-(i>=12?3:0)+(i%12)*6.1,279+Math.floor(i/12)*9];
    for(let i=0;i<shown;i++){const [x,y]=writePoint(i);c.fillText(ink[i],x,y);}
    c.restore();
    const n=Math.min(Math.max(shown-1,0),Math.max(ink.length-1,0)),pos=writePoint(n);
    const release=climbClamp((progress-.72)/.28,0,1),sweep=release*release*(3-2*release);
    const px=writing&&!reduce?pos[0]+5+(386-pos[0]-5)*sweep:386;
    const py=writing&&!reduce?pos[1]-1+(297-pos[1])*sweep:296;
    c.save();c.translate(px,py);c.rotate(-.68);
    // Nickel nib, ink reservoir and the pocket clip catch the desk light.
    stroke('rgba(59,46,36,.23)',7,[2,2],[54,2]);
    polygon('#d2d7cd',[[0,0],[10,-2.7],[10,2.7]]);
    polygon(gradient(0,-3,0,3,[[0,'#162e39'],[.37,'#52818d'],[.56,'#263d47'],[1,'#182a31']]),[[9,-3],[53,-3],[56,-1.7],[56,1.7],[53,3],[9,3]]);
    stroke('#cfcdac',.9,[43,-2],[52,-2]);c.restore();
    if(writing&&!reduce){
      // The hand follows the point along the line, then returns to the margin.
      c.save();c.globalAlpha=1-sweep;c.translate(px+34,py-1+24*sweep);
      polygon('#243d47',[[20,11],[39,1],[72,29],[51,49],[23,36]]);
      const skin=gradient(0,-19,28,20,[[0,'#edcbb1'],[.46,'#c99b80'],[1,'#936b57']]);
      c.fillStyle=skin;c.beginPath();c.moveTo(24,27);c.quadraticCurveTo(2,22,-3,8);
      c.quadraticCurveTo(-8,-5,-14,-5);c.quadraticCurveTo(-21,-9,-18,-14);c.quadraticCurveTo(-13,-17,-5,-11);
      c.quadraticCurveTo(2,-22,9,-17);c.quadraticCurveTo(12,-23,19,-15);c.quadraticCurveTo(29,-12,34,3);c.quadraticCurveTo(42,15,24,27);c.fill();
      stroke('#996e5a',.85,[-4,1],[4,-7]);stroke('#996e5a',.85,[8,-9],[10,-2]);stroke('#e8c4a7',.8,[-17,-12],[-12,-10]);
      c.restore();
    }
    c.restore();
  }
  function drawLecture(canvas,t,course,seat,reduce,noteAt=-1){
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
    if(t<0){c.restore();drawLectureNotebook(c,w,h,course,seat,0,false,reduce);return;}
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
    const ink=noteAt<0?0:reduce||t>=LECTURE_END?1:climbClamp((t-noteAt)/1050,0,1);
    drawLectureNotebook(c,w,h,course,seat,ink,noteAt>=0&&ink<1,reduce);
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
    let seat='',state='seat',elapsed=0,frame=0,last=0,lastPaint=-1,step=-1,noteTaken=false,asked=false,noteAt=-1;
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
      noteTaken=true;noteAt=elapsed;note.disabled=true;detail.hidden=false;detail.textContent='ノート ｜ '+course.notes[0];
      render(true);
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
        drawLecture(canvas,elapsed,course,seat,reduce.matches,noteAt);lastPaint=elapsed;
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

  function open(core=window.__JUN_CORE,hub=window.__JUN_RPG,{commuteFromTown=false,calendarReturnDay=null}={}) {
    if(core?.mode!=='free'||!hub?.openSubView)return false;
    let alive=true,busy=false,stopCommute=null,stopLecture=null,stopLibrary=null,stopCafeteria=null,stopPhotoClub=null;
    hub.openSubView('尾道 ｜ 大学キャンパス',(body,refresh)=>{
      const today=currentDay(core.getSave());
      let notice='', listedDay=Number.isSafeInteger(calendarReturnDay)?Math.max(today,Math.min(today+6,calendarReturnDay)):today,
        view=commuteFromTown?'commute':'overview',topic=null,bikeAtGate=false,assessmentReport=null;
      function run(action,activity='') {
        if(!alive||busy)return;
        const lecture=view==='lecture';
        const assessment=view==='assessment'&&action.type==='assessment'&&topic?.id===action.courseId;
        const requestedAt=assessment?{day:currentDay(core.getSave()),slot:slotOf(core.getSave())}:null;
        busy=true;
        try {
          const q=quote(core.getSave(),action);
          const outcome=q.ok ? commit(core,q,n=>hub.advanceTimeSlot(n),text=>hub.addDiary(text)) : q;
          notice=(outcome.message || '')+(outcome.ok&&activity?' '+activity:'');
          if(outcome.ok){
            assessmentReport=assessment?{course:topic,answers:action.answers.slice(),score:q.score,pass:q.pass,added:outcome.added,at:requestedAt}:null;
            listedDay=currentDay(core.getSave());view=lecture?'lecture-result':assessmentReport?'assessment-result':'overview';topic=null;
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
        const hasAssessmentResult=view==='assessment-result'&&!!assessmentReport;
        const shell=node('section','om-pocket-sheet om-campus');
        shell.dataset.campusStatus=c.mode;
        shell.dataset.campusDay=c.day;
        const header=node('h2','','大学生活 ｜ '+c.regLabel);
        const announce=node('p','',notice);
        announce.id='campusStatus';announce.tabIndex=-1;
        announce.setAttribute('role','status');announce.setAttribute('aria-live','polite');
        if(view==='downhill'){
          body.replaceChildren(shell);body.scrollTop=0;
          stopCommute=campusCommute(shell,()=>{
            stopCommute=null;view='overview';paint();
            body.querySelector('#campusReturnBikeBtn')?.focus();
          },null,null,{downhill:true,onTown:()=>{
            bikeAtGate=false;stopCommute=null;hub.closeSubView();
          }});
          return;
        }
        if(view==='commute'){
          body.replaceChildren(shell);
          stopCommute=campusCommute(shell,()=>{
            stopCommute=null;view='overview';paint();
            (body.querySelector('#campusAttendBtn:not(:disabled)')||body.querySelector('#campusScheduleHeading'))?.scrollIntoView({block:'nearest'});
            (body.querySelector('#campusAttendBtn:not(:disabled)')||body.querySelector('#campusCommuteBtn'))?.focus({preventScroll:true});
          },()=>{
            stopCommute=null;view='library';paint();
          },()=>{
            stopCommute=null;view='cafeteria';paint();
          },{onPark:()=>{bikeAtGate=true;},onDownhill:()=>{
            stopCommute=null;view='downhill';paint();
          }});
          body.querySelector('#campusCommuteTitle')?.focus();
          return;
        }
        if(view==='library'){
          body.replaceChildren(shell);
          stopLibrary=campusLibrary(shell,core,()=>{
            stopLibrary=null;view='overview';paint();
            body.querySelector('#campusLibraryBtn')?.focus();
          });
          return;
        }
        if(view==='cafeteria'||view==='cafeteria-from-lecture'){
          const fromLecture=view==='cafeteria-from-lecture';
          const cafeteria=globalThis.__JUN_CAFETERIA;
          if(!cafeteria||!hub.createCampusMealCounter){view=fromLecture?'lecture-result':'overview';paint();return;}
          body.replaceChildren(shell);body.scrollTop=0;
          const options=hub.createCampusMealCounter(save);
          stopCafeteria=cafeteria.mount(shell,{
            counter:{availability:options.availability,settle:meal=>{
              const result=options.settle(meal);
              if(result.ok)refresh?.();
              return result;
            }}, mild:save.settings?.flashLevel==='mild',
            exitLabel:fromLecture?'受講結果に戻る':undefined,
            onExit:()=>{
              stopCafeteria=null;view=fromLecture?'lecture-result':'overview';paint();
              (fromLecture
                ?body.querySelector('#campusLectureLunchBtn')||body.querySelector('#campusLectureResultBackBtn')
                :body.querySelector('#campusCafeteriaBtn'))?.focus();
            }
          });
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
        if(view==='photo-club'){
          const photo=globalThis.__JUN_CAMPUS_PHOTO_CLUB;
          if(!photo||c.mode!=='active'||c.slot!==2){view='lecture-result';paint();return;}
          body.replaceChildren(shell);body.scrollTop=0;
          stopPhotoClub=photo.mount(shell,()=>{
            stopPhotoClub=null;view='lecture-result';paint();body.querySelector('#campusPhotoClubBtn')?.focus();
          });
          return;
        }
        if(hasAssessmentResult){
          const report=assessmentReport,course=report.course;
          const paper=node('section','om-pocket-card');
          paper.id='campusAssessmentReceipt';
          const style=node('style','',`
            #campusAssessmentReceipt{gap:.65rem;min-width:0;padding:clamp(.7rem,3vw,1rem)}
            #campusAssessmentReceipt .assessment-paper{background:#f5f1e6;color:#273b3b;border:1px solid #d6c9a9;border-radius:5px;padding:clamp(.65rem,3vw,1rem);box-shadow:0 4px 9px #0003}
            #campusAssessmentReceipt .assessment-paper p{color:#4c5450}
            #campusAssessmentReceipt .assessment-summary{display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap;border-block:1px solid #cbbfa4;padding:.65rem 0;margin:.5rem 0;color:#233f40}
            #campusAssessmentReceipt .assessment-score{font:700 clamp(1.8rem,9vw,2.65rem)/1 Georgia,serif;font-variant-numeric:tabular-nums}
            #campusAssessmentReceipt .assessment-mark{font-weight:750;border:2px solid currentColor;padding:.24rem .6rem;border-radius:4px;color:#27644e;white-space:nowrap}
            #campusAssessmentReceipt .assessment-mark.fail{color:#9a453b}
            #campusAssessmentReceipt .assessment-lines{margin:.45rem 0 0;padding:0;list-style:none}
            #campusAssessmentReceipt .assessment-lines li{border-top:1px solid #d9d0bc;padding:.5rem 0;overflow-wrap:anywhere}
            #campusAssessmentReceipt .assessment-lines li:first-child{border-top:0}
            #campusAssessmentReceipt .assessment-lines p{margin:.2rem 0;font-size:.84rem;color:#4c5450}
            #campusAssessmentReceipt .assessment-lines .assessment-answer-mark{font-weight:750;color:#27644e}
            #campusAssessmentReceipt .assessment-lines .assessment-answer-mark.fail{color:#9a453b}
          `);
          const title=node('h3','','課題の採点結果');title.id='campusAssessmentResultHeading';title.tabIndex=-1;
          const slip=node('div','assessment-paper');
          const heading=node('strong','','学修記録 ｜ '+course.title);
          const submitted=node('p','',dayText(report.at.day)+'　'+HOURS[report.at.slot]+' 提出');
          const summary=node('div','assessment-summary');
          const score=node('strong','assessment-score',report.score+' / '+course.questions.length);score.id='campusAssessmentScore';
          const mark=node('span','assessment-mark'+(report.pass?'':' fail'),report.pass?'合格':'不合格');mark.id='campusAssessmentMark';
          summary.append(score,mark);
          const earned=node('p','',report.pass?'今回の取得単位 ＋'+report.added+'　／　累計 '+c.credits+' / '+DEGREE
            :'今回は取得単位 0　／　明日から再提出できます。');
          const rows=node('ol','assessment-lines');rows.id='campusAssessmentReview';
          for(const [i,[question,choices,right]] of course.questions.entries()){
            const chosen=report.answers[i],correct=chosen===right;
            const line=node('li','');line.append(node('strong','',(i+1)+'. '+question),
              node('p','assessment-answer-mark'+(correct?'':' fail'),correct?'○ 正解':'× 不正解'),
              node('p','','あなたの回答：'+choices[chosen]));
            if(!correct)line.append(node('p','','正答：'+choices[right]));
            rows.append(line);
          }
          slip.append(heading,submitted,summary,earned,rows);
          const back=btn('campusAssessmentResultBackBtn','時間割・履修記録へ',()=>{
            if(!alive)return;assessmentReport=null;view='overview';paint();
            body.querySelector('#campusTomorrowBtn')?.focus();
          },'cyan');back.style.minHeight='44px';
          paper.append(style,title,announce,slip,back);
          const next=c.timetable.find(row=>row.slot===c.slot&&row.courseId);
          const action=next?{type:'attend',courseId:next.courseId}:null;
          if(c.mode==='active'&&action&&quote(save,action).ok){
            const direct=btn('campusAssessmentNextLectureBtn',HOURS[c.slot]+' '+next.title+' の教室へ',()=>{
              if(!alive)return;
              const availability=quote(core.getSave(),action);
              assessmentReport=null;
              if(availability.ok){view='lecture';topic=byId.get(action.courseId);notice='';}
              else{view='overview';notice=availability.message;}
              paint();
            },'gold');direct.style.minHeight='44px';
            paper.append(direct);
          }
          // Keep the actual overview controls below the result, including
          // the existing disabled/available course and graduation states.
          shell.append(header,paper);
        }
        if(view==='lecture-result'){
          const result=node('section','om-pocket-card');
          result.append(node('h3','','受講結果'),announce,
            btn('campusLectureResultBackBtn','時間割に戻る',()=>{
              view='overview';paint();body.querySelector('#campusTomorrowBtn')?.focus();
            },'cyan'));
          if(c.mode==='active'&&c.slot===1&&globalThis.__JUN_CAFETERIA&&
              hub.createCampusMealCounter&&!hub.createCampusMealCounter(save).availability()){
            result.append(btn('campusLectureLunchBtn','学食で昼食をとる',()=>{
              if(!alive)return;view='cafeteria-from-lecture';paint();
            },'cyan'));
          }
          if(c.mode==='active'&&c.office){
            result.append(btn('campusLectureLibraryBtn','大学附属図書館へ行く',()=>{
              if(!alive)return;view='library';paint();
            },'cyan'));
          }
          if(c.mode==='active'&&c.slot===2&&globalThis.__JUN_CAMPUS_PHOTO_CLUB){
            result.append(node('p','','13時の講義のあとは、17時台に写真部を見学できます。練習は無料で、受講結果に戻れます。'),
              btn('campusPhotoClubBtn','放課後の写真部を見学',()=>{if(!alive)return;view='photo-club';paint();},'cyan'));
          }
          shell.append(result);body.replaceChildren(shell);return;
        }
        if(!hasAssessmentResult)shell.append(header,announce);
        if(view==='overview'||hasAssessmentResult){
          shell.append(btn('campusCommuteBtn','久山田の坂を自転車で上る',()=>{view='commute';paint();},'cyan'),
            btn('campusLibraryBtn','大学附属図書館の入口へ',()=>{view='library';paint();},'cyan'));
          if(bikeAtGate)shell.append(btn('campusReturnBikeBtn','駐輪場から坂を下って街へ戻る',()=>{view='downhill';paint();},'cyan'));
          if(globalThis.__JUN_CAFETERIA)shell.append(btn('campusCafeteriaBtn','学生会館・学食へ',()=>{view='cafeteria';paint();},'cyan'));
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
        if(c.mode==='active'&&globalThis.__JUN_UI?.openCampusCalendar){
          scheduleCard.append(btn('campusPhoneAgendaBtn','スマホで明日の予定を見る',()=>{
            if(!alive)return;
            globalThis.__JUN_UI.openCampusCalendar(()=>open(core,hub,{calendarReturnDay:listedDay}));
          }));
        }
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
        if(hasAssessmentResult)body.scrollTop=0;
      }
      paint();
      if(calendarReturnDay!==null)body.querySelector('#campusPhoneAgendaBtn')?.focus();
    },()=>{stopCommute?.();stopLecture?.();stopLibrary?.();stopCafeteria?.();stopPhotoClub?.();alive=false;});
    return true;
  }

  globalThis.__JUN_CAMPUS=Object.freeze({courses,status,schedule,quote,commit,canVisit,label,open});
})();
