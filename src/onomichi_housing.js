/* Onomichi residences for the optional free-life profile.
 * The catalog and quotes are fictional, local game data. No external services.
 */
(() => {
  'use strict';
  const START='original';
  const OLD_RENT=28000;
  const keyOf=Object.prototype.hasOwnProperty;
  const own=(o,k)=>keyOf.call(o,k);
  const yen=x=>'¥'+Number(x || 0).toLocaleString('ja-JP');
  const integer=n=>Number.isSafeInteger(n) && n>=0;
  const money=(n,cap=1e12)=>integer(n)?Math.min(n,cap):0;
  const rect=(...coords)=>Object.freeze(coords);
  const scaled=(b,u,v,w,d)=>rect(b[0]+u*(b[2]-b[0]),b[1]+v*(b[3]-b[1]),b[0]+w*(b[2]-b[0]),b[1]+d*(b[3]-b[1]));

  function defineLayout(roomId,bounds,theme,style) {
    const b=rect(...bounds);
    const width=b[2]-b[0], depth=b[3]-b[1];
    let fixtures,walk;
    if (roomId===START) {
      fixtures={
        bed:rect(-1.75,-1.63,-.72,.30),shelf:rect(-1.87,.57,-1.28,1.64),table:rect(-.14,-.08,1.06,.65),
        kitchen:rect(1.20,1.86,1.87,2.98),bath:rect(-1.89,2.34,-.91,3.79)
      };
      walk=[
        fixtures.bed,fixtures.shelf,fixtures.table,fixtures.kitchen,rect(1.23,3,1.88,3.61),
        rect(-1.83,1.83,-1.27,2.35),rect(-1.89,2.34,-.91,2.44),
        rect(-.92,3.04,-.80,3.90),rect(-1.88,3.04,-1.06,3.79)
      ];
    } else {
      const bedDepth=style==='studio'?.40:style==='yard'?.33:.36;
      fixtures={
        bed:scaled(b,.035,.10,.30,bedDepth),
        shelf:scaled(b,.035,.49,.18,.66),
        kitchen:scaled(b,.81,.52,.965,.80),
        bath:scaled(b,.03,.76,.30,.965),
        table:scaled(b,.61,.335,.785,.49)
      };
      walk=Object.values(fixtures);
    }
    const entry=roomId===START ? rect(-.74,2.85,.25,3.76) : scaled(b,.39,.84,.61,1);
    const passage=roomId===START ? rect(-.62,1.64,.15,3.17) : scaled(b,.427,.26,.565,.88);
    const view=roomId===START ? rect(-1.35,-2.48,1.35,-1.84) : scaled(b,.31,0,.82,.10);
    const spawn=Object.freeze(roomId===START?{x:-.38,z:.07}:{x:0,z:b[1]+depth*.72});
    const furniture=roomId===START ? [...walk,fixtures.bath] : [...walk];
    return Object.freeze({roomId,bounds:b,width,depth,theme,style,unitsPerMeter:1,fixtures:Object.freeze(fixtures),entry,passage,view,spawn,
      walkBlocked:Object.freeze(walk),blocked:Object.freeze([...furniture,entry,passage,view])});
  }

  // Walking anchors are on public paths beside existing sites, not the
  // entrance of those other facilities. The same locHome action always
  // opens the currently rented/owned residence at its own approach.
  const anchors=Object.freeze({
    original:{near:'locHome',x:-6.0,z:6.4,label:'坂の途中の自宅前'},
    'harbor-studio':{near:'locQuay',x:-.35,z:-9.1,label:'渡船場口の自宅前'},
    'market-flat':{near:'locHalows',x:4.8,z:5.95,label:'商店街側の自宅前'},
    'hill-duplex':{near:'locUniv',x:-.65,z:7.2,label:'中腹の踊り場'},
    'cedar-townhouse':{near:'locCenter',x:-5.25,z:8.7,label:'杉町家の路地口'},
    'channel-condo':{near:'locCareer',x:5.7,z:-9.7,label:'東の桟橋側入口'},
    'island-house':{near:'locQuay',x:3.4,z:-10.7,label:'向島行き渡船の乗り口',ferry:true}
  });

  const catalog=Object.freeze([
    {
      id:START,title:'坂の上の六畳一間',area:'1K',size:22,neighborhood:'駅裏の坂道',kind:'original',
      description:'いままでの六畳間。窓から小さく尾道水道が見える。',
      weekly:OLD_RENT,price:0,deposit:0,guarantor:0,moving:0,
      layout:defineLayout(START,[-1.77,-2.48,1.77,3.76],'tatami','flat')
    },
    {
      id:'harbor-studio',title:'渡船場のワンルーム',area:'1R',size:17,neighborhood:'潮待ちの路地',kind:'rent',
      description:'台所と居間が一続き。白い壁に水面の光が揺れる、低い窓の部屋。',
      weekly:24000,price:0,deposit:18000,guarantor:8500,moving:3500,
      layout:defineLayout('harbor-studio',[-1.56,-2.31,1.56,2.88],'plaster','studio')
    },
    {
      id:'market-flat',title:'商店街の借家',area:'1DK',size:26,neighborhood:'屋根のある商店街',kind:'rent',
      description:'格子戸の向こうで開店前の音がする。食事スペースは寝床から少し離れている。',
      weekly:31000,price:0,deposit:24000,guarantor:10500,moving:5000,
      layout:defineLayout('market-flat',[-2.08,-2.65,2.08,3.54],'tile','dining')
    },
    {
      id:'hill-duplex',title:'中腹のメゾネット',area:'2DK',size:33,neighborhood:'見晴らし坂の踊り場',kind:'rent',
      description:'階段のある住戸。高い窓、奥の食卓、手前の玄関と暮らしの場所が分かれる。',
      weekly:39500,price:0,deposit:32000,guarantor:15500,moving:6500,
      layout:defineLayout('hill-duplex',[-2.42,-3.12,2.42,3.68],'linen','duplex')
    },
    {
      id:'cedar-townhouse',title:'路地の杉町家',area:'2DK',size:32,neighborhood:'格子戸の小路',kind:'sale',
      description:'古い杉と土間を手入れした町家。路地に面した玄関から奥へ光が伸びる。',
      weekly:6200,price:650000,deposit:0,guarantor:0,moving:18000,
      layout:defineLayout('cedar-townhouse',[-2.21,-3.18,2.21,4.02],'cedar','townhouse')
    },
    {
      id:'channel-condo',title:'水道沿いの分譲室',area:'2LDK',size:43,neighborhood:'東の船着き場',kind:'sale',
      description:'幅のある窓から水道を見下ろす。明るい床とガラスに近い食卓が特徴。',
      weekly:9800,price:1130000,deposit:0,guarantor:0,moving:26000,
      layout:defineLayout('channel-condo',[-2.84,-3.38,2.84,4.15],'glazed','panorama')
    },
    {
      id:'island-house',title:'向島の小庭の家',area:'3DK',size:48,neighborhood:'渡船の向こうの小径',kind:'sale',
      description:'窓の外に小さな庭と木の柵。奥の居間と土間の間にゆとりがある。',
      weekly:7600,price:1470000,deposit:0,guarantor:0,moving:32000,
      layout:defineLayout('island-house',[-3.01,-3.47,3.01,4.46],'garden','yard')
    }
  ].map(p=>Object.freeze({...p,anchor:Object.freeze(anchors[p.id])})));
  const byId=new Map(catalog.map(p=>[p.id,p]));

  function state(save) {
    const raw=save?.gameMode==='free' ? save.rpg?.housing : null;
    const owned=catalog.filter(p=>p.kind==='sale' && Array.isArray(raw?.owned) && raw.owned.includes(p.id)).map(p=>p.id);
    const home=byId.get(raw?.active);
    if (!home || (home.kind==='sale' && !owned.includes(home.id))) return {active:START,owned,deposit:0};
    return {active:home.id,owned,deposit:home.kind==='rent' ? money(raw.deposit,home.deposit) : 0};
  }
  const current=save=>byId.get(state(save).active);
  const layout=save=>current(save).layout;
  const weeklyRent=save=>current(save).weekly;
  const dueDay=day=>integer(day) && day>0 ? day+7-((day-1)%7) : 8;
  const offerTokens=new WeakMap();

  function calculate(save,target) {
    const old=state(save), offer=byId.get(target), wallet=money(save?.walletYen);
    const owns=old.owned.includes(target);
    const debt=money(save?.rentArrears)>0 || money(save?.yamikinDebt)>0;
    const noNewCredit=target===START || owns;
    let issue='';
    if (save?.gameMode!=='free') issue='この窓口は自由生活だけで利用できます。';
    else if (!offer) issue='この物件は選べません。';
    else if (old.active===target) issue='現在住んでいる部屋です。';
    else if (!integer(save.walletYen) || save.walletYen!==wallet) issue='財布の状態を確認できません。';
    else if (debt && !noNewCredit) issue='家賃滞納またはヤミ金残高があるため、新規契約できません。元の部屋・所有済みの家へは移れます。';
    const price=owns ? 0 : offer?.price || 0;
    const deposit=owns ? 0 : offer?.deposit || 0;
    const guarantor=owns ? 0 : offer?.guarantor || 0;
    const moving=owns ? 0 : offer?.moving || 0;
    const refund=old.active!==target && offer ? old.deposit : 0;
    const debit=price+deposit+guarantor+moving;
    const balance=wallet+refund-debit;
    if (!issue && balance>1e12) issue='敷金の返還後に財布の上限を超えるため、契約できません。';
    if (!issue && balance<0) issue='契約にはあと '+yen(-balance)+' 必要です。積立の自動引き出しはしません。';
    return {ok:!issue,issue,offer,from:byId.get(old.active),wallet,price,deposit,guarantor,moving,debit,refund,balance,
      nextDue:dueDay(save?.day),weekly:offer?.weekly || 0,owns,ownsAfter:owns||offer?.kind==='sale'};
  }

  function fingerprint(save) {
    const s=state(save);
    return JSON.stringify([save.gameMode,save.day,save.rpg?.timeSlot,save.walletYen,s.active,s.deposit,s.owned,save.rentArrears||0,save.yamikinDebt||0]);
  }
  function quote(save,targetId) {
    const result=Object.freeze(calculate(save,targetId));
    if (result.ok) offerTokens.set(result,{save,targetId,stamp:fingerprint(save)});
    return result;
  }
  const reject=error=>({ok:false,error});
  async function commit(core,q,open=()=>true) {
    const token=q && offerTokens.get(q);
    if (!token) return reject('契約確認を開き直してください。二重請求はありません。');
    offerTokens.delete(q);
    if (!core || core.mode!=='free' || typeof core.getSave!=='function' || typeof core.persistHousingReplacement!=='function'
      || core.canReplaceSave?.()===false) {
      return reject('保存先を保護中、または自由生活ではありません。契約しませんでした。');
    }
    const old=core.getSave();
    if (old!==token.save || fingerprint(old)!==token.stamp) {
      return reject('財布・日時・入居状況が変わりました。費用を確認し直してください。');
    }
    const deal=calculate(old,token.targetId);
    if (!deal.ok) return reject(deal.issue);
    const nextHousing=state(old);
    nextHousing.active=deal.offer.id;
    nextHousing.deposit=deal.deposit;
    if (deal.offer.kind==='sale' && !nextHousing.owned.includes(deal.offer.id)) nextHousing.owned.push(deal.offer.id);
    const memo='DAY'+old.day+' 🏠 '+deal.offer.title+'へ引っ越した（初期支出 '+yen(deal.debit)+'／敷金返却 '+yen(deal.refund)+'）。';
    const diary=[memo,...(Array.isArray(old.rpg?.diary)?old.rpg.diary:[])].slice(0,42);
    const delta=deal.balance-old.walletYen;
    const oldLedger=Array.isArray(old.cashLedger)?old.cashLedger:[];
    const cashLedger=(delta ? [...oldLedger,{day:old.day,delta,balance:deal.balance}] : oldLedger.slice()).slice(-24);
    const next={...old,walletYen:deal.balance,cashLedger,rpg:{...old.rpg,housing:nextHousing,diary}};
    const valid=()=>open() && core.getSave()===old && fingerprint(old)===token.stamp;
    try {
      if (await core.persistHousingReplacement(old,next,valid)) {
        return {ok:true,property:deal.offer,wallet:next.walletYen,charged:deal.debit,refund:deal.refund};
      }
    } catch (_) {}
    return reject(core.saveNeedsReload?.()?'契約結果を確認できません。再読み込みして住まいと財布を確認してください。':'保存できないか状況が変わったため、契約は成立しませんでした。');

  }

  const node=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text!==undefined)el.textContent=text;
    return el;
  };
  const button=(id,label,fn,tone='dark')=>{
    const el=node('button','mg-btn '+tone,label);
    el.type='button';el.id=id;
    el.addEventListener('click',fn);
    return el;
  };
  const list=(pairs)=>{
    const dl=node('dl','om-statement');
    for(const [k,v] of pairs)dl.append(node('dt','',k),node('dd','',v));
    return dl;
  };
  const rentLabel=p=>p.kind==='sale'?'維持費':'家賃';
  const kin=p=>p.kind==='rent'?'賃貸':p.kind==='sale'?'購入（現金）':'元の借家';

  function floorPlan(property) {
    const {bounds:b,fixtures,entry}=property.layout;
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 330 168');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',property.title+'の模式図。玄関、寝床、収納、台所、浴室、食卓の位置。');
    svg.style.cssText='display:block;width:100%;height:auto;max-height:30vh;border-radius:10px;background:#0e212e';
    const scale=Math.min(178/(b[2]-b[0]),144/(b[3]-b[1]));
    const x=u=>165+(u-(b[0]+b[2])/2)*scale;
    const z=v=>84+(v-(b[1]+b[3])/2)*scale;
    const draw=(r,c,label)=>{
      const floor=document.createElementNS(ns,'rect');
      const minX=x(Math.max(b[0],r[0])),minY=z(Math.max(b[1],r[1]));
      const w=x(Math.min(b[2],r[2]))-minX,h=z(Math.min(b[3],r[3]))-minY;
      for(const [name,value] of Object.entries({x:minX,y:minY,width:w,height:h,rx:2,fill:c,stroke:'#758e9f','stroke-width':'1'}))
        floor.setAttribute(name,String(value));
      svg.append(floor);
      if (label) {
        const text=document.createElementNS(ns,'text');
        for(const [name,value] of Object.entries({x:minX+w/2,y:minY+h/2+3,
          'text-anchor':'middle','font-size':'8',fill:'#f5f5ed'})) text.setAttribute(name,String(value));
        text.textContent=label;svg.append(text);
      }
    };
    draw(b,'#253e4a','');
    for(const [name,label,paint] of [['bed','寝床','#605045'],['shelf','収納','#534e60'],['table','食卓','#5f4c47'],['kitchen','台所','#315761'],['bath','浴室','#35506b']])
      draw(fixtures[name],paint,label);
    draw(entry,'#635636','玄関');
    return svg;
  }

  function open() {
    const core=window.__JUN_CORE, hub=window.__JUN_RPG;
    if (core?.mode!=='free' || !hub?.openSubView) return false;
    let alive=true, preview=null, busy=false;
    hub.openSubView('尾道 ｜ 住まいの窓口',(body,refresh)=>{
      const start=core.getSave();
      let page='list', selected=null, pending=null, notice='';
      const closePreview=()=>{
        try { preview?.dispose(); } catch (_) {}
        preview=null;
      };
      function go(where,property=null) {
        if (busy || !alive) return;
        page=where;
        if (property) selected=property;
        pending=where==='quote'&&selected ? quote(core.getSave(),selected.id) : null;
        notice='';
        paint();
        (body.querySelector('#housingHeading') || body.querySelector('#housingListHeading'))?.focus();
      }
      const goHome=()=>{
        if (busy || !alive) return;
        hub.closeSubView();
        // The same town entrance owns the actual active residence.
        setTimeout(()=>document.getElementById('locHome')?.click(),45);
      };
      function paint() {
        if (!alive) return;
        closePreview();
        const save=core.getSave(), currentHome=current(save), s=state(save);
        const shell=node('div','om-pocket-sheet om-housing');
        shell.dataset.homeId=currentHome.id;
        const addTitle=(text,id)=>{
          const h=node('h2','',text);
          h.id=id;h.tabIndex=-1;
          shell.append(h);
        };
        const status=node('p','',notice);
        status.id='housingStatus';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
        if (page==='list') {
          addTitle('尾道の住まい一覧','housingListHeading');
          shell.append(node('p','','現在：'+currentHome.title+'　'+rentLabel(currentHome)+' '+yen(currentHome.weekly)+'／7日'),status);
          shell.append(node('p','','賃貸の敷金は退去時に返却。購入は現金一括で、転居後も家を所有します。家具は捨てません。'));
          for (const home of catalog) {
            const row=node('section','om-pocket-card');
            row.dataset.property=home.id;
            row.append(node('h3','',home.title+(home.id===currentHome.id?' ・入居中':s.owned.includes(home.id)?' ・所有済み':'')),
              node('p','',home.neighborhood+' ／ '+home.area+'・'+home.size+'㎡ ／ '+kin(home)+' ／ '+rentLabel(home)+' '+yen(home.weekly)+'／7日'),
              button('housingPreview-'+home.id,home.title+'を内見',()=>go('preview',home),'cyan'));
            shell.append(row);
          }
          shell.append(button('housingHomeBtn','今の自宅に帰る',goHome));
        } else if (page==='preview') {
          const home=selected;
          shell.append(button('housingBackBtn','← 住まい一覧へ',()=>go('list')));
          addTitle(home.title+' ｜ 内見','housingHeading');
          shell.append(node('p','',home.description),node('p','',home.area+'・'+home.size+'㎡ ／ '+kin(home)+' ／ '+rentLabel(home)+' '+yen(home.weekly)+'／7日'));
          const spot=node('div','apt-host housing-apartment');
          spot.dataset.property=home.id;
          shell.append(spot,floorPlan(home));
          const possible=calculate(save,home.id);
          shell.append(status,node('p','','初期支出 '+yen(possible.debit)+(possible.refund?' ／ 旧居の敷金返却 '+yen(possible.refund):'')),
            node('p','',possible.issue || '次に費用を確認してから契約します。'));
          const review=button('housingReviewBtn','費用を確認',()=>go('quote'),'gold');
          review.disabled=!possible.ok;
          shell.append(review);
          body.replaceChildren(shell);
          try {
            preview=window.__JUN_APARTMENT?.mount(spot,{read:core.getSave,property:home,preview:true,onExit:()=>go('list'),onAction:()=>{}});
          } catch (_) {}
          if (!preview) spot.textContent='間取り図で内見できます（3Dを利用できない環境）。';
          return;
        } else if (page==='quote') {
          const q=pending, home=selected;
          addTitle(home.title+' ｜ 契約の確認','housingHeading');
          shell.append(node('p','',kin(home)+'・'+home.neighborhood),list([
            ['現在の財布',yen(q.wallet)],['購入代',yen(q.price)],['新居の敷金（退去時返却）',yen(q.deposit)],
            ['保証料（一回、返却なし）',yen(q.guarantor)],['移動費（一回）',yen(q.moving)],
            ['旧居の敷金返却',yen(q.refund)],['差し引き後の財布',yen(q.balance)],
            [rentLabel(home)+'（7日ごと）',yen(q.weekly)+' ／ 次回 DAY '+q.nextDue]
          ]),status);
          if (q.issue) status.textContent=q.issue;
          const cancel=button('housingCancelBtn','やめる',()=>go('preview',home));
          const pay=button('housingCommitBtn','契約を確定して入居',async()=>{
            if (busy || !alive || q!==pending || !q.ok) return;
            busy=true;pay.disabled=true;cancel.disabled=true;
            status.textContent='契約内容を保存しています。';
            const result=await commit(core,q,()=>alive && pending===q);
            busy=false;
            if (!alive) return;
            pending=null;
            if (result.ok) {
              page='done';notice=result.property.title+'へ入居しました。家具や食材はそのままです。';
              try { refresh?.(); } catch (_) {}
            } else {
              page='preview';notice=result.error;
            }
            paint();
            body.querySelector('#housingHeading')?.focus();
          },'gold');
          pay.disabled=!q.ok || core.canReplaceSave?.()===false;
          shell.append(cancel,pay);
        } else {
          addTitle('入居完了','housingHeading');
          shell.append(status,button('housingHomeBtn','新しい自宅を開く',goHome,'cyan'),
            button('housingBackBtn','住まい一覧へ',()=>go('list')));
        }
        body.replaceChildren(shell);
      }
      if (start.gameMode==='free') paint();
    },()=>{
      alive=false;
      try { preview?.dispose(); } catch (_) {}
      preview=null;
    });
    return true;
  }

  globalThis.__JUN_HOUSING=Object.freeze({catalog,current,layout,weeklyRent,dueDay,state,quote,commit,open});
})();
