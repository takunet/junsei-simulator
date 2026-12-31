/* Calendar UI presentation-only contract for existing four scheduled events.
 * No prices, orders, storage, assets, DOM, external data, or product HTML edits. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.JunTradeCalendarViewModel=api})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';const DAY=86400,JST=32400,WINDOW_DAYS=21,PAGE=12,MAX_DAY_PAGES=4,DAY_NAMES=['日','月','火','水','木','金','土'];const F=Object.freeze;
 const ok=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b,fail=s=>{throw new RangeError(s)},pad=n=>String(n).padStart(2,'0');
 function labelDay(idx){const d=new Date(idx*DAY*1000);return F({key:`${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`,short:`${pad(d.getUTCMonth()+1)}/${pad(d.getUTCDate())}`,weekday:DAY_NAMES[d.getUTCDay()]})}
 function dayIndex(E,t){return Math.floor((E.EPOCH+t*E.STEP+JST)/DAY)}
 function bounds(E,idx){const lo=Math.ceil((idx*DAY-JST-E.EPOCH)/E.STEP),hi=Math.ceil(((idx+1)*DAY-JST-E.EPOCH)/E.STEP)-1;return F({lo,hi})}
 function timestamp(E,t){const seconds=E.EPOCH+t*E.STEP+JST,d=new Date(seconds*1000),day=labelDay(dayIndex(E,t));return F({date:day.key,short:day.short,weekday:day.weekday,time:`${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`,compact:`${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,label:`${day.short} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}（ゲーム時刻）`})}
 function countdown(E,from,due){const sec=(due-from)*E.STEP;return F({gameSeconds:sec,label:`${pad(Math.floor(sec/3600))}:${pad(Math.floor(sec%3600/60))}:${pad(sec%60)}`,clock:'ゲーム内残り'});}
 function row(E,x){const known=x.status==='published',masked=x.status==='masked-result-unavailable',pending=x.status==='announced';if(!known&&!masked&&!pending)fail('unknown calendar item status');
  return F({key:x.key,type:x.type,name:x.name,referenceLabel:x.referenceLabel??null,currency:x.currency,source:x.source,sourceLabel:'発表系列の公式資料（実数値の出所ではありません）',time:timestamp(E,x.dueTick),dueTick:x.dueTick,status:known?'公表済':masked?'結果未取得':'公表待ち',headline:known?x.headline:masked?'歴史速報と同刻のため、定例の結果は未取得です。':null,actualValue:'未提供',forecastValue:'未提供',previousValue:'未提供',valueNote:'数値・予想・前回値は未提供',sourceKind:'scheduled'});
 }
 function selectedDay(Calendar,E,a,idx,asOf,next){
  const b=bounds(E,idx),rows=[],seen=new Set(),lastPast=Math.min(b.hi,asOf,E.MAXT);let cursor=lastPast,pages=0,done=cursor<Math.max(0,b.lo);
  // On-demand selected date only. For currently published items, scan backward
  // by bounded existing projection pages. 160 ticks x 36 = one game day.
  // Never request a future market tick. No other date is pre-read.
  while(!done&&pages<MAX_DAY_PAGES){
   const projected=Calendar.projectExisting(E,a,{asOf:cursor,history:PAGE});pages++;
   if(!projected.past.length){done=true;break}
   for(const x of projected.past){if(x.dueTick>b.hi||x.dueTick>asOf)fail('future scheduled result');if(x.dueTick<b.lo){done=true;continue}if(!seen.has(x.key)){rows.push(row(E,x));seen.add(x.key)}}
   const oldest=projected.past.at(-1).dueTick;cursor=oldest-1;
   if(oldest-Calendar.SPAN<b.lo||cursor<0||projected.past.length<PAGE)done=true;
  }
  if(!done)fail('selected day history exceeds bounded page budget; do not silently truncate');
  const includesNext=!!next&&next.dueTick>=b.lo&&next.dueTick<=b.hi;if(includesNext&&!seen.has(next.key)){rows.push(row(E,next));seen.add(next.key)}
  rows.sort((a,b)=>a.dueTick-b.dueTick);
  const historicalAvailable=b.lo<=asOf&&b.hi>=0;
  // Fixed cadence is public, but future event identities beyond the one known
  // next item are not. Mark unknown only if an unannounced slot can lie in this day.
  const firstUnknown=next?next.dueTick+Calendar.SPAN:Infinity,earliestUnknown=firstUnknown===Infinity?Infinity:firstUnknown+Math.max(0,Math.ceil((b.lo-firstUnknown)/Calendar.SPAN))*Calendar.SPAN;
  const unknownFuture=earliestUnknown<=Math.min(b.hi,E.MAXT)&&earliestUnknown>asOf;
  let label;
  if(b.hi<0||b.lo>E.MAXT)label='ゲーム市場の範囲外';
  else if(!historicalAvailable&&!includesNext)label='予定未公表';
  else if(!rows.length)label=historicalAvailable?'公表済み定例なし':'予定未公表';
  else label=`${rows.filter(x=>x.status!=='公表待ち').length}件 公表時刻経過${includesNext?'・次回1件':''}`;
  return F({date:labelDay(idx),rows:F(rows),summary:label,includesNext,unknownFuture,unknownFutureLabel:unknownFuture?'次の定例以降の予定は未公表です。予定がないという意味ではありません。':null,historyReadPages:pages,elapsedHistoryComplete:true,initialRows:6,marketHistoryOnly:true});
 }
 function density(width,height,{chartFocus=false}={}){
  if(!ok(width,240,4096)||!ok(height,100,4096))fail('invalid viewport');
  // Same outer viewport range as the P1 short-landscape media query.
  const landscape=width>height&&width>=600&&width<=980&&height<=460;
  if(landscape)return F({mode:'landscape',calendarOnDemand:true,chartFocusCalStrip:!chartFocus,dateLayout:'single-row-scroll',dateVisible:7,minimumTouchPx:44,columns:'one-line',maxInitialRows:3});
  if(width>=1040)return F({mode:'desktop',calendarOnDemand:false,chartFocusCalStrip:true,dateLayout:'7-by-3-grid',dateVisible:21,minimumTouchPx:44,columns:'time|currency|release|status|value',maxInitialRows:6});
  if(width>=791)return F({mode:'tablet',calendarOnDemand:false,chartFocusCalStrip:true,dateLayout:'7-by-3-grid',dateVisible:21,minimumTouchPx:44,columns:'time|release|status',maxInitialRows:6});
  return F({mode:'portrait',calendarOnDemand:false,chartFocusCalStrip:true,dateLayout:'single-row-scroll',dateVisible:width<360?3:4,minimumTouchPx:44,columns:'two-line',maxInitialRows:4});
 }
 function build(Calendar,E,account,{asOf=account?.tick,windowStartOffset=0,selectedOffset=0}={}){
  if(!Calendar||typeof Calendar.projectExisting!=='function'||!E||!Number.isSafeInteger(E.EPOCH)||E.STEP!==15||!account||!ok(asOf,0,account.tick)||!ok(windowStartOffset,-20,0)||!ok(selectedOffset,windowStartOffset,windowStartOffset+WINDOW_DAYS-1))fail('invalid calendar presentation context');
  const base=Calendar.projectExisting(E,account,{asOf,history:0}),next=base.upcoming,today=dayIndex(E,asOf),start=today+windowStartOffset,selected=today+selectedOffset,view=selectedDay(Calendar,E,account,selected,asOf,next);
  const days=Array.from({length:WINDOW_DAYS},(_,i)=>{const idx=start+i,d=labelDay(idx),b=bounds(E,idx),isNext=next&&next.dueTick>=b.lo&&next.dueTick<=b.hi;
    const state=idx===selected?'selected':b.hi<0||b.lo>E.MAXT?'outside':isNext?'announced':idx>today?'unannounced':idx===today?'today':'history-on-demand';
    return F({...d,offset:idx-today,state,label:idx===selected?view.summary:state==='outside'?'範囲外':state==='announced'?'次回予告あり':state==='unannounced'?'予定未公表':state==='today'?'今日の市場履歴':'履歴を表示',selected:idx===selected,today:idx===today});});
  const upcoming=next?F({...row(E,next),remaining:countdown(E,asOf,next.dueTick)}):null;
  return F({source:'existing-regular-read-only',current:timestamp(E,asOf),asOf,clock:'ゲーム内時計（JST表示・現実の発表予定ではない）',days:F(days),windowDays:WINDOW_DAYS,knownNext:upcoming,selectedDay:view,calendarNote:'現在は定例の定性見出しのみ。数値・予想・前回値は正準データにないため未提供。未来の未公表予定は表示しません。',historySource:'ゲーム内の市場履歴（プレイヤー取引履歴とは別）',marketCatalogueCount:base.marketCatalogueCount,legacyHistoricalSeparate:true});
 }
 return F({WINDOW_DAYS,PAGE,MAX_DAY_PAGES,build,density});
});
