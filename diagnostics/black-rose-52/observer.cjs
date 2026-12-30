'use strict';
const assert=require('node:assert/strict');
// Only fixed browser contexts are instrumented with a deterministic deck sequence.
// All natural rows load exact product bytes, and do not alter Math.random.
function injectFixed(html){
 const once=(x,y)=>{assert.equal(html.split(x).length,2,'unique fixed hook');html=html.replace(x,y);};
 once('const suit = SUITS[Math.floor(Math.random() * 4)];','const suit = SUITS[Math.floor(window.__bacFixed.roll(Math.random()) * 4)];');
 once('const rank = RANKS[Math.floor(Math.random() * 13)];','const rank = RANKS[Math.floor(window.__bacFixed.roll(Math.random()) * 13)];');
 once('return { suit, rank, isRed, bjVal, bacVal };','const c={ suit, rank, isRed, bjVal, bacVal }; window.__bacFixed.card(c); return c;');
 return html;
}
// Isolated explicit fixtures: every original Math.random call still executes
// and is logged; return substitution only inside two drawCard roll expressions.
function setupFixed(sharedTime){
 let seed=0x421918d,rolls=[],consumed=[],cards=[],draws=[],active=false;
 // Stable fixed clock and global RNG for old/new; actual audio time remains native.
 if(!Number.isSafeInteger(sharedTime)||sharedTime<=0)throw Error('fixed shared clock required');
 Date.now=()=>sharedTime;
 Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed/4294967296;if(active)draws.push(x);return x;};
 window.__bacFixed={
  arm(s,v){seed=s;rolls=v.slice();draws=[];consumed=[];cards=[];active=true;},
  roll(real){if(!active)return real;if(!rolls.length)throw Error('fixture ran out of card rolls');const v=rolls.shift();consumed.push({real,used:v});return v;},
  card(c){if(active)cards.push({...c});},
  finish(){active=false;return {seed,remaining:rolls.length,consumed:consumed.slice(),cards:cards.slice(),draws:draws.slice()};}
 };
}
function installAudioObserver(){
 const sfx=window.__JUN_CORE.sfx;
 if(!sfx?.ctx||!window.AudioBufferSourceNode||typeof sfx.decodeCabinet!=='function')throw Error('actual WebAudio or decoding unavailable');
 const B=AudioBufferSourceNode.prototype,start=B.start,stop=B.stop,decode=sfx.decodeCabinet,bufferKeys=new WeakMap(),known=new WeakMap();
 const events=[],live=new Set();let seq=0;
 const emit=(kind,data={})=>events.push({kind,t:sfx.ctx.currentTime,...data});
 sfx.decodeCabinet=function(key,...args){
  const p=decode.call(this,key,...args);
  Promise.resolve(p).then(buf=>{if(buf&&typeof buf.getChannelData==='function')bufferKeys.set(buf,key);},()=>{});
  return p;
 };
 for(const name of ['playSceneBgm','stopSceneBgm','billFeed','jackpotFanfare','puchun']){
  const fn=sfx[name];if(typeof fn==='function')sfx[name]=function(...args){emit('method',{name,args});return fn.apply(this,args);};
 }
 B.start=function(...args){
  const ret=start.apply(this,args);
  const key=bufferKeys.get(this.buffer),id=++seq;
  if(key||this.loop){
   known.set(this,{id,key:key||null,loop:this.loop});if(key==='M45'&&this.loop)live.add(id);
   let peak=0;const pcm=this.buffer?.getChannelData(0);
   if(pcm)for(let i=0;i<pcm.length;i+=Math.max(1,Math.floor(pcm.length/4096)))peak=Math.max(peak,Math.abs(pcm[i]));
   emit('start',{id,key:key||null,loop:this.loop,ctx:this.context.state,peak,rate:this.buffer?.sampleRate||0});
   this.addEventListener('ended',()=>{live.delete(id);emit('ended',{id,key:key||null});},{once:true});
  }
  return ret;
 };
 B.stop=function(...args){
  const ret=stop.apply(this,args),k=known.get(this);
  if(k){const immediate=!args.length||Number(args[0])<=this.context.currentTime;if(immediate)live.delete(k.id);emit('stop',{...k,immediate});}
  return ret;
 };
 window.__bacAudioQA={read:()=>({events:events.slice(),activeCasino:[...live]})};
 return true;
}
if(require.main===module) {
 const fs=require('node:fs'),path=require('node:path'),D=__dirname,P=path.join(D,'../casino-baccarat-deck-candidate');
 for(const n of ['game_gambling-original.js','game_gambling.js']){
  const src=fs.readFileSync(path.join(P,n),'utf8'),x=injectFixed(src);assert(x.includes('window.__bacFixed.roll(Math.random())'));assert.equal(x.match(/window\.__bacFixed\.roll\(Math\.random\(\)\)/g).length,2);new Function(x);
 }
 console.log(JSON.stringify({oldNewHookAnchorCounts:[3,3],fixedActualRandomCallsRetained:true,naturalUnchanged:true,scope:'syntax and unique anchors only; actual WebAudio has not run'}));
}
module.exports={injectFixed,setupFixed,installAudioObserver};
