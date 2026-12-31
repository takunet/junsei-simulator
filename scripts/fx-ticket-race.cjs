// Exercise the shipping ticket and click handlers with a deliberately pending market write.
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const html=fs.readFileSync(require.resolve('../src/jun-trade-connected.html'),'utf8');
function extract(from,to){
 const i=html.indexOf(from),j=html.indexOf(to,i);
 assert.ok(i>=0&&j>i,from);return html.slice(i,j);
}
function setup(type='open'){
 const confirm={open:false,showModal(){this.open=true},close(){this.open=false}};
 const els={confirm,dialogtitle:{},detail:{},cancelOrder:{},approve:{}};
 const calls=[],gate=Promise.withResolvers();
 const state=tick=>({junTradeV1:{seq:0,tick,journal:[],position:type==='close'?{order:9,pair:'USD/JPY',side:1,size:100}:null}});
 const env={save:state(1),busy:false,dead:false,reviewed:null,dialogCmd:null,render(){},note(){},fmt:String,yen:String,signed:String,name:{},
  $:id=>els[id],set:(id,t)=>els[id].textContent=t,
  D:{alive:()=>true,commit:(_,c,approval)=>{calls.push([c.type,approval?.quote]);return c.type==='tick'?gate.promise:state(3)}},
  E:{estimate:(s,t)=>({entry:t,margin:42}),token:()=>1,sameReview:(a,b)=>a.quote===b.quote,
     review:s=>({quote:s.junTradeV1.tick,order:s.junTradeV1.position?.order,exit:s.junTradeV1.tick,pnl:2})}};
 const ticket=extract(html.includes('let refreshTicket=null;')?'let refreshTicket=null;':'function ticket(){',"$('reserveBuy').onclick");
 const handlers=extract("$('approve').onclick=", "for(const id of ['pair','frame','size','lev','pocket','color'])");
 vm.runInNewContext("function adopt(n){save=n}\n"+ticket+handlers,env);
 env.confirmCmd({type,side:1,size:100,lev:3,pair:'USD/JPY'});
 const pending=env.commit({type:'tick'});
 return {els,calls,async finish(mod){const n=state(2);mod?.(n.junTradeV1);gate.resolve(n);await pending}};
}
for(const type of ['open','close'])test(type+' during a tick requires a fresh explicit approval',async()=>{
 const {els,calls,finish}=setup(type);
 await els.approve.onclick();await els.approve.onclick();await finish();
 assert.equal(calls.length,1);assert.equal(els.confirm.open,true);
 assert.match(els.dialogtitle.textContent,/^更新：/);assert.match(els.detail.textContent,/ 2[、 で]/);
 await els.approve.onclick();assert.deepEqual(calls[1],[type,2]);assert.equal(calls.length,2);
});
test('cancel while refreshing stays cancelled',async()=>{
 const {els,calls,finish}=setup();await els.approve.onclick();els.cancelOrder.onclick();await finish();
 assert.equal(els.confirm.open,false);assert.equal(calls.length,1);
});
test('a replacement position cannot inherit a close ticket',async()=>{
 const {els,calls,finish}=setup('close');await els.approve.onclick();await finish(a=>a.position.order++);
 assert.equal(els.confirm.open,false);assert.equal(calls.length,1);
});
