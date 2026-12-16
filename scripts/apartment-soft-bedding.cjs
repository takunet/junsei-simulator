'use strict';
// Executes the real mesh and rest rig without a browser or gameplay state.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const src=path.resolve(__dirname,'../src');
const load=name=>fs.readFileSync(path.join(src,name),'utf8');
const packed=a=>Buffer.from(new Float32Array(a).buffer);
const hash=a=>createHash('sha256').update(packed(a)).digest('hex');
function apartment(code,extras='') {
  const window={};
  const end=/window\.__JUN_APARTMENT\s*=\s*\{mount\};/;
  assert.match(code,end);
  vm.runInNewContext(code.replace(end,'window.fixture={build,buildProperty,roomInfo'+extras+'};'),{window});
  return window.fixture;
}
const code=load('onomichi_apartment.js');
const current=apartment(code,',useSoftBedding,tailoredBedding,duvetHeight,pillowHeight');
const legacy=process.env.APARTMENT_BEDDING_BEFORE?
  apartment(fs.readFileSync(process.env.APARTMENT_BEDDING_BEFORE,'utf8')):null;
const ordinary=current.build(false), detailed=current.build(true), add=[];
current.tailoredBedding(add);
assert.ok(add.every(Number.isFinite),'finite interleaved mesh');
assert.equal(add.length,128*30);
const areas=[];
for(let i=0;i<add.length;i+=30){
  const dx=add[i+10]-add[i],dz=add[i+12]-add[i+2];
  const ex=add[i+20]-add[i],ez=add[i+22]-add[i+2];
  const area=dz*ex-dx*ez;
  assert.ok(area>1e-7,'no inverted/zero-area fabric triangles');
  for(let j=0;j<30;j+=10){
    const k=i+j;
    assert.ok(Math.abs(Math.hypot(add[k+3],add[k+4],add[k+5])-1)<1e-7&&add[k+4]>0);
    assert.ok(add.slice(k+6,k+9).every(v=>v>=0&&v<=1));
    assert.equal(add[k+9],-5,'existing cloth material');
  }
  areas.push(area*.5);
}
const housing={};
vm.runInNewContext(load('onomichi_housing.js'),housing);
const properties=Array.from(housing.__JUN_HOUSING.catalog);
assert.equal(properties.length,7);
let scopes=0;
for(const property of [null,...properties,{id:'unknown'}])for(const mode of ['free','story',undefined])for(const preview of [false,true]){
  const expected=mode==='free'&&!preview&&(!property||property.id==='original');
  assert.equal(current.useSoftBedding(mode,property,preview),expected);
  scopes++;
}
assert.match(code,/useSoftBedding\(window\.__JUN_CORE\?\.mode,property,preview\)/);
assert.match(code,/home\?buildProperty\(home\):build\(softBedding\)/);
const b=current.duvetHeight,p=current.pillowHeight;
assert.ok(Math.max(b(-1.22,-.43),b(-1.06,-.43))-b(-1.699,-.43)>.04,'loft above soft edge');
assert.ok(p(-1.36,-1.329)-p(-1.22,-1.329)>.018,'head depression is geometric');
assert.ok(p(-1.22,-1.329)-p(-1.54,-1.329)>.05,'pillow rolls down to its sewn edge');
for(const name of Object.keys(ordinary).filter(k=>k!=='fixed')){
  assert.equal(hash(detailed[name]),hash(ordinary[name]),name+' mesh changed');
}
const first=detailed.fixed.findIndex((_,i)=>i%30===0&&add.slice(0,30).every((v,j)=>v===detailed.fixed[i+j]));
assert.ok(first>=0,'locate the actual inserted cloth mesh');
const replaced=ordinary.fixed.length-detailed.fixed.length+add.length;
assert.equal(replaced,132*30);
assert.equal(hash(detailed.fixed.slice(0,first)),hash(ordinary.fixed.slice(0,first)),'only cloth changes before bed');
assert.equal(hash(detailed.fixed.slice(first+add.length)),hash(ordinary.fixed.slice(first+replaced)),'only cloth changes after bed');
if(legacy){
  const oldOriginal=legacy.build();
  for(const name of Object.keys(ordinary))assert.equal(hash(ordinary[name]),hash(oldOriginal[name]),'legacy/story '+name);
  for(const property of properties.filter(p=>p.id!=='original')){
    const before=legacy.buildProperty(legacy.roomInfo(property)),after=current.buildProperty(current.roomInfo(property));
    for(const name of Object.keys(ordinary))assert.equal(hash(after[name]),hash(before[name]),property.id+' '+name);
  }
}
const old=ordinary.fixed.slice(first,first+replaced);
const unchangedSetup=code.match(/function renderer\([\s\S]+?furnish\(mesh\)/)?.[0]||'';
assert.equal((unchangedSetup.match(/gl\.drawArrays\(/g)||[]).length,1);
assert.doesNotMatch(unchangedSetup,/gl\.(?:createTexture|createFramebuffer)\(/);
function top(a,x,z) {
  let y=-Infinity;
  for(let i=0;i<a.length;i+=30){
    const ax=a[i],az=a[i+2],bx=a[i+10]-ax,bz=a[i+12]-az,cx=a[i+20]-ax,cz=a[i+22]-az;
    const px=x-ax,pz=z-az,d=bx*cz-bz*cx;
    if(Math.abs(d)<1e-10)continue;
    const u=(px*cz-pz*cx)/d,v=(bx*pz-bz*px)/d;
    if(u>=0&&v>=0&&u+v<=1)y=Math.max(y,a[i+1]+u*(a[i+11]-a[i+1])+v*(a[i+21]-a[i+1]));
  }
  return y;
}
const window={__JUN_CORE:{getSave:()=>({settings:{}})}};
for(const file of ['avatar_studio.js','onomichi_avatar.js'])vm.runInNewContext(load(file),{window});
const look=window.__JUN_AVATAR.DEFAULT_AVATAR;
const variants=[look,{...look,topStyle:'suit',hat:'crown'},{...look,topStyle:'knit',hairStyle:'long'},
  {...look,topStyle:'hoodie',hat:'beanie'},{...look,topStyle:'sukajan',hairStyle:'spiky'}];
let oldIntersections=0,newIntersections=0,testedPoseVertices=0;
for(const outfit of variants){
  const pose=[];
  window.__JUN_WALKER.drawPosed(pose,outfit,{x:-1.23,y:.337,z:-.67,yaw:0,scale:.85,time:0,action:'rest'});
  for(let i=0;i<pose.length;i+=10){
    const [x,y,z]=pose.slice(i,i+3);
    if(x< -1.71||x>-.75||z< -1.47||z>.29)continue;
    testedPoseVertices++;
    const before=top(old,x,z), after=top(add,x,z);
    if(y<before-.002)oldIntersections++;
    if(y<after-.002)newIntersections++;
    assert.ok(after<=y+.002||after<=before+.002,'cloth raised into an existing resting pose vertex');
  }
}
assert.ok(testedPoseVertices>2000);
console.log('APARTMENT_SOFT_BEDDING_OK',JSON.stringify({scopes,oldTriangles:replaced/30,newTriangles:add.length/30,
  fullFixedTriangles:[ordinary.fixed.length/30,detailed.fixed.length/30],minXZArea:Math.min(...areas),
  newDegenerates:0,testedRestOutfits:variants.length,testedPoseVertices,oldIntersections,newIntersections}));
