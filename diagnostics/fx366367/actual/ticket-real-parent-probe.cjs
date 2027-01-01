'use strict';
// Test-only: the connected shipping parent executes the authentic command, makes
// its V5 save, and computes its reply as usual. Delay just one successful tick
// reply after the native MessageChannel boundary. Nothing is written to game
// storage or modified in product files. Keep this suite distinct from natural 14.
function instrument(){
 if(top!==self)return;
 const Native=window.MessageChannel,rows=[];let arm=null,held=null,serial=0;
 const compact=s=>s?.junTradeV1?{seq:s.junTradeV1.seq,tick:s.junTradeV1.tick,rev:s.junTradeV1.rev,order:s.junTradeV1.position?.order??null,wallet:s.walletYen,bank:s.lifeSavings,cash:s.junTradeV1.cash,kind:s.junTradeV1.journal.at(-1)?.kind??null}:null;
 const row=(event,more={})=>{if(rows.length>2000)throw Error('instrument event limit');rows.push({n:++serial,at:performance.now(),event,...more});};
 function Wrapped(...args){
  const c=new Native(...args),real=c.port1.postMessage.bind(c.port1),pending=new Map();
  c.port1.addEventListener('message',({data:m})=>{
   if(m?.tag!=='jun-finance-port-v1'||!Number.isSafeInteger(m.id))return;
   const k=m.method==='commit'?m.args?.cmd?.type:m.method;
   pending.set(m.id,k);row('request',{id:m.id,kind:k,owner:compact(window.__JUN_CORE?.getSave())});
  },true);
  Object.defineProperty(c.port1,'postMessage',{configurable:true,value:function(m,...rest){
   const kind=pending.get(m?.id);
   if(!kind)return real(m,...rest);
   pending.delete(m.id);
   const detail={id:m.id,kind,ok:m.ok,out:compact(m.value),owner:compact(window.__JUN_CORE?.getSave())};
   if(kind==='tick'&&m.ok===true&&arm&&!held&&detail.out&&detail.owner){
    if(rest.length||detail.out.tick!==detail.owner.tick||detail.out.seq!==detail.owner.seq||detail.out.wallet!==detail.owner.wallet||detail.out.cash!==detail.owner.cash)throw Error('not an authentic saved tick reply');
    const token=arm;arm=null;
    // MessageChannel normally clones synchronously. Clone now; defer only native delivery.
    const copy=structuredClone(m);
    const finish=expired=>{if(!held||held.token!==token)return;clearTimeout(held.timer);held=null;real(copy);row(expired?'expiry':'release',{token,...detail})};
    held={token,detail,finish,timer:setTimeout(()=>finish(true),8000)};
    row('held',{token,...detail});return;
   }
   const result=real(m,...rest);row('reply',detail);return result;
  }});
  return c;
 }
 Wrapped.prototype=Native.prototype;Object.setPrototypeOf(Wrapped,Native);
 Object.defineProperty(window,'MessageChannel',{configurable:true,writable:true,value:Wrapped});
 Object.defineProperty(window,'__JUN_TICKET_PROBE',{configurable:false,value:Object.freeze({
  arm:token=>{if(arm||held||typeof token!=='string'||!token.length)throw Error('already armed');arm=token;row('arm',{token})},
  peek:()=>held?{token:held.token,...structuredClone(held.detail)}:null,
  release:token=>{if(!held||held.token!==token)throw Error('wrong release');held.finish(false)},
  rows:()=>structuredClone(rows)
 })});
}
module.exports={instrument};

