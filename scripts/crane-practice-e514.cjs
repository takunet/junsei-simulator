'use strict';
// VM shell contract against exact game_center.js and real crane authority. The DOM,
// clock and just the Shiogane presentation receiver are doubles. Crane, the
// 30-ball Bell, the paid 10-ball and the cabinet router all run their real sources.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'), vm=require('node:vm');
const {test}=require('node:test');
const {execFileSync}=require('node:child_process');
const SRC=path.resolve(__dirname,'../src');
const BASE_SOURCE=execFileSync('git',['show','e514c0e4167dfee644fee227165b869842b45141:src/game_center.js'],
  {cwd:path.dirname(SRC),encoding:'utf8'});
const grad={addColorStop(){}};
const canvas=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad,measureText:()=>({width:16})},
  {get:(target,k)=>k in target?target[k]:(()=>{})});
function fixture({enableCrane=true,canvasAvailable=true,baseOnly=false}={}) {
  let randomCalls=0,writes=0,read=0,clock=0,rafId=0,onClose=null,shioBack=null,shioFrames=0,shioDisposals=0;
  const save={walletYen:30000,settings:{},clockMin:540,day:1,rpg:{medals:100,hp:82,diary:[]}};
  const calls=[],toasts=[],sounds=[],scheduled=new Map();
  let recoveredAudio=null;
  const listeners=()=>new Map();
  class Hub {
    constructor(){ this.events=listeners(); }
    addEventListener(n,h){const set=this.events.get(n)??new Set();set.add(h);this.events.set(n,set);}
    removeEventListener(n,h){this.events.get(n)?.delete(h);}
    emit(n,extra={}){
      const event={currentTarget:this,target:this,timeStamp:clock,preventDefault(){},stopPropagation(){},...extra};
      if(typeof this['on'+n]==='function') this['on'+n](event);
      for(const h of this.events.get(n)??[])h(event);
    }
  }
  function matches(el,css){
    const n=css.match(/:not\(([^)]+)\)/);
    if(n&&matches(el,n[1]))return false;
    css=css.replace(/:not\([^)]+\)/g,'');
    const els=css.match(/^[a-z]+/)?.[0],id=css.match(/#([\w-]+)/)?.[1],cl=css.match(/\.([\w-]+)/)?.[1];
    if((els&&el.tag!==els)||(id&&el.id!==id)||(cl&&!el.classes.has(cl)))return false;
    for(const m of css.matchAll(/\[([\w-]+)(?:="([^"]+)")?\]/g)){
      if(!el.props.has(m[1])||(m[2]!==undefined&&el.props.get(m[1])!==m[2]))return false;
    }
    return !!css;
  }
  class Element extends Hub {
    constructor(tag,attrs=[]){
      super();this.tag=tag;this.parent=null;this.children=[];this.style={};this.props=new Map(attrs);
      this.id=this.props.get('id')||'';this.disabled=false;this.hidden=this.props.has('hidden');this.inert=false;
      this.dataset=Object.fromEntries(attrs.filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5),v]));
      this.classes=new Set((this.props.get('class')||'').split(/\s+/));this._text='';this.scrollTop=0;
      this.classList={toggle:(v,on)=>on?this.classes.add(v):this.classes.delete(v),remove:(...values)=>values.forEach(v=>this.classes.delete(v))};
    }
    get ownerDocument(){return doc;}
    get firstElementChild(){return this.children[0]??null;}
    set innerHTML(s){this.replaceChildren();let parent=this,last=0;
      for(const tok of s.matchAll(/<\/?([a-zA-Z][\w-]*)([^>]*)>/g)){
        parent._text+=s.slice(last,tok.index);last=tok.index+tok[0].length;
        const tag=tok[1].toLowerCase();
        if(tok[0][1]==='/'){if(parent!==this)parent=parent.parent;continue;}
        const attrs=Array.from(tok[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g),m=>[m[1],m[2]??'']);
        const next=new Element(tag,attrs);parent.children.push(next);next.parent=parent;
        if(!['input','img','br','meta','hr'].includes(tag))parent=next;
      }
      parent._text+=s.slice(last);
    }
    replaceChildren(){this.children=[];this._text='';}
    get textContent(){return this._text.trim()+this.children.map(x=>x.textContent).join('');}
    set textContent(s){this.replaceChildren();this._text=String(s);}
    querySelectorAll(css){
      const chain=css.trim().split(/\s+/),result=[];
      const visit=(el,i)=>{
        const next=i+1;
        if(matches(el,chain[i])) {
          if(next===chain.length)result.push(el);
          else for(const child of el.children)visit(child,next);
        }
        for(const child of el.children)visit(child,i);
      };
      for(const c of this.children)visit(c,0);
      return [...new Set(result)];
    }
    querySelector(css){return this.querySelectorAll(css)[0]??null;}
    closest(css){for(let x=this;x;x=x.parent)if(matches(x,css))return x;return null;}
    get passive(){for(let x=this;x;x=x.parent)if(x.hidden||x.inert||x.disabled||x.style.display==='none')return true;return false;}
    setAttribute(k,v){this.props.set(k,String(v));}
    getAttribute(k){return this.props.get(k);}
    focus(){if(!this.passive)doc.activeElement=this;}
    click(){if(!this.passive){this.focus();this.emit('click',{detail:0});}}
    scrollIntoView(){}
    setPointerCapture(){}
    releasePointerCapture(){}
    hasPointerCapture(){return false;}
    remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
    getContext(){return this.id==='cranePreviewCanvas'&&!canvasAvailable?null:canvas;}
    getBoundingClientRect(){return {width:366,height:318,left:0,top:0};}
  }
  const doc=new Hub(), win=new Hub(),motion=new Hub();
  doc.defaultView=win;doc.activeElement=new Element('body');doc.hidden=false;doc.querySelector=()=>null;
  doc.createElement=tag=>new Element(tag);
  const outer=new Element('div',[['id','rpgSubView']]),body=new Element('main',[['id','subViewBody']]);
  body.parent=outer;outer.children.push(body);
  const fakeMath=Object.create(Math);fakeMath.random=()=>{randomCalls++;return .2;};
  Object.assign(win,{
    window:win,document:doc,Math:fakeMath,matchMedia:()=>motion,setInterval:()=>1,clearInterval(){},devicePixelRatio:1,
    requestAnimationFrame:fn=>{scheduled.set(++rafId,fn);return rafId;},cancelAnimationFrame:id=>scheduled.delete(id),
    performance:{now:()=>clock},
    __JUN_CORE:{getSave(){read++;return save;},persist(){writes++;},sfx:{
      playShioganeRecovery(n){sounds.push(['tower',n]);},stopShioganeRecovery(){sounds.push(['tower-stop']);},
      smartPocketBell(){sounds.push(['bell']);},tone(){sounds.push(['tone']);}
    }},
    __JUN_RPG:{ensureRpgState:s=>s.rpg,clampHp:x=>x,showToast:x=>toasts.push(x),
      openSubView(_title,mount,close){onClose=close;mount(body,()=>{});},
      addDiary:x=>save.rpg.diary.push(x),advanceTimeSlot:()=>{save.clockMin+=60;}},
    __JUN_SHIOGANE_TRIAL:{ready:()=>true,mount(host,{onBack,recoveryAudio}){
      shioBack=onBack;recoveredAudio=recoveryAudio;host.innerHTML='<button id="fakeShioganeReturn">return</button>';
      host.querySelector('#fakeShioganeReturn').addEventListener('click',onBack);
      return {frame(){shioFrames++;},dispose(){shioDisposals++;recoveryAudio?.stop();host.replaceChildren();}};
    }},
  });
  vm.createContext(win);
  const sources=enableCrane?['onomichi_crane_physics.js','onomichi_crane_view.js','onomichi_crane_practice.js','game_center.js']:['game_center.js'];
  // Current product includes the real smart module before the center; historical e514 does not.
  const centerSource=baseOnly?BASE_SOURCE:fs.readFileSync(path.join(SRC,'game_center.js'),'utf8');
  if(centerSource.includes('window.__JUN_SMART_PHYSICAL_V1'))sources.splice(-1,0,'smart-physical-v1.js');
  for(const f of sources)vm.runInContext(f==='game_center.js'?centerSource:fs.readFileSync(path.join(SRC,f),'utf8'),win,{filename:f});
  // Probe the pure rendering interface: loop and DOM are exercised, raster quality is not.
  if(enableCrane){
    win.__JUN_CRANE_VIEW=Object.freeze({createRenderer:()=>({
      draw(_ctx,state,opts){calls.push({tick:state.tick,phase:state.phase,count:state.practiceCollected,quiet:opts.reduced});},reset(){},
    })});
  }
  win.__JUN_CENTER.openCenter();
  const q=s=>body.querySelector(s);
  const hit=s=>{const el=q(s);assert(el,s);el.click();};
  const ts=(n=1)=>{for(let i=0;i<n;i++){
    clock+=1000/60;
    const pending=[...scheduled.values()];scheduled.clear();
    assert(pending.length<=1,'only one facility RAF'); for(const f of pending)f(clock);
  }};
  return {body,outer,doc,motion,q,hit,calls,save,ts,toasts,sounds,shio:()=>({shioBack,shioFrames,shioDisposals,recoveredAudio}),
    stats:()=>({randomCalls,writes,read,scheduled:scheduled.size}),close:()=>onClose()};
}
const pos={right:'#cranePreviewControls [data-x="1"][data-z="0"]',towards:'#cranePreviewControls [data-x="0"][data-z="1"]'};
const BASE='#gcCranePhysicsPractice';
function newCrane(f){f.hit('.gcTabBtn[data-tab="crane"]');f.hit(BASE);}
function aim(f){for(let i=0;i<3;i++)f.hit(pos.right);for(let i=0;i<4;i++)f.hit(pos.towards);f.ts(90);}
test('actual shell and authority: free receipt, no wallet/clock/save/lottery activity, restored old UI and new visit',()=>{
  const f=fixture(), before=structuredClone(f.save);
  f.hit('.gcTabBtn[data-tab="crane"]');f.body.scrollTop=17;
  const stat=f.stats();
  f.hit(BASE);
  assert.equal(f.q('#cranePreviewHost').hidden,false);
  assert.equal(f.q('#gcBuy').passive,true);
  assert.equal(f.q('#gcShioganeTrial').passive,true);
  assert.equal(f.body.scrollTop,0);
  aim(f);f.hit('#cranePreviewDrop');f.ts(240);
  assert(f.calls.some(x=>x.phase==='raise'&&x.count===0));
  f.ts(580);
  assert.equal(f.q('#cranePreviewCount').textContent,'景品 1');
  assert.deepEqual(f.save,before);assert.equal(f.stats().writes,stat.writes);assert.equal(f.stats().randomCalls,stat.randomCalls);
  f.hit('#cranePreviewBack');
  assert.equal(f.q('#cranePreviewCanvas'),null);
  assert.equal(f.body.scrollTop,17);assert.equal(f.doc.activeElement.id,BASE.slice(1));
  assert.equal(f.q('.gcTabBtn[data-tab="crane"]').getAttribute('aria-pressed'),'true');
  assert.equal(f.q('#gcCraneDrop').passive,false);
  f.hit(BASE);f.ts(5);assert.equal(f.q('#cranePreviewCount').textContent,'景品 0');
  f.close();assert.equal(f.stats().scheduled,0);assert.equal(f.stats().writes,stat.writes+1,'ordinary facility close only');
  assert.deepEqual(f.save,before);
});
test('a paid legacy attempt vetoes practice and still draws once, spends 15 and pays the original 25 (fixed RNG test only)',()=>{
  const f=fixture();
  f.hit('.gcTabBtn[data-tab="crane"]');
  const b=f.stats();
  f.hit('#gcCraneDrop');
  assert.equal(f.save.rpg.medals,85);
  f.hit(BASE);assert.match(f.toasts[0],/クレーン/);assert.equal(f.q('#cranePreviewCanvas'),null);
  f.ts(280);
  assert.equal(f.save.rpg.medals,110);assert.equal(f.stats().randomCalls,b.randomCalls+1);
  f.close();assert.equal(f.save.clockMin,600);assert.equal(f.save.rpg.hp,76);
});
test('normal Shiogane remains exclusive; a stale Shiogane callback cannot close a later crane visit',()=>{
  const f=fixture();
  f.hit('#gcShioganeTrial');f.ts(4);assert.equal(f.shio().shioFrames,4);
  assert(f.outer.classes.has('shiogane-trial-active'));assert(!f.outer.classes.has('crane-practice-active'));
  const stale=f.shio().shioBack;
  f.hit('#fakeShioganeReturn');assert.equal(f.shio().shioDisposals,1);
  assert.equal(f.q('#gcAuto').passive,false);
  newCrane(f);f.ts();
  stale();assert.equal(f.q('#cranePreviewHost').hidden,false);
  assert.equal(f.shio().shioDisposals,1);
  assert(f.outer.classes.has('crane-practice-active'));assert(!f.outer.classes.has('shiogane-trial-active'));
  f.close();assert(!f.outer.classes.has('crane-practice-active'));
});
test('page hiding stops the real visit clock; reduced effects and close do not issue a receipt',()=>{
  const f=fixture();newCrane(f);aim(f);f.hit('#cranePreviewDrop');f.ts(12);
  const before=f.calls.at(-1),draws=f.calls.length;
  f.doc.hidden=true;f.doc.emit('visibilitychange');f.ts(600);
  assert.equal(f.calls.length,draws);
  f.doc.hidden=false;f.doc.emit('visibilitychange');f.motion.matches=true;
  f.motion.emit('change');f.ts(1);
  assert.equal(f.calls.at(-1).tick,before.tick);assert.equal(f.calls.at(-1).quiet,true);
  assert.equal(f.q('#cranePreviewCount').textContent,'景品 0');
  f.close();assert.equal(f.stats().scheduled,0);assert.equal(f.save.rpg.medals,100);
  assert.equal(f.q('#cranePreviewCanvas'),null);
});
test('without modules there is no entry; a failed 2D context restores the same old tab and input',()=>{
  const a=fixture({enableCrane:false});a.hit('.gcTabBtn[data-tab="crane"]');assert.equal(a.q(BASE),null);a.close();
  const b=fixture({canvasAvailable:false});newCrane(b);
  assert.equal(b.q('#cranePreviewHost').hidden,true);assert.equal(b.q('#cranePreviewCanvas'),null);
  assert.equal(b.q('#gcCraneDrop').passive,false);assert.match(b.toasts.at(-1),/開けません/);b.close();
});

