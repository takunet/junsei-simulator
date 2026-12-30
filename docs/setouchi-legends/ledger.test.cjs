'use strict';
const assert=require('node:assert/strict'),{readFileSync}=require('node:fs'),{join}=require('node:path'),vm=require('node:vm');
const html=readFileSync(join(__dirname,'index.html'),'utf8');
const core=html.match(/<script data-setouchi-core>([\s\S]*?)<\/script>/)[1];
const lab=vm.runInNewContext(core+'\nCardLab',{crypto:require('crypto').webcrypto});
const initial=lab.fresh();
let s={...initial,cash:20000}; // cover all 20 finite draws independently of the play budget
const count=Array(lab.cards.length).fill(0);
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
  if(spec.oripa)continue;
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
for(const type of lab.lotTypes){
  let s=lab.fresh();
  delete s.oripa; // #97 and older saves were missing the new fields.
  const legacy=s.stock.join(',');
  s=lab.parse(JSON.stringify(s));
  assert.equal(s.stock.join(','),legacy);
  s.cash=3000;
  const initial=lab.inventory(s,type);
  let expected=initial.stock.slice(),history=[];
  for(let i=0;i<initial.stock.length;i++){
    const v=lab.inventory(s,type);
    assert.equal(v.left,expected.length);
    assert.equal(v.counts.reduce((a,b)=>a+b),expected.length);
    expected.forEach((id)=>assert.equal(v.counts[id],expected.filter(x=>x===id).length));
    const odds=v.counts.reduce((total,n)=>total+n/v.left,0);
    assert.ok(Math.abs(odds-1)<1e-9);
    const x=lab.buy(s,type);
    if(!x)break; // legacy inventory exceeds starting budget; 20 complete draws covered above.
    assert.equal(x.pending.ids[0],expected.shift());
    assert.equal(lab.buy(x,type),null);
    assert.equal(lab.restock(x,type,1),null);
    const saved=lab.parse(JSON.stringify(x));
    const latest=saved.oripa.journal.at(-1);
    assert.equal(latest.card,saved.pending.ids[0]);assert.equal(latest.batch,1);
    assert.equal(latest.price,lab.TYPES[type].cost);history.push(latest.id);
    const take=lab.reveal(saved,saved.pending.id,true,0);
    s=take.state;
    assert.equal(lab.reveal(s,saved.pending.id,true,0),null);
    assert.deepEqual(Array.from(s.oripa.journal,j=>j.id),history);
  }
  if(type==='limited')continue;
  assert.equal(lab.inventory(s,type).left,0);
  assert.equal(lab.buy(s,type),null);
  assert.equal(lab.restock(s,type,0),null);
  const next=lab.restock(s,type,1);
  assert.equal(next.cash,s.cash);assert.equal(next.serial,s.serial);
  assert.equal(next.oripa.journal.length,history.length);
  assert.equal(lab.inventory(next,type).batch,2);
  assert.equal(lab.inventory(next,type).left,initial.left);
  assert.equal(lab.restock(next,type,1),null);
}
let old=lab.fresh();delete old.oripa;
old.cash=2500;old.used=1;old.serial=1;old.pending={type:'limited',id:1,ids:[old.stock[0]],shown:0};
const oldSaved=lab.parse(JSON.stringify(old));
assert.equal(oldSaved.cash,2500);assert.equal(oldSaved.used,1);
assert.equal(oldSaved.pending.ids[0],old.stock[0]);
assert.equal(oldSaved.oripa.journal.length,0);
console.log('SETOUCHI_ORIPA_OK: independent lots, normalized exact odds, sold-out/restock, legacy order, persistent history');
const oldCollection=lab.fresh();
oldCollection.cash=2640;oldCollection.owned=[2,0,1,3,0,0,0,0,0,0];oldCollection.serial=2;
delete oldCollection.appraisal;
const recovered=lab.parse(JSON.stringify(oldCollection));
assert.equal(recovered.cash,2640);assert.equal(recovered.appraisal.items.length,6);
assert.equal(lab.parse(JSON.stringify(oldCollection)).appraisal.items.map(v=>v.id).join(),recovered.appraisal.items.map(v=>v.id).join());
const stBefore=JSON.stringify(recovered),q1=lab.estimate(recovered,'old-0-2');
assert.equal(q1.amount,18);assert.equal(JSON.stringify(recovered),stBefore);
assert.equal(lab.sell(recovered,'old-0-2',19),null);
let bought=lab.buy(recovered,'box');
const frozen=bought.pending.ids.join();
const ownership=lab.sell(bought,'old-0-2',18);
assert.equal(ownership.cash,2640-680+18);
assert.equal(ownership.owned[0],1);
assert.equal(ownership.appraisal.receipts.length,1);
assert.equal(ownership.pending.ids.join(),frozen);
assert.equal(ownership.used,bought.used);
assert.equal(ownership.oripa.harbor.used,bought.oripa.harbor.used);
assert.equal(lab.sell(lab.parse(JSON.stringify(ownership)),q1.id,q1.amount),null);
const receipt=ownership.pending.id;
const partial=lab.reveal(ownership,receipt,false,0).state;
const full=lab.reveal(lab.parse(JSON.stringify(partial)),receipt,true,1).state;
const round=lab.parse(JSON.stringify(full));
assert.equal(round.appraisal.items.length,17);
assert.equal(round.appraisal.items.filter(v=>v.id.startsWith('r-'+receipt+'-')).length,12);
assert.equal(new Set(round.appraisal.items.map(v=>v.id)).size,17);
const v=round.appraisal.items.at(-1),quote=lab.estimate(round,v.id),next=lab.sell(round,v.id,quote.amount);
assert.equal(next.owned[v.card],round.owned[v.card]-1);
assert.equal(next.cash,round.cash+quote.amount);
assert.equal(lab.sell(lab.parse(JSON.stringify(next)),v.id,quote.amount),null);
const mismatch=JSON.parse(JSON.stringify(next));mismatch.appraisal.items.push(mismatch.appraisal.items[0]);
assert.throws(()=>lab.parse(JSON.stringify(mismatch)));
console.log('SETOUCHI_APPRAISAL_OK: deterministic legacy IDs, actual pieces, fixed quote, atomic sale, stale replays and unchanged BOX/oripa');

