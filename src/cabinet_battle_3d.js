/* Original meshes, independent visual-only duel. No input from outcome or RNG. */
((g)=>{
'use strict';
const P=Math.PI;
const styles={
 normal:{title:'通常演出',sub:'正面からいくぞ！',rgb:[.36,.83,1],hint:'正面から切り返す'},
 red:{title:'赤演出',sub:'そこだ、踏み込め！',rgb:[1,.24,.18],hint:'敵の踏み込みを横へかわす'},
 gold:{title:'金演出',sub:'今だ、道を切り開け！',rgb:[1,.79,.28],hint:'援護の光を背に大きく回り込む'},
};
const clamp=(a,l=0,h=1)=>Math.min(h,Math.max(l,a));
const ease=(a,b,k)=>{k=clamp((k-a)/(b-a));return k*k*(3-2*k);};
const wave=(a,b,c,k)=>ease(a,b,k)*(1-ease(b,c,k));
const lerp=(a,b,k)=>a+(b-a)*k;
function act(tier,p){
 tier=Object.hasOwn(styles,tier)?tier:'normal';p=clamp(Number.isFinite(p)?p:0);
 // The end is a neutral unresolved clash for ALL variants.
 const lead=ease(.06,.34,p), recoil=wave(.28,.52,.71,p), arc=wave(.46,.72,.94,p), hold=ease(.77,.96,p);
 const lunge=ease(.45,.79,p);
 let h=[lerp(-1.38,-.87,lead)+.39*lunge, .06*arc, -.17+.1*lead];
 let e=[lerp(1.35,.94,lead)-.43*lunge, .05*recoil, -.19+.05*lead];
 let ha=.62+recoil*.39,ea=-.67+recoil*.27,hr=-.075+arc*.31,er=.065-arc*.23;
 let pan=0,cam=6.48+.28*lead-.53*hold,field=0;
 if(tier==='red'){
   h[0]-=.42*recoil;h[1]-=.28*recoil;h[2]+=.65*recoil;
   e[0]-=.63*recoil;e[2]-=.16*recoil;hr+=.58*recoil;er-=.37*recoil;
   pan=-.48*recoil+.17*arc;cam-=.49*recoil;field=recoil;
 }else if(tier==='gold'){
   h[0]-=.42*arc;h[1]+=.42*arc;h[2]+=.83*arc;hr-=.76*arc;
   e[0]+=.28*arc;ea-=.54*arc;er+=.53*arc;
   pan=.58*arc-.31*hold;cam-=.35*arc;field=arc;
 }
 return {tier,p,h,e,ha,ea,hr,er,cam,pan,arc,recoil,field,hold,phase:p<.28?'構え':p<.72?'攻防':'決めの一撃'};
}
function engine(canvas,data){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,preserveDrawingBuffer:true});
 if(!gl)return null;
 const compile=(type,src)=>{let x=gl.createShader(type);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;};
 const prog=gl.createProgram();
 gl.attachShader(prog,compile(gl.VERTEX_SHADER,`
 attribute vec3 pos,nrm;
 uniform vec3 at,sz;
 uniform vec2 rot;
 uniform float zoom,camyaw,aspect; uniform mediump float ink;
 varying vec3 n;
 varying float depth;
 vec3 ry(vec3 v,float a){return vec3(cos(a)*v.x+sin(a)*v.z,v.y,-sin(a)*v.x+cos(a)*v.z);}
 vec3 rz(vec3 v,float a){return vec3(cos(a)*v.x-sin(a)*v.y,sin(a)*v.x+cos(a)*v.y,v.z);}
 void main(){
   vec3 w=rz(ry((pos+nrm*ink*.013)*sz,rot.x),rot.y)+at;
   n=rz(ry(nrm,rot.x),rot.y);
   vec3 v=ry(w-vec3(0.,-.45,0.),camyaw);v.y+=.125*v.z;
   float z=zoom-v.z;depth=z;
   gl_Position=vec4(v.x*2.5/aspect,v.y*2.5,z*.92-.55,z);
 }`));
 gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying vec3 n;
 varying float depth;
 uniform vec3 s0,s1,s2,s3,bloom;
 uniform float ink;
 void main(){
  if(ink>.5){gl_FragColor=vec4(.045,.039,.107,1.);return;}
  vec3 f=normalize(n);float d=dot(f,normalize(vec3(-.45,.72,.59)))*.57+.32;
  vec3 c=d<.09?s0:d<.39?s1:d<.69?s2:s3;
  c+=bloom*.16*(1.-smoothstep(.1,.59,abs(f.z)));
  c=mix(c,vec3(.21,.29,.36),smoothstep(7.,14.,depth)*.65);
  gl_FragColor=vec4(c,1.);
 }`));
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 const a=['pos','nrm'].map(k=>gl.getAttribLocation(prog,k));
 const u=Object.fromEntries(['at','sz','rot','zoom','camyaw','aspect','ink','s0','s1','s2','s3','bloom'].map(k=>[k,gl.getUniformLocation(prog,k)]));
 const F=s=>new Float32Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
 const colors=ss=>ss.map(x=>[0,2,4].map(i=>parseInt(x.slice(i,i+2),16)/255));
 function bundle(v,n,c,outline){
  const b=gl.createBuffer(),arr=new Float32Array(v.length*2);
  for(let i=0;i<v.length;i+=3){arr.set(v.subarray(i,i+3),i*2);arr.set(n.subarray(i,i+3),i*2+3);}
  gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);
  return {b,count:v.length/3,c,outline};
 }
 const enemy={
   'Night blue hair':['5c597c','a7abca','e2e6f3','fff4e8'], 'Cobalt top hair':['76698d','b9b7d4','e9ebf3','fff6e0'],
   'Azure hair edges':['757ca4','b1bbe2','e4effc','fffff0'], 'White braided cord':['1d083f','471b68','763083','b94e9c'],
   'Ultramarine jacket':['20073e','361e67','6242a2','a47bd9'], 'Scarlet collar':['38114d','6c2a88','a34aaf','e984d0'],
   'Dermis warm':['955b6e','cc8890','ffc8c1','ffded5'], 'Iris apricot':['432a56','6e4394','b478da','f5b9f2'], 'Brass planes':['44314d','736683','ac9fac','f5d8e9'],
   'Warm lacquered timber':['22173a','524263','8f7797','d9bcd3']
 };
 const outlines=/^(Continuous|Single connected|Ear outer|Nape|Cobalt hair cap|Pointed surface|Three woven|Knot tail|Closed solid)/;
 const props=/mallet|Inlaid brass/i;
 const meshMap=(rival,part)=>{
  const groups=new Map();
  for(const m of data.meshes){
   if(props.test(m.n)!==part)continue;
   if(rival&&/Cord knot|Knot tail|Three woven/.test(m.n))continue;
   const key=m.m+Number(outlines.test(m.n));
   const b=groups.get(key)||{v:[],n:[],shade:m.m,ink:outlines.test(m.n)};
   let v=F(m.v),n=F(m.k);
   if(rival){
    for(let i=0;i<v.length;i+=3){
     if(/hair lock|highlight ridge|hair cap/i.test(m.n)){
      const y=clamp((v[i+1]-.32)/.63);v[i]*=.82;v[i]+=.33*y;v[i+1]+=.215*y*y;v[i+2]-=.22*y;
     }else if(/jacket|shoulder|lapel/i.test(m.n)){v[i]*=1.20;v[i+1]*=1.04;}
     else if(/Thick angular brow|Upper lid/i.test(m.n)){v[i]*=.92;v[i+1]=v[i+1]*1.08-.026+.26*(Math.abs(v[i])-.29);}
     else if(/Grin|Lip lower|teeth/i.test(m.n)){v[i]*=.86;v[i+1]=-.27+(v[i+1]+.27)*.38;}
     else if(!part){v[i]*=.92;v[i+1]*=1.087;}
    }
   }
   b.v.push(v);b.n.push(n);groups.set(key,b);
  }
  const cat=parts=>{const out=new Float32Array(parts.reduce((n,v)=>n+v.length,0));let at=0;for(const v of parts){out.set(v,at);at+=v.length;}return out;};
  return [...groups.values()].map(b=>bundle(cat(b.v),cat(b.n),colors((rival&&enemy[b.shade])||data.swatches[b.shade]),b.ink));
 };
 const models=[{body:meshMap(false,false),tool:meshMap(false,true)},{body:meshMap(true,false),tool:meshMap(true,true)}];
 function prim(pnts,sides,ss){
   let v=[],n=[];
   for(const f of sides){const A=pnts[f[0]],B=pnts[f[1]],C=pnts[f[2]];
    const x=B.map((q,i)=>q-A[i]),y=C.map((q,i)=>q-A[i]);
    const d=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
    const r=Math.hypot(...d)||1;
    for(let i=1;i<f.length-1;i++) for(const k of [f[0],f[i],f[i+1]]){v.push(...pnts[k]);n.push(...d.map(q=>q/r));}
   }
   return bundle(Float32Array.from(v),Float32Array.from(n),colors(ss),false);
 }
 const cube=(c)=>prim([[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]],[[0,1,2,3],[1,5,6,2],[5,4,7,6],[4,0,3,7],[3,2,6,7],[4,5,1,0]],c);
 const rock=prim([[0,1,0],[-1,0,0],[0,0,1],[1,0,0],[0,0,-1],[0,-1,0]],[[0,2,1],[0,3,2],[0,4,3],[0,1,4],[5,1,2],[5,2,3],[5,3,4],[5,4,1]],['392d31','795344','c68a56','ffe6a6']);
 const sceneries=[
  cube(['1d2740','2b3a56','476079','677f94']),cube(['232339','44374f','7c4e61','bb7d83']),
  cube(['332a3c','624252','a97978','f5ce9c']),cube(['234058','35596b','5a8793','80aeb1']),
  cube(['673a26','ab5a27','e99a3b','ffdd81']),cube(['66636e','a99b8f','ead9b8','fff2d0'])
 ];
 function bevel(ss,levels){
  const v=[],faces=[],steps=10;
  for(const [y,r] of levels)for(let i=0;i<steps;i++){const a=i*P*2/steps;v.push([r*Math.cos(a),y,r*Math.sin(a)]);}
  for(let j=0;j<levels.length-1;j++)for(let i=0;i<steps;i++){const x=j*steps+i,k=j*steps+(i+1)%steps;faces.push([x,x+steps,k+steps,k]);}
  faces.push(Array.from({length:steps},(_,i)=>i));faces.push(Array.from({length:steps},(_,i)=>v.length-1-i));return prim(v,faces,ss);
 }
 const profile=[[-1,.60],[-.78,.91],[-.35,1],[.50,.93],[.84,.77],[1,.51]];
 const limbs=[['0f1d42','274b8c','427ac5','66a7ed'],['2c1648','4c2473','8448a5','ba75d2']].map(q=>bevel(q,profile));
 const gloves=bevel(['683a37','a65b59','e69174','ffbd94'],[[-1,.42],[-.8,.8],[-.3,1],[.42,.91],[.8,.70],[1,.38]]);
 const boot=bevel(['100f24','1e1e37','353450','665069'],[[-1,.77],[-.65,1],[.6,.94],[1,.70]]);const shadow=cube(['151c34','182239','243148','30384c']);
 let alive=true;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();alive=false;});
 function drawOne(bundle,p,s,r,ink=0){
  gl.bindBuffer(gl.ARRAY_BUFFER,bundle.b);
  gl.vertexAttribPointer(a[0],3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(a[1],3,gl.FLOAT,false,24,12);
  gl.uniform3fv(u.at,p);gl.uniform3fv(u.sz,s);gl.uniform2fv(u.rot,r);gl.uniform1f(u.ink,ink);
  for(let i=0;i<4;i++)gl.uniform3fv(u['s'+i],bundle.c[i]);
  gl.drawArrays(gl.TRIANGLES,0,bundle.count);
 }
 function fighter(which,pos,yaw,roll,f){
  const ch=models[which], scale=which?.79:.775;
  const feet=which?1:-1;
  const pulse=f.arc*(which?.49:1.1)+f.field*(which?-.38:.45);
  const joint=(dy,dx,z)=>[pos[0]+dx,pos[1]+dy,pos[2]+z];
  drawOne(shadow,[pos[0],-2.26,pos[2]],[.67,.022,.39],[0,0]);
  for(const side of [-1,1]){
   const w=(.15+.024*f.hold)*side,swing=(side*feet)*(.18+f.arc*.45);
   drawOne(limbs[which],joint(-1.59,w+swing*.22, .01-side*.07),[.135,.40,.145],[yaw,side*.13+.36*swing]);
   drawOne(boot,joint(-2.12,w+swing*.53,.13-side*.08),[.16,.09,.23],[yaw,0]);
   drawOne(limbs[which],joint(-.86,.56*side+.15*pulse,.14),[.12,.35,.145],[yaw,side*.52+pulse*.67]);
   drawOne(limbs[which],joint(-.962,.634*side+.235*pulse,.196+f.arc*.18),[.129,.074,.151],[yaw,side*.31+pulse*.44]);
   drawOne(gloves,joint(-1.065,.644*side+.25*pulse,.26+f.arc*.13),[.105,.115,.107],[yaw,side*.31+pulse*.44]);
   drawOne(gloves,joint(-1.045,.644*side+.25*pulse+.081*side,.31+f.arc*.13),[.053,.078,.054],[yaw,side*.48+pulse*.44]);
  }
  gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);
  for(const x of ch.body)if(x.outline)drawOne(x,pos,[scale,scale,scale],[yaw,roll],1);
  gl.disable(gl.CULL_FACE);
  for(const x of ch.body)drawOne(x,pos,[scale,scale,scale],[yaw,roll]);
  const hand=which? .23:-.26, tpos=joint(.14+f.arc*.28,hand+(which?-.48:.46)*f.arc,.28-.1*f.field);
  const toolYaw=yaw+(which?2.22:0);
  for(const x of ch.tool)drawOne(x,tpos,[scale*.63,scale*.63,scale*.63],[toolYaw,roll+feet*(.06+f.arc*1.43)]);
 }
 const S=(i)=>Math.sin(i*1.739+.477);
 return {valid:()=>alive,draw(tier,p){
  if(!alive||gl.isContextLost())return false;
  const q=act(tier,p),color=styles[q.tier].rgb;
  gl.viewport(0,0,canvas.width,canvas.height);
  const sky=q.tier==='gold'?[.45,.40,.42]:q.tier==='red'?[.35,.28,.36]:[.31,.52,.65];
  gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.enableVertexAttribArray(a[0]);gl.enableVertexAttribArray(a[1]);
  gl.uniform1f(u.zoom,q.cam);gl.uniform1f(u.camyaw,q.pan);gl.uniform1f(u.aspect,canvas.width/canvas.height);gl.uniform3fv(u.bloom,color);
  drawOne(sceneries[0],[0,-2.35,-4],[9,.08,10],[0,0]);
  for(let i=0;i<8;i++){
   const x=i*1.16-4.05;
   drawOne(sceneries[(i+1)%4],[x,-.9+(i%2)*.2,-4.25+S(i)*.53],[.53,1.2+(i%3)*.42,.66],[.08*S(i),0]);
   drawOne(sceneries[3],[x,-2.25,-2.86],[.56,.025,3.7],[0,0]);
   drawOne(sceneries[5],[x,-2.24,-1.7],[.026,.025,4],[0,0]);
  }
  for(let i=0;i<2;i++)drawOne(sceneries[0],[(i?1:-1)*3.1,-.66,-2.4],[.13,1.72,.23],[0,0]);
  drawOne(sceneries[0],[0,1,-2.45],[3.3,.12,.25],[0,0]);
  if(q.tier==='gold'&&q.field>.045){
   for(let i=0;i<4;i++)drawOne(sceneries[4],[i*.44-1.10,-2.1+q.field*.83,-1.31+i*.071],[.025,.8*q.field,.033],[0,i*.37-.55]);
  }
  fighter(1,q.e,q.ea,q.er,q);fighter(0,q.h,q.ha,q.hr,q);
  const flux=Math.max(q.recoil*.67,q.arc,q.hold*.5);
  if(flux>.06)for(let i=0;i<(q.tier==='gold'?23:q.tier==='red'?14:9);i++){
   const n=wave(.34,.75,.999,q.p), amp=q.tier==='gold'?1.37:.97;
   const sc=.014+Math.abs(S(i))*(.04+.026*flux);
   drawOne(rock,[S(i+9)*amp*flux,-1.56+Math.abs(S(i+11))*amp*flux+.43*n,S(i+4)*1.13+.08],[sc,sc*.85,sc],[i*.31+q.p*4,S(i+7)+q.p*6]);
  }
  return !gl.isContextLost();
 }};
}

let canvas=null, view=null, pending=false, disabled=false, last=null;
function init(){
 if(pending || disabled || !g.DecompressionStream)return;
 pending=true;
 (async()=>{
  try{
   const bytes=Uint8Array.from(atob('{{JUN_DUEL_MESH}}'),c=>c.charCodeAt(0));
   const data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).json();
   canvas=document.createElement('canvas');
   canvas.width=384;canvas.height=224;
   view=engine(canvas,data);
   if(!view)disabled=true;
  }catch(_){disabled=true;canvas=null;}
 })();
}
function paint(c,x,y,w,h,tier,progress){
 if(document.visibilityState==='hidden'||!Object.hasOwn(styles,tier))return false;
 if(view&&!view.valid()){view=null;disabled=true;return false;}
 if(!view){init();return false;}
 const width=Math.min(520,Math.round(w*1.65)),height=Math.min(580,Math.round(h*1.65));
 if(width<1||height<1)return false;
 const quantized=Math.max(0,Math.min(80,Math.floor(progress*80)));
 if(!last||tier!==last.tier||quantized!==last.quantized||width!==last.width||height!==last.height){
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
  try{if(!view.draw(tier,quantized/80))return false;}catch(_){disabled=true;view=null;return false;}
  last={tier,quantized,width,height};
 }
 c.drawImage(canvas,x,y,w,h);
 return true;
}
g.__JUN_PACHI_DUEL=Object.freeze({paint});
})(globalThis);