test('actual free 30-ball Bell permits deposit/fire, restarts with 30, restores Smart; stale Bell back cannot close Crane',()=>{
  const trace=(f,hasLamps)=>{
    const before=structuredClone(f.save), stat=f.stats();
    f.hit('.gcTabBtn[data-tab="smart"]');f.body.scrollTop=23;
    f.hit('#gcSmartTrial');
    assert.equal(f.q('#bellLeft').textContent,'30');
    assert.equal(f.q('#gcBuy').passive,true);
    assert.equal(f.q('#gcSbStart').passive,true);
    assert.equal(f.q('#gcShioganeTrial').passive,true);
    assert.equal(f.q('#cranePreviewHost')?.hidden??true,true);
    f.hit('#bellFree');
    if(hasLamps){
      const lamps=f.q('#bellLamps');
      assert.equal(lamps.hidden,false);
      assert.equal(f.q('#bellLampTitle').textContent,'3穴点灯 0/3');
      assert.deepEqual(lamps.querySelectorAll('li').map(item=>item.dataset.lit),['false','false','false']);
    }
    const stale=f.q('#bellBack').onclick;
    f.hit('#bellDeposit');
    const deposit=[f.q('#bellLeft').textContent,f.q('#bellCount').textContent];
    assert.deepEqual(deposit,['25','5']);
    f.ts(90);assert.equal(f.q('#bellShoot').getAttribute('aria-disabled'),'false');
    f.hit('#bellShoot');
    const fired=f.q('#bellLeft').textContent;assert.equal(fired,'24');
    f.hit('#bellBack');
    assert.equal(f.q('#bellCabinet'),null);assert.equal(f.doc.activeElement.id,'gcSmartTrial');
    assert.equal(f.body.scrollTop,23);
    assert.deepEqual(f.save,before);assert.equal(f.stats().writes,stat.writes);
    assert.equal(f.stats().randomCalls,stat.randomCalls);
    f.hit('#gcSmartTrial');assert.equal(f.q('#bellLeft').textContent,'30');f.hit('#bellBack');
    return {deposit,fired,stale};
  };
  const reference=fixture({enableCrane:false,baseOnly:true}), candidate=fixture();
  const old=trace(reference,false), current=trace(candidate,true);
  assert.deepEqual(current.deposit,old.deposit);assert.equal(current.fired,old.fired);
  newCrane(candidate);current.stale();candidate.ts(2);
  assert.equal(candidate.q('#cranePreviewHost').hidden,false);
  assert.equal(candidate.q('#shioganeTrialHost').hidden,true);
  candidate.close();reference.close();
});