// Read-only home display must never initialize, shuffle, migrate or mutate the stored card ledger.
{
  let randomCalls=0;
  const readOnlyLab=vm.runInNewContext(core+'\nCardLab',{crypto:{getRandomValues(){randomCalls++;throw Error('home must not draw')}}});
  const valid=lab.fresh();
  const noLedger=readOnlyLab.parse(null,true);assert.equal(noLedger,null);
  const rawLegacy=JSON.stringify({v:1,cash:3000,stock:valid.stock,used:0,owned:[1,0,0,0,0,0,0,0,1,0],pending:null,serial:0});
  const legacy=readOnlyLab.parse(rawLegacy,true);assert.equal(JSON.stringify(legacy),rawLegacy);assert.equal(legacy.oripa,undefined);assert.equal(legacy.appraisal,undefined);
  const rich={...valid,owned:Array(10).fill(2),appraisal:{items:[],receipts:[]}};
  for(let id=0;id<10;id++)for(let n=1;n<=2;n++)rich.appraisal.items.push({id:'old-'+id+'-'+n,card:id});
  for(const card of lab.SINGLES)rich[card.key]=card.id;
  const raw=JSON.stringify(rich),state=readOnlyLab.parse(raw,true);
  assert.equal(JSON.stringify(state),raw);
  assert.equal(state.owned.reduce((a,b)=>a+b,0),20);
  assert.equal(lab.SINGLES.filter(c=>state[c.key]===c.id).length,7);
  for(const bad of ['', 'null','{',JSON.stringify({...rich,v:2}),JSON.stringify({...rich,owned:Array(10).fill(3)}),JSON.stringify({...rich,lifeSingle:'fake'}),JSON.stringify({...rich,cash:-1}),JSON.stringify({...rich,pending:{id:0,type:'pack',ids:[8,8,8],shown:3}})])assert.throws(()=>readOnlyLab.parse(bad,true));
  assert.equal(randomCalls,0);
  console.log('SETOUCHI_HOME_READONLY_OK: absent, legacy, 17 types, 8 invalid, no random or mutation');
}

