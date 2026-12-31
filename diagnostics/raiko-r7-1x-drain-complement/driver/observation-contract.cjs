'use strict';
// Receipt validator for a separately authorized future browser observer.
// Synthetic unit traces below are never called natural and contain no game result.
const A=require('node:assert/strict');
const isSha=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const MIN_VISIBLE=595,MAX_FRAME_GAP=125;
const eq=(a,b,keys)=>keys.every(k=>a[k]===b[k]);
function gradeProof(events,seal){
 const idKeys=['turn','scene','family','id','grade'];
 const why=[];
 const cue=events.filter(e=>e.kind==='cue-accepted'&&eq(e,seal,['turn','scene','grade'])&&e.at<=seal.at).at(-1);
 const badge=events.filter(e=>e.kind==='badge-painted'&&eq(e,seal,['turn','scene','grade'])&&e.at<=seal.at&&e.visible===true).at(-1);
 if(!cue||cue.color!==seal.grade||cue.rainbow||cue.verdict||cue.stage!=='signal'||!(cue.phase==='spinning'||cue.phase==='reach'))why.push('no-accepted-visible-color');
 if(!badge||!cue||badge.at<cue.at||badge.quiet||badge.hidden||badge.occluded)why.push('no-complete-visible-prior-badge');
 if(seal.grade==='gold'&&seal.promotion&&(!cue?.late||cue.phase!=='reach'))why.push('no-existing-late-gold');
 if(!seal.voice||seal.quiet||seal.muted||seal.hidden||!seal.seated||!seal.nodeId)why.push('seal-not-voiced');
 const start=events.find(e=>e.kind==='story-source-start'&&e.nodeId===seal.nodeId&&e.actor===seal.id&&e.beat==='raiko-story');
 const end=events.find(e=>e.kind==='story-source-ended'&&e.nodeId===seal.nodeId);
 const stop=events.find(e=>e.kind==='story-source-stop'&&e.nodeId===seal.nodeId);
 if(!start||!end||start.at>seal.at||seal.at-start.at>50||end.at<=start.at||!start.nativeStartReturned||!end.nativeEnded||start.quiet||start.muted||!start.seated||!Number.isFinite(start.decodedMs)||start.decodedMs<595||!Number.isFinite(end.audioElapsedMs)||end.audioElapsedMs<start.decodedMs-35||stop&&stop.at<=end.at)why.push('source-not-natural-ended');
 if(start&&end){
  const others=events.filter(e=>e.kind==='story-source-start'&&e.nodeId!==seal.nodeId);
  for(const other of others){const finish=events.find(e=>['story-source-ended','story-source-stop'].includes(e.kind)&&e.nodeId===other.nodeId&&e.at>=other.at);if(other.at<end.at&&(finish?.at??Infinity)>start.at)why.push('story-source-overlap');}
 }
 // A rendered screen persists until the next complete frame. Include the first
 // cleared frame, do not infer a minimum span from the requested lease duration.
 // A hidden/ejected/occluded interval, late frame or unmatched text cannot qualify.
 const frames=events.filter(e=>e.kind==='complete-lcd-frame'&&e.at>=seal.at);
 const matching=f=>eq(f,seal,idKeys)&&f.actualImagePaint===true&&f.actualCaptionPaint===true&&f.actualVisible===true&&f.captionLine===seal.line&&!f.quiet&&!f.hidden&&!f.occluded&&f.seated;
 const first=frames[0];let clear=null,prev=null,last=null,visibleMs=0;
 if(!first||!matching(first)||first.at-seal.at>50)why.push('first-complete-frame-missing');
 else{
  for(const f of frames){
   if(prev&&f.at-prev.at>MAX_FRAME_GAP){why.push('visibility-gap');break;}
   if(!matching(f)){
    // A new complete visible/clear frame ends the interval. Hidden or
    // obstructed interruptions do not yield a clean on-screen receipt.
    if(f.quiet||f.hidden||f.occluded||!f.seated){why.push('visibility-interrupted');break;}
    clear=f;break;
   }
   last=f;prev=f;
  }
  if(clear&&last)visibleMs=clear.at-first.at;
  if(!clear||visibleMs<MIN_VISIBLE)why.push('visible-under-595ms');
 }
 const sideStops=[];
 if(first&&clear&&cue?.phase==='spinning')for(const stop of events.filter(e=>e.kind==='reel-stop'&&e.turn===seal.turn&&e.scene===seal.scene&&e.at>=first.at&&e.at<clear.at&&(e.idx===0||e.idx===2))){
   const f=frames.find(e=>e.at>=stop.at&&e.at<clear.at&&matching(e)&&Array.isArray(e.digits)&&e.digits.filter(d=>d.i===stop.idx).length===1&&e.digits.find(d=>d.i===stop.idx).moving===false);const pass=!!(stop.audible&&f);sideStops.push({idx:stop.idx,at:stop.at,audible:stop.audible,glyph:f?.digits.find(d=>d.i===stop.idx)?.n??null,pass});if(!pass)why.push('side-stop-not-rendered-or-cue-audibility-missing');
 }
 const png=events.filter(e=>e.kind==='png'&&eq(e,seal,idKeys)&&isSha(e.sha256)&&e.bytes>0&&e.verifiedRaw===true);
 const firstPNG=png.find(e=>e.at>=seal.at&&e.at-seal.at<(seal.promotion?360:125));
 const heldPNG=first&&clear&&png.find(e=>e.at>=first.at+MIN_VISIBLE&&e.at<clear.at);
 if(!firstPNG||!heldPNG)why.push('missing-onset-or-held-raw-png');
 return {ok:why.length===0,why,visibleMs,sideStops,firstPNG:firstPNG?.sha256??null,heldPNG:heldPNG?.sha256??null,decodedMs:start?.decodedMs??null,scene:seal.scene,turn:seal.turn,family:seal.family,id:seal.id,grade:seal.grade};
}
function pairProof(events,{scope='fixture',noForceReceipt=false}={}){
 // scope is pinned by the invocation manifest, never inferred from event text.
 // Without the separate actual physical/no-RNG-write receipt it is impossible
 // to label any input as a natural observation.
 if(!['fixture','natural'].includes(scope))throw Error('unknown scope');
 if(events.some((e,i)=>!Number.isFinite(e.at)||i>0&&e.at<events[i-1].at))return {status:'NG',why:['nonmonotone-events'],pairs:[]};
 const seals=events.filter(e=>e.kind==='seal'),pairs=[],rejected=[];
 for(const g of seals.filter(e=>e.grade==='gold'&&e.promotion===true)){
  const red=seals.find(e=>e.grade==='red'&&e.promotion===false&&e.turn===g.turn&&e.family===g.family&&e.id===g.family+'-B'&&e.at<g.at);
  if(!red||g.id!==g.family+'-C'){rejected.push({why:['no-same-turn-family-red'],gold:g.id});continue;}
  if(seals.filter(e=>e.turn===g.turn&&e.grade==='red').length!==1||seals.filter(e=>e.turn===g.turn&&e.grade==='gold').length!==1){rejected.push({why:['duplicate-seals'],gold:g.id});continue;}
  const r=gradeProof(events,red),v=gradeProof(events,g),x={red:r,gold:v};
  if(r.ok&&v.ok)pairs.push(x);else rejected.push(x);
 }
 return {status:scope==='fixture'?'FIXTURE_SHAPE_ONLY':!noForceReceipt?'NG':pairs.length?'OBSERVED':'UNOBSERVED',pairs,rejected};
}
function test(){
 const H='a'.repeat(64),family='RK087',turn='fixture-turn-2';
 function leg(grade,at,scene,promotion,ms){const id=family+(grade==='red'?'-B':'-C'),line=grade==='red'?'勝負は後だ':'同着でいい',nodeId=grade+'source',k={turn,scene,family,id,grade};
  const events=[{kind:'cue-accepted',at:at-290,turn,scene,grade,color:grade,stage:'signal',phase:promotion?'reach':'spinning',late:promotion},
   {kind:'badge-painted',at:at-250,turn,scene,grade,visible:true},
   {kind:'story-source-start',at:at-1,nodeId,actor:id,beat:'raiko-story',decodedMs:ms,nativeStartReturned:true,seated:true},
   {kind:'seal',at,...k,line,promotion,voice:true,seated:true,nodeId},
   {kind:'png',at:at+10,...k,sha256:H,bytes:2012,verifiedRaw:true}];
  for(let elapsed=0;elapsed<ms+2;elapsed+=50)events.push({kind:'complete-lcd-frame',at:at+elapsed,...k,captionLine:line,actualImagePaint:true,actualCaptionPaint:true,actualVisible:true,seated:true});
  events.push({kind:'story-source-ended',at:at+ms,nodeId,nativeEnded:true,audioElapsedMs:ms},{kind:'png',at:at+596,...k,sha256:H,bytes:2013,verifiedRaw:true},{kind:'complete-lcd-frame',at:at+Math.ceil((ms+2)/50)*50,turn,scene,seated:true});return events;}
 const sample=[...leg('red',300,'redLead',false,725.33),...leg('gold',4000,'goldReach',true,693.33)].sort((a,b)=>a.at-b.at);
 const fixture=pairProof(sample);A.equal(fixture.status,'FIXTURE_SHAPE_ONLY');A.equal(fixture.pairs.length,1);A.equal(pairProof(sample,{scope:'natural'}).status,'NG');
 const mutate=(fn)=>{const x=structuredClone(sample);fn(x);return pairProof(x.sort((a,b)=>a.at-b.at));};
 const negatives=[
  x=>{x.splice(x.findIndex(e=>e.kind==='story-source-start'),1)},
  x=>{x.splice(x.findIndex(e=>e.kind==='story-source-ended'),1)},
  x=>{x.push({kind:'story-source-stop',at:310,nodeId:'redsource'})},
  x=>{x.find(e=>e.kind==='story-source-ended').audioElapsedMs=300},
  x=>{x.find(e=>e.kind==='seal').voice=false},
  x=>{x.find(e=>e.kind==='seal').muted=true},
  x=>{x.find(e=>e.kind==='badge-painted').visible=false},
  x=>{x.find(e=>e.kind==='cue-accepted').color='rainbow'},
  x=>{x.find(e=>e.kind==='cue-accepted'&&e.grade==='gold').late=false},
  x=>{x.find(e=>e.kind==='complete-lcd-frame'&&e.at===500).occluded=true},
  x=>{x.find(e=>e.kind==='complete-lcd-frame'&&e.at===500).actualImagePaint=false},
  x=>{x.find(e=>e.kind==='complete-lcd-frame'&&e.at===500).captionLine='wrong line'},
  x=>{for(let i=x.length-1;i>=0;i--)if(x[i].kind==='complete-lcd-frame'&&x[i].at>=500&&x[i].at<=650)x.splice(i,1)},
  x=>{x.find(e=>e.kind==='png'&&e.at===896).verifiedRaw=false},
  x=>{x.find(e=>e.kind==='seal'&&e.grade==='gold').turn='new round'},
  x=>{x.find(e=>e.kind==='seal'&&e.grade==='gold').family='RK007'},
  x=>{x.find(e=>e.kind==='seal'&&e.grade==='gold').promotion=false},
  x=>{x.push({kind:'reel-stop',at:500,scene:'redLead',turn,idx:0,audible:true})},
  x=>{x.push({kind:'reel-stop',at:500,scene:'redLead',turn,idx:0,audible:false});x.find(e=>e.kind==='complete-lcd-frame'&&e.at===500).digits=[{i:0,n:7,moving:false}]},
  x=>{x.push({...x.find(e=>e.kind==='seal'&&e.grade==='red'),at:350})},
  x=>{x.push({kind:'story-source-start',nodeId:'overlap',at:550,actor:'legacy',beat:'advance'},{kind:'story-source-ended',nodeId:'overlap',at:690})},
 ];
 for(const [i,fn]of negatives.entries())A.equal(mutate(fn).pairs.length,0,'negative '+i);
 const short=leg('gold',4000,'goldReach',true,597.33),both=[...leg('red',300,'redLead',false,725.33),...short].sort((a,b)=>a.at-b.at);
 A.equal(pairProof(both).pairs.length,1,'last rendered pixels persist until a verified clear frame');
 const crossed=mutate(x=>{x.push({kind:'reel-stop',at:500,scene:'redLead',turn,idx:0,audible:true});x.find(e=>e.kind==='complete-lcd-frame'&&e.at===500).digits=[{i:0,n:7,moving:false}]});A.equal(crossed.pairs.length,1);A.equal(crossed.pairs[0].red.sideStops[0].glyph,7);
 console.log(JSON.stringify({status:'PURE_OBSERVER_CONTRACT_PASS',positiveShapes:3,negativeShapes:negatives.length,threshold:MIN_VISIBLE,maxFrameGap:MAX_FRAME_GAP,naturalObserved:0,actualAudioNodes:0,actualCanvasPixels:0}));
}
if(require.main===module)test();module.exports={pairProof,gradeProof};
