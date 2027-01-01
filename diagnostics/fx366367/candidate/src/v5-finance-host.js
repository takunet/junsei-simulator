/* Stage-2 candidate contract: no storage APIs, no production writes.
   Only the already-exclusive full V5 writer may create/commit account state. */
(function(g,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else g.JunTradeV5Host=a})(globalThis,function(){
'use strict';
const own=(s,k)=>Object.prototype.hasOwnProperty.call(s,k),fields=['walletYen','lifeSavings','cashLedger','junTradeV1','junTradeLinkV1','junTradeTickWall'],transfers=['deposit','withdraw','bank-in','bank-out'],n=(x,min=0,max=1e12)=>Number.isSafeInteger(x)&&x>=min&&x<=max,clone=x=>JSON.parse(JSON.stringify(x)),json=x=>JSON.stringify(x);
function eligible(s){if(!s||s.version!==5||s.gameMode!=='free'||!n(s.walletYen)||!n(s.lifeSavings)||!n(s.day,1,1e6)||(own(s,'cashLedger')&&!Array.isArray(s.cashLedger)))throw Error('本編の自由生活V5資産を確認できません')}
function validateIntegrated(E,s){eligible(s);if(!own(s,'junTradeV1')||s.junTradeLinkV1!==2||!n(s.junTradeTickWall,0,Number.MAX_SAFE_INTEGER)||!Array.isArray(s.cashLedger)||s.cashLedger.length>24||s.cashLedger.some(r=>!r||Object.keys(r).sort().join(',')!=='balance,day,delta'||!n(r.day,1,1e6)||!n(r.delta,-1e12,1e12)||!n(r.balance)))throw Error('未確認の金融連携保存です');return E.validate(s)}
function hasLink(s){return ['junTradeV1','junTradeLinkV1','junTradeTickWall'].some(k=>own(s,k))}
function visible(s){return clone({version:5,gameMode:'free',day:s.day,walletYen:s.walletYen,lifeSavings:s.lifeSavings,cashLedger:s.cashLedger,junTradeV1:s.junTradeV1})}
function equity(s){const a=s.junTradeV1;return BigInt(s.walletYen)+BigInt(s.lifeSavings)+BigInt(a.cash)-BigInt(a.debt)}
function unchangedOther(a,b){const l=Object.keys(a).filter(k=>!fields.includes(k)).sort(),r=Object.keys(b).filter(k=>!fields.includes(k)).sort();return json(l)===json(r)&&l.every(k=>json(a[k])===json(b[k]))}
function verify(E,a,b,c){eligible(a);eligible(b);const after=validateIntegrated(E,b);if(!unchangedOther(a,b))throw Error('金融以外のセーブ項目を変更できません');
 if(c.type==='initialize'){if(hasLink(a)||a.walletYen!==b.walletYen||a.lifeSavings!==b.lifeSavings||json(a.cashLedger)!==json(b.cashLedger)||after.cash!==0||after.debt!==0||after.realized!==0||after.funding!==0||after.position!==null||after.rev!==0)throw Error('初期化で資金を付与できません');return}
 const prev=validateIntegrated(E,a),deltaWallet=c.type==='deposit'?-c.amount:c.type==='withdraw'?c.amount:0,deltaBank=c.type==='bank-in'?-c.amount:c.type==='bank-out'?c.amount:0;
 if((c.type==='tick'?b.junTradeTickWall<=a.junTradeTickWall:b.junTradeTickWall!==a.junTradeTickWall)||after.run!==prev.run||after.seed!==prev.seed||after.rev!==prev.rev+1||b.walletYen!==a.walletYen+deltaWallet||b.lifeSavings!==a.lifeSavings+deltaBank)throw Error('金融の元帳または共通資産が一致しません');
 const expectedVersion=c.type==='reserve'||c.type==='replace-reserve'?5:c.type==='scenario'?(prev.v===5?5:4):prev.v===2&&c.type==='open'&&!E.LEGACY_PAIRS.includes(c.pair)?3:prev.v;
 if(c.type==='scenario'){if(!E.canArm(prev)||json(after.scenario)!==json({id:E.SNB_ID,armedAt:prev.tick,seq:prev.seq+1,priorVersion:prev.v})||after.realized!==prev.realized||after.cash!==prev.cash||after.debt!==prev.debt||after.funding!==prev.funding||after.position!==null||after.pending)throw Error('シナリオ参加と資産の整合性を確認できません')}else if(json(after.scenario)!==json(prev.scenario))throw Error('歴史シナリオを別の市場に変更できません');
 if(['reserve','replace-reserve','cancel-reserve'].includes(c.type)&&(after.cash!==prev.cash||after.debt!==prev.debt||after.funding!==prev.funding||after.realized!==prev.realized||json(after.position)!==json(prev.position)))throw Error('予約で資産や建玉を変更できません');
 const crossing=c.type==='tick'&&E.canMigrate(prev), expanding=c.type==='tick'&&E.canExpandMarket(prev), expectedNative=c.type==='reserve'||c.type==='replace-reserve'?5:(prev.v===6?prev.nativeMarketVersion:prev.v)===2&&c.type==='open'&&!E.LEGACY_PAIRS.includes(c.pair)?3:(prev.v===6?prev.nativeMarketVersion:expectedVersion);
 // Independent V5 expectation: only a natural tick in the 500 catalogue
 // may pin the next regular series version. All money and journal checks remain.
 const epoch=prev.v===6?prev.marketEpoch:null,lastEpoch=epoch&&(epoch.extension2??epoch.extension??epoch),regularizing=c.type==='tick'&&!crossing&&!expanding&&!!epoch&&!epoch.regular&&lastEpoch.alg===4&&prev.tick>lastEpoch.since&&prev.tick+161<=E.MAXT&&(prev.tick+1-(E.START+12))%160===0;
 if(crossing||prev.v===6){const wantEpoch=crossing?{alg:E.marketCatalogueVersion,since:prev.tick,seq:prev.seq,rev:prev.rev,nativeAt:prev.v,seed:prev.seed,run:prev.run}:expanding?{...prev.marketEpoch,[prev.marketEpoch.extension?'extension2':'extension']:{alg:E.marketCatalogueVersion,since:prev.tick,seq:prev.seq,rev:prev.rev}}:regularizing?{...prev.marketEpoch,regular:{alg:2,since:prev.tick,seq:prev.seq,rev:prev.rev}}:prev.marketEpoch;
 if(after.v!==6||after.nativeMarketVersion!==expectedNative||json(after.marketEpoch)!==json(wantEpoch)||json(after.anchor.marketWitness)!==json(wantEpoch))throw Error('金融市場の移行内容が一致しません');}
 else if(after.v!==expectedVersion)throw Error('金融市場の互換形式が一致しません');
 const want=deltaWallet?[...a.cashLedger,{day:a.day,delta:deltaWallet,balance:b.walletYen}].slice(-24):a.cashLedger;
 if(json(want)!==json(b.cashLedger)||equity(b)-equity(a)!==BigInt(after.realized)-BigInt(prev.realized)||transfers.includes(c.type)&&after.realized!==prev.realized)throw Error('金融資産・財布台帳の整合性を確認できません');
}
function overview(s){eligible(s);const legacy=['junDebt','consumer1Debt','consumer2Debt','yamikinDebt','settledDebt','rentArrears'].reduce((sum,k)=>{const v=own(s,k)?s[k]:0;if(!n(v))throw Error('既存債務を確認できません');return sum+v},0);const shortage=s.junTradeV1?.debt??0;if(!n(Math.round(legacy),0,6e12)||!n(shortage))throw Error('債務を確認できません');return {existingDebt:Math.round(legacy),financialShortfall:shortage,totalDebt:Math.round(legacy)+shortage}}
function lifecycle(E,s,action,supplied,capable=false){eligible(s);const active=hasLink(s),incoming=hasLink(supplied||{});if(!active&&!incoming)return true;if(!capable)return false;try{if(active)validateIntegrated(E,s);if(incoming)validateIntegrated(E,supplied)}catch{return false}
 return ['restore','import','reset','save-slot','bankruptcy','confiscate'].includes(action)}
function stageLifecycle(E,before,gameNext,action){eligible(before);eligible(gameNext);if(!hasLink(before))return {next:gameNext,receipt:null};validateIntegrated(E,before);
 if(!['bankruptcy','confiscate'].includes(action)||json(gameNext.junTradeV1)!==json(before.junTradeV1)||gameNext.junTradeLinkV1!==before.junTradeLinkV1||gameNext.junTradeTickWall!==before.junTradeTickWall)throw Error('金融生活イベントの元状態が一致しません');
 const result=E.applyLife(before,action),after=validateIntegrated(E,result.save),start=before.junTradeV1;
 if(result.save.walletYen!==before.walletYen||result.save.lifeSavings!==before.lifeSavings||json(result.save.cashLedger)!==json(before.cashLedger)||after.position!==null||after.pending||after.cash!==0||after.debt!==result.receipt.remainingDebt||after.realized-start.realized!==result.receipt.settledPnl||(action==='bankruptcy'&&after.debt!==0)||after.tick!==start.tick||after.run!==start.run)throw Error('金融生活イベントの精算が一致しません');
 const next={...gameNext,junTradeV1:after};return {next,receipt:result.receipt}}
function create(E,host){
 for(const k of ['read','prepare','commit','capability','seed','clock','block'])if(typeof host[k]!=='function')throw Error('単一V5共有writerが必要です');
 const capability=()=>{const c=host.capability();return c?.exclusive===true&&c.writable===true&&c.finance===true};
 let currentSession=null;
 function start(){
  if(currentSession)throw Error('金融画面は一つだけ開けます');
  if(!capability())throw Error('同一保存先の排他を確認できません');const root=host.read();eligible(root);let open=true;const lease={};currentSession=lease;const now=()=>{const t=Math.floor(host.clock()/1000);if(!n(t,0,Number.MAX_SAFE_INTEGER))throw Error('市場時計を確認できません');return t};
  function current(){if(!open||currentSession!==lease||!capability()||host.read()!==root)throw Error('元の自由生活を再読込してください');const raw=json(root),prepared=host.prepare(root);eligible(prepared);if(json(root)!==raw||!unchangedOther(root,prepared)||prepared.walletYen!==root.walletYen||prepared.lifeSavings!==root.lifeSavings||['junTradeV1','junTradeLinkV1','junTradeTickWall'].some(k=>json(prepared[k])!==json(root[k]))||!Array.isArray(prepared.cashLedger))throw Error('取引準備で本編が変わりました');return {raw,prepared}}
  function write(c,a,b,raw){verify(E,a,b,c);if(!open||currentSession!==lease||!capability()||host.read()!==root||json(root)!==raw)throw Error('別操作が先に確定しました');
   if(host.commit(root,raw,b)!==true)throw Error('保存を確定できません。再確認してください');
   try{const saved=host.read();if(saved!==root||!capability()||fields.some(k=>json(saved[k])!==json(b[k])))throw Error('確定結果照合に失敗');validateIntegrated(E,saved);return visible(saved)}catch(e){open=false;currentSession=null;host.block('確定結果を再読み込みしてください');throw e}}
  return Object.freeze({
   load:()=>{const {raw,prepared}=current();if(hasLink(prepared)){validateIntegrated(E,prepared);return visible(prepared)}
    const {seed,run}=host.seed(),newSave={...E.create(prepared,seed,run),junTradeLinkV1:2,junTradeTickWall:now()};return write({type:'initialize'},prepared,newSave,raw)},
   review:c=>{const {prepared}=current();validateIntegrated(E,prepared);return E.review(prepared,c)},
   commit:(expected,c,ticket)=>{const {raw,prepared}=current();validateIntegrated(E,prepared);let next=E.applyReviewed(prepared,expected,c,ticket);if(c.type==='tick'){const wall=now();if(wall<=prepared.junTradeTickWall)return visible(prepared);next={...next,junTradeTickWall:wall}}return write(c,prepared,next,raw)},
   balances:()=>overview(current().prepared),close:()=>{open=false;if(currentSession===lease)currentSession=null}
  })
 }return Object.freeze({start,capability,invalidate:()=>{currentSession=null}})
}
return Object.freeze({create,verify,overview,lifecycle,stageLifecycle,validateIntegrated,hasLink})
});

