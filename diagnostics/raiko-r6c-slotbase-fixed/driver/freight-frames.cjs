'use strict';
// For matched read-only scope. Never installs a cue, advances a clock or fires a ball.
function installFreightFrames(){
 const push=window.__qaR5Opportunity;
 const current={red:null,goldStart:null,pair:null,errors:[],errorCount:0,count:0,bytes:0};
 if(typeof push!=='function')throw Error('opportunity collector missing');
 window.__qaR6FreightFrames=()=>current;
 const png=()=>{const c=document.getElementById('gameCanvas'),at=performance.now();const uri=c.toDataURL('image/png');if(uri.length>1500000)throw Error('single frame exceeded cap');return {at,png:uri.slice(uri.indexOf(',')+1),w:c.width,h:c.height};};
 const recount=()=>{
   // A new red replaces the earlier unmatched red/first gold, not their bytes.
   current.bytes=(current.pair?.red??current.red)?.img.png.length||0;
   current.bytes+=(current.pair?.goldStart??current.goldStart)?.img.png.length||0;
   current.bytes+=current.pair?.gold?.img.png.length||0;
   if(current.bytes>4500000)throw Error('matched frame cap');
 };
 window.__qaR5Opportunity=e=>{
   push(e);
   if(e.kind!=='freight-rail-painted'||current.pair)return;
   queueMicrotask(()=>{
    try{
     if(current.pair)return;
     if(e.tier==='red'&&e.readable&&(!current.red||current.red.e.turn!==e.turn||current.red.e.spin!==e.spin||current.red.e.scene!==e.scene)){
       current.red={e:{...e},img:png()};current.goldStart=null;current.count++;recount();
     }else if(e.tier==='gold'&&e.promoted&&current.red?.e.turn===e.turn&&current.red.e.spin===e.spin){
       if(!e.readable&&Number.isFinite(e.joinAge)&&e.joinAge>=0&&e.joinAge<470&&!current.goldStart){
         current.goldStart={e:{...e},img:png()};current.count++;recount();
       }else if(e.readable){
         const first=current.goldStart?.e.scene===e.scene?current.goldStart:null;
         current.pair={red:current.red,goldStart:first,gold:{e:{...e},img:png()}};current.red=null;current.goldStart=null;current.count++;recount();
       }
     }
    }catch(err){current.errorCount++;if(current.errors.length<4)current.errors.push(String(err));}
   });
 };
}
function assess(events,frames){
 const A=require('node:assert/strict');
 A.ok(Array.isArray(events));A.deepEqual(frames.errors,[]);A.equal(frames.errorCount,0);A.ok(frames.bytes<=4500000);
 if(!frames.pair)return {status:'NOT_OBSERVED',motion:{status:'NOT_OBSERVED'},scope:'freight rail only; not a 20-story art/voice seal'};
 const {red,goldStart,gold}=frames.pair;
 A.ok(red.e.tier==='red'&&gold.e.tier==='gold'&&red.e.readable&&gold.e.readable&&!red.e.promoted&&gold.e.promoted);
 A.ok(red.e.turn===gold.e.turn&&red.e.spin===gold.e.spin&&red.img.at<gold.img.at&&red.img.png!==gold.img.png);
 const verify=row=>{
  A.ok(row.img.at>=row.e.at&&row.img.at-row.e.at<120&&row.img.w>0&&row.img.h>0);
  A.ok(events.some(e=>e.kind==='accepted'&&e.accepted&&e.turn===row.e.turn&&e.id===row.e.scene&&e.tier===row.e.tier&&e.at<=row.e.at));
  A.ok(events.some(e=>e.kind==='freight-rail-painted'&&e.turn===row.e.turn&&e.scene===row.e.scene&&e.tier===row.e.tier&&e.at===row.e.at&&e.readable===row.e.readable));
 };
 for(const row of [red,gold]){
  verify(row);
  A.ok(events.some(e=>e.kind==='freight-rail-painted'&&e.turn===row.e.turn&&e.scene===row.e.scene&&e.tier===row.e.tier&&!e.readable&&e.at<=row.e.at-584));
 }
 let motion={status:'NOT_OBSERVED'};
 if(goldStart){
  verify(goldStart);
  const f=goldStart.e;
  A.ok(!f.readable&&f.promoted&&f.tier==='gold'&&f.scene===gold.e.scene&&f.spin===gold.e.spin&&f.turn===gold.e.turn);
  A.ok(Number.isFinite(f.joinAge)&&f.joinAge>=0&&f.joinAge+goldStart.img.at-f.at<470);
  A.ok(goldStart.img.at>red.img.at&&goldStart.img.at<gold.img.at&&goldStart.img.png!==gold.img.png);
  A.ok(Number.isFinite(gold.e.joinAge)&&gold.e.joinAge>=585);
  motion={status:'START_FRAME_CAPTURED',onsetAt:goldStart.img.at,joinedAgeAtCapture:f.joinAge+goldStart.img.at-f.at,
    settledAt:gold.img.at,rail:f.rail,scope:'natural gold onset PNG plus held gold PNG; distinct moving marks require fixed pixel-difference or review'};
 }
 return {status:'OBSERVED',scope:'freight caption pair; separate from existing strong-story grade4',turn:gold.e.turn,redAt:red.img.at,goldAt:gold.img.at,motion};
}
module.exports={installFreightFrames,assess};
