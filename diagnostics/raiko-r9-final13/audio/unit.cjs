'use strict';
const {test}=require('node:test'),A=require('node:assert/strict'),vm=require('node:vm');
const {installAudioOrigin,classify,analyze}=require('./audio-origin.cjs'),{verifyTrace}=require('./verify-trace.cjs');
test('keeps native return, original args and this, while recording context and end',async()=>{
 const evt=new Map,doc={hidden:false,visibilityState:'visible',getElementById:()=>null,addEventListener(k,f){evt.set(k,f)}};
 class Src extends EventTarget{constructor(ctx){super();this.context=ctx;this.loop=false;this.buffer=null;this.playbackRate={value:1}}start(...a){this.started=a;return 7}stop(...a){this.stopped=a;return 8}disconnect(...a){this.disconnected=a;return 9}}
 class Osc extends EventTarget{constructor(ctx){super();this.context=ctx}start(...a){this.started=a;return 7}stop(...a){this.stopped=a;return 8}disconnect(){return 9}}
 class Context {constructor(){this.currentTime=2;this.state='running'}createBufferSource(){return new Src(this)}createOscillator(){return new Osc(this)}decodeAudioData(){return this.promise}}
 const ctx=new Context;const raw={duration:1.25,numberOfChannels:1};ctx.promise=Promise.resolve(raw);
 let t=0;const s={seated:true,ctx,samples:{clink2:raw},playSample(){const src=this.ctx.createBufferSource();src.buffer=raw;this.source=src;return src.start(2.1)},stopCabinetSamples(){return this.source.stop(2.2)}};
 const win={AudioContext:Context,AudioBufferSourceNode:Src,OscillatorNode:Osc,__JUN_CORE:{sfx:s},__JUN_PACHI_MACHINE:{no:101}};
 const box=vm.createContext({window:win,document:doc,location:{pathname:'/game'},performance:{now:()=>++t},Error,EventTarget});
 vm.runInContext('('+installAudioOrigin.toString()+')()',box);const o=win.__qaExitOrigin;A.equal(o.installSfx(),true);A.strictEqual(ctx.decodeAudioData(new ArrayBuffer(0)),ctx.promise);await ctx.promise;await Promise.resolve();
 A.equal(s.playSample('clink2'),7);A.deepEqual(s.source.started,[2.1]);A.equal(s.stopCabinetSamples(),8);A.deepEqual(s.source.stopped,[2.2]);A.equal(s.source.disconnect(1),9);A.deepEqual(s.source.disconnected,[1]);s.source.dispatchEvent(new Event('ended'));
 o.mark('unit');const tr=o.snapshot();A.equal(tr.overflow,false);A.equal(tr.errors.length,0);const st=tr.events.find(x=>x.kind==='start'),end=tr.events.find(x=>x.kind==='ended');A.equal(st.sample,'samples/clink2');A.equal(st.decodeId,1);A.equal(st.route.machine,101);A.equal(st.route.seated,true);A.equal(st.chain.at(-1).method,'playSample');A.equal(end.id,st.id);A.ok(tr.events.some(x=>x.kind==='stop'&&x.id===st.id));
});
test('generic startBuffer is unresolved, cabinet/UI/conflicting frames distinct',()=>{
 A.equal(classify({stack:'at startBuffer (runtime:1)'}).label,'VOICE_UNRESOLVED');
 A.equal(classify({stack:'at playPachiLegacyStoryBeat (runtime:1)'}).label,'CABINET_STACK');
 A.equal(classify({stack:'at returnFromPachinkoHall (runtime:1)'}).label,'UI_ROUTE_STACK');
 A.equal(classify({stack:'at returnFromPachinkoHall\nat playPachiLegacyStoryBeat'}).label,'CONFLICTING_STACKS');
});
test('actual runner verifier separates click windows, end and legacy identity, without changing original result',()=>{
 const rt=seated=>({seated}),mark=(at,label,seated)=>({kind:'mark',at,label,route:rt(seated)}),click=(at,target,seated)=>({kind:'trusted-click',at,target,trusted:true,route:rt(seated)}),src=(id,at,st)=>({id,kind:'start',at,route:rt(false),tag:'buffer',bufferDuration:1.25,stack:st,chain:[]});
 const events=[mark(1,'before:#pachiFloorBtn',true),click(2,'pachiFloorBtn',true),mark(3,'after:#pachiFloorBtn',false),src(1,5,'at playPachiLegacyStoryBeat'),mark(6,'before:#subViewBackBtn',false),click(7,'subViewBackBtn',false),mark(8,'after:#subViewBackBtn',false),src(2,9,'at returnFromPachinkoHall'),{id:1,kind:'ended',at:11},{id:2,kind:'stop',at:12}];
 const legacy={overflow:false,events:[{id:10,kind:'start',at:5.1,seated:false,duration:1.25,method:'storyVoice'}]};
 const q={events,overflow:false,errors:[]};let a=analyze(q,legacy),b=verifyTrace({oldRoute:'NG'},{newTrace:q,oldTrace:legacy});A.equal(a.postExitCount,2);A.equal(a.postExit[0].region,'seat-exit-before-town');A.equal(a.postExit[1].region,'town-navigation-or-after');A.equal(b.postSeatBeforeTown,1);A.equal(b.postTown,1);A.equal(b.legacyPost,1);A.equal(b.strictOriginalStatus,'NG');A.equal(b.oldLinks[0].newId,1);
});
