'use strict';
const A=require('node:assert/strict'),O=require('./indicator-oracle.cjs'),I=require('../fx-indicators-7758fcbd/src/jun-trade-indicators.js');
const E={PAIRS:['USD/JPY'],STEP:15,MAXT:100000,digits:()=>3,forAccount:a=>({marketCatalogueVersion:4,candles(seed,pair,end,minutes,count){const size=minutes*4,start=Math.max(0,(Math.floor(end/size)-count+1)*size),out=[];for(let t=start;t<=end;t+=size){let last=Math.min(end,t+size-1),v=[];for(let i=t;i<=last;i++)v.push(150000+Math.round(80*Math.sin(i*.037))+Math.floor(i/19));out.push({tick:t,last,open:v[0],high:Math.max(...v),low:Math.min(...v),close:v.at(-1)})}return out;},quote:()=>({bid:150123,ask:150134})})};
const account={run:'0123456789abcdef01234567',seed:1,v:6,tick:2214,marketEpoch:{alg:4,since:0},position:{pair:'USD/JPY',entry:150100}};
const config={mode:'price',sma:true,ema:true,bands:true,settings:I.settings({sma:[5,25,75]})};
const input=O.canonicalFromZero(E,account,{pair:'USD/JPY',minutes:1,batchBars:111}),want=O.oracle(input,config.settings);
let cp=null,actual=[];
for(let start=0;start<=account.tick;start+=100*4){let end=Math.min(account.tick,start+399),count=Math.floor((end-start)/4)+1;const f=I.canonicalFrame(E,account,{pair:'USD/JPY',minutes:1,endTick:end,count}),r=I.calculate(f,config.settings,cp);A.equal(r.historyAnchorTick,0);cp=r.checkpoint;actual.push(...r.series)}
function equal(a,b){if(a===null||b===null)return A.equal(a,b);if(typeof a==='number'&&typeof b==='number')return A.ok(Math.abs(a-b)<=1e-7,JSON.stringify([a,b]));if(typeof a==='object'&&typeof b==='object')for(const k of Object.keys(a))equal(a[k],b[k]);else A.equal(a,b)}
A.equal(want.length,actual.length);want.forEach((v,i)=>equal(v,actual[i]));A.equal(want.at(-1).closed,false);
const past=O.oracle(O.canonicalFromZero(E,account,{pair:'USD/JPY',minutes:1,endTick:1600,batchBars:50}),config.settings);for(let i=0;i<past.length-1;i++)equal(past[i],want[i]);
A.throws(()=>O.canonicalFromZero(E,account,{pair:'USD/JPY',minutes:1,endTick:account.tick+1}));
const values=O.expectedDetail(want.at(-1),config,3);A.equal(values.rows.length,8);A.equal(values.status,'形成中・仮値');
A.ok(O.expectedDetail(want[0],config,3).rows.every(x=>x.text==='—'));
A.equal(O.expectedDetail(want.at(-1),{...config,mode:'rsi'},3).rows.length,1);A.equal(O.expectedDetail(want.at(-1),{...config,mode:'macd'},3).rows.length,3);
A.equal(O.quotePrefix(E,account,'USD/JPY'),'現在 BID 150.123　ASK 150.134　ENTRY 150.100');
console.log(JSON.stringify({modelOnly:true,independentFormulaFamilies:5,rows:want.length,commonFinalizedPastRows:past.length-1,formingDifferent:true,futureReject:1,priceAndIndicatorReadouts:4}));
