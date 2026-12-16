/* 潮鋼タワー / SHIOGANE TOWER. Original offline cabinet artwork only.
 * Canvas2D pixels and mounting apertures. No input, timers, game RNG,
 * medal state, routing, odds, rewards, storage, sound or remote assets.
 */
(function(root){
  'use strict';
  const W=760,H=1040,SHORT_H=964,PI=Math.PI;
  const finite=Number.isFinite;
  const clip01=n=>Math.max(0,Math.min(1,n));
  const R=(x,y,w,h)=>Object.freeze({x,y,w,h});
  const isRect=r=>r&&[r.x,r.y,r.w,r.h].every(finite)&&r.w>0&&r.h>0;
  const REF=Object.freeze({
    marquee:R(96,49,568,138),
    hoist:R(262,193,236,69),
    playfield:R(91,251,578,608),
    rail:R(336,270,88,490),
    intake:R(333,248,94,37),
    ports:Object.freeze([R(112,858,169,70),R(295,858,170,73),R(479,858,169,70)]),
    tray:R(110,848,540,117)
  });
  function layoutCabinet(x,y,w,h,{protect=[],playfield,shot='headOn'}={}){
    if(![x,y,w,h].every(finite)||w<=0||h<=0)return null;
    const faceH=shot==='headOnRaised'?SHORT_H:H,scale=Math.min(w/W,h/faceH);
    const fit=R(x+(w-W*scale)/2,y+(h-faceH*scale)/2,W*scale,faceH*scale);
    const map=r=>R(fit.x+r.x*scale,fit.y+r.y*scale,r.w*scale,r.h*scale);
    const field=isRect(playfield)?R(playfield.x,playfield.y,playfield.w,playfield.h):map(REF.playfield);
    const ports=Object.freeze(REF.ports.map(map));
    const added=Array.isArray(protect)?protect.filter(isRect).slice(0,32).map(r=>R(r.x,r.y,r.w,r.h)):[];
    return Object.freeze({fit,scale,marquee:map(REF.marquee),hoist:map(REF.hoist),playfield:field,
      rail:map(REF.rail),intake:map(REF.intake),ports,tray:map(REF.tray),
      holes:Object.freeze([field,map(REF.intake),...ports,...added])});
  }
  const grad=(c,x,y,a,b,stops)=>{
    const g=c.createLinearGradient(x,y,a,b);
    for(let i=0;i<stops.length;i++)g.addColorStop(stops[i][0],stops[i][1]);return g;
  };
  const glow=(c,x,y,r,a,b)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);return g;
  };
  const fill=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  function poly(c,pts,col,edge,width=1){
    c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
    if(col){c.fillStyle=col;c.fill();}
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke();}
  }
  function rrPath(c,x,y,w,h,r){
    r=Math.max(0,Math.min(w*.5,h*.5,r));
    c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);
    c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);
    c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();
  }
  function rounded(c,x,y,w,h,r,ink,edge,width=1){
    rrPath(c,x,y,w,h,r);
    if(ink){c.fillStyle=ink;c.fill();}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
  }
  function line(c,pts,ink,width=1){
    c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.strokeStyle=ink;c.lineWidth=width;c.stroke();
  }
  function disc(c,x,y,r,ink){
    c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=ink;c.fill();
  }
  function text(c,s,x,y,{size=14,weight=700,ink='#d1d9d8',align='center',family='system-ui, sans-serif',max}={}){
    c.textAlign=align;c.textBaseline='middle';c.font=(weight>=650?'bold':'normal')+' '+size+'px '+family;c.fillStyle=ink;
    if(finite(max))c.fillText(s,x,y,max);else c.fillText(s,x,y);
  }
  const jp='"Noto Sans CJK JP","Yu Gothic","Hiragino Sans","Meiryo",system-ui,sans-serif';
  function tracked(c,s,x,y,size,gap,ink,family='system-ui,sans-serif'){
    c.textAlign='left';c.textBaseline='middle';c.font='bold '+size+'px '+family;c.fillStyle=ink;
    const chars=Array.from(s),metrics=chars.map(ch=>c.measureText(ch).width);
    let left=x-(metrics.reduce((a,b)=>a+b,0)+gap*(chars.length-1))*.5;
    chars.forEach((ch,i)=>{c.fillText(ch,left,y);left+=metrics[i]+gap;});
  }
  function scuff(c,x,y,w,h,seed,amount=54){
    // Sparse deterministic horizontal grain. Never touches the game's RNG.
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<amount;i++){
      const sx=x+rand()*w,sy=y+rand()*h,len=Math.min(x+w-sx,2+rand()*w*.38);
      fill(c,i%5<2?'#f0e7d922':'#08101832',sx,sy,len,i%13?.70:1.2);
    }
  }
  function bolt(c,x,y,r=5){
    disc(c,x,y+1,r+1.1,'#061017b5');
    const g=grad(c,x-r,y-r,x+r,y+r,[[0,'#d9e4e5'],[.34,'#7c888d'],[.61,'#394a54'],[1,'#adb6b7']]);
    disc(c,x,y,r,g);
    line(c,[[x-r*.52,y+r*.32],[x+r*.46,y-r*.38]],'#14212a',Math.max(1,r*.19));
    line(c,[[x-r*.53,y+r*.54],[x+r*.51,y-r*.16]],'#d8e3d953',.75);
  }
  const steel=(c,x,y,a,b)=>grad(c,x,y,a,b,[[0,'#66463b'],[.14,'#ab8671'],[.28,'#f7d8aa'],
    [.42,'#9f7b65'],[.54,'#765344'],[.70,'#b9987c'],[.79,'#e7c69e'],[1,'#745448']]);
  const navy=(c,x,y,a,b)=>grad(c,x,y,a,b,[[0,'#160f11'],[.28,'#362123'],[.55,'#27171b'],
    [.78,'#321e25'],[1,'#201518']]);
  const brass=(c,x,y,a,b)=>grad(c,x,y,a,b,[[0,'#86603b'],[.22,'#c29758'],[.40,'#f5d395'],
    [.63,'#9e6d41'],[.83,'#d5a668'],[1,'#785333']]);
  function lens(c,x,y,w,h){
    rounded(c,x-2,y-2,w+4,h+4,4,'#111b21','#09151c',1.1);
    rounded(c,x,y,w,h,3,grad(c,x,y,x,y+h,[[0,'#bb783c'],[.46,'#f7b761'],[.59,'#ffe1a2'],[1,'#a96636']]));
    fill(c,'#ffdf9a8a',x+3,y+1.2,w-6,1.1);
  }
  const silhouette=[[72,20],[688,20],[712,46],[727,967],[702,1015],[58,1015],[33,967],[48,46]];
  function background(c,cut=0){
    const foot=y=>y-cut;
    // Powder-coated envelope and rolled steel cheeks, not a UI panel.
    poly(c,cut?silhouette.map(([x,y])=>[x,y>840?foot(y):y]):silhouette,navy(c,18,32,727,foot(885)),'#170e10',5);
    poly(c,[[48,46],[81,66],[92,foot(945)],[61,foot(1014)],[33,foot(967)]],grad(c,34,0,92,0,
      [[0,'#130d10'],[.32,'#28181d'],[.71,'#3d252a'],[1,'#211518']]),'#332024',1.8);
    poly(c,[[679,67],[712,46],[727,foot(967)],[699,foot(1014)],[670,foot(945)]],grad(c,670,0,730,0,
      [[0,'#42282b'],[.25,'#321c23'],[.65,'#25171c'],[1,'#180f13']]),'#322024',1.8);
    line(c,[[60,55],[69,347],[74,830],[65,foot(949)]],'#9eb9c748',2);
    line(c,[[704,62],[705,330],[711,833],[702,foot(949)]],'#9eb9c742',1.5);
    fill(c,brass(c,66,0,75,0),69,190,4,57);
    fill(c,brass(c,685,0,695,0),688,190,4,57);
    // Kick plate and bolted corner feet imply a full-size cabinet.
    c.save();c.translate(0,-cut);
    poly(c,[[65,950],[695,950],[699,984],[680,1006],[79,1006],[59,981]],steel(c,0,949,0,1005),'#07141f',2);
    poly(c,[[82,969],[678,969],[668,994],[93,994]],navy(c,0,970,0,994),'#070f19',1.4);
    scuff(c,79,976,602,14,4321,38);
    for(const x of [94,666])bolt(c,x,981,5.2);
    tracked(c,'ONOMICHI   /   CONTAINER SYSTEMS',380,982,11.7,2.3,'#dbc3a1');
    c.restore();
  }
  function emblem(c,x,y,size){
    c.save();c.translate(x,y);c.scale(size/62,size/62);
    poly(c,[[-29,-21],[0,-34],[29,-21],[27,17],[0,34],[-27,17]],grad(c,-30,0,29,30,[[0,'#402528'],[.51,'#72493e'],[1,'#523133']]),'#b59759',1.9);
    poly(c,[[-21,15],[-21,-11],[-9,-17],[18,-17],[18,-13],[-5,-13],[-16,-7],[-16,15]],
      '#d8e4df');
    poly(c,[[-7,15],[-7,8],[6,8],[6,1],[18,1],[18,15]],'#c3a25e');
    line(c,[[12,-12],[12,-4],[16,-4]],'#e0e8db',1.7);
    for(const j of [0,4]){
      line(c,[[-17,20+j],[-9,22+j],[-2,20+j],[5,22+j],[13,20+j],[21,22+j]],'#7799a4',1.35);
    }
    c.restore();
  }
  function marquee(c){
    poly(c,[[79,31],[679,31],[701,52],[696,178],[674,192],[85,192],[63,170],[60,53]],
      steel(c,0,28,0,200),'#0a1a22',2.6);
    poly(c,[[93,39],[667,39],[686,58],[681,171],[662,182],[96,182],[78,166],[73,58]],
      '#0a1826',brass(c,78,10,681,160),2);
    const panel=[[100,48],[660,48],[675,61],[670,166],[657,175],[104,175],[89,161],[85,61]];
    poly(c,panel,grad(c,130,41,636,187,[[0,'#2e101b'],[.34,'#633041'],[.67,'#411f2e'],[1,'#2b141e']]),'#546a76',1.3);
    c.save();poly(c,panel,null);c.clip();
    fill(c,glow(c,380,86,290,'#d6a16740','#67403800'),79,45,601,130);
    scuff(c,90,47,580,120,29,98);
    line(c,[[128,66],[191,66]],'#b29a62aa',1.3);
    line(c,[[565,66],[631,66]],'#b29a6290',1.3);
    emblem(c,140,111,62);
    tracked(c,'ONOMICHI DOCKWORKS',413,65,11.4,3.2,'#f2e0be');
    const jpText='潮鋼タワー';
    text(c,jpText,412,111,{size:55,weight:900,ink:'#030810',family:jp,max:365});
    text(c,jpText,412,108,{size:55,weight:900,family:jp,max:365,
      ink:grad(c,0,83,0,136,[[0,'#f2f5ee'],[.45,'#e2e9e4'],[.65,'#b8c9ca'],[1,'#829ba3']])});
    tracked(c,'SHIOGANE TOWER',411,151,19.4,4.25,'#f5d59a');
    line(c,[[118,157],[174,157]],'#8cadb185',1.2);
    c.restore();
    for(const x of [91,670])for(const y of [58,164])bolt(c,x,y,4.6);
    // Small amber practicals in the lip above the name plate.
    // Local fixed falloff only: nothing pulses or spills onto the glass.
    for(const lamp of [116,136,156,604,624,644]){
      fill(c,glow(c,lamp,44,11.5,'#f6a04d68','#e18a3800'),lamp-12,32,24,24);
      disc(c,lamp,44,3.8,'#4a2922');disc(c,lamp,44,2.35,'#ffbf69');
      disc(c,lamp-.56,43.42,.79,'#ffe0a1');
    }
  }
  function mountProjection(layout,field,shot='headOn'){
    const view=root.__JUN_TOWER_VIEW||
      (typeof module==='object'&&typeof require==='function'&&require('./tower-view.js'));
    if(!view||!field||!layout?.ports?.length)return null;
    const {fit,playfield:p,scale:s}=layout,w=Math.max(1,Math.round(p.w)),h=Math.max(1,Math.round(p.h));
    const core=view.makeProjector({width:w,height:h,field,shot});
    if(!core)return null;
    return (x,y,z)=>{
      const q=core(x,y,z);
      return [(p.x-fit.x+q[0]*p.w/w)/s,(p.y-fit.y+q[1]*p.h/h)/s];
    };
  }
  function compactBack(c,r,P,field){
    const x=r.x,y=r.y,w=r.w,h=r.h,mid=x+w*.5;
    const [lBack,bottom]=P(-field.halfWidth,field.mainY??0,field.back);
    const [rBack]=P(field.halfWidth,field.mainY??0,field.back);
    // Deliberately shorter, low-contrast steel cassette. Gives depth without
    // a competing bright vertical ladder down the middle of the glass.
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
    fill(c,grad(c,0,y,0,y+h,[[0,'#281b1d'],[.29,'#332120'],[.56,'#2d1c1f'],[1,'#1c1317']]),x,y,w,h);
    poly(c,[[x,y],[lBack-24,y+42],[lBack,bottom],[x+9,y+h*.82]],grad(c,x,y,lBack+25,bottom,
      [[0,'#26181b'],[.47,'#372626'],[1,'#291a1d']]),'#2c1b1d',1.4);
    poly(c,[[x+w,y],[rBack+24,y+42],[rBack,bottom],[x+w-9,y+h*.82]],grad(c,rBack-25,y,x+w,bottom,
      [[0,'#3c2827'],[.59,'#302023'],[1,'#231619']]),'#2c1e1e',1.4);
    const boxLeft=Math.max(x+74,lBack-16),boxRight=Math.min(x+w-74,rBack+16),rimY=y+27;
    poly(c,[[boxLeft,rimY-10],[boxRight,rimY-10],[rBack+8,bottom-5],[lBack-8,bottom-5]],
      grad(c,0,rimY,0,bottom,[[0,'#3d2b2a'],[.43,'#332526'],[.77,'#291f21'],[1,'#302426']]),'#291d20',1.35);
    const upper=y+10,lower=Math.min(y+h*.276,bottom-39);
    const length=Math.max(1,lower-upper);
    for(const [i,d] of [-1,1].entries()){
      const k=mid+d*58;
      poly(c,[[k-8,upper],[k+8,upper],[k+12,lower],[k-10,lower]],grad(c,k-12,0,k+13,0,
        [[0,'#654630'],[.32,'#b78d5a'],[.54,'#dcc092'],[.72,'#92704e'],[1,'#73503a']]),'#4e3027',1.7);
      line(c,[[k+3,upper+4],[k+6,lower-2]],'#ffd89688',1.05);
      for(let j=1;j<=5;j++){
        const yy=upper+length*(.12+j*.135);
        const base=i?mid+96:mid-139;
        line(c,[[base,yy],[base+43,yy]],'#271b1b7a',2.4);
        line(c,[[base,yy+1.35],[base+43,yy+1.35]],'#e1ad7958',.82);
      }
    }
    for(let i=1;i<=4;i++){
      const yy=upper+length*(.08+i*.17);
      fill(c,'#362728',mid-52,yy,104,7.5);
      line(c,[[mid-51,yy+1.6],[mid+51,yy+1.6]],'#e4b57c80',1.45);
    }
    // Long grazing light only near the side rails; it never enters the
    // moving disc's face or the user’s aiming area.
    for(const d of [-1,1]){
      const xx=mid+d*w*.427;
      line(c,[[xx,y+49],[xx-d*5,bottom+75]],'#342127',10);
      line(c,[[xx,y+52],[xx-d*5,bottom+74]],'#ffbe70ce',2.5);
    }
    for(const x of [boxLeft+15,boxRight-15])for(const yy of [rimY+11,bottom-33])bolt(c,x,yy,2.8);
    scuff(c,boxLeft+19,y+60,boxRight-boxLeft-38,Math.max(1,bottom-y-65),2309,43);
    c.restore();
  }
  function hiddenReturn(c,P,field,cut){
    const v=root.__JUN_TOWER_VIEW||
      (typeof module==='object'&&typeof require==='function'&&require('./tower-view.js'));
    const d=v?.dropAperture(P,field);if(!d)return;
    const {x0:l,x1:r,y0:t,y1:b}=d;
    // One folded service fascia across the full width. The only visible
    // opening is a continuous dark slot. There are no separate trays,
    // partitions, lower status labels or payout controls on the fascia.
    poly(c,[[l-13,t+5],[r+13,t+5],[672,886-cut],[650,946-cut],[110,946-cut],[87,886-cut]],
      grad(c,0,t,0,954-cut,[[0,'#24171c'],[.24,'#372123'],[.64,'#2e1c1e'],[.91,'#291a1c'],[1,'#211518']]),'#2a1c1e',2.1);
    poly(c,[[l-7,t+1],[r+7,t+1],[r+4,b+8],[l-4,b+8]],
      grad(c,0,t,0,b+12,[[0,'#9d785d'],[.24,'#896247'],[.50,'#5a4335'],[1,'#b18b64']]),'#5b4032',1.7);
    poly(c,[[l,t],[r,t],[r-4,b],[l+4,b]],
      grad(c,0,t,0,b,[[0,'#102126'],[.40,'#070f14'],[1,'#101a21']]),'#10232b',1.0);
    line(c,[[l+3,b+2],[r-3,b+2]],'#e9b97f9f',1.55);
    line(c,[[l-11,b+15],[r+11,b+15]],'#72503e63',1.15);
    line(c,[[119,930-cut],[641,930-cut]],'#925f4b8f',1.7);
    line(c,[[127,934-cut],[633,934-cut]],'#c89a566c',1.35);
    for(const xx of [113,646])bolt(c,xx,912-cut,3.4);
    scuff(c,112,b+29,535,Math.max(1,892-cut-b-29),6901,42);
  }
  function transferManifold(c,layout,P,field){
    const {fit,scale}=layout,{halfWidth:a,trayY:t,trayEnd:end,front,back}=field;
    const side=a+.042,nose=end+.046;
    const topL=P(-side,t-.044,nose),topR=P(side,t-.044,nose);
    const bottomL=P(-side,t-.206,nose),bottomR=P(side,t-.206,nose);
    const yTop=(topL[1]+topR[1])*.5,yBottom=(bottomL[1]+bottomR[1])*.5;
    const mouthTop=(layout.ports[0].y-fit.y)/scale+10;
    // Left and right trays sit on the same side webs and under-shelf bridge.
    // No decorative member is a physics collision, detector or coupon slot.
    for(const sideSign of [-1,1]){
      const x=sideSign*(a+.10),outer=sideSign*(a+.18);
      const rail=[P(x,t-.05,back+.29),P(x,t-.05,front+.45),P(x,t-.22,front+.45),P(x,t-.36,back+.29)];
      poly(c,rail,grad(c,rail[0][0],rail[0][1],rail[1][0],rail[1][1],[
        [0,'#21333b'],[.49,'#526767'],[.86,'#33464d'],[1,'#202f35']]),'#0e2129',1.45);
      for(const z of [1.56,2.85,3.86]){
        const head=P(x,t-.157,z),foot=P(outer,t-.52,z);
        const X=(d,o)=>[d[0]+sideSign*o,d[1]];
        poly(c,[X(head,-2),X(head,8),X(foot,5),X(foot,-5)],
          grad(c,head[0]-8,head[1],head[0]+8,head[1],[[0,'#324952'],[.54,'#657570'],[1,'#263a43']]),'#192d34',1.2);
        bolt(c,foot[0],foot[1]-2,2.35);
      }
      line(c,rail.slice(0,2),'#a5b6af72',1.5);
    }
    // The front flange follows the actual projected front edge. The dark
    // rectangular undercut is behind the real return lip, not a stripe on it.
    poly(c,[topL,topR,bottomR,bottomL],grad(c,0,yTop,0,yBottom,[
      [0,'#8d9c99'],[.15,'#687976'],[.39,'#34454b'],[.73,'#24343a'],[1,'#3b4e54']]),'#101e25',1.6);
    line(c,[[topL[0]+1.5,yTop+3],[topR[0]-1.5,yTop+3]],'#d3d9bd73',1.35);
    for(const port of layout.ports){
      const cx=(port.x+port.w*.5-fit.x)/scale;
      bolt(c,cx-67,yTop+9,2.65);bolt(c,cx+67,yTop+9,2.65);
    }
    // Three short folded steel chutes join the underside of the transverse
    // beam to the original openings. Keep the old throat faces/labels visible.
    for(const [j,port] of layout.ports.entries()){
      const x=(port.x+port.w*.5-fit.x)/scale,y=yBottom-3,w=(port.w/scale)*.33;
      const bed=grad(c,0,y,0,mouthTop,[[0,'#101e25'],[.40,'#233239'],[.82,'#31464d'],[1,'#27383f']]);
      poly(c,[[x-w-4,y],[x+w+4,y],[x+w+9,mouthTop],[x-w-9,mouthTop]],bed,'#0d1c23',1.45);
      poly(c,[[x-w-4,y],[x-w+2,y+3],[x-w-2,mouthTop],[x-w-9,mouthTop]],'#798b88');
      poly(c,[[x+w-2,y+3],[x+w+4,y],[x+w+9,mouthTop],[x+w+2,mouthTop]],'#5e7579');
      if(j===1)line(c,[[x-w+2,y+4],[x-w-2,mouthTop]],'#bca576b5',1.4);
    }
  }
  function railWork(c,rect,seated){
    // Behind the mechanism. Decorative channels are not physical boundaries.
    c.save();c.translate(rect.x,rect.y);c.scale(rect.w/578,rect.h/608);
    const shadow=grad(c,0,0,0,608,[[0,'#101c25'],[.24,'#29414b'],[.66,'#22333b'],[1,'#0a1720']]);
    fill(c,shadow,0,0,578,608);
    fill(c,glow(c,268,42,410,'#8fc0c033','#24334a00'),0,0,578,540);
    poly(c,[[0,0],[83,45],[100,437],[34,542],[0,541]],grad(c,0,0,91,0,
      [[0,'#070f18'],[.51,'#314853'],[1,'#142331']]));
    poly(c,[[578,0],[496,45],[476,437],[544,542],[578,541]],grad(c,490,0,578,0,
      [[0,'#122936'],[.45,'#3a4c54'],[1,'#121e27']]));
    // Riveted soldered back wall and the long steel material elevator.
    poly(c,[[85,0],[492,0],[476,328],[98,328]],'#253b45','#090f15',2);
    const plate=grad(c,103,0,420,0,[[0,'#304e5b'],[.3,'#47636c'],[.58,'#314854'],[1,'#1b3540']]);
    for(let k=0;k<6;k++){
      const yy=20+k*48;
      rounded(c,108,yy,361,41,2,plate,'#0918219c',1.3);
      line(c,[[110,yy+2],[466,yy+2]],'#bbd5d037',1.1);
      for(const q of [115,463])disc(c,q,yy+21,1.6,'#a9b5b09e');
    }
    for(let j=0;j<2;j++){
      const x=211+j*142;
      poly(c,[[x-7,0],[x+13,0],[x+25,303],[x-11,311]],steel(c,x-10,0,x+25,0),'#0d1e28',2);
      line(c,[[x+7,1],[x+15,305]],'#b2cdd28f',2);
    }
    for(let k=0;k<6;k++){
      const yy=k*41+11;
      fill(c,'#1c2d33',217,yy,146,14);
      fill(c,'#81969a85',217,yy,145,1.2);
    }
    poly(c,[[105,336],[473,336],[559,554],[539,600],[41,600],[18,551]],grad(c,0,322,0,604,
      seated?[[0,'#263d45'],[.37,'#485a5d'],[.71,'#293d47'],[1,'#15262e']]:
      [[0,'#475758'],[.32,'#65706e'],[.62,'#47565a'],[.83,'#2f4348'],[1,'#172831']]),'#091821',3);
    // Rolled deck bands and gutter break lines, under gameplay markers.
    for(let k=0;k<7;k++){
      const yy=341+k*k*5.05,s=1+(yy-336)/582;
      line(c,[[289-177*s,yy],[289+177*s,yy]],k%2?'#7c898448':'#0b1a2474',k===6?2.2:1.25);
    }
    if(!seated)for(const d of [-1,1]){
      const x=289+d*145,b=289+d*203;
      poly(c,[[x-d*4,336],[x+d*4,336],[b+d*7,567],[b-d*6,567]],steel(c,x-5,0,x+7,0),'#1a2b32',1.1);
      line(c,[[x,339],[b,561]],'#b3a1748c',1.2);
    }
    for(const d of [-1,1]){
      const edge=d>0?535:43;
      fill(c,'#14222a',edge-7,47,14,344);
      const g=grad(c,0,48,0,390,[[0,'#79a8bd10'],[.14,'#95d0edaf'],[.55,'#bfecf5a8'],[.88,'#6ab3d388'],[1,'#5289a920']]);
      fill(c,g,edge-1.3,48,2.6,342);
    }
    scuff(c,104,49,366,266,106,75);
    scuff(c,105,358,365,178,887,65);
    c.restore();
  }
  function hoist(c){
    // Empty lifting head, cross-beam and guide clamp. Not animated or synchronised to rules.
    poly(c,[[122,174],[638,174],[649,202],[636,222],[124,222],[111,201]],
      steel(c,0,170,0,229),'#14222a',2);
    fill(c,'#24161a',125,186,510,20);
    line(c,[[120,183],[640,183]],'#d5e7e48c',1.3);
    line(c,[[124,210],[636,210]],'#c9a45cbf',1.7);
    for(const x of [151,608]){
      bolt(c,x,195,5.1);bolt(c,x,214,3.6);
    }
    const platform=[[270,191],[489,191],[507,210],[499,242],[479,259],[281,259],[262,241],[253,212]];
    poly(c,platform,steel(c,270,192,490,258),'#0a1b23',2.2);
    rounded(c,281,197,198,43,6,grad(c,295,187,438,249,
      [[0,'#28191e'],[.49,'#4a302c'],[1,'#25181d']]),'#08151c',2);
    for(const x of [297,463])disc(c,x,220,11.5,'#1c2a33');
    for(const x of [297,463])disc(c,x,219,6.2,'#a19a7c');
    for(const x of [298,462])disc(c,x,218,3.1,'#20333c');
    text(c,'LIFT  /  01',380,214,{size:13.6,ink:'#f1dfba',weight:850});
    lens(c,355,228,50,4);
    const copper=brass(c,305,0,335,0);
    for(const d of [-1,1]){
      const x=380+d*49;
      poly(c,[[x-7,240],[x+7,240],[x+7,263],[x+14,266],[x+14,274],[x,277],[x-8,267]],steel(c,x-10,0,x+14,0),'#362728',1.3);
      fill(c,copper,x-5,247,10,2.3);
    }
  }
  function funnel(c,left,top,w,h,center=false){
    const cx=left+w*.5;
    const rim=[[left,top],[left+w,top],[left+w-3,top+h-10],[left+w-14,top+h],[left+14,top+h],[left+3,top+h-10]];
    poly(c,rim,steel(c,0,top,0,top+h),'#081c25',1.5);
    poly(c,[[left+7,top+7],[left+w-7,top+7],[left+w-16,top+h-11],[left+16,top+h-11]],
      grad(c,0,top,0,top+h,[[0,'#070f16'],[.41,'#1d2f36'],[.66,'#384951'],[1,'#0a141a']]),'#536164',1.6);
    poly(c,[[left+9,top+8],[left+19,top+14],[left+25,top+h-17],[left+16,top+h-12]],'#b7c5c88f');
    poly(c,[[left+w-9,top+8],[left+w-19,top+14],[left+w-25,top+h-17],[left+w-16,top+h-12]],'#7f949ca2');
    for(let k=0;k<5;k++){
      const y=top+32+k*5.6;
      line(c,[[cx-w*.25+k*.7,y],[cx+w*.25-k*.7,y]],k%2?'#687a8279':'#090f1980',1.15);
    }
    if(center)for(const x of [left+23,left+w-23])line(c,[[x,top+13],[x+(x<cx?6:-6),top+h-21]],'#d1aa61b5',1.5);
    else {
      const side=left<380?-1:1;
      // Arrow shape differentiates the side openings independently of colour.
      line(c,[[cx-side*10,top+20],[cx+side*1,top+20],[cx+side*14,top+30]],'#c4d2d0ae',2);
    }
  }
  function tray(c){
    poly(c,[[109,832],[652,832],[685,850],[681,939],[654,967],[106,967],[77,937],[75,851]],
      navy(c,100,827,600,966),'#071723',3);
    poly(c,[[107,840],[654,840],[670,853],[667,930],[649,949],[110,949],[93,932],[89,855]],
      steel(c,0,828,0,950),'#182832',3.2);
    poly(c,[[117,848],[645,848],[657,867],[651,925],[637,940],[124,940],[109,924],[104,867]],
      grad(c,0,844,0,946,[[0,'#16252c'],[.23,'#344c54'],[.74,'#1c2d32'],[1,'#101b20']]),'#56686e',1.6);
    for(let j=0;j<3;j++)funnel(c,114+183.3*j,861,166,64,j===1);
    line(c,[[110,938],[651,938]],'#bdc7bd',1.6);
    // A brass lip grounds the centre tray; labels are not fabricated controls.
    fill(c,brass(c,276,0,488,0),293,930,174,4);
    for(let j=0;j<3;j++){
      const x=198+183*j;
      const s=['左回収','中央受け皿','右回収'][j], en=['LEFT RETURN','CENTER TRAY','RIGHT RETURN'][j];
      text(c,s,x,947,{size:14.5,weight:850,ink:j===1?'#f4dc9d':'#d1dce0',family:jp,max:124});
      tracked(c,en,x,960,8.5,1.4,j===1?'#dfc386':'#9cb9be');
    }
    for(const x of [88,671])bolt(c,x,918,4.8);
  }
  function guard(c,reduced){
    // No interior wash or animated glints. Thin sloped edges are the only front glass.
    const glass=(x,d)=>[[x,223],[x+d*19,250],[x+d*23,826],[x+d*4,854],[x,831]];
    for(const d of [-1,1]){
      const x=d===1?669:91,base=d===1?671:89;
      poly(c,glass(x,d),grad(c,x,0,x+d*23,0,[[0,'#6d9aab15'],[.37,'#d7eff141'],[.81,'#b4dbe618'],[1,'#d6edf222']]),'#ecd0a963',1.5);
      line(c,[[x+d*14,290],[x+d*16,437],[x+d*17,551]],'#f3c38ed2',reduced?1.05:1.5);
      line(c,[[x+d*13,699],[x+d*17,805]],'#caa281df',1.6);
      rounded(c,base+(d>0?9:-29),237,20,593,4,
        steel(c,base+(d>0?9:-29),0,base+(d>0?30:-8),0),'#41292b',1.8);
      const strip=base+(d>0?20:-22);
      const g=grad(c,0,234,0,826,[[0,'#ffc87807'],[.13,'#ffd08ccb'],[.48,'#ffc278ba'],[.96,'#ad764e8a'],[1,'#ac754c06']]);
      fill(c,g,strip,249,2.7,565);
      for(const y of [259,471,708,814]){
        const sx=base+(d>0?19:-19);
        rounded(c,sx-8,y-8,16,16,3,'#4c302e','#4e3432',1.2);
        bolt(c,sx,y,3.35);
      }
    }
    // A halo outside the aperture, not bloom over the target area.
    if(!reduced)line(c,[[85,249],[83,361],[83,457]],'#efb77d74',2.1);
  }
  function drawCabinetFrame(c,layout,{layer='all',reducedMotion=false,deckField,shot='headOn'}={}){
    if(!c||!layout||!isRect(layout.fit)||!finite(layout.scale)||layout.scale<=0||!isRect(layout.playfield)||
      !['all','back','front'].includes(layer))return false;
    const {fit,scale}=layout;
    c.save();
    try{
      c.translate(fit.x,fit.y);c.scale(scale,scale);
      const cut=shot==='headOnRaised'?H-SHORT_H:0;
      c.beginPath();c.rect(0,0,W,H-cut);c.clip();
      if(layer!=='front'){
        background(c,cut);
        const projector=deckField?mountProjection(layout,deckField,shot):null;
        const rect=R((layout.playfield.x-fit.x)/scale,(layout.playfield.y-fit.y)/scale,
          layout.playfield.w/scale,layout.playfield.h/scale);
        const compact=projector&&shot==='headOnRaised';
        if(compact)compactBack(c,rect,projector,deckField);
        else railWork(c,rect,!!projector);
        marquee(c);hoist(c);
        if(compact)hiddenReturn(c,projector,deckField,cut);
        else {tray(c);if(projector)transferManifold(c,layout,projector,deckField);}
      }
      if(layer!=='back'){
        // Intersect each complement separately. Unlike a combined even-odd
        // path, overlaps between protected areas never reintroduce paint.
        for(const box of (layout.holes||[]))if(isRect(box)){
          c.beginPath();c.rect(-1,-1,W+2,H+2);
          c.rect((box.x-fit.x)/scale,(box.y-fit.y)/scale,box.w/scale,box.h/scale);
          c.clip('evenodd');
        }
        guard(c,reducedMotion);
      }
      return true;
    }finally{c.restore();}
  }
  function bakeCabinetFrame(layout,{createCanvas,dpr=1,maxPixels=1120000,reducedMotion=false}={}){
    if(!layout||!isRect(layout.fit)||!finite(layout.scale))return null;
    const make=createCanvas||((w,h)=>{
      if(root.OffscreenCanvas)return new root.OffscreenCanvas(w,h);
      if(!root.document)return null;
      const canvas=root.document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;
    });
    const {fit}=layout,area=fit.w*fit.h;
    const cap=finite(maxPixels)?Math.max(8,Math.min(1500000,maxPixels)):1120000;
    const density=Math.min(2,finite(dpr)&&dpr>0?dpr:1,Math.sqrt(cap/(2*area)));
    const pw=Math.max(1,Math.floor(fit.w*density)),ph=Math.max(1,Math.floor(fit.h*density));
    if(2*pw*ph>cap)return null;
    const mapped=r=>R(r.x-fit.x,r.y-fit.y,r.w,r.h);
    const stable=Object.freeze({fit:R(0,0,fit.w,fit.h),scale:layout.scale,playfield:mapped(layout.playfield),
      holes:Object.freeze((layout.holes||[]).map(mapped))});
    const layers={};
    for(const layer of ['back','front']){
      const canvas=make(pw,ph),c=canvas?.getContext?.('2d');
      if(!c)return null;
      c.scale(pw/fit.w,ph/fit.h);
      if(!drawCabinetFrame(c,stable,{layer,reducedMotion}))return null;
      layers[layer]=canvas;
    }
    return Object.freeze({pixels:pw*ph*2,draw(c,layer){
      if(!Object.hasOwn(layers,layer)||!c?.drawImage)return false;
      c.drawImage(layers[layer],fit.x,fit.y,fit.w,fit.h);return true;
    }});
  }
  const api=Object.freeze({layoutCabinet,drawCabinetFrame,bakeCabinetFrame,mountProjection,reference:REF,compactHeight:SHORT_H});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_SHIOGANE_FRAME=api;
})(typeof window==='object'?window:globalThis);
