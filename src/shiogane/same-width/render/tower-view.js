/* Front elevation camera, display only. No coin state, input, engine time or assets. */
(function(root){
  'use strict';
  const EYE=Object.freeze([0,2.30,12.0]),TARGET=Object.freeze([0,.12,2.23]);
  const vY=TARGET[1]-EYE[1],vZ=TARGET[2]-EYE[2],norm=Math.hypot(vY,vZ),fy=vY/norm,fz=vZ/norm;
  const endWidth=.91,endHeight=.928;
  const RAISED=Object.freeze({eye:Object.freeze([0,4.0,11.65]),target:Object.freeze([0,.12,2.20]),
    lipWidth:.914,lipHeight:.758,visibleDrop:.118});
  function makeProjector({width:w,height:h,field,shot='headOn'}={}){
    if(shot==='headOnRaised'||shot==='headOnTall')return raisedProjector(w,h,field,shot==='headOnTall');
    if(![w,h,field?.halfWidth,field?.trayEnd,field?.trayY].every(Number.isFinite)||w<=0||h<=0||
       field.halfWidth<=0||field.trayEnd>=EYE[2])return null;
    const depth=(y,z)=>Math.max(.15,(y-EYE[1])*fy+(z-EYE[2])*fz);
    const rise=(y,z)=>-(y-EYE[1])*fz+(z-EYE[2])*fy;
    const f=w*endWidth*depth(field.trayY,field.trayEnd)/(2*field.halfWidth);
    const mid=h*endHeight+rise(field.trayY,field.trayEnd)*f/depth(field.trayY,field.trayEnd);
    const project=(x,y,z)=>{
      const d=depth(y,z);
      return [w*.5+x*f/d,mid-rise(y,z)*f/d,d];
    };
    return Object.freeze(Object.assign(project,{eye:EYE}));
  }
  function raisedProjector(w,h,field,tall=false){
    if(![w,h,field?.halfWidth,field?.front].every(Number.isFinite)||w<=0||h<=0||
       field.halfWidth<=0||field.front>=RAISED.eye[2])return null;
    const {eye,target,lipWidth,lipHeight}=RAISED,y0=Number.isFinite(field.mainY)?field.mainY:0;
    const ay=target[1]-eye[1],az=target[2]-eye[2],l=Math.hypot(ay,az),vy=ay/l,vz=az/l;
    const depth=(y,z)=>Math.max(.15,(y-eye[1])*vy+(z-eye[2])*vz);
    const rise=(y,z)=>-(y-eye[1])*vz+(z-eye[2])*vy;
    // Lock to the visible mechanical lip, not the now-hidden receiver.
    const v=(y,z)=>rise(y,z)/depth(y,z);
    const nearV=v(y0,field.front);
    const anchor=h*(tall?.847:lipHeight);
    const q=Number.isFinite(field.liftZ)?field.liftZ:field.front-.31;
    const bound=tall?Math.max(
      v(y0,Number.isFinite(field.back)?field.back:field.front-3.44)-nearV,
      v(y0+(field.maxTowerHeight||1.0521),q-.155)-nearV
    ):0;
    const normal=w*lipWidth*depth(y0,field.front)/(2*field.halfWidth);
    // Use a physical frustum constraint, not visual scaling of coins/towers.
    // This keeps full height and the lower catch slit together in 320 px.
    const focal=bound>0?Math.min(normal,(anchor-h*.043)/bound):normal;
    const mid=anchor+nearV*focal;
    const P=(x,y,z)=>{
      const d=depth(y,z);
      return [w*.5+x*focal/d,mid-rise(y,z)*focal/d,d];
    };
    return Object.freeze(Object.assign(P,{eye,shot:tall?'headOnTall':'headOnRaised',pitch:Math.atan2(-ay,-az)}));
  }
  function dropAperture(project,field,zNudge=0){
    if(typeof project!=='function'||!Number.isFinite(field?.front)||!Number.isFinite(field.halfWidth))return null;
    const y=Number.isFinite(field.mainY)?field.mainY:0,z=field.front+zNudge,x=field.halfWidth;
    const depth=Number.isFinite(field.visibleFallDepth)?field.visibleFallDepth:RAISED.visibleDrop;
    if(depth<=0||depth>.20)return null;
    return Object.freeze({
      x0:project(-x,y,z)[0],x1:project(x,y,z)[0],y0:project(0,y,z)[1],
      y1:project(0,y-depth,z)[1],worldY0:y,worldMin:y-depth,z
    });
  }
  const api=Object.freeze({makeProjector,dropAperture,raised:RAISED,eye:EYE,target:TARGET,angle:Math.atan2(-vY,-vZ),endWidth,endHeight});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_TOWER_VIEW=api;
})(typeof window==='object'?window:globalThis);
