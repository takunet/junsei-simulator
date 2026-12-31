'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cases=require('./status-cases.json');
const read=()=>{const n=document.getElementById('slotMsg'),rg=document.createRange();rg.selectNodeContents(n);
 const rect=e=>{const q=e.getBoundingClientRect();return {x:q.left,y:q.top,r:q.right,b:q.bottom,w:q.width,h:q.height}};
 const v=rect(n),s=getComputedStyle(n),all=Array.from(rg.getClientRects()).filter(q=>q.width&&q.height),host=rect(document.getElementById('slotCabEl')),rs=all.map(q=>[q.left,q.top,q.right,q.bottom]);
 const rows=[];for(const q of all){const mid=(q.top+q.bottom)/2;if(!rows.some(y=>Math.abs(y-mid)<parseFloat(s.lineHeight)*.53))rows.push(mid);}
 const stops=[0,1,2].map(i=>rect(document.getElementById('sStop'+i))),metric=rect(document.querySelector('#slotCabEl .slot-seg-group'));
 return {text:n.textContent,box:v,metric,host,stops,rs,lines:rows.length,scrollWidth:n.scrollWidth,clientWidth:n.clientWidth,scrollHeight:n.scrollHeight,clientHeight:n.clientHeight,whiteSpace:s.whiteSpace,overflow:s.overflow,textOverflow:s.textOverflow,aria:[n.getAttribute('role'),n.getAttribute('aria-live'),n.getAttribute('aria-atomic')],textFits:all.length>0&&all.every(q=>q.left>=v.x-1&&q.right<=v.r+1&&q.top>=v.y-1&&q.bottom<=v.b+1)&&n.scrollWidth<=n.clientWidth+1&&n.scrollHeight<=n.clientHeight+1,hostFits:v.x>=host.x-1&&v.r<=host.r+1,docWidth:document.documentElement.clientWidth,bodyWidth:document.documentElement.scrollWidth,
 notOverlapping:metric.b<=v.y+1&&stops.every(b=>b.y>=v.b-1),minStop:Math.min(...stops.flatMap(x=>[x.w,x.h])),win:innerWidth};
};
function check(r,key,width){
 assert.equal(r.win,width);assert(r.docWidth<=width&&r.docWidth>=width-32);assert(r.bodyWidth<=r.docWidth+1,'page horizontal overflow');assert.deepEqual(r.aria,['status','polite','true']);
 assert(r.minStop>=43.99,'actual STOP touch target below 44px');
 if(key==='next'){assert(r.textFits,r.text+' clipped at '+width);assert(r.hostFits,'cabinet clips message');assert(r.notOverlapping,'status/STOP/credit overlap');assert.equal(r.whiteSpace,'normal');assert.equal(r.textOverflow,'clip');assert.equal(r.overflow,'visible');assert(r.box.h>=43.99);}
}
async function measured(p,key,tag,width,out,save){
 const loc=p.locator('#slotMsg'),initial=await loc.textContent(),before=await save(p);await loc.scrollIntoViewIfNeeded();
 const origin=await p.evaluate(read),rows=[];const ref=origin.stops.map(s=>s.y-origin.host.y);
 try{
  for(const [i,c] of cases.entries()){
   await loc.evaluate((e,t)=>{e.textContent=t;},c.message);
   const r=await p.evaluate(read);assert.equal(r.text,c.message);r.case=c.case;rows.push(r);
   fs.writeFileSync(path.join(out,tag+'-status-geometry.json'),JSON.stringify({tag,origin,rows},null,1));
   if(i===cases.length-1&&tag.includes('-web-'))await p.locator('#slotCabEl .slot-bet-led-bar').screenshot({path:path.join(out,tag+'-long.png'),timeout:10000});
   check(r,key,width);if(key==='next'){assert(r.lines<=(width<=380?3:2),'too many rows');assert(r.stops.every((s,i)=>Math.abs(s.y-r.host.y-ref[i])<=1),'short/long status shifts STOP target');}
  }
 }finally{await loc.evaluate((e,t)=>{e.textContent=t;},initial);}
 const after=await save(p);assert.deepEqual(after,before,'display-only strings must not change saved game values');assert.equal(await loc.textContent(),initial);
 // Keyboard focus uses native tab navigation from the real bet button; no betting action.
 await p.locator('#sMaxBetBtn').focus();await p.keyboard.press('Tab');
 const focus=await p.evaluate(()=>({id:document.activeElement.id,visible:document.activeElement.checkVisibility(),tabIndex:document.activeElement.tabIndex}));assert.equal(focus.id,'sLeverBtn');assert(focus.visible&&focus.tabIndex>=0);
 return {origin,rows,focus,economyBefore:before,economyAfter:after,restored:initial};
}
async function natural(p,key,width){const r=await p.evaluate(read);assert(r.text.trim());check(r,key,width);return r;}
module.exports={measured,natural};
