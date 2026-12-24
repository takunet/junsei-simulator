'use strict';
// Exact bundled offline game, ordinary UI controls, fresh isolated profiles.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const live={ref:'fa12f40448a9f11026d0ffeb6237fc78e0668f7f',
  blob:'469138223d63d2e188a917d23dea42eadc01c04c',
  sha256:'632ab63ceaacaa60fac588a075a2af48a445cb89ca68fb2a93c0c0bffee57d4d'};
const flags=new Map();
for(let i=2;i<process.argv.length;i++){
  const a=process.argv[i];assert.ok(['--before','--candidate','--candidate-blob','--output','--sizes','--verify-inputs'].includes(a)&&!flags.has(a));
  const v=a==='--verify-inputs'?true:process.argv[++i];assert.ok(v&&(v===true||!v.startsWith('--')));flags.set(a,v);
}
function build(tag,file,want){
  const body=fs.readFileSync(path.resolve(file));
  const blob=createHash('sha1').update('blob '+body.length+'\0').update(body).digest('hex');
  const sha256=createHash('sha256').update(body).digest('hex');
  assert.match(want,/^[0-9a-f]{40}$/);assert.equal(blob,want,'Unexpected '+tag+' bundle');
  if(tag==='before')assert.equal(sha256,live.sha256);
  return {tag,blob,sha256,body};
}
const before=build('before',flags.get('--before')||path.join(__dirname,'fa12f404-live.html'),live.blob);
const sets=[before];
if(flags.has('--candidate')){
  sets.push(build('candidate',flags.get('--candidate'),flags.get('--candidate-blob')||''));
  assert.notEqual(sets[1].blob,before.blob,'Candidate must be distinct from baseline');
}
const widths=(flags.get('--sizes')||'390,1365').split(',').map(Number);
assert.ok(widths.length===new Set(widths).size&&widths.every(w=>[320,390,1365].includes(w)));
const out=path.resolve(flags.get('--output')||'bright-release-output'),origin='http://localhost/?mode=free';
const stagingSelector='.gcTabBtn[data-tab="medal"]';
const candidateEntryText=/潮鋼タワー.*お試し/;
const descriptions={before:'Exact published fa12f404, old 潮鋼 only',candidate:'Integrated release build with independent trial where available'};
const manifest={baseline:live,inputs:sets.map(({tag,blob,sha256})=>({tag,blob,sha256,flow:descriptions[tag]})),widths,results:[]};

const readEconomy=p=>p.evaluate(()=>{
  const s=__JUN_CORE.getSave(),r=s.rpg;
  return {mode:__JUN_CORE.mode,wallet:s.walletYen,medals:r.medals??null,day:s.day,clock:s.clockMin,slot:r.timeSlot,hp:r.hp,
    diary:r.diary?.length??0,townClock:__JUN_TOWN_CLOCK?.read(s)?.label??null};
});
const readSave=p=>p.evaluate(()=>{
  const s=JSON.parse(JSON.stringify(__JUN_CORE.getSave()));
  // The unchanged base automatically updates save timestamps during visits.
  delete s.lastSavedAt;
  return s;
});
const compare=(got,wanted,n)=>assert.deepEqual(got,wanted,n);
const getBox=q=>q.evaluate(el=>{
  const r=el.getBoundingClientRect(),p=el.closest('#subViewBody');
  return {w:r.width,h:r.height,left:r.left,right:r.right,viewport:innerWidth,bodyWidth:p?.clientWidth??null,bodyScrollWidth:p?.scrollWidth??null,
    backing:[el.width??null,el.height??null],label:el.getAttribute('aria-label')};
});

