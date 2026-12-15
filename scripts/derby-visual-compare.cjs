// Local offline visual comparison; the baseline commit must be available in Git.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const reference=process.argv[2]||'e4fdde4f47b29499008793f2a33ce8889807ec06';
if(!/^[a-f0-9]{7,40}$/.test(reference))throw Error('reference must be a commit SHA');
const baseline=execFileSync('git',['show',reference+':src/engine_3d.js'],{cwd:root,encoding:'utf8'});
const out=process.env.DERBY_SHOTS;
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch();try{
const page=await b.newPage({offline:true,viewport:{width:1250,height:920}});
const errs=[];page.on('pageerror',e=>errs.push(e.message));
await page.addScriptTag({content:baseline.replace('window.__JUN_3D = {','window.__derbyRef = {')});
await page.addScriptTag({path:path.join(root,'src/engine_3d.js')});
const cases=await page.evaluate(()=>{
const rs=[];
const t=performance.now;
performance.now=()=>2324.25;
const random=Math.random;
let randomCalls=0; Math.random=()=>{randomCalls++;return random()};
function create(w,h,eng,stub=false) {
 const canvas=document.createElement('canvas');canvas.style='position:fixed;left:0;top:0;width:'+w+'px;height:'+h+'px;';
 document.body.append(canvas);
 if(stub){
  const saved=canvas.getContext.bind(canvas);
  canvas.getContext=(kind,...rest)=>{
   if(!/webgl/.test(kind))return saved(kind,...rest);
   const gl=saved(kind,...rest);
   if(gl){
    const get=gl.getProgramParameter.bind(gl);
    let failed=false;
    gl.getProgramParameter=(p,k)=>{
     if(!failed&&k===gl.LINK_STATUS){failed=true;return false}
     return get(p,k);
    };
   }
   return gl;
  };
 }
 const renderer=eng.createHorse3DRenderer(canvas);
 return [canvas,renderer];
}
const configs=[[0,'auto',false],[.25,'auto',true],[2,'closeup',true],[21,'auto',true],[38,'aerial',true],[89,'auto',true],[135,'closeup',true],[176,'auto',true],[199,'auto',true],[202,'closeup',true]];
for(const width of [342,720]){
 const height=width===342?226:350;
 const [a,ra]=create(width,height,__derbyRef), [b,rb]=create(width,height,__JUN_3D);
 const imgs=[new Uint8Array(width*height*4),new Uint8Array(width*height*4)];
 const ga=a.getContext('webgl'),gb=b.getContext('webgl');
 for(let i=0;i<6;i++)for(let p=0;p<=210;p+=.375){
  const x=ra.sampleHorseOval(p,i,.23), y=rb.sampleHorseOval(p,i,.23);
  if(JSON.stringify(x)!==JSON.stringify(y))throw Error('course sample changed at '+i+' : '+p);
 }
 let k=0;
 for(const [pos,camMode,racing] of configs){
 const horses=Array.from({length:6},(_,i)=>({pos:pos?(pos-[.3,.1,.18,0,.26,.42][i]):0,phase:i*.73+pos*.151,curSpeed:2.8,laneOffset:pos>150?i*.11:0,
   gate:i+1,skillActive:i===4&&pos>150,yajiBoost:i===0&&pos>150?.2:0}));
 const snapshot=JSON.stringify(horses);
 // Move between camera modes without reconstructing the renderer.
 for(let f=0;f<24;f++){
  const opts={camMode,gateOpen:pos>1?1:pos*2,goalFlash:pos===199?.8:0};
  ra.render(horses,[0,3],racing,opts);
  rb.render(horses,[0,3],racing,opts);
 }
 const glError=gb.getError();
 if(glError)throw Error('WebGLError '+glError+' @'+pos);
 if(snapshot!==JSON.stringify(horses))throw Error('renderer changed simulation data');
 ga.readPixels(0,0,width,height,ga.RGBA,ga.UNSIGNED_BYTE,imgs[0]);
 gb.readPixels(0,0,width,height,gb.RGBA,gb.UNSIGNED_BYTE,imgs[1]);
 let sum=0, changed=0, worst=0;
 for(let i=0;i<imgs[0].length;i+=4) {
  let max=0;
  for(let c=0;c<3;c++){const d=Math.abs(imgs[0][i+c]-imgs[1][i+c]);max=Math.max(max,d);sum+=d}
  if(max>=15)changed++;
  worst=Math.max(worst,max);
 }
 const result={width,pos,camMode,mean:sum/(width*height*3),frac15:changed/(width*height),worst};
 if(pos===2||pos===199)result.shot=b.toDataURL().split(',')[1];
 rs.push(result);
 k++;
 }
 ra.destroy();rb.destroy();a.remove();b.remove();
}
const [f,rf]=create(342,226,__JUN_3D,true),gf=f.getContext('webgl');
rf.render([{pos:0,gate:1,curSpeed:0,phase:0}],[0],false);
const px=new Uint8Array(4);gf.readPixels(60,80,1,1,gf.RGBA,gf.UNSIGNED_BYTE,px);
const fallback={glError:gf.getError(),alpha:px[3]};
rf.destroy();f.remove();
const rr=__JUN_3D.createHorse3DRenderer({getContext:()=>null});
rr.render([],[],false);rr.destroy();
const noGL=Number.isFinite(rr.sampleHorseOval(200,1).x);
Math.random=random;performance.now=t;
return {rs,fallback,noGL,randomCalls};
});
assert.deepEqual(errs,[]);
assert.deepEqual(cases.fallback,{glError:0,alpha:255});
assert.equal(cases.noGL,true);
assert.equal(cases.randomCalls,0);
for(const {shot,...r} of cases.rs){
 console.log(r);
 assert.ok(r.mean<1.25,'mean color delta '+JSON.stringify(r));
 assert.ok(r.frac15<.005,'visible pixel regression '+JSON.stringify(r));
 if(shot&&out)fs.writeFileSync(out+'/reg-'+r.width+'-'+r.pos+'.png',Buffer.from(shot,'base64'));
}
console.log('DERBY_VISUAL_REGRESSION_OK',cases.rs.length,'scenes; shader fallback + no GL + RNG invariant');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