// Three original cards in a separate release pack. Existing 10/13-wide saves
// retain their previous representation; only actual new receipts need width 16.
{
  assert.equal(lab.cards.slice(0,16).length+lab.SINGLES.length,23);
  const old=lab.fresh(),legacy10=lab.serialize(old);
  assert.equal(JSON.parse(legacy10).owned.length,10);
  assert.equal(JSON.stringify(lab.parse(legacy10,true)),legacy10);
  const tide=lab.buy(old,'tidelight'),tideRaw=lab.serialize(tide);
  assert.equal(JSON.parse(tideRaw).owned.length,13);
  assert.equal(JSON.stringify(lab.parse(tideRaw,true)),tideRaw);
  const tideOwned=lab.reveal(lab.parse(tideRaw),tide.pending.id,true,0).state;
  const saved13=lab.serialize(tideOwned);assert.equal(JSON.parse(saved13).owned.length,13);
  const p=lab.buy(lab.parse(saved13),'shorefolio');
  assert.equal(p.cash,tideOwned.cash-210);assert(p.pending.ids.every(id=>id>=13&&id<16));
  const raw16=lab.serialize(p);assert.equal(JSON.parse(raw16).owned.length,16);
  assert.equal(JSON.stringify(lab.parse(raw16,true)),raw16);
  assert.throws(()=>lab.parse(JSON.stringify({...p,owned:p.owned.slice(0,13)}),true));
  assert.throws(()=>lab.parse(JSON.stringify({...p,pending:{...p.pending,ids:[10,14,15]}}),true));
  const hand=lab.reveal(lab.parse(raw16),p.pending.id,true,0).state;
  assert.equal(hand.owned.slice(13).reduce((a,b)=>a+b,0),3);
  assert.equal(hand.appraisal.items.length,6);
  let sold=hand;
  for(const item of hand.appraisal.items.filter(x=>x.card>=13)){
    const q=lab.estimate(sold,item.id);assert.equal(q.amount,[30,46,54][item.card-13]);
    sold=lab.sell(sold,item.id,q.amount);assert.equal(lab.sell(sold,item.id,q.amount),null);
  }
  assert.equal(sold.owned.slice(13).reduce((a,b)=>a+b,0),0);
  assert.equal(JSON.parse(lab.serialize(sold)).owned.length,16);
  assert.equal(sold.appraisal.items.length,3);
  console.log('SETOUCHI_SHOREFOLIO_OK: 23 catalog types, legacy 10/13 exact, new receipt 16, separate pack and appraisal history');
}

