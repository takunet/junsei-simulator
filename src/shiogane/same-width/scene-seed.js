'use strict';
(()=>{
const checkers=Object.freeze([-.49,.49].map((x,i)=>Object.freeze({side:i?'right':'left',
  x,z:3.02,width:.172,depth:.20,checkerY:-.125})));
const lift=Object.freeze({x:0,z:3.08,radius:.221});
const station=Object.freeze({x:lift.x,z:lift.z});
function generate({count=90,seed=7619,leads=false}={}){
  if(![60,90,120].includes(count))throw Error('unsupported physical inventory for half-width study');
  let word=seed>>>0;const rand=()=>((word=(Math.imul(word,1664525)+1013904223)>>>0)/4294967296);
  const base=[],carrier=[],weights=[
    [-.46,3.34,.19,.22],[.49,3.36,.18,.25],[-.44,3.61,.24,.125],
    [.39,3.60,.23,.132],[-.17,3.15,.12,.12],[.23,3.20,.15,.14],
    [-.613,3.54,.047,.23],[.60,3.48,.054,.20]
  ];
  function valid(p){
    return Math.abs(p.x)<.655&&p.z>2.953&&p.z<3.685&&
      !checkers.some(h=>Math.abs(p.x-h.x)<.113&&Math.abs(p.z-h.z)<.136)&&
      Math.hypot(p.x-lift.x,p.z-lift.z)>lift.radius;
  }
  if(leads)for(const x of [-.49,.49]){
    base.push({x:x+(rand()-.5)*.006,z:2.955+rand()*.002});
    carrier.push({x,z:2.441},{x,z:2.55});
  }
  const ground=count===60?36:count===90?43:48;
  for(let spin=0;spin<200000&&base.length<ground;spin++){
    const q=weights[Math.floor(rand()*weights.length)],a=rand()*2*Math.PI,t=Math.sqrt(rand());
    const p=spin<100000?{x:q[0]+Math.cos(a)*q[2]*t,z:q[1]+Math.sin(a)*q[3]*t}:
      {x:(rand()-.5)*1.30,z:2.96+rand()*.715};
    if(valid(p)&&!base.some(b=>Math.hypot(b.x-p.x,b.z-p.z)<.101))base.push(p);
  }
  if(base.length!==ground)throw Error('not enough stable distinct ground supports: '+base.length+'/'+ground);
  const items=base.map(p=>({...p,tier:0,stage:'main'})),depth=new Uint8Array(ground),skip=leads?2:0;
  for(let spin=0;spin<30000&&items.length<count;spin++){
    const i=skip+Math.floor(rand()*(ground-skip));if(depth[i]>2)continue;
    const p=base[i],a=rand()*Math.PI*2,r=.0025+rand()*.0015;
    const o={x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r};
    if(valid(o))items.push({...o,tier:++depth[i],stage:'main'});
  }
  if(items.length!==count)throw Error('not enough stable stacks');
  for(let spin=0;spin<20000&&carrier.length<8;spin++){
    const p={x:(rand()-.5)*1.23,z:2.390+rand()*.15};
    if(Math.abs(Math.abs(p.x)-.49)>.108&&Math.abs(p.x)>.12&&
      !carrier.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<.102))carrier.push(p);
  }
  if(carrier.length!==8)throw Error('not enough visible upper supports');
  return items.concat(carrier.map(p=>({...p,stage:'carrier'})));
}
globalThis.__LAB_EQUAL_SEED=Object.freeze({generate,checkers,lift,station});
})();
