'use strict';
const A=require('node:assert/strict');
// Independent display oracle. Calls the game's scoped canonical OHLC only;
// deliberately does not call JunTradeIndicators or the UI history/paint code.
function canonicalFromZero(E,account,{pair,minutes,endTick=account.tick,batchBars=120}){
 A.ok(E.PAIRS.includes(pair)&&[1,5,15,30,60].includes(minutes));
 A.ok(Number.isSafeInteger(endTick)&&endTick>=0&&endTick<=account.tick);
 A.ok(Number.isInteger(batchBars)&&batchBars>=1&&batchBars<=250);
 const size=minutes*60/E.STEP,market=E.forAccount(account),frozen=JSON.stringify(account),rows=[];
 A.ok(Number.isInteger(size)&&size>0);
 for(let first=0;first<=endTick;first+=batchBars*size){
  const last=Math.min(endTick,first+batchBars*size-1),count=Math.floor((last-first)/size)+1;
  const q=market.candles(account.seed,pair,last,minutes,count,account.scenario);
  A.equal(q.length,count);
  q.forEach((r,i)=>{
   A.equal(r.tick,first+i*size);A.equal(r.last,Math.min(r.tick+size-1,last));
   A.ok(['open','high','low','close'].every(k=>Number.isSafeInteger(r[k])&&r[k]>0));
   A.ok(r.high>=r.open&&r.high>=r.close&&r.low<=r.open&&r.low<=r.close);
   rows.push({...r});
  });
 }
 A.equal(JSON.stringify(account),frozen);A.equal(rows[0].tick,0);A.equal(rows.at(-1).last,endTick);
 return {pair,minutes,size,endTick,rows}
}
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
function oracle(frame,settings){
 const closes=[],ema=new Map(),macdValues=[];let gain=0,loss=0,prev=null,signal=null;
 const periods=[...new Set([...settings.ema,settings.macd.fast,settings.macd.slow])];
 const ma=n=>closes.length<n?null:avg(closes.slice(-n));
 return frame.rows.map((r,index)=>{
  const z=r.close;closes.push(z);
  for(const n of periods){
   if(closes.length<n)ema.set(n,null);
   else if(closes.length===n)ema.set(n,ma(n));
   else ema.set(n,(2*z+(n-1)*ema.get(n))/(n+1));
  }
  const middle=ma(settings.bands.period);
  const sigma=middle===null?null:Math.sqrt(avg(closes.slice(-settings.bands.period).map(x=>(x-middle)**2)));
  let rsi=null;
  if(prev!==null){
   const up=Math.max(0,z-prev),down=Math.max(0,prev-z),n=settings.rsi;
   if(index<=n){gain+=up;loss+=down;if(index===n){gain/=n;loss/=n}}
   else{gain=(gain*(n-1)+up)/n;loss=(loss*(n-1)+down)/n}
   if(index>=n)rsi=gain===0&&loss===0?50:loss===0?100:gain===0?0:100-100/(1+gain/loss);
  }
  prev=z;
  const fast=ema.get(settings.macd.fast),slow=ema.get(settings.macd.slow),line=fast===null||slow===null?null:fast-slow;
  if(line!==null){
   const n=settings.macd.signal;macdValues.push(line);
   if(macdValues.length===n)signal=avg(macdValues);
   else if(macdValues.length>n)signal=(2*line+(n-1)*signal)/(n+1);
  }
  const zero=n=>n===0?0:n;
  return {tick:r.tick,last:r.last,closed:r.last===r.tick+frame.size-1,close:z,
   sma:Object.fromEntries(settings.sma.map(n=>[n,ma(n)])),
   ema:Object.fromEntries(settings.ema.map(n=>[n,ema.get(n)])),
   bands:{upper:sigma===null?null:middle+settings.bands.multiple*sigma,middle,lower:sigma===null?null:middle-settings.bands.multiple*sigma,stdev:sigma},rsi,
   macd:{line:zero(line),signal:zero(signal),histogram:line===null||signal===null?null:zero(line-signal)}};
 })
}
const formatPrice=(n,d)=>{if(n===null)return '—';A.ok(Number.isFinite(n));const s=(n/10**d).toFixed(d+2);return Number(s)===0?(0).toFixed(d+2):s};
function expectedDetail(row,config,digits){
 const s=config.settings,v=[];
 if(config.mode==='rsi')v.push({name:'RSI'+s.rsi,text:row.rsi===null?'—':row.rsi.toFixed(1)});
 else if(config.mode==='macd')for(const [name,value]of [['MACD',row.macd.line],['Signal',row.macd.signal],['Hist',row.macd.histogram]])v.push({name,text:formatPrice(value,digits)});
 else{
  if(config.sma)for(const n of s.sma)v.push({name:'SMA'+n,text:formatPrice(row.sma[n],digits)});
  if(config.ema)for(const n of s.ema)v.push({name:'EMA'+n,text:formatPrice(row.ema[n],digits)});
  if(config.bands)for(const [name,value]of [['BB+',row.bands.upper],['BB中央',row.bands.middle],['BB−',row.bands.lower]])v.push({name,text:formatPrice(value,digits)});
 }
 return {status:row.closed?'確定足':'形成中・仮値',rows:v.map(x=>({...x,dialogText:x.name+' '+(x.text==='—'?'未算出':x.text)}))};
}
function quotePrefix(E,account,pair){
 const market=E.forAccount(account),q=market.quote(account.seed,account.tick,pair,account.scenario),d=E.digits(pair),fmt=v=>(v/10**d).toFixed(d);
 return '現在 BID '+fmt(q.bid)+'　ASK '+fmt(q.ask)+(account.position?.pair===pair?'　ENTRY '+fmt(account.position.entry):'')
}
module.exports={canonicalFromZero,oracle,expectedDetail,quotePrefix};
