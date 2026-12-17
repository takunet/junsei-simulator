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
for(const [type,spec] of Object.entries(lab.TYPES)){
  if(type==='limited')continue;
  const before=lab.fresh();
  const candidate=lab.buy(before,type);
  const id=candidate.pending.id;
  assert.equal(candidate.cash,3000-spec.cost);
  assert.equal(candidate.used,before.used);
  assert.equal(candidate.pending.ids.length,spec.count);
  const frozen=candidate.pending.ids.join();
  const restore=s=>lab.parse(JSON.stringify(s));
  let next=candidate;
  if(spec.packs.length>1){
    assert.equal(lab.packet(next.pending).crate,true);
    next=restore(lab.unwrap(next,id,0,true));
    assert.equal(lab.packet(next.pending).crate,false);
    assert.equal(lab.unwrap(next,id,0,true),null);
  }
  for(let i=0;i<spec.packs.length;i++){
    assert.equal(lab.packet(next.pending).kind,spec.packs[i]);
    assert.equal(lab.packet(next.pending).opened,false);
    next=restore(lab.unwrap(next,id,i*3,false));
    assert.equal(lab.packet(next.pending).opened,true);
    assert.equal(lab.unwrap(next,id,i*3,false),null);
    for(let j=0;j<3;j++){
      const shown=i*3+j, out=lab.reveal(next,id,false,shown);
      assert.equal(out.ids[0],candidate.pending.ids[shown]);
      next=restore(out.state);
      assert.equal(lab.reveal(next,id,false,shown),null);
      if(next.pending)assert.equal(next.pending.ids.join(),frozen);
    }
  }
  assert.equal(next.pending,null);
  assert.equal(next.owned.reduce((a,b)=>a+b),spec.count);
  assert.equal(lab.reveal(next,id,true,0),null);
  const all=lab.reveal(restore(candidate),id,true,0);
  assert.equal(all.ids.join(),frozen);
  assert.equal(all.state.owned.join(),next.owned.join());
}
const legacy=lab.buy(lab.fresh(),'pack');
const legacyPartial=lab.reveal(legacy,legacy.pending.id,false).state;
assert.equal(lab.packet(lab.parse(JSON.stringify(legacyPartial)).pending).opened,true);
assert.deepEqual(Object.keys(legacyPartial.pending).sort(),['id','ids','shown','type']);
console.log('SETOUCHI_BOX_OK: 6 products, durable wrappers, old receipts, exact sequential or batch content, stale cursor rejected');
