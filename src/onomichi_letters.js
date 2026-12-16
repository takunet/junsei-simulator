/* Offline Free Life letters from three fictional, existing residents.
 * Deterministic schedules and authored conversations. No save writes, random
 * numbers, tracking, or network calls; the hub owns the actual clock and diary. */
(() => {
  'use strict';

  const mail=[
    {
      id:'mio-ferry', name:'澪', initial:'澪', accent:'#9cdcdf', title:'渡船の音、聞いてみない？', firstDay:1, firstSlot:0,
      seasons:{
        春:'待合の窓に、海から戻ってきたツバメが止まっとったよ。',
        夏:'早い便だけは、風がまだぬるくなる前に向島へ出るんよ。',
        秋:'渡し船の窓で、傾いた日の光が二度揺れたよ。',
        冬:'窓の曇りに指で航路を描いたら、乗った子が続きを描いたんよ。'
      },
      intro:'始発のあとって、波だけが少し遅れて届くんよ。休憩に、よかったら一緒に聞いてみん？',
      dry:{place:'渡船場のベンチ',slots:[1,2]},rain:{place:'渡船の屋根付き待合',slots:[0,1]},
      options:[
        {id:'listen',say:'船の音を聞きたい。',then:'なら、人が降りたあとに待とう。橋板が閉じる音と、船が離れる音は別なんよ。',
          moment:'客の足音が止んでから、橋板の金具と、岸を離れる船の音を聞き分けた。',
          after:'音のこと覚えとる？ 今日も橋板が先に鳴って、そのあと波がベンチの下まで来た。'},
        {id:'map',say:'船の行き来を地図で見てみたい。',then:'古い時刻表の裏が空いとる。ぐるっと回る便は、鉛筆で別に描こうね。',
          moment:'古い時刻表の裏に、向島へ渡る線を澪と鉛筆で描いた。船のすれ違う所だけ二重線になった。',
          after:'あの地図、待合に置いてみたよ。今日は新しい鉛筆で、すれ違いの線を引き直した。'}
      ],
      skyLine:{fair:'風の向こうからもう一隻、ゆっくり渡ってきた。',rain:'屋根に落ちる雨と波の音が、重なっては離れた。'}
    },
    {
      id:'makoto-stall', name:'誠', initial:'誠', accent:'#f2bf8f', title:'店先の小さな札', firstDay:2, firstSlot:0,
      seasons:{
        春:'わけぎの箱を開けたとこじゃ。春は青いものを手前に置きたくなる。',
        夏:'暑いから、今日は涼しげな青い札と白い札を出してみたよ。',
        秋:'今朝はしめじの箱が届いた。茶色い札が、色でまぎれてしまうな。',
        冬:'土の付いた箱に、黄色いレモンが混じっとった。店先が少し明るくなる。'
      },
      intro:'店を開ける前に、札を並べ替えたい。買い物じゃないから、手ぶらで顔を出してくれればええよ。',
      dry:{place:'商店街の店先',slots:[0,1]},rain:{place:'商店街の屋根の下',slots:[0,1]},closed:'火',
      options:[
        {id:'sign',say:'手描きの札を見せてください。',then:'字を書く人より、遠くから読む人を考えるんじゃ。いっぺん向かいまで離れて見てくれるか。',
          moment:'通りの向かいまで下がり、字が埋もれる札を一枚だけ差し替えた。',
          after:'昨日見てもろた札、遠くから見えたよ。いつも値段を聞いてくれるお客さんが、そのまま品を選んでくれた。'},
        {id:'crate',say:'木箱を並べるのを手伝います。',then:'奥の小さい木箱から頼む。古い印が底にあるんじゃ。向きだけ、そろえんでもええよ。',
          moment:'底の印を見ながら木箱を組み替え、霧の中でも迷わないよう通り道を一本空けた。',
          after:'通りの空け方を覚えとったよ。今朝は空いた所をミカンが一番に横切った。'}
      ],
      skyLine:{fair:'店先の影が細い間に、最初の客が来た。',rain:'飛び石を踏んで、雨を避けながら一つずつ置き直した。'}
    },
    {
      id:'ritsu-photo', name:'律', initial:'律', accent:'#f0a9b5', title:'写真の余白、どっちがいい？', firstDay:3, firstSlot:2,
      seasons:{
        春:'坂の端に花びらが一列だけ残ってた。撮ったら線路みたいに見えたよ。',
        夏:'日が長いと、坂の影は遅くまで帰ってこない。今日は少し待ってみる。',
        秋:'夕方の線路に、橙色と青が向かい合う時間があった。',
        冬:'坂の窓が早く灯るようになった。ガラスに、まだ海の色がうっすら残る。'
      },
      intro:'同じ坂なのに、何を残すかで全然違う写真になる。暗くなる前に、二枚だけ一緒に選んでくれない？',
      dry:{place:'坂の途中の踊り場',slots:[2,3]},rain:{place:'地域文庫の窓辺',slots:[1,2]},
      options:[
        {id:'light',say:'窓の明かりを残したい。',then:'うん、消えそうなほうから見よう。ガラスの端に映る灯りも一枚に入れてみる。',
          moment:'雨戸の縁に残る灯りとガラスへ映った灯りを見比べ、一枚を選んだ。',
          after:'余白に窓の灯りがある方を一枚目にしたよ。写真を並べると、最初にあの窓を見るんだ。'},
        {id:'line',say:'線路の伸びる方を選びたい。',then:'じゃあ目線を少し下げよう。柵の隙間を通して、曲がる手前まで入れてみる。',
          moment:'律が構える高さを変え、線路の先が一度だけ見えるところでシャッターを切った。',
          after:'線路の写真を入口に置いたよ。柵のあいだから少しだけ見えたあの先、別の日にも見てみたいな。'}
      ],
      skyLine:{fair:'カメラをしまってから、坂の上まで歩いて戻った。',rain:'濡れた通りがガラスに映って、写真がもう一枚あるようだった。'}
    }
  ];
  const threads=Object.freeze(mail.map(m=>Object.freeze({
    ...m,seasons:Object.freeze(m.seasons),dry:Object.freeze({...m.dry,slots:Object.freeze(m.dry.slots)}),
    rain:Object.freeze({...m.rain,slots:Object.freeze(m.rain.slots)}),options:Object.freeze(m.options.map(Object.freeze)),
    skyLine:Object.freeze(m.skyLine)
  })));
  const lookup=id=>typeof id==='string'?threads.find(v=>v.id===id)||null:null;
  const daysToMeet=3;
  const labels=['09:00','13:00','17:00','21:00'];
  const states={
    new:'新着',read:'既読・未返信',invited:'返信済み・待ち合わせ',declined:'今回は見送り',
    expired:'予定期間終了',met:'会いました',follow:'追伸・新着',archived:'交流の記録'
  };
  const dayGuard=(value,min,max)=>Number.isSafeInteger(value) && value>=min&&value<=max?value:0;
  function read(raw,day) {
    const items=Object.create(null);
    for (const msg of threads) {
      const r=raw?.items?.[msg.id];
      const seen=dayGuard(r?.seen,msg.firstDay,day);
      if (!seen) continue;
      const reply=msg.options.find(o=>o.id===r.reply)?.id||null;
      const replied=reply?dayGuard(r.replied,seen,day):0;
      const done=replied?dayGuard(r.done,replied,Math.min(day,replied+daysToMeet)):0;
      const decline=done?0:dayGuard(r.decline,replied||seen,day);
      const after=done?dayGuard(r.after,done+1,day):0;
      items[msg.id]={seen,reply:replied?reply:null,replied,done,decline,after,rain:Boolean(done&&r.rain===true)};
    }
    return {version:1,items};
  }
  const arrived=(m,ctx)=>ctx.day>m.firstDay||(ctx.day===m.firstDay&&ctx.slot>=m.firstSlot);
  function phase(m,ctx) {
    const row=ctx.state.items[m.id];
    if(!row)return arrived(m,ctx)?'new':null;
    if(row.done)return ctx.day===row.done?'met':row.after?'archived':'follow';
    if(row.decline)return 'declined';
    if(row.replied)return ctx.day>row.replied+daysToMeet?'expired':'invited';
    return 'read';
  }
  function unseen(ctx) { return threads.filter(m=>['new','follow'].includes(phase(m,ctx))).length; }
  const weather=(v,d)=>String(v.calendar(d)?.weather||'').includes('雨');
  const dated=(v,d)=>v.calendar(d)?.date?.label||'DAY '+d;
  function meeting(m,ctx) {
    const row=ctx.state.items[m.id];
    const rain=weather(ctx,ctx.day), today=m[rain?'rain':'dry'];
    const closed=ctx.calendar(ctx.day)?.weekday===m.closed&&!!m.closed;
    const deadline=row.replied+daysToMeet;
    let next=null;
    for(let day=ctx.day;day<=deadline&&!next;day++){
      const c=ctx.calendar(day);
      if(m.closed && c?.weekday===m.closed)continue;
      const plan=m[weather(ctx,day)?'rain':'dry'];
      const slot=plan.slots.find(i=>day>ctx.day||i>=ctx.slot);
      if(slot!==undefined)next={day,slot,place:plan.place};
    }
    return {place:today.place,slots:today.slots,deadline,closed,next,
      ok:!closed&&today.slots.includes(ctx.slot)&&phase(m,ctx)==='invited'};
  }
  function step(ctx,id,action,replyId) {
    const msg=lookup(id);
    if(!msg)return null;
    const status=phase(msg,ctx), prior=ctx.state.items[id];
    let result, diary='', spendsTime=false;
    if(action==='open'&&status==='new'){
      result={seen:ctx.day,reply:null,replied:0,done:0,decline:0,after:0,rain:false};
    }else if(action==='open'&&status==='follow'){
      result={...prior,after:ctx.day};
    }else if(action==='reply'&&status==='read'&&msg.options.some(o=>o.id===replyId)){
      result={...prior,reply:replyId,replied:ctx.day};
    }else if(action==='decline'&&['read','invited'].includes(status)){
      result={...prior,decline:ctx.day};
    }else if(action==='visit'&&status==='invited'&&meeting(msg,ctx).ok){
      const choice=msg.options.find(o=>o.id===prior.reply);
      const rain=weather(ctx,ctx.day);
      result={...prior,done:ctx.day,rain};
      diary='まちの受信箱｜'+msg.name+'：'+choice.moment+msg.skyLine[rain?'rain':'fair'];
      spendsTime=true;
    }else return null;
    return {state:{version:1,items:{...ctx.state.items,[id]:result}},diary,spendsTime};
  }
  function preview(ctx) {
    const fresh=unseen(ctx);
    return `<section class="port-board port-letter-launch" aria-label="まちの受信箱">
      <div><b>まちの受信箱</b><small>${fresh?fresh+'件の新着':'新着なし'}　／　待ち合わせと追伸</small></div>
      <button id="port-letter-inbox">開く</button></section>`;
  }
  const mark=m=>`<span class="port-letter-sender" style="--letter-color:${m.accent}" aria-hidden="true">${m.initial}</span>`;
  function inbox(ctx) {
    const rows=threads.map(m=>({m,status:phase(m,ctx)})).filter(v=>v.status)
      .sort((a,b)=>Number(['new','follow'].includes(b.status))-Number(['new','follow'].includes(a.status)));
    return `<section class="port-board port-letter-inbox" aria-labelledby="port-letter-title">
      <div class="port-title"><h3 id="port-letter-title" tabindex="-1">まちの受信箱</h3><span>${unseen(ctx)}件の新着</span></div>
      <p>季節や時間で届く便りです。いつもの住民名簿や会話は下のボタンから開けます。</p>
      <div class="port-letter-list">${rows.map(({m,status})=>`<button id="port-letter-thread-${m.id}" data-letter-phase="${status}">
        ${mark(m)}<span><b>${m.title}</b><small>${m.name} ／ ${states[status]}</small></span></button>`).join('')||'<p>今は便りがありません。朝や夕方に、またのぞいてください。</p>'}</div>
      <button id="port-letter-contacts">住民名簿へ戻る</button></section>`;
  }
  function thread(ctx,m) {
    const status=phase(m,ctx), row=ctx.state.items[m.id];
    if(!row||!status)return inbox(ctx);
    const choice=m.options.find(o=>o.id===row.reply);
    const season=ctx.calendar(row.seen)?.season;
    const detail=choice?`<p class="port-letter-bubble port-letter-mine"><small>あなたの返信 ／ ${dated(ctx,row.replied)}</small>${choice.say}</p>
      <p class="port-letter-bubble"><small>${m.name}</small>${choice.then}</p>`:'';
    let action='';
    if(status==='read') action=`<div class="port-letter-actions">
      ${m.options.map(o=>`<button id="port-letter-reply-${o.id}">${o.say}</button>`).join('')}
      <button id="port-letter-decline">今回は見送る</button></div>`;
    if(status==='invited'){
      const a=meeting(m,ctx);
      action=`<div class="port-letter-plan" role="status"><b>${a.ok?'今、会えます':'今の時間は待ち合わせできません'}</b>
        <p>${a.closed?'今日はお休みです。':a.place+' ／ '+a.slots.map(i=>labels[i]).join('・')}</p>
        <p>${a.next&&!a.ok?'次の候補：'+dated(ctx,a.next.day)+' '+labels[a.next.slot]+'　'+a.next.place:'予定は '+dated(ctx,a.deadline)+' まで。'}</p></div>
        <div class="port-letter-actions"><button id="port-letter-visit" class="port-yes" ${a.ok?'':'disabled'}>会いに行く（約4時間）</button>
        <button id="port-letter-decline">今回は見送る</button></div>`;
    }
    if(status==='expired')action='<p class="port-letter-plan">予定の期間が終わりました。前の返信は残っています。</p>';
    if(status==='declined')action='<p class="port-letter-plan">今回は見送りました。既存の関係や会話の記録には影響しません。</p>';
    if(row.done&&choice)action=`<p class="port-letter-plan"><b>${dated(ctx,row.done)}の記録</b><br>${choice.moment}${m.skyLine[row.rain?'rain':'fair']}</p>
      ${status==='met'?'<p>次の朝には、新しい便りが届くことがあります。</p>':
        `<p class="port-letter-bubble"><small>${m.name}の追伸 ／ ${dated(ctx,row.done+1)}${row.after?'（既読）':''}</small>${choice.after}</p>`}`;
    return `<section class="port-board port-letter-thread" data-letter-phase="${status}" aria-labelledby="port-letter-title">
      <header>${mark(m)}<div><h3 id="port-letter-title" tabindex="-1">${m.title}</h3>
        <small>${m.name} ／ ${states[status]}</small></div></header>
      <p class="port-letter-bubble"><small>${m.name} ／ ${dated(ctx,row.seen)}</small>${m.seasons[season]||m.seasons.春}${m.intro}</p>
      ${detail}${action}
      <button id="port-letter-inbox">受信箱へ戻る</button>
    </section>`;
  }
  window.__JUN_LETTERS=Object.freeze({threads,lookup,read,phase,unseen,step,preview,inbox,thread});
})();
