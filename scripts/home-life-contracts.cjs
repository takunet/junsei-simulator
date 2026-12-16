// Pure checks for the new Home Life modules. No DOM, saved account, wallet
// service or network is touched. Failed writes below use a private mock.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=path.resolve(process.env.HOME_SRC||path.join(__dirname,'../src'));
function readModule(file,api,globals={}){
  const root={...globals};
  root.window=root;root.globalThis=root;
  vm.runInNewContext(fs.readFileSync(path.join(src,file),'utf8'),root,{filename:file});
  assert.ok(root[api],file+' did not publish its expected API '+api);
  return root[api];
}
const plain=x=>JSON.parse(JSON.stringify(x));
const recipeFile=process.env.HOME_RECIPE_FILE||'onomichi_recipes.js';
const housingFile=process.env.HOME_HOUSING_FILE||'onomichi_housing.js';
const pending=new Set((process.env.HOME_CONTRACT_ONLY||'recipes,housing,furniture').split(','));
const typeIds=['rice','egg','lemon','greens'];
if(pending.has('recipes')){
  const k=readModule(recipeFile,'__JUN_KITCHEN');
  const source=new Set([...typeIds,...k.foods.map(x=>x.id)]);
  const utensils=new Set(k.utensils.map(x=>x.id));
  const names=new Set(),ids=new Set(),fish=[];
  assert.ok(k.recipes.length>=30);
  for(const recipe of k.recipes){
    assert.ok(!names.has(recipe.name)&&!ids.has(recipe.id),'duplicate recipe');
    names.add(recipe.name);ids.add(recipe.id);
    assert.match(recipe.id,/^[a-z][a-z0-9-]*$/);
    assert.ok(k.tabs.some(t=>t.id===recipe.group));
    assert.ok(recipe.minutes>0&&recipe.minutes<=240&&recipe.hp>0&&recipe.hp<=100);
    assert.ok(recipe.need.length&&recipe.need.every(r=>source.has(r.id)&&Number.isSafeInteger(r.qty)&&r.qty>0));
    assert.equal(new Set(recipe.need.map(x=>x.id)).size,recipe.need.length,'combine duplicate requirements per food');
    assert.ok(recipe.tools.every(id=>utensils.has(id)));
    if(recipe.fish!==null){assert.ok(recipe.fish==='any'||[0,1,2,3,4,5].includes(recipe.fish));fish.push(recipe.fish);}
    const fixture={state:{owned:Object.fromEntries(recipe.tools.map(id=>[id,true]))},
      basket:recipe.fish==='any'?[4,2,5]:[recipe.fish],stock:Object.fromEntries(recipe.need.map(r=>[r.id,r.qty])),cooked:false};
    const before=JSON.stringify(fixture);
    const ready=k.evaluate(fixture,recipe.id);
    assert.equal(ready.ready,true,recipe.id+' should be reachable from its exact requirements');
    assert.equal(JSON.stringify(fixture),before,'recipe diagnosis is read-only');
    assert.equal(k.evaluate({...fixture,cooked:true},recipe).ready,false);
    for(const needed of recipe.need){
      const view={...fixture,stock:{...fixture.stock,[needed.id]:needed.qty-1}};
      const result=k.evaluate(view,recipe);
      assert.equal(result.ready,false);
      assert.equal(result.missing.find(x=>x.id===needed.id)?.missing,1);
    }
    for(const id of recipe.tools){
      const view={...fixture,state:{owned:{...fixture.state.owned,[id]:false}}};
      const blocked=k.evaluate(view,recipe);
      assert.equal(blocked.ready,false);assert.ok(blocked.tools.includes(id));
    }
    if(recipe.fish!==null){
      const wrong=recipe.fish==='any'?['1',-1,99]:[(recipe.fish+1)%6];
      const state=k.evaluate({...fixture,basket:wrong},recipe);
      assert.equal(state.needFish,true);assert.equal(state.ready,false);
      if(recipe.fish!=='any')assert.equal(k.evaluate({...fixture,basket:[wrong[0],recipe.fish,recipe.fish]},recipe).fish,1);
      else assert.equal(ready.fish,0);
    }
  }
  for(const id of typeIds)assert.ok(k.recipes.some(r=>r.need.some(x=>x.id===id)));
  assert.ok(fish.includes('any')&&fish.includes(5));
  assert.equal(k.lookup('__proto__'),null);
  assert.equal(k.evaluate({},'invalid'),null);
  const bogus=k.read({owned:{pot:1,pan:true,undefined:true},made:{'onomichi-ramen':401,'tai-rice':9},memo:'<b>injection</b>'},10);
  assert.deepEqual(plain(bogus),{version:1,owned:{pan:true},made:{'tai-rice':9},memo:null});
  for(const f of k.foods){
    assert.ok(f.price>0&&f.shelf.room<=f.shelf.chill&&f.shelf.chill<=f.shelf.freeze);
  }
  console.log('KITCHEN_CONTRACT_OK',JSON.stringify({recipes:ids.size,utensils:utensils.size,fishRecipes:fish.length}));
}
if(pending.has('furniture')){
  const player={mode:'free'};
  const h={
    layout:s=>({roomId:s.rpg.housing.active,bounds:[-2,-3,2,3],
      blocked:[[-.50,2.18,.43,3.0],[-1.92,-2.71,-1.3,-1.8]]})
  };
  const f=readModule('onomichi_furniture.js','__JUN_FURNITURE',{__JUN_CORE:player,__JUN_HOUSING:h});
  const item=(uid,x,z,roomId='original')=>({uid,id:'doormat',paid:850,used:false,where:{roomId,x,z,rot:0}});
  const source={gameMode:'free',rpg:{housing:{active:'original'},furnishingV1:{items:[
    item(1,1,1),item(2,1,1),item(3,0,2.45),item(4,1.05,1.56,'harbor-studio'),
    item(1,-.6,-.6),item(5,1.95,0),item(6,-1,-.4),item(7,200,0)
  ]}}};
  const before=JSON.stringify(source);
  const good=f.scene(source);
  assert.deepEqual(plain(good.map(x=>x.uid)),[1,6],
    'read-only room presentation rejects overlap, door, walls, wrong room and duplicate UID');
  assert.equal(f.scene(source),good,'ordinary drawing reuses the same accepted geometry');
  assert.equal(JSON.stringify(source),before,'viewing cannot mutate inventory');
  source.rpg.housing.active='harbor-studio';
  assert.deepEqual(plain(f.scene(source).map(x=>x.uid)),[4],'changing rooms replaces, not duplicates, the rendered model');
  player.mode='story';
  assert.equal(f.scene(source).length,0,'no Free furniture contents in Story');
  console.log('FURNISHING_CONTRACT_OK',f.catalogue.length,'products',good.length,'accepted models');
}
(async()=>{if(pending.has('housing')){
  const h=readModule(housingFile,'__JUN_HOUSING');
  const roster=typeof h.catalog==='function'?h.catalog():h.catalog;
  assert.equal(roster.length,7);
  const origin=roster.find(p=>p.kind==='original');
  assert.ok(origin&&origin.weekly===28000,'original housing contract baseline');
  assert.equal(roster.filter(p=>p.kind==='rent').length,3);
  assert.equal(roster.filter(p=>p.kind==='sale').length,3);
  assert.equal(new Set(roster.map(p=>p.id)).size,7);
  const free=()=>({gameMode:'free',day:7,walletYen:10000000,lifeSavings:23,rentArrears:0,yamikinDebt:0,junDebt:0,
    cashLedger:[],rpg:{housing:null,timeSlot:2,hp:56,diary:[],portDays:{stock:[1,2,3,4]},onomichi:{basket:[0,1,2]}}});
  function mock(initial=free(),{failOnce=0,throws=false}={}){
    let save=initial, stored=plain(save), count=0;
    const core={
      mode:save.gameMode==='free'?'free':'story',
      getSave:()=>save, setSave:s=>{save=s;},
      canReplaceSave:()=>true,
      async persistHousingReplacement(expected,next,verify){
        for(let phase=0;phase<2;phase++){
          count++;
          await Promise.resolve();
          if(expected!==save || !verify())return false;
          if(count===failOnce){
            if(throws)throw Error('mock durable write refused');
            return false;
          }
        }
        save=next;stored=plain(save);return true;
      },
      persist(){
        count++;
        if(count===failOnce){
          if(throws)throw Error('mock read-only storage');
          return false;
        }
        stored=plain(save);return true;
      }
    };
    return {core,get:()=>save,stored:()=>stored,count:()=>count};
  }
  for(const p of roster.filter(p=>p!==origin)){
    const t=mock();
    const state=plain(t.get());
    const q=h.quote(t.get(),p.id);
    assert.equal(q.ok,true,p.id);
    assert.equal(q.debit,p.price+p.deposit+p.guarantor+p.moving);
    assert.equal(q.refund,0);
    assert.equal(q.nextDue,8);
    assert.deepEqual(t.get(),state,p.id+' price preview is read-only');
    const booked=await h.commit(t.core,q);
    assert.equal(booked.ok,true,p.id);
    const after=t.get();
    assert.equal(after.walletYen,state.walletYen-q.debit);
    assert.equal(h.current(after).id,p.id);
    assert.equal(h.weeklyRent(after),p.weekly);
    assert.equal(after.rpg.housing.deposit,p.deposit);
    assert.equal(after.lifeSavings,state.lifeSavings);
    assert.equal(after.day,state.day);assert.equal(after.rpg.timeSlot,state.rpg.timeSlot);
    assert.equal(after.rpg.hp,state.rpg.hp);
    assert.deepEqual(after.rpg.portDays,state.rpg.portDays);
    assert.deepEqual(after.rpg.onomichi,state.rpg.onomichi);
    assert.equal(after.rpg.diary.length,1);assert.equal(after.cashLedger.length,1);
    assert.deepEqual(t.stored(),plain(after));
    assert.equal((await h.commit(t.core,q)).ok,false,'same quote cannot be reused');
    assert.equal(t.get().walletYen,after.walletYen);
    after.rentArrears=9000;
    const back=h.quote(after,origin.id);
    assert.equal(back.ok,true,'return to starter remains available even with arrears');
    assert.equal(back.debit,0);
    assert.equal(back.refund,p.deposit);
    assert.equal((await h.commit(t.core,back)).ok,true);
    assert.equal(h.current(t.get()).id,origin.id);
    assert.equal(t.get().walletYen,after.walletYen+p.deposit);
    assert.equal(t.get().rentArrears,9000,'moving does not wash out debt');
    if(p.kind==='sale'){
      const owned=h.quote(t.get(),p.id);
      assert.equal(owned.ok,true);
      assert.equal(owned.debit,0,'owned homes need no second purchase');
    }
  }
  const rent=roster.find(p=>p.kind==='rent').id;
  const broke=mock({...free(),walletYen:200,lifeSavings:9e8});
  assert.equal(h.quote(broke.get(),rent).ok,false);
  assert.equal(broke.get().lifeSavings,9e8);
  for(const key of ['day','walletYen','rentArrears','yamikinDebt']){
    const t=mock(), q=h.quote(t.get(),rent);
    t.get()[key]+=1;
    const before=plain(t.get());
    assert.equal((await h.commit(t.core,q)).ok,false,key+' invalidates a stale quote');
    assert.deepEqual(t.get(),before);
  }
  for(const failOnce of [1,2])for(const throws of [false,true]){
    const t=mock(free(),{failOnce,throws}), before=plain(t.get());
    assert.equal((await h.commit(t.core,h.quote(t.get(),rent))).ok,false,'failed write not accepted');
    assert.deepEqual(t.get(),before,'failed write did not charge or grant access');
    assert.deepEqual(t.stored(),before);
  }
  {
    const t=mock(),before=plain(t.get()),q=h.quote(t.get(),rent);
    assert.equal((await h.commit(t.core,q,()=>false)).ok,false,'dismissed preview must not charge');
    assert.deepEqual(t.get(),before);
    const fresh=h.quote(t.get(),rent);
    const two=await Promise.all([h.commit(t.core,fresh),h.commit(t.core,fresh)]);
    assert.equal(two.filter(x=>x.ok).length,1,'concurrent reuse of the same quote');
  }
  const story=mock({...free(),gameMode:'story',junDebt:820000});
  const before=plain(story.get());
  assert.equal(h.quote(story.get(),rent).ok,false);
  assert.equal(h.weeklyRent(story.get()),28000);
  assert.equal(h.current(story.get()).id,origin.id);
  assert.deepEqual(story.get(),before);
  console.log('HOUSING_CONTRACT_OK',JSON.stringify({properties:roster.length,returnToStarter:origin.id,
    changedCost:roster.map(p=>p.weekly)}));
}
})().catch(e=>{console.error(e);process.exitCode=1});
