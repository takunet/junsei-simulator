/* Comparison workspace: presentation-only, fixed preference schema. */
function makeJunTradeComparePreferences(){
 'use strict';const F=Object.freeze,KEY='jun_trade_compare_prefs_v1',MAX_BYTES=256;
 const PAIRS=F('USD/JPY EUR/USD GBP/JPY GBP/USD AUD/USD NZD/USD USD/CAD USD/CHF EUR/JPY EUR/GBP EUR/AUD EUR/NZD EUR/CAD EUR/CHF GBP/AUD GBP/NZD GBP/CAD GBP/CHF AUD/JPY AUD/NZD AUD/CAD AUD/CHF NZD/JPY NZD/CAD NZD/CHF CAD/JPY CAD/CHF CHF/JPY USD/SGD SGD/JPY'.split(' ')),FRAMES=F([1,5,15,30,60]),IND=F(['none','sma','ema','bands','rsi','macd']);
 const defaults=()=>({v:1,enabled:false,pair:'EUR/USD',minutes:5,indicator:'none'});
 function validate(p){if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).sort().join(',')!=='enabled,indicator,minutes,pair,v'||p.v!==1||typeof p.enabled!=='boolean'||!PAIRS.includes(p.pair)||!FRAMES.includes(p.minutes)||!IND.includes(p.indicator))throw RangeError('比較チャート設定が不正です');const q={v:1,enabled:p.enabled,pair:p.pair,minutes:p.minutes,indicator:p.indicator};if(JSON.stringify(q).length>MAX_BYTES)throw RangeError('比較設定が大きすぎます');return q}
 return F({KEY,MAX_BYTES,PAIRS,FRAMES,IND,defaults,validate});
}