test('real paid 10-ball charges 20 and settles the same points/medals; all free entrances are vetoed during the round',()=>{
  function run(f,hasCrane) {
    f.hit('.gcTabBtn[data-tab="smart"]');
    const before=f.save.rpg.medals;
    f.hit('#gcSbStart');
    assert.equal(f.save.rpg.medals,before-20);
    f.hit('#gcSmartTrial');assert.equal(f.q('#bellCabinet'),null);
    f.hit('#gcShioganeTrial');assert.equal(f.q('#fakeShioganeReturn'),null);
    if(hasCrane) {
      f.hit('.gcTabBtn[data-tab="crane"]');f.hit(BASE);assert.equal(f.q('#cranePreviewCanvas'),null);
      f.hit('.gcTabBtn[data-tab="smart"]');
    }
    for(let i=0;i<10;i++) f.hit('#gcSbLaunch');
    f.ts(1450);
    assert.equal(f.q('#gcSbStart').disabled,false);
    const msg=f.q('#gcMsg').textContent,score=Number(msg.match(/(\d+)点/)?.[1]);
    assert(Number.isInteger(score));
    assert.equal(f.save.rpg.medals,before-20+Math.floor(score/12));
    const result={score,medals:f.save.rpg.medals,rolls:f.stats().randomCalls};
    f.close();return result;
  }
  assert.deepEqual(run(fixture(),true),run(fixture({enableCrane:false,baseOnly:true}),false));
});

