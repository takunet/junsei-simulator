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

  function open(core=window.__JUN_CORE,hub=window.__JUN_RPG) {
    if(core?.mode!=='free'||!hub?.openSubView)return false;
    let alive=true,busy=false;
    hub.openSubView('尾道 ｜ 大学キャンパス',(body,refresh)=>{
      let notice='', listedDay=currentDay(core.getSave()), view='overview', topic=null;
      function run(action) {
        if(!alive||busy)return;
        busy=true;
        try {
          const q=quote(core.getSave(),action);
          const outcome=q.ok ? commit(core,q,n=>hub.advanceTimeSlot(n),text=>hub.addDiary(text)) : q;
          notice=outcome.message || '';
          if(outcome.ok){
            listedDay=currentDay(core.getSave());view='overview';topic=null;
            refresh?.();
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
        shell.append(header,announce);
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
            const attend=btn('campusAttendBtn','この講義に出席',()=>run(action),'cyan');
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
    },()=>{alive=false;});
    return true;
  }

  globalThis.__JUN_CAMPUS=Object.freeze({courses,status,schedule,quote,commit,canVisit,label,open});
})();
