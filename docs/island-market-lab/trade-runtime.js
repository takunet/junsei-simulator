/* A finite, invented market for the game only. No real quote, order, currency or wallet API.
 * The pure replay is the sole authority. IndexedDB stores only a versioned action history.
 */
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_ISLAND_MARKET=api;
})(typeof globalThis==='object'?globalThis:this,function(root){
  'use strict';
  const PRICES=Object.freeze([124,127,123,123,120,125,126]);
  const NEWS=Object.freeze([
    ['灯砂港、定期船に戻る','霧で減便していた島間の定期船が通常運航に戻った。'],
    ['工房の灯具が出荷期に','灯砂島の工房が、灯具を澪貝島へまとめて出荷した。'],
    ['澪貝島の朝市が再開','桟橋の補修が終わり、貝細工と干し果実の市場が再開した。'],
    ['観測所は強い海風を記録','海峡の一部で小舟の航行が見合わせとなった。記録値は前日と同じ。'],
    ['島間の倉庫に共同便','両島の商組合が、共同倉庫へ最初の便を送った。'],
    ['灯砂島で霧灯祭','港の広場で灯具職人の展示が始まった。'],
    ['霧月の記録を締める','両島の市場記録係が、この週の日別記録を掲示した。']
  ]);
  const SIZES=Object.freeze([100,500,750,1000]),INITIAL=10000,MAX_EVENTS=18;
  const DB_NAME='junsei.island-market.trade.v1',STORE='runs',KEY='active';
  const own=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===keys.slice().sort().join('|');
  const state0=()=>({day:12,balance:INITIAL,position:null,openedToday:false,ended:false,lastSettlement:null,history:[]});
  const price=s=>PRICES[s.day-12];
  const margin=(entry,quantity)=>Math.ceil(entry*quantity/10);
  function metrics(s){
    const p=s.position,unrealized=p?(price(s)-p.entry)*p.quantity*p.direction:0;
    const equity=s.balance+unrealized,required=p?p.required:0;
    // Integer hundredths of one percent. Equity/required is not a payout rule.
    return {unrealized,equity,required,maintenance:required?Math.floor(equity*10000/required):null};
  }
  function validAction(a){
    return own(a,['type','direction','quantity'])&&a.type==='open'&&[1,-1].includes(a.direction)&&SIZES.includes(a.quantity) ||
      own(a,['type'])&&['close','advance'].includes(a.type);
  }
  const reject=code=>({ok:false,code});
  function settle(s,reason){
    const p=s.position,m=metrics(s),raw=m.equity;
    const result={type:'settlement',reason,day:s.day,direction:p.direction,quantity:p.quantity,entry:p.entry,exit:price(s),required:p.required,pnl:m.unrealized,
      rawBalance:raw,balance:Math.max(0,raw),shortfall:Math.max(0,-raw)};
    return {...s,balance:result.balance,position:null,lastSettlement:result,history:s.history.concat(result)};
  }
  function apply(s,a){
    if(!validAction(a))return reject('invalid');
    if(s.ended)return reject('ended');
    if(a.type==='open'){
      if(s.position)return reject('position');
      if(s.openedToday)return reject('once');
      const entry=price(s),required=margin(entry,a.quantity);
      if(s.balance<required)return reject('margin');
      const p={day:s.day,direction:a.direction,quantity:a.quantity,entry,required};
      return {ok:true,state:{...s,position:p,openedToday:true,history:s.history.concat({type:'open',...p})}};
    }
    if(a.type==='close'){
      if(!s.position)return reject('no-position');
      return {ok:true,state:settle(s,'manual')};
    }
    if(s.day>=18)return reject('ended');
    const day=s.day+1;
    let next={...s,day,openedToday:false,history:s.history.concat({type:'advance',day,price:PRICES[day-12]})};
    if(next.position&&metrics(next).equity<next.position.required)next=settle(next,'margin');
    if(day===18){
      if(next.position)next=settle(next,'deadline');
      next={...next,ended:true};
    }
    return {ok:true,state:next};
  }
  function newRecord(run){
    if(typeof run!=='string'||!/^[a-f0-9]{32}$/.test(run))throw Error('invalid run');
    return {version:1,run,rev:0,events:[]};
  }
  function replay(record){
    if(record&&typeof record==='object'&&Number.isInteger(record.version)&&record.version>1)return reject('future');
    if(!own(record,['version','run','rev','events'])||record.version!==1||typeof record.run!=='string'||!/^[a-f0-9]{32}$/.test(record.run)||
      !Number.isSafeInteger(record.rev)||record.rev<0||record.rev>MAX_EVENTS||!Array.isArray(record.events)||record.events.length!==record.rev)return reject('broken');
    let s=state0();
    for(const a of record.events){
      const r=apply(s,a);if(!r.ok)return reject('broken');s=r.state;
    }
    return {ok:true,state:s};
  }
  function append(record,action){
    const r=replay(record);if(!r.ok)return r;
    if(record.rev>=MAX_EVENTS)return reject('ended');
    const result=apply(r.state,action);if(!result.ok)return result;
    const event=action.type==='open'?{type:'open',direction:action.direction,quantity:action.quantity}:{type:action.type};
    return {ok:true,record:{version:1,run:record.run,rev:record.rev+1,events:record.events.concat(event)},state:result.state};
  }
  function randomRun(){
    const a=new Uint8Array(16);
    if(!root.crypto?.getRandomValues)throw Error('no secure random');
    root.crypto.getRandomValues(a);
    return Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');
  }
  const same=(a,b)=>a.run===b.run&&a.rev===b.rev&&JSON.stringify(a.events)===JSON.stringify(b.events);
  function openRepository(){
    return new Promise((resolve,rejectOpen)=>{
      let req;
      try{req=root.indexedDB.open(DB_NAME,1);}catch(e){rejectOpen(e);return;}
      req.onupgradeneeded=e=>{if(e.oldVersion===0)req.result.createObjectStore(STORE);};
      req.onerror=()=>rejectOpen(req.error||Error('database error'));
      req.onblocked=()=>rejectOpen(Error('database blocked'));
      req.onsuccess=()=>{
        const db=req.result;db.onversionchange=()=>db.close();
        function access(op,expected,action){
          return new Promise((done,fail)=>{
            let tx;
            try{tx=db.transaction(STORE,'readwrite');}catch(e){fail(e);return;}
            const st=tx.objectStore(STORE),get=st.get(KEY),key=st.getKey(KEY);let result;
            tx.oncomplete=()=>done(result);
            tx.onabort=tx.onerror=()=>fail(tx.error||Error('write aborted'));
            key.onsuccess=()=>{
              try{
                let current=get.result;
                // get() alone cannot distinguish absence from an existing undefined value.
                if(key.result!==undefined&&current===undefined){result=reject('broken');return;}
                if(key.result===undefined){
                  if(op!=='load'){result=reject('conflict');return;}
                  current=newRecord(randomRun());st.put(current,KEY);
                }
                const r=replay(current);
                if(!r.ok){result=r;return;}
                const snap={ok:true,record:current,state:r.state};
                if(op==='load'){result=snap;return;}
                const e=replay(expected);
                if(!e.ok||!same(current,expected)){result={ok:false,code:'conflict',current:snap};return;}
                if(op==='reset'){
                  if(action!==true){result=reject('confirm');return;}
                  const next=newRecord(randomRun());st.put(next,KEY);result={ok:true,record:next,state:state0()};return;
                }
                const next=append(current,action);
                if(!next.ok){result={...next,current:snap};return;}
                st.put(next.record,KEY);result=next;
              }catch(e){try{tx.abort();}catch(_){}fail(e);}
            };
          });
        }
        resolve(Object.freeze({load:()=>access('load',null,null),commit:(expected,action)=>access('commit',expected,action),
          reset:(expected,confirmed)=>access('reset',expected,confirmed),close:()=>db.close()}));
      };
    });
  }
  const money=n=>{const a=Math.abs(n);return (n<0?'−':'')+Math.floor(a/100)+'.'+String(a%100).padStart(2,'0');};
  const signed=n=>n>0?'＋'+money(n):money(n);
  const reason={manual:'当日決済',margin:'強制決済',deadline:'期限決済'};
  const errors={invalid:'操作に誤りがあります。',ended:'霧月18日で取引は終了しました。',position:'すでに建玉があります。',once:'新規建玉は1日1回までです。',margin:'必要証拠金が残高を超えています。', 'no-position':'決済できる建玉がありません。',conflict:'別の画面で記録が更新されました。内容を確認してからもう一度操作してください。',broken:'保存記録が破損しています。安全のため書き換えません。',future:'新しい形式の保存記録です。この版では書き換えません。',confirm:'初期化の確認が必要です。'};
  const style=`
  #islandTrade{--it-ink:#eaf6f4;--it-muted:#b3cbc8;--it-gold:#f2d18a;--it-border:#416568;width:min(100%,620px);margin:0 auto;min-width:0;color:var(--it-ink);font:600 14px/1.48 system-ui,sans-serif;padding:6px 3px 16px;}
  #islandTrade *{box-sizing:border-box}#islandTrade h2,#islandTrade h3,#islandTrade p{margin:0}
  #islandTrade .it-banner{padding:12px;border:1px solid #52716e;border-radius:12px;background:linear-gradient(140deg,#123a40,#0a252c);margin-bottom:9px}
  #islandTrade .it-kicker{font-size:11px;letter-spacing:.08em;color:var(--it-gold)}#islandTrade h2{font-size:clamp(20px,6vw,27px);line-height:1.25;margin:4px 0}
  #islandTrade .it-sub{font-size:11px;color:var(--it-muted)}
  #islandTrade .it-card{margin-top:8px;padding:11px;border:1px solid var(--it-border);border-radius:11px;background:#10272f}
  #islandTrade .it-top{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
  #islandTrade .it-price{font:800 clamp(28px,9vw,38px)/1.1 system-ui,sans-serif;color:var(--it-gold);font-variant-numeric:tabular-nums}
  #islandTrade .it-unit{font-size:11px;color:#c1d4d0}
  #islandTrade .it-day{white-space:nowrap;background:#0b1d22;border:1px solid #577371;border-radius:7px;padding:5px 8px;font-size:12px;color:#def0e9}
  #islandTrade svg{display:block;width:100%;height:auto;margin-top:8px;background:#0a2027;border-radius:7px}
  #islandTrade .it-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:8px 0 0}
  #islandTrade .it-stats>div{padding:8px 7px;background:#0a1c24;border:1px solid #39585d;border-radius:8px;min-width:0}
  #islandTrade .it-stats span{display:block;color:var(--it-muted);font-size:11px}
  #islandTrade .it-stats strong{display:block;font-size:clamp(19px,5.5vw,25px);font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
  #islandTrade .it-positive{color:#9ce6c7}#islandTrade .it-negative{color:#ffc0aa}#islandTrade .it-neutral{color:#e8e9dd}
  #islandTrade h3{font-size:15px;color:var(--it-gold);margin-bottom:6px}
  #islandTrade .it-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:7px}
  #islandTrade button,#islandTrade select{width:100%;min-width:0;min-height:46px;padding:6px;font:700 14px/1.25 system-ui,sans-serif;color:#f1f6ed;background:#16363e;border:1px solid #779c96;border-radius:8px;touch-action:manipulation}
  #islandTrade button:focus-visible,#islandTrade select:focus-visible,#islandTrade summary:focus-visible{outline:2px solid #ffda90;outline-offset:2px}
  #islandTrade button:disabled{opacity:.45;cursor:default}
  #islandTrade button[aria-pressed="true"]{border:2px solid #f2d18a;color:#fff2c5;background:#27514b}
  #islandTrade #itOpen,#islandTrade #itAdvance{background:#d5b978;color:#2b271b;border-color:#f4dba1;font-weight:900}
  #islandTrade #itClose{background:#503d38;border-color:#ba8b6d}
  #islandTrade .it-quote{padding:7px;background:#0a2026;border-radius:7px;margin-top:7px;color:#c9ded8;font-size:12px}
  #islandTrade .it-label{display:flex;align-items:center;gap:8px;margin-top:7px;font-size:12px;color:var(--it-muted)}#islandTrade .it-label select{flex:1}
  #islandTrade .it-position{font-variant-numeric:tabular-nums;font-size:13px;line-height:1.55}
  #islandTrade .it-settle{border-left:3px solid #d8ba77;padding:8px;background:#0b2128;border-radius:5px;font-size:12px;margin-top:8px}
  #islandTrade .it-status{min-height:1.65em;font-size:12px;color:#ffdc99;margin-top:8px}
  #islandTrade details{margin-top:8px}#islandTrade summary{min-height:44px;padding:10px 2px;cursor:pointer;color:#bddecf}
  #islandTrade ol{padding-left:20px;margin:5px 0;font-size:12px;color:#c5dcd6}#islandTrade li{padding:3px 0}
  #islandTrade .it-reset{display:grid;gap:5px;margin-top:7px}#islandTrade #itReset{background:#233b3b;font-size:12px}
  #islandTrade .it-confirm{padding:8px;border:1px solid #b17f57;border-radius:7px;background:#382c27;color:#ffe4c4;font-size:12px}
  @media(max-width:350px){#islandTrade .it-card{padding:8px}#islandTrade .it-stats>div{padding:6px}#islandTrade .it-banner{padding:10px}}
  `;
  function chart(s){
    const count=s.day-11,points=PRICES.slice(0,count).map((v,i)=>[30+i*52,103-(v-118)*7]);
    return '<svg id="itChart" viewBox="0 0 370 134" role="img" aria-label="霧月12日から'+s.day+'日の架空相場。'+PRICES.slice(0,count).map(v=>money(v)).join('、')+'貝粒"><path d="M12 33H353 M12 68H353 M12 103H353" stroke="#416167" stroke-width="1"/><text x="4" y="28" fill="#b4c8c5" font-size="11">1.28</text><text x="4" y="99" fill="#b4c8c5" font-size="11">1.18</text>'+(points.length>1?'<polyline fill="none" stroke="#a4e6d2" stroke-width="3" points="'+points.map(p=>p.join(',')).join(' ')+'"/>':'')+
      points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===points.length-1?5:3)+'" fill="'+(i===points.length-1?'#f5d184':'#a4e6d2')+'"/>').join('')+
      PRICES.map((_,i)=>'<text x="'+(30+i*52)+'" y="125" text-anchor="middle" fill="#b4c8c5" font-size="13">'+(12+i)+'</text>').join('')+'</svg>';
  }
  function mount(host){
    if(!host?.ownerDocument)return null;
    let repo=null,snap=null,disposed=false,busy=true,notice='記録を読み込んでいます…',direction=1,quantity=100,armed=false,lastAction='',lastAt=-Infinity;
    const doc=host.ownerDocument,win=doc.defaultView||root;
    const section=doc.createElement('section');section.id='islandTrade';section.setAttribute('aria-label','架空通貨の練習取引');
    const sheet=doc.createElement('style');sheet.textContent=style;host.replaceChildren(sheet,section);
    function render(){
      if(disposed)return;
      const focus=doc.activeElement?.id,header='<header class="it-banner"><p class="it-kicker">凪環諸島 ／ ゲーム専用の仮想取引</p><h2>島通貨の架空取引</h2><p class="it-sub">灯片と貝粒の架空市場。本編の財布・時刻とは分離され、実資金・実注文・換金・実データはありません。</p></header>';
      if(!snap){
        section.innerHTML=header+'<div class="it-card"><p class="it-status" role="status" id="itStatus">'+notice+'</p>'+(!busy?'<button type="button" id="itRecoveryReload">保存記録を読み直す</button>':'')+'</div>';return;
      }
      const s=snap.state,m=metrics(s),q=price(s),delta=s.day===12?null:q-PRICES[s.day-13],news=NEWS[s.day-12],
        required=margin(q,quantity),blocked=s.ended?'ended':s.position?'position':s.openedToday?'once':required>s.balance?'margin':null;
      const off=v=>v?' disabled':'',cls=v=>v>0?'it-positive':v<0?'it-negative':'it-neutral',
        metric=(title,id,value,kind='')=>'<div><span>'+title+'</span><strong id="'+id+'" class="'+kind+'">'+value+'</strong></div>';
      const p=s.position,last=s.lastSettlement;
      const history=s.history.map(h=>h.type==='open'?'霧月'+h.day+'日 '+(h.direction===1?'買い':'売り')+' '+h.quantity+'口／建値 '+money(h.entry):
        h.type==='advance'?'霧月'+h.day+'日 市況 '+money(h.price):'霧月'+h.day+'日 '+reason[h.reason]+' '+signed(h.pnl)+'／残高 '+money(h.balance)+(h.shortfall?'（不足 '+money(h.shortfall)+'）':''));
      section.innerHTML=header+'<section class="it-card"><div class="it-top"><div><div class="it-unit">灯片1枚 = 貝粒</div><div class="it-price" id="itPrice">'+money(q)+'</div><div class="it-unit">前日比 '+(delta===null?'—':signed(delta))+'</div></div><span class="it-day" id="itDay">霧月'+s.day+'日 '+(s.ended?'終了':(s.day-11)+'/7')+'</span></div>'+chart(s)+'</section>'+
        '<section class="it-card" aria-label="専用仮想口座"><h3>専用仮想口座 <small style="color:#b3cbc8">貝粒</small></h3><div class="it-stats">'+
        metric('残高','itBalance',money(s.balance))+metric('有効額','itEquity',money(m.equity),cls(m.unrealized))+metric('必要証拠金','itMargin',p?money(m.required):'—')+metric('維持率','itMaintenance',p?money(m.maintenance)+'%':'—',p&&m.equity<m.required?'it-negative':'')+'</div>'+
        '<div class="it-position" id="itPosition" style="margin-top:8px">'+(p?(p.direction===1?'買い':'売り')+' '+p.quantity+'口 ｜ 建値 '+money(p.entry)+' ｜ 評価損益 <strong class="'+cls(m.unrealized)+'" id="itPnL">'+signed(m.unrealized)+'</strong>':'建玉なし')+'</div>'+
        (last?'<div class="it-settle" id="itSettlement"><strong>'+reason[last.reason]+'・霧月'+last.day+'日</strong> ｜ '+(last.direction===1?'買い':'売り')+' '+last.quantity+'口<br>損益 '+signed(last.pnl)+' ／ 決済後残高 '+money(last.balance)+'<br>不足額 '+money(last.shortfall)+'（本編の借金・資産には反映されません）</div>':'')+'</section>'+
        '<section class="it-card" aria-label="操作"><h3>新規建玉 <small style="color:#b3cbc8">1日1回・最大1件</small></h3><div class="it-row"><button id="itBuy" type="button" aria-pressed="'+(direction===1)+'"'+off(busy||s.ended||!!p)+'>買い</button><button id="itSell" type="button" aria-pressed="'+(direction===-1)+'"'+off(busy||s.ended||!!p)+'>売り</button></div>'+
        '<label class="it-label" for="itQuantity">数量（口）<select id="itQuantity"'+off(busy||s.ended||!!p)+'>'+SIZES.map(n=>'<option value="'+n+'"'+(n===quantity?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
        '<p class="it-quote" id="itQuote">建値 '+money(q)+' ／ 必要証拠金 '+money(required)+' 貝粒'+(blocked?' ｜ '+errors[blocked]:'')+'</p>'+
        '<button id="itOpen" type="button" style="margin-top:7px"'+off(busy||!!blocked)+'>新規建玉を開く</button><div class="it-row"><button id="itClose" type="button"'+off(busy||!p||s.ended)+'>当日決済</button><button id="itAdvance" type="button"'+off(busy||s.ended)+'>'+(s.day===17?'18日へ・期限終了':'翌日へ')+'</button></div>'+
        '<p class="it-sub" style="margin-top:7px">建値で必要証拠金を固定。日付が進み、有効額が必要証拠金を下回ると強制決済。18日で終了します。</p><p id="itStatus" class="it-status" role="status" aria-live="polite">'+notice+'</p></section>'+
        '<section class="it-card"><h3>今日の島ニュース</h3><p>'+news[0]+'</p><p class="it-sub">'+news[1]+'</p><details><summary>今回の履歴・記録の管理</summary><ol>'+history.map(h=>'<li>'+h+'</li>').join('')+'</ol><div class="it-reset"><button id="itReload" type="button"'+off(busy)+'>保存記録を読み直す</button><button id="itReset" type="button"'+off(busy)+'>新しい記録を始める</button>'+
        (armed?'<div class="it-confirm">この架空取引の記録だけを初期化します。本編セーブは変更しません。<div class="it-row"><button id="itResetConfirm" type="button"'+off(busy)+'>確認して初期化</button><button id="itResetCancel" type="button"'+off(busy)+'>取消</button></div></div>':'')+'</div></details></section>';
      if(focus){const next=section.querySelector('#'+focus);if(next&&!next.disabled)try{next.focus({preventScroll:true});}catch(_){}}
    }
    function acceptResult(result,success){
      if(result.ok){snap=result;notice=success;return;}
      if(result.current)snap=result.current;
      if(result.code==='broken'||result.code==='future')snap=null;
      notice=errors[result.code]||'記録を変更できませんでした。';
    }
    async function mutate(action,reset=false){
      if(busy||!snap||disposed)return;
      const key=reset?'reset':action.type,now=win.performance.now();
      if(key===lastAction&&now-lastAt<350)return;
      lastAction=key;lastAt=now;busy=true;armed=false;notice='記録中…';const expected=snap.record;render();
      try{
        const result=reset?await repo.reset(expected,true):await repo.commit(expected,action);
        if(disposed)return;acceptResult(result,reset?'新しい仮想口座を作成しました。':action.type==='advance'&&result.ok&&result.state.ended?'霧月18日で終了しました。':'記録を保存しました。');
      }catch(_){if(!disposed)notice='保存できませんでした。記録を読み直してください。';}
      finally{if(!disposed){busy=false;render();}}
    }
    async function reload(){
      if(disposed)return;busy=true;armed=false;notice='記録を読み込んでいます…';render();
      try{if(!repo)repo=await openRepository();if(disposed){repo.close();return;}const result=await repo.load();if(!disposed)acceptResult(result,'仮想口座を読み込みました。');}
      catch(_){if(!disposed){repo?.close();repo=null;snap=null;notice='専用の保存領域を開けません。取引は実行しません。';}}
      finally{if(!disposed){busy=false;render();}}
    }
    const click=e=>{
      const id=e.target.closest('button')?.id;if(!id||busy)return;if(id==='itRecoveryReload'){reload();return;}if(!snap)return;
      if(id==='itBuy'||id==='itSell'){direction=id==='itBuy'?1:-1;render();}
      else if(id==='itOpen')mutate({type:'open',direction,quantity});
      else if(id==='itClose')mutate({type:'close'});
      else if(id==='itAdvance')mutate({type:'advance'});
      else if(id==='itReload')reload();
      else if(id==='itReset'){armed=true;render();section.querySelector('details').open=true;}
      else if(id==='itResetCancel'){armed=false;render();section.querySelector('details').open=true;}
      else if(id==='itResetConfirm'&&armed)mutate(null,true);
    };
    const change=e=>{if(e.target.id==='itQuantity'&&SIZES.includes(Number(e.target.value))){quantity=Number(e.target.value);render();}};
    section.addEventListener('click',click);section.addEventListener('change',change);
    render();reload();
    return Object.freeze({dispose(){if(disposed)return;disposed=true;section.removeEventListener('click',click);section.removeEventListener('change',change);repo?.close();}});
  }
  return Object.freeze({PRICES,SIZES,INITIAL,MAX_EVENTS,DB_NAME,STORE,KEY,state0,price,margin,metrics,apply,newRecord,replay,append,openRepository,mount});
});