test('the exact Shiogane recovery audio callbacks are still scoped to the tower and actually call existing SFX',()=>{
  const f=fixture();const before=structuredClone(f.save);
  // Switching away from the live medal board must stop its audio before Crane opens.
  assert.deepEqual(f.sounds,[]);
  f.hit('.gcTabBtn[data-tab="crane"]');
  assert.deepEqual(f.sounds.splice(0),[['tower-stop']]);
  f.hit(BASE);aim(f);f.hit('#cranePreviewDrop');f.ts(670);assert.equal(f.q('#cranePreviewCount').textContent,'景品 1');
  assert.deepEqual(f.sounds,[]);f.hit('#cranePreviewBack');
  f.hit('#gcShioganeTrial');
  assert.equal(f.q('#cranePreviewHost').hidden,true);
  assert.equal(f.q('#shioganeTrialHost').hidden,false);
  assert(f.outer.classes.has('shiogane-trial-active'));assert(!f.outer.classes.has('crane-practice-active'));
  assert.equal(typeof f.shio().recoveredAudio.play,'function');
  // Authorized UI callback only: real tower receipts and timing are tested by the existing tower suites.
  f.shio().recoveredAudio.play(4);
  assert.deepEqual(f.sounds,[['tower',4]]);
  f.hit('#fakeShioganeReturn');assert.deepEqual(f.sounds,[['tower',4],['tower-stop']]);
  f.hit('.gcTabBtn[data-tab="smart"]');f.hit('#gcSmartTrial');f.hit('#bellTimed');f.ts(40);f.hit('#bellBack');
  assert.deepEqual(f.sounds.filter(c=>c[0].startsWith('tower')),[['tower',4],['tower-stop']]);
  assert.deepEqual(f.save,before);
  f.close();
});

