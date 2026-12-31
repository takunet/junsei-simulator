// Original vector playfield. Physical contacts drive the lamps and moving parts.
// Bake the screen print and fixed fittings together at the actual canvas density.
(() => {
  'use strict';
  function create(ctx) {
    const table = globalThis.HarborPinCore.table;
    const brass = ['#60320f','#ecaa43','#fff7bc','#ac6118','#ffd66b','#7b390f'];
    const chrome = ['#24424b','#c2cecd','#fffef1','#8598a1','#2a4349','#aac9d0'];
    const ivory = '#ffedc0', dark = '#061f2c', gold = '#f8bc57';
    const cache = document.createElement('canvas');
    let c, scale = 0;
    function ramp(g, colors) {
      colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
      return g;
    }
    const grad = (x,y,u,v,colors) => ramp(c.createLinearGradient(x,y,u,v),colors);
    const radial = (x,y,r,...colors) => ramp(c.createRadialGradient(x,y,0,x,y,r),colors);
    function rect(x,y,w,h,color) { c.fillStyle=color; c.fillRect(x,y,w,h); }
    function disc(x,y,r,col) {
      c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=col; c.fill();
    }
    function stroke(col,w) { c.lineWidth=w; c.strokeStyle=col; c.stroke(); }
    function line(x,y,u,v,col,w=1) {
      c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); stroke(col,w);
    }
    function path(points,col,pen=0) {
      const p = new Path2D(points);
      if (pen) { c.strokeStyle=col; c.lineWidth=pen; c.stroke(p); }
      else { c.fillStyle=col; c.fill(p); }
    }
    function text(s,x,y,sz,col,width=290) {
      c.font='900 '+sz+'px "Arial Black", sans-serif';
      c.textAlign='center'; c.textBaseline='middle'; c.fillStyle=col;
      c.fillText(s,x,y,width);
    }
    function bolt(x,y,r=3) {
      disc(x,y+1,r+.6,'#101820');
      disc(x,y,r,grad(x-r,y-r,x+r,y+r,chrome));
      line(x-r*.65,y+r*.3,x+r*.65,y-r*.3,'#364548',.9);
    }
    function star(x,y,r,col) {
      c.save(); c.translate(x,y); c.scale(r,r);
      path('M0 -1L.18 -.17 1 0 .18 .17 0 1 -.18 .17 -1 0 -.18 -.17Z',col);
      c.restore();
    }
    function mural() {
      // Port at dusk. All marks below the hardware belong to the printed board.
      rect(0,0,360,560,grad(0,0,0,560,['#041724','#07384a','#0d5661','#072b39','#031422']));
      for (let y=0;y<560;y+=5) for (let x=y%2?0:3;x<360;x+=6) disc(x,y,.7,'#fff7bd0b');
      for(let i=0;i<28;i++) {
        const x=(i*103)%286+18, y=(i*59)%246+42;
        star(x,y,i%5===0?4:1.5,i%5===0?'#ffdc91':'#ffdc9177');
      }
      for(const s of [-1,1]) {
        c.save(); c.translate(161,0); c.scale(s,1);
        path('M96 291L113 246 Q124 213 107 176 L76 104', '#051f2c',18);
        path('M96 291L113 246 Q124 213 107 176 L76 104', '#c07b39',1.8);
        path('M63 268 Q81 225 60 208 L14 166', '#cc9043',1);
        for(let j=0;j<3;j++) {
          const y=272-j*13;
          path('M108 '+y+'l9 -8 5 11 -6 -5Z',j===1?'#e45934':'#f8b049');
        }
        c.restore();
      }
      disc(161,361,101,'#03212d'); stroke('#eca549',2);
      disc(161,361,96,grad(0,265,0,393,['#d65c36','#ee8c45','#ffd684']));
      c.save(); c.clip();
      for (let i=0;i<28;i++) {
        c.save();c.translate(145,309);c.rotate(i*Math.PI/14);
        path('M0 0L-7 -160H7Z','#ffe5a454'); c.restore();
      }
      disc(145,309,31,'#f8db8b');
      path('M145 309L50 272V323Z M145 309L270 270V313Z','#fff1b7a0');
      path('M56 337L94 318 115 330 128 325 160 348 191 340 214 320 226 322 249 303 286 326V391H56Z','#498680');
      path('M50 320L103 345 124 339 166 362 200 354 238 331 283 339V386H50Z','#125363');
      rect(53,364,220,104,grad(0,364,0,430,['#24888c','#0c5264','#06273a']));
      for(let i=0;i<67;i++) {
        const x=60+(i*79)%198, y=365+(i*17)%41;
        line(x,y,x+3+(i*11)%16,y,i%3?'#fff6c44a':'#fff6c492',1);
      }
      path('M193 358L212 336V358Z M215 343V358H224Z M190 361H229L222 367H197Z',ivory);
      path('M192 361H229L222 367H197Z','#8d2725');
      path('M53 380L99 365 124 369 145 360 175 370 190 382 157 379 105 389Z',dark);
      // Hand-drawn, red-banded harbour lighthouse.
      path('M131 367L138 322H152L160 367Z',dark);
      path('M134 364L140 322H150L157 364Z',ivory);
      path('M138 332H152L154 342H137Z M135 353H155L157 364H134Z','#c52f23');
      path('M146 324L148 364H158L151 324Z','#52242759');
      path('M142 364V358Q145 354 148 358V364Z M143 346H146V350H143Z',dark);
      rect(133,316,24,6,dark);rect(130,316,30,2,ivory);
      rect(136,304,18,12,dark);rect(138,305,14,10,'#ffeead');
      path('M132 304L145 295 158 304Z','#992921');
      line(145,291,145,298,dark,1.5);
      star(145,310,10,'white');
      for(const [x,y] of [[185,313],[203,307],[195,295]]) path('M'+x+' '+y+'q5 -1 7 4q1 -5 7 -6q-5 3 -7 9Z',dark);
      c.restore();
      path('M70 399Q161 371 252 399L242 423Q161 402 80 423Z','#041a29');
      for(const dy of [0,26]) {
        c.beginPath(); c.moveTo(78,398+dy); c.quadraticCurveTo(161,374+dy,244,398+dy);
        stroke('#e0ae60',1.4);
      }
      Array.from('ONOMICHI').forEach((ch,i)=>{
        const a=(i-3.5)*.065;
        c.save(); c.translate(161+298*Math.sin(a),400+298*(1-Math.cos(a))); c.rotate(a);
        text(ch,0,1,21,'#9e4121');text(ch,0,0,21,ivory); c.restore();
      });
      text('S E T O   I N L A N D   S E A',161,433,8,gold,117);
    }
    function hardware() {
      path('M0 0H360V560H350V113Q350 11 248 11H110Q10 11 10 111V560H0Z',
        grad(0,0,360,0,['#3d1512','#a74626','#351113','#91341e','#36171b']));
      rect(313,114,37,446,grad(313,0,350,0,['#071017','#425864','#172430','#354854','#090f15']));
      for(let y=151;y<421;y+=21)
        path('M323 '+y+'l8 -7 8 7v5l-8 -7 -8 7Z',y<220?'#f6b7609a':'#edd49c47');
      for (const s of [-1,1]) {
        c.save(); c.translate(161,0);c.scale(s,1);c.translate(-161,0);
        path('M10 160L35 225 10 269Z',grad(10,0,35,0,brass));
        path('M11 170L30 225 11 261Z','#792520');
        path('M10 409L26 438 87 473 89 485 130 513 130 560H10Z',
          grad(0,440,0,560,['#081522','#114856','#092333','#205268']));
        path('M15 444L119 514H117L15 460Z','#e05434');
        path('M15 464L105 511H102L15 473Z',ivory);
        path('M15 479L91 511H86L15 488Z','#e05434');
        path('M55 344L89 420 48 399Z',grad(52,350,85,405,['#ed9a3d','#c43622','#73161d']));
        path('M58 368L74 402 55 393Z','#ffcd6b');
        path('M55 379L61 392 54 388Z','#942416');
        for(let i=0;i<3;i++) star(46+i*12,313+i*6,4,ivory);
        c.restore();
      }
      rect(130,520,62,40,'#010911');
      for(const x of [0,352]) rect(x,0,8,560,grad(x,0,x+8,0,brass));
      for(const x of [19,341]) bolt(x,19,5);
      for(const x of [25,297]) bolt(x,531,5);
      for(const x of [20,302]) bolt(x,223,4);
      text('H A R B O R    L I G H T S',161,39,11,ivory,164);
      for(const x of [65,257]) star(x,39,6,gold);
      text('港 灯',69,537,14,ivory);
      text('PINBALL',255,537,11,ivory);
      line(11,555,310,555,gold,1.6);
      disc(161,164,29,'#143947'); stroke('#ba8043',1);
      disc(161,164,24,'#072637'); stroke('#7e956c',1);
      for(let i=0;i<16;i++) {
        c.save();c.translate(161,164);c.rotate(Math.PI*i/8);
        line(0,-26,0,i%4===0?-30:-28,'#dab473',1);
        c.restore();
      }
      star(161,164,23,'#ba8043');star(161,164,14,'#e6ce97');
      for (const {x,y,r} of table.bumpers) {
        disc(x,y,r+11,'#091e29');stroke('#f7ae48',1.2);
        for(let i=0;i<24;i++) {
          c.save();c.translate(x,y);c.rotate(i*Math.PI/12);
          line(0,r+6,0,r+9,i%2?'#bf6130':'#fcebb5',2);
          c.restore();
        }
        disc(x,y+4,r+2,'#000914a3');
        disc(x,y+1,r+1,grad(x-r,y-r,x+r,y+r,brass));
        disc(x,y,r-2,grad(x-r,y-r,x+r,y+r,chrome));
        disc(x,y,r-4,'#321820');
        disc(x,y-1,r-5,radial(x-6,y-13,r*1.4,'#ffab62','#ef4933','#8a121d','#490912'));
        stroke('#ffe5a9',1.3);
        disc(x,y-1,r-9,'#840f1240');stroke('#f0904c',1);
        text('100',x,y+1,13,'#6d110d');
        text('100',x,y-1,13,ivory);
        star(x,y-11,3,'#ffe3ba');
        line(x-4,y+8,x+4,y+8,'#ffcca3',1);
        c.beginPath(); c.arc(x,y-1,r-7,3.75,4.94);stroke('#ffffff91',1.5);
      }
      // Ordered passes leave no dark seams between adjacent wall segments.
      for(let pass=0;pass<4;pass++) for(const rail of table.rails) {
        const {x,y,x2,y2,r,kind}=rail;
        const shift=[3,0,-.6,-1][pass];
        const width=[2*r+2,2*r,1.27*r,.4*r][pass];
        const colors=kind==='sling'?['#081522','#852728','#f1612d','#ffdc84']:
          kind==='gate'?['#081522','#70492a','#de922b','#fff2aa']:
          ['#031623','#365160','#9ab3ba','#f8fbec'];
        line(x,y+shift,x2,y2+shift,colors[pass],width);
      }
      for(const {x,y,arch} of table.rails) if(!arch) bolt(x,y,2.6);
      for(const x of [10,312,350,84,136,186,238]) {
        const seg=table.rails.find(a=>a.x===x&&a.x2===x&&a.y2>a.y);
        if(seg) line(x-1.1,seg.y+2,x-1.1,seg.y2-2,'#fffef6',1.2);
      }
      for (const {x,y,r} of table.lanes) {
        disc(x,y+1,r+3,'#04141c');
        disc(x,y,r+2,grad(x-r,y-r,x+r,y+r,brass));
        disc(x,y,r,radial(x-5,y-8,r*1.5,'#228781','#144953','#082836'));
      }
    }
    function lamps(s,quiet) {
      table.lanes.forEach(({x,y,r},i)=>{
        const lit=s.lit[i]||(!quiet&&s.laneFlash[i]>.15);
        if(lit) {
          disc(x,y,r*2,radial(x,y,r*2,'#ffeb86','#ffab394a','#ffac3300'));
          disc(x,y,r,radial(x-2,y-4,r*1.3,'#fffdbf','#ffdb69','#f08324'));
        }
        text('SEA'[i],x,y+1,17,lit?'#651917':'#faedbf');
        if(s.lit[i]) line(x-4,y+10,x+4,y+10,'#651917',1.4);
      });
      disc(161,164,14,'#06222e');
      text('×'+s.multiplier,161,165,14,ivory);
      if(quiet)return;
      table.bumpers.forEach(({x,y,r},i)=>{
        if(s.bumperFlash[i]<=0)return;
        c.globalAlpha=s.bumperFlash[i]*.82;
        disc(x,y,r*2,radial(x,y,r*2,'#ffe06f66','#ffb234a5','#ff833000'));
        c.beginPath();c.arc(x,y,r+4,0,7); stroke('#fff7af',3);
        c.globalAlpha=1;
      });
      table.rails.forEach(({x,y,x2,y2,kind},i)=>{
        if(s.railFlash[i]<=0||kind!=='sling')return;
        c.globalAlpha=s.railFlash[i];
        line(x,y,x2,y2,'#fff1ad',6);
        c.globalAlpha=1;
      });
    }
    function moving(s) {
      for(const {x,y,x2,y2,r} of s.flippers) {
        line(x+1,y+5,x2+1,y2+5,'#010913a8',r*2+3);
        line(x,y+2,x2,y2+2,'#681520',r*2+1);
        line(x,y,x2,y2,'#ff4d2c',r*2);
        line(x,y-1,x2,y2-1,'#864521',r*1.45);
        line(x,y-2,x2,y2-2,grad(x,y-6,x,y+3,['#fffdf0','#f6dfad','#e4b56d']),r*1.25);
        line(x*.7+x2*.3,y*.7+y2*.3-2,x2,y2-2,'#a83a21',1.7);
        bolt(x,y-2,4);
      }
      const head=492+s.power*32;
      rect(327,head,8,560-head,grad(327,head,335,head,chrome));
      for(let i=0;i<9;i++) {
        const y=head+10+i*(546-head)/9;
        line(323,y,339,y-3,'#03131a',4);
        line(323,y,339,y-3,grad(323,y,339,y,chrome),2.4);
      }
      line(321,head+6,341,head+6,'#571518',8);
      line(321,head+3,341,head+3,'#fc542a',6);
      line(321,head+2,341,head+2,'#ffb566',1);
      rect(313,555,37,5,grad(313,0,350,0,brass));
      if(s.power>0) {
        line(322,465,322,465-s.power*186,gold,3.5);
        line(322,465,322,465-s.power*186,ivory,1);
      }
      const {x,y,r}=s.ball;
      if(y-r>560||s.phase==='drain'||s.phase==='over')return;
      disc(x+2,y+4,r*1.48,radial(x+2,y+4,r*1.48,'#000916d9','#000a18aa','#00091600'));
      disc(x,y,r+.7,'#001623');
      disc(x,y,r,grad(x,y-r,x,y+r,['#637988','#f3ffff','#becbd1','#365564','#092032','#798e98','#d5dfdd']));
      c.save(); c.translate(x,y);
      path('M-7 1Q-6 -6 -2 -7L-1 -5Q-5 -3 -7 1 M2 -7Q6 -6 7 -1L5 -1Q4 -4 2 -4Z','#fff');
      path('M-7 3Q-3 8 2 6L6 3Q0 6 -7 3Z','#c78249');
      disc(-2,-4,1.7,'white');
      c.restore();
    }
    return function draw(s,quiet) {
      const density=ctx.getTransform().a;
      if(scale!==density || !scale) {
        scale=density;
        cache.width=Math.round(360*scale);cache.height=Math.round(560*scale);
        c=cache.getContext('2d');
        c.setTransform(scale,0,0,scale,0,0);
        c.lineJoin=c.lineCap='round';
        mural(); hardware();
      }
      c=ctx;
      c.save();c.lineJoin=c.lineCap='round';
      c.drawImage(cache,0,0,360,560);
      lamps(s,quiet); moving(s);
      c.restore();
    };
  }
  globalThis.HarborPinArt={create};
})();
