/* Original canvas art; browser / native Canvas share the same renderer.
 * No copied manufacturer cabinet, symbols, logo, photo or audio. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./normal_slot_core.js'):root.JunseiNormalSlot);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.JunseiNormalSlotView=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(core){
 'use strict';
 const W=390,H=678;
 const wrap=x=>((x%21)+21)%21;
 const grad=(c,x,y,x2,y2,stops)=>{const g=c.createLinearGradient(x,y,x2,y2);for(const [at,col] of stops)g.addColorStop(at,col);return g;};
 const radial=(c,x,y,r,stops)=>{const g=c.createRadialGradient(x,y,0,x,y,r);for(const [at,col] of stops)g.addColorStop(at,col);return g;};
 const rr=(c,x,y,w,h,r,fill,stroke,sw=1)=>{
   c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=sw;c.strokeStyle=stroke;c.stroke();}
 };
 const label=(c,t,x,y,fs=12,col='#e9ede9',align='center',weight=600)=>{
   c.font=weight+' '+fs+'px "Noto Sans CJK JP", sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(t,x,y);
 };
 const ellipse=(c,x,y,rx,ry,fill,stroke)=>{
   c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=1.3;c.strokeStyle=stroke;c.stroke();}
 };
 const path=(c,pts,fill,stroke,sw=1.4)=>{
   c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath();
   c.fillStyle=fill;c.fill();if(stroke){c.lineJoin='round';c.lineWidth=sw;c.strokeStyle=stroke;c.stroke();}
 };
 const steel=(c,x,y,w)=>grad(c,x,y,x+w,y,[[0,'#202d33'],[.11,'#7d919c'],[.2,'#f0f9f8'],[.28,'#596b72'],[.54,'#1f2c32'],[.81,'#b6c3c8'],[.92,'#f6f1e3'],[1,'#4e5962']]);
 const gold=(c,x,y,h)=>grad(c,x,y,x,y+h,[[0,'#f9e8b5'],[.15,'#faf3d5'],[.33,'#997049'],[.58,'#3b342d'],[.75,'#d5b77b'],[1,'#574a3a']]);
 function ball(c,x,y,r,hi,mid,lo){
   const f=c.createRadialGradient(x-r*.31,y-r*.37,r*.06,x,y,r);f.addColorStop(0,hi);f.addColorStop(.43,mid);f.addColorStop(1,lo);
   ellipse(c,x,y,r,r*.92,f,'#342336');ellipse(c,x-r*.28,y-r*.39,r*.24,r*.1,'#ffffffa3');
 }
 // Each graphic is hand-built from generic symbols, not reference artwork.
 function drawSymbol(c,key,cx,cy,scale=1){
   c.save();c.translate(cx,cy);c.scale(scale,scale);
   switch(key){
    case '7':
      path(c,[[-30,-17],[29,-17],[31,-8],[10,5],[1,21],[-17,21],[-8,4],[8,-8],[-23,-8],[-28,-2]],
        grad(c,0,-17,0,21,[[0,'#ffba9a'],[.16,'#ee412d'],[.55,'#c51d31'],[1,'#6d1333']]),'#702c2c',2.4);
      path(c,[[-29,-15],[26,-15],[24,-11],[-25,-9]],'#fff3d6');
      path(c,[[27,-8],[11,1],[-1,18],[-13,18],[0,0],[18,-8]],'#8d243b');
      c.strokeStyle='#ffc176';c.lineWidth=.85;c.beginPath();c.moveTo(-25,-5);c.lineTo(-9,-5);c.lineTo(-14,16);c.stroke();break;
    case 'B':
      for(const y of [-18,2]){
        rr(c,-34,y,68,17,8,grad(c,0,y,0,y+17,[[0,'#69727d'],[.22,'#121823'],[.82,'#080d17'],[1,'#4c5460']]),'#9d8869',1.3);
        c.fillStyle='#d9e4e333';c.fillRect(-23,y+2,46,.8);
        label(c,'BAR',0,y+8.4,13,'#f26461','center',900);
      }break;
    case 'G':
      path(c,[[-6,-12],[-23,-21],[-31,-12],[-16,1],[2,-4]],'#4d6b2a','#294831');
      path(c,[[4,-9],[19,-21],[31,-11],[14,0]],'#638130','#294831');
      for(const [x,y] of [[-15,-7],[0,-9],[15,-6],[-9,4],[7,5],[-1,15]])ball(c,x,y,8.8,'#e8f6b0','#7faf42','#264b2c');break;
    case 'C':
      c.strokeStyle='#46532a';c.lineWidth=3;c.beginPath();c.moveTo(-15,4);c.quadraticCurveTo(-7,-14,1,-18);c.quadraticCurveTo(9,-10,13,4);c.stroke();
      path(c,[[0,-14],[-19,-20],[-28,-13],[-12,-6]],'#5f8738','#374f2c');
      ball(c,-15,7,13,'#ffb4a5','#c52637','#63142e');ball(c,14,9,13,'#ffc3b0','#dd3d44','#751735');break;
    case 'L':
      path(c,[[-27,12],[-20,7],[-16,-7],[-10,-16],[0,-20],[10,-16],[16,-7],[20,7],[27,12]],
        grad(c,0,-20,0,14,[[0,'#b3752b'],[.19,'#fff3a4'],[.43,'#ddaf4e'],[.7,'#8b542c'],[1,'#f6de97']]),'#694827',2);
      ellipse(c,0,12,28,5,'#d39f42','#694827');ball(c,0,16,5.5,'#ffeac3','#b7823d','#795635');break;
    case 'P':
      // Original circus-clown portrait, generic role, no commercial mascot.
      for(const dx of [-19,19])for(const y of [-1,5,11])ball(c,dx,y,5.8,'#ffd28c','#d39343','#8b583b');
      ellipse(c,0,5,20,15,grad(c,0,-9,0,19,[[0,'#fff9dd'],[.5,'#eccca8'],[1,'#b58279']]),'#66394a');
      rr(c,-21,-16,42,7,3,grad(c,0,-16,0,-9,[[0,'#e6ecf0'],[.38,'#3a5c75'],[1,'#25334f']]),'#30314a');
      rr(c,-15,-23,30,13,3,grad(c,0,-23,0,-10,[[0,'#6c90ac'],[.6,'#305675'],[1,'#1e3458']]),'#273650');
      c.fillStyle='#c65758';c.fillRect(-14,-13,28,4);
      for(const x of [-8,8])ellipse(c,x,1,3,4,'#fff5e4','#855552');
      ellipse(c,-7,1,1.2,2,'#2e3445');ellipse(c,7,1,1.2,2,'#2e3445');
      ball(c,0,6,5.2,'#ffd6b0','#db424c','#8e3e47');
      c.strokeStyle='#6d3547';c.lineWidth=1.8;c.beginPath();c.arc(0,7,9,.3,Math.PI-.3);c.stroke();
      path(c,[[-12,17],[-20,13],[-18,21],[0,23],[18,21],[20,13],[12,17]],'#e8e6db','#705f67');break;
    case 'R':
      // Generic small rhinoceros silhouette with separate hooves and horn.
      ellipse(c,-7,1,25,15,grad(c,0,-14,0,16,[[0,'#ffca80'],[.27,'#e4a352'],[.61,'#ba6f35'],[1,'#814a34']]),'#3e465c');
      ellipse(c,18,3,15,12,grad(c,0,-9,0,15,[[0,'#ffdda0'],[.43,'#d59a52'],[1,'#9b6037']]),'#3e465c');
      c.strokeStyle='#e2d9e7';c.lineWidth=1.1;c.beginPath();c.ellipse(-7,-3,17,7,-.14,Math.PI*1.13,Math.PI*1.8);c.stroke();
      path(c,[[22,-4],[31,-16],[32,1]],'#f8ecd2','#5c6174');
      for(const x of [-26,-12,10,21]){
        rr(c,x,11,8,10,2,grad(c,x,11,x+8,11,[[0,'#c17d3d'],[.33,'#eab46d'],[1,'#8c5735']]),'#414f64');
        c.fillStyle='#424b66';c.fillRect(x+1,18,6,2);
      }
      ellipse(c,22,1,1.8,1.8,'#1a253c');ellipse(c,7,-10,5,3,'#a1aec9','#3e465c');break;
   }
   c.restore();
 }
 function makeFilmBank(factory){
   const pitch=60,scale=2,length=(21+6)*pitch;
   return core.STRIPS.map(strip=>{
     const film=factory(100*scale,length*scale),f=film.getContext('2d');f.scale(scale,scale);
     f.fillStyle=grad(f,0,0,100,0,[[0,'#a9b8bc'],[.04,'#c4cfcf'],[.14,'#f7f7ec'],[.35,'#fcf9ee'],[.76,'#fffdf4'],[.92,'#e6e9e0'],[1,'#aebac0']]);f.fillRect(0,0,100,length);
     for(let row=0;row<27;row++){
       const y=row*pitch;
       f.fillStyle='#6e837d30';f.fillRect(8,y,84,.65);
       for(const x of [3,95]){f.fillStyle='#657d7d90';f.fillRect(x,y,1.15,pitch);f.fillStyle='#eef5ee';f.fillRect(x+1.5,y+13,2.3,6);f.fillStyle='#76878b';f.fillRect(x+1.5,y+12,2.3,5);}
       for(let k=0;k<18;k++){f.fillStyle=k%2?'#54696909':'#ffffff2b';const x=7+(k*13+row*7)%85;f.fillRect(x,y+k*3.1,Math.min(7,93-x),.25);}
       drawSymbol(f,strip[wrap(row-3)],50,y+pitch/2,1.03);
     }
     // Motion exposure is once-cached, never a live blur filter.
     const blur=factory(100*scale,length*scale),b=blur.getContext('2d');b.drawImage(film,0,0);
     b.globalAlpha=.38;for(const d of [-14,-6,6,14])b.drawImage(film,0,d*scale);b.globalAlpha=1;
     return {film,blur,pitch,scale};
   });
 }
 function reel(c,i,x,y,w,h,phase,running,quiet,bank,seatPx=0){
   rr(c,x-4,y-4,w+8,h+8,10,steel(c,x,y,w),'#151b23',1.5);
   c.save();c.beginPath();c.roundRect(x,y,w,h,6);c.clip();
   c.fillStyle=grad(c,x,y,x+w,y,[[0,'#7f8e8f'],[.07,'#d8ddda'],[.25,'#fffcf0'],[.65,'#fffff8'],[.91,'#e9ebe0'],[1,'#95a3a4']]);c.fillRect(x,y,w,h);
   const centre=Math.floor(phase),frac=phase-centre,ph=57;
   if(running&&quiet){
     label(c,'回転中',x+w/2,y+h/2,14,'#35404b');
   }else if(bank){
     const {film,blur,pitch,scale}=bank[i],source=running?blur:film;
     const radius=174,angular=y=>Math.asin((y-h/2)/radius)*21/(2*Math.PI)*pitch;
     const center=(wrap(phase)+3.5)*pitch+seatPx;
     for(let yy=0;yy<h;yy+=2){
       const bh=Math.min(2,h-yy),a=angular(yy),b=angular(yy+bh);
       c.drawImage(source,0,(center+a)*scale,source.width,(b-a)*scale,x,y+yy,w,bh);
     }
   }else{
     for(let off=-2;off<=2;off++){
       const v=(off-frac)*ph,yy=y+h/2+v;
       c.save();
       if(running){c.globalAlpha=.86;drawSymbol(c,core.STRIPS[i][wrap(centre+off)],x+w/2,yy+3,.67);}
       c.globalAlpha=1;drawSymbol(c,core.STRIPS[i][wrap(centre+off)],x+w/2,yy, .77*(1-Math.min(.12,Math.abs(v)/600)));
       c.restore();
       c.fillStyle='#59665e17';c.fillRect(x+5,yy+ph/2,w-10,.7);
     }
   }
   for(let k=0;k<11;k++){c.fillStyle=k%2?'#1a263308':'#ffffff28';c.fillRect(x+3+k*(w-6)/11,y,1.1,h);}
   c.fillStyle=grad(c,x,y,x,y+h,[[0,'#17222bba'],[.12,'#25394729'],[.33,'#ffffff00'],[.52,'#ffffff00'],[.86,'#19303d21'],[1,'#131f29bf']]);c.fillRect(x,y,w,h);
   c.fillStyle='#ffffff27';c.fillRect(x+11,y+7,w-22,2);
   c.fillStyle=grad(c,x,y,x+w,y+h,[[0,'#ffffff25'],[.17,'#ffffff08'],[.21,'#ffffff00'],[.68,'#ffffff00'],[1,'#ebf8ff22']]);c.fillRect(x,y,w,h);
   c.restore();
   if(!running){c.fillStyle='#d9c6a2';c.fillRect(x+1,y+h/2-1.5,6,3);c.fillRect(x+w-7,y+h/2-1.5,6,3);}
 }
 function lamp(c,x,y,on,quiet,style,age=0){
   rr(c,x-5,y-5,117,67,15,steel(c,x,y,117),'#55515a');
   const f=on?radial(c,x+54,y+30,64,[[0,'#73aefc'],[.36,'#4839b7'],[.71,'#22225e'],[1,'#131b39']]):
    grad(c,x,y,x,y+57,[[0,'#262b3d'],[.45,'#101423'],[1,'#23283d']]);
   if(on&&!quiet){c.save();c.shadowBlur=16;c.shadowColor='#8d75e4';rr(c,x,y,107,57,11,f,'#d8bafa',1.6);c.restore();}
   else rr(c,x,y,107,57,11,f,on?'#e0c5ff':'#3e4c64',1.2);
   const topOn=on&&style!=='CHANCE_FIRST'&&(style!=='JUN_DELAY'||age>=200||quiet);
   const chanceOn=on&&style!=='JUN_ONLY'&&(style!=='CHANCE_DELAY'||age>=200||quiet);
   label(c,'JUN!',x+53,y+17,18,topOn?'#fff5d6':'#565f76','center',900);
   if(chanceOn&&style==='RAINBOW'){
     const hues=['#f48f9a','#f9c686','#f7e3a6','#bfe6b0','#b0cff9','#e4bafa'];const word='CHANCE';
     for(let i=0;i<word.length;i++)label(c,word[i],x+18+i*14,y+40,15,hues[(i+(quiet?0:Math.floor(age/180)))%hues.length],'center',900);
   }else label(c,'CHANCE',x+53,y+40,15,chanceOn?'#fff4d3':'#596176','center',900);
   c.fillStyle='#ffffff21';c.fillRect(x+12,y+5,82,1.7);
 }
 function cap(c,x,y,r,active,text){
   ellipse(c,x,y+4,r+4,r+4,'#111b22','#5d6870');
   ellipse(c,x,y,r+3,r+3,steel(c,x-r,y,r*2+4),'#273239');
   ellipse(c,x,y,r,r,radial(c,x-r*.21,y-r*.31,r*1.32,active?[[0,'#ffddc1'],[.33,'#e16c4c'],[.7,'#9d3040'],[1,'#5b252e']]:[[0,'#6c8796'],[.44,'#425865'],[1,'#28313d']]),'#24303a');
   ellipse(c,x-r*.15,y-r*.33,r*.49,r*.17,active?'#ffffff3a':'#ffffff20');
   label(c,text,x,y+2,12,active?'#fff7e6':'#e5edf2','center',800);
 }
 function digits(c,txt,x,y,w){
   rr(c,x,y,w,33,5,'#0a101a','#82735e');
   label(c,txt,x+w/2,y+17,22,'#ff9973','center',800);
 }
 function render(c,state,opts={}){
   const v=core.publicView(state),quiet=!!opts.quiet,phase=opts.phases||state.positions;
   c.save();c.scale((opts.width||W)/W,(opts.height||H)/H);
   c.fillStyle='#101721';c.fillRect(0,0,W,H);
   rr(c,8,7,374,570,20,gold(c,8,7,570),'#141a23',2);
   rr(c,13,12,364,560,17,grad(c,13,12,377,572,[[0,'#575a72'],[.16,'#203650'],[.57,'#142c42'],[.85,'#5e283d'],[1,'#29243d']]),'#d0c29b',1.4);
   // Enamel shoulder and perforated speaker grilles.
   rr(c,25,25,340,116,13,grad(c,25,25,365,141,[[0,'#8c384b'],[.38,'#522b47'],[.71,'#354064'],[1,'#284962']]),'#c69c72',1.3);
   for(const x of [38,324]){
     rr(c,x,39,27,50,7,'#142131','#9b8281');
     for(let a=0;a<5;a++)for(let b=0;b<9;b++)ellipse(c,x+5+a*4.3,44+b*4.9,1.1,1.0,'#6c7985');
   }
   c.save();c.strokeStyle='#f8d3a550';c.lineWidth=1.2;
   for(const sign of [-1,1])for(let i=0;i<4;i++){
     const x=195+sign*(110-i*8);c.beginPath();c.moveTo(x,33+i*3);c.quadraticCurveTo(x-sign*25,66,x-sign*8,91-i*2);c.stroke();
   }
   c.restore();
   label(c,'アイムジュンチャン',195,51,22,'#fff2d2','center',900);
   label(c,'TYPE A  ·  3 REELS',195,80,11,'#eac5aa','center',700);
   rr(c,36,103,318,29,7,'#111b28','#a3988d');
   const stats=[['G',String(v.g)],['BB',String(v.big)],['RB',String(v.reg)],['差枚',(v.diff>0?'+':'')+String(v.diff)]];
   stats.forEach(([k,n],i)=>{let x=75+i*80;label(c,k,x-16,117,10,'#aebbc1');label(c,n,x+12,117,15,i===1?'#fd917e':i===2?'#9dc9fc':'#eaf1df','center',800);});
   rr(c,25,150,340,193,12,'#121b27','#b7a681',2);
   rr(c,30,155,330,183,9,null,'#dce3df68',.75);
   // Thin brushed shoulder inserts and neutral illumination.
   for(const side of [17,365]){
     rr(c,side,151,7,192,3,steel(c,side,0,7),'#3a4b58');
     for(let y=165;y<332;y+=17)rr(c,side+2,y,3,11,1,'#ffe9ad54');
   }
   const rw=94,rx=[44,148,252];rx.forEach((x,i)=>reel(c,i,x,163,rw,165,phase[i],v.spinning[i],quiet,opts.filmBank,opts.seatOffsets?.[i]||0));
   if(v.bet||state.spin){c.strokeStyle='#cba75a88';c.lineWidth=1;c.beginPath();c.moveTo(36,244.5);c.lineTo(354,244.5);c.stroke();}
   for(const x of [29,361])for(const y of [162,333])ellipse(c,x,y,2.6,2.6,'#d4c7ae','#54555a');
   lamp(c,40,366,v.lamp,quiet,v.lampStyle,opts.lampElapsed||0);
   label(c,'CREDIT',202,377,10,'#d7d7d7');digits(c,String(v.credit).padStart(2,'0'),172,386,60);
   label(c,'PAYOUT',303,377,10,'#d7d7d7');digits(c,String(v.payout).padStart(2,'0'),274,386,58);
   label(c,'手持ち '+v.tray+'枚',254,434,11,'#c2cdd4');
   rr(c,25,452,340,102,11,grad(c,0,452,0,554,[[0,'#7b8493'],[.04,'#e5e8e6'],[.14,'#354455'],[.65,'#242e3d'],[1,'#4e5969']]),'#d3c4a3');
   cap(c,59,491,22,!!v.bet,'BET');
   ellipse(c,113,514,15,7,'#151d26','#9a9a94');
   path(c,[[109,512],[113,512],[129,472],[124,469]],steel(c,111,0,19),'#202935');
   ball(c,126,474,13,'#ffe1a6','#b84247','#5c293d');
   [191,254,317].forEach((x,i)=>cap(c,x,494,23,v.spinning[i],['左','中','右'][i]));
   label(c,'MAX BET',59,535,9,'#dce7ed');label(c,'レバー',124,535,9,'#dce7ed');
   [191,254,317].forEach((x,i)=>label(c,'STOP',x,535,9,'#dce7ed'));
   rr(c,13,586,364,81,9,'#172332','#506170');
   label(c,'ゲーム内予算',28,602,11,'#c3ccd4','left',700);
   label(c,'¥'+v.invested.toLocaleString()+' / ¥'+v.budget.toLocaleString(),362,602,13,'#f8e5b7','right',700);
   const rate=v.budget?Math.min(1,v.invested/v.budget):0;
   rr(c,28,616,334,4,2,'#40505a');if(rate)rr(c,28,616,334*rate,4,2,'#cdac73');
   label(c,'財布 ¥'+v.virtualWallet.toLocaleString(),28,640,12,'#d8e8ea','left');
   const special={ONE_G:'1G BB',TWO_TO_FIVE_G:'2–5G BB',FIFTY_FIVE_G:'55G BB',REPEATED_DIGIT:'ゾロ目 BB'};
   label(c,v.waiting?'WAIT '+((opts.waitRemaining??v.waitRemaining)/1000).toFixed(1)+'s':v.mode?(v.special?special[v.special]:v.mode==='BIG'?'BIG BONUS':'REG BONUS'):v.lamp?'ボーナス図柄を揃える':'通常遊技',362,640,12,'#a9d1d7','right');
   label(c,'非公式・ゲーム内メダル専用',195,659,8,'#98a4aa');
   c.restore();
 }
 return Object.freeze({render,drawSymbol,makeFilmBank,drawLamp:lamp,W,H});
});
