/* Main-game owner of a single finance screen. No storage, no network.
   Child never receives the full V5 document or a storage capability. */
(function(g,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else g.__JUN_FINANCE_CHANNEL=a})(globalThis,function(){
'use strict';
const TAG='jun-finance-port-v1',METHODS=['hello','load','commit','exit'],COMMANDS=['deposit','withdraw','bank-in','bank-out','open','close','tick','scenario','reserve','replace-reserve','cancel-reserve'];
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys.split(' ').sort().join(',');
const positive=x=>Number.isSafeInteger(x)&&x>=1&&x<=Number.MAX_SAFE_INTEGER;
const safeBody=x=>{try{const n=JSON.stringify(x);return typeof n==='string'&&n.length<=16384}catch{return false}};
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
   const c=new win.MessageChannel();server=serve(session,c.port1,{nonce,onState:options.onState,onExit:()=>{dispose();options.onExit?.()}});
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

