const assert=require('node:assert/strict');
require('../src/cabinet_show_director.js');
const {plan,createPlayer}=globalThis.__JUN_CABINET_SHOW;
const p=(cue,more={})=>plan({machine:'pachinko',stage:'signal',sequence:7,cue,...more});
const s=(outcome,more={})=>plan({machine:'slot',stage:'settled',sequence:7,outcome,...more});

const quietSignals=new Set(), voices=new Set();
const tierNames=new Set(), marks=new Set(), stories=new Set(), gimmicks=new Set();
for(let sequence=0;sequence<12;sequence++) {
  const cases=[p({reachType:'normal_long'},{sequence}),p({reachType:'battle',color:'red'},{sequence}),
    p({reachType:'mash',goldCutin:true},{sequence}),p({}, {sequence,stage:'settled',outcome:{win:true,is3000:true}}),
    p({}, {sequence,stage:'settled',outcome:{win:true,isRevival:true}}),s({type:'AT_WIN'},{sequence})];
  for(const scene of cases) {
    tierNames.add(scene.tier);marks.add(scene.mark); stories.add(scene.story);
    assert.ok(scene.events.length>=1 && scene.events.length<=3);
    assert.ok(scene.duration<=1400 && scene.duration>scene.events.at(-1).at);
    assert.ok(scene.events.filter(e=>e.voice).length<=1);
    for(const e of scene.events) {
      if (e.gimmick) gimmicks.add(e.gimmick);
      if (e.voice) {
        voices.add(e.actor+':'+e.voice);
        assert.notEqual(e.actor,e.opponent);
        if (scene.verdict!=='win') assert.notEqual(e.voice,'triumph');
      }
      assert.ok(!/[%％]|信頼度|勝率/.test(e.text));
      if (scene.verdict==null) assert.ok(!/(確定|成立|大当り)/.test(e.text));
    }
  }
}
assert.deepEqual([...tierNames],['normal','red','gold','crest']);
assert.equal(marks.size,4);
assert.ok(stories.size>=5 && gimmicks.size>=4 && voices.size>=10);
assert.equal(p({color:'white',reachType:'none'}),null);
assert.equal(p({color:'rainbow'}).tier,'gold');
const hostile={get outcome(){throw Error('Signal read hidden result');}};
for (const machine of ['pachinko','slot']) {
  assert.doesNotThrow(()=>plan(Object.defineProperty({machine,stage:'signal',cue:{tell:'freeze',goldCutin:true}},
    'outcome',Object.getOwnPropertyDescriptor(hostile,'outcome'))));
}
assert.equal(p({color:'gold'}, {stage:'settled',outcome:{win:false,is3000:true}}).tier,'normal');
assert.equal(p({color:'white'}, {stage:'settled',outcome:{win:false}}),null);
assert.equal(p({}, {stage:'settled',outcome:{is3000:true}}),null);
assert.equal(s({type:'CZ_FAKE_LOSE',pay:0,atAdd:999,czWin:true}).verdict,null);
assert.equal(s({type:'AT_RARE',atAdd:5}).tier,'red');
assert.equal(s({type:'AT_RARE',atAdd:22}).tier,'gold');
for(const type of ['MISS','AT_BELL','BELL','REPLAY','AT_REPLAY']) assert.equal(s({type,pay:99}),null);
assert.equal(s({type:'CZ_STEP',cutin:3},{fast:true}),null);
assert.equal(p({color:'gold'}, {fast:true}),null);
for(const scene of [p({color:'gold'},{quiet:true}),s({type:'GOD'},{fast:true}),s({type:'AT_RARE',atAdd:20},{fast:true})]) {
  assert.equal(scene.events.length,1);
  const [e]=scene.events;assert.equal(e.motion,'still'); assert.equal(e.voice,null);assert.equal(e.gimmick,null);
  quietSignals.add(scene.tier);
}
assert.equal(quietSignals.size,2);

// Repeated signal/late lower cue cannot restart a completed or upgraded scene.
let outputs=[];
const player=createPlayer((e,scene)=>outputs.push([scene.id,e.kind]));
const red=p({color:'red',reachType:'battle'}),gold=p({goldCutin:true,reachType:'mash'});
assert.equal(player.play(red),true);assert.equal(player.play(red),false);
assert.equal(player.snapshot().beat,'intro');player.tick(265);assert.equal(player.snapshot().beat,'story');
assert.equal(player.play(gold),true);assert.equal(player.play(red),false);
player.tick(220);assert.equal(player.snapshot().tier,'gold');assert.equal(player.snapshot().beat,'story');
assert.equal(player.cancel(),true);player.tick(1e6);assert.equal(player.snapshot(),null);
assert.equal(player.play(gold),false);
assert.equal(player.play(s({type:'BIG'})),true);
const count=outputs.length; player.tick(1e6);assert.equal(outputs.length,count);assert.equal(player.snapshot(),null);
let callbackCount=0;
const self=createPlayer(e=>{callbackCount++;if(e.kind==='story')self.cancel()});
self.play(gold);self.tick(800);assert.equal(callbackCount,2);assert.equal(self.snapshot(),null);

// Keep the camera axis as the original pair takes turns speaking, but
// a cut to a guest (灯里 in 桟橋の連結) retains the normal guest framing.
const freight = p({reachType:'mash',goldCutin:true},{sequence:3});
const handoff = createPlayer();
assert.equal(freight.story,'freight');
handoff.play(freight);
assert.deepEqual([handoff.snapshot().actor,handoff.snapshot().screenRight],['akari','kurogane']);
handoff.tick(220);
assert.deepEqual([handoff.snapshot().actor,handoff.snapshot().opponent,handoff.snapshot().screenRight,handoff.snapshot().voice],
  ['kurogane','akari','kurogane','brace']);
const bridgeGuest = Array.from({length:12},(_,sequence)=>p({reachType:'mash',color:'red'},{sequence}))
  .find(scene=>scene.story==='bridge'&&scene.events[1]?.actor==='akari');
assert.ok(bridgeGuest,'guest fixture');
const guest = createPlayer();
guest.play(bridgeGuest);guest.tick(265);
assert.equal(guest.snapshot().screenRight,null);

// No RNG or time read in either plan or playback.
const saveRandom=Math.random, saveNow=Date.now;
try {
  Math.random=Date.now=()=>{throw Error('Unexpected randomness or wall clock');};
  const cp=plan({machine:'pachinko',stage:'signal',cue:{color:'red'},sequence:24});
  const anim=createPlayer();anim.play(cp);anim.tick(180);anim.cancel();
}finally{Math.random=saveRandom;Date.now=saveNow}

console.log('CABINET_SHOW_DIRECTOR_OK', [...tierNames].join('/'), stories.size+' stories',gimmicks.size+' physical cues', voices.size+' distinct observed lines');
