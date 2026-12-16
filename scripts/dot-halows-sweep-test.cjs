'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const repo=path.resolve(process.argv[2]||'../junsei-halows-walk-on-50');
const refs=["4ae79ceae0ba38e2f5408825f1844de83371ad8e","896a50a1efe783d8b3cdfa9b6c02c5df480e0456"];
const read=a=>fs.readFileSync(path.join(repo,'src',a+'.js'),'utf8');
const git=(...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8'});
const ref=git('rev-parse','HEAD').trim();
assert.ok(refs.includes(ref),'Only pinned #50/#51 checkpoints');
const old=git('show',ref+':src/engine_3d.js'), fixed=read('engine_3d'), bike=read('onomichi_bicycle');
assert.equal(bike,git('show',ref+':src/onomichi_bicycle.js'));
const section=(src,from,to)=>{
  const i=src.indexOf(from),j=src.indexOf(to,i+1);assert.ok(i>=0&&j>i,from);return src.slice(i,j);
};
for(const [a,b] of [
  ['  function buildTownMesh()', '  // Cull bounds only when'],
  ['      // Detect nearest building entrance','    function render(dt, now)'],
  ['    function render(dt, now)', '      walkToBuilding(locId, cb)'],
  ['      walkToBuilding(locId, cb)', '  // 🏇 AAA WEBGL 3D'],
  ['  function bindJoystick()', '  let homeRaw']
])assert.equal(section(fixed,a,b),section(old,a,b),a+' must be unchanged');
const load=(src,fitted,mode='free',width=1365)=>{
  const w={matchMedia:()=>({matches:false}),__JUN_CORE:{mode,getSave:()=>({day:1,rpg:{timeSlot:0},settings:{}})}},
    queued=[], ctx=vm.createContext({window:w,performance,document:{getElementById:()=>null},setTimeout:f=>queued.push(f)});
  const a='window.__JUN_3D = {', b=fitted?',avoidHalowsOnFoot,halowsWalk':'';
  vm.runInContext(src.replace(a,'window.lab={createTownRenderer'+b+'};'+a),ctx);vm.runInContext(bike,ctx);
  const canvas={dataset:{},addEventListener(){},getContext(){return null;},getBoundingClientRect(){return{width,height:680}}};
  const r=w.lab.createTownRenderer(canvas,'town');
  const state=r.state, tick=dt=>r.render(dt,0);
  function go(id,now=true){
    let arrived=0;
    r.walkToBuilding(id,()=>arrived++);
    if(now){queued.shift()();tick(.01);assert.equal(arrived,1);}
    return ()=>arrived;
  }
  return {...w.lab,tick,r,go,state,queued,get x(){return state.junX},get z(){return state.junZ}};
};
const a=load(old,false),b=load(fixed,true);
const B=b.halowsWalk;
assert.deepEqual(JSON.parse(JSON.stringify(B)),{left:5.16,right:9.84,front:2.66,back:6.34});
const inside=(x,z)=>x>B.left&&x<B.right&&z>B.front&&z<B.back;
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<=t,[a,b,t].join(', '));
const P=s=>[s.x,s.z];
const push=(s,kx,ky,time,dt,sprint=false,joy=false)=>{
  if(joy)s.r.setJoystick(kx,ky);else s.r.setKeys(kx,ky,sprint);
  for(let used=0;used<time-1e-10;){const step=Math.min(time-used,dt);s.tick(step);used+=step;}
  if(joy)s.r.setJoystick(0,0);else s.r.setKeys(0,0,false);
};
const pair=(mode)=>[load(old,false,mode),load(fixed,true,mode)];
for(const mode of ['free','story']){
  const [a,b]=pair(mode);
  for(const s of [a,b]){
    s.go('locHalows');near(s.x,7.5);near(s.z,2.05);near(s.state.camYaw,Math.PI);
    assert.equal(s.state.nearestBldg.id,'locHalows');
    push(s,1,0,.5,.05);near(s.x,3.7);near(s.z,2.05);
    s.go('locHalows');
    push(s,0,-1,.7,.05);
  }
  near(a.z,7.37);near(b.x,7.5);near(b.z,B.front-.0001);
  assert.equal(b.state.walking,false);
  assert.equal(b.state.nearestBldg.id,'locHalows');
  b.go(b.state.nearestBldg.id);near(b.x,7.5);near(b.z,2.05);
  for(const s of [a,b]){s.go('locHome');push(s,0,-1,.35,.05);}
  near(a.x,b.x);near(a.z,b.z);
  assert.ok(a.z>4.75);
}
for(const dt of [1/120,1/60,1/30,1/20,.14,.65,2.5]){
  for(const sprint of [false,true]){
    const s=load(fixed,true);s.go('locHalows');
    push(s,0,-1,.8,dt,sprint);
    near(s.x,7.5);near(s.z,B.front-.0001);assert.equal(s.state.nearestBldg.id,'locHalows');
    push(s,0,1,.12,dt,sprint);assert.ok(s.z<B.front-.4,'can back away');
  }
  for(const side of [-1,1]){
    const s=load(fixed,true,'free',390);s.go('locHalows');
    push(s,side,-1,.22,dt,false,true);
    assert.ok(Math.abs(s.x-7.5)>1.15);near(s.z,B.front-.0001);
    push(s,side,-1,.40,dt,false,true);assert.ok(s.x<B.left||s.x>B.right);
    assert.ok(s.z>B.front+.8);
    assert.ok(!inside(s.x,s.z));
    const f=load(fixed,true,'free',390);f.go('locHalows');
    push(f,side,-1,.62,dt,false,true);
    near(f.x,s.x,2e-4);near(f.z,s.z,2e-4);
  }
}
for(const dt of [1/120,1/30,.05,.85]){
  const s=load(fixed,true);s.go('locHalows');
  s.r.walkToNormalized(.5,.18);
  for(let i=0;i<Math.ceil(1.8/dt);i++)s.tick(dt);
  near(s.x,7.5);near(s.z,B.front-.0001);
  near(s.state.targetX,s.x);near(s.state.targetZ,s.z);
  assert.equal(s.state.walking,false);
}
// Start a scripted warp from behind the shop. A visible intermediate point
// still follows the old direct warp; final enter point remains identical.
for(const s of [a,b]){
  s.go('locHalows');s.state.junZ=s.state.targetZ=7.2;s.state.smoothZ=7.2;
  const arrived=s.go('locHalows',false);
  s.tick(.17);assert.ok(inside(s.x,s.z),'in-overlay warp bypass is unchanged');
  s.queued.shift()();assert.equal(arrived(),1);
  near(s.x,7.5);near(s.z,2.05);
}
let rng=0x937bcab5,dice=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
const sweep=b.avoidHalowsOnFoot;
let checked=0, largest=0;
for(let i=0;i<7500;i++){
  const p=[dice()*20-3,dice()*22-7], v=[dice()*34-17,dice()*34-17];
  if(inside(...p))continue;
  const move=([x,z],dx,dz)=>sweep(x,z,x+dx,z+dz)||[x+dx,z+dz];
  const single=move(p,...v);
  let split=p;
  assert.ok(!inside(...single),'a single large step must finish outside');
  for(let k=0;k<15;k++){
    split=move(split,v[0]/15,v[1]/15);
    assert.ok(!inside(...split),'a subdivided step must finish outside');
  }
  const delta=Math.hypot(single[0]-split[0],single[1]-split[1]);
  largest=Math.max(largest,delta);assert.ok(delta<.002,`unexpected frame partition difference ${delta}: ${p} + ${v}`);
  checked++;
}
for(const [from,to] of [[[7.5,9],[7.5,1]],[[12,4.5],[4,4.5]],[[3,4.5],[12,4.5]],[[7.5,1],[7.5,10]]]){
  const out=sweep(...from,...to);assert.ok(!!out&&!inside(...out));
}
console.log('HALOWS_WALK_STATIC_OK '+JSON.stringify({ref,checkedRandomMotions:checked,
  subdivisionMaxWorldDifference:largest,walkingBounds:B,scope:'only walking; geometry, doors, warp, inputs, bicycle code unchanged',
  tests:'Free/Story, D, approach/reopen, W, joystick diagonal on either corner, street tap, large dt and legacy warp',
  environment:'actual engine code, inert canvas (no browser)' }));