test('top-strip Crane entry only exists on the crane tab; Smart30, Tower, legacy controls and fallback remain available',()=>{
  const f=fixture();
  const item=f.q(BASE);
  assert.equal(f.q('#gcTrialStrip').querySelector(BASE),item);
  assert.deepEqual(item.querySelectorAll('span').map(x=>x.textContent),['港町クレーン','無料試遊']);
  assert.equal(item.getAttribute('aria-label'),'港町クレーン（無料試遊）');
  assert.equal(item.passive,true);
  for(const mode of ['smart','rhythm','peak','air','medal']){
    f.hit('.gcTabBtn[data-tab="'+mode+'"]');assert.equal(item.passive,true);
    if(mode==='smart'){assert.equal(f.q('#gcSmartTrial').passive,false);assert.equal(f.q('#gcSbStart').passive,false);}
  }
  f.hit('.gcTabBtn[data-tab="crane"]');
  assert.equal(item.passive,false);
  assert.equal(f.q('#gcSmartTrial').passive,true);
  assert.equal(f.q('#gcShioganeTrial').passive,false);
  assert.equal(f.q('#gcCraneDrop').passive,false);
  f.hit(BASE);assert.equal(item.passive,true);
  f.hit('#cranePreviewBack');assert.equal(item.passive,false);
  f.close();
  const unavailable=fixture({enableCrane:false});unavailable.hit('.gcTabBtn[data-tab="crane"]');
  assert.equal(unavailable.q(BASE),null);assert.equal(unavailable.q('#gcCraneDrop').passive,false);unavailable.close();
});
