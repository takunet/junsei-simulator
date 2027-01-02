/* Free V5 authority for cabinet 207. The shared game wallet is the ONLY
 * wallet. Engine's virtualWallet is injected transiently and never stored. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./aim-junchan-core.js'):root.JunseiNormalSlot);if(typeof module==='object'&&module.exports)module.exports=api;else root.JunseiAimAuthority=api;})(globalThis,function(C){
'use strict';
const KEY='aimJunchanV1',MARK='freeSaveHeadVersion',MODEL='ex2020-approx-calibrated-v1',MAX=1e12;
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const int=(v,a=0,b=MAX)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const fin=v=>typeof v==='number'&&Number.isFinite(v);
const copy=v=>JSON.parse(JSON.stringify(v));
const stable=v=>JSON.stringify(v,(_k,x)=>plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const eq=(a,b)=>stable(a)===stable(b);
const known=(v,x)=>x.includes(v);
const baseKeys=Object.keys(C.fresh()).filter(k=>k!=='virtualWallet').sort();
const record=s=>s?.rpg?.[KEY]||null;
const active=r=>!!r&&(!r.state.closed||!!r.pendingTime);
const strip=s=>{const {virtualWallet,...rest}=s;return rest};
const modeFlag=x=>known(x,[null,'BIG','REG']),variants=['STANDARD','CHANCE_FIRST','RAINBOW','JUN_ONLY','CHANCE_DELAY','JUN_DELAY','DELAY_SOUND','CHERRY_HOLD'];
const expectedPay=(p,s)=>{const info=C.lineInfo(p.positions,!!s.mode);
 if(s.mode)return info.mask&C.BIT.GRAPE?14:0;
 if(s.flag&&info.mask&C.BIT[s.flag]||info.mask&C.BIT.REPLAY)return 0;
 for(const [k,v] of [['GRAPE',8],['BELL',14],['CLOWN',10],['CHERRY',1]])if(info.mask&C.BIT[k])return k==='CHERRY'?info.cherryPay:v;
 return 0;
};
const stateView=root=>record(root)?{...copy(record(root).state),virtualWallet:root.walletYen}:null;
function validState(s){
 if(!plain(s)||!eq(Object.keys(s).sort(),baseKeys)||s.v!==1||!int(s.setting,1,6)||!known(s.phase,['IDLE','WAIT','SPIN']))return false;
 for(const k of ['medals','budget','invested','exchanged','bankSeq','stake','stakePaid','bonusGross','big','reg','normalG','sinceAward','chain','lastPay','seq','settledSeq','coinIn','coinOut','replayCount','noticeCount'])if(!int(s[k]))return false;
 if(s.invested>s.budget||s.settledSeq>s.seq||s.normalG>s.seq||s.big+s.reg>s.normalG||s.sinceAward>s.normalG||!known(s.stake,[0,2,3])||!known(s.stakePaid,[0,s.stake])||!Array.isArray(s.positions)||s.positions.length!==3||!s.positions.every(p=>int(p,0,20))||!modeFlag(s.flag)||!modeFlag(s.mode)||s.flag&&s.mode||!known(s.lampStyle,variants)||typeof s.lamp!=='boolean'||typeof s.closed!=='boolean'||!(s.lastStartedAt===null||fin(s.lastStartedAt)))return false;
 if(s.flag){if(!int(s.flagInterval,1)||!int(s.flagDrawG,1,s.normalG)||!modeFlag(s.flagPrevious))return false;}else if(s.flagInterval!==null||s.flagPrevious!==null||s.flagDrawG!==null)return false;
 if(s.mode?(s.bonusGross%14!==0||s.bonusGross>(s.mode==='BIG'?280:98)):s.bonusGross!==0)return false;
 if(!(s.lastAwardG===null||int(s.lastAwardG,0,s.normalG))||!modeFlag(s.lastAwardType)||!known(s.special,[null,'ONE_G','TWO_TO_FIVE_G','FIFTY_FIVE_G','REPEATED_DIGIT']))return false;
 if(s.closed&&(s.medals||s.stake||s.stakePaid||s.phase!=='IDLE'))return false;
 if(s.phase==='IDLE')return s.spin===null&&s.settledSeq===s.seq;
 const p=s.spin;if(!plain(p)||Object.keys(p).some(k=>!['round','at','requestAt','elapsed','started','waitRemaining','small','notice','sound','variant','notified','positions','hold','stops','mode','reach7Emitted','paid','deferPayout','payoutApplied'].includes(k))||s.closed||s.stake||s.stakePaid||p.round!==s.seq||s.settledSeq!==s.seq-1||p.mode!==s.mode||!fin(p.at)||!fin(p.requestAt)||!fin(p.elapsed)||p.elapsed<0||!fin(p.waitRemaining)||p.waitRemaining<0||p.waitRemaining>4100||typeof p.started!=='boolean'||typeof p.notified!=='boolean'||typeof p.sound!=='boolean'||!known(p.variant,variants)||p.sound&&p.notice!=='RELEASE3'||p.notified&&!p.notice||!known(p.notice,[null,'LEVER','RUN','READY','RELEASE3'])||!known(p.small,[null,'NONE','GRAPE','CHERRY','BELL','CLOWN','REPLAY'])||!Array.isArray(p.positions)||p.positions.length!==3||!p.positions.every(x=>int(x,-1,20))||!Array.isArray(p.stops)||p.stops.length>3||new Set(p.stops.map(x=>x.reel)).size!==p.stops.length)return false;
 if(s.phase==='WAIT'&&(p.started||p.stops.length||p.hold||p.elapsed!==0))return false;
 if(s.phase==='SPIN'&&(!p.started||p.waitRemaining!==0))return false;
 let seen=[-1,-1,-1],reach=false;
 for(const a of p.stops){if(!plain(a)||!int(a.reel,0,2)||!int(a.input,0,20))return false;const picked=C.stopChoice(seen,a.reel,a.input,p.small,s.flag,!!s.mode);if(!eq(a,{reel:a.reel,input:a.input,...picked})||s.positions[a.reel]!==picked.center)return false;seen[a.reel]=picked.center;if(C.reach7Lines(seen,!!s.mode).length)reach=true;}
 if(!eq(seen,p.positions)||!!p.reach7Emitted!==reach)return false;
 if(p.hold!==null&&(!plain(p.hold)||p.hold.reel!==p.stops.at(-1)?.reel||typeof p.hold.token!=='string'||!p.hold.token||p.hold.token.length>80||!fin(p.hold.at)))return false;
 if(p.stops.length===3){const paid=expectedPay(p,s),defer=p.variant==='CHERRY_HOLD'&&!!s.flag&&p.small==='CHERRY'&&p.stops.map(x=>x.reel).join(',')==='0,1,2'&&paid>0;
  if(!p.hold||p.paid!==paid||p.deferPayout!==defer||(!defer&&p.payoutApplied!==true)||(defer&&p.payoutApplied!==undefined))return false;
 }else if(p.paid!==undefined||p.deferPayout!==undefined||p.payoutApplied!==undefined)return false;
 return true;
}
function validRecord(r,root){if(!plain(r)||!eq(Object.keys(r).sort(),['day','history','model','pendingTime','prevDiff','revision','state','v'])||r.v!==1||r.model!==MODEL||!int(r.day,1,1000000)||r.day>root.day||!int(r.revision,1)||!validState(r.state)||!Array.isArray(r.history)||!r.history.length||r.history.length>120||!r.history.every(n=>int(n,-MAX,MAX))||!Array.isArray(r.prevDiff)||r.prevDiff.length!==2||!r.prevDiff.every(n=>n===null||int(n,-MAX,MAX)))return false;const p=r.pendingTime;return p===null||(r.state.closed&&plain(p)&&eq(Object.keys(p).sort(),['day','id','slot'])&&p.id===r.state.bankSeq&&int(p.day,1,1000000)&&int(p.slot,0,4)&&p.day===root.day&&p.slot===root.rpg.timeSlot)}
function head(root){try{const r=record(root);return root?.gameMode==='free'&&root[MARK]===3&&int(root.walletYen)&&validRecord(r,root)&&(!active(r)||!root.rpg.smartPhysicalV1?.active)}catch{return false}}
const net=s=>s.coinOut-s.coinIn;
const prevDays=(r,day)=>!r?[null,null]:r.day===day?r.prevDiff.slice():r.day===day-1?[net(r.state),r.prevDiff[0]]:r.day===day-2?[null,net(r.state)]:[null,null];
const stageLedger=(root,after)=>{const l=Array.isArray(root.cashLedger)?root.cashLedger.slice():[],d=after-root.walletYen;if(d)l.push({day:root.day,delta:d,balance:after});return l.slice(-24)};
function replacement(root,r,wallet){return {...root,[MARK]:3,walletYen:wallet,cashLedger:stageLedger(root,wallet),rpg:{...root.rpg,[KEY]:r}}}
const cleanEvents=out=>out.events.map(e=>copy(e));
function plan(root,op){
 try{
 if(root?.gameMode!=='free'||!plain(root.rpg)||!int(root.walletYen)||!int(root.day,1,1000000)||!plain(op)||root.rpg.smartPhysicalV1?.active)return null;
 const r=record(root);if(r&&!validRecord(r,root)||r?.pendingTime)return null;
 if(op.kind==='open'){
  if(!int(op.setting,1,6)||!fin(op.now))return null;
  if(r&&!r.state.closed){
   if(r.state.spin)return plan(root,{kind:'action',event:{type:'resume',round:r.state.seq,now:op.now},draws:[]});
   if(r.state.lastStartedAt!==null&&r.state.lastStartedAt>op.now){
    const state={...r.state,lastStartedAt:op.now},next=replacement(root,{...r,revision:r.revision+1,state},root.walletYen);
    return head(next)?{next,events:[],state:stateView(next)}:null;
   }
   return {duplicate:true,next:root,events:[],state:stateView(root)};
  }
  let s;if(!r||r.day!==root.day){s=C.fresh({setting:op.setting,virtualWallet:root.walletYen});}
  else{const out=C.apply(stateView(root),{type:'reopen',virtualWallet:root.walletYen,budget:0,expectedBankSeq:r.state.bankSeq});if(!out.accepted)return null;s=out.state;}
  const next=replacement(root,{v:1,model:MODEL,day:root.day,revision:(r?.revision||0)+1,pendingTime:null,state:strip(s),history:r&&r.day===root.day?r.history.slice():[0],prevDiff:prevDays(r,root.day)},s.virtualWallet);
  return head(next)?{next,events:[],state:s}:null;
 }
 if(!r||r.state.closed||op.kind!=='action'||!plain(op.event)||!Array.isArray(op.draws))return null;
 const ev=op.event,t=ev.type;
 if(!known(t,['budget','purchase','bet','lever','tick','resume','press','release','exit'])||
    (t==='press'&&(typeof ev.token!=='string'||ev.token.length>80))||
    (t==='budget'&&!int(ev.yen)))return null;
 const draws=t==='lever'&&!r.state.mode?3:0;
 if(op.draws.length!==draws||!op.draws.every(n=>fin(n)&&n>=0&&n<1))return null;
 let n=0;const out=C.apply(stateView(root),ev,()=>op.draws[n++]);
 if(!out.accepted||n!==draws||!int(out.state.virtualWallet))return null;
 const nr={...r,revision:r.revision+1,state:strip(out.state)},next=replacement(root,nr,out.state.virtualWallet);
 if(out.events.some(e=>e.type==='settlement')){next.rpg.slotSpins=(root.rpg.slotSpins||0)+1;nr.history=[...r.history,net(out.state)].slice(-120);}
 if(t==='purchase')next.totalInvestedYen=(root.totalInvestedYen||0)+ev.yen;
 if(t==='exit'){
  if(!int(root.rpg.timeSlot,0,4))return null;
  const net=out.state.exchanged-out.state.invested;
  next.rpg.slotProfit=(root.rpg.slotProfit||0)+net;next.rpg.hp=Math.max(0,Math.min(100,Math.round((root.rpg.hp??100)-12)));
  const lines=Array.isArray(root.rpg.diary)?root.rpg.diary:[];
  next.rpg.diary=[`DAY${root.day} ${['🌅','☀️','🌇','🌙','🌃'][root.rpg.timeSlot]} 尾道パーラー アイムジュンチャン 207番台（${out.state.normalG}G / ${net>=0?'+':''}¥${net.toLocaleString('ja-JP')}）`,...lines].slice(0,42);
  nr.pendingTime={id:out.state.bankSeq,day:root.day,slot:root.rpg.timeSlot};
 }
 return head(next)?{next,events:cleanEvents(out),state:out.state}:null;
 }catch{return null}
}
const noStamp=s=>{const {lastSavedAt,...rest}=s;return rest};
function planRestore(current,target){try{
 const a=record(current),b=record(target);if(active(a)||active(b)||a&&!head(current)||b&&!head(target))return null;
 if(!a&&!b)return {next:target};
 const r=copy(a||b);if(r.day>target.day){r.day=target.day;} // retained closed accounting/flags
 const next={...target,[MARK]:3,rpg:{...target.rpg,[KEY]:r}};
 return head(next)?{next}:null;
 }catch{return null}}
function confiscate(current,target){try{
 const r=record(current);if(!r||r.state.closed)return target;
 if(r.pendingTime||target.walletYen!==0)return null;
 const s={...r.state,closed:true,medals:0,stake:0,stakePaid:0,phase:'IDLE',spin:null,settledSeq:r.state.seq,flag:null,flagInterval:null,flagPrevious:null,flagDrawG:null,mode:null,lamp:false,bonusGross:0,bankSeq:r.state.bankSeq+1};
 const next={...target,[MARK]:3,rpg:{...target.rpg,[KEY]:{...r,state:s,revision:r.revision+1,history:[...r.history,net(s)].slice(-120)}}};return head(next)?next:null;
 }catch{return null}}
function finishTime(prior,next){const a=record(prior),b=record(next),p=a?.pendingTime;if(!p||!b||!eq(a,b)||next.day!==p.day+(p.slot===4?1:0)||next.rpg.timeSlot!==(p.slot+1)%5||next.clockMin!==[540,780,1020,1260,60][next.rpg.timeSlot])return null;
const out={...next,[MARK]:3,rpg:{...next.rpg,[KEY]:{...a,pendingTime:null,revision:a.revision+1}}};return head(out)?out:null;}
function transition(a,b,m){try{
 const x=record(a),y=record(b),kind=m?.kind;
 if(!x&&!y)return true;
 if(!y||!head(b)||x&&!head(a))return false;
 if(kind==='aim-restore'){const out=planRestore(a,b);return !!out&&eq(record(out.next),y);}
 if(kind==='aim-confiscate'){const out=confiscate(a,b);return !!out&&eq(record(out),y)&&b.walletYen===0;}
 if(kind==='aim-time'){
  if(!x?.pendingTime)return false;
  const out=finishTime(a,{...b,rpg:{...b.rpg,[KEY]:x}});
  return !!out&&eq(record(out),y);
 }
 if(kind==='aim-action'){
  const out=plan(a,m.op);return !!out&&!out.duplicate&&eq(noStamp(out.next),noStamp(b));
 }
 if(x&&eq(x,y))return !x.pendingTime||(a.day===b.day&&a.rpg.timeSlot===b.rpg.timeSlot&&a.walletYen===b.walletYen);
 return false;
 }catch{return false}}
function machine(root){const r=record(root),s=r&&r.day===root.day?r.state:null;return {no:207,name:'アイムジュンチャン',bigCnt:s?.big||0,regCnt:s?.reg||0,atCnt:0,totalG:s?.normalG||0,gSinceHit:s?.sinceAward||0,netMedals:s?s.coinOut-s.coinIn:0,slump:s&&r.history.length>1?r.history.slice():[0,0],prevDiff:prevDays(r,root.day),memo:'ノーマル機・3リール・告知ランプ・BIG / REG'};}
return Object.freeze({KEY,MODEL,record,active,head,validState,stateView,plan,planRestore,confiscate,finishTime,transition,machine});
});
