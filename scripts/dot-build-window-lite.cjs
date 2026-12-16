'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto'),{gzipSync}=require('node:zlib');
const [rootArg,outArg,abcArg]=process.argv.slice(2);
if(!rootArg||!outArg||!abcArg)throw Error('Usage: node build-window-lite.cjs /lab-worktree /empty-output /original-lab-variants');
const root=path.resolve(rootArg),out=path.resolve(outArg),existing=path.resolve(abcArg);
const base='cbac5fea7ce8e2353333f8eb7aca837a03004b6f', shaA='ee875f2aa5506dd4acbcb1c7f078cbf94b532638',shaC='674e1b31bf1d2d7e5cfd60394722e8ce8a377187';
const git=(...a)=>execFileSync('git',['-C',root,...a],{maxBuffer:64*1024*1024});
const app='src/onomichi_apartment.js',old=git('show',base+':'+app).toString(),code=fs.readFileSync(path.join(root,app),'utf8');
assert.equal(git('rev-parse','HEAD').toString().trim(),base);
assert.equal(git('diff','--name-only','HEAD').toString().trim(),app);
git('diff','--check');
const part=(txt,a,b)=>{const i=txt.indexOf(a),j=txt.indexOf(b,i+a.length);assert.ok(i>=0&&j>i);return txt.slice(i,j)};
for(const [a,b] of [['  function build(', '  const designs='],['  function buildProperty(home)', '  const fragment='],
  ['    function loop(mark)','  window.__JUN_APARTMENT'],['  function originalMorningFloor(', '  function mount(']]){
  if(a.includes('originalMorningFloor')){
    const i=code.indexOf('  function morningFloorBeamStrength(');assert.ok(i>0);
    assert.equal(code.slice(code.indexOf(a),i),part(old,a,b));
  }else assert.equal(part(code,a,b),part(old,a,b));
}
const cats={
  draw:/gl\.(?:drawArrays|drawElements)\(/g,uniform:/gl\.uniform\w+\(/g,upload:/gl\.(?:bufferData|bufferSubData)\(/g,
  texFbo:/gl\.(?:createTexture|createFramebuffer|bindFramebuffer)\(/g,raf:/requestAnimationFrame\(/g
};
const count=txt=>Object.fromEntries(Object.entries(cats).map(([k,re])=>[k,[...txt.matchAll(re)].length]));
assert.deepEqual(count(code),count(old),'geometry and per-frame call sites unchanged');
const expose=(source,extra='')=>{
  const window={},hook='window.__JUN_APARTMENT={mount};';assert.ok(source.includes(hook));
  vm.runInNewContext(source.replace(hook,`window.test={vertex,fragment,originalMorningFloor${extra}};`),{window});
  return window.test;
};
const A=expose(old),E=expose(code,',morningFloorBeamStrength');
assert.equal(E.vertex,A.vertex);
assert.equal(E.fragment,A.fragment.replace('uniform float uModern,uMorningFloor;',
  'uniform float uModern;\n    uniform vec2 uMorningFloor; // Beam strength, sash open (0 or 1).')
  .replace('max(rails,step(1.5,uMorningFloor))','max(rails,uMorningFloor.y)')
  .replace('if(uMorningFloor>.5&&m==2.','if(uMorningFloor.x>0.&&m==2.')
  .replace('floorBeam+=throughMorningWindow(pos)*daylight*.49;',
    'floorBeam+=throughMorningWindow(pos)*daylight*uMorningFloor.x;'));
assert.match(code,/gl\.uniform2f\(uniforms\.uMorningFloor,morningFloor,windowOpen\?1:0\)/);
assert.match(code,/const chill=useFast\.matches \|\| s\.settings\?\.flashLevel==='mild';\n\s*const morningFloor=morningFloorBeamStrength\(mode,property,preview,state\.view,slot,wx,chill\);/);
const cases={boosted:0,reducedBaseline:0,off:0};
for(const mode of ['free','story',undefined])for(const property of [null,{id:'original'},{id:'harbor-studio'},{id:'unknown'}])
for(const preview of [false,true])for(const outside of [false,true])for(const slot of [0,1,2,3,4])
for(const weatherKey of ['clear','rain','cloudy',null])for(const reduced of [false,true]){
  const args=[mode,property,preview,outside,slot,weatherKey];
  const eligible=A.originalMorningFloor(...args), enhanced=E.morningFloorBeamStrength(...args,reduced);
  assert.equal(enhanced,eligible?(reduced?.49:.62):0);
  cases[!eligible?'off':reduced?'reducedBaseline':'boosted']++;
}
const summarize=b=>({blob:createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),
  sha256:createHash('sha256').update(b).digest('hex'),size:b.length,gzip:gzipSync(b).length});
fs.mkdirSync(out,{recursive:true});assert.equal(fs.readdirSync(out).length,0,'Empty output directory required');
const stock=git('show',base+':index.html'),Chtml=fs.readFileSync(path.join(existing,'C.html'));
assert.equal(summarize(stock).blob,shaA);assert.equal(summarize(Chtml).blob,shaC);
fs.writeFileSync(path.join(out,'A.html'),stock);fs.writeFileSync(path.join(out,'C.html'),Chtml);
fs.writeFileSync(path.join(out,'A-shader.json'),JSON.stringify(A));
fs.copyFileSync(path.join(existing,'C-shader.json'),path.join(out,'C-shader.json'));
fs.writeFileSync(path.join(out,'E-shader.json'),JSON.stringify(E));
const build=fs.mkdtempSync(path.join(out,'.build-'));
try{
  fs.cpSync(path.join(root,'src'),path.join(build,'src'),{recursive:true});
  fs.mkdirSync(path.join(build,'scripts'));
  fs.copyFileSync(path.join(root,'scripts/verify.js'),path.join(build,'scripts/verify.js'));
  const run=(...a)=>execFileSync(process.execPath,a,{cwd:build}).toString();
  run('--check',app);
  const logs=[run('src/build.js'),run('scripts/verify.js')];
  assert.ok(logs[0].includes('BUILD_OK')&&logs[1].includes('VERIFY_OK'));
  fs.writeFileSync(path.join(out,'E-checks.txt'),logs.join('\n'));
  const Ehtml=fs.readFileSync(path.join(build,'index.html'));fs.writeFileSync(path.join(out,'E.html'),Ehtml);
  const complete={base,variants:[
    {variant:'A',effects:'published exact',...summarize(stock)},
    {variant:'C',effects:'previous beam plus tabletop reflection',...summarize(Chtml)},
    {variant:'E',effects:'beam only; same floor shape, no reflection',...summarize(Ehtml)}
  ],structural:count(code),scopeCases:cases,browser:'not started'};
  fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(complete,null,2)+'\n');
  console.log('APARTMENT_WINDOW_LITE_STATIC_OK',JSON.stringify(complete));
}finally{fs.rmSync(build,{recursive:true,force:true});}
