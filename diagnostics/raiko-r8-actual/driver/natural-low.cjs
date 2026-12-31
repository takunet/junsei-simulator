'use strict';
const A=require('node:assert/strict'),P=require('./collector-r7.cjs'),N=require('./natural.cjs');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
function adjudicate(q,{saveBefore,saveEnd,quietAt,exitAt},W,tag){
 A.equal(q.faults,0);A.equal(q.overflow,false);A.equal(q.events.length,q.total);A.ok(q.bytes<=4*1024*1024&&q.pngBytes<=4*1024*1024&&q.pngs.length<=6);
 const rows=q.events,rounds=rows.filter(x=>x.kind==='normal-round'),dots=rows.filter(x=>x.kind==='actual-low-dot'),offers=rows.filter(x=>x.kind==='actual-offer'),frames=rows.filter(x=>x.kind==='actual-low-frame');
 const normal=rounds.filter(x=>!x.rush),painted=normal.filter(x=>x.color),held=dots.length,distinctTickets=new Set(dots.map(x=>x.ticket)).size;
 A.ok(normal.length>0&&normal.length<=saveEnd.totalNormalSpins-saveBefore.totalNormalSpins+1);
 for(const r of painted){A.ok(r.ticket&&dots.some(d=>d.ticket===r.ticket&&d.color===r.color&&d.at<=r.at),'natural low turn did not originate from real painted dot');}
 // Every ordinary offer must belong to one admitted low turn. No synthetic
 // target/promotion, no natural credit merely for an available asset.
 for(const o of offers){A.ok(painted.some(r=>r.round===o.round&&r.color===o.color&&r.at<=o.at));A.ok(o.id&&o.line);}
 A.equal(new Set(offers.map(o=>o.round)).size,offers.length);
 for(const f of frames){A.ok(offers.some(o=>o.round===f.round&&o.id===f.id&&o.line===f.line));A.ok(f.base&&f.captionPaints>=0&&f.captionPaints<=1);A.ok(f.alpha>=0&&f.alpha<=1);if(f.alpha>0)A.ok(f.actualSecond&&f.candidate&&f.captionPaints===1&&f.captionAt!==null&&f.at-f.captionAt>=159);
  A.ok(f.at<quietAt+100&&f.at<exitAt&&f.seated&&!f.quiet&&!f.stockVoice,'unexpected low film in quiet/stock-voice/exit state');
 }
 const images=new Map();let total=0;
 for(const v of q.pngs){const bytes=Buffer.from(v.base64,'base64');A.equal(bytes.toString('base64'),v.base64);A.equal(bytes.length,v.bytes);const b=P.verifyPNG(bytes);A.equal(b.width,v.width);A.equal(b.height,v.height);A.ok(!images.has(v.id));total+=bytes.length;images.set(v.id,{...W.save(tag+'-'+v.id+'.png',bytes,{image:true}),reason:v.reason,round:v.round,roi:v.sourceROI,width:v.width,height:v.height,sha256:sha(bytes)});}
 A.equal(q.pngBytes,total);
 const pngEvents=rows.filter(x=>x.kind==='low-png');A.equal(pngEvents.length,images.size);
 for(const e of pngEvents){const im=images.get(e.image);A.ok(im&&im.round===e.round&&im.reason===e.reason);A.ok(frames.some(f=>f.round===e.round&&f.id===e.id&&f.at===e.frameAt&&f.visible&&f.captionPaints===1&&f.q===1&&f.alpha===e.alpha));}
 const candidateOffers=offers.filter(o=>o.candidate),receipts=[];
 for(const o of candidateOffers){
  const f=frames.filter(x=>x.round===o.round&&x.visible&&x.captionPaints===1&&x.q===1),base=f.find(x=>x.alpha===0),mix=f.find(x=>x.actualSecond&&x.alpha>.05&&x.alpha<.95),second=f.find(x=>x.actualSecond&&x.alpha>=.98);
  if(!base||!second)continue;
  A.ok(second.at>base.at&&second.captionAt===base.captionAt&&second.at-second.captionAt>=159&&second.line===base.line);
  const seq=pngEvents.filter(e=>e.round===o.round),firstPNG=seq.find(e=>e.reason==='first'),secondPNG=seq.find(e=>e.reason==='second'),blendPNG=seq.find(e=>e.reason==='blend');
  const rawPNGPair=!!(firstPNG&&secondPNG&&images.get(firstPNG.image).sha256!==images.get(secondPNG.image).sha256);
  const digits=f.some(v=>v.digits.length>=3&&v.digits.some(d=>d.moving));
  receipts.push({round:o.round,id:o.id,color:o.color,ticket:o.ticket,speed:second.speed,line:o.line,firstAt:base.at,secondAt:second.at,blendAt:mix?.at??null,captionAt:base.captionAt,visibleFrames:f.length,drawnDigitCoexistence:digits,firstPNG:firstPNG?.image??null,blendPNG:blendPNG?.image??null,secondPNG:secondPNG?.image??null,rawPNGPair});
 }
 const evidence=receipts.filter(x=>x.rawPNGPair&&x.drawnDigitCoexistence);
 return {status:evidence.length?'NATURAL_SECOND_CEL_OBSERVED':'NATURAL_SECOND_CEL_UNOBSERVED',normalStartDenominator:normal.length,normalSeatedStarts:normal.filter(x=>x.seated).length,bodyNormalStarts:saveEnd.totalNormalSpins-saveBefore.totalNormalSpins,actualLowDotChanges:held,distinctPaintedLowTickets:distinctTickets,consumedPaintedLow:painted.length,byColor:Object.fromEntries(['white','blue','green'].map(c=>[c,{paintedDotTurns:painted.filter(x=>x.color===c).length,actualOffers:offers.filter(x=>x.color===c).length,candidateOffers:candidateOffers.filter(x=>x.color===c).length,actualSecondFrames:receipts.filter(x=>x.color===c).length,evidence:evidence.filter(x=>x.color===c).length}])),actualLowOffers:offers.length,candidateOffers:candidateOffers.length,actualSecondRoundCount:receipts.length,evidenceCount:evidence.length,nativeVisibleReceipts:receipts,rawPNGReceipts:Object.fromEntries(images),naturalFixedAPIAbsent:true,observer:{events:rows,pngBytes:q.pngBytes}};
}
async function run(r,E,W,tag,capture){
 const p=r.page;A.equal(await p.evaluate(()=>typeof window.__qaR8Fixture),'undefined');
 // Old official 1x/3x native physical/reel stops, loan/V5/no duplicate audio
 // exit, save and reload. A diagnostic callback only retrieves real paints.
 // Before reload the already validated complete raw must be retained.
 const reload=p.reload.bind(p);let raw=null;
 p.reload=async(...args)=>{raw=await p.evaluate(()=>window.__qaR8Raw());r.r8BeforeReload=raw;return reload(...args);};
 let regular;
 try{regular=await N.natural(r,E,r.inert,capture,{firstSpeedMaxMs:90000});}finally{p.reload=reload;}
 A.ok(raw&&regular.exit?.boundary?.click?.trusted);
 const quietAt=regular.audio.events.filter(e=>e.kind==='start'&&e.quiet).map(e=>e.at).sort((a,b)=>a-b)[0]??regular.exit.boundary.click.at;
 const proof=adjudicate(raw,{saveBefore:regular.initial,saveEnd:regular.end,quietAt,exitAt:regular.exit.boundary.click.at},W,tag);
 return {regular,natural:proof,status:'NATURAL_UI_SAFETY_PASS',scope:'real physical HESO, no fixture/forced result; natural occurrence separate'};
}
module.exports={run,adjudicate};
