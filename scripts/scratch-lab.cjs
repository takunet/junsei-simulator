'use strict';
const waitForSaveCore=require('./save-admission-ready.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash,webcrypto}=require('node:crypto');
const local=path.resolve(__dirname,'../docs/scratch-lab/index.html');
const KEY='onomichi.scratch.lab.v1';
const sha256=body=>createHash('sha256').update(body).digest('hex');
const getHTML=()=>fs.readFileSync(local,'utf8');
const runtime=html=>{
  const found=html.match(/<script data-jun-scratch-runtime>([\s\S]*?)<\/script>/);
  assert.ok(found,'single shared runtime region');
  const context=vm.createContext({crypto:webcrypto});
  vm.runInContext(found[1],context,{filename:local});
  return context.__JUN_SCRATCH_LAB.model;
};
const JSONCopy=v=>JSON.parse(JSON.stringify(v));

function modelChecks(){
  const m=runtime(getHTML());
  const counts=[0,0,0,0,0];
  for(let i=0;i<30000;i++){
    const {cards,win}=m.issue(i,bound=>(i*7+bound)%bound);
    const trip=cards.find(k=>cards.filter(x=>x===k).length===3);
    assert.equal(trip??0,win);
    counts[win]++;
  }
  assert.deepEqual(counts,[24000,5000,900,99,1]);
  assert.equal(counts.reduce((sum,n,i)=>sum+n*m.VALUES[i],0),3890000);
  let calls=0;
  assert.equal(m.pick(30000,arr=>{
    arr[0]=calls++===0?4294967295:60001;return arr;
  }),1);
  function selected(values){const q=[...values];return n=>{const x=q.shift()??0;assert.ok(x>=0&&x<n);return x;};}
  for(const [n,value] of [[0,1000000],[1,10000],[99,10000],[100,1000],[999,1000],[1000,200],[5999,200],[6000,0],[29999,0]]){
    const b=m.buy(m.initial(),selected([n,1,2,3,0,1]));
    assert.equal(b.balance,9800);
    assert.equal(m.valid(b),true);
    assert.equal(m.buy(b,()=>{throw Error('waiting ticket rerolled');}),b);
    const partial=m.reveal(b,[m.FULL,0,0,m.FULL,0,0]);
    assert.equal(partial.balance,9800);
    assert.equal(partial.ticket.paid,false);
    assert.deepEqual(JSONCopy(partial.ticket.cards),JSONCopy(b.ticket.cards));
    const paid=m.reveal(partial,new Array(6).fill(m.FULL));
    assert.equal(paid.balance,9800+value);
    assert.equal(paid.ticket.paid,true);
    assert.equal(m.valid(paid),true);
    assert.equal(m.reveal(paid,new Array(6).fill(m.FULL)),paid);
  }
  const under={balance:199,ticket:null};assert.equal(m.buy(under,()=>{throw Error('drew without funds');}),under);
  const exact=m.buy({balance:200,ticket:null},selected([29999]));assert.equal(exact.balance,0);
  assert.equal(m.reveal(exact,new Array(6).fill(m.FULL)).balance,0);
  for(const invalid of [null,[],{balance:-1,ticket:null},{balance:1,ticket:null,x:1,bad:true,ticket:undefined},
    {balance:1,ticket:{win:1,cards:[0,1,2,3,4,5],bits:Array(6).fill(0),paid:false}},
    {balance:1,ticket:{...JSONCopy(exact.ticket),paid:true}}])assert.equal(m.valid(invalid),false);
  let saved=null,writes=0;
  const fake={getItem(k){assert.equal(k,KEY);return saved;},setItem(k,v){assert.equal(k,KEY);saved=v;writes++;}};
  assert.equal(m.store(()=>fake).read().balance,10000);
  m.store(()=>fake).write(exact);
  assert.deepEqual(JSONCopy(m.store(()=>fake).read()),JSONCopy(exact));
  assert.equal(writes,1);saved='{broken';
  assert.throws(()=>m.store(()=>fake).read(),error=>error.name==='SyntaxError');
  assert.throws(()=>m.store(()=>{throw Error('blocked');}).read(),/blocked/);
  const refused={...fake,setItem(){throw Error('quota');}};assert.throws(()=>m.store(()=>refused).write(exact),/quota/);
  assert.equal(saved,'{broken');
  const xy=(x,y)=>({x,y});
  const sweep=m.along(xy(20,86),xy(620,86));
  assert.ok(sweep.slice(0,3).every(v=>v===4095));
  assert.ok(sweep.slice(3).every(v=>!v));
  assert.deepEqual(JSONCopy(m.along(xy(620,86),xy(20,86))),JSONCopy(sweep));
  assert.ok(m.along(xy(-200,-200),xy(-150,-150)).every(v=>!v));
  console.log('SCRATCH_MODEL_OK',JSON.stringify(counts),'sum=3890000','same-ticket/invalid-storage/segmented-input');
}

async function browserChecks(){
  const {chromium}=require('playwright');
  const browser=await chromium.launch({executablePath:process.env.SCRATCH_CHROMIUM||undefined,args:['--disable-dev-shm-usage']});
  const args=process.argv.slice(2);
  const flag=(name)=>args.includes(name)?args[args.indexOf(name)+1]:null;
  const target=flag('--html');
  const widths=(flag('--sizes')||'320,360,390,430,768,1365').split(',').map(Number);
  const evidence=flag('--evidence');if(evidence)fs.mkdirSync(evidence,{recursive:true});
  const integrated=args.includes('--integrated');
  const baseline=args.includes('--baseline');
  const body=target?fs.readFileSync(target):Buffer.from(getHTML());
  assert.ok(!(baseline&&integrated));
  const reports=[];
  const locate=(page,id)=>page.locator('#'+id);
  const save=(page)=>page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),KEY);
  const installFixture=(ctx)=>ctx.addInitScript(()=>{
    // No award/commit is injected: deterministic words only for the first real buy.
    const original=crypto.getRandomValues.bind(crypto);
    let used=0;
    crypto.getRandomValues=function(array){
      if(array instanceof Uint32Array&&array.length===1&&used<6){array[0]=0;used++;return array;}
      return original(array);
    };
  });
  const hit=(page,sel,touch)=>touch?locate(page,sel).tap():locate(page,sel).click();
  const shot=async(page,width,phase)=>{
    if(evidence)await page.screenshot({path:path.join(evidence,width+'-'+phase+'.png'),animations:'disabled'});
  };
  async function setup(ctx,errors,uses,mode='free'){
    const p=await ctx.newPage();
    p.setDefaultTimeout(9000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))uses.push(r.url());});
    await p.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin==='http://localhost'&&url.pathname==='/')return route.fulfill({body,contentType:'text/html; charset=utf-8'});
      return route.abort();
    });
    await p.goto('http://localhost/?mode='+mode);
    return p;
  }
  const fullSave=p=>p.evaluate(async()=>{
    const normalize=raw=>{
      try {
        const value=JSON.parse(raw);
        if(value?.version===6&&value.format==='junsei:linked-free:previous-v5:1'){
          // Keep the exact guarded envelope shape. Normalize only the prior
          // V5 root stamp just as the ordinary head root stamp is normalized.
          if(Object.keys(value).sort().join(',')!=='format,previousFreeV5,version')return raw;
          if(value.previousFreeV5===null)return value;
          if(typeof value.previousFreeV5!=='string')return raw;
          const prior=JSON.parse(value.previousFreeV5);
          if(prior?.version!==5||!Number.isSafeInteger(prior.lastSavedAt)||prior.lastSavedAt<=0)return raw;
          delete prior.lastSavedAt;
          value.previousFreeV5=JSON.stringify(prior);
        }else if(value&&typeof value==='object')delete value.lastSavedAt;
        return value;
      }catch(_){return raw;}
    };
    const mainKey=key=>typeof key==='string'&&/^(junchan_gamble_rpg_v7|dopamine_pachinko_debt_hell_v4)/.test(key);
    const read=(storage)=>{
      const result={};
      for(let i=0;i<storage.length;i++){
        const key=storage.key(i);
        if(mainKey(key))result[key]=normalize(storage.getItem(key));
      }
      return result;
    };
    const prefix='__JUN_PROFILES_V1__:';
    let profiles=window.name;
    if(profiles.startsWith(prefix)){
      const parsed=JSON.parse(profiles.slice(prefix.length));
      profiles=Object.fromEntries(['story','free'].map(mode=>[mode,
        Object.fromEntries(Object.entries(parsed[mode]||{}).map(([key,raw])=>[key,normalize(raw)]))]));
    }
    const idb=await new Promise((resolve,reject)=>{
      const open=indexedDB.open('JunchanAutoSaveDB',1);
      open.onupgradeneeded=()=>{open.transaction.abort();resolve({});};
      open.onerror=()=>reject(open.error);
      open.onblocked=()=>reject(Error('ordinary save database is blocked'));
      open.onsuccess=()=>{
        const db=open.result,tx=db.transaction('saves','readonly'),store=tx.objectStore('saves');
        const keys=store.getAllKeys(),result={};
        keys.onsuccess=()=>{
          for(const key of keys.result.filter(mainKey)){
            const request=store.get(key);
            request.onsuccess=()=>{result[key]=normalize(request.result);};
          }
        };
        tx.oncomplete=()=>{db.close();resolve(result);};
        tx.onabort=()=>{db.close();reject(tx.error);};
      };
    });
    return {save:normalize(JSON.stringify(window.__JUN_CORE.getSave())),
      local:read(localStorage),session:read(sessionStorage),profiles,idb,mode:window.__JUN_CORE.mode};
  });
  async function stableOfficialSave(p){
    // The native timer rotates the just-created prologue snapshot into backup
    // once. Wait for that ordinary startup transition instead of hiding diffs.
    await p.waitForFunction(()=>{
      const p=Object.keys(localStorage).find(k=>k.endsWith('::free_life_v1')&&
        /^(junchan_gamble_rpg_v7|dopamine_pachinko_debt_hell_v4)/.test(k));
      if(!p)return false;
      return [localStorage,sessionStorage].every(storage=>{
        const latest=JSON.parse(storage.getItem(p)||'null');
        const outer=JSON.parse(storage.getItem(p+'::backup')||'null');
        if(!latest?.rpg?.prologueSeen||!outer)return false;
        let backup=outer;
        if([1,2].includes(latest.freeSaveHeadVersion)){
          if(outer.version!==6||outer.format!=='junsei:linked-free:previous-v5:1'||Object.keys(outer).sort().join(',')!=='format,previousFreeV5,version'||typeof outer.previousFreeV5!=='string')return false;
          backup=JSON.parse(outer.previousFreeV5);
        }else if(outer.version!==5)return false;
        if(backup?.version!==5||!backup.rpg?.prologueSeen||!Number.isSafeInteger(backup.lastSavedAt)||backup.lastSavedAt<=0||backup.lastSavedAt>=latest.lastSavedAt)return false;
        delete latest.lastSavedAt;delete backup.lastSavedAt;
        return JSON.stringify(latest)===JSON.stringify(backup);
      });
    },null,{timeout:10000});
    // In the same clean profile, require both asynchronous/alternate mirrors
    // to contain the seeded normal save before taking the isolation baseline.
    const deadline=Date.now()+6000;
    while(Date.now()<deadline){
      const live=await fullSave(p);
      const key=Object.keys(live.local).find(key=>key.endsWith('::free_life_v1'));
      const want=JSON.stringify(live.local[key]),prior=JSON.stringify(live.local[key+'::backup']);
      if(key&&live.local[key]?.rpg?.prologueSeen&&live.local[key+'::backup']&&
        [live.session[key],live.idb[key],live.profiles?.free?.latest].every(row=>row?.rpg?.prologueSeen&&JSON.stringify(row)===want)&&
        [live.session[key+'::backup'],live.idb[key+'::backup'],live.profiles?.free?.backup].every(row=>row&&JSON.stringify(row)===prior))return live;
      await p.waitForTimeout(100);
    }
    assert.fail('ordinary IndexedDB and window.name should both mirror the settled Free save');
  }
  async function town(p,touch){
    if(!integrated)return;
    await waitForSaveCore(p);
    if(await p.locator('#titleScreen').isVisible()){
      const loaded=await locate(p,'titleContinueBtn').isVisible();
      await hit(p,loaded?'titleContinueBtn':'titleNewGameBtn',touch);
      if(!loaded){
        const wake=await locate(p,'wakeUpSkipBtn').isVisible()?'wakeUpSkipBtn':'wakeUpStartBtn';
        await hit(p,wake,touch);
        if(await p.locator('#rpgSubView.open').isVisible()){
          await hit(p,'subViewBackBtn',touch);
          await p.locator('#rpgSubView.open').waitFor({state:'detached'});
        }
      }
    }
    await locate(p,'navWarpBtn').waitFor({state:'visible'});
  }
  async function open(p,touch,mode='free'){
    if(!integrated)return;
    await town(p,touch);
    await hit(p,'navWarpBtn',touch);
    if(mode==='story'){
      assert.equal(await locate(p,'locScratchTrial').isVisible(),false);
      await locate(p,'locScratchTrial').dispatchEvent('click');
      assert.equal(await locate(p,'scratchTrialHost').count(),0);
      return;
    }
    await hit(p,'locScratchTrial',touch);
    await locate(p,'scratchTrialHost').waitFor({state:'visible'});
  }
  async function back(p,touch){
    await hit(p,'subViewBackBtn',touch);
    await p.locator('#rpgSubView.open').waitFor({state:'detached'});
    await p.waitForFunction(()=>document.activeElement.id==='navWarpBtn',null,{timeout:2500});
  }
  async function finishAndCheck(p,before,touch){
    await hit(p,'take',touch);
    const done=await save(p);assert.equal(done.ticket.paid,true);assert.equal(done.balance,1009800);
    assert.deepEqual(done.ticket.cards,before.ticket.cards);
    if(!baseline)assert.match(await locate(p,'result').textContent(),/1,000,000円 受取済み/);
    // Explicit second synthetic event exercises handler idempotence even though native control is disabled.
    await locate(p,'take').dispatchEvent('click');
    assert.deepEqual(await save(p),done);
    return done;
  }
  const cases=[];
  try{
    for(const width of widths){
      const touch=width<900, quiet=width===360||width===768;
      const ctx=await browser.newContext({viewport:{width,height:width===320?(integrated?568:700):900},hasTouch:touch,reducedMotion:quiet?'reduce':'no-preference'});
      const errors=[],requests=[];
      if(!integrated)await installFixture(ctx);
      if(integrated){
        // Leave the much larger game's native stochastic consumers untouched.
        // Install deterministic crypto only when the trusted UI says we are buying a blank ticket.
        await ctx.addInitScript(()=>{
          const native=crypto.getRandomValues.bind(crypto);let used=0;
          const trace=[];
          window.__scratchQAInputTrace=trace;
          window.__scratchQAFocus=[];
          for(const type of ['focusin','focusout'])addEventListener(type,e=>{
            const el=e.composedPath()[0];
            window.__scratchQAFocus.push([type,el?.tagName,el?.id,el?.className,performance.now()]);
          },true);
          for(const type of ['pointerdown','pointerup','pointercancel','click','popstate']){
            addEventListener(type,e=>{
              const target=e.composedPath()[0];
              const internal=e.composedPath().some(n=>n?.id==='scratchTrialHost');
              if(internal||target?.id==='subViewBackBtn'||type==='popstate'){
                trace.push({type,id:target?.id||target?.tagName||null,at:performance.now(),trusted:e.isTrusted,
                  primary:e.isPrimary??null,pointer:e.pointerId??null,pointerType:e.pointerType??null,history:history.state?.junSub===true});
              }
            },true);
          }
          crypto.getRandomValues=function(a){
            const h=document.querySelector('#scratchTrialHost')?.shadowRoot;
            if(h?.getElementById('buy')&&!sessionStorage.getItem('onomichi.scratch.lab.v1')&&
               a instanceof Uint32Array&&a.length===1&&used<6){a[0]=0;used++;return a;}
            return native(a);
          };
        });
      }
      try{
        console.log('SCRATCH_WIDTH',width,integrated?'integrated':(baseline?'baseline':'standalone'));
        const p=await setup(ctx,errors,requests);
        await town(p,touch);
        assert.equal(await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),quiet);
        let start=null;
        if(integrated){
          // A real load initializes the base game's empty cashLedger field.
          // Make that load with no trial open, before freezing all official data.
          const created=await stableOfficialSave(p);
          await p.reload();
          await town(p,touch);
          start=await stableOfficialSave(p);
          for (const key of ['day','clockMin','walletYen','version'])
            assert.equal(start.save[key],created.save[key],key+' changed on native boot');
          assert.equal(await save(p),null);
        }
        await open(p,touch);
        const original=await save(p);
        assert.equal(original,null);
        assert.equal(await locate(p,'take').isDisabled(),true);
        const box=()=>p.locator(integrated?'#scratchTrialHost canvas':'canvas').boundingBox({timeout:4000});
        let canvas=await box();
        await shot(p,width,'before');
        const h=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
        assert.ok(h[0]<=h[1]+1,JSON.stringify(h));
        if(!baseline){
          const buttons=[await locate(p,'buy').boundingBox(),await locate(p,'take').boundingBox()];
          const view=p.viewportSize();
          assert.ok(buttons.every(b=>b&&b.height>=44&&b.y>=0&&b.y+b.height<=view.height),JSON.stringify(buttons));
          if(integrated){
            const title=await locate(p,'subViewTitle').boundingBox();
            assert.ok(title.width>=64&&title.height<74,JSON.stringify(title));
          }
        }
        if(width>=900&&!baseline){
          await locate(p,'buy').focus();
          await p.keyboard.press('Enter');
          assert.equal(await p.evaluate(()=>document.activeElement.shadowRoot.activeElement.textContent),'上段左');
          await p.keyboard.press('Space');
          assert.equal((await save(p)).ticket.bits[0],65535);
          assert.equal(await p.evaluate(()=>document.activeElement.shadowRoot.activeElement.textContent),'上段中央');
        }else await hit(p,'buy',touch);
        let partial=await save(p);
        assert.equal(partial.balance,9800);assert.equal(partial.ticket.win,4);assert.equal(partial.ticket.paid,false);
        assert.ok(await locate(p,'buy').isDisabled());
        if(integrated&&width===320){
          const panel=p.locator('#scratchTrialHost');
          const layout=await panel.evaluate(host=>{
            const root=host.shadowRoot;
            const inView=element=>{
              const b=element.getBoundingClientRect();
              return b.height>=44&&b.top>=0&&b.bottom<=innerHeight;
            };
            return {cells:[...root.querySelectorAll('#places button')].filter(inView).length,
              board:root.querySelector('canvas').getBoundingClientRect().height,
              all:inView(root.getElementById('take'))};
          });
          assert.equal(layout.cells,6,'all individual scratch controls fit at 320 x 568');
          assert.ok(layout.board>=165,'compact layout must not shrink the scratch surface');
          assert.ok(layout.all,'scratch all stays in view');
        }
        await locate(p,'buy').dispatchEvent('click');
        assert.deepEqual(await save(p),partial);
        canvas=await box();
        const x=n=>canvas.x+canvas.width*n/640,y=n=>canvas.y+canvas.height*n/420;
        let cdp=null;
        if(touch){
          cdp=await ctx.newCDPSession(p);
          const point=(id,px,py)=>({id,x:x(px),y:y(py)});
          const via=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
          if(!baseline&&(width===320||width===390)){
            const main=point(31,42,70),secondary=point(32,430,303);
            await via('touchStart',[main]);
            await via('touchStart',[main,secondary]);
            await via('touchMove',[main,point(32,608,303)]);
            await via('touchEnd');
            const multi=await save(p);
            assert.ok(multi.ticket.bits[0],'primary touch really applied');
            assert.deepEqual(multi.ticket.bits.slice(3),[0,0,0],'secondary finger did not scratch the lower row');
            assert.equal(multi.ticket.paid,false);
            assert.equal(multi.balance,9800,'multi-touch cannot settle');
          }
          await via('touchStart',[point(7,23,90)]);
          await via('touchMove',[point(7,615,90)]); // Only the original down and far end in this rapid swipe.
          await via('touchEnd');
          // Keep the same CDP connection alive through the first ordinary return tap.

        }else{
          await p.mouse.click(x(520),y(77),{button:'right'});
          if(!baseline)assert.deepEqual(await save(p),partial,'right click did not alter live foil');
          await p.mouse.move(x(23),y(90));await p.mouse.down();await p.mouse.move(x(615),y(90));await p.mouse.up();
        }
        partial=await save(p);
        assert.equal(partial.balance,9800);
        assert.equal(partial.ticket.paid,false);
        assert.equal(Boolean(partial.ticket.bits[1]),!baseline,'middle cell detects dropped swipe samples');
        await shot(p,width,'partial');
        let exitedOffline=false,returnTrace=null;
        if(integrated){
          assert.deepEqual(await fullSave(p),start,'ordinary saver changed by trial');
          if(cdp){
            // Natural hand reposition after lifting from the foil. Measure rather
            // than dispatching a synthetic click or letting play pretend it closed.
            await p.waitForTimeout(420);
            const button=locate(p,'subViewBackBtn');
            await button.scrollIntoViewIfNeeded();
            const box=await button.boundingBox();
            assert.ok(box);
            const point={id:8,x:box.x+box.width/2,y:box.y+box.height/2};
            const backTouch=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
            if(width===320||width===390){
              await backTouch('touchStart',[{...point,id:51}]);
              await backTouch('touchCancel');
              assert.ok(await p.locator('#rpgSubView.open').isVisible(),'cancel must not exit');
              await backTouch('touchStart',[{...point,id:52}]);
              await backTouch('touchMove',[{...point,id:52,x:point.x-18}]);
              await backTouch('touchMove',[{...point,id:52}]);
              await backTouch('touchEnd');
              assert.ok(await p.locator('#rpgSubView.open').isVisible(),'drag must not exit');
              // Adverse second click in the same task, before the history
              // traversal commits. This does not replace the trusted touch.
              await button.evaluate(el=>el.addEventListener('pointerup',()=>el.click(),{once:true}));
            }
            if(width===390){
              // Independent fallback lane: a trusted touchscreen gesture
              // whose compatibility click is observed but may not reach UI.
              await p.evaluate(()=>{
                const suspend=e=>{
                  if(e.isTrusted&&e.composedPath()[0]?.id==='subViewBackBtn')e.stopPropagation();
                };
                window.addEventListener('click',suspend,true);
                window.addEventListener('popstate',()=>window.removeEventListener('click',suspend,true),{once:true});
              });
              const tapRaw=async(pt)=>{
                await backTouch('touchStart',[pt]);
                await backTouch('touchEnd');
              };
              await button.focus();
              await tapRaw({...point,id:61});
              await locate(p,'take').focus();
              await p.waitForTimeout(415);
              assert.ok(await p.locator('#rpgSubView.open').isVisible(),'new focus cancels an old exit fallback');
              await tapRaw({...point,id:62});
              const note=await locate(p,'hint').boundingBox();
              assert.ok(note);
              await tapRaw({id:63,x:note.x+note.width/2,y:note.y+note.height/2});
              await p.waitForTimeout(415);
              assert.ok(await p.locator('#rpgSubView.open').isVisible(),'new touch cancels an old exit fallback');
              await button.focus();
              await tapRaw({...point,id:64});
              await p.keyboard.press('Escape');
              await p.locator('#rpgSubView.open').waitFor({state:'detached'});
              await open(p,touch);
              await p.waitForTimeout(415);
              assert.ok(await p.locator('#rpgSubView.open').isVisible(),'closing cleans old fallback before another visit');
            }
            await backTouch('touchStart',[point]);
            await backTouch('touchEnd');
            try{await p.locator('#rpgSubView.open').waitFor({state:'detached',timeout:4300});}
            catch(error){
              console.error('RETURN_FAILED',JSON.stringify(await p.evaluate(()=>({history:history.state,
                historyLength:history.length,trace:window.__scratchQAInputTrace,focus:document.activeElement.id}))));
              await shot(p,width,'return-failed').catch(()=>{});
              throw error;
            }
            try{await p.waitForFunction(()=>document.activeElement.id==='navWarpBtn',null,{timeout:2500});}
            catch(error){
              console.error('FOCUS_FAILED',JSON.stringify(await p.evaluate(()=>({
                active:document.activeElement?.outerHTML?.slice(0,220),history:history.state,
                events:window.__scratchQAFocus.slice(-23),
                interactions:window.__scratchQAInputTrace.slice(-13)
              }))));
              throw error;
            }
          }else await back(p,touch);
          returnTrace=await p.evaluate(()=>window.__scratchQAInputTrace.slice());
          const released=returnTrace.findLast(e=>e.type==='pointerup'&&e.id==='CANVAS'&&e.primary&&e.trusted);
          const clicked=returnTrace.findLast(e=>e.id==='subViewBackBtn'&&e.type==='click'&&e.trusted);
          const tapped=returnTrace.findLast(e=>e.id==='subViewBackBtn'&&e.type==='pointerup'&&e.primary&&e.trusted);
          const popped=returnTrace.findLast(e=>e.type==='popstate'&&e.trusted);
          const exit=touch?tapped:clicked;
          assert.ok(released&&exit&&popped,JSON.stringify(returnTrace));
          assert.ok(released.at<=exit.at&&exit.at<=popped.at,JSON.stringify(returnTrace));
          assert.equal(returnTrace.filter(e=>e.type==='popstate').length,1,'at most one history exit per user action');
          if(touch)assert.ok(exit.at-released.at>=350,'return followed the actual primary release');
          if(width===390)assert.ok(popped.at-exit.at>=320,'missing-click lane exercised delayed fallback');
          if(clicked&&clicked.at>exit.at&&width!==390)
            assert.ok(popped.at-clicked.at<300,'native click uses immediate history, not the fallback delay');
          assert.equal(await locate(p,'hamburgerBackdrop').evaluate(el=>el.classList.contains('open')),false,'no click-through to the street menu');
          if(touch&&(width===320||width===390)){
            const secondary=returnTrace.find(e=>e.type==='pointerdown'&&e.id==='CANVAS'&&e.primary===false&&e.trusted);
            assert.ok(secondary,'second touch physically occurred');
            assert.ok(returnTrace.some(e=>e.type==='pointercancel'&&e.id==='subViewBackBtn'&&e.trusted),'touch was actually cancelled');
            assert.ok(returnTrace.some(e=>e.type==='click'&&e.id==='subViewBackBtn'&&!e.trusted),'duplicate click adversarial test executed');
          }
          assert.deepEqual(await fullSave(p),start,'exit altered ordinary saver');
          await open(p,touch);
          assert.deepEqual(await save(p),partial);
          if(width===1365){
            // Simulate the user giving another town control focus immediately
            // after the native exit, before the following paint.
            await p.evaluate(()=>addEventListener('popstate',()=>{
              document.getElementById('navDiaryBtn').focus({preventScroll:true});
            },{once:true}));
            await hit(p,'subViewBackBtn',touch);
            await p.locator('#rpgSubView.open').waitFor({state:'detached'});
            await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
            assert.equal(await p.evaluate(()=>document.activeElement.id),'navDiaryBtn','late trial focus would steal the next action');
            await open(p,touch);
            assert.deepEqual(await save(p),partial);
          }
          if(width===390){
            await p.reload();
            await town(p,touch);
            await stableOfficialSave(p);
            await open(p,touch);
            assert.deepEqual(await save(p),partial,'official UI restores in-progress trial after reload');
            assert.deepEqual(await fullSave(p),start,'reload exposed a main save difference');
          }
          await ctx.setOffline(true);
          exitedOffline=true;
        }
        if(exitedOffline){
          // Offline input still works with the already-loaded portable bundle.
          await locate(p,'take').focus();
          await p.keyboard.press('Space');
          assert.equal((await save(p)).balance,1009800);
          assert.match(await locate(p,'result').textContent(),/1,000,000円 受取済み/);
          await locate(p,'take').dispatchEvent('click');
          assert.equal((await save(p)).balance,1009800);
          await ctx.setOffline(false);
        }
        if(cdp)await cdp.detach();
        if(!integrated){
          await p.reload();
          assert.deepEqual(await save(p),partial);
        }
        const paid=exitedOffline?await save(p):await finishAndCheck(p,partial,touch);
        assert.equal(paid.ticket.paid,true);
        await shot(p,width,'paid');
        if(integrated){
          assert.deepEqual(await fullSave(p),start);
          // Exercise native Escape exit as well as the visible back control.
          await p.keyboard.press('Escape');
          await p.locator('#rpgSubView.open').waitFor({state:'detached'});
          await p.waitForFunction(()=>document.activeElement.id==='navWarpBtn',null,{timeout:2500});
        }
        await p.reload();
        if(integrated){await town(p,touch);await stableOfficialSave(p);}
        await open(p,touch);
        assert.deepEqual(await save(p),paid);
        assert.equal(await locate(p,'take').isDisabled(),true);
        await locate(p,'take').dispatchEvent('click');
        assert.deepEqual(await save(p),paid);
        if(integrated)assert.deepEqual(await fullSave(p),start,'fully normalized game save changed after trial and reload');
        assert.deepEqual(errors,[]);
        assert.ok(requests.every(u=>new URL(u).origin==='http://localhost'));
        if(!integrated)assert.ok(requests.every(u=>new URL(u).pathname==='/'));
        console.log('SCRATCH_WIDTH_PASS',width,integrated?'integrated':(baseline?'baseline':'standalone'));
        cases.push({width,touch,quiet,ticket:partial.ticket.cards,afterPurchase:9800,afterSettle:paid.balance,requests:[...new Set(requests)],errors,returnTrace,passed:true});
      }finally{await ctx.close();}
    }
    if(integrated){
      const ctrl=await browser.newContext({viewport:{width:390,height:900},hasTouch:true,offline:true});
      try {
        const p=await setup(ctrl,[],[]);
        await town(p,true);
        const key=await p.evaluate(()=>Object.keys(localStorage).find(k=>k.endsWith('::free_life_v1')&&
          /^(junchan_gamble_rpg_v7|dopamine_pachinko_debt_hell_v4)/.test(k)));
        assert.ok(key);
        const created=await stableOfficialSave(p);
        await p.reload();await town(p,true);
        const before=await stableOfficialSave(p);
        assert.deepEqual(before.save.cashLedger,[]);
        assert.equal(before.save.walletYen,created.save.walletYen);
        const stamp=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).lastSavedAt,key);
        await p.waitForFunction(({key,stamp})=>JSON.parse(localStorage.getItem(key)).lastSavedAt>stamp,{key,stamp});
        assert.deepEqual(await fullSave(p),before,'unchanged game performs periodic saves with stable payload');
        assert.equal(await save(p),null);
        reports.push({name:'Free idle autonomous autosave control without opening trial',pass:true});
      }finally{await ctrl.close();}
      const denied=await browser.newContext({viewport:{width:320,height:568},reducedMotion:'reduce'});
      try{
        if(widths.includes(320)){
          await denied.addInitScript(key=>{
            const set=Storage.prototype.setItem, get=Storage.prototype.getItem;
            Storage.prototype.setItem=function(k,v){
              if(k===key&&window.__scratchReject==='write')throw new DOMException('quota','QuotaExceededError');
              return set.call(this,k,v);
            };
            Storage.prototype.getItem=function(k){
              if(k===key&&window.__scratchReject==='read')throw new DOMException('denied','SecurityError');
              return get.call(this,k);
            };
          },KEY);
          const p=await setup(denied,[],[]);
          await town(p,false);await stableOfficialSave(p);await p.reload();await town(p,false);
          const before=await stableOfficialSave(p);
          await open(p,false);
          await locate(p,'buy').focus();
          await p.keyboard.press('Enter');
          const active=()=>p.evaluate(()=>({
            focused:document.activeElement.shadowRoot?.activeElement?.textContent,
            bottom:document.activeElement.shadowRoot?.activeElement?.getBoundingClientRect().bottom,
            height:innerHeight
          }));
          for(const name of ['上段左','上段中央','上段右','下段左','下段中央','下段右']){
            const review=await active();
            assert.equal(review.focused,name);
            assert.ok(review.bottom<=review.height,'real focused cell remains visible');
            await p.keyboard.press('Space');
          }
          assert.equal((await save(p)).ticket.paid,true);
          await locate(p,'buy').click();
          await locate(p,'places').getByRole('button').first().click();
          const partial=await save(p);
          assert.equal(partial.ticket.paid,false);
          await p.evaluate(()=>window.__scratchReject='write');
          await locate(p,'take').click();
          assert.deepEqual(await save(p),partial,'denied write cannot expose a payout or alter revealed cells');
          assert.match(await locate(p,'result').textContent(),/読み書きできません/);
          assert.equal(await locate(p,'take').isDisabled(),true);
          await back(p,false);
          await p.evaluate(()=>window.__scratchReject='read');
          await open(p,false);
          assert.equal(await locate(p,'buy').isDisabled(),true);
          assert.match(await locate(p,'result').textContent(),/読み書きできません/);
          await p.evaluate(()=>window.__scratchReject=null);
          assert.deepEqual(await save(p),partial);
          assert.deepEqual(await fullSave(p),before,'storage denial cannot reach the game save');
          reports.push({name:'320 keyboard cells and integrated scratch read/write denial',pass:true});
        }
      }finally{await denied.close();}
      const ctx=await browser.newContext({viewport:{width:1365,height:900},offline:true});
      try{
        const p=await setup(ctx,[],[],'story');await open(p,false,'story');
        assert.equal((await fullSave(p)).mode,'story');assert.equal(await save(p),null);
        reports.push({name:'Story excluded',pass:true});
      }finally{await ctx.close();}
    }else if(!baseline){
      const ctx=await browser.newContext({viewport:{width:390,height:810}});
      try{
        const errors=[],requests=[],p=await setup(ctx,errors,requests);
        await p.evaluate(k=>sessionStorage.setItem(k,'{bad json'),KEY);
        await p.reload();
        assert.equal(await locate(p,'buy').isDisabled(),true);
        assert.match(await locate(p,'result').textContent(),/読み書きできません/);
        assert.equal(await p.evaluate(k=>sessionStorage.getItem(k),KEY),'{bad json');
        assert.deepEqual(errors,[]);
        const bad=await browser.newContext();
        try{
          await bad.addInitScript(k=>{
            const set=Storage.prototype.setItem;
            Storage.prototype.setItem=function(key,value){if(key===k)throw new DOMException('Quota failure','QuotaExceededError');return set.call(this,key,value);};
          },KEY);
          const p2=await setup(bad,[],[]);
          await locate(p2,'buy').click();
          assert.equal(await save(p2),null);
          assert.equal(await locate(p2,'buy').isDisabled(),true);
          assert.match(await locate(p2,'result').textContent(),/読み書きできません/);
        }finally{await bad.close();}
        reports.push({name:'corrupt and quota fail-closed',pass:true});
      }finally{await ctx.close();}
    }
    const evidenceJson={sha256:sha256(body),browser:browser.version(),integrated,baseline,widths,cases,reports};
    if(evidence)fs.writeFileSync(path.join(evidence,'results.json'),JSON.stringify(evidenceJson,null,2)+'\n');
    console.log('SCRATCH_BROWSER_OK',JSON.stringify(evidenceJson));
  }finally{await browser.close();}
}
modelChecks();
if(!process.argv.includes('--node-only'))browserChecks().catch(e=>{console.error(e);process.exitCode=1;});
