/* JUN TRADE / first playable; original code, integer JPY settlement.
   No feed, no real-money exchange, no keys or orders outside the game. */
(function(g,f){'use strict';const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else g.JunTrade=a})(globalThis,function(){
'use strict';
const LEGACY_PAIRS=Object.freeze(['USD/JPY','EUR/USD','GBP/JPY']), PAIRS=Object.freeze(["USD/JPY","EUR/USD","GBP/JPY","GBP/USD","AUD/USD","NZD/USD","USD/CAD","USD/CHF","EUR/JPY","EUR/GBP","EUR/AUD","EUR/NZD","EUR/CAD","EUR/CHF","GBP/AUD","GBP/NZD","GBP/CAD","GBP/CHF","AUD/JPY","AUD/NZD","AUD/CAD","AUD/CHF","NZD/JPY","NZD/CAD","NZD/CHF","CAD/JPY","CAD/CHF","CHF/JPY","USD/SGD","SGD/JPY"]), LEVERAGE=Object.freeze([1,2,3,5,10,15,20,25]), SIZES=Object.freeze([100,1000,10000]);
const LIMIT=1e12,START=17280,MAXT=10_000_000,STEP=15,EPOCH=Date.UTC(2026,0,5,0,0)/1000;
const int=(n,lo=0,hi=LIMIT)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
const sameKeys=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===ks.split(' ').sort().join(',');
const roundDiv=(a,b)=>{let n=BigInt(a),d=BigInt(b);return Number((n<0n?-1n:1n)*(((n<0n?-n:n)*2n+d)/(2n*d)))};
const ceilDiv=(a,b)=>Number((BigInt(a)+BigInt(b)-1n)/BigInt(b));
function hash(seed,i,axis){let n=(seed^Math.imul(i+991,1597334677)^Math.imul(axis+5,3812015801))>>>0;n^=n>>>16;n=Math.imul(n,2246822507);n^=n>>>13;n=Math.imul(n,3266489909);return (n^n>>>16)>>>0}
function noise(s,t,axis,period,amp){const k=Math.floor(t/period),f=t%period,a=hash(s,k,axis)%2001-1000,b=hash(s,k+1,axis)%2001-1000;return Math.round((a*(period-f)+b*f)*amp/(period*1000))}
const STORIES=[
 ['米国','米雇用統計','米雇用者数、予想を上回る','米雇用者数、予想に届かず',0],
 ['欧州','ユーロ圏物価','消費者物価の伸びが加速','消費者物価の伸びが鈍化',1],
 ['英国','英中銀会合','英中銀が追加引き締めを示唆','英中銀が利下げ余地に言及',2],
 ['日本','日銀会合','日銀が追加利上げを示唆','日銀が緩和継続を示唆',3]
];
const span=160,first=START+12;
function event(seed,k){const h=hash(seed,k,87),s=STORIES[h%4],dir=(h&8)?1:-1,shock=(h>>>12)%131===0;return {tick:first+k*span,area:s[0],name:s[1],title:(dir>0?s[2]:s[3])+(shock?'：流動性が急低下':''),axis:s[4],direction:dir,amplitude:shock?600+(h>>>8)%121:13+((h>>>8)%31)}}
function news(seed,t){const k=Math.floor((t-first)/span);return {published:event(seed,k),nextName:event(seed,k+1).name,nextTick:first+(k+1)*span}}
function fxImpulse(e,t,axis){const age=t-e.tick;if(age<0||age>=span)return 0;const exposure=e.axis===axis?1:e.axis===3?-1:0;return exposure*e.direction*e.amplitude*(span-age)/span}
function bases(seed,t){
 const k=Math.floor((t-first)/span),e=event(seed,k);
 return [153428,159821,194572].map((p,j)=>Math.round(p*(1+fxImpulse(e,t,j)/10000)+noise(seed,t,j*6,2048,950)+noise(seed,t,1+j*6,135,350)+noise(seed,t,2+j*6,19,95)+noise(seed,t,3+j*6,3,19)+noise(seed,t,4+j*6,1,5)));
}
/* Shared numerator: integer milli-JPY per unit. The first three generator axes
   and old displayed quotes are immutable: every published v2 journal remains valid.
   Added anchors are invented for the game, NOT ECB or live market data. */
const CURRENCIES=Object.freeze(['USD','EUR','GBP','AUD','NZD','CAD','CHF','SGD','JPY']);
const GAME_ANCHORS=Object.freeze([153428,159821,194572,101000,94000,113000,170500,114500,1000]);
const currencyIndex=Object.freeze(Object.fromEntries(CURRENCIES.map((x,i)=>[x,i])));
const pairIndices=Object.freeze(Object.fromEntries(PAIRS.map(p=>[p,Object.freeze(p.split('/').map(c=>currencyIndex[c]))])));
const expanded=p=>!LEGACY_PAIRS.includes(p);
const allowedPair=(pair,v)=>v>=3?PAIRS.includes(pair):LEGACY_PAIRS.includes(pair);
const digits=p=>p.endsWith('/JPY')?3:5;
// Each quote needs only its two currencies. No need to generate six unrelated
// price trajectories for each candle; the indexed factors are exactly the full vector.
const marketEvent=(seed,t)=>event(seed,Math.floor((t-first)/span));
function marketYenRaw(seed,t,j,e){
 const p=GAME_ANCHORS[j];if(j===8)return p;
 return Math.round(p*(1+fxImpulse(e,t,j<3?j:j+1)/10000)+noise(seed,t,j*6,2048,950)+noise(seed,t,1+j*6,135,350)+noise(seed,t,2+j*6,19,95)+noise(seed,t,3+j*6,3,19)+noise(seed,t,4+j*6,1,5));
}
// Optional one-off historical scenario. Only the CHF common yen factor changes.
const SNB_ID='snb20150115',SNB_WAIT=36,SNB_RECOVERY=180,SNB_WIDE=24,SNB_MAX_LEV=3,SNB_MAX_SIZE=1000;
function sameScenario(a,b){if(a===undefined||b===undefined)return a===b;return sameKeys(a,'id armedAt seq priorVersion')&&sameKeys(b,'id armedAt seq priorVersion')&&['id','armedAt','seq','priorVersion'].every(k=>a[k]===b[k])}
function scenarioValid(s,t,seq){return sameKeys(s,'id armedAt seq priorVersion')&&s.id===SNB_ID&&int(s.armedAt,START,Math.min(t,MAXT-SNB_WAIT-SNB_RECOVERY))&&int(s.seq,1,seq)&&[2,3].includes(s.priorVersion)}
function scenarioInfo(a){const s=a?.scenario,t=a?.tick??START;if(!s)return {phase:'idle',remaining:0};const shock=s.armedAt+SNB_WAIT,age=t-shock;return {phase:t===s.armedAt?'armed':age<0?'prelude':age<SNB_WIDE?'shock':age<SNB_RECOVERY?'recovery':'completed',remaining:Math.max(0,shock-t)}}
function canArm(a){return !!a&&[2,3].includes(a.v)&&!a.position&&!a.debt&&a.tick<=MAXT-SNB_WAIT-SNB_RECOVERY}
function requireArm(a,c){if(!sameKeys(c,'type id')||c.type!=='scenario'||c.id!==SNB_ID||!canArm(a))throw Error('建玉・不足金のない未参加口座だけでシナリオを開始できます')}
// One pre-announced game-broker rule for NEW CHF orders. Historical positions
// are validated using their original entry tick, so closing/holding is unchanged.
function orderLimits(scenario,t,pair){
 const restricted=!!scenario&&t>=scenario.armedAt&&t<scenario.armedAt+SNB_WAIT+SNB_RECOVERY&&pair.split('/').includes('CHF');
 return {restricted,maxLev:restricted?SNB_MAX_LEV:LEVERAGE.at(-1),maxSize:restricted?SNB_MAX_SIZE:SIZES.at(-1)};
}
const waiting=a=>!!a.scenario&&a.tick===a.scenario.armedAt;
function marketYen(seed,t,j,e,scenario){
 const regular=marketYenRaw(seed,t,j,e);
 if(j!==currencyIndex.CHF||!scenario||t<=scenario.armedAt)return regular;
 const age=t-scenario.armedAt-SNB_WAIT;if(age>=SNB_RECOVERY)return regular;
 const euro=marketYenRaw(seed,t,currencyIndex.EUR,e);
 if(age<0){const floor=120080+hash(seed,t,97)%160;return Math.floor(euro*100000/floor)}
 const generatedGap=90500+hash(seed,scenario.armedAt,98)%10501;
 const strong= Math.round(euro*100000/generatedGap);
 return Math.round((strong*(SNB_RECOVERY-age)+regular*age)/SNB_RECOVERY);
}
function marketBases(seed,t,scenario){const e=marketEvent(seed,t);return GAME_ANCHORS.map((_,j)=>marketYen(seed,t,j,e,scenario))}
function midAt(seed,t,p,scenario){
 if(!expanded(p))return mid(bases(seed,t),p);
 const [a,b]=pairIndices[p],e=marketEvent(seed,t);return Math.round(marketYen(seed,t,a,e,scenario)*10**digits(p)/marketYen(seed,t,b,e,scenario));
}
function mid(base,p){
 if(p==='EUR/USD')return Math.round(base[1]*1e5/base[0]);
 if(p==='GBP/JPY')return base[2];
 if(p==='USD/JPY')return base[0];
 const [u,v]=p.split('/').map(c=>currencyIndex[c]);
 if(u===undefined||v===undefined||!Number.isSafeInteger(base[u])||!Number.isSafeInteger(base[v]))throw Error('pair');
 return Math.round(base[u]*10**digits(p)/base[v]);
}
function quote(seed,t,p,scenario){if(!PAIRS.includes(p))throw Error('pair');const m=midAt(seed,t,p,scenario),recent=(t-first+span*1e6)%span<6,spread=(expanded(p)?Math.max(3,Math.ceil(m*12/100000)):p==='EUR/USD'?9:p==='GBP/JPY'?19:9)+(recent?8:0);const age=scenario?t-scenario.armedAt-SNB_WAIT:-1,wide=p.includes('CHF')&&age>=0&&age<SNB_WIDE?Math.ceil(m*400*(SNB_WIDE-age)/(10000*SNB_WIDE)):0,full=spread+wide;return {mid:m,bid:m-Math.floor(full/2),ask:m+Math.ceil(full/2),tick:t}}
function candles(seed,p,end,minutes,count,scenario){if(!PAIRS.includes(p)||![1,5,15,30,60].includes(minutes)||!int(count,1,250)||!int(end,0,MAXT))throw Error('chart');const size=minutes*60/STEP,n=Math.floor(end/size),out=[];for(let k=Math.max(0,n-count+1);k<=n;k++){const first=k*size,last=Math.min(end,first+size-1);let o=0,h=-Infinity,l=Infinity,c=0;for(let i=first;i<=last;i++){c=midAt(seed,i,p,scenario);if(i===first)o=c;if(c>h)h=c;if(c<l)l=c}out.push({tick:first,last,open:o,high:h,low:l,close:c})}return out}
function requireFree(save){if(!save||save.version!==5||save.gameMode!=='free'||!int(save.walletYen)||!int(save.day,1,1000000)||(Object.hasOwn(save,'lifeSavings')&&!int(save.lifeSavings))||(Object.hasOwn(save,'cashLedger')&&!Array.isArray(save.cashLedger)))throw Error('自由生活V5の財布だけを使用できます')}
function create(save,seed,run){requireFree(save);if(Object.hasOwn(save,'junTradeV1')||!int(seed,1,0xffffffff)||typeof run!=='string'||!/^([0-9a-f]{24})$/.test(run))throw Error('既存または不正な口座');return {...save,junTradeV1:{v:2,anchor:{seq:0,rev:0,cuts:0,tick:START,funding:0,realized:0,cash:0,debt:0,position:null},run,seed,rev:0,tick:START,cash:0,debt:0,funding:0,realized:0,position:null,seq:0,journal:[]}}}
const rates=(seed,t,c,scenario)=>{if(c==='JPY')return [1000,1000];const q=quote(seed,t,c+'/JPY',scenario);return [q.bid,q.ask]};
const yenScale=p=>BigInt(10**digits(p))*1000n;
function pnl(seed,t,p,scenario){if(!p)return 0;const q=quote(seed,t,p.pair,scenario),exit=p.side===1?q.bid:q.ask;const raw=BigInt(exit-p.entry)*BigInt(p.size)*BigInt(p.side),[sell,buy]=rates(seed,t,p.pair.slice(-3),scenario);return roundDiv(raw*BigInt(raw<0?buy:sell),yenScale(p.pair))}
function estimate(seed,t,pair,side,size,lev,scenario){if(!PAIRS.includes(pair)||![1,-1].includes(side)||!SIZES.includes(size)||!LEVERAGE.includes(lev))throw Error('注文条件が不正');const limits=orderLimits(scenario,t,pair);if(size>limits.maxSize||lev>limits.maxLev)throw Error('SNB再現中のCHF新規注文は最大3倍・1,000通貨です。');const q=quote(seed,t,pair,scenario),entry=side===1?q.ask:q.bid;const gross=BigInt(entry)*BigInt(size);const margin=ceilDiv(gross*BigInt(rates(seed,t,pair.slice(-3),scenario)[1]),yenScale(pair)*BigInt(lev));return {pair,side,size,lev,entry,margin,at:t}}
function metrics(a){let unrealized=pnl(a.seed,a.tick,a.position,a.scenario),equity=a.cash-a.debt+unrealized,margin=a.position?.margin||0;return {unrealized,equity,margin,free:equity-margin,bp:margin?Number((BigInt(equity)*10000n-(equity<0?BigInt(margin)-1n:0n))/BigInt(margin)):null}}
// Game broker rule. Amounts are integer JPY; round the 1% reserve upward.
function withdrawal(a){const m=metrics(a),reserve=m.margin?ceilDiv(m.margin,100):0;return {reserve,available:a.debt?0:Math.max(0,Math.min(a.cash,m.equity-m.margin-reserve))}}
function equalP(x,y){if(x===null||y===null)return x===y;return !!x&&!!y&&['pair','side','size','lev','entry','margin','at','order'].every(k=>x[k]===y[k])}
function validP(p,seed,now,seq,v,sc){if(p===null)return true;if(!p||!allowedPair(p.pair,sc&&p.order<sc.seq?sc.priorVersion:v)||sc&&(p.order===sc.seq||p.order>sc.seq&&p.at<=sc.armedAt||p.order<sc.seq&&p.at>sc.armedAt)||!sameKeys(p,'pair side size lev entry margin at order')||!int(p.at,START,now)||!int(p.order,1,seq))return false;try{const x=estimate(seed,p.at,p.pair,p.side,p.size,p.lev,sc&&p.order<sc.seq?undefined:sc);return Object.keys(x).every(k=>x[k]===p[k])}catch{return false}}
function replayEntry(prev,j,seed,now,v,sc){const fail=()=>{throw Error('取引記録・建玉・残高が一致しません')};if(!sameKeys(j,'id rev tick kind amount wallet bank cash debt pair opened order')||j.id!==prev.seq+1||!int(j.tick,prev.tick,now)||!int(j.amount,-LIMIT,LIMIT)||!int(j.wallet)||!int(j.bank)||!int(j.cash)||!int(j.debt))return fail();let f=prev.funding,r=prev.realized,p=prev.position;const trade=allowedPair(j.pair,sc&&j.id<sc.seq?sc.priorVersion:v);let archived=prev.scenario;if(sc&&!sameScenario(archived,prev.seq>=sc.seq?sc:undefined))return fail();
 if(sc&&(j.id<sc.seq&&j.tick>sc.armedAt||j.id>sc.seq&&j.tick<sc.armedAt||j.id===sc.seq&&j.kind!=='scenario'))return fail();
 if(['deposit','withdraw','bank-in','bank-out'].includes(j.kind)){if(j.opened!==null||j.amount<=0)return fail();const sign=j.kind==='deposit'||j.kind==='bank-in'?1:-1;
  const held=sign<0&&p;if(held?(j.order!==p.order||j.pair!==p.pair):(j.order!==null||j.pair!==''))return fail();
  if(sign<0&&j.amount>withdrawal({...prev,seed,tick:j.tick,scenario:sc}).available)return fail();f+=sign*j.amount}
 else if(j.kind==='scenario'){if(!sc||j.id!==sc.seq||j.tick!==sc.armedAt||p||prev.debt||j.order!==null||!sameScenario(j.opened,sc)||j.pair!==''||j.amount!==0)return fail();archived=sc}
 else if(j.kind==='seizure'||j.kind==='debt-relief'){const adjustment=-prev.cash+(j.kind==='debt-relief'?prev.debt:0);if(p||j.order!==null||j.opened!==null||j.pair!==''||j.amount!==adjustment)return fail();f+=adjustment}
 else if(j.kind==='open'){if(p||prev.debt||sc&&j.id>sc.seq&&j.tick===sc.armedAt||!trade||!j.opened||j.amount!==0||!validP(j.opened,seed,j.tick,j.id,v,sc)||j.opened.at!==j.tick||j.opened.order!==j.id||j.order!==j.id||j.opened.pair!==j.pair||prev.cash+pnl(seed,j.tick,j.opened,sc)<j.opened.margin)return fail();p=j.opened}
 else if(j.kind==='close'||j.kind==='cut'){if(!p||j.opened!==null||p.order!==j.order||p.pair!==j.pair||pnl(seed,j.tick,p,sc)!==j.amount||(j.kind==='cut'&&prev.cash-prev.debt+j.amount>=p.margin))return fail();r+=j.amount;p=null}
 else return fail();
 const net=f+r,cuts=prev.cuts+(j.kind==='cut'?1:0);if(!int(j.rev,prev.rev+1,Number.MAX_SAFE_INTEGER)||j.rev!==j.tick-START+j.id-cuts||!int(f,-LIMIT,LIMIT)||!int(r,-LIMIT,LIMIT)||j.cash!==Math.max(0,net)||j.debt!==Math.max(0,-net))return fail();return {seq:j.id,rev:j.rev,cuts,tick:j.tick,funding:f,realized:r,cash:j.cash,debt:j.debt,position:p,...(archived?{scenario:{...archived}}:{})}}
function validate(save){requireFree(save);const a=save.junTradeV1,fail=()=>{throw Error('口座の形式または残高が一致しません。上書きしません')};if(!sameKeys(a,'v run seed rev tick cash debt funding realized position seq journal anchor'+(a?.v===4?' scenario':''))||![2,3,4].includes(a.v)||a.v===4&&!scenarioValid(a.scenario,a.tick,a.seq)||typeof a.run!=='string'||!/^[0-9a-f]{24}$/.test(a.run)||!int(a.seed,1,0xffffffff)||!int(a.rev,0,Number.MAX_SAFE_INTEGER)||!int(a.tick,START,MAXT)||!int(a.cash)||!int(a.debt)||!int(a.funding,-LIMIT,LIMIT)||!int(a.realized,-LIMIT,LIMIT)||a.cash-a.debt!==a.funding+a.realized||a.cash&&a.debt||!int(a.seq,0,a.rev)||!validP(a.position,a.seed,a.tick,a.seq,a.v,a.scenario)||!Array.isArray(a.journal)||a.journal.length!==Math.min(a.seq,24))return fail();
 let b=a.anchor;if(!sameKeys(b,'seq rev cuts tick funding realized cash debt position'+(a.scenario&&b?.seq>=a.scenario.seq?' scenario':''))||b.seq!==a.seq-a.journal.length||!int(b.cuts,0,b.seq)||!int(b.rev,0,a.rev)||b.rev!==b.tick-START+b.seq-b.cuts||!int(b.tick,START,a.tick)||!int(b.funding,-LIMIT,LIMIT)||!int(b.realized,-LIMIT,LIMIT)||!int(b.cash)||!int(b.debt)||b.cash&&b.debt||b.cash-b.debt!==b.funding+b.realized||!validP(b.position,a.seed,b.tick,b.seq,a.v,a.scenario)||(b.seq===0&&(b.tick!==START||b.funding!==0||b.realized!==0||b.cash!==0||b.debt!==0||b.position!==null)))return fail();
 const sc=a.scenario;if(!sameScenario(b.scenario,sc&&b.seq>=sc.seq?sc:undefined))return fail();if(sc&&(b.seq<sc.seq&&b.tick>sc.armedAt||b.seq>=sc.seq&&b.tick<sc.armedAt||b.seq>=sc.seq&&b.position&&b.position.order<sc.seq||b.seq===sc.seq&&(b.position||b.debt)))return fail();
 if(b.position&&b.cash-b.debt+pnl(a.seed,b.tick,b.position,sc)<b.position.margin)return fail();for(const j of a.journal)b=replayEntry(b,j,a.seed,a.tick,a.v,sc);if(!sameScenario(b.scenario,a.scenario)||b.seq!==a.seq||a.rev!==a.tick-START+a.seq-b.cuts||a.cash!==b.cash||a.debt!==b.debt||a.funding!==b.funding||a.realized!==b.realized||!equalP(a.position,b.position)||(a.position&&metrics(a).equity<a.position.margin))return fail();return a}
function token(a){return a.run+':'+a.rev}
function apply(save,expected,cmd){const old=validate(save);if(expected!==token(old))throw Error('別の操作が先に確定しました');const a={...old,rev:old.rev+1,journal:old.journal.slice()},s={...save,junTradeV1:a};
 function append(kind,amount,pair='',order=null){a.seq++;if(a.journal.length===24){a.anchor=replayEntry(a.anchor,a.journal[0],a.seed,a.tick,a.v,a.scenario);a.journal=a.journal.slice(1)}a.journal.push({id:a.seq,rev:a.rev,order,tick:a.tick,kind,amount,wallet:s.walletYen,bank:s.lifeSavings??0,cash:a.cash,debt:a.debt,pair,opened:kind==='open'?{...a.position}:kind==='scenario'?{...a.scenario}:null})}
 function balance(value){a.cash=Math.max(0,value);a.debt=Math.max(0,-value)}
 function settle(kind){if(!a.position)throw Error('建玉がありません');const n=pnl(a.seed,a.tick,a.position,a.scenario),pair=a.position.pair,order=a.position.order;balance(a.cash-a.debt+n);a.realized+=n;a.position=null;append(kind,n,pair,order)}
 if((sameKeys(cmd,'type amount')||sameKeys(cmd,'type amount order')&&['withdraw','bank-out'].includes(cmd.type))&&['deposit','withdraw','bank-in','bank-out'].includes(cmd.type)){const x=cmd.amount,bank=cmd.type.startsWith('bank-'),field=bank?'lifeSavings':'walletYen',inside=cmd.type==='deposit'||cmd.type==='bank-in';if(!int(x,1,LIMIT))throw Error('金額は正の整数円です');const prev=s[field]??0;if(inside){if(prev<x)throw Error('振替元の残高が不足');s[field]=prev-x;a.funding+=x;balance(a.cash-a.debt+x)}else{if(a.position?cmd.order!==a.position.order:Object.hasOwn(cmd,'order'))throw Error('建玉が変わりました。出金条件を再確認してください');if(x>withdrawal(a).available)throw Error('出金可能額を超えています');s[field]=prev+x;a.funding-=x;a.cash-=x}if(!bank)s.cashLedger=[...(s.cashLedger??[]),{day:s.day,delta:s.walletYen-prev,balance:s.walletYen}].slice(-24);append(cmd.type,x,!inside&&a.position?a.position.pair:'',!inside&&a.position?a.position.order:null)}
 else if(cmd?.type==='scenario'){requireArm(a,cmd);a.scenario={id:SNB_ID,armedAt:a.tick,seq:a.seq+1,priorVersion:a.v};a.v=4;append('scenario',0)}
 else if(sameKeys(cmd,'type pair side size lev')&&cmd.type==='open'){if(waiting(a))throw Error('次の市場tickから注文できます');if(a.position||a.debt)throw Error('先に建玉を決済するか不足金を返済してください');const p=estimate(a.seed,a.tick,cmd.pair,cmd.side,cmd.size,cmd.lev,a.scenario);if(a.cash+pnl(a.seed,a.tick,p,a.scenario)<p.margin)throw Error('スプレッド込みの証拠金が不足しています');if(a.v===2&&expanded(p.pair))a.v=3;a.position={...p,order:a.seq+1};append('open',0,p.pair,a.position.order)}
 else if(sameKeys(cmd,'type')&&cmd.type==='close')settle('close');
 else if(sameKeys(cmd,'type')&&['seizure','debt-relief'].includes(cmd.type)){if(a.position)throw Error('先に建玉を決済する必要があります');const adjustment=-a.cash+(cmd.type==='debt-relief'?a.debt:0);a.funding+=adjustment;balance(a.cash-a.debt+adjustment);append(cmd.type,adjustment)}
 else if(sameKeys(cmd,'type')&&cmd.type==='tick'){if(a.tick>=MAXT)throw Error('市場時計の上限です');a.tick++;if(a.position&&metrics(a).equity<a.position.margin)settle('cut')}
 else throw Error('不明な操作');validate(s);return s}
/* Internal game events only. applyReviewed does not accept these actions. */
function applyLife(save,kind){if(!['confiscate','bankruptcy'].includes(kind))throw Error('未確認の生活イベント');let s=save,a=validate(s);const hadPosition=!!a.position,realizedBefore=a.realized;if(hadPosition)s=apply(s,token(a),{type:'close'});a=validate(s);const receipt={kind,tick:a.tick,closed:hadPosition,settledPnl:a.realized-realizedBefore,seized:a.cash,relieved:kind==='bankruptcy'?a.debt:0};s=apply(s,token(a),{type:kind==='bankruptcy'?'debt-relief':'seizure'});receipt.remainingDebt=s.junTradeV1.debt;return {save:s,receipt}}
function review(save,c){const a=validate(save),common={run:a.run,seq:a.seq,kind:c.type,cash:a.cash,debt:a.debt};if(c.type==='scenario'){requireArm(a,c);return {...common,id:SNB_ID}}if(c.type==='open'){if(waiting(a))throw Error('次の市場tickから注文できます');const p=estimate(a.seed,a.tick,c.pair,c.side,c.size,c.lev,a.scenario);return {...common,tick:a.tick,pair:c.pair,side:c.side,size:c.size,lev:c.lev,entry:p.entry,required:p.margin,entryMark:pnl(a.seed,a.tick,p,a.scenario),order:a.position?.order??null}}
 if(c.type==='close'){const p=a.position;if(!p)throw Error('建玉がありません');const q=quote(a.seed,a.tick,p.pair,a.scenario);return {...common,tick:a.tick,order:p.order,pair:p.pair,side:p.side,size:p.size,lev:p.lev,entry:p.entry,required:p.margin,exit:p.side===1?q.bid:q.ask,pnl:pnl(a.seed,a.tick,p,a.scenario)}}
 if((c.type==='withdraw'||c.type==='bank-out')&&(a.position||Object.hasOwn(c,'order'))){
  if(!a.position||c.order!==a.position.order)throw Error('建玉が変わりました。出金条件を再確認してください');
  const p=a.position,q=quote(a.seed,a.tick,p.pair,a.scenario),w=withdrawal(a);return {...common,amount:c.amount,walletYen:save.walletYen,lifeSavings:save.lifeSavings??0,order:p.order,pair:p.pair,tick:a.tick,bid:q.bid,ask:q.ask,required:p.margin,reserve:w.reserve,available:w.available}
 }
 if(['deposit','withdraw','bank-in','bank-out'].includes(c.type))return {...common,amount:c.amount,walletYen:save.walletYen,lifeSavings:save.lifeSavings??0,order:a.position?.order??null};throw Error('確認対象外の操作')}
function sameReview(a,b){if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;const left=Object.keys(a),right=Object.keys(b);return left.length===right.length&&left.every(k=>Object.hasOwn(b,k)&&a[k]===b[k])}
function applyReviewed(save,expected,c,ticket){if(c.type!=='tick'&&!sameReview(review(save,c),ticket))throw Error('表示した見積または建玉が変わりました。再確認してください');return apply(save,expected,c)}
return Object.freeze({PAIRS,LEGACY_PAIRS,CURRENCIES,marketBases,SNB_ID,SNB_WAIT,SNB_RECOVERY,SNB_WIDE,SNB_MAX_LEV,SNB_MAX_SIZE,scenarioInfo,orderLimits,canArm,waiting,LEVERAGE,SIZES,START,MAXT,STEP,EPOCH,review,sameReview,applyReviewed,applyLife,create,validate,apply,metrics,withdrawal,estimate,quote,mid,bases,candles,news,digits,token,pnl})
});

