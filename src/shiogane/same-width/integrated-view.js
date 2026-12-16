/* Layout study for product canvas and its DOM overlay; no movement/source RNG. */
((root)=>{
  'use strict';
  const modules=()=>typeof module==='object'&&module.exports?{
    sceneReader:require('./render/single-carriage-draw.js'),oldFrame:require('./render/shiogane_cabinet_frame.js'),
    reels:require('./shiogane-reel-show.js'),flap:require('./supply-flap.js')
  }:{sceneReader:root.__JUN_SINGLE_CARRIAGE_VIEW,oldFrame:root.__JUN_SHIOGANE_FRAME,
    reels:root.__JUN_SHIOGANE_REELS,flap:root.__JUN_SHIOGANE_SUPPLY_FLAP};
  const W=760,H=744,baseLayout={
    playfield:[66,251,628,430],reelWindow:[138,93,484,149],plate:[204,4,352,88],guardLeft:[46,250,20,415],guardRight:[694,250,20,415]
  };
  const tallLayout={...baseLayout,
    playfield:[74,220,612,486],reelWindow:[146,82,468,129],plate:[204,4,352,77],
    guardLeft:[52,221,20,453],guardRight:[688,221,20,453]};
  const fin=Number.isFinite;
  const isTall=core=>fin(core?.geometry?.mainHalf)&&fin(core.geometry.carriageHalf)&&
    core.geometry.mainHalf<.95&&Math.abs(core.geometry.mainHalf-core.geometry.carriageHalf)<.002;
  function layout(width,height,{tall=false}={}){
    const layoutRaw=tall?tallLayout:baseLayout;
    if(![width,height].every(fin)||width<=0||height<=0)return null;
    const scale=Math.min(width/W,height/H),x=(width-W*scale)/2,y=(height-H*scale)/2;
    const map=([a,b,p,q])=>Object.freeze({x:x+a*scale,y:y+b*scale,width:p*scale,height:q*scale});
    return Object.freeze({x,y,scale,fit:map([0,0,W,H]),playfield:map(layoutRaw.playfield),reelWindow:map(layoutRaw.reelWindow),
      plate:map(layoutRaw.plate),glass:[map(layoutRaw.guardLeft),map(layoutRaw.guardRight)]});
  }
  function path(c,p,close=true){
    c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath();
  }
  function poly(c,p,fill,edge,w=1){
    path(c,p);if(fill){c.fillStyle=fill;c.fill();}if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke();}
  }
  const gradient=(c,x,y,X,Y,stops)=>{
    const g=c.createLinearGradient(x,y,X,Y);stops.forEach(([i,v])=>g.addColorStop(i,v));return g;
  };
  function disc(c,x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
  }
  function line(c,p,col,w=1){path(c,p,false);c.strokeStyle=col;c.lineWidth=w;c.stroke();}
  function screw(c,x,y,r=.95){
    disc(c,x+.55,y+.75,4.2*r,'#160b10');
    disc(c,x,y,3.8*r,gradient(c,x-3,y-4,x+3,y+4,
      [[0,'#f1d39a'],[.38,'#af8353'],[.61,'#8b5839'],[1,'#4a2c25']]));
    line(c,[[x-2.1*r,y+1.1*r],[x+1.8*r,y-1.0*r]],'#4d2d27',.86*r);
    line(c,[[x-1.8*r,y+.3*r],[x+1.8*r,y-1.7*r]],'#f5ce9588',.64*r);
  }
  function milkBulb(c,x,y,r){
    disc(c,x,y+.5,r+2.5,'#210f13');disc(c,x,y,r+1.55,'#a47643');
    const g=c.createRadialGradient(x-r*.31,y-r*.32,r*.13,x,y,r);
    [[0,'#fff4d9'],[.33,'#f7e7bb'],[.61,'#dec398'],[.84,'#b89059'],[1,'#87613d']].forEach(([i,v])=>g.addColorStop(i,v));
    disc(c,x,y,r,g);line(c,[[x-r*.45,y-r*.40],[x+r*.22,y-r*.54]],'#fff2cd70',.72);
  }
  function enamel(c,left=true){
    c.save();if(!left){c.translate(760,0);c.scale(-1,1);}
    const edge=gradient(c,28,56,77,675,[[0,'#50232e'],[.24,'#732b3d'],[.43,'#441c2a'],
      [.57,'#3a1627'],[.76,'#602238'],[1,'#321824']]);
    poly(c,[[24,34],[95,36],[108,80],[96,219],[78,264],[86,593],[109,689],[66,719],[25,706]],edge,'#30171d',2.1);
    line(c,[[38,44],[87,46],[96,86],[88,218],[69,266],[76,597],[95,684]],'#d09e6493',1.65);
    line(c,[[31,54],[32,319],[44,556],[52,660]],'#e5c5a24f',2.45);
    line(c,[[46,62],[47,331],[57,545],[69,660]],'#180c119e',.82);
    for(const [x,y] of [[57,97],[55,131],[53,165]])milkBulb(c,x,y,6.9);
    for(const q of [[70,48],[74,226],[56,584],[77,695]])screw(c,...q,1.1);
    // Black/gold floral geometry is original, cut into the lacquer panel.
    poly(c,[[44,641],[54,626],[66,640],[55,656]],'#401b29','#b48459',1);
    poly(c,[[47,640],[54,632],[62,640],[54,649]],'#935a40','#e1bb7c',.7);
    c.restore();
  }
  function create({width,height,core,canvasFactory,dpr=1}={}){
    const m=modules(),tall=isTall(core),layoutRaw=tall?tallLayout:baseLayout,l=layout(width,height,{tall});
    if(!l||!core||!m.sceneReader||!m.oldFrame)return null;
    const p=l.playfield,vw=Math.max(1,Math.round(p.width)),vh=Math.max(1,Math.round(p.height));
    const panel=m.sceneReader.make({width:vw,height:vh,core,shot:tall?'headOnTall':'headOnRaised'});if(!panel)return null;
    const make=canvasFactory||(root.document?((w,h)=>{const c=root.document.createElement('canvas');c.width=w;c.height=h;return c;}):null);
    let plate=null,old=false;
    function logo(c){
      if(!old){
        old=true;
        if(make){
          plate=make(760,188);const x=plate?.getContext?.('2d');
          const a=m.oldFrame.layoutCabinet(0,0,760,964,{shot:'headOnRaised'});
          if(x&&a)m.oldFrame.drawCabinetFrame(x,a,{layer:'back',shot:'headOnRaised',deckField:panel.field});
          else plate=null;
        }
      }
      if(plate)c.drawImage(plate,60,22,642,165,...layoutRaw.plate);
      else{
        c.fillStyle='#49212b';c.fillRect(...layoutRaw.plate);
        c.font='bold 34px "Noto Sans CJK JP", sans-serif';c.fillStyle='#f5e0b5';c.textAlign='center';c.textBaseline='middle';
        c.fillText('潮鋼タワー',W/2,53);
      }
    }
    function background(c){
      const metal=gradient(c,0,0,W,H,[[0,'#3b2626'],[.42,'#2c1d21'],[1,'#140e13']]);
      poly(c,[[37,6],[723,6],[751,34],[749,718],[728,738],[31,738],[11,716],[9,34]],metal,'#120d11',4);
      const brass=gradient(c,30,0,730,0,[[0,'#5f3d2b'],[.22,'#b78956'],[.48,'#d8b684'],[.72,'#9e6d45'],[1,'#603d30']]);
      // Lower back panel recedes without a full-height decorative ladder.
      poly(c,[[61,218],[700,218],[708,685],[683,711],[74,711],[54,687]],gradient(c,0,225,0,714,
        [[0,'#4c2c30'],[.48,'#3a2726'],[1,'#1c1519']]),'#51312e',1.9);
      if(tall){enamel(c,true);enamel(c,false);}
      for(const side of [-1,1]){
        if(tall)continue;
        const x=380+side*344,z=380+side*330;
        poly(c,[[x,42],[z,69],[z,683],[x,713]],brass,'#38251e',1.7);
        line(c,[[x,42],[x+side*1,219],[x+side*2,689]],'#f2c98686',1.2);
        for(const k of [96,240,650]){disc(c,z+side*5,k,4.0,'#2c1a18');disc(c,z+side*5,k,1.9,'#ba925f');}
      }
      const bottom=tall?219:252,insertTop=tall?80:92;
      poly(c,[[118,insertTop-6],[642,insertTop-6],[656,insertTop+11],[650,bottom-20],
        [631,bottom],[128,bottom],[107,bottom-21],[104,insertTop+13]],
        gradient(c,0,insertTop-7,0,bottom+3,[[0,'#916749'],[.20,'#57382d'],[.62,'#4b2d28'],[1,'#927053']]),'#25171a',2.0);
      poly(c,[[127,insertTop],[633,insertTop],[637,bottom-10],[123,bottom-10]],'#1b1116','#a77848',1.1);
      for(const x of [124,636])for(const y of [insertTop+25,bottom-31]){
        if(tall)screw(c,x,y,1.11);
        else{disc(c,x,y,4,'#2c1a1a');disc(c,x-.7,y-.7,2,'#8f5f38');}
      }
      if(tall){
        // Very narrow highlights sell the glass without washing out a coin,
        // a checker mouth, or the floor opening.
        for(const x of [99,660]){
          line(c,[[x,224],[x+1,414],[x-.5,565]],'#f8dcad23',1.8);
          line(c,[[x+3,240],[x+2,423]],'#a9876c39',.75);
        }
      }
      logo(c);
    }
    function mapDrop(){
      const drop=panel.drop;
      const v=layoutRaw.playfield;
      return {l:v[0]+drop.x0*v[2]/vw,r:v[0]+drop.x1*v[2]/vw,t:v[1]+drop.y0*v[3]/vh,b:v[1]+drop.y1*v[3]/vh};
    }
    function fascia(c){
      const {l:L,r:R,t:T,b:B}=mapDrop();
      poly(c,[[L-14,T],[R+14,T],[700,692],[680,713],[80,713],[59,692]],
        gradient(c,0,T,0,717,[[0,'#2b1b1d'],[.31,'#45272c'],[.73,'#311c22'],[1,'#1d1417']]),'#25181b',1.9);
      poly(c,[[L-5,T],[R+5,T],[R+4,B+6],[L-4,B+6]],
        gradient(c,0,T,0,B+8,[[0,'#a4815b'],[.57,'#5c4133'],[1,'#a47a53']]),'#36241d',1.45);
      poly(c,[[L,T],[R,T],[R-4,B],[L+4,B]],'#0c1013','#160e11',.85);
      line(c,[[L+4,B+2],[R-4,B+2]],'#c39964b7',1.65);
      line(c,[[99,699],[659,699]],'#8e6344a5',1.1);
      // Glass edges remain outside the live aperture.
      for(const geom of [layoutRaw.guardLeft,layoutRaw.guardRight]){
        const [x,y,w,h]=geom;
        c.fillStyle=gradient(c,x,y,x+w,y+h,[[0,'#271b21'],[.32,'#ab7f5372'],[1,'#56342985']]);
        c.fillRect(x,y,w,h);
        line(c,[[x+8,y+7],[x+8,y+h-5]],'#c39a654f',2.5);
      }
    }
    function draw(c,s,{reel,flap,clear=true,reduced=false}={}){
      if(!c||!s)return null;
      c.save();
      try{
        if(clear)c.clearRect(0,0,width,height);
        c.translate(l.x,l.y);c.scale(l.scale,l.scale);
        c.beginPath();c.rect(0,0,W,H);c.clip();
        background(c);fascia(c);
        if(reel&&m.reels){
          c.save();c.translate(layoutRaw.reelWindow[0],layoutRaw.reelWindow[1]);
          m.reels.draw(c,reel,{width:layoutRaw.reelWindow[2],height:layoutRaw.reelWindow[3]});
          c.restore();
        }
        const v=layoutRaw.playfield;
        c.save();
        let result;
        try{
          c.translate(v[0],v[1]);c.scale(v[2]/vw,v[3]/vh);
          c.beginPath();c.rect(0,0,vw,vh);c.clip();
          result=panel.draw(c,s,{reduced});
          // Physical orbs are drawn only from the real scene. If caller uses
          // the product orb layer already, pass the snapshot through that
          // layer, not an extra synthetic invocation of this renderer.
          for(const q of s.orbs||[]){
            if(q.visible===false||![q.x,q.y,q.z,q.radius].every(fin)||q.y<-.13)continue;
            const [X,Y]=panel.project(q.x,q.y,q.z),to=panel.project(q.x+q.radius,q.y,q.z),r=Math.abs(to[0]-X);
            const g=c.createRadialGradient(X-r*.26,Y-r*.22,0,X,Y,r);
            g.addColorStop(0,'#daeabd');g.addColorStop(.28,'#90c79a');g.addColorStop(.68,'#548b69');g.addColorStop(1,'#2d4b37');
            disc(c,X,Y,r,g);
          }
        }finally{c.restore();}
        // A dedicated supply sample drives only this warm flap. No guessed
        // drop of coins, no fixture flapping active when physically unbound.
        if(flap?.batchId&&m.flap){
          const q=panel.project(0,core.geometry.entryY,core.geometry.entryZ);
          m.flap.draw(c,flap,{x:v[0]+(q[0]-22)*v[2]/vw,y:v[1]+(q[1]-3)*v[3]/vh,w:44*v[2]/vw,h:16*v[3]/vh});
        }
        return result;
      }finally{c.restore();}
    }
    return Object.freeze({layout:l,reelWindow:l.reelWindow,playfield:l.playfield,
      project:panel.project,drop:panel.drop,draw,dispose(){old=false;plate=null;}});
  }
  const api=Object.freeze({create,layout,reference:{width:W,height:H}});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_SHIOGANE_COMBINED_VIEW=api;
})(globalThis);
