'use strict';
const fs=require('fs'),path=require('path'),A=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'input-r3-candidate.txt'),'utf8');
class SimTarget{
 constructor(){this.listeners={};this.disabled=false;this.capture=new Set();this.clientWidth=200;this.firstElementChild={style:{}};}
 addEventListener(type,fn){(this.listeners[type]??=[]).push(fn)}
 setPointerCapture(id){A.ok(!this.capture.has(id));this.capture.add(id)}
 hasPointerCapture(id){return this.capture.has(id)}
 fire(type,e={}){const v={isPrimary:true,button:0,pointerId:1,pointerType:'touch',clientX:0,clientY:0,detail:1,...e};
  for(const fn of this.listeners[type]??[])fn(v);
  this['on'+type]?.(v);
  if(type==='pointerup'||type==='pointercancel'){if(this.capture.delete(v.pointerId))this.fire('lostpointercapture',v);}
  if(type==='lostpointercapture')this.capture.delete(v.pointerId);
 }
}
function make(){
 const button=new SimTarget(),spring=new SimTarget(),power={value:62,dispatchEvent(){}};
 const fn=new Function('launchEl','springEl','power','clamp','Event',`
 let closed=false,tab='smart',sbActive=true,sbLeft=10,shots=0;
 const bodyEl={querySelector:s=>s==='#gcSbLaunch'?launchEl:s==='#gcSpring'?springEl:null};
 const launchSmart=()=>{if(closed||tab!=='smart'||!sbActive||sbLeft<=0)return;shots++;sbLeft--;launchEl.disabled=sbLeft===0;};
 ${source}
 return {shots:()=>shots,left:()=>sbLeft,close:()=>{closed=true},tab:t=>{tab=t},stop:()=>{sbActive=false}};
 `);
 const x=fn(button,spring,power,(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),Event);return {...x,b:button,s:spring,p:power};
}
let total=0;
const test=(name,check)=>{const x=make();check(x);total++;console.log(name,x.shots(),x.left())};
const shot=(x,t='touch',id=1)=>{x.b.fire('pointerdown',{pointerType:t,pointerId:id});x.b.fire('pointerup',{pointerType:t,pointerId:id});x.b.fire('click',{pointerType:t,pointerId:id,detail:1});};
test('touch one pointer release, compat ignored',x=>{shot(x);A.equal(x.shots(),1)});
test('long touch has no down/hold firing, one release',x=>{x.b.fire('pointerdown',{timeStamp:10});A.equal(x.shots(),0);x.b.fire('pointerup',{timeStamp:2010});x.b.fire('click');A.equal(x.shots(),1)});
test('mouse and pen',x=>{shot(x,'mouse');shot(x,'pen',2);A.equal(x.shots(),2)});
test('keyboard and assistive zero detail no pointer',x=>{x.b.fire('click',{detail:0,pointerType:''});x.b.fire('click',{detail:0,pointerType:undefined});A.equal(x.shots(),2)});
test('zero-detail compat touch pointer, sourceCapabilities',x=>{shot(x);x.b.fire('click',{detail:0,pointerType:'touch'});x.b.fire('click',{detail:0,pointerType:'',sourceCapabilities:{firesTouchEvents:true}});A.equal(x.shots(),1)});
test('movement away and back cancels',x=>{x.b.fire('pointerdown');x.b.fire('pointermove',{clientX:13});x.b.fire('pointermove',{clientX:1});x.b.fire('pointerup');x.b.fire('click');A.equal(x.shots(),0)});
test('movement final cancel without pointermove',x=>{x.b.fire('pointerdown');x.b.fire('pointerup',{clientX:13});x.b.fire('click');A.equal(x.shots(),0)});
test('small movement allowed',x=>{x.b.fire('pointerdown');x.b.fire('pointermove',{clientX:5});x.b.fire('pointerup',{clientX:8});x.b.fire('click');A.equal(x.shots(),1)});
test('pointercancel and capture lost',x=>{x.b.fire('pointerdown');x.b.fire('pointercancel');x.b.fire('pointerup');x.b.fire('pointerdown');x.b.fire('lostpointercapture');x.b.fire('pointerup');A.equal(x.shots(),0)});
test('disabled before or during press',x=>{x.b.disabled=true;shot(x);x.b.disabled=false;x.b.fire('pointerdown');x.b.disabled=true;x.b.fire('pointerup');x.b.fire('click',{detail:0,pointerType:''});A.equal(x.shots(),0)});
test('nonprimary and nonleft',x=>{x.b.fire('pointerdown',{isPrimary:false});x.b.fire('pointerup',{isPrimary:false});x.b.fire('pointerdown',{button:2});x.b.fire('pointerup',{button:2});A.equal(x.shots(),0)});
test('other pointer cannot steal capture',x=>{x.b.fire('pointerdown');x.b.fire('pointerdown',{pointerId:9});x.b.fire('pointerup',{pointerId:9});A.equal(x.shots(),0);x.b.fire('pointerup');A.equal(x.shots(),1)});
test('keyboard cannot duplicate active pointer',x=>{x.b.fire('pointerdown');x.b.fire('click',{detail:0,pointerType:''});A.equal(x.shots(),0);x.b.fire('pointerup');A.equal(x.shots(),1)});
test('spring owns input; button/keyboard interlock',x=>{x.s.fire('pointerdown');x.s.fire('pointermove',{clientX:120});shot(x,'touch',2);x.b.fire('click',{detail:0,pointerType:''});A.equal(x.shots(),0);x.s.fire('pointerup',{clientX:120});A.equal(x.shots(),1);shot(x);A.equal(x.shots(),2)});
test('button owns input; spring blocked',x=>{x.b.fire('pointerdown');x.s.fire('pointerdown',{pointerId:2});x.s.fire('pointerup',{pointerId:2,clientX:150});A.equal(x.shots(),0);x.b.fire('pointerup');A.equal(x.shots(),1)});
test('spring cancel restores original power and unlocks',x=>{x.s.fire('pointerdown');x.s.fire('pointermove',{clientX:140});A.notEqual(x.p.value,62);x.s.fire('pointercancel');A.equal(x.p.value,62);shot(x);A.equal(x.shots(),1)});
test('closed/tab-changed before release blocks',x=>{x.b.fire('pointerdown');x.tab('medal');x.b.fire('pointerup');x.tab('smart');x.b.fire('pointerdown');x.close();x.b.fire('pointerup');A.equal(x.shots(),0)});
test('ten shots only and disabled after final',x=>{for(let i=0;i<10;i++)shot(x,'touch',i+1);shot(x);x.b.fire('click',{detail:0,pointerType:''});A.equal(x.shots(),10);A.equal(x.left(),0)});
A.equal(total,18);console.log('LOCAL_INPUT_CONTRACT18_OK (event-unit fixtures, not actual browser)');
