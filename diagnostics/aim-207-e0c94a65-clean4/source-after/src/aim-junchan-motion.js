/* Deterministic visible reel phase; only accepted STOP reveals that target.
 * 78 rpm is an original physical-feel parameter below the 80-rpm spec
 * reference, not a measured I’m EX motor curve. No RNG or accounting. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.JunseiNormalSlotMotion=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const N=21, RUN_AT=0, READY_AT=360, RATE=78*N/60000, WAIT_MS=4100;
 const wrap=x=>((x%N)+N)%N;
 function travelled(age){
   const dt=Math.max(0,age-RUN_AT),span=READY_AT-RUN_AT;
   return dt<=span?RATE*dt*dt/(2*span):RATE*(dt-span/2);
 }
 function running(base,age){return wrap(base+travelled(age));}
 function sensorPosition(phase){return wrap(Math.ceil(phase-1e-10));}
 function planBrake(phase,target){
   const distance=wrap(target-phase);
   if(distance>5+1e-6)throw Error('stop target not reachable within 4 indexed slips');
   // Ease-out has zero final angular velocity; the tiny settling overshoot
   // is a visual cap animation, never a different registered symbol.
   const duration=Math.min(188,Math.max(36,Math.ceil(distance/RATE)));
   return {from:phase,target,distance,duration};
 }
 function brake(b,elapsed,quiet=false){
   const u=quiet?1:Math.max(0,Math.min(1,elapsed/b.duration));
   return u===1?{phase:b.target,settled:true}:{phase:wrap(b.from+b.distance*(1-(1-u)**2)),settled:false};
 }
 function settleBounce(age,quiet=false){return quiet||age<0||age>=120?0:Math.sin(age/120*Math.PI*2)*.84*(1-age/120);}
 function waitRemaining(previousStart,now){return previousStart===null?0:Math.max(0,WAIT_MS-(now-previousStart));}
 return Object.freeze({RUN_AT,READY_AT,RATE,WAIT_MS,travelled,running,sensorPosition,planBrake,brake,settleBounce,waitRemaining});
});
