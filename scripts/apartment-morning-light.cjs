'use strict';
// No browser: exercise the production scope predicate and shader integration.
// APARTMENT_BEFORE_SOURCE optionally compares budgets to the exact old JS.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const src=fs.readFileSync(path.resolve(__dirname,'../src/onomichi_apartment.js'),'utf8');
const original=/window\.__JUN_APARTMENT\s*=\s*\{mount\};/;
assert.match(src,original);
const window={};
vm.runInNewContext(src.replace(original,'window.fixture={originalMorningFloor,vertex,fragment};'),{window});
const {originalMorningFloor:enabled,vertex,fragment}=window.fixture;

const properties=[null,{id:'original'},...['harbor-studio','market-flat','hill-duplex','cedar-townhouse',
  'channel-condo','island-house','unknown'].map(id=>({id}))];
let cases=0,positives=0;
for(const mode of ['free','story',undefined]) for(const property of properties)
for(const preview of [false,true])for(const outsideView of [false,true])for(const slot of [0,1,2,3,4,-1])
for(const weather of ['clear','cloudy','rain','drizzle','thunder','snow','fog',undefined]){
  const expected=mode==='free'&&(!property||property.id==='original')&&!preview&&!outsideView&&slot===0&&weather==='clear';
  assert.equal(enabled(mode,property,preview,outsideView,slot,weather),expected,
    JSON.stringify({mode,property,preview,outsideView,slot,weather}));
  cases++;positives+=Number(expected);
}
assert.equal(positives,2);
assert.match(fragment,/if\(uMorningFloor>\.5&&m==2\.&&n\.y>\.95&&pos\.y>-\.005&&pos\.y<\.022&&\s*abs\(pos\.x\)<1\.83&&abs\(pos\.z\)<1\.83\)/);
assert.match(src,/const morningFloor=originalMorningFloor\(mode,property,preview,state\.view,slot,wx\)/);
assert.match(src,/gl\.uniform1f\(uniforms\.uMorningFloor,morningFloor\?\(windowOpen\?2:1\):0\)/);
assert.match(src,/gfx\.frame\([^\n]+time,morningFloor\},buff\)/);
assert.match(src,/if\(!gl\)return null/);
const count=(code,pattern)=>Array.from(code.matchAll(pattern)).length;
const budget=code=>Object.fromEntries(Object.entries({
  drawCalls:/\bgl\.(?:drawArrays|drawElements)\(/g,
  textureOrFbo:/\bgl\.(?:createTexture|createFramebuffer|bindFramebuffer)\(/g,
  frameCallbacks:/\brequestAnimationFrame\(/g
}).map(([name,re])=>[name,count(code,re)]));
assert.deepEqual(budget(src),{drawCalls:1,textureOrFbo:0,frameCallbacks:1});
if(process.env.APARTMENT_BEFORE_SOURCE){
  const old=fs.readFileSync(process.env.APARTMENT_BEFORE_SOURCE,'utf8');
  assert.deepEqual(budget(src),budget(old));
  const extract=(code,a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)+a.length));
  for(const [a,b] of [
    ['  function build()','  const designs='],
    ['  function buildProperty(home)','  const vertex='],
    ['  const vertex=','  const fragment='],
    ['  const palettes=','  function renderer(canvas,home)'],
    ['    const usable=','    function draw(t)'],
    ['    function loop(mark)','  window.__JUN_APARTMENT']
  ]){
    assert.ok(old.includes(a)&&old.includes(b)&&src.includes(a)&&src.includes(b),a);
    assert.equal(extract(src,a,b),extract(old,a,b),a+' mesh/input/timing boundary changed');
  }
}
assert.ok(vertex.includes('attribute vec3 aPos,aNormal,aColor'));
console.log('APARTMENT_MORNING_LIGHT_STATIC_OK',JSON.stringify({cases,positives,budget:budget(src)}));
