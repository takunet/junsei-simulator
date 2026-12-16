const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const html=process.env.CABINET_HTML||path.join(__dirname,'../index.html');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 try{
  const p=await b.newPage({viewport:{width:390,height:800}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('http://localhost/',r=>r.fulfill({path:html,contentType:'text/html; charset=utf-8'}));
  await p.goto('http://localhost/',{waitUntil:'domcontentloaded'});
  const witness=await p.evaluate(async()=>{
   const bank=window.__JUN_CABINET_VOICE,art=window.__JUN_SHOW_CAST;
   const actor='akari', key=['advance','brace','triumph'].sort((a,b)=>bank.duration(actor,b)-bank.duration(actor,a))[0];
   const ctx=new AudioContext(), master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);await ctx.resume();
   const voice=bank.create({core:{sfx:{ctx,master},getSave:()=>({settings:{sound:true}})}});
   try{
    if(!await voice.play(actor,key))throw Error('embedded voice did not start');
    const begin=ctx.currentTime, samples=[];
    while(ctx.currentTime-begin<bank.duration(actor,key)+.07){
     samples.push([ctx.currentTime-begin,voice.mouth(actor,key),voice.mouth('kurogane',key)]);
     await new Promise(r=>setTimeout(r,28));
    }
    voice.stop();
    const afterStop=voice.mouth(actor,key);
    const cv=document.createElement('canvas');cv.width=390;cv.height=115;
    const c=cv.getContext('2d');await art.ready();
    const render=(amount,reduced)=>{
      c.clearRect(0,0,390,115);art.draw(c,{x:0,y:0,w:390,h:115,actor,opponent:'kurogane',story:'rival',
        tier:'red',beat:'settle',progress:1,motion:'still',mouth:amount,reduced});
      return c.getImageData(0,0,390,115).data;
    };
    const delta=(a,b)=>a.reduce((n,v,i)=>n+(i%4!==3&&Math.abs(v-b[i])>10?1:0),0);
    return {duration:bank.duration(actor,key),post580:samples.filter(([t,a])=>t>.58&&a>.20).length,
      mute:samples.every(a=>a[2]===0)&&afterStop===0,normal:delta(render(0,false),render(.91,false)),
      quiet:delta(render(0,true),render(.91,true))};
   }finally{voice.dispose();await ctx.close();}
  });
  assert.ok(witness.duration>1.1&&witness.post580>4,'real embedded voice is still shaping the mouth after the old cutoff');
  assert.ok(witness.mute);assert.ok(witness.normal>4,'stable shot must still animate the speaking mouth');
  assert.equal(witness.quiet,0);assert.deepEqual(errors,[]);
  console.log('CABINET_VOICE_MOTION_OK',JSON.stringify(witness));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