const trialStock=72;
function readTrialInput(arm=false){
  const q=s=>document.querySelector('#shioganeTrial'+s),ids=['Remaining','InputPending','InputAccepted'];
  const snapshot=()=>{
    const r=q('Insert').getBoundingClientRect(),live=q('InputReadout'),message=q('MessageReadout'),status=q('Status');
    return {values:ids.map(s=>q(s)?.value??null),readout:live?.textContent??null,role:live?.getAttribute('role')??null,
      ariaLive:live?.getAttribute('aria-live')??null,atomic:live?.getAttribute('aria-atomic')??null,
      messageReadout:message?.textContent??null,messageRole:message?.getAttribute('role')??null,
      messageLive:message?.getAttribute('aria-live')??null,messageAtomic:message?.getAttribute('aria-atomic')??null,
      cta:[r.x,r.y,r.width,r.height],disabled:q('Insert').getAttribute('aria-disabled'),
      status:status.textContent,statusLive:status.getAttribute('aria-live')};
  };
  if(arm){
    // The real handler has already enqueued the reservation. Reading in this
    // same event avoids racing the next real requestAnimationFrame.
    delete globalThis.__shioganeFirstInput;
    q('Insert').addEventListener('click',e=>{globalThis.__shioganeFirstInput={...snapshot(),trusted:e.isTrusted};},{once:true});
  }
  return snapshot();
}
function checkTrialInput(got,expected,label){
  assert.ok(got,label);
  assert.deepEqual(got.values,expected.map(String),label);
  assert.equal(expected.reduce((a,b)=>a+b,0),trialStock);
  assert.deepEqual([got.role,got.ariaLive,got.atomic],['status','polite','true']);
  assert.deepEqual([got.messageRole,got.messageLive,got.messageAtomic,got.statusLive],['status','polite','true','off']);
  ['投入可能','投入待ち','投入済み'].forEach((word,i)=>{
    assert.ok(got.readout?.includes(word+' '+expected[i]+'枚'),label+' live readout disagrees: '+word);
  });
}
function sameTrialCTA(before,after,label){
  assert.ok(after.every((v,i)=>Math.abs(v-before[i])<=1),label+' CTA geometry changed');
}
async function shortTrialInputHarness(p){
  // Isolated real UI mount with a fake engine and no renderer. This checks
  // reservation/display branches, not physical payout, randomness, or touch.
  // Use two available permits only for the terminal case instead of a second
  // 72-shot physical run. The existing live visit remains the real-use check.
  const got=await p.evaluate(()=>{
    const root=globalThis,provider=root.__JUN_SHIOGANE_TRIAL_PROVIDER,ui=root.__JUN_SHIOGANE_TRIAL,
      pv='__JUN_SHIOGANE_TRIAL_PROVIDER',vw='__JUN_SHIOGANE_PLAY_VIEW';
    const old=Object.fromEntries([pv,vw].map(k=>[k,Object.getOwnPropertyDescriptor(root,k)]));
    const set=(k,value)=>Object.defineProperty(root,k,{configurable:true,writable:true,value});
    const host=document.createElement('div'),focused=document.activeElement;
    host.style.cssText='position:fixed;left:0;top:68px;width:100%;visibility:hidden;pointer-events:none';
    document.body.append(host);
    let mount=null,accepted=[],clock;
    function fixture(stock){
      accepted=[];clock=1000;
      set(pv,{...provider,trialTokens:stock,checkerPresentation:false,create:({session})=>({
        tick:()=>0,insert:r=>{if(r.session!==session)throw Error('test engine session drift');accepted.push(r.activation);return {ok:true};},
        inspect:()=>({geometry:provider.core.geometry,coins:[]}),drain:()=>[],
        progress:()=>({phase:'field',orbs:0}),startStage:()=>({ok:false}),close:()=>true
      })});
      set(vw,{create:()=>({draw:()=>({drawn:0}),dispose:()=>{}})});
      mount=ui.mount(host,{onBack:()=>{},quiet:()=>true});
      if(!mount)throw Error('isolated trial input UI failed to mount');
    }
    const q=id=>host.querySelector('#shioganeTrial'+id);
    const press=()=>q('Insert').click();
    const snapshot=()=>{
      const p=q('Insert'),r=p.getBoundingClientRect(),guide=q('CompactGuide'),head=q('CompactHeadGuide');
      return {values:['Remaining','InputPending','InputAccepted'].map(id=>q(id)?.value??null),acceptedCalls:accepted.length,
        disabled:p.getAttribute('aria-disabled'),status:q('Status').textContent,messageReadout:q('MessageReadout')?.textContent,
        cta:[r.x,r.y,r.width,r.height],
        compact:guide&&!guide.hidden?guide.textContent:'',header:head&&!head.hidden?head.textContent:''};
    };
    const close=()=>{mount.dispose();mount=null;};
    try{
      fixture(72);const initial=snapshot();press();press();press();const full=snapshot();close();
      fixture(2);press();press();press();const lastQueued=snapshot();
      mount.frame(clock);const lastInFlight=snapshot();
      for(let i=0;i<6;i++){clock+=50;mount.frame(clock);}
      const exhausted=snapshot();
      return {initial,full,lastQueued,lastInFlight,exhausted};
    }finally{
      mount?.dispose();host.remove();
      for(const k of [pv,vw])if(old[k])Object.defineProperty(root,k,old[k]);else delete root[k];
      focused?.focus?.({preventScroll:true});
    }
  });
  const check=(s,values,calls)=>{
    assert.deepEqual(s.values,values.map(String));assert.equal(s.acceptedCalls,calls);
  };
  check(got.initial,[72,0,0],0);check(got.full,[70,2,0],0);
  assert.equal(got.full.disabled,'true');assert.match(got.full.status,/2枚投入待ち/);
  assert.equal(got.full.messageReadout,got.full.status,'Full-queue refusal is announced');
  check(got.lastQueued,[0,2,0],0);check(got.lastInFlight,[0,1,1],1);
  for(const row of [got.lastQueued,got.lastInFlight]){
    assert.equal(row.disabled,'true');
    assert.doesNotMatch([row.status,row.messageReadout,row.compact,row.header].join(' '),/使い切|試遊メダル終了/,
      'No exhaustion announcement while the last reservation remains');
  }
  assert.match(got.lastQueued.status,/投入待ち/);
  check(got.exhausted,[0,0,2],2);assert.equal(got.exhausted.disabled,'true');
  assert.match(got.exhausted.status,/使い切/);
  assert.equal(got.exhausted.messageReadout,got.exhausted.status,'True exhaustion is announced');
  for(const row of [got.full,got.lastQueued,got.lastInFlight,got.exhausted])
    sameTrialCTA(got.initial.cta,row.cta,'Isolated queue/status geometry');
  return got;
}

