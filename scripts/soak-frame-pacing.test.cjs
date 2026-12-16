'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {installFrameProbe,quantiles,summarize,PROBE}=require('./soak-frame-pacing.cjs');

function fake(capacity=500){
  let now=0,next=0;
  const listeners=new Map(), callbacks=new Map();
  const window={};window.top=window;
  const document={
    hidden:false,
    get visibilityState(){return this.hidden?'hidden':'visible';},
    addEventListener(k,h,options){assert(options?.passive);listeners.set(k,h);},
    removeEventListener(k){listeners.delete(k);}
  };
  const wrap=vm.createContext({window,document,performance:{timeOrigin:1700000000000,now:()=>now},
    requestAnimationFrame(fn){callbacks.set(++next,fn);return next;},cancelAnimationFrame(id){callbacks.delete(id);}});
  vm.runInContext('('+installFrameProbe.toString()+')('+JSON.stringify({key:PROBE,capacity})+')',wrap);
  return {probe:window[PROBE],listeners,callbacks,
    advance(at,run=true){
      now=at;if(!run)return;
      const f=[...callbacks.values()];callbacks.clear();
      for(const cb of f)cb(at);
    },
    hidden(val,at){now=at;document.hidden=val;listeners.get('visibilitychange')();},
    ctx(kind,target,at){
      now=at;
      listeners.get(kind)({target,preventDefault(){throw Error('observational listener touched event');}});
    }
  };
}
function normal(obj){return JSON.parse(JSON.stringify(obj));}
assert.deepEqual(quantiles([7,13,1,4]),{count:4,medianMs:5.5,p95Ms:13,p99Ms:13,maxMs:13});
assert.deepEqual(quantiles([]),{count:0,medianMs:null,p95Ms:null,p99Ms:null,maxMs:null});
const b=fake();
assert.equal(b.callbacks.size,0,'document navigation should not start the probe');
assert.equal(b.probe.snapshot(),null);
b.probe.start();assert.equal(b.callbacks.size,1);
const canvas={tagName:'CANVAS',id:'town3dCanvas',dataset:{townWebgl:'active'},isConnected:true};
b.advance(16);b.advance(32);b.advance(56); // 16,24
b.ctx('webglcontextlost',canvas,60);b.advance(72);b.advance(110);
b.ctx('webglcontextrestored',canvas,114);b.advance(126);b.advance(142);
b.hidden(true,147);b.advance(510);b.hidden(false,714);b.advance(750);b.advance(766);
b.ctx('webglcontextlost',canvas,770);b.advance(790);
canvas.isConnected=false;
b.advance(811);b.advance(827);b.advance(900); // real visible long interval, no hidden flag
const raw=normal(b.probe.snapshot());
assert.equal(b.listeners.size,0);assert.equal(b.callbacks.size,0);
assert.equal(raw.dropped,0);assert.equal(raw.delta.at(-1),73);
assert(!raw.delta.includes(608),'hidden or missed callback gap cannot be inferred as a single frame');
assert.deepEqual(raw.events.filter(e=>e.kind.startsWith('context')||e.kind==='lost-canvas-detached').map(e=>e.kind),
  ['contextlost','contextrestored','contextlost','lost-canvas-detached']);
assert.deepEqual(raw.flags.slice(0,6),[0,0,1,1,1,0]);
const origin=raw.timeOrigin, localCtx={windowStart:origin,windowEnd:origin+935};
const pull=summarize(raw,{...localCtx,observations:[{before:origin+9,after:origin+11,client:{timeOrigin:origin,stamp:10}}],
  diagnostics:[{kind:'cdp-sample',start:origin+45,end:origin+66},
    {kind:'existing-screenshot',start:origin+844,end:origin+866}],
  phaseMarks:[{at:origin+50,label:'town joystick'},{at:origin+720,label:'home'}]});
assert.equal(pull.status,'measured');assert.equal(pull.timing.boundaryGuardMs,2);
assert.equal(pull.coverage.hidden.observedMs,567);
assert.equal(pull.coverage.contextEvents.length,4);
assert.equal(pull.intervals.overlappingDiagnostic['cdp-sample'].count,2);
assert.equal(pull.intervals.overlappingDiagnostic['existing-screenshot'].maxMs,73);
assert.equal(pull.intervals.outsideKnownDiagnosticAndContext.maxMs,16);
assert.equal(pull.intervals.byPhaseWithoutKnownOverlap.home.maxMs,16);
assert.equal(pull.intervals.visible.maxMs,73);
const notAligned=summarize(raw,localCtx);
assert.equal(notAligned.status,'clock-uncertain');assert.equal(notAligned.intervals.outsideKnownDiagnosticAndContext,null);
const unsafe=summarize(raw,{...localCtx,observations:[
  {before:origin+100,after:origin+300,client:{timeOrigin:origin,stamp:200}}
]});
assert.equal(unsafe.status,'clock-uncertain');assert.equal(unsafe.timing.aligned,false);

// Conservative host trim must keep the original 30 min goal rather than
// including a stall with just one end inside or collecting beyond runtime.
const trim=summarize(raw,{...localCtx,windowStart:origin+20,windowEnd:origin+47,
  observations:[{before:origin+5,after:origin+5,client:{timeOrigin:origin,stamp:5}}]});
assert.equal(trim.intervals.visible.count,0);assert.equal(trim.status,'incomplete');
const small=fake(2);
small.probe.start();for(let i=1;i<=12;i++)small.advance(i*18);
const truncated=normal(small.probe.snapshot());
assert.equal(truncated.length,2);assert.equal(truncated.dropped,9);
assert.equal(summarize(truncated,{windowStart:origin,windowEnd:origin+220,
  observations:[{before:origin+5,after:origin+5,client:{timeOrigin:origin,stamp:5}}]}).status,'incomplete');
const overhead=fake(600);
overhead.probe.start();for(let i=1;i<=600;i++)overhead.advance(i*16.667);
const own=normal(overhead.probe.snapshot());
assert.equal(own.costs.length,2);
assert.equal(own.flags.filter(x=>x&2).length,4,'both sides of a cost probe are marked');
console.log('HOSTED_FRAME_PACING_STATIC_OK: quantiles, epoch guard, diagnostic windows, hidden breaks, loss/restore/remove, overflow, cost and clock uncertainty');
