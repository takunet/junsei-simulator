/* Main-game owner of a single finance screen. No financial storage or network.
   Child can access only the explicit authenticated indicator UI preference,
   never the full V5 document or arbitrary browser storage. */
(function(g,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else g.__JUN_FINANCE_CHANNEL=a})(globalThis,function(){
'use strict';
const TAG='jun-finance-port-v1',METHODS=['hello','load','commit','exit','indicator-prefs-read','indicator-prefs-write','compare-prefs-read','compare-prefs-write'],COMMANDS=['deposit','withdraw','bank-in','bank-out','open','close','tick','scenario','reserve','replace-reserve','cancel-reserve'];
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys.split(' ').sort().join(',');
const positive=x=>Number.isSafeInteger(x)&&x>=1&&x<=Number.MAX_SAFE_INTEGER;
const safeBody=x=>{try{const n=JSON.stringify(x);return typeof n==='string'&&n.length<=16384}catch{return false}};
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

/* Parent only: one browser presentation preference key, never V5/IDB/session save. */
function makeIndicatorPreferenceAdapter(win,PREF){
 'use strict';const key='jun_trade_indicator_prefs_v1';
 const fail=()=>({status:'unavailable'});
 function read(){try{const raw=win.localStorage.getItem(key);if(raw===null)return {status:'empty'};if(typeof raw!=='string'||raw.length>PREF.MAX_BYTES)return {status:'invalid'};try{return {status:'saved',preference:PREF.pack(PREF.unpack(JSON.parse(raw)))}}catch{return {status:'invalid'}}}catch{return fail()}}
 function write(preference){const canonical=PREF.pack(PREF.unpack(preference)),raw=JSON.stringify(canonical);if(raw.length>PREF.MAX_BYTES)return {status:'invalid'};try{const store=win.localStorage;if(store.getItem(key)!==raw)store.setItem(key,raw);return store.getItem(key)===raw?{status:'saved'}:fail()}catch{return fail()}}
 return Object.freeze({read,write});
}

/* Comparison workspace: presentation-only, fixed preference schema. */
function makeJunTradeComparePreferences(){
 'use strict';const F=Object.freeze,KEY='jun_trade_compare_prefs_v1',MAX_BYTES=256;
 const PAIRS=F('USD/JPY EUR/USD GBP/JPY GBP/USD AUD/USD NZD/USD USD/CAD USD/CHF EUR/JPY EUR/GBP EUR/AUD EUR/NZD EUR/CAD EUR/CHF GBP/AUD GBP/NZD GBP/CAD GBP/CHF AUD/JPY AUD/NZD AUD/CAD AUD/CHF NZD/JPY NZD/CAD NZD/CHF CAD/JPY CAD/CHF CHF/JPY USD/SGD SGD/JPY'.split(' ')),FRAMES=F([1,5,15,30,60]),IND=F(['none','sma','ema','bands','rsi','macd']);
 const defaults=()=>({v:1,enabled:false,pair:'EUR/USD',minutes:5,indicator:'none'});
 function validate(p){if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).sort().join(',')!=='enabled,indicator,minutes,pair,v'||p.v!==1||typeof p.enabled!=='boolean'||!PAIRS.includes(p.pair)||!FRAMES.includes(p.minutes)||!IND.includes(p.indicator))throw RangeError('比較チャート設定が不正です');const q={v:1,enabled:p.enabled,pair:p.pair,minutes:p.minutes,indicator:p.indicator};if(JSON.stringify(q).length>MAX_BYTES)throw RangeError('比較設定が大きすぎます');return q}
 return F({KEY,MAX_BYTES,PAIRS,FRAMES,IND,defaults,validate});
}
 /* Parent only: a second fixed presentation preference, no V5/IDB/session save. */
 function makeComparePreferenceAdapter(win,PREF){const unavailable=()=>({status:'unavailable'});return Object.freeze({read(){try{const raw=win.localStorage.getItem(PREF.KEY);if(raw===null)return {status:'empty'};if(typeof raw!=='string'||raw.length>PREF.MAX_BYTES)return {status:'invalid'};try{return {status:'saved',preference:PREF.validate(JSON.parse(raw))}}catch{return {status:'invalid'}}}catch{return unavailable()}},write(preference){let raw;try{raw=JSON.stringify(PREF.validate(preference))}catch{return {status:'invalid'}};if(raw.length>PREF.MAX_BYTES)return {status:'invalid'};try{const storage=win.localStorage;if(storage.getItem(PREF.KEY)!==raw)storage.setItem(PREF.KEY,raw);return storage.getItem(PREF.KEY)===raw?{status:'saved'}:unavailable()}catch{return unavailable()}}})}
 const PREF=makeJunTradeIndicatorPreferences(),COMPARE=makeJunTradeComparePreferences();
