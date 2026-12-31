/* Shared physical smart ball: existing 240 Hz solver + parent-only V5 transitions.
 * No storage, timers, DOM, RNG, external funds or market schedule. */
(function(g,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else g.__JUN_SMART_PHYSICAL_V1=a})(globalThis,function(){
'use strict';
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const sortJSON=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const A={ok:(x,m)=>{if(!x)throw Error(m||'スマートボールの状態が不正です')},equal:(a,b,m)=>{if(a!==b)throw Error(m||'スマートボールの状態が一致しません')},deepEqual:(a,b,m)=>{if(sortJSON(a)!==sortJSON(b))throw Error(m||'スマートボールの状態が一致しません')}};
function sha256(text){const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
 const a=new TextEncoder().encode(text),n=Math.ceil((a.length+9)/64)*64,b=new Uint8Array(n);b.set(a);b[a.length]=128;const dv=new DataView(b.buffer);dv.setUint32(n-8,Math.floor(a.length/0x20000000));dv.setUint32(n-4,(a.length*8)>>>0);const H=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]),w=new Uint32Array(64),rr=(x,r)=>(x>>>r)|(x<<(32-r));
 for(let o=0;o<n;o+=64){for(let i=0;i<16;i++)w[i]=dv.getUint32(o+4*i);for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=((rr(x,7)^rr(x,18)^(x>>>3))+w[i-16]+(rr(y,17)^rr(y,19)^(y>>>10))+w[i-7])>>>0;}let [a,b,c,d,e,f,g,h]=H;for(let i=0;i<64;i++){const t1=(h+(rr(e,6)^rr(e,11)^rr(e,25))+((e&f)^((~e)&g))+K[i]+w[i])>>>0,t2=((rr(a,2)^rr(a,13)^rr(a,22))+((a&b)^(a&c)^(b&c)))>>>0;h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}for(const [i,x]of [a,b,c,d,e,f,g,h].entries())H[i]=(H[i]+x)>>>0;}
 return Array.from(H,x=>x.toString(16).padStart(8,'0')).join('');}
