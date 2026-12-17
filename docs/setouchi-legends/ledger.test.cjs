'use strict';
const assert=require('node:assert/strict'),{readFileSync}=require('node:fs'),{join}=require('node:path'),vm=require('node:vm');
const html=readFileSync(join(__dirname,'index.html'),'utf8');
const core=html.match(/<script data-setouchi-core>([\s\S]*?)<\/script>/)[1];
const lab=vm.runInNewContext(core+'\nCardLab',{crypto:require('crypto').webcrypto});
const initial=lab.fresh();
let s={...initial,cash:20000}; // cover all 20 finite draws independently of the play budget
const count=Array(10).fill(0);
for(let i=0;i<20;i++){
  const next=lab.buy(s,'limited');
  assert.equal(next.pending.ids[0],initial.stock[i]);
  assert.equal(lab.buy(next,'limited'),null);
  assert.equal(next.cash,s.cash-500);
  assert.equal(next.used,i+1);
  const ticket=next.pending.id;
  const restored=JSON.parse(JSON.stringify(next));
  assert.equal(lab.reveal(restored,ticket+1,true),null);
  const result=lab.reveal(restored,ticket,false);
  count[result.ids[0]]++;
  assert.equal(lab.reveal(result.state,ticket,true),null);
  s=result.state;
}
assert.equal(lab.buy(s,'limited'),null);
assert.equal(s.owned.join(','),count.join(','));
let pack=lab.buy(initial,'pack');
pack=lab.parse(JSON.stringify(pack));
const first=lab.reveal(pack,pack.pending.id,false);
const rest=lab.reveal(lab.parse(JSON.stringify(first.state)),pack.pending.id,true);
assert.equal(first.ids.join(),pack.pending.ids[0].toString());
assert.equal(rest.ids.join(),pack.pending.ids.slice(1).join());
assert.equal(rest.state.owned.reduce((a,b)=>a+b),3);
assert.equal(rest.state.cash,2820);
assert.equal(lab.buy({...initial,cash:179},'pack'),null);
assert.throws(()=>lab.parse('{"v":1}'));
console.log('SETOUCHI_LEDGER_OK: 20 finite slots, stale receipt rejection, 3-card saved receipt');
