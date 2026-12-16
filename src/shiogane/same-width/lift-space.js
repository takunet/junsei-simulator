((root)=>{
'use strict';
// Pure clearance witness for floor-rise. Does not register, reposition, push,
// or pay any piece. Only the real board's accepted hand-off may do so.
const point=p=>p&&[p.x,p.y,p.z,p.radius,p.height].every(Number.isFinite)&&p.radius>0&&p.height>0;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function distSq(x,z,a,b){
  const dx=b.x-a.x,dz=b.z-a.z,q=dx*dx+dz*dz;
  const t=q===0?0:clamp(((x-a.x)*dx+(z-a.z)*dz)/q,0,1);
  return (x-a.x-t*dx)**2+(z-a.z-t*dz)**2;
}
function checkSpace({snapshot,from,to,shutter,operation='lift',excludeTowerId}={}){
  if(!snapshot?.geometry||!snapshot?.mechanism||!point(from)||!point(to)||
    !['lift','travel','receive'].includes(operation)||!Number.isFinite(shutter)||shutter<0||shutter>1)
    return Object.freeze({ok:false,reason:'invalid-clearance-witness'});
  if(operation==='lift'&&shutter!==1)return Object.freeze({ok:false,reason:'cover-not-open'});
  if(operation!=='lift'&&shutter!==0)return Object.freeze({ok:false,reason:'cover-not-sealed'});
  const g=snapshot.geometry,P={x:from.x,z:from.z},Q={x:to.x,z:to.z};
  const r=Math.max(from.radius,to.radius),ground=g.mainY;
  if([P,Q].some(p=>Math.abs(p.x)+r>g.mainHalf||p.z-r<g.mainBack||p.z+r>g.mainLip))
    return Object.freeze({ok:false,reason:'not-on-fixed-support'});
  const bottom=Math.min(from.y,to.y),top=Math.max(from.y+from.height,to.y+to.height);
  const carriage=snapshot.mechanism.carriageZ;
  function overlapsRect(x0,z0,hx,hz){
    for(let i=0;i<=2;i++){
      const t=i/2,x=P.x+(Q.x-P.x)*t,z=P.z+(Q.z-P.z)*t;
      if(Math.hypot(Math.max(0,Math.abs(x-x0)-hx),Math.max(0,Math.abs(z-z0)-hz))<r+.003)return true;
    }
    return false;
  }
  if(top>=ground&&bottom<=g.carriageY+.025&&overlapsRect(0,carriage-(g.chassisDepth??g.carriageDepth)*.5,
      g.carriageHalf,(g.chassisDepth??g.carriageDepth)*.5))
    return Object.freeze({ok:false,reason:'single-carriage',tick:snapshot.tick});
  for(const h of snapshot.checkers||[])if(overlapsRect(h.x,h.z,h.width*.5,h.depth*.5))
    return Object.freeze({ok:false,reason:'checker-cutout',side:h.side,tick:snapshot.tick});
  for(const p of snapshot.coins||[]){
    if(p.towerId&&p.towerId===excludeTowerId||['outlet','checker-received','checker-air','lower-air'].includes(p.stage))continue;
    const c=Math.abs(Math.cos(p.tilt||0)*Math.cos(p.bank||0));
    const half=.00315*c+.048*Math.sqrt(Math.max(0,1-c*c));
    if(p.y+half<bottom-.004||p.y-half>top+.004)continue;
    if(distSq(p.x,p.z,P,Q)<(r+.048+.004)**2)
      return Object.freeze({ok:false,reason:'medal-occupies-space',key:p.key,tick:snapshot.tick});
  }
  for(const p of snapshot.orbs||[]){
    if(!p.visible||p.phase==='received'||p.phase==='lower-air')continue;
    if(p.y+p.radius<bottom-.004||p.y-p.radius>top+.004)continue;
    if(distSq(p.x,p.z,P,Q)<(r+p.radius+.004)**2)
      return Object.freeze({ok:false,reason:'orb-occupies-space',key:p.orbId,tick:snapshot.tick});
  }
  return Object.freeze({ok:true,tick:snapshot.tick});
}
const api=Object.freeze({checkSpace});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.__JUN_TOWER_LIFT_SPACE=api;
})(globalThis);
