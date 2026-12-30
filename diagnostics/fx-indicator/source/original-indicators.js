/* JUN TRADE game chart indicators. Pure display calculations; no trading, save,
 * network, market mutation, signals or external dependency. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.JunTradeIndicators=api})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const TIMEFRAMES=Object.freeze([1,5,15,30,60]), MAX_PERIOD=200, MAX_BARS=250;
 const DEFAULT=Object.freeze({sma:Object.freeze([5,25,75]),ema:Object.freeze([12,26]),bands:Object.freeze({period:20,multiple:2}),rsi:14,macd:Object.freeze({fast:12,slow:26,signal:9})});
 const fail=s=>{throw new RangeError(s)},isInt=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
 const cleanZero=n=>n===0?0:n;
 const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
 function period(n){if(!isInt(n,1,MAX_PERIOD))fail('invalid indicator period');return n}
 function periods(a){if(!Array.isArray(a)||a.length<1||a.length>5||new Set(a).size!==a.length)fail('invalid moving-average periods');return Object.freeze(a.map(period).sort((a,b)=>a-b))}
 function settings(o={}){
  if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).some(k=>!['sma','ema','bands','rsi','macd'].includes(k)||o[k]==null))fail('invalid indicator settings');
  const bands={...DEFAULT.bands,...o.bands},macd={...DEFAULT.macd,...o.macd};
  if(o.bands!=null&&(typeof o.bands!=='object'||Array.isArray(o.bands)||Object.keys(o.bands).some(k=>!['period','multiple'].includes(k))))fail('invalid bands settings');
  if(o.macd!=null&&(typeof o.macd!=='object'||Array.isArray(o.macd)||Object.keys(o.macd).some(k=>!['fast','slow','signal'].includes(k))))fail('invalid MACD settings');
  period(bands.period);if(!Number.isFinite(bands.multiple)||bands.multiple<=0||bands.multiple>10)fail('invalid bands deviation');
  period(macd.fast);period(macd.slow);period(macd.signal);if(macd.fast>=macd.slow)fail('MACD fast must be shorter');
  return Object.freeze({sma:periods(o.sma??DEFAULT.sma),ema:periods(o.ema??DEFAULT.ema),bands:Object.freeze(bands),rsi:period(o.rsi??DEFAULT.rsi),macd:Object.freeze(macd)})
 }
 function validated(frame){
  if(!frame||typeof frame.sourceKey!=='string'||!frame.sourceKey||!TIMEFRAMES.includes(frame.minutes)||!isInt(frame.barTicks,1,100000)||!isInt(frame.stepSeconds,1,60)||frame.barTicks*frame.stepSeconds!==frame.minutes*60||!isInt(frame.endTick,0,Number.MAX_SAFE_INTEGER)||!isInt(frame.accountTick,frame.endTick,Number.MAX_SAFE_INTEGER)||!Array.isArray(frame.rows)||frame.rows.length>MAX_BARS)fail('invalid indicator frame');
  const {rows,barTicks:size,endTick}=frame;
  if(!rows.length)return;
  for(let i=0;i<rows.length;i++){
   const r=rows[i];if(!r||!isInt(r.tick,0,endTick)||r.tick%size!==0||!isInt(r.last,r.tick,Math.min(endTick,r.tick+size-1))||!['open','high','low','close'].every(k=>isInt(r[k],1,Number.MAX_SAFE_INTEGER))||r.high<Math.max(r.open,r.close)||r.low>Math.min(r.open,r.close)||r.low>r.high)fail('invalid actual OHLC bar');
   if(i&&r.tick!==rows[i-1].tick+size)fail('noncontiguous OHLC');
   if(i<rows.length-1&&r.last!==r.tick+size-1)fail('partial historical bar');
  }
  if(rows[rows.length-1].last!==endTick)fail('OHLC not aligned to actual as-of tick');
 }
 function canonicalFrame(E,account,options){
  if(!E||typeof E.forAccount!=='function'||!account||!options||typeof options!=='object')fail('invalid market context');
  const {pair,minutes,endTick=account.tick,count=MAX_BARS}=options;
  if(!Array.isArray(E.PAIRS)||!E.PAIRS.includes(pair)||!TIMEFRAMES.includes(minutes)||!isInt(count,1,MAX_BARS)||!isInt(endTick,0,account.tick)||!isInt(account.tick,0,E.MAXT)||!isInt(account.seed,1,0xffffffff)||!isInt(E.STEP,1,60)||minutes*60%E.STEP!==0)fail('invalid canonical chart query');
  const market=E.forAccount(account),barTicks=minutes*60/E.STEP,digits=E.digits(pair);
  // Identity is independent of view count/end tick, but changes when an old
  // market epoch migrates, manual scenario changes, or a different account/pair/frame is selected.
  const sourceKey=JSON.stringify(stable({run:account.run,seed:account.seed,v:account.v,marketVersion:market.marketCatalogueVersion,epoch:account.marketEpoch??null,scenario:account.scenario??null,pair,minutes,barTicks,digits}));
  const rows=market.candles(account.seed,pair,endTick,minutes,count,account.scenario).map(r=>Object.freeze({...r}));
  const frame=Object.freeze({sourceKey,pair,minutes,barTicks,stepSeconds:E.STEP,digits,accountTick:account.tick,endTick,rows:Object.freeze(rows),unit:'integer-mid-price-unit'});validated(frame);
  return frame;
 }
 // A checkpoint can continue only an exact, contiguous finalized prefix in the
 // same market/timeframe/settings; WeakMap storage is ephemeral and never saved.
 const privateState=new WeakMap();
 function newState(frame,settingKey,c){const emaPeriods=[...new Set([...c.ema,c.macd.fast,c.macd.slow])];return {sourceKey:frame.sourceKey,barTicks:frame.barTicks,settingKey,anchorTick:frame.rows[0]?.tick??null,lastTick:null,count:0,recent:[],window:Math.max(...c.sma,...emaPeriods,c.bands.period),ema:Object.fromEntries(emaPeriods.map(n=>[n,null])),rsi:{prev:null,changes:0,gain:0,loss:0},signal:{count:0,seed:0,value:null}}}
 function clone(s){return {...s,recent:s.recent.slice(),ema:{...s.ema},rsi:{...s.rsi},signal:{...s.signal}}}
 const average=(x)=>{const a=x[0];return a+x.reduce((sum,b)=>sum+(b-a),0)/x.length};
 const last=(a,n)=>a.slice(a.length-n);
 const emaStep=(value,x,p)=>cleanZero(value+2/(p+1)*(x-value));
 function number(x){if(x===null)return null;if(!Number.isFinite(x))fail('non-finite indicator');return cleanZero(x)}
 function feed(s,r,c){
  const x=r.close;s.count++;s.recent.push(x);if(s.recent.length>s.window)s.recent.shift();
  const ma=n=>s.count>=n?number(average(last(s.recent,n))):null;
  const sma=Object.fromEntries(c.sma.map(n=>[n,ma(n)]));
  for(const k in s.ema){const n=Number(k);s.ema[k]=s.count<n?null:s.count===n?ma(n):number(emaStep(s.ema[k],x,n))}
  const ema=Object.fromEntries(c.ema.map(n=>[n,s.ema[n]]));
  const middle=ma(c.bands.period);let bands={middle:null,upper:null,lower:null,stdev:null};
  if(middle!==null){const a=last(s.recent,c.bands.period),sd=Math.sqrt(a.reduce((sum,v)=>sum+(v-middle)**2,0)/a.length);bands={middle,upper:number(middle+c.bands.multiple*sd),lower:number(middle-c.bands.multiple*sd),stdev:number(sd)}}
  let rsi=null;const rs=s.rsi;
  if(rs.prev!==null){const delta=x-rs.prev,g=Math.max(delta,0),l=Math.max(-delta,0);rs.changes++;
   if(rs.changes<=c.rsi){rs.gain+=g;rs.loss+=l;if(rs.changes===c.rsi){rs.gain/=c.rsi;rs.loss/=c.rsi}}
   else {rs.gain+=(g-rs.gain)/c.rsi;rs.loss+=(l-rs.loss)/c.rsi}
   if(rs.changes>=c.rsi)rsi=number(rs.loss===0?(rs.gain===0?50:100):rs.gain===0?0:100*rs.gain/(rs.gain+rs.loss));
  }rs.prev=x;
  let macd={line:null,signal:null,histogram:null};const fast=s.ema[c.macd.fast],slow=s.ema[c.macd.slow];
  if(fast!==null&&slow!==null){const line=number(fast-slow),q=s.signal;q.count++;
   if(q.count<=c.macd.signal){q.seed+=line;if(q.count===c.macd.signal)q.value=number(q.seed/c.macd.signal)}else q.value=number(emaStep(q.value,line,c.macd.signal));
   macd={line,signal:q.value,histogram:q.value===null?null:number(line-q.value)}
  }
  s.lastTick=r.tick;
  return Object.freeze({tick:r.tick,last:r.last,closed:r.last===r.tick+s.barTicks-1,close:x,sma:Object.freeze(sma),ema:Object.freeze(ema),bands:Object.freeze(bands),rsi,macd:Object.freeze(macd)})
 }
 function calculate(frame,options={},checkpoint=null){
  validated(frame);const c=settings(options),settingKey=JSON.stringify(c),known=checkpoint===null?null:privateState.get(checkpoint);
  if(checkpoint!==null&&(!known||known.sourceKey!==frame.sourceKey||known.barTicks!==frame.barTicks||known.settingKey!==settingKey))fail('checkpoint not from this chart series');
  if(known&&known.lastTick!==null&&known.lastTick+known.barTicks-1>frame.endTick)fail('checkpoint includes not-yet-observed history');
  let state=known?clone(known):newState(frame,settingKey,c);
  if(frame.rows.length){const first=frame.rows[0].tick,expected=state.lastTick===null?state.anchorTick:state.lastTick+state.barTicks;
   if(expected!==null&&first!==expected)fail('checkpoint continuation must start at next unprocessed bar');if(state.anchorTick===null)state.anchorTick=first}
  const series=[];
  for(const r of frame.rows){const closed=r.last===r.tick+state.barTicks-1;series.push(feed(closed?state:clone(state),r,c))}
  const cp=Object.freeze({sourceKey:state.sourceKey,barTicks:state.barTicks,anchorTick:state.anchorTick,lastClosedTick:state.lastTick,closedCount:state.count,settingKey});privateState.set(cp,clone(state));
  // The final forming bar is provisional and NEVER advances the checkpoint.
  return Object.freeze({sourceKey:frame.sourceKey,minutes:frame.minutes,digits:frame.digits??null,asOfTick:frame.endTick,settings:c,historyAnchorTick:state.anchorTick,series:Object.freeze(series),checkpoint:cp})
 }
 return Object.freeze({TIMEFRAMES,MAX_BARS,MAX_PERIOD,DEFAULT,settings,canonicalFrame,calculate});
});
