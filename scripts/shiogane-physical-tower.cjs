'use strict';
const dir='../src/shiogane/same-width/';
const E=require(dir+'center-lift-board'),A=require(dir+'rising-award'),a=require('node:assert/strict');
require(dir+'scene-seed.js');
const defs=globalThis.__LAB_EQUAL_SEED;
const qty=1000, session='exact-physical-collapse';
const m=E.create({session,settings:{initial:[],checkers:defs.checkers},rowTicks:6,openingSteps:8});
const manifest=A.makeTowerManifest({towerId:'tower-a',medals:qty});
const request={session,awardId:'earned-lift',towers:[{towerId:manifest.towerId,pieces:manifest.pieces,liftPieces:manifest.liftPieces,liftLayers:manifest.liftLayers.map(q=>q.pieces)}]};
a(m.reserveRise(request).ok);
let accepted=null,receiptBeforeInput=0;
for(let t=0;t<5500;t++){
 m.tick(E.core.step);
 for(const e of m.drain()){
  if(e.type==='tower-built')accepted=e;
  if(e.type==='outlet')receiptBeforeInput++;
 }
 if(accepted)break;
}
a.equal(receiptBeforeInput,0);a.equal(accepted.pieces.length,qty);
const byId=new Set(accepted.pieces.map(p=>p.medalId)), collected=new Set(),tower=new Set(),hole=new Set(),trace=[];
const towerLane={left:0,right:0,center:0},regularLane={left:0,right:0,center:0};
let n=0,firstSpill=null,firstCheck=null,firstPaid=null;
for(let t=0;t<12600;t++){
 if(t%90===0&&n<72){
   const xs=[0,-.14,.10,0,.17,-.11,0],p=m.insert({session,activation:'real-'+n,x:xs[n%xs.length]});
   if(p.ok)n++;
 }
 m.tick(E.core.step);
 for(const e of m.drain()){
  if(e.type==='outlet'||e.type==='checker'){
   a(!collected.has(e.key));collected.add(e.key);
   if(e.type==='outlet'&&!byId.has(e.key))regularLane[e.lane]++;
   if(e.type==='outlet'&&byId.has(e.key)){towerLane[e.lane]++;tower.add(e.key);firstPaid??={tick:e.tick,n,key:e.key,lane:e.lane};}
   if(e.type==='checker'&&byId.has(e.key)){hole.add(e.key);firstCheck??={tick:e.tick,n,key:e.key,side:e.side};}
  }
  if(e.type==='shaft-piece-release')firstSpill??={tick:e.tick,n,key:e.key};
 }
 if(t%240===0){
  const s=m.inspect(),v=s.coins.filter(p=>byId.has(p.key));
  const l=v.filter(p=>p.stage==='shaft'),h=s.towers?.[0]?.audit;
  trace.push({tick:s.tick,n,meanBaseZ:v.length?v.reduce((a,b)=>a+b.z,0)/v.length:null,shaft:l.length,active:s.counts.active,towerOut:tower.size,towerHoles:hole.size});
 }
}
const s=m.inspect();a.equal(s.counts.total,qty+n);a.equal(s.counts.active+collected.size,s.counts.total);
const x={qty,n,firstSpill,firstCheck,firstPaid,first:trace[0],final:trace.at(-1),payout:collected.size,towerOut:tower.size,towerHole:hole.size,towerLane,regularLane};
a(firstSpill&&firstPaid&&towerLane.center>0,'only a real falling tower ID may count at the center');
a.equal(trace[0].shaft,994);
a.equal(trace.at(-1).shaft,0);
a.equal(towerLane.center+towerLane.left+towerLane.right,tower.size);
a(x.towerOut+x.towerHole<=qty,'the receiver cannot count any original ID twice');
console.log('SHIOGANE_NATIVE_1000_DROP_AND_RECOVERY_OK',JSON.stringify(x));
