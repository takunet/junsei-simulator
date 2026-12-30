'use strict';
const A=require('node:assert/strict');
// Invoke with context.addInitScript(installCanvasObservation). Native
// drawing is observed and original calls are always forwarded.
function installCanvasObservation(){
 const proto=CanvasRenderingContext2D.prototype,records=new WeakMap();
 const get=c=>{let r=records.get(c);if(!r){r=[];records.set(c,r)}return r};
 const active=c=>c.canvas?.id==='chart',clear=proto.clearRect,fill=proto.fillText;
 proto.clearRect=function(...args){if(active(this)&&args[0]===0&&args[1]===0)records.set(this,[]);return clear.apply(this,args)};
 proto.fillText=function(text,x,y,maxWidth){
  if(active(this)){
   const m=this.measureText(String(text)),width=maxWidth===undefined?m.width:Math.min(m.width,maxWidth),align=this.textAlign;
   const left=align==='right'||align==='end'?x-width:align==='center'?x-width/2:x;
   get(this).push({text:String(text),x,y,left,right:left+width,top:y-m.actualBoundingBoxAscent,bottom:y+m.actualBoundingBoxDescent,width,font:this.font,align});
  }
  return fill.apply(this,arguments);
 };
 window.__focusLabels=()=>{const c=document.getElementById('chart')?.getContext('2d');return c?structuredClone(get(c)):[]};
}
async function measureFullFocus(page,frame,{held=true,latest=true,entryVisible=true}={}){
 const i=await frame.evaluate(()=>{
  const $=s=>document.querySelector(s),r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom}};
  const hit=(e,x,y)=>{const m=document.elementFromPoint(x,y);return m===e||e.contains(m)};
  const sw=$('#focusPairControl'),sr=r(sw),pairSelect=r($('#frame')),pairStrip=r($('#pairSwipe')),swipeControl={...sr,tag:sw.tagName,type:sw.type,visible:!sw.hidden,disabled:sw.disabled,hit:hit(sw,sr.x+sr.w/2,sr.y+sr.h/2),touchAction:getComputedStyle(sw).touchAction,stripTouchAction:getComputedStyle($('#pairSwipe')).touchAction,gapBeforeFrame:pairSelect.x-sr.right,strip:pairStrip};
  const c=$('#chart'),p=r(c),targets=[[$('#chartFocusToggle'),'focus'],...($('body>.dock').dataset.held==='true'?[[$('#heldDockClose'),'close']]:[[$('#dockBuy'),'buy'],[$('#dockSell'),'sell']])];
  return {swipeControl,active:document.body.classList.contains('chart-focus'),inner:{w:innerWidth,h:innerHeight},main:r($('body>main.frame')),plot:p,dock:r($('body>.dock')),chartCount:document.querySelectorAll('#chart').length,plotHit:[hit(c,p.x+2,p.y+2),hit(c,p.right-2,p.y+2),hit(c,p.x+2,p.bottom-2),hit(c,p.right-2,p.bottom-2),hit(c,p.x+p.w/2,p.y+p.h/2)],targets:targets.map(([e,id])=>{const a=r(e);return {id,...a,hit:hit(e,a.x+a.w/2,a.y+a.h/2),disabled:e.disabled}}),labels:window.__focusLabels(),ohlc:$('#ohlc').textContent,ohlcWidths:{scroll:$('#ohlc').scrollWidth,client:$('#ohlc').clientWidth},mainScroll:$('body>main.frame').scrollTop,docScroll:document.documentElement.scrollTop};
 });
 const outerPlot=await frame.locator('#chart').boundingBox(),outerIframe=await page.locator('#junTradeFrame').boundingBox(),vp=page.viewportSize();
 const parent=await page.evaluate(()=>{const g=document.getElementById('subGuideSlot'),b=document.getElementById('subViewBackBtn'),r=b.getBoundingClientRect();return {guideDisplay:getComputedStyle(g).display,backHeight:r.height,backHit:(()=>{const t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return t===b||b.contains(t)})()}});
 A.ok(i.active&&i.chartCount===1&&i.plot.h>=175&&i.plot.w>=220&&i.plotHit.every(Boolean));
 A.ok(i.plot.x>=i.main.x-1&&i.plot.y>=i.main.y-1&&i.plot.right<=i.main.right+1&&i.plot.bottom<=i.main.bottom+1);
 A.ok(i.plot.right<=i.dock.x+1&&i.main.right<=i.dock.x+1);A.equal(i.mainScroll,0);
 A.ok(outerPlot&&outerIframe&&vp&&outerPlot.x>=outerIframe.x-1&&outerPlot.y>=outerIframe.y-1&&outerPlot.x>=-1&&outerPlot.y>=-1&&outerPlot.x+outerPlot.width<=Math.min(vp.width,outerIframe.x+outerIframe.width)+1&&outerPlot.y+outerPlot.height<=Math.min(vp.height,outerIframe.y+outerIframe.height)+1);
 const outerCanvasHits=await page.evaluate(b=>{
  const points=[['top-left',b.x+2,b.y+2],['top-right',b.x+b.width-2,b.y+2],['bottom-left',b.x+2,b.y+b.height-2],['bottom-right',b.x+b.width-2,b.y+b.height-2],['center',b.x+b.width/2,b.y+b.height/2]];
  return points.map(([name,x,y])=>{const m=document.elementFromPoint(x,y);return {name,x,y,actual:m?.id??null,tag:m?.tagName??null,hit:m===document.getElementById('junTradeFrame')}});
 },outerPlot);
 A.equal(outerCanvasHits.length,5);A.ok(outerCanvasHits.every(z=>z.hit&&z.actual==='junTradeFrame'&&z.tag==='IFRAME'),JSON.stringify(outerCanvasHits));
 A.equal(parent.guideDisplay,'none');A.ok(parent.backHeight>=44&&parent.backHit);
 const sw=i.swipeControl;A.ok(sw.tag==='BUTTON'&&sw.type==='button'&&sw.visible&&!sw.disabled&&sw.hit&&sw.w>=44&&sw.h>=44&&sw.touchAction==='none'&&sw.stripTouchAction==='none'&&sw.gapBeforeFrame>=5,JSON.stringify(sw));
 const sb=await frame.locator('#focusPairControl').boundingBox();
 A.ok(sb&&await page.evaluate(b=>{const z=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return z?.id==='junTradeFrame'&&z?.tagName==='IFRAME'},sb),'semantic swipe outer blocked');

 A.deepEqual(i.targets.map(x=>x.id),held?['focus','close']:['focus','buy','sell']);
 for(const x of i.targets){
  A.ok(x.w>=44&&x.h>=44&&x.hit&&!x.disabled);
  const ids={focus:'chartFocusToggle',close:'heldDockClose',buy:'dockBuy',sell:'dockSell'},b=await frame.locator('#'+ids[x.id]).boundingBox();
  A.ok(b&&await page.evaluate(box=>document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)?.id==='junTradeFrame',b),'outer target blocked '+x.id);
 }
 const required=latest?['BID','ASK',...(entryVisible?['ENTRY']:[])]:entryVisible?['ENTRY']:[];
 const axes=i.labels.filter(x=>/^\d\d:\d\d$/.test(x.text));A.ok(axes.length>=3,'time labels not drawn');
 for(const name of required)A.ok(i.labels.some(x=>new RegExp('^([↑↓] )?'+name+' ').test(x.text)),name+' missing');
 const relevant=i.labels.filter(x=>axes.includes(x)||required.some(name=>new RegExp('^([↑↓] )?'+name+' ').test(x.text)));
 for(const row of relevant)A.ok(row.left>=-1&&row.right<=i.plot.w+1&&row.top>=-1&&row.bottom<=i.plot.h+1,JSON.stringify(row));
 A.ok(/始.+高.+安.+終/.test(i.ohlc)&&i.ohlcWidths.scroll<=i.ohlcWidths.client+1,'OHLC text clipped '+JSON.stringify(i.ohlcWidths));
 return {actualGeometry:true,swipeControl:i.swipeControl,plot:i.plot,iframe:outerIframe,outerPlot,viewport:vp,main:i.main,dock:i.dock,axisLabels:relevant,targets:i.targets,outerCanvasHits,parent,ohlc:i.ohlc};
}
module.exports={installCanvasObservation,measureFullFocus};
