/* Shared by the parent preference-only port and child display UI. No storage. */
function makeJunTradeIndicatorPreferences(){
 'use strict';const F=Object.freeze,VERSION=1,MAX_BYTES=4096,fail=()=>{throw RangeError('指標表示設定が不正です')};
 const lineKeys=F(['sma1','sma2','sma3','ema1','ema2','ema3','bands','rsi','macd','signal']),histKeys=F(['histUp','histDown']),styleKeys=F([...lineKeys,...histKeys]);
 const WIDTHS=F([1,1.35,1.8,2.4]);
 const palette=F({auto:F({label:'テーマ自動',dark:null,light:null}),gold:F({label:'金',dark:'#e7b14a',light:'#895400'}),cyan:F({label:'水色',dark:'#65c5ed',light:'#006c9c'}),purple:F({label:'紫',dark:'#bf90ef',light:'#7045a5'}),rose:F({label:'桃',dark:'#ee9abf',light:'#a81958'}),mint:F({label:'緑',dark:'#76d0ad',light:'#00755a'}),blue:F({label:'青',dark:'#9baaf0',light:'#424fa5'}),silver:F({label:'銀',dark:'#d1dce4',light:'#49586b'}),amber:F({label:'橙',dark:'#ffc579',light:'#8a4d00'})});
 const exact=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
 const period=n=>{if(!Number.isSafeInteger(n)||n<1||n>200)fail();return n};
 function periods(a){if(!Array.isArray(a)||a.length<1||a.length>3||new Set(a).size!==a.length)fail();return F(a.map(period).sort((a,b)=>a-b))}
 function normalizeSettings(s){if(!exact(s,['sma','ema','bands','rsi','macd'])||!exact(s.bands,['period','multiple'])||!exact(s.macd,['fast','slow','signal']))fail();const f=period(s.macd.fast),l=period(s.macd.slow),sig=period(s.macd.signal),mult=s.bands.multiple;if(!(f<l)||!Number.isFinite(mult)||mult<=0||mult>10)fail();return F({sma:periods(s.sma),ema:periods(s.ema),bands:F({period:period(s.bands.period),multiple:mult}),rsi:period(s.rsi),macd:F({fast:f,slow:l,signal:sig})})}
 function normalize(o){if(!exact(o,['mode','sma','ema','bands','settings','styles'])||!['price','rsi','macd'].includes(o.mode)||!['sma','ema','bands'].every(k=>typeof o[k]==='boolean')||!exact(o.styles,styleKeys))fail();const styles={};for(const k of styleKeys){const row=o.styles[k],line=lineKeys.includes(k);if(!exact(row,line?['color','width']:['color'])||typeof row.color!=='string'||!Object.hasOwn(palette,row.color)||line&&!WIDTHS.includes(row.width))fail();styles[k]=F(line?{color:row.color,width:row.width}:{color:row.color})}return F({mode:o.mode,sma:o.sma,ema:o.ema,bands:o.bands,settings:normalizeSettings(o.settings),styles:F(styles)})}
 function defaults(){return normalize({mode:'price',sma:false,ema:false,bands:false,settings:{sma:[5,25,75],ema:[12,26],bands:{period:20,multiple:2},rsi:14,macd:{fast:12,slow:26,signal:9}},styles:Object.fromEntries(styleKeys.map(k=>[k,lineKeys.includes(k)?{color:'auto',width:1.35}:{color:'auto'}]))})}
 function pack(config){return F({version:VERSION,config:normalize(config)})}
 function unpack(raw){if(!exact(raw,['version','config'])||raw.version!==VERSION)fail();return normalize(raw.config)}
 function resolved(config,light=false){const c=normalize(config),styleInk={};for(const key of styleKeys){const x=c.styles[key],pc=palette[x.color];styleInk[key]=F({ink:light?pc.light:pc.dark,width:x.width??null})}return F(styleInk)}
 return F({VERSION,MAX_BYTES,lineKeys,histKeys,styleKeys,WIDTHS,palette,normalize,defaults,pack,unpack,resolved});
}
