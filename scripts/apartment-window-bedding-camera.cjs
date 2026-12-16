'use strict';
// Real camera math, no WebGL, browser or gameplay fixture. Optional exact old JS
// in APARTMENT_CAMERA_BEFORE for source-boundary checks.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.resolve(__dirname,'../src/onomichi_apartment.js'),'utf8');
const mark='window.__JUN_APARTMENT={mount};';
assert.ok(src.includes(mark));
const window={};
vm.runInNewContext(src.replace(mark,'window.fixture={camera,project,detailTarget,detailBounds,windowBeddingCamera,windowBeddingView,allowWindowBeddingFrame};'),{window});
const {camera,project,detailTarget,detailBounds,windowBeddingCamera,windowBeddingView,allowWindowBeddingFrame}=window.fixture;
const catalog=['original','harbor-studio','market-flat','hill-duplex','cedar-townhouse','channel-condo','island-house'];
let policy=0;
for(const mode of ['free','story',undefined])for(const property of [null,...catalog.map(id=>({id})),{id:'bad-id'}]){
  for(const preview of [true,false]){
    assert.equal(allowWindowBeddingFrame(mode,property,preview),mode==='free'&&!preview&&(!property||property.id==='original'));
    policy++;
  }
}
const points=(view,w,h)=>detailBounds.map(v=>project(view.vp,...v,w,h));
const dims=[[294,396],[366,464],[910,495]];
let frames=0;
for(const [w,h] of dims)for(const yaw of [-Math.PI,-1.2,-.7,0,.53,1,1.9,Math.PI])for(const pitch of [.29,.55,.90,1.24]){
  const next=windowBeddingCamera(w,h,yaw,pitch);
  const p=points(next,w,h);
  assert.ok(p.every(r=>r&&r[0]>=17-.015&&r[0]<=w-17+.015&&r[1]>=58-.015&&r[1]<=h-58+.015),
    JSON.stringify({w,h,yaw,pitch,p}));
  const old=camera([-.08,.56,.72],yaw,pitch,8.99,w/h);
  for(const basis of ['right','up','back'])assert.ok(next[basis].every((n,i)=>Math.abs(n-old[basis][i])<1e-12),
    'keep camera yaw/pitch in the same basis as controls');
  const center=project(next.vp,...detailTarget,w,h);
  assert.ok(Math.abs(center[0]-w/2)<.01&&Math.abs(center[1]-h/2)<.01);
  frames++;
}
const widthOf=pts=>Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]));
const magnification=dims.map(([w,h])=>{
  const full=camera([-.08,.56,.72],.53,.90,8.9+1.47*Math.max(0,h/w-1),w/h);
  const close=windowBeddingCamera(w,h,.53,.9);
  const mag=widthOf(points(close,w,h))/widthOf(points(full,w,h));
  assert.ok(mag>1.18,'default preset is a real close framing at any tested width');
  return Number(mag.toFixed(3));
});
const preferences={yaw:.53,pitch:.90,zoom:1.16,picked:'bed',path:[{x:.4,z:.5}],x:.2,z:1};
const keep=structuredClone(preferences);
const detail=windowBeddingView();
assert.equal(detail.active,false);
detail.toggle();
assert.equal(detail.active,true);
const args=[366,464,preferences.yaw,preferences.pitch];
const first=detail.get(...args);
assert.equal(detail.get(...args),first,'same input does not refit each draw');
detail.zoomBy(.95);
assert.notDeepEqual([...detail.get(...args).vp],[...first.vp]);
detail.toggle();
assert.equal(detail.active,false);
detail.toggle();
assert.deepEqual([...detail.get(...args).vp],[...first.vp],'re-enter the saved framing, not the temporary detail zoom');
detail.reset();
assert.equal(detail.active,false);
assert.deepEqual(preferences,keep,'preset state is separate from room state');
assert.match(src,/data-apt="room-detail"/);
assert.match(src,/detailView\?\.active\?detailView\.get\(w,h,yaw,pitch\)/);
assert.match(src,/if\(detailView\?\.active&&!state\.view\)detailView\.zoomBy\(factor\/divisor\)/);
const snapshot=src.slice(src.lastIndexOf('      snapshot:()=>'));
assert.doesNotMatch(snapshot,/detailView|windowBedding/);
if(process.env.APARTMENT_CAMERA_BEFORE){
  const old=fs.readFileSync(process.env.APARTMENT_CAMERA_BEFORE,'utf8');
  const slice=(s,a,b)=>{assert.ok(s.includes(a)&&s.includes(b));return s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));};
  for(const [a,b] of [
    ['  function build(', '  const designs='],
    ['  function buildProperty(home)','  const vertex='],
    ['  const vertex=','  const palettes='],
    ['  function renderer(','  function originalMorningFloor'],
    ['    function display(){','    function refreshUI(){'],
    ['    const chooseGround=','    listen(canvas,\'pointerdown\''],
    ['    const dirs=new Map','    function draw(t)'],
    ['    function loop(mark)','  window.__JUN_APARTMENT']
  ])assert.equal(slice(src,a,b),slice(old,a,b),a+' changed');
}
console.log('APARTMENT_WINDOW_BEDDING_CAMERA_OK',JSON.stringify({policy,frames,defaultMagnification:magnification}));
