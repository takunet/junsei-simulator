'use strict';
const A=require('node:assert/strict');
// Independently prove the browser did not retarget the physical gesture to
// the neighboring time-frame SELECT, exactly as #268 observed.
function nativeSwipe(events,startAt,direction=0){
 const rows=events.filter(e=>e.at>=startAt),down=rows.find(e=>e.type==='pointerdown'),touch=rows.find(e=>e.type==='touchstart');
 A.ok(down&&down.trusted&&down.pointerType==='touch'&&down.primary&&down.target==='focusPairControl'&&down.stripTarget,'native pointerdown target was not focused semantic control');
 A.ok(touch&&touch.trusted&&touch.touches===1&&touch.target==='focusPairControl'&&touch.stripTarget,'native touchstart target was not focused semantic control');
 const ups=rows.filter(e=>e.type==='pointerup'&&e.pointerId===down.pointerId),cancels=rows.filter(e=>e.type==='pointercancel'&&e.pointerId===down.pointerId);
 A.equal(ups.length,1);A.equal(cancels.length,0,'actual primary pointer was cancelled');const up=ups[0];
 A.ok(up.trusted&&up.primary&&up.pointerType==='touch'&&up.stripTarget,'native same primary pointerup missing on strip');
 const dx=up.x-down.x,dy=up.y-down.y;A.ok(Number.isFinite(dx)&&Number.isFinite(dy));
 if(direction!==0)A.ok(Math.abs(dx)>=54&&Math.sign(dx)===direction&&Math.abs(dx)>Math.abs(dy)*1.35,'native measured swipe below product threshold');
 return {down,touch,up,cancelCount:cancels.length,dx,dy};
}
function negativeGesture(label,events,startAt){
 const rows=events.filter(e=>e.at>=startAt);
 if(label==='cancelled horizontal movement'){
  const down=rows.find(e=>e.type==='pointerdown');A.ok(down&&down.target==='focusPairControl'&&down.primary&&down.trusted);
  A.ok(rows.some(e=>e.type==='pointercancel'&&e.pointerId===down.pointerId&&e.trusted));
  return {target:down.target,cancelled:true}
 }
 if(label==='two fingers on strip'){
  A.ok(rows.some(e=>e.type==='touchstart'&&e.target==='focusPairControl'&&e.trusted&&e.touches===2)||rows.some(e=>e.type==='touchmove'&&e.stripTarget&&e.trusted&&e.touches===2));
  return {twoFingerTrusted:true}
 }
 const g=nativeSwipe(events,startAt);
 if(label==='49px below threshold')A.ok(Math.abs(g.dx)>=47&&Math.abs(g.dx)<54&&Math.abs(g.dy)<=2);
 else if(label==='vertical movement')A.ok(Math.abs(g.dx)<54&&Math.abs(g.dy)>=54);
 else A.fail('unknown negative gesture');
 return g
}
module.exports={nativeSwipe,negativeGesture};