function serve(session,port,options={}){
 if(!session||typeof session.load!=='function'||typeof session.commit!=='function'||typeof session.close!=='function'||typeof session.balances!=='function')throw Error('金融セッションがありません');
 let live=true,last=0,authenticated=!options.nonce;const stop=()=>{if(!live)return;live=false;port.onmessage=null;try{port.close()}catch{}try{session.close()}catch{}};
 const reply=(id,ok,value)=>{if(!live)return;try{port.postMessage(ok?{id,ok,value}:{id,ok,error:String(value?.message||value).slice(0,300)})}catch{stop()}};
 const result=s=>{const d=session.balances();return {version:s.version,gameMode:s.gameMode,day:s.day,walletYen:s.walletYen,lifeSavings:s.lifeSavings,cashLedger:s.cashLedger,junTradeV1:s.junTradeV1,debtOverview:{existingDebt:d.existingDebt,financialShortfall:d.financialShortfall,totalDebt:d.totalDebt}}};
 port.onmessage=ev=>{if(!live)return;const m=ev.data,id=m?.id;if(!positive(id))return;
  if(id<=last){reply(id,false,'古い要求です。残高を再確認してください');return}
  last=id;if(!exact(m,'tag id method args')||m.tag!==TAG||!METHODS.includes(m.method)||!safeBody(m.args)){reply(id,false,'未対応の金融操作です');return}
  try{
   if(m.method==='hello'){if(authenticated||!exact(m.args,'nonce')||m.args.nonce!==options.nonce)throw Error('金融画面の出所を確認できません');authenticated=true;reply(id,true,null);return}
   if(!authenticated)throw Error('金融画面の接続が未確認です');
   // A preference RPC has a separate fixed schema and never calls session or onState.
   if(m.method==='indicator-prefs-read'||m.method==='indicator-prefs-write'){
    if(!/^[0-9a-f]{32}$/.test(options.nonce||''))throw Error('金融画面の出所を確認できません');
    if(m.method==='indicator-prefs-read'){if(!exact(m.args,''))throw Error('表示設定の読込が不正です');reply(id,true,options.indicatorPrefs?.read()??{status:'unavailable'});return}
    if(!exact(m.args,'preference')||JSON.stringify(m.args.preference).length>PREF.MAX_BYTES)throw Error('表示設定の保存が不正です');
    const preference=PREF.pack(PREF.unpack(m.args.preference));reply(id,true,options.indicatorPrefs?.write(preference)??{status:'unavailable'});return;
   }
    if(m.method==='compare-prefs-read'||m.method==='compare-prefs-write'){
     if(!/^[0-9a-f]{32}$/.test(options.nonce||''))throw Error('金融画面の出所を確認できません');
     if(m.method==='compare-prefs-read'){if(!exact(m.args,''))throw Error('比較設定の読込が不正です');reply(id,true,options.comparePrefs?.read()??{status:'unavailable'});return}
     if(!exact(m.args,'preference')||JSON.stringify(m.args.preference).length>COMPARE.MAX_BYTES)throw Error('比較設定の保存が不正です');
     const preference=COMPARE.validate(m.args.preference);reply(id,true,options.comparePrefs?.write(preference)??{status:'unavailable'});return;
    }
    if(m.method==='exit'){if(!exact(m.args,''))throw Error('終了操作が不正です');reply(id,true,null);stop();try{options.onExit?.()}catch{}return}
   let next;
   if(m.method==='load'){if(!exact(m.args,''))throw Error('読み込み操作が不正です');next=session.load()}
   else{if(!exact(m.args,'expected cmd approval')||typeof m.args.expected!=='string'||!m.args.cmd||!COMMANDS.includes(m.args.cmd.type))throw Error('未対応の注文です');next=session.commit(m.args.expected,m.args.cmd,m.args.approval)}
   // Host adapter alone supplies this projected account and the separately calculated debt totals.
   const visible=result(next);reply(id,true,visible);
   try{options.onState?.(visible,m.method)}catch{/* UI notification never determines a transaction outcome */}
  }catch(e){reply(id,false,e)}
 };port.onmessageerror=()=>stop();port.start?.();
 return Object.freeze({dispose:stop,alive:()=>live})
}
function mount(win,body,session,html,options={}){
 let active=true,frame=null,server=null,loads=0,timer=null;
 const nonce=Array.from(win.crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
 const fail=message=>{dispose();options.onFault?.(message)};
 const dispose=()=>{if(!active)return;active=false;win.clearTimeout(timer);win.removeEventListener('pagehide',dispose);win.removeEventListener('message',ready);if(server)server.dispose();else try{session.close()}catch{};frame?.remove();frame=null};
 const ready=event=>{if(!active||server||!frame||event.source!==frame.contentWindow||event.origin!=='null'||!exact(event.data,'tag ready nonce')||event.data.tag!==TAG||event.data.ready!==true||event.data.nonce!==nonce)return;
  try{
   win.removeEventListener('message',ready);win.clearTimeout(timer);
   const c=new win.MessageChannel();server=serve(session,c.port1,{nonce,indicatorPrefs:makeIndicatorPreferenceAdapter(win,PREF),comparePrefs:makeComparePreferenceAdapter(win,COMPARE),onState:options.onState,onExit:()=>{dispose();options.onExit?.()}});
   // Do not give the ready nonce to a possibly navigated new document. The
   // intended child proves it again over the transferred port before data.
   frame.contentWindow.postMessage({tag:TAG,connect:true},'*',[c.port2]);
  }catch{fail('金融画面に接続できませんでした。再度開いてください。')}
 };
 try{frame=win.document.createElement('iframe');frame.title='JUN TRADE｜自由生活 金融取引';frame.id='junTradeFrame';frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');frame.setAttribute('referrerpolicy','no-referrer');frame.style.cssText='display:block;border:0;width:100%;height:100%;flex:1 1 auto;min-height:0;background:#101a22';
  frame.addEventListener('load',()=>{if(!active)return;if(++loads!==1)fail('金融画面を開き直してください。保存内容は再読込して確認できます。')});
  if(!html.includes('</head>'))throw Error('金融画面のヘッダがありません');
  win.addEventListener('message',ready);win.addEventListener('pagehide',dispose,{once:true});
  timer=win.setTimeout(()=>fail('金融画面から接続確認が届きません。開き直してください。'),12000);
  frame.srcdoc=html.replace('</head>','<meta name="jun-finance-boot" content="'+nonce+'"></head>');body.append(frame);
  return Object.freeze({dispose,alive:()=>active})
 }catch(e){dispose();throw e}
}
return Object.freeze({TAG,serve,mount})
});