async function run(browser,w,b){
  const touch=w<=390,h=b.tag==='candidate'&&w===320?568:touch?844:900;
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block',acceptDownloads:false,
    viewport:{width:w,height:h},hasTouch:touch,deviceScaleFactor:1,locale:'ja-JP',
    timezoneId:'Asia/Tokyo',reducedMotion:'reduce'});
  const p=await ctx.newPage(),errors=[],network=[];
  const r={tag:b.tag,blob:b.blob,width:w,height:h,touch,stage:'open',files:[],errors,network,state:{},layout:{},status:'failed'};
  p.setDefaultTimeout(25000);
  p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('renderer crash'));
  try{
    let served=false;
    await ctx.route('**/*',route=>{
      const q=route.request(),url=q.url();
      if(!served&&url===origin&&q.isNavigationRequest()){
        served=true;return route.fulfill({body:b.body,contentType:'text/html; charset=utf-8'});
      }
      if(/^https?:/.test(url))network.push(url);
      return route.abort();
    });
    const q=s=>p.locator(s),hit=x=>(typeof x==='string'?q(x):x)[touch?'tap':'click']();
    const visible=async x=>(typeof x==='string'?q(x):x).waitFor({state:'visible'});
    const center=async()=>{await hit('#navWarpBtn');await hit('#locCenter');await visible('#centerCanvas');};
    const close=async()=>{await hit('#subViewBackBtn');await q('#rpgSubView.open').waitFor({state:'detached'});};
    const shot=async (name,selector=null)=>{
      const f=b.tag+'-'+w+'-'+name+'.png',opts={path:path.join(out,f),animations:'disabled',caret:'hide',scale:'css'};
      if(selector)await q(selector).screenshot(opts);else await p.screenshot(opts);
      r.files.push(f);
    };
    await p.goto(origin,{waitUntil:'domcontentloaded',timeout:90000});
    await p.evaluate(()=>document.fonts.ready.then(()=>true));
    r.stage='first morning by ordinary controls';
    await hit('#titleNewGameBtn');await visible('#wakeUpSkipBtn');await hit('#wakeUpStartBtn');
    await hit('#leaveRoomToTownBtn');await q('#rpgSubView.open').waitFor({state:'detached'});
    const initial=await readEconomy(p);r.state.initial=initial;
    compare([initial.mode,initial.day,initial.clock,initial.townClock,initial.slot,initial.wallet,initial.hp],
      ['free',1,540,'09:00',0,30000,82]);
    r.stage='old Shiogane enter, controls, idle frame';
    await center();
    const old=await readEconomy(p);r.state.oldEntry=old;
    assert.equal(old.wallet,30000);assert.equal(old.medals,100);
    assert.equal(await q('#centerCanvas').getAttribute('aria-label'),'潮鋼 メダルプッシャー');
    assert.equal(await q(stagingSelector).getAttribute('aria-pressed'),'true');
    for(const id of ['#gcMedals','#gcWallet','#gcDrop','#gcAim','#gcAimCenter','#gcBuy','#gcCash'])await visible(id);
    const rule=q('#rpgSubView summary').filter({hasText:'潮鋼（しおがね）'});
    await visible(rule);
    r.layout.old=await getBox(q('#centerCanvas'));
    assert.ok(r.layout.old.w>=250&&r.layout.old.h>=195&&r.layout.old.right<=w+.5);
    assert.ok(r.layout.old.bodyWidth>=r.layout.old.bodyScrollWidth-1);
    await shot('old-cabinet','#centerCanvas');
    await q('#gcDrop').scrollIntoViewIfNeeded();await shot('old-controls');
    const aim=q('#gcAim'), initialAim=b.tag==='before'?'180':'94';assert.equal(await aim.inputValue(),initialAim);
    await aim[touch?'tap':'click']({position:{x:28,y:20}});
    assert.notEqual(await aim.inputValue(),initialAim,'Physical aim input still works');
    await hit('#gcAimCenter');assert.equal(await aim.inputValue(),'180');
    const coreSave=await readSave(p);compare(await readEconomy(p),old,'aim is not a wager');
    const trial=q('#gcShioganeTrial');
    if(b.tag==='before'){
      assert.equal(await trial.count(),0,'Independent trial is absent in the pinned live release');
      assert.equal(await p.getByRole('button',{name:candidateEntryText}).count(),0);
    }else{
      r.stage='new independent Shiogane trial';
      await runTrial({p,q,hit,visible,shot,trial,r,base:old,coreSave,center,close});
    }
    r.stage='return to street with no charged operation';
    await close();
    r.state.after=await readEconomy(p);compare(r.state.after,old,'No exposure to game-centre wallet/medals/time/HP effects');
    compare(await readSave(p),coreSave,'No changed gameplay save fields (excluding automatic timestamp)');
    compare(errors,[]);compare(network,[]);r.status='passed';
  }catch(e){
    r.error=e.stack||String(e);process.exitCode=1;
    const f=b.tag+'-'+w+'-failed.png';
    try{await p.screenshot({path:path.join(out,f),timeout:5000});r.files.push(f);}catch(_){}
  }finally{await ctx.close();}
  return r;
}
async function runTrial({p,q,hit,visible,shot,trial,r,base,coreSave,center,close}){
  assert.equal(await trial.count(),1,'Single separate Shiogane trial entry');
  await visible(trial);assert.match(await trial.innerText(),candidateEntryText);
  const controls={panel:'#shioganeTrialPanel',canvas:'#shioganeTrialCanvas',insert:'#shioganeTrialInsert',
    remaining:'#shioganeTrialRemaining',collected:'#shioganeTrialCollected',status:'#shioganeTrialStatus',
    back:'#shioganeTrialBack',left:'#shioganeTrialAim button[data-lane="left"]',
    center:'#shioganeTrialAim button[data-lane="center"]',right:'#shioganeTrialAim button[data-lane="right"]'};
  const count=async selector=>{
    const label=(await q(selector).innerText()).replace(/[,，]/g,'');
    const m=label.match(/[0-9]+/);assert.ok(m,'Missing trial count: '+label);return +m[0];
  };
  const clean=async label=>{
    compare(await readEconomy(p),base,label);
    compare(await readSave(p),coreSave,label+' (gameplay save other than automatic timestamp)');
  };
  const oldVisible=async()=>{
    for(const id of ['#centerCanvas','#gcDrop','#gcBuy','#gcCash'])await visible(id);
    assert.equal(await q(stagingSelector).getAttribute('aria-pressed'),'true');
    assert.equal(await q('#centerCanvas').getAttribute('aria-label'),'潮鋼 メダルプッシャー');
    assert.equal(await q(controls.panel).isVisible(),false);
  };
  let initialTrialStock;
  const localTrial=async()=>{
    await hit(trial);
    for(const selector of Object.values(controls))await visible(selector);
    // No controls for spending old medals or converting cash in trial mode.
    for(const id of ['#gcDrop','#gcBuy','#gcCash']){
      const target=q(id);
      assert.ok(!await target.isVisible()||await target.isDisabled(),'Old economy control still live in trial: '+id);
    }
    const stock=await count(controls.remaining);
    assert.ok(Number.isInteger(stock)&&stock>=2&&stock<=512,'Finite non-empty local trial stock');
    if(initialTrialStock===undefined)initialTrialStock=stock;
    else assert.equal(stock,initialTrialStock,'Every new visit has the same finite trial stock');
    assert.equal(await count(controls.collected),0,'Trial counter resets on open');
    assert.ok(await q(controls.insert).isEnabled());
    await clean('Opening trial does not modify live economy or save');
  };
  await localTrial();
  await p.waitForFunction(sel=>{
    const c=document.querySelector(sel);
    return c&&c.width>=200&&c.height>=185;
  },controls.canvas);
  // First mobile viewport of the independent candidate only. No locator
  // screenshot or scroll-into-view on a trial control before this observation.
  if(r.width===320||r.width===390){
    r.layout.firstTrialViewport=await p.evaluate(({controls,w})=>{
      const keys=w===320?['canvas','insert','fine']:['canvas','remaining','left','center','right','fine','insert','back'];
      const box={},problems=[],page=document.scrollingElement,body=document.querySelector('#subViewBody');
      const root=document.querySelector('#rpgSubView'),h=innerHeight;
      const get=s=>document.querySelector(s);
      for(const k of keys){
        const el=get(k==='fine'?'#shioganeTrialAimFine':controls[k]);
        if(!el){problems.push(k+' missing');continue;}
        const rect=el.getBoundingClientRect(),css=getComputedStyle(el);
        const x=Math.floor((rect.left+rect.right)/2),y=Math.floor((rect.top+rect.bottom)/2);
        const hit=document.elementFromPoint(x,y);
        const visible=rect.width>0&&rect.height>0&&rect.left>=-1&&rect.right<=w+1&&rect.top>=-1&&rect.bottom<=h+1;
        box[k]={left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,w:rect.width,h:rect.height,
          hit:!!hit&&el.contains(hit),opacity:+css.opacity};
        if(!visible||css.visibility!=='visible'||+css.opacity<.9)problems.push(k+' not fully visible');
        if(k!=='remaining'&&!box[k].hit)problems.push(k+' occluded');
        if(k!=='canvas'&&k!=='remaining'&&rect.height<(k==='fine'?36:43.5))problems.push(k+' small target');
        if(k!=='canvas'&&k!=='remaining'&&box.canvas){
          const c=box.canvas,area=Math.max(0,Math.min(c.right,rect.right)-Math.max(c.left,rect.left))*
            Math.max(0,Math.min(c.bottom,rect.bottom)-Math.max(c.top,rect.top));
          if(area>2)problems.push(k+' overlaps canvas');
        }
      }
      const scroll=[page,body,root].map(el=>[el?.scrollLeft??0,el?.scrollTop??0]);
      if(scroll.flat().some(x=>Math.abs(x)>1))problems.push('initial trial is already scrolled');
      if(w!==innerWidth||h!==(w===320?568:844))problems.push('unexpected CSS viewport');
      return {w,h,scroll,box,problems};
    },{controls,w:r.width});
    assert.deepEqual(r.layout.firstTrialViewport.problems,[],'First mobile viewport of separate Shiogane trial');
  }
  r.layout.trial=await getBox(q(controls.canvas));
  r.layout.trialPaint=await q(controls.canvas).evaluate(canvas=>{
    const ctx=canvas.getContext('2d'), pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const colors=new Set();let min=255,max=0,opaque=0,visited=0;
    for(let y=10;y<canvas.height-8;y+=12)for(let x=10;x<canvas.width-8;x+=12){
      const at=4*(y*canvas.width+x),r=pixels[at],g=pixels[at+1],b=pixels[at+2],a=pixels[at+3];
      visited++;if(a<230)continue;
      opaque++;colors.add((r>>3)*1024+(g>>3)*32+(b>>3));
      const y1=.2126*r+.7152*g+.0722*b;min=Math.min(min,y1);max=Math.max(max,y1);
    }
    return {distinctColors:colors.size,lumaRange:max-min,opaque,visited};
  });
  assert.ok(r.layout.trialPaint.distinctColors>=12&&r.layout.trialPaint.lumaRange>=30&&
    r.layout.trialPaint.opaque>=r.layout.trialPaint.visited*.5,'Trial canvas must actually paint the cabinet');
  assert.ok(r.layout.trial.w>=240&&r.layout.trial.h>=185&&r.layout.trial.left>=-.5&&r.layout.trial.right<=r.width+.5);
  assert.ok(r.layout.trial.bodyWidth>=r.layout.trial.bodyScrollWidth-1,'No horizontal trial overflow');
  const keyBoxes={};
  for(const k of ['insert','left','center','right','back']){
    const box=await getBox(q(controls[k]));keyBoxes[k]=box;
    assert.ok(box.w>=38&&box.h>=43.5&&box.left>=-.5&&box.right<=r.width+.5,'Unusable or clipped touch target: '+k);
    assert.ok(await q(controls[k]).isEnabled(),'Visible trial control is disabled: '+k);
  }
  r.layout.trialControls=keyBoxes;
  // A whole viewport screenshot cannot scroll an element into view.
  await shot('trial-cabinet-idle',r.layout.firstTrialViewport?null:controls.canvas);
  r.stage='trial actual aim + single insertion';
  const hitFirstTrialControl=async selector=>{
    if(!r.layout.firstTrialViewport){await hit(selector);return;}
    const center=await p.evaluate(selector=>{
      const el=document.querySelector(selector),r=el?.getBoundingClientRect();
      if(!r||r.top<-.5||r.bottom>innerHeight+.5||r.left<-.5||r.right>innerWidth+.5)return null;
      const x=(r.left+r.right)/2,y=(r.top+r.bottom)/2,hit=document.elementFromPoint(x,y);
      return hit&&el.contains(hit)?{x,y}:null;
    },selector);
    assert.ok(center,'Mobile trial control must be touchable at its initial coordinates: '+selector);
    // Locator.tap() can scroll implicitly. The touch here must not.
    await p.touchscreen.tap(center.x,center.y);
  };
  await hitFirstTrialControl(controls.left);
  assert.equal(await q(controls.left).getAttribute('aria-pressed'),'true');
  if(r.layout.firstTrialViewport){
    const original=r.layout.firstTrialViewport.box.fine;
    const shifted=await q('#shioganeTrialAimFine').evaluate(el=>{
      const {left,right,top,bottom}=el.getBoundingClientRect();return {left,right,top,bottom};
    });
    for(const edge of ['left','right','top','bottom']){
      assert.ok(Math.abs(shifted[edge]-original[edge])<=1,
        'Fine aim cannot move when its displayed value changes: '+edge);
    }
  }
  await hitFirstTrialControl(controls.center);
  assert.equal(await q(controls.center).getAttribute('aria-pressed'),'true');
  assert.equal(initialTrialStock,trialStock);
  const inputBefore=await p.evaluate(readTrialInput,true);
  checkTrialInput(inputBefore,[trialStock,0,0],'New actual trial input meters');
  await hitFirstTrialControl(controls.insert);
  const reserved=await p.evaluate(()=>{const r=globalThis.__shioganeFirstInput;delete globalThis.__shioganeFirstInput;return r;});
  checkTrialInput(reserved,[trialStock-1,1,0],'Real click reserves one without accepting yet');
  assert.equal(reserved.trusted,true);
  assert.equal(reserved.messageReadout,'','Ordinary reservation must not duplicate the live meter announcement');
  await p.waitForFunction(({sel,left})=>{
    const text=document.querySelector(sel)?.textContent?.replace(/[,，]/g,'')||'';
    return Number(text.match(/[0-9]+/)?.[0])===left;
  },{sel:controls.remaining,left:initialTrialStock-1});
  await p.waitForFunction(sel=>document.querySelector(sel)?.textContent?.includes('1枚投入しました'),controls.status);
  if(r.layout.firstTrialViewport){
    const after=await p.evaluate(()=>[document.scrollingElement,document.querySelector('#subViewBody'),
      document.querySelector('#rpgSubView')].map(el=>[el?.scrollLeft??0,el?.scrollTop??0]));
    assert.deepEqual(after,r.layout.firstTrialViewport.scroll,'First mobile aim and insertion must not scroll');
  }
  // Catch a duplicate synthetic click or a delayed second debit without
  // requiring any particular award from a single demo coin.
  await p.waitForTimeout(400);
  r.state.trialAfterInsert={remaining:await count(controls.remaining),collected:await count(controls.collected),
    status:(await q(controls.status).innerText()).trim()};
  assert.equal(r.state.trialAfterInsert.remaining,initialTrialStock-1);assert.ok(r.state.trialAfterInsert.collected>=0);
  const accepted=await p.evaluate(readTrialInput);
  checkTrialInput(accepted,[trialStock-1,0,1],'One real acceptance consumes exactly one reservation');
  assert.equal(accepted.messageReadout,'','Ordinary acceptance must not duplicate the live meter announcement');
  r.state.trialInput={initial:inputBefore.values,reserved:reserved.values,accepted:accepted.values};
  if(r.layout.firstTrialViewport){
    sameTrialCTA(inputBefore.cta,reserved.cta,'Mobile real reservation');
    sameTrialCTA(inputBefore.cta,accepted.cta,'Mobile real acceptance');
  }
  await clean('Trial insert changes demo tokens only');
  await shot('trial-cabinet-after-one',controls.canvas);
  await q(controls.insert).scrollIntoViewIfNeeded();await shot('trial-controls');
  r.stage='trial back to old, reopen fresh, close through existing header';
  await hit(controls.back);await oldVisible();
  await clean('Quit trial returns to the unchanged old table');
  assert.equal(await q('#gcAim').inputValue(),'180');
  await localTrial();
  r.state.trialReopen={remaining:await count(controls.remaining),collected:await count(controls.collected)};
  checkTrialInput(await p.evaluate(readTrialInput),[trialStock,0,0],'Reopened actual trial clears input counters');
  await close();
  await clean('Header exits trial to street without playing the old cabinet');
  await center();await oldVisible();
  await clean('Reenter game center preserves old economy');
  if(r.layout.firstTrialViewport){
    r.stage='short isolated trial reservation display and final queued permits';
    r.state.isolatedInputUI=await shortTrialInputHarness(p);
    await oldVisible();
    await clean('Isolated input display test leaves the actual game unchanged');
  }
}

(async()=>{
  if(flags.has('--verify-inputs')){console.log(JSON.stringify({...manifest,browser:'not started'}));return;}
  fs.mkdirSync(out,{recursive:true});assert.equal(fs.readdirSync(out).length,0,'Use an empty output directory');
  const {chromium}=require('playwright');
  const fallback=process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,
    ignoreDefaultArgs:['--disable-dev-shm-usage']}:{};
  const br=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox'],...fallback});
  manifest.browserVersion=br.version();
  try{
    for(const w of widths)for(const b of sets){
      const r=await run(br,w,b);manifest.results.push(r);console.log(JSON.stringify(r));
      fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
    }
  }finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
