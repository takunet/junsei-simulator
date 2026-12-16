/* Shio-gane reel presentation. It accepts resolved display cues only.
 * No physics, random draw, reward mutation, save, browser I/O, or remote art. */
((root)=>{
  'use strict';
  const tape=Object.freeze(['tide','medal','bolt','seven','anchor','orb','rail','bolt']);
  const W=380,H=230,PITCH=58,MAX_QUEUE=12;
  const schedule=Object.freeze({
    miss:Object.freeze({stops:[480,630,790],hold:285,faces:['tide','medal','rail'],label:'はずれ',tag:'停止',code:'01'}),
    satellite:Object.freeze({stops:[760,1130,1510],hold:650,faces:['seven','seven','seven'],label:'777　サテライトへ',tag:'サテライト',code:'77'}),
    orb:Object.freeze({stops:[615,810,1110],hold:490,faces:['orb','orb','orb'],label:'オーブ抽選',tag:'オーブ',code:'02'}),
    medals:Object.freeze({stops:[570,750,990],hold:460,faces:['medal','medal','medal'],label:'メダル供給',tag:'メダル',code:'03'})
  });
  const finite=Number.isFinite, clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const wrap=(n,m)=>((n%m)+m)%m;
  const mountStyle='position:relative;display:block;width:100%;max-width:520px;aspect-ratio:380/230;margin:0 auto;overflow:hidden;isolation:isolate;';
  function normalize(raw){
    if(!raw||typeof raw.id!=='string'||!/^[-A-Za-z0-9:_./]{1,112}$/.test(raw.id)||!Object.hasOwn(schedule,raw.kind))return null;
    return Object.freeze({id:raw.id,kind:raw.kind,lane:raw.lane==='left'||raw.lane==='right'?raw.lane:null,
      count:Number.isSafeInteger(raw.count)&&raw.count>0?Math.min(9999,raw.count):null});
  }
  // Integral of a smooth-step velocity ramp, constant spin and brake.
  // Position and speed are continuous, and velocity is exactly zero at both ends.
  function travel(u){
    const t=clamp(u,0,1),a=.22,d=.34,integral=q=>q*q*q-.5*q*q*q*q;
    const progress=t<=a?a*integral(t/a):t<=1-d?a*.5+t-a:1-d-a*.5+d*( (t-1+d)/d-integral((t-1+d)/d));
    return progress/(1-(a+d)*.5);
  }
  function track(req,initial){
    const spec=schedule[req.kind];
    const final=spec.faces.map((face,i)=>{
      const extra=(req.kind==='satellite'?3:2)+i;
      const index=tape.indexOf(face);
      return Math.floor(initial[i]/tape.length)*tape.length+index+
        (extra+Number(index<=wrap(initial[i],tape.length)))*tape.length;
    });
    return {req,spec,initial:initial.slice(),final,elapsed:0};
  }
  function viewOf(track,reduced){
    const {elapsed:t,spec,req,initial,final}=track, last=spec.stops.at(-1);
    const settled=t>=last,fx=settled?clamp((t-last)/Math.max(1,spec.hold),0,1):0;
    return {id:req.id,kind:req.kind,count:req.count,label:settled?spec.label:'リール回転中',settled,
      stopped:spec.stops.map(stop=>t>=stop),p:reduced?Number(settled):fx,
      lane:req.lane,offset:spec.stops.map((stop,i)=>t>=stop?final[i]:reduced?initial[i]:initial[i]+(final[i]-initial[i])*travel(t/stop))};
  }
  function createSequencer({reduced=false,onPresented,onSettled}={}){
    let t=null,last=null,closed=false,quiet=!!reduced,offset=[0,2,6];
    const pending=[],queuedIDs=new Set();
    function kickoff(){if(!t&&pending.length)t=track(pending.shift(),offset);}
    function enqueue(raw){
      if(closed)return {ok:false,reason:'disposed'};
      const req=normalize(raw);if(!req)return {ok:false,reason:'invalid-cue'};
      if(queuedIDs.has(req.id))return {ok:false,reason:'duplicate-cue'};
      if(queuedIDs.size>=4096)return {ok:false,reason:'visit-capacity'};
      if(pending.length+(t?1:0)>=MAX_QUEUE)return {ok:false,reason:'queue-full'};
      pending.push(req);queuedIDs.add(req.id);kickoff();return {ok:true};
    }
    function step(ms){
      if(closed)return;
      let remaining=finite(ms)?Math.max(0,ms):0;
      const delivered=[];
      const settle=()=>{
        if(t&&!t.announced&&t.elapsed>=t.spec.stops.at(-1)){
          t.announced=true;delivered.push(['settled',t.req]);
        }
      };
      while(t&&remaining>=0){
        const cap=t.spec.stops.at(-1)+t.spec.hold,left=cap-t.elapsed;
        if(remaining<left){t.elapsed+=remaining;settle();break;}
        remaining-=left;t.elapsed=cap;settle();offset=t.final.slice();last=viewOf(t,quiet);
        delivered.push(['presented',t.req]);
        t=null;kickoff();
        if(remaining===0)break;
      }
      for(const [name,item] of delivered)if(!closed){
        if(name==='settled')onSettled?.(item);
        else onPresented?.(item);
      } // presentation acknowledgements, never payout
    }
    function snapshot(){
      const s=t?viewOf(t,quiet):last||{id:null,kind:null,stopped:[false,false,false],offset:offset.slice(),label:'入賞待ち',p:0,settled:false};
      return {...s,reduced:quiet,active:!!t,pending:pending.length};
    }
    return Object.freeze({enqueue,step,snapshot,setReduced(v){quiet=!!v;},dispose(){
      closed=true;pending.length=0;queuedIDs.clear();t=null;last=null;
    }});
  }
  function path(c,pts,close=true){
    c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath();
  }
  function poly(c,pts,fill,ink,weight=1){
    path(c,pts);if(fill){c.fillStyle=fill;c.fill();}if(ink){c.lineWidth=weight;c.strokeStyle=ink;c.stroke();}
  }
  function line(c,pts,ink,width=1){
    path(c,pts,false);c.strokeStyle=ink;c.lineWidth=width;c.stroke();
  }
  function grad(c,x,y,a,b,stops){
    const g=c.createLinearGradient(x,y,a,b);stops.forEach(([p,v])=>g.addColorStop(p,v));return g;
  }
  function spot(c,x,y,r,stops){
    const g=c.createRadialGradient(x,y,0,x,y,r);stops.forEach(([p,v])=>g.addColorStop(p,v));return g;
  }
  function ellipse(c,x,y,rx,ry,fill,lineColor){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    c.fillStyle=fill;c.fill();if(lineColor){c.strokeStyle=lineColor;c.lineWidth=.9;c.stroke();}
  }
  function rect(c,x,y,w,h,r,fill,edge,lineW=1){
    c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
    c.fillStyle=fill;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=lineW;c.stroke();}
  }
  function text(c,t,x,y,color,size=13,weight='bold'){
    c.font=weight+' '+size+'px "Noto Sans CJK JP","Yu Gothic",system-ui,sans-serif';
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y);
  }
  function metal(c,x,y,w,h,silver=false){
    const pal=silver?['#647477','#d8d9c7','#888e84','#e0e0cf','#414a49']:['#624127','#f5ce82','#9c6832','#edbc70','#5a3c29'];
    return grad(c,x,y,w,h,[[0,pal[0]],[.29,pal[1]],[.56,pal[2]],[.68,pal[3]],[1,pal[4]]]);
  }
  function fastener(c,x,y){
    ellipse(c,x,y,3.3,3.3,'#181411','#9f7449');line(c,[[x-1.5,y+.8],[x+1.3,y-.6]],'#dbb479',.75);
  }
  function coin(c,x,y,rx,ry,silver=false){
    ellipse(c,x,y+1.9,rx,ry,metal(c,x-rx,y,x+rx,y+3,silver),'#61462c');
    ellipse(c,x,y,rx,ry,grad(c,x-rx,y-ry,x+rx,y+ry,silver?[[0,'#657775'],[.35,'#d5d9c4'],[.53,'#b8baac'],[1,'#526361']]:
      [[0,'#6f4928'],[.35,'#edcc87'],[.52,'#f2d897'],[1,'#765128']]),silver?'#838d88':'#a77742');
  }
  function orb(c,x,y,r,bright=true){
    ellipse(c,x,y,r,r,spot(c,x-r*.29,y-r*.27,r*1.45,bright?[[0,'#d5e5c0'],[.25,'#8cd9bb'],[.53,'#429b91'],[.76,'#165454'],[1,'#102a2d']]:
      [[0,'#a5ccbb'],[.30,'#44978c'],[.65,'#1e625e'],[1,'#173434']]),'#2d5a55');
    ellipse(c,x-r*.27,y-r*.27,r*.45,r*.19,'#e9e8c398');
  }
  function icon(c,face,x,y,weight){
    c.save();c.translate(x,y);c.scale(1,weight);
    switch(face){
      case 'seven':{
        const seven=[[-15,-22],[16,-22],[16,-16],[8,-8],[1,5],[-4,22],[-13,22],[-8,7],[3,-13],[-15,-13]];
        c.save();c.translate(2,2);poly(c,seven,'#5c2315');c.restore();
        poly(c,seven,grad(c,-13,-19,11,18,[[0,'#fbd18a'],[.36,'#e7a74e'],[.59,'#9d511f'],[.78,'#cc7e31'],[1,'#5f2a19']]),'#632e1a',1.3);
        line(c,[[-13,-19],[12,-19],[8,-14]],'#fff1ba',1.45);
        break;}
      case 'medal':coin(c,0,9,15,6,true);coin(c,-2,1,16,7);coin(c,2,-7,13,6);break;
      case 'orb':orb(c,0,0,16);break;
      case 'tide':
        for(const oy of [-8,2,12]){
          const q=[[-19,oy],[-10,oy-4],[-1,oy],[8,oy-4],[18,oy]];
          line(c,q.map(([x,y])=>[x+.75,y+1.2]),'#223d39',4.6);
          line(c,q,'#4d665e',3.4);line(c,q.map(([x,y])=>[x,y-.72]),'#a5b49a',.71);
        }break;
      case 'rail':
        for(const j of [-12,-5,2,9,16]){
          line(c,[[-14,j+1.3],[14,j+1.3]],'#352724',3.1);line(c,[[-13,j],[13,j]],'#7f6048',2.4);
        }
        for(const d of [-1,1]){
          line(c,[[d*9,-17],[d*10,17]],'#52362d',3.65);
          line(c,[[d*9-.42,-17],[d*10-.42,17]],'#b48659',.88);
        }break;
      case 'anchor':
        ellipse(c,0,-14,4,4,'#37484a','#9e835a');line(c,[[0,-9],[0,15],[-8,10],[-17,3]],'#36484c',3.4);
        line(c,[[0,15],[8,10],[17,3]],'#36484c',3.4);line(c,[[-8,-5],[8,-5]],'#37484a',2.8);break;
      default:
        poly(c,[[-3,-16],[8,-13],[16,4],[4,14],[-11,11],[-15,-2]],'#71533c','#302820',1.2);
        ellipse(c,0,0,4.5,4.5,'#ae8b5d');break;
    }
    c.restore();
  }
  function reel(c,x,off,stopped){
    const w=86,y=45,h=98,cx=x+w*.5,my=y+h*.5;
    rect(c,x-4,y-4,w+8,h+8,9,metal(c,x-3,y,x+w,y+h),'#291b17',1.25);
    c.save();c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,5);else c.rect(x,y,w,h);c.clip();
    rect(c,x,y,w,h,4,grad(c,x,y,x+w,y,[[0,'#8b795a'],[.17,'#c5b58b'],[.48,'#e9dab0'],[.73,'#e0d0a5'],[1,'#a79675']]));
    for(let i=Math.floor(off)-2;i<=Math.floor(off)+2;i++){
      const dy=(i-off)*PITCH;
      if(Math.abs(dy)>83)continue;
      line(c,[[x+1,my+dy-PITCH*.49],[x+w-1,my+dy-PITCH*.49]],'#8a715463',1);
      icon(c,tape[wrap(i,tape.length)],cx,my+dy,1-.28*clamp(Math.abs(dy)/63,0,1));
    }
    c.fillStyle=grad(c,0,y,0,y+h,[[0,'#160f0ec3'],[.19,'#402e1472'],[.38,'#2414090c'],[.66,'#20170b03'],[.81,'#21171555'],[1,'#1d130dbd']]);
    c.fillRect(x,y,w,h);
    c.fillStyle=grad(c,x,y,x+w,y,[[0,'#fbe8ae00'],[.16,'#f7e2b535'],[.31,'#fff2c31d'],[.72,'#ffffff00'],[1,'#26180d46']]);
    c.fillRect(x,y,w,h);
    line(c,[[x,my],[x+8,my]],'#4f2d23',1.4);line(c,[[x+w-8,my],[x+w,my]],'#4f2d23',1.4);
    c.restore();
    ellipse(c,cx,y+h+11,2.3,2.3,stopped?'#e6b575':'#6e5140',stopped?'#fff2ae':'#35261e');
  }
  function event(c,s){
    const k=s.settled?s.kind:null,p=s.p,quiet=s.reduced;
    const pro=Math.min(1,p*2.3);
    rect(c,28,165,324,46,7,k==='satellite'?'#4a2718':k==='orb'?'#1e3330':'#251916','#705238');
    if(k==='satellite'){
      const lit=quiet?.18:.20+.54*pro;
      c.fillStyle=spot(c,190,188,133,[[0,'rgba(245,172,77,'+lit+')'],[.65,'#8d4f251b'],[1,'#75411700']]);c.fillRect(28,166,324,44);
      for(const d of [-1,1]){
        line(c,[[190+d*115,177],[190+d*135,177],[190+d*141,187],[190+d*135,197],[190+d*115,197]],'#e3aa60',1.5);
        ellipse(c,190+d*125,187,3,3,'#fbd692','#956440');
      }
      text(c,'777　サテライトへ',190,187,'#ffe2a2',18);
    }else if(k==='orb'){
      const x=61,y=187-(quiet?0:Math.sin(Math.min(p*4,Math.PI))*6);
      if(!quiet){c.fillStyle=spot(c,x,y,23,[[0,'#76d0b098'],[1,'#3f987800']]);c.fillRect(x-26,y-26,52,52);}
      orb(c,x,y,11);text(c,'オーブ抽選',196,186,'#d0f0d0',16);
      line(c,[[287,190],[303,181],[313,185],[320,177]],'#557f70',1.1);
    }else if(k==='medals'){
      poly(c,[[33,185],[96,185],[90,202],[39,202]],metal(c,40,183,85,203),'#89613b',1);
      poly(c,[[39,186],[91,186],[86,195],[44,195]],'#4b3426','#be9864',.7);
      // The integrated product may only show particles provided by the
      // physical board. This static symbol represents the offer, not supply.
      for(let i=0;i<3;i++)coin(c,54+i*9,191,3.8,1.5,i===1);
      text(c,s.count?('メダル供給　'+s.count+'枚'):'メダル供給',211,186,'#f1d7a3',16);
    }else text(c,k==='miss'?'はずれ':s.id?'リール回転中':'入賞待ち',190,186,k?'#c9b89f':'#cfb691',14,k?'normal':'bold');
  }
  function draw(c,s,{width=wValue(c),height=hValue(c)}={}){
    if(!c||!s||width<=0||height<=0)return false;
    c.save();
    try{
      c.clearRect(0,0,width,height);
      c.scale(width/W,height/H);
      rect(c,1,1,W-2,H-2,12,grad(c,0,0,W,H,[[0,'#332326'],[.37,'#24191c'],[1,'#160f11']]),'#744932',1.4);
      rect(c,13,10,354,22,5,grad(c,40,10,335,26,[[0,'#552f2e'],[.43,'#743d36'],[1,'#48282c']]),'#98704b',1);
      text(c,'潮 鋼　荷 役 リ ー ル',190,22,'#f0d1a1',13);
      for(const d of [-1,1]){fastener(c,190+d*171,23);fastener(c,190+d*171,212);}
      for(let i=0;i<3;i++)reel(c,[48,147,246][i],s.offset[i],s.stopped[i]);
      // Only the confirmed jackpot lights the outer accent; never flashing.
      if(s.settled&&s.kind==='satellite'){
        const q=s.reduced?.24:Math.min(1,s.p*2.8);
        for(const z of [25,355]){
          c.fillStyle=spot(c,z,92,15,[[0,'rgba(255,173,70,'+q+')'],[1,'#fb9b2000']]);c.fillRect(z-13,79,26,26);
          ellipse(c,z,92,3.1,3.1,'#ffcb82','#98704e');
        }
      }
      event(c,s);
      if(s.pending>0)text(c,'次 '+s.pending+'件',327,219,'#d6bf9a',10);
      if(s.lane&&!s.settled)text(c,s.lane==='left'?'左入賞':'右入賞',54,219,'#d6b892',9);
      return true;
    }finally{c.restore();}
  }
  const wValue=c=>c?.canvas?.width||W,hValue=c=>c?.canvas?.height||H;
  function mount(host,{reducedMotion=false,onPresented,onSettled}={}){
    if(!host?.ownerDocument)return null;
    const d=host.ownerDocument,win=d.defaultView||root,c=d.createElement('canvas'),box=d.createElement('div'),sr=d.createElement('div');
    const ctx=c.getContext('2d');if(!ctx)return null;
    box.style.cssText=mountStyle;
    c.style.cssText='display:block;width:100%;height:100%;pointer-events:none';
    c.setAttribute('aria-hidden','true');
    sr.style.cssText='position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
    sr.setAttribute('aria-live','polite');sr.setAttribute('role','status');sr.setAttribute('aria-atomic','true');
    box.append(c,sr);host.append(box);
    const pref=win.matchMedia?.('(prefers-reduced-motion: reduce)');
    let raf=0,streak=0,closed=false,ready=null,reduced=!!reducedMotion;
    const notes=[];
    const seq=createSequencer({reduced:reduced||!!pref?.matches,onPresented:n=>notes.push(['presented',n]),
      onSettled:n=>notes.push(['settled',n])});
    function paint(){
      if(closed)return;
      const w=Math.round(box.clientWidth),h=Math.round(box.clientHeight);
      if(w<1||h<1)return;
      const k=Math.min(1.5,Math.max(1,win.devicePixelRatio||1)),i=Math.round(w*k),j=Math.round(h*k);
      if(c.width!==i||c.height!==j){c.width=i;c.height=j;}
      ctx.setTransform(i/w,0,0,j/h,0,0);
      const s=seq.snapshot();draw(ctx,s,{width:w,height:h});
      if(s.settled&&ready!==s.id){ready=s.id;sr.textContent=s.count?s.label+' '+s.count+'枚':s.label;}
      box.dataset.state=s.settled?s.kind:s.active?'spin':'idle';
      box.dataset.pending=String(s.pending);
    }
    function scheduleFrame(){if(!raf&&!closed&&!d.hidden&&seq.snapshot().active)raf=win.requestAnimationFrame(frame);}
    function frame(now){
      raf=0;if(d.hidden||closed){streak=0;return;}
      const delta=streak?Math.min(67,now-streak):0;streak=now;
      seq.step(delta);paint();
      for(const [name,n] of notes.splice(0))if(!closed){
        if(name==='settled')onSettled?.(n);
        else onPresented?.(n);
      }
      scheduleFrame();
      if(!seq.snapshot().active)streak=0;
    }
    function reduce(){seq.setReduced(reduced||!!pref?.matches);paint();}
    function visibility(){if(d.hidden&&raf){win.cancelAnimationFrame(raf);raf=0;streak=0;}else scheduleFrame();}
    const obs=typeof win.ResizeObserver==='function'?new win.ResizeObserver(paint):null;
    obs?.observe(box);d.addEventListener('visibilitychange',visibility);pref?.addEventListener?.('change',reduce);paint();
    return Object.freeze({enqueue(raw){const o=seq.enqueue(raw);if(o.ok){paint();scheduleFrame();}return o;},snapshot:seq.snapshot,
      setReduced(v){reduced=!!v;reduce();},dispose(){closed=true;if(raf)win.cancelAnimationFrame(raf);obs?.disconnect();
        d.removeEventListener('visibilitychange',visibility);pref?.removeEventListener?.('change',reduce);seq.dispose();box.remove();}});
  }
  const api=Object.freeze({draw,createSequencer,mount,schedule,tape,travel,MAX_QUEUE});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_SHIOGANE_REELS=api;
})(typeof window==='object'?window:globalThis);
