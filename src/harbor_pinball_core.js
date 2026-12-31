/* Port lights pinball. Coordinates in logical pixels, time in seconds.
   Standalone: no game clock, wallet, save data, or shared random stream. */
(function (root) {
  'use strict';
  const rails = [];
  const rail = (x,y,x2,y2,r=3,kind='rail',arch=false) => rails.push({x,y,x2,y2,r,kind,arch});
  function arc(cx,cy,r,start) {
    const point = i => [cx+r*Math.cos(start+i*Math.PI/32),cy+r*Math.sin(start+i*Math.PI/32)];
    for (let i=0; i<16; i++) rail(...point(i),...point(i+1),3,'rail',true);
  }
  arc(110,111,100,Math.PI);
  rail(110,11,248,11,3,'rail',true);
  arc(248,113,102,Math.PI*1.5);
  rail(350,113,350,530);
  rail(312,119,312,530);
  rail(312,119,350,88,2,'gate');
  for (const x of [84,136,186,238]) rail(x,69,x,104,4);
  rail(10,111,10,409);
  for (const side of [1,-1]) {
    const x = n => side===1 ? n : 322-n;
    rail(x(10),409,x(26),438);
    rail(x(26),438,x(89),469);
    rail(x(10),160,x(35),225);
    rail(x(35),225,x(10),269);
    rail(x(55),344,x(89),420,4,'sling');
    rail(x(89),420,x(48),399,4);
    rail(x(48),399,x(55),344,4);
  }
  const bumpers = [{x:102,y:163,r:23},{x:220,y:163,r:23},{x:161,y:243,r:26}];
  const lanes = [110,161,212].map(x=>({x,y:88,r:14}));
  const table = {width:360,height:560,rails,bumpers,lanes};
  const H = 1/240;
  const ball = () => ({x:331,y:484,r:8,vx:0,vy:0});
  function flipper(side) {
    const a = {x:161-side*74,y:473,r:8,angle:.42,side,omega:0};
    position(a);
    return a;
  }
  function position(a) {
    a.x2 = a.x+a.side*58*Math.cos(a.angle);
    a.y2 = a.y+58*Math.sin(a.angle);
  }
  function create(emit=()=>{}) {
    const s = {
      phase:'ready',score:0,number:1,power:0,ball:ball(),flippers:[flipper(1),flipper(-1)],
      bumperFlash:bumpers.map(()=>0),railFlash:rails.map(()=>0),laneFlash:lanes.map(()=>0),
      lit:lanes.map(()=>false),multiplier:1,time:0,lastAward:0,awardFlash:0
    };
    let carry=0,pulling=false,drain=0,railSound=0;
    function award(points,event) {
      s.lastAward=points*s.multiplier;
      s.score+=s.lastAward;
      s.awardFlash=1;
      emit(event);
    }
    function cancelPull() {
      pulling=false;
      s.power=0;
      if (s.phase==='ready') s.ball.y=484;
    }
    function actuate(a,on) {
      const target = on ? -.58 : .42;
      const delta = on ? Math.max(target-a.angle,-15*H) : Math.min(target-a.angle,9*H);
      if (on && a.angle===.42) emit('flip');
      a.angle += delta;
      a.omega = a.side*delta/H;
      position(a);
    }

    // Capsule normal impulse using the angular velocity at the point of contact.
    function collide(a,i) {
      const b=s.ball,r=b.r+a.r;
      const ex=a.x2-a.x,ey=a.y2-a.y;
      const dx=b.x-a.x,dy=b.y-a.y;
      if (dx<Math.min(0,ex)-r || dx>Math.max(0,ex)+r ||
          dy<Math.min(0,ey)-r || dy>Math.max(0,ey)+r) return;
      if (a.kind==='gate' && (b.vy<0 || (ex*dy-ey*dx)>0)) return;
      const t=Math.max(0,Math.min(1,(dx*ex+dy*ey)/(ex*ex+ey*ey)));
      const x=dx-t*ex,y=dy-t*ey,dd=x*x+y*y;
      if (dd>=r*r || dd===0) return;
      const d=Math.sqrt(dd),nx=x/d,ny=y/d;
      b.x+=nx*(r-d);
      b.y+=ny*(r-d);
      const vn=b.vx*nx+b.vy*ny-(a.omega||0)*t*(ex*ny-ey*nx);
      if (vn>=0) return;
      const sling=a.kind==='sling' && nx*(161-a.x)>0 && vn< -45 && !s.railFlash[i];
      const k=a.arch ? .15 : a.side ? .56 : .68;
      const j=-vn*(1+k)+(sling?370:0);
      b.vx+=nx*j;
      b.vy+=ny*j;
      if (sling) {
        s.railFlash[i]=1;
        award(25,'sling');
      } else if (vn< -100 && railSound<=0) {
        railSound=.055;
        emit('rail');
      }
    }
    function move() {
      const b=s.ball,oldY=b.y;
      b.vx*=1-.085*H;
      b.vy+=(760-.085*b.vy)*H;
      b.x+=b.vx*H;
      b.y+=b.vy*H;
      for(let i=0;i<rails.length;i++) collide(rails[i],i);
      for(const a of s.flippers) collide(a,-1);
      for(let i=0;i<bumpers.length;i++) {
        const p=bumpers[i],dx=b.x-p.x,dy=b.y-p.y,r=b.r+p.r,dd=dx*dx+dy*dy;
        if (dd>=r*r || dd===0) continue;
        const d=Math.sqrt(dd),nx=dx/d,ny=dy/d;
        b.x=p.x+r*nx;
        b.y=p.y+r*ny;
        const vn=b.vx*nx+b.vy*ny;
        if(vn<0) {
          const j=-vn*1.72+(!s.bumperFlash[i]?310:0);
          b.vx+=nx*j;
          b.vy+=ny*j;
          if(!s.bumperFlash[i]) {
            s.bumperFlash[i]=1;
            award(100,'bumper');
          }
        }
      }
      const speed=Math.hypot(b.vx,b.vy);
      if(speed>1350) {b.vx*=1350/speed;b.vy*=1350/speed;}
      for(let i=0;i<lanes.length;i++) {
        const p=lanes[i];
        if(oldY<p.y && b.y>=p.y && Math.abs(b.x-p.x)<=p.r && !s.laneFlash[i]) {
          s.lit[i]=true;
          s.laneFlash[i]=1;
          if(s.lit.every(Boolean)) {
            award(650,'lane');
            s.multiplier=Math.min(5,s.multiplier+1);
            s.lit.fill(false);
          } else award(150,'lane');
        }
      }
      if(b.y>table.height+b.r) {
        s.phase='drain';
        drain=.85;
        emit('drain');
      }
    }
    function tick(buttons) {
      s.time+=H;
      railSound-=H;
      s.awardFlash=Math.max(0,s.awardFlash-H*2);
      for(const lights of [s.bumperFlash,s.railFlash,s.laneFlash]) {
        for(let i=0;i<lights.length;i++) if(lights[i]) lights[i]=Math.max(0,lights[i]-H*5);
      }
      actuate(s.flippers[0],buttons.left);
      actuate(s.flippers[1],buttons.right);
      if(s.phase==='ready' && pulling) {
        s.power=Math.min(1,s.power+H/.9);
        s.ball.y=484+32*s.power;
      } else if(s.phase==='play') move();
      else if(s.phase==='drain' && (drain-=H)<=0) {
        if(s.number===3) s.phase='over';
        else {
          s.number++;
          s.ball=ball();
          s.phase='ready';
          s.multiplier=1;
          s.lit.fill(false);
        }
      }
    }
    function step(dt,buttons={}) {
      if(s.phase==='over') return;
      if(s.phase==='ready') {
        if(pulling && !buttons.plunger) {
          s.phase='play';
          s.ball.vy=-(950+290*s.power);
          cancelPull();
          emit('launch');
        }
        pulling=s.phase==='ready' && !!buttons.plunger;
      }
      carry+=Math.max(0,Math.min(.1,dt));
      while(carry+1e-12>=H && s.phase!=='over') {tick(buttons);carry-=H;}
    }
    return {state:s,step,cancelPull};
  }
  root.HarborPinCore={create,table};
})(globalThis);
