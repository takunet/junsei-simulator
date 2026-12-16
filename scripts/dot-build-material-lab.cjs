'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(process.argv[2]||'../junsei-room-material-lab');
const out=path.resolve(process.argv[3]||'variants');
const base='cbac5fea7ce8e2353333f8eb7aca837a03004b6f', baseBlob='ee875f2aa5506dd4acbcb1c7f078cbf94b532638';
const git=(...args)=>execFileSync('git',['-C',root,...args],{maxBuffer:64*1024*1024});
const app='src/onomichi_apartment.js', old=git('show',base+':'+app).toString('utf8');
const patch=fs.readFileSync(path.join(root,app),'utf8');
assert.equal(git('rev-parse','HEAD').toString().trim(),base);
assert.equal((patch.match(/const apartmentMaterialLab=0;/g)||[]).length,1);
assert.equal(git('diff','--name-only','HEAD').toString().trim(),app,'only apartment prototype may be modified');
const rules={draw:/gl\.(?:drawArrays|drawElements)\(/g,textureFbo:/gl\.(?:createTexture|createFramebuffer|bindFramebuffer)\(/g,
  raf:/requestAnimationFrame\(/g};
const structural=code=>Object.fromEntries(Object.entries(rules).map(([k,re])=>[k,[...code.matchAll(re)].length]));
assert.deepEqual(structural(patch),structural(old));
function part(code,a,b){
  const i=code.indexOf(a),j=code.indexOf(b,i+a.length);
  assert.ok(i>=0&&j>i);return code.slice(i,j);
}
for(const [a,b] of [['  function build(', '  const designs='],['  function buildProperty(home)', '  const vertex='],
  ['    function loop(mark)','  window.__JUN_APARTMENT']])
  assert.equal(part(patch,a,b),part(old,a,b),'geometry, vertex, lifetime or snapshot changed');
const exportLab=code=>{
  const window={}; const end='window.__JUN_APARTMENT={mount};';assert.ok(code.includes(end));
  const extras=code.includes('function allowApartmentMaterialLab')?',allowApartmentMaterialLab':'';
  vm.runInNewContext(code.replace(end,'window.shaders={vertex,fragment'+extras+'};'),{window});
  return window.shaders;
};
const room=exportLab(patch);
assert.equal(room.vertex,exportLab(old).vertex,'exact vertex shader');
let cases=0, positive=0;
for(const mode of ['free','story',undefined])for(const property of [null,{id:'original'},{id:'harbor-studio'},{id:'unknown'}])
for(const preview of [false,true])for(const outside of [false,true])for(const mild of [false,true]){
  const allowed=mode==='free'&&(!property||property.id==='original')&&!preview&&!outside&&!mild;
  assert.equal(room.allowApartmentMaterialLab(mode,property,preview,outside,mild),allowed);cases++;positive+=Number(allowed);
}
assert.equal(positive,2);
assert.match(patch,/labLight=apartmentMaterialLab!==0&&allowApartmentMaterialLab\(mode,property,preview,state\.view,chill\)/);
assert.match(patch,/if\(apartmentMaterialLab&&lastLabLight!==labLight\)/);
const summarize=b=>({blob:createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),
  sha256:createHash('sha256').update(b).digest('hex'),size:b.length});
fs.mkdirSync(out,{recursive:true});
assert.equal(fs.readdirSync(out).length,0,'Output must be empty');
const stock=git('show',base+':index.html');assert.equal(summarize(stock).blob,baseBlob);
fs.writeFileSync(path.join(out,'A.html'),stock);
fs.writeFileSync(path.join(out,'A-shader.json'),JSON.stringify(exportLab(old)));
const rows=[{variant:'A',effects:'published exact',...summarize(stock)}];
for(const [tag,mask,effects] of [['B',1,'wood material only'],['C',2,'window incident light + reflection only'],['D',3,'both']]){
  const temp=fs.mkdtempSync(path.join(out,'.build-'));
  try{
    fs.cpSync(path.join(root,'src'),path.join(temp,'src'),{recursive:true});
    fs.mkdirSync(path.join(temp,'scripts'));
    fs.copyFileSync(path.join(root,'scripts/verify.js'),path.join(temp,'scripts/verify.js'));
    const code=patch.replace('const apartmentMaterialLab=0;','const apartmentMaterialLab='+mask+';');
    fs.writeFileSync(path.join(temp,app),code);
    const shaders=exportLab(code);
    assert.match(shaders.fragment,new RegExp('#define LAB_WOOD '+(mask&1)+'\n'));
    assert.match(shaders.fragment,new RegExp('#define LAB_WINDOW '+((mask>>1)&1)+'\n'));
    fs.writeFileSync(path.join(out,tag+'-shader.json'),JSON.stringify(shaders));
    execFileSync(process.execPath,['--check',app],{cwd:temp});
    const logs=['src/build.js','scripts/verify.js'].map(p=>execFileSync(process.execPath,[p],{cwd:temp}).toString());
    assert.ok(logs[0].includes('BUILD_OK')&&logs[1].includes('VERIFY_OK'));
    fs.writeFileSync(path.join(out,tag+'-checks.txt'),logs.join('\n'));
    const built=fs.readFileSync(path.join(temp,'index.html'));
    fs.writeFileSync(path.join(out,tag+'.html'),built);
    rows.push({variant:tag,effects,...summarize(built)});
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
const report={base,scopeCases:cases,scopePositives:positive,structural:structural(patch),variants:rows,
  browser:'not started',publish:false};
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(report,null,2)+'\n');
console.log('APARTMENT_MATERIAL_LAB_STATIC_OK',JSON.stringify(report));