const physical=(()=>{
  const bellDeck = {
    radius: 9, lane: 297, launchY: 334, bend: 46, bendY: 68, exitY: 353,
    pins: [
      [97, 46, 84, 123, 161, 200, 238],
      [130, 64, 103, 142, 181, 220],
      [177, 42, 101, 183, 242],
      [211, 61, 100, 184, 223],
      [253, 42, 81, 121, 163, 203, 242],
      [289, 103, 142, 181],
      [327, 46, 101, 142, 183, 238]
    ].flatMap(([y,...xs],row) => xs.map((x,i) => ({ x, y, r:4.5, color:(i+row)%4 }))),
    wings: [{ x:111, y:192, side:1 }, { x:173, y:192, side:-1 }],
    returnRail: [[31,360],[36,374],[61,382],[91,382]],
    wells: [
      { x:74, y:157, prize:2, ink:'#007473' }, { x:210, y:157, prize:2, ink:'#007473' },
      { x:142, y:220, prize:3, ink:'#b53a27' },
      { x:73, y:295, prize:2, ink:'#155492' }, { x:211, y:295, prize:2, ink:'#155492' }
    ]
  };

  // Presentation-only inventory: IDs mirror the native left/return ledger.
  // A received return retains its queue ID, and never increments left itself.
  function makeBellTray(d, initial=30) {
    const radius=d.radius*.77, pitch=radius*2+.24, capacity=18;
    const bounds={left:73,right:254,back:363,front:401};
    const model={stock:Array.from({length:initial},(_,i)=>i+1),bodies:[],contacts:0,overflow:0,lastReceivedId:0,received:0};
    let issued=initial, active=0;
    const {stock,bodies}=model;
    const shown=Math.min(capacity,initial);
    for(let i=0;i<shown;i++) {
      bodies.push({id:stock[stock.length-shown+i],x:bounds.right-radius-2-Math.floor(i/2)*pitch,
        y:374+(i%2)*pitch,vx:0,vy:0,spin:0});
    }
    const remove=id=>{const i=bodies.findIndex(b=>b.id===id);if(i>=0){bodies.splice(i,1);active=Math.max(active,120);}};
    const issue=()=>++issued;
    const consume=()=>{const id=stock.shift();remove(id);return id;};
    const deposit=n=>{const ids=[];for(let i=0;i<n;i++){const id=stock.pop();remove(id);ids.push(id);}return ids;};
    const receive=b=>{
      // The native FIFO rail has reached its existing exit; move the same ID into the tray.
      stock.push(b.viewId);model.lastReceivedId=b.viewId;model.received++;
      const [x,y]=d.returnRail[d.returnRail.length-1];
      bodies.push({id:b.viewId,x,y,vx:Math.min(94,Math.max(34,b.speed)),vy:0,spin:b.dist/d.radius});
      active=Math.max(active,240);
    };
    function step(feed) {
      if(!active&&bodies.length<=capacity)return;
      if(active>0)active--;
      const reserved=feed&&stock.length?stock[0]:0, visible=bodies.filter(b=>b.id!==reserved);
      const dt=1/120, overflow=visible.length>capacity;
      for(const b of visible){
        b.vx=(b.vx+49*dt)*.985;b.vy=(b.vy+12*dt)*.975;
        b.x+=b.vx*dt;b.y+=b.vy*dt;b.spin+=b.vx*dt/radius;
      }
      const walls=b=>{
        if(b.x<bounds.left+radius){b.x=bounds.left+radius;b.vx=Math.abs(b.vx)*.22;}
        if(b.y<bounds.back+radius){b.y=bounds.back+radius;b.vy=Math.abs(b.vy)*.22;}
        if(b.y>bounds.front-radius){b.y=bounds.front-radius;b.vy=-Math.abs(b.vy)*.22;}
        if(!overflow&&b.x>bounds.right-radius){b.x=bounds.right-radius;b.vx=-Math.abs(b.vx)*.18;}
      };
      // A small finite-disc contact system, confined to the visible collection basin.
      // Fixed steps, no random numbers, no access to the board's prize/clock/wallet state.
      for(let iteration=0;iteration<12;iteration++){
        for(const b of visible)walls(b);
        for(let i=0;i<visible.length;i++)for(let j=0;j<i;j++){
          const a=visible[j],b=visible[i],dx=b.x-a.x,dy=b.y-a.y,dist2=dx*dx+dy*dy,gap=2*radius;
          if(dist2>=gap*gap)continue;
          const dist=Math.sqrt(dist2),nx=dist?dx/dist:1,ny=dist?dy/dist:0;
          const move=(gap-dist+.0001)*.5;
          a.x-=nx*move;a.y-=ny*move;b.x+=nx*move;b.y+=ny*move;
          const closing=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
          if(closing>0){
            const impulse=closing*.66;
            a.vx-=nx*impulse;a.vy-=ny*impulse;b.vx+=nx*impulse;b.vy+=ny*impulse;
            if(iteration===0&&closing>3)model.contacts++;
          }
        }
      }
      for(const b of visible)walls(b);
      // Covered storage is connected to the right lip. Only a real inventory ball
      // crossing the lip leaves the visible basin; it is still in stock, not a new payout.
      if(overflow){
        for(const b of visible)if(bodies.filter(q=>q.id!==reserved).length>capacity&&b.x-radius>=bounds.right){
          remove(b.id);model.overflow++;
        }
      }
      if(!active&&bodies.length<=capacity)for(const b of bodies)b.vx=b.vy=0;
    }
    return {model,issue,receive,consume,deposit,step};
  }
  function bellTrayView(s) {
    const feedId=s.feed>0&&s.left>0?s.tray.stock[0]:0;
    const balls=s.tray.bodies.filter(b=>b.id!==feedId);
    return {balls,feedId,covered:s.tray.stock.length-balls.length-(feedId?1:0)};
  }

  function createBellSession(mode, cue = () => {}, initial=30) {
    const d = bellDeck, radius = d.radius, hz = 240, dt = 1/hz;
    const tray=makeBellTray(d,initial);
    const s = {
      mode, phase:mode === 'preview' ? 'preview' : 'live', ticks:0, reason:'',
      left:initial, bank:0, shots:0, hits:0, won:0, missed:0, unresolved:0,
      balls:[], drops:[], wings:d.wings.map(w=>({...w})), returns:[], pending:0, feed:0, held:false, power:0, rod:0,
      tip:Math.PI/2 + .17, slider:{ x:142, y:171, r:5.6, vx:0 }, pulse:[], last:'', lastAt:0, tray:tray.model
    };
    let remainder = 0, deadline = 0, drawnAt = 0, impulseAt = -100, nextReturn = 0;
    if(mode==='paid')s.ids={initial,consumed:[],bank:[],wins:[]};
    const moveWings = angle => {
      const a = .42 + .36 * Math.sin(angle);
      const sin = Math.sin(a), cos = Math.cos(a);
      const tipV = .36 * 3.45 * 14 * Math.cos(angle);
      for (const w of s.wings) {
        w.x1=w.x+w.side*14*sin; w.y1=w.y+14*cos;
        w.vx=w.side*cos*tipV; w.vy=-sin*tipV;
      }
    };
    moveWings(0);
    const activeBalls = () => s.balls.length || s.returns.length;
    const queueReturn = (n, sourceShotId) => {
      // An earned ball is available to shoot/deposit only at the tray exit.
      nextReturn = Math.max(nextReturn, s.ticks+1);
      s.pending += n;
      for (let i=0; i<n; i++) {
        s.returns.push({at:nextReturn, dist:0, speed:48, x:d.returnRail[0][0], y:d.returnRail[0][1], viewId:tray.issue(), sourceShotId});
        nextReturn += 72;
      }
    };
    const rail = d.returnRail.slice(1).map(([x,y],i) => {
      const [sx,sy]=d.returnRail[i];
      return {sx,sy,dx:x-sx,dy:y-sy,length:Math.hypot(x-sx,y-sy)};
    });
    const railLength = rail.reduce((len,r)=>len+r.length,0);
    // Gravity and drag along the return track, separate from the pin board.
    const stepReturns = () => {
      for (const b of s.returns) {
        if (b.at > s.ticks) break;
        let remaining=b.dist, seg=0;
        while (seg<rail.length && remaining>=rail[seg].length) remaining-=rail[seg++].length;
        if (seg===rail.length) continue;
        const r=rail[seg];
        b.speed+=(34 + 280*r.dy/r.length - .9*b.speed)*dt;
        b.dist+=b.speed*dt;
        b.x=r.sx+r.dx*remaining/r.length;
        b.y=r.sy+r.dy*remaining/r.length;
      }
      while (s.returns.length && s.returns[0].dist>=railLength) {
        const b=s.returns.shift();
        s.pending--; s.left++;
        tray.receive(b);
        cue('return');
      }
    };
    const say = line => { s.last = line; s.lastAt = s.ticks; };
    const inLane = () => s.balls.some(b => b.track !== undefined);
    s.ready = () => s.phase === 'live' && s.left > 0 && s.feed === 1 && !inLane();
    s.press = () => {
      if (s.held || !s.ready()) return false;
      s.held = true;
      drawnAt = s.ticks;
      return true;
    };
    s.cancel = () => {
      if (!s.held) return;
      s.held = false;
      s.power = s.rod = 0;
    };
    s.release = (accessible = false) => {
      if (!s.held || !s.ready()) return false;
      if (!accessible && s.ticks - drawnAt < 12) {
        s.cancel();
        say('少し長く押して、離そう');
        return false;
      }
      // The stop preloads the spring. Compression sets the striking rod's
      // initial displacement, not a destination, prize or precomputed path.
      if (accessible) s.power = .58;
      s.held = false;
      s.left--;
      const tokenId=tray.consume();
      s.shots++;
      if(s.ids)s.ids.consumed.push({shotId:s.shots,tokenId});
      s.feed = 0;
      s.rod = s.power;
      s.balls.push({ id:s.shots, x:d.lane, y:d.launchY, track:0, speed:0,
        compression:.014 + .016*s.power, rodV:0, spin:0 });
      s.power = 0;
      return true;
    };
    s.deposit = () => {
      if (s.phase !== 'live' || (mode !== 'free' && mode !== 'paid') || s.held || s.left < 2) return;
      const count = Math.min(5, s.left - 1);
      s.left -= count;
      const ids=tray.deposit(count);
      if(s.ids)s.ids.bank.push(...ids);
      s.bank += count;
      say(count + '球を預けたよ。預け' + s.bank + '球');
      cue('deposit');
    };
    s.finish = (reason = '終了') => {
      if (s.phase !== 'live') return;
      s.cancel();
      s.reason = reason;
      s.phase = activeBalls() ? 'draining' : 'over';
      deadline = s.ticks + hz*15;
    };
    const strike = (b, x, y, r, vx = 0, vy = 0, other = null) => {
      const dx = b.x - x, dy = b.y - y, gap = radius + r;
      const n2 = dx*dx + dy*dy;
      if (n2 >= gap*gap) return;
      const n = Math.sqrt(n2);
      const nx = n ? dx/n : 1, ny = n ? dy/n : 0;
      const share = other ? .5 : 1;
      const move = (gap - n + .001)*share;
      b.x += nx*move; b.y += ny*move;
      if (other) { other.x -= nx*move; other.y -= ny*move; }
      const closing = (vx - b.vx)*nx + (vy - b.vy)*ny;
      if (closing <= 0) return;
      const kick = closing * (other ? 1.76 : 1.51)*share;
      b.vx += nx*kick; b.vy += ny*kick;
      if (other) { other.vx -= nx*kick; other.vy -= ny*kick; }
      if (closing > 90 && s.ticks - impulseAt >= 14) {
        impulseAt = s.ticks;
        cue('tick', closing);
      }
    };
    const launchTrack = b => {
      // SI spring / rod. Four 960 Hz substeps, then a single contact impulse.
      if (b.compression > 0) {
        for (let i=0; i<4 && b.compression>0; i++) {
          b.rodV += (164*b.compression - .39*b.rodV) / .032 / 960;
          b.compression -= b.rodV/960;
          s.rod = clamp((b.compression - .014)/.016, 0, 1);
          if (b.compression <= 0) {
            b.speed = 520 * 1.52 * .032 / (.032+.0065) * b.rodV;
            cue('launch', b.speed);
          }
        }
        return;
      }
      const straight = d.launchY - d.bendY;
      const slope = clamp((b.track - straight)/d.bend, 0, Math.PI/2);
      b.speed -= (410*Math.cos(slope) + .085*b.speed)*dt;
      b.track += b.speed*dt;
      b.spin -= b.speed*dt/radius;
      if (b.track < straight) {
        b.y = d.launchY - b.track;
      } else {
        const theta = Math.min(s.tip, (b.track - straight)/d.bend);
        b.x = d.lane - d.bend * (1 - Math.cos(theta));
        b.y = d.bendY - d.bend * Math.sin(theta);
        // The rocking guide ends at the same angle drawn at the rail tip.
        if (theta >= s.tip) {
          b.vx = -b.speed * Math.sin(theta);
          b.vy = -b.speed * Math.cos(theta);
          delete b.track;
        }
      }
    };
    const step = () => {
      s.ticks++;
      if ((mode === 'timed'||mode === 'paid') && s.ticks === hz*60) s.finish('時間切れ');
      if (s.held) s.rod = s.power = Math.min(1, (s.ticks - drawnAt)/(hz*.95));
      if (s.phase === 'live' && s.left && !inLane())
        s.feed = Math.min(1, s.feed + 1/(s.shots ? 72 : 120));
      const angle = s.ticks*dt*3.45;
      s.tip = Math.PI/2 + .17 + .16*Math.sin(angle*.83);
      s.slider.x = 142 + Math.sin(angle)*23;
      s.slider.vx = Math.cos(angle)*23*3.45;
      moveWings(angle);
      if (s.pending) stepReturns();
      while (s.drops.length && s.ticks - s.drops[0].at > 72) s.drops.shift();
      for (const b of s.balls) {
        if (b.track !== undefined) { launchTrack(b); continue; }
        b.vy += 410*dt;
        b.vx *= 1 - .16*dt;
        b.x += b.vx*dt; b.y += b.vy*dt;
        b.spin += b.vx*dt/radius;
        if (b.x < 19) { b.x = 19; b.vx = Math.abs(b.vx)*.53; }
        if (b.x > 265) { b.x = 265; b.vx = -Math.abs(b.vx)*.53; }
        if (b.y < 19) { b.y = 19; b.vy = Math.abs(b.vy)*.4; }
        for (const p of d.pins) strike(b, p.x, p.y, p.r);
        strike(b, s.slider.x, s.slider.y, s.slider.r, s.slider.vx);
        for (const w of s.wings) {
          const dx=w.x1-w.x, dy=w.y1-w.y;
          const u=clamp(((b.x-w.x)*dx+(b.y-w.y)*dy)/196,0,1);
          strike(b,w.x+u*dx,w.y+u*dy,3.5,u*w.vx,u*w.vy);
        }
      }
      for (let i=0; i<s.balls.length; i++) {
        const b = s.balls[i];
        if (b.track !== undefined) continue;
        for (let j=0; j<i; j++) {
          const a = s.balls[j];
          if (a.track === undefined) strike(b, a.x, a.y, radius, a.vx, a.vy, a);
        }
      }
      // A slow pass over a well is captured. Pins, moving stud, artwork and
      // the settling animation cannot award a ball. Each ball exits once.
      for (let i=s.balls.length-1; i>=0; i--) {
        const b = s.balls[i];
        if (b.track !== undefined) continue;
        const mouth = clamp(10.2 - Math.hypot(b.vx, b.vy)*.012, 4.8, 10.2);
        const k = d.wells.findIndex(w => (w.x-b.x)**2 + (w.y-b.y)**2 < mouth*mouth);
        if (k < 0 && b.y < d.exitY) continue;
        s.balls.splice(i,1);
        s.drops.push({ ...b, k, at:s.ticks });
        if (k >= 0) {
          const n = d.wells[k].prize;
          s.pulse[k] = s.ticks;
          s.hits++; s.won += n; queueReturn(n,b.id);
          if(s.ids)s.ids.wins.push({shotId:b.id,well:k,n,ids:s.returns.slice(-n).map(q=>q.viewId)});
          say('入賞！ ' + n + '球を払い出し中');
          cue('bell', n);
        } else {
          s.missed++;
          say('はずれ。強さを変えてみよう');
          cue('drain');
        }
      }
      if (s.phase === 'live' && !s.left && !activeBalls()) s.finish('持ち球終了');
      if (s.phase === 'draining' && s.ticks >= deadline && s.balls.length) {
        s.unresolved = s.balls.length;
        s.balls.length = 0;
      }
      if (s.phase === 'draining' && !activeBalls()) s.phase = 'over';
      if (s.ticks%2===0) tray.step(s.feed>0);
    };
    s.advance = elapsed => {
      if (elapsed <= 0 || !Number.isFinite(elapsed)) return;
      remainder += elapsed*hz;
      while (remainder + 1e-9 >= 1 && (s.phase === 'live' || s.phase === 'draining')) {
        remainder--;
        step();
      }
    };
    return s;
  }


return {bellDeck,makeBellTray,bellTrayView,createBellSession};})();
const R=(()=>{const {createBellSession,bellDeck}=physical;
const INITIAL=10,COST=20,HZ=240,MAX_TICKS=240*180;
const enc=x=>JSON.stringify(x),clone=x=>JSON.parse(enc(x)),digest=x=>sha256(enc(x));
const allowed=new Set(['press','release','accessible','cancel','deposit','finish']);
const plain=s=>clone(s);
function audit(s){
  A.equal(s.left,s.tray.stock.length);A.equal(s.bank,s.ids.bank.length);A.equal(s.pending,s.returns.length);A.equal(s.shots,s.ids.consumed.length);A.equal(s.hits,s.ids.wins.length);
  const partitions={held:s.tray.stock,bank:s.ids.bank,consumed:s.ids.consumed.map(x=>x.tokenId),pending:s.returns.map(x=>x.viewId)};
  const all=Object.values(partitions).flat(),issued=INITIAL+s.won;
  A.equal(all.length,issued);A.equal(new Set(all).size,issued);A.ok(all.every(i=>Number.isSafeInteger(i)&&i>=1&&i<=issued));
  A.equal(s.left+s.bank+s.shots+s.pending,issued);
  A.ok(s.balls.every(b=>s.ids.consumed[b.id-1]?.shotId===b.id));
  A.equal(s.ids.wins.reduce((n,w)=>n+w.n,0),s.won);
  const wonIds=s.ids.wins.flatMap(w=>{A.equal(w.n,bellDeck.wells[w.well].prize);A.equal(w.ids.length,w.n);A.ok(s.ids.consumed[w.shotId-1]);return w.ids});
  A.equal(new Set(wonIds).size,s.won);A.ok(wonIds.every(id=>id>INITIAL&&id<=issued));
  A.equal(new Set(s.ids.wins.map(w=>w.shotId)).size,s.hits);
  for(const q of s.returns)A.ok(s.ids.wins.some(w=>w.shotId===q.sourceShotId&&w.ids.includes(q.viewId)));
  A.equal(new Set(s.tray.bodies.map(b=>b.id)).size,s.tray.bodies.length);A.ok(s.tray.bodies.every(b=>s.tray.stock.includes(b.id)));
  if(s.phase==='over'){A.equal(s.pending,0);A.equal(s.balls.length,0);A.equal(s.shots,s.hits+s.missed+s.unresolved);}
  return {issued,held:s.left,bank:s.bank,consumed:s.shots,pending:s.pending,payoutBalls:s.left+s.bank,partition:partitions};
}
function createRound(cue=()=>{}){
  const s=createBellSession('paid',cue,INITIAL),events=[];
  const advanceTicks=n=>{A.ok(Number.isSafeInteger(n)&&n>=0&&n<=MAX_TICKS&&s.ticks+n<=MAX_TICKS);for(let i=0;i<n&&s.phase!=='over';i++)s.advance(1/HZ);return s.ticks};
  const act=(kind)=>{
    A.ok(allowed.has(kind));A.ok(events.length<2048);
    if(s.phase!=='live')return false;
    const before=enc(plain(s));
    if(kind==='accessible'){if(s.press())s.release(true)}
    else if(kind==='finish')s.finish('終了');
    else s[kind]();
    if(enc(plain(s))===before)return false;
    events.push({tick:s.ticks,kind});audit(s);return true;
  };
  const snapshot=()=>{const a=audit(s),state=plain(s);return {version:1,initial:INITIAL,tick:s.ticks,events:clone(events),stateSHA:digest(state),phase:s.phase,ledger:a};};
  // Return a copy. The parent would own the authoritative event journal, not
  // the DOM, renderer, sound or the child frame.
  return Object.freeze({advanceTicks,act,snapshot,state:()=>plain(s)});
}
function resume(snapshot,cue=()=>{}){
  A.equal(snapshot.version,1);A.equal(snapshot.initial,INITIAL);A.ok(Array.isArray(snapshot.events)&&snapshot.events.length<=2048&&Number.isSafeInteger(snapshot.tick)&&snapshot.tick>=0&&snapshot.tick<=MAX_TICKS);
  // Replaying the short deterministic physical session is safer than setting
  // ball coordinates or injecting payout IDs. Replay is silent on restore.
  let replaying=true;const round=createRound((...args)=>{if(!replaying)cue(...args)});
  for(const e of snapshot.events){const at=round.state().ticks;A.ok(Number.isSafeInteger(e.tick)&&e.tick>=at&&e.tick<=snapshot.tick&&allowed.has(e.kind));round.advanceTicks(e.tick-at);A.equal(round.act(e.kind),true,'unknown or impossible action');}
  round.advanceTicks(snapshot.tick-round.state().ticks);A.deepEqual(round.snapshot(),snapshot,'replayed checkpoint must be identical');
  replaying=false;return round;
}
function candidatePayouts(snap){
  A.equal(snap.phase,'over');const q=resume(snap).snapshot();const n=q.ledger.payoutBalls;
  return {heldAndDeposited:n,oneToOne:n,twoBallsOneMedal:Math.floor(n/2),threeBallsTwoMedals:Math.floor(n*2/3)};
}
return {COST,INITIAL,HZ,MAX_TICKS,createRound,resume,candidatePayouts,audit,digest,clone};

})();
const E=(()=>{
const TARIFF=Object.freeze({id:'2balls-3medals-v1',cost:20,initial:10,seconds:60,medals:3,balls:2});
const integer=n=>Number.isSafeInteger(n)&&n>=0;
function conversion(n){A.ok(integer(n)&&n<=Number.MAX_SAFE_INTEGER/3);return Math.floor(n*3/2)}
function quote(cp){
 A.equal(cp.phase,'over');const r=R.resume(cp),s=r.state(),d=r.snapshot().ledger;
 A.equal(d.pending,0);A.equal(d.held+d.bank,d.payoutBalls);A.equal(d.issued,TARIFF.initial+s.won);
 const kind=d.consumed===0?'unused_cancel':'played';
 if(kind==='unused_cancel'){A.equal(d.issued,TARIFF.initial);A.equal(d.payoutBalls,TARIFF.initial);A.equal(s.won,0);}
 const amount=kind==='unused_cancel'?TARIFF.cost:conversion(d.payoutBalls);
 return {tariff:TARIFF.id,kind,cost:TARIFF.cost,amount,net:amount-TARIFF.cost,payoutBalls:d.payoutBalls,shots:d.consumed,checksum:cp.stateSHA};
}
return {TARIFF,conversion,quote};

})();
const X=(()=>{
const KEY='smartPhysicalV1',profileOK=s=>typeof s==='string'&&/^[0-9a-f]{24}$/.test(s),id=(profile,n)=>'smart-physical:'+profile+':'+n, whole=x=>Number.isSafeInteger(x)&&x>=0,d=s=>s.rpg?.[KEY]??{profile:null,next:1,active:null,last:null};
function inspect(s){A.equal(s.version,5);A.equal(s.gameMode,'free');A.equal(s.freeSaveHeadVersion,1);A.ok(whole(s.rpg?.medals)&&whole(s.lastSavedAt));const v=d(s);A.ok(Number.isSafeInteger(v.next)&&v.next>=1);return v;}
function bump(s){const t=R.clone(s);t.lastSavedAt++;return t;}
function begin(s,profile){const v=inspect(s);if(v.active||s.rpg.medals<E.TARIFF.cost||!profileOK(profile)||v.profile!==null&&v.profile!==profile)return {ok:false};const expectedID=id(profile,v.next),t=bump(s);t.rpg.medals-=E.TARIFF.cost;t.rpg[KEY]={profile,next:v.next+1,active:{id:expectedID,tariff:E.TARIFF.id,cost:E.TARIFF.cost,checkpoint:R.createRound().snapshot()},last:v.last};return {ok:true,next:t,receipt:{id:expectedID,cost:E.TARIFF.cost,tariff:E.TARIFF.id}};}
function checkpoint(s,expectedID,cp){const v=inspect(s);A.equal(v.active?.id,expectedID);A.equal(v.active.tariff,E.TARIFF.id);const prior=v.active.checkpoint;A.ok(cp&&Array.isArray(cp.events)&&cp.events.length<=2048&&Number.isSafeInteger(cp.tick)&&cp.tick<=R.MAX_TICKS);A.ok(cp.tick>=prior.tick);A.deepEqual(cp.events.slice(0,prior.events.length),prior.events);const p=R.resume(prior);for(const e of cp.events.slice(prior.events.length)){A.ok(e.tick>=p.state().ticks);p.advanceTicks(e.tick-p.state().ticks);A.ok(p.act(e.kind))}p.advanceTicks(cp.tick-p.state().ticks);A.deepEqual(p.snapshot(),cp);if(R.digest(cp)===R.digest(prior))return {ok:true,duplicate:true};const t=bump(s);t.rpg[KEY]={...v,active:{...v.active,checkpoint:R.clone(cp)}};return {ok:true,next:t};}
function settle(s,expectedID){const v=inspect(s);if(!v.active){if(v.last?.id===expectedID)return {ok:true,duplicate:true,receipt:R.clone(v.last)};return {ok:false}}if(v.active.id!==expectedID)return {ok:false};A.equal(v.active.tariff,E.TARIFF.id);const q=E.quote(v.active.checkpoint);const t=bump(s);A.ok(whole(t.rpg.medals+q.amount));t.rpg.medals+=q.amount;const receipt={id:expectedID,...q};t.rpg[KEY]={profile:v.profile,next:v.next,active:null,last:receipt};return {ok:true,next:t,receipt:R.clone(receipt)};}
return {KEY,begin,checkpoint,settle,id,profileOK};

})();
function validator(F,H){
const finite=x=>Number.isSafeInteger(x)&&x>=0;
const flat=(v,n)=>v&&Object.keys(v).sort().join(',')===n.split(',').sort().join(',');
const has=s=>s?.rpg&&Object.hasOwn(s.rpg,X.KEY);
const normal=s=>({...R.clone(s),freeSaveHeadVersion:1});
const promoted=s=>({...R.clone(s),freeSaveHeadVersion:2});
const id=X.id,validated=new Map();
function validateCheckpoint(p){const key=R.digest(p);if(validated.has(key))return;R.resume(p);if(validated.size>=16)validated.delete(validated.keys().next().value);validated.set(key,true);}
function head(s){
 const t=s?.rpg?.[X.KEY];A.equal(s.freeSaveHeadVersion,2);A.ok(finite(s.rpg.medals));A.ok(flat(t,'profile,next,active,last')&&X.profileOK(t.profile)&&Number.isSafeInteger(t.next)&&t.next>=2);
 if(t.active){const a=t.active;A.ok(flat(a,'id,cost,tariff,checkpoint'));A.equal(a.id,id(t.profile,t.next-1));A.equal(a.cost,R.COST);A.equal(a.tariff,E.TARIFF.id);const p=a.checkpoint;A.ok(flat(p,'version,initial,tick,events,stateSHA,phase,ledger'));A.equal(p.version,1);A.equal(p.initial,R.INITIAL);A.ok(finite(p.tick)&&p.tick<=R.MAX_TICKS&&p.events.length<=2048&&/^[0-9a-f]{64}$/.test(p.stateSHA));A.ok(['live','draining','over'].includes(p.phase));validateCheckpoint(p);}
 if(t.last){const a=t.last;A.ok(flat(a,'id,tariff,kind,cost,amount,net,payoutBalls,shots,checksum'));A.equal(a.id,id(t.profile,t.next-(t.active?2:1)));A.equal(a.cost,E.TARIFF.cost);A.equal(a.tariff,E.TARIFF.id);A.ok(finite(a.payoutBalls)&&finite(a.amount)&&finite(a.shots)&&/^[0-9a-f]{64}$/.test(a.checksum));A.equal(a.net,a.amount-a.cost);if(a.kind==='unused_cancel'){A.equal(a.shots,0);A.equal(a.payoutBalls,10);A.equal(a.amount,a.cost)}else{A.equal(a.kind,'played');A.ok(a.shots>0);A.equal(a.amount,E.conversion(a.payoutBalls))}}
 A.ok(t.active||t.last);return true;
}
// Existing legal FX tick only. No new timer, source of wall time, account,
// pending expiry or game-clock policy. Recompute the exact official engine
// transition on the current whole head; reject any other active mutation.
function exactExistingTick(a,b){
 A.ok(H.hasLink(a)&&H.hasLink(b),'no linked account requires no FX tick');
 const before=H.validateIntegrated(F,a),cmd={type:'tick'},expected=F.applyReviewed(a,F.token(before),cmd,null);
 expected.junTradeTickWall=b.junTradeTickWall;
 H.verify(F,a,expected,cmd); // native token/run/seed, wall monotonic, equity, wallet, journal
 expected.lastSavedAt=b.lastSavedAt;
 A.deepEqual(expected,b,'only exact existing natural market tick');return true;
}
function transition(a,b,mode){
 if(!a)return false;
 if(a.freeSaveHeadVersion===2){head(a);A.equal(b.freeSaveHeadVersion,2);head(b)}else{A.equal(a.freeSaveHeadVersion,1);A.ok(!has(a));A.equal(b.freeSaveHeadVersion,2);head(b)}
 const aa=a.rpg[X.KEY],bb=b.rpg[X.KEY],x=normal(a),y=normal(b);
 if(mode==='physical-restore'){A.ok(!aa?.active&&!bb.active);if(aa)A.deepEqual(aa,bb);return true;}
 if(aa)A.equal(aa.profile,bb.profile);
 if(aa&&R.digest(aa)===R.digest(bb)){
  if(!aa.active)return true; // Settled receipt remains exact; ordinary future play remains possible.
  const unchanged=R.clone(x);unchanged.lastSavedAt=y.lastSavedAt;if(R.digest(unchanged)===R.digest(y))return true;return exactExistingTick(x,y);
 }
 let op;
 if(!aa?.active&&bb.active)op=X.begin(x,bb.profile);
 else if(aa?.active&&bb.active)op=X.checkpoint(x,aa.active.id,bb.active.checkpoint);
 else if(aa?.active&&!bb.active)op=X.settle(x,aa.active.id);
 else return false;
 A.ok(op.ok&&!op.duplicate&&op.next);op.next.lastSavedAt=y.lastSavedAt;A.deepEqual(op.next,y,'only exact physical transition');return true;
}
return {head,transition,promoted,exactExistingTick};

}
function planRestore(current,target,allowed){if(!allowed||!target||target.version!==5||target.gameMode!=='free')return {ok:false};const a=current.rpg?.[X.KEY],b=target.rpg?.[X.KEY];if(a?.active||b?.active)return {ok:false};if(a&&current.freeSaveHeadVersion!==2||b&&target.freeSaveHeadVersion!==2)return {ok:false};if(!a&&!b)return {ok:true,next:R.clone(target),mode:null};const next=R.clone(target);if(!next.rpg)next.rpg={};if(a)next.rpg[X.KEY]=R.clone(a);next.freeSaveHeadVersion=2;return {ok:true,next,mode:'physical-restore'};}
return Object.freeze({bellDeck:physical.bellDeck,makeBellTray:physical.makeBellTray,bellTrayView:physical.bellTrayView,createBellSession:physical.createBellSession,round:R,economy:E,authority:X,validator,planRestore,sha256,clone:R.clone,record:s=>s?.rpg?.[X.KEY]||null});
});