// The 26-type catalog adds three exclusive new cards without changing prior
// widths (10/13/16), existing prices, ownership or individual sale receipts.
{
  assert.equal(lab.cards.slice(0,19).length+lab.SINGLES.length,26);
  let s=lab.fresh();
  for(const [type,width] of [['tidelight',13],['shorefolio',16]]){
    const p=lab.buy(s,type);
    s=lab.reveal(lab.parse(lab.serialize(p)),p.pending.id,true,0).state;
    const raw=lab.serialize(s);
    assert.equal(JSON.parse(raw).owned.length,width);
    assert.equal(JSON.stringify(lab.parse(raw,true)),raw);
  }
  const oldPieces=JSON.parse(JSON.stringify(s.appraisal.items));
  const p=lab.buy(s,'islandglow');
  assert.equal(p.cash,s.cash-210);
  assert(p.pending.ids.every(id=>id>=16&&id<19));
  const raw19=lab.serialize(p);
  assert.equal(JSON.parse(raw19).owned.length,19);
  assert.equal(JSON.stringify(lab.parse(raw19,true)),raw19);
  assert.throws(()=>lab.parse(JSON.stringify({...p,owned:p.owned.slice(0,16)}),true));
  assert.throws(()=>lab.parse(JSON.stringify({...p,pending:{...p.pending,ids:[13,17,18]}}),true));
  let sold=lab.reveal(lab.parse(raw19),p.pending.id,true,0).state;
  assert.equal(sold.owned.slice(16).reduce((a,b)=>a+b,0),3);
  assert.deepEqual(JSON.parse(JSON.stringify(sold.appraisal.items.slice(0,6))),oldPieces);
  for(const item of sold.appraisal.items.filter(x=>x.card>=16)){
    const q=lab.estimate(sold,item.id);assert.equal(q.amount,[30,46,54][item.card-16]);
    sold=lab.sell(sold,item.id,q.amount);assert.equal(lab.sell(sold,item.id,q.amount),null);
  }
  assert.equal(sold.owned.slice(16).reduce((a,b)=>a+b,0),0);
  assert.equal(JSON.parse(lab.serialize(sold)).owned.length,19);
  assert.deepEqual(JSON.parse(JSON.stringify(sold.appraisal.items)),oldPieces);
  console.log('SETOUCHI_ISLANDGLOW_OK: 26 catalog types, legacy 10/13/16 exact, new receipt 19, separate pack and appraisal history');
}

// The 26-type catalog adds three exclusive new cards without changing prior
// widths (10/13/16), existing prices, ownership or individual sale receipts.
{
  assert.equal(lab.cards.length+lab.SINGLES.length,29);
  let s=lab.fresh();
  for(const [type,width] of [['tidelight',13],['shorefolio',16],['islandglow',19]]){
    const p=lab.buy(s,type);
    s=lab.reveal(lab.parse(lab.serialize(p)),p.pending.id,true,0).state;
    const raw=lab.serialize(s);
    assert.equal(JSON.parse(raw).owned.length,width);
    assert.equal(JSON.stringify(lab.parse(raw,true)),raw);
  }
  const oldPieces=JSON.parse(JSON.stringify(s.appraisal.items));
  const p=lab.buy(s,'azurewake');
  assert.equal(p.cash,s.cash-210);
  assert(p.pending.ids.every(id=>id>=19&&id<22));
  const raw19=lab.serialize(p);
  assert.equal(JSON.parse(raw19).owned.length,22);
  assert.equal(JSON.stringify(lab.parse(raw19,true)),raw19);
  assert.throws(()=>lab.parse(JSON.stringify({...p,owned:p.owned.slice(0,19)}),true));
  assert.throws(()=>lab.parse(JSON.stringify({...p,pending:{...p.pending,ids:[16,20,21]}}),true));
  let sold=lab.reveal(lab.parse(raw19),p.pending.id,true,0).state;
  assert.equal(sold.owned.slice(19).reduce((a,b)=>a+b,0),3);
  assert.deepEqual(JSON.parse(JSON.stringify(sold.appraisal.items.slice(0,9))),oldPieces);
  for(const item of sold.appraisal.items.filter(x=>x.card>=19)){
    const q=lab.estimate(sold,item.id);assert.equal(q.amount,[30,46,54][item.card-19]);
    sold=lab.sell(sold,item.id,q.amount);assert.equal(lab.sell(sold,item.id,q.amount),null);
  }
  assert.equal(sold.owned.slice(19).reduce((a,b)=>a+b,0),0);
  assert.equal(JSON.parse(lab.serialize(sold)).owned.length,22);
  assert.deepEqual(JSON.parse(JSON.stringify(sold.appraisal.items)),oldPieces);
  console.log('SETOUCHI_AZUREWAKE_OK: 29 catalog types, legacy 10/13/16/19 exact, new receipt 22, separate pack and appraisal history');
}
