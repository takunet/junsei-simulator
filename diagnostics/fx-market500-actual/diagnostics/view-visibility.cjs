'use strict';
const A=require('node:assert/strict'),sleep=x=>new Promise(r=>setTimeout(r,x)),phone=w=>w<=790;
const clip=(r,c)=>r.width>0&&r.height>0&&r.left>=c.left-1&&r.right<=c.right+1&&r.top>=c.top-1&&r.bottom<=c.bottom+1;
const visible=x=>!!x&&!x.hidden&&x.display!=='none'&&x.visibility==='visible'&&clip(x.rect,x.clip)&&x.innerHit===true&&x.outerHit==='junTradeFrame';
const intersection=(r,c)=>{const left=Math.max(r.left,c.left),right=Math.min(r.right,c.right),top=Math.max(r.top,c.top),bottom=Math.min(r.bottom,c.bottom);return {left,right,top,bottom,width:Math.max(0,right-left),height:Math.max(0,bottom-top)}};
function plotProof(x,width){
 const actual=intersection(x.rect,x.clip),reachable=Math.min(x.rect.height,x.clip.bottom-x.clip.top),full=visible(x),landscape=width>=600&&width<=790&&x.viewportHeight<=440&&x.rect.height>x.clip.bottom-x.clip.top+1;
 const partial=landscape&&!x.hidden&&x.display!=='none'&&x.visibility==='visible'&&x.rect.left>=x.clip.left-1&&x.rect.right<=x.clip.right+1&&actual.height>=88&&actual.height>=reachable-3&&x.innerIntersectionHit&&x.outerIntersectionHit==='junTradeFrame';
 return {pass:full||partial,fullCanvasVisible:full,partialLandscapeVisible:!full&&partial,displayMode:full?'full-canvas':partial?'landscape-reachable-partial-canvas':'not-visible',actual,reachableHeightPx:reachable,canvasHeightPx:x.rect.height,visibleHeightFraction:x.rect.height?actual.height/x.rect.height:0,reachableHeightFraction:reachable?actual.height/reachable:0,minLandscapePx:88,requiresFullWidth:true,visibleCenterInner:x.innerIntersectionHit,visibleCenterOuter:x.outerIntersectionHit};
}
async function inspect(f,p,loc){
 const data=await loc.evaluate(e=>{
  const r=e.getBoundingClientRect(),main=document.querySelector('body>main'),m=main.getBoundingClientRect(),inMain=main.contains(e),view={left:0,right:innerWidth,top:0,bottom:innerHeight};
  const c=inMain?{left:Math.max(0,m.left),right:Math.min(innerWidth,m.right),top:Math.max(0,m.top),bottom:Math.min(innerHeight,m.bottom)}:view,
  hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2),cs=getComputedStyle(e),left=Math.max(r.left,c.left),right=Math.min(r.right,c.right),top=Math.max(r.top,c.top),bottom=Math.min(r.bottom,c.bottom),
  partialHit=right>left&&bottom>top?document.elementFromPoint((left+right)/2,(top+bottom)/2):null;
  return {id:e.id,rect:{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height},clip:c,display:cs.display,visibility:cs.visibility,hidden:e.hidden,inMain,innerHit:hit===e||e.contains(hit),innerActual:hit?.id||hit?.tagName||null,innerIntersectionHit:partialHit===e||e.contains(partialHit),innerIntersectionActual:partialHit?.id||partialHit?.tagName||null,viewportHeight:innerHeight,mainScroll:main.scrollTop,mainHeight:main.clientHeight,mainScrollHeight:main.scrollHeight,disabled:e.disabled??false}
 });
 const box=await loc.boundingBox();data.outerHit=box?await p.evaluate(b=>{const el=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return el?.id||el?.tagName||null},box):null;
 const ins=intersection(data.rect,data.clip);
 data.outerIntersectionHit=box&&ins.width>0&&ins.height>0?await p.evaluate(v=>{const e=document.elementFromPoint(v.x,v.y);return e?.id||e?.tagName||null},{x:box.x+(ins.left+ins.right)/2-data.rect.left,y:box.y+(ins.top+ins.bottom)/2-data.rect.top}):null;
 data.visible=visible(data);return data
}
async function nativeScroll(f,p,ctx,width,dy){
 const main=await f.locator('body>main').boundingBox();A.ok(main&&main.height>=72&&main.width>=90,'usable native scroll pane');
 const x=main.x+Math.max(8,Math.min(12,main.width*.04)),top=main.y+15,bottom=main.y+main.height-15,mid=(top+bottom)/2;
 if(!phone(width)){await p.mouse.move(x,mid);await p.mouse.wheel(0,dy);return {type:'wheel',dy}}
 const length=Math.min(Math.abs(dy)+4,Math.max(36,(bottom-top)*.77)),sign=dy>0?1:-1;
 const y=mid+sign*length/2,target=mid-sign*length/2,cdp=await ctx.newCDPSession(p);
 try{
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
  for(let step=1;step<=6;step++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+(target-y)*step/6,id:1}]});await sleep(24)}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }finally{await cdp.detach()}
 return {type:'trusted-touch-scroll',dy,gesture:{x,y,target}}
}
function nativeScrollBudget(obs,width){
 // Only the actual short landscape pane needs a longer finite reach budget.
 // Bound by its measured scrollHeight and a conservative 40% pane movement;
 // preserve native progress, stall/fit/occlusion checks and full target hit.
 if(!(width>=600&&width<=790&&obs.viewportHeight<=440&&obs.inMain))return 35;
 const step=Math.max(24,Math.floor(obs.mainHeight*.40)),available=Math.max(0,obs.mainScrollHeight-obs.mainHeight);
 const want=Math.abs((obs.rect.top+obs.rect.bottom-obs.clip.top-obs.clip.bottom)/2),distance=Math.min(available,want);
 return Math.min(100,Math.max(35,Math.ceil(distance/step)+8));
}
async function bringVisible(f,p,ctx,width,loc,log,allowLandscapePlot=false){
 let previous=null,stalled=0,budget=35;
 for(let i=0;i<budget;i++){
  const obs=await inspect(f,p,loc);if(i===0)budget=nativeScrollBudget(obs,width);if(allowLandscapePlot){obs.plot=plotProof(obs,width);if(obs.plot.pass)return obs}else if(obs.visible)return obs;
  A.ok(obs.inMain&&!obs.hidden&&obs.display!=='none'&&obs.visibility==='visible','element not in scrollable view: '+JSON.stringify(obs));
  const c=obs.clip,r=obs.rect;A.ok((r.height<=c.bottom-c.top+1||allowLandscapePlot&&width>=600&&width<=790&&obs.viewportHeight<=440&&r.height>c.bottom-c.top+1&&c.bottom-c.top>=88)&&r.width<=c.right-c.left+1,'target cannot fit required actual clipped main viewport: '+JSON.stringify(obs));
  if(previous!==null&&Math.abs(obs.mainScroll-previous)<.5)stalled++;else stalled=0;previous=obs.mainScroll;
  A.ok(stalled<4,'native scroll made no progress '+JSON.stringify(obs));
  const want=(r.top+r.bottom-c.top-c.bottom)/2,dy=Math.sign(want)*Math.max(28,Math.min(Math.abs(want),Math.max(40,obs.mainHeight*.66)));
  A.ok(dy!==0,'target centered but obscured: '+JSON.stringify(obs));
  const g=await nativeScroll(f,p,ctx,width,dy);log.push({target:obs.id,before:obs,budget,iteration:i+1,...g});await sleep(phone(width)?300:120)
 }
 throw Error('native scroll target did not become fully visible within '+budget+' bounded native gestures')
}
async function press(f,p,ctx,width,loc,log){
 const obs=await bringVisible(f,p,ctx,width,loc,log);A.ok(!obs.disabled,'native target disabled');A.ok(obs.visible,'native click target clipped/covered');
 if(phone(width))await loc.tap();else await loc.click();log.push({native:true,action:phone(width)?'tap':'click',proof:obs});return obs
}
async function confirm(f,p,ctx,width,id,log){
 await press(f,p,ctx,width,f.locator('#'+id),log);await f.locator('#confirm[open]').waitFor();for(let k=0;k<12;k++){
  await press(f,p,ctx,width,f.locator('#approve'),log);
  if(!await f.locator('#confirm').isVisible())return;await sleep(90)
 }
 throw Error('confirmation did not finish '+id)
}
async function inspectChart(f,p,width,loc){const x=await inspect(f,p,loc);x.plot=plotProof(x,width);return x}
async function bringChart(f,p,ctx,width,loc,log){return bringVisible(f,p,ctx,width,loc,log,true)}
module.exports={phone,clip,visible,intersection,plotProof,nativeScrollBudget,inspect,inspectChart,bringChart,bringVisible,press,confirm};
