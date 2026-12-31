// UI only: never calls settlement, order, financial journal, or preference writers.
const calDialog=$('calendarDialog'),calVM=JunTradeCalendarViewModel,calAPI=JunTradeCalendarContract;
let calKey='',calChosen=null,calWindow=null,calLimit=0,calModel=null,calOrigin=null;
const calDay=t=>Math.floor((JunTrade.EPOCH+t*JunTrade.STEP+32400)/86400);
const calAbs=(day)=>Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
function calEl(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
function calDraw(a,n){
 if(!calDialog.open)return;
 const today=calDay(a.tick);if(calChosen===null)calChosen=today;if(calWindow===null)calWindow=today;
 calWindow=Math.max(today-20,Math.min(today,calWindow));
 calChosen=Math.max(calWindow,Math.min(calWindow+20,calChosen));
 const key=[marketContextKey,today,n.nextTick,calWindow,calChosen,calLimit].join('/');
 if(key!==calKey){
  const v=calVM.build(calAPI,JunTrade,a,{windowStartOffset:calWindow-today,selectedOffset:calChosen-today});
  calModel=v;const sel=v.selectedDay;const oldFocus=document.activeElement?.dataset?.calDate;
  const days=v.days.map(d=>{const b=calEl('button',d.short);b.type='button';b.dataset.calDate=d.key;b.append(calEl('small',d.weekday+(d.today?'・今日':'')));b.setAttribute('aria-label',d.key+' '+d.weekday+' '+d.label);b.setAttribute('aria-pressed',String(d.selected));return b});
  const left=$('calDays').scrollLeft;$('calDays').replaceChildren(...days);$('calDays').scrollLeft=left;
  if(oldFocus){const old=days.find(b=>b.dataset.calDate===oldFocus);if(old)old.focus({preventScroll:true})}
  $('calPrev').disabled=calWindow===today-20;$('calForward').disabled=calWindow===today;
  set('calSelected',sel.date.short+'（'+sel.date.weekday+'）の発表');set('calSummary',sel.summary);
  const next=v.knownNext;set('calNext',next?next.name+'　'+next.currency+' · '+next.time.short+' '+next.time.compact:'次の定例は未公表');
  const den=calVM.density(Math.max(240,Math.min(4096,innerWidth)),Math.max(100,Math.min(4096,innerHeight)),{chartFocus:chartFocusActive()});
  const count=Math.min(sel.rows.length,den.maxInitialRows+calLimit);
  $('calRows').replaceChildren(...sel.rows.slice().reverse().slice(0,count).map(x=>{const li=calEl('li'),time=calEl('time',x.time.compact+'　'+x.currency),label=calEl('b',x.name),small=calEl('small',x.status+(x.headline?' · '+x.headline:''));li.append(time,label,small);return li}));
  $('calMore').hidden=count>=sel.rows.length;set('calMore','続きを表示（残り'+Math.max(0,sel.rows.length-count)+'件）');
  set('calCaution',(sel.unknownFuture?'次回より先の予定は未公表です。':'')+'ゲーム時計（JST）。予想値・実績値・前回値は未提供です。');calKey=key;
 }
 const sec=calModel.knownNext?Math.max(0,(calModel.knownNext.dueTick-a.tick)*JunTrade.STEP):null;
 set('calCountdown',sec===null?'':('ゲーム内残り '+[Math.floor(sec/3600),Math.floor(sec%3600/60),sec%60].map(t=>String(t).padStart(2,'0')).join(':')));
}
function calSafe(a,n){if(!calDialog.open)return;try {calDraw(a,n)} catch(err){calModel=null;calKey='';set('calNext','カレンダーを読み込めません');set('calCountdown','');set('calSummary','この市場の定例発表に対応していません。');$('calRows').replaceChildren();$('calDays').replaceChildren();$('calMore').hidden=true;set('calCaution','取引画面はそのまま利用できます。')}}
function calSync(){if(!save||dead||!calDialog.open)return;const a=save.junTradeV1;calSafe(a,E.news(a.seed,a.tick))}
function calOpen(id){if(!save||dead||calDialog.open)return;calOrigin=id;calKey='';calLimit=0;calChosen=null;calWindow=null;calDialog.showModal();$('calDays').scrollLeft=0;calDialog.scrollTop=0;calSync();$('calClose').focus({preventScroll:true})}
$('calendarOpen').onclick=()=>calOpen('calendarOpen');$('calendarFocusOpen').onclick=()=>calOpen('calendarFocusOpen');
$('calClose').onclick=()=>calDialog.close();calDialog.addEventListener('close',()=>{const n=calOrigin&&$(calOrigin);if(n&&n.isConnected&&n.getClientRects().length)n.focus({preventScroll:true});calModel=null;calKey=''});
$('calDays').addEventListener('click',e=>{const b=e.target.closest('button[data-cal-date]');if(!b||!calDialog.open)return;calChosen=calAbs(b.dataset.calDate);calLimit=0;calSync()});
$('calPrev').onclick=()=>{calWindow-=7;calChosen=calWindow;calLimit=0;$('calDays').scrollLeft=0;calSync()};$('calForward').onclick=()=>{calWindow=Math.min(calDay(save.junTradeV1.tick),calWindow+7);calChosen=calWindow;calLimit=0;$('calDays').scrollLeft=0;calSync()};
$('calToday').onclick=()=>{calChosen=calWindow=calDay(save.junTradeV1.tick);calLimit=0;$('calDays').scrollLeft=0;calSync()};$('calMore').onclick=()=>{calLimit+=12;calSync()};
$('calSeriesBox').addEventListener('toggle',()=>{if(!$('calSeriesBox').open||$('calSeries').childElementCount)return;$('calSeries').replaceChildren(...calAPI.RELEASES.map(x=>{const li=calEl('li');li.append(calEl('em',x.currency),calEl('span',x.name),calEl('small',x.legacyName?'ゲーム内で公表':'参考'));return li}))});
window.addEventListener('resize',()=>{if(calDialog.open){calKey='';calSync()}});
