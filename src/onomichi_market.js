/* Halows interior: original procedural meshes and local canvas signage.
 * Store purchases and shift outcomes still belong to Port Days and Game Life.
 */
(() => {
  'use strict';

  // Walk targets are on the customer side of each fixture. No time or money
  // changes while walking, inspecting a department, or opening its actions.
  const stations = [
    { id:'produce', number:'01', title:'青果', x:-5.30, z:1.25, yaw:-.19,
      note:'島から届いたレモンと尾道のわけぎ。木箱と濡れた青果シートが目印。',
      food:['lemon','greens'], shift:'aruaru', task:'お客さんの売場案内' },
    { id:'deli', number:'02', title:'惣菜', x:-5.34, z:-3.6, yaw:-1.52,
      note:'パックに売り切りの値引きシール。見切りの手順は惣菜シフトで担当します。',
      food:['rice'], shift:'seal', task:'値引きシールの仕事' },
    { id:'cooler', number:'03', title:'冷蔵・たまご', x:.9, z:-4.73, yaw:0,
      note:'冷気を逃がさないように。品出しでは先入れ先出しと、期限のチェック。',
      food:['egg'], shift:'shelf', task:'前出し・期限チェック' },
    { id:'aisle', number:'04', title:'食品通路', x:.87, z:-.29, yaw:.95,
      note:'飲み物、缶詰、乾物。補充した商品は奥へ、手前の商品を前に揃えます。',
      shift:'shelf', task:'棚の品出しの仕事' },
    { id:'register', number:'05', title:'レジ', x:4.05, z:2.18, yaw:1.52,
      note:'ベルトへ商品を並べてお会計。購入額と、その後の財布残高を確認してから支払います。',
      buy:true, shift:'regi', task:'レジ・袋詰めの仕事' },
    { id:'stock', number:'06', title:'バックヤード', x:6.54, z:-4.21, yaw:.11,
      note:'配送の木製パレット、台車、伝票。出勤前にここで担当部門を確認できます。',
      shift:'aruaru', task:'案内・巡回・カート回収' }
  ];
  const spawn = { x:-3.70,z:6.06,yaw:.15,pitch:-.07 };
  const bounds = {x0:-7.9,x1:7.9,z0:-6.5,z1:6.52};
  const blocks=[];
  const fixture=(x,z,w,d)=>blocks.push([x-w/2,x+w/2,z-d/2,z+d/2]);
  fixture(-5.4, -.12, 3.36,1.04);
  fixture(-7.28,-3.57,.94,4.02);
  fixture(-.25,-6.06,11.80,.84);
  for(const x of [-2.62,-.04,2.54]) fixture(x,-1.72,1.10,3.50);
  for(const z of [2.05,4.66]) fixture(5.35,z,1.62,.80);
  fixture(7.25,-1.51,1.48,.2);
  fixture(5.15,-4.6,.20,3.92);
  fixture(7.09,-5.71,1.40,1.28);
  fixture(-6.7,5.41,1.45,1.20);

  function canStand(x,z) {
    const r=.22;
    return x>bounds.x0+r && x<bounds.x1-r && z>bounds.z0+r && z<bounds.z1-r
      && !blocks.some(([l,h,a,b])=>x>l-r && x<h+r && z>a-r && z<b+r);
  }
  const color = hex => [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const wall=color('e9e8de'), steel=color('839392'), dark=color('243a37');
  const warm=color('faf3da'), pine=color('bf9565'), kraft=color('97694b');
  const teal=color('156458'), leaf=color('557f35'), sun=color('dbb63f');
  const ink=color('312c2b'), white=color('fffaf0');
  const accents=['ecba6c','80a163','d3dcb6','eef2ed','92bcb8','b95757','6ca6c4','fbdd87','8b7196'].map(color);
  const tau=Math.PI*2;
  const readFoods=()=>window.__JUN_PORT?.catalog?.() || [];

  function bakeTextures(foods,night) {
    const atlas=document.createElement('canvas');
    atlas.width=1024; atlas.height=1024;
    const g=atlas.getContext('2d');
    if(!g) return null;
    const rects=[];
    function tile(px,py,w,h,draw) {
      g.save(); g.translate(px,py); draw(w,h);g.restore();
      rects.push([(px+1)/1024,(py+1)/1024,(px+w-1)/1024,(py+h-1)/1024]);
      return rects.length-1;
    }
    function lettering(n,heading,small,fill) {
      return tile(0,n*96,512,94,(w,h)=>{
        g.fillStyle='#fdf5e3';g.fillRect(0,0,w,h);
        g.fillStyle=fill;g.fillRect(0,0,82,h);g.fillRect(0,h-4,w,4);
        g.fillStyle='#fff8d7';g.font='bold 40px sans-serif';g.textBaseline='middle';g.fillText(n+1,26,48);
        g.fillStyle='#183c36';g.font='bold 45px sans-serif';g.fillText(heading,100,38);
        g.fillStyle='#526b58';g.font='bold 16px sans-serif';g.fillText(small,102,74);
      });
    }
    const signs=[
      lettering(0,'青果','FRUIT & VEGETABLES','#427346'),
      lettering(1,'お惣菜','FRESH FROM OUR KITCHEN','#ad562c'),
      lettering(2,'冷蔵・たまご','CHILLED FOODS','#2e707e'),
      lettering(3,'乾物・飲料','PANTRY & DRINKS','#697c47'),
      lettering(4,'お会計','CHECKOUT','#92562f'),
      lettering(5,'スタッフ入口','STAFF ONLY','#586861')
    ];
    const banner=tile(0,576,512,154,(w,h)=>{
      g.fillStyle='#285b4d';g.fillRect(0,0,w,h);
      g.fillStyle='#d1a15a';g.fillRect(0,5,w,3);g.fillRect(0,h-8,w,3);
      g.fillStyle='#f8eed5';g.textAlign='center';g.font='52px serif';g.fillText('港町の食品売場',256,88);
      g.fillStyle='#dfc48e';g.font='bold 19px sans-serif';g.fillText('O N O M I C H I   /   H A L O W S',256,122);
    });
    const prices=Object.fromEntries(foods.map((f,i)=>[f.id,tile(512,i*112,254,108,(w,h)=>{
      g.fillStyle='#fff6de';g.fillRect(0,0,w,h);g.fillStyle='#983b27';g.fillRect(0,0,w,12);
      g.fillStyle='#2b372e';g.font='bold 29px sans-serif';g.fillText(f.name,12,51);
      g.fillStyle='#99422a';g.font='bold 32px sans-serif';g.fillText('¥'+f.price,12,92);
      g.fillStyle='#4a5f51';g.font='20px sans-serif';g.fillText(f.unit,138,91);
    })]));
    const packs=Array.from({length:10},(_,i)=>tile(512+(i%4)*124,456+Math.floor(i/4)*120,120,116,(w,h)=>{
      const bases=['#e7c28c','#6d955f','#eae6cd','#f9e8dd','#79b6a8','#d08977','#a8c5d9','#faf0ad','#a99ab6','#e8d3b7'];
      g.fillStyle=bases[i];g.fillRect(0,0,w,h);
      g.fillStyle='#fff8dc';g.fillRect(4,20,w-8,71);
      g.fillStyle=['#693f28','#286744','#31443e','#a85245','#2b665f'][i%5];
      g.fillRect(4,22,w-8,22);
      g.fillText(['RICE','お茶','MILK','EGG','WATER','おかず','SODA','おやつ','BEANS','SOUP'][i],13,37);
      g.beginPath();g.ellipse(43,66,23,15,.3,0,tau);g.fill();
      g.fillStyle='#39372d';
      for(let k=0;k<7;k+=1)g.fillRect(85+k*3,60+(k%2)*4,k%3+1,26);
      g.fillStyle='#fff1ba';g.fillRect(13,102,90,8);
    }));
    const sticker=tile(0,740,224,112,(w,h)=>{
      g.fillStyle='#f4cf41';g.fillRect(0,0,w,h);
      g.fillStyle='#a73426';g.fillRect(0,0,w,22);g.fillRect(0,h-8,w,8);
      g.font='bold 53px sans-serif';g.fillText('半額',52,83);
      g.fillStyle='#fff4d1';g.font='bold 13px sans-serif';g.fillText('売り切り見切りシール',49,16);
    });
    const outside=tile(0,864,512,158,(w,h)=>{
      const gradient=g.createLinearGradient(0,0,0,h);
      gradient.addColorStop(0,night?'#32465a':'#b1cbd2');
      gradient.addColorStop(.68,night?'#4b5363':'#e7dbad');
      gradient.addColorStop(1,night?'#192c35':'#8f9e86');
      g.fillStyle=gradient;g.fillRect(0,0,w,h);
      for(let i=0;i<17;i++){
        const xx=i*33, y=66+Math.sin(i*.5)*35;
        g.fillStyle=night?'#1d3541':'#797c6c';
        g.fillRect(xx,y+12,32,48);
        g.beginPath();g.moveTo(xx-4,y+12);g.lineTo(xx+16,y);g.lineTo(xx+36,y+12);g.fill();
        g.fillStyle=night?'#ca9a5a':'#bcb598';
        g.fillRect(xx+4,y+23,6,5);g.fillRect(xx+21,y+26,8,6);
        g.fillStyle=night?'#263c41':'#728c70';
        g.beginPath();g.ellipse(xx+28,y+47,17,22,0,0,tau);g.fill();
      }
    });
    const ground=document.createElement('canvas');
    ground.width=ground.height=192;
    const f=ground.getContext('2d');
    if(!f)return null;
    f.fillStyle='#fff';f.fillRect(0,0,192,192);
    // Footprint contact shadows and softly baked shelf shade.
    for(const [l,h,a,b] of blocks) {
      const px=(x)=>(x+8)/16*192, pz=(z)=>(z+6.75)/13.5*192;
      const width=px(h)-px(l),depth=pz(b)-pz(a);
      for(let i=7;i>=0;--i) {
        f.fillStyle='rgba(5,14,13,.047)';
        f.beginPath();f.roundRect(px(l)-i,pz(a)-i,width+2*i,depth+2*i,2+i*.75);f.fill();
      }
    }
    let seed=137;
    for(let i=0;i<4800;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      f.fillStyle=i%5?'rgba(88,66,39,.04)':'rgba(255,252,218,.31)';
      f.fillRect((seed&255)%192,((seed>>>16)&255)%192,1+(seed>>>31),1);
    }
    return {atlas,ground,rects,signs,banner,prices,packs,sticker,outside};
  }

  function interior(T,night) {
    const mesh=[], glass=[];
    const normals=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    const up=[0,1,0], front=[0,0,1];
    const shade=(c,l)=>c.map(v=>v*l);
    const vertex=(stream,p,n,c,uv,m)=>stream.push(...p,...n,...c,...uv,m);
    function quad(a,b,c,d,n,paint,tile,mat=.25,stream=mesh) {
      const uv=tile===undefined ? [0,0,0,0]:T.rects[tile];
      const tex=tile===undefined?mat:-2;
      const p=[[a,[uv[0],uv[1]]],[b,[uv[2],uv[1]]],[c,[uv[2],uv[3]]],[d,[uv[0],uv[3]]]];
      for(const i of [0,1,2,0,2,3])vertex(stream,p[i][0],n,paint,p[i][1],tex);
    }
    function box(x,y,z,w,h,d,c,m=.23,wrap) {
      const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,f=z+d*.5,k=z-d*.5;
      quad([r,t,f],[r,t,k],[r,b,k],[r,b,f],normals[0],c,wrap,m);
      quad([l,t,k],[l,t,f],[l,b,f],[l,b,k],normals[1],c,wrap,m);
      quad([l,t,k],[r,t,k],[r,t,f],[l,t,f],up,c,undefined,m);
      quad([l,b,f],[r,b,f],[r,b,k],[l,b,k],normals[3],c,undefined,m);
      quad([l,t,f],[r,t,f],[r,b,f],[l,b,f],front,c,wrap,m);
      quad([r,t,k],[l,t,k],[l,b,k],[r,b,k],normals[5],c,wrap,m);
    }
    function face(x,y,z,w,h,tile,side=0) {
      if(tile===undefined)return;
      const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2;
      if(side===1)quad([x,t,z+w/2],[x,t,z-w/2],[x,b,z-w/2],[x,b,z+w/2],normals[0],white,tile);
      else quad([l,t,z],[r,t,z],[r,b,z],[l,b,z],front,white,tile);
    }
    function rail(a,b,r,c,k=7) {
      const d=b.map((v,i)=>v-a[i]), l=Math.hypot(...d);
      const e=Math.hypot(d[0],d[2]); const sx=e ? -d[2]/e:1, sz=e ? d[0]/e:0;
      const p=[d[1]*sz/l,(d[2]*sx-d[0]*sz)/l,-d[1]*sx/l];
      function n(u){return [sx*Math.cos(u)+p[0]*Math.sin(u),p[1]*Math.sin(u),sz*Math.cos(u)+p[2]*Math.sin(u)]}
      function at(a,v){return a.map((p,i)=>p+r*v[i])}
      for(let i=0;i<k;i++){
        const u=n(tau*i/k),v=n(tau*(i+1)/k);
        for(const [q,m] of [[a,u],[b,u],[b,v],[a,u],[b,v],[a,v]])vertex(mesh,at(q,m),m,c,[0,0],.68);
      }
    }
    function fruit(x,y,z,rx,ry,rz,c) {
      const mid=[]; const step=7;
      for(let row=0;row<5;row++){
        const theta=Math.PI*row/4, ring=[];
        for(let j=0;j<=step;j++) {
          const alpha=j*tau/step;
          const v=[Math.sin(theta)*Math.cos(alpha),Math.cos(theta),Math.sin(theta)*Math.sin(alpha)];
          ring.push([[x+rx*v[0],y+ry*v[1],z+rz*v[2]],v]);
          if(row&&j)for(const [p,n] of [mid[j-1],mid[j],ring[j],mid[j-1],ring[j],ring[j-1]])vertex(mesh,p,n,c,[0,0],.39);
        }
        mid.splice(0,mid.length,...ring);
      }
    }
    function tier(x,y,z,w,d,col){box(x,y,z,w,.067,d,col,.42);box(x,y+.002,z+d*.5,w,.033,.02,steel);}
    function hanger(x,y,z,w,tile) {
      box(x,y,z,w,.38,.07,warm);
      face(x,y,z+.037,w,.37,tile);
      for(const xx of [x-w*.43,x+w*.43])rail([xx,y+.18,z],[xx,3.44,z],.012,dark,4);
    }

    quad([-8,0,-6.75],[8,0,-6.75],[8,0,6.75],[-8,0,6.75],up,color('c5c0ae'),undefined,-1);
    box(0,3.60,0,16.29,.13,13.66,night?color('b8aea2'):wall);
    box(0,1.78,-6.71,16,.12+3.55,.15,wall);
    for(const x of [-8,8]){
      box(x,1.8,0,.16,3.65,13.5,wall);
      box(x,.18,0,.17,.34,13.5,dark);
    }
    // Glazed entrance with aluminum mullions and local streetscape artwork.
    box(0,.21,6.72,16,.42,.18,wall);
    box(0,3.10,6.72,16,1.02,.18,wall);
    for(let x=-7.7;x<=8;x+=1.93){
      box(x,1.56,6.63,.075,2.34,.074,steel);
      const d=night ? .70:.85;
      quad([x+.069,2.60,6.705],[x+1.87,2.60,6.705],[x+1.87,.40,6.705],[x+.069,.40,6.705],normals[5],[d,d,d],T.outside);
    }
    box(-3.72,.018,6.06,2.47,.018,1.26,dark);
    // Ceilings: strip fixtures and straight cable trays, in perspective.
    for(const x of [-6.3,-3,-.0,3.10,6.32]) {
      box(x,3.506,0,.063,.035,13.3,steel);
      for(let z=-5.68;z<=5.96;z+=2.83){
        box(x,3.404,z,.28,.13,2.16,steel);
        box(x,3.326,z,.18,.026,2.04,night?color('faf8df'):white,2);
      }
    }
    for(const z of [-5.10,-.47,4.51])box(0,3.46,z,15.7,.054,.053,steel);
    for(const x of [-6.72,6.58])box(x,3.30,-4.83,.59,.36,2.07,color('c5c5b9'),.58);
    for(let i=0;i<12;i++)box(6.58,3.103,-5.69+i*.151,.48,.019,.04,dark);
    box(-3.28,2.84,-6.57,3.9,1.15,.08,teal);
    face(-3.28,2.84,-6.524,3.89,1.14,T.banner);
    hanger(-5.20,2.68,.27,2.55,T.signs[0]);
    hanger(-6.65,2.71,-3.09,1.95,T.signs[1]);
    hanger(.45,2.68,-4.79,3.21,T.signs[2]);
    hanger(-.04,2.75,.61,2.42,T.signs[3]);
    hanger(5.38,2.76,2.57,2.06,T.signs[4]);

    // Low timber produce island and relabelled, reusable wooden cases.
    box(-5.4,.20,-.12,3.26,.4,.91,kraft);
    box(-5.4,.59,-.12,3.34,.52,.99,pine);
    box(-5.4,.874,-.12,3.45,.09,1.06,teal);
    for(let i=0;i<4;i++){
      const x=-6.63+i*.82;
      for(const z of [-.56,.31]){
        box(x,1.00,z,.76,.17,.026,pine);
        box(x,.934,z,.70,.022,.017,shade(kraft,.69));
      }
      for(const xx of [x-.384,x+.384])box(xx,1.00,-.123,.024,.17,.9,pine);
      box(x,.947,-.12,.71,.04,.81,dark);
      for(let j=0;j<18;j++) {
        const xx=x+((j%6)-2.5)*.114+.02*Math.sin(i*7+j*23);
        const z=-.405+Math.floor(j/6)*.259;
        if(i===1) {
          for(let k=0;k<3;k++)rail([xx-.021,.958,z],[xx+(k-1.1)*.041,1.11,z-.18+k*.065],.015,shade(leaf,.70+k*.16),4);
          box(xx,.969,z,.082,.026,.028,warm);
        } else {
          const pal=[sun,leaf,accents[5],accents[1]][i];
          fruit(xx,1.00,z,.059,.059+(i===0 ? .002:.02),i===0?.090:.074,shade(pal,.86+.10*Math.sin(j*32)));
        }
      }
    }
    face(-6.63,1.018,.341,.66,.22,T.prices.lemon);
    face(-5.81,1.018,.341,.66,.22,T.prices.greens);

    // Refrigerated deli: sealed containers, separate decay/discount labels.
    box(-7.31,.30,-3.56,.94,.60,3.96,dark);
    box(-7.32,.60,-3.57,.96,.09,4.06,steel,.82);
    box(-7.69,1.48,-3.57,.18,1.68,4.06,dark);
    box(-7.28,2.29,-3.57,1.00,.106,4.06,teal);
    for(const yy of [.83,1.20,1.57,1.94]) {
      tier(-7.28,yy,-3.57,.91,4.04,dark);
      box(-6.825,yy+.07,-3.57,.025,.022,3.94,warm,1.59);
      for(let j=0;j<12;j++){
        const z=-5.39+j*.323;
        box(-7.20,yy+.073,z,.55,.076,.285,ink,.89);
        // Food beneath tinted lids; stretch marks catch the strip light.
        box(-7.17,yy+.117,z,.472,.020,.220,accents[(j+3)%9],.84);
        box(-7.13,yy+.131,z,.43,.011,.206,warm,.78);
        box(-7.13,yy+.140,z-.048,.117,.008,.108,accents[(j+5)%9]);
        if(j%4===0) {
          quad([-7.26,yy+.147,z-.079],[-7.26,yy+.147,z+.073],
            [-7.06,yy+.147,z+.073],[-7.06,yy+.147,z-.079],up,white,T.sticker);
        }
      }
    }
    face(-6.81,1.96,-2.14,.79,.25,T.prices.rice,1);
    if(night)face(-6.80,2.23,-3.3,.65,.28,T.sticker,1);

    // Coolers: LED strips, dark shelves behind reflective insulated glass.
    for(let i=0;i<6;i++){
      const x=-5.34+i*2.02;
      box(x,1.24,-6.28,1.98,2.45,.27,dark);
      box(x,2.41,-6.02,2.03,.19,.84,steel,.67);
      box(x,.16,-6,2.03,.32,.91,steel,.55);
      box(x,2.48,-5.556,1.98,.048,.021,warm,1.49);
      for(let row=0;row<4;row++){
        const y=.35+row*.48;
        tier(x,y,-6,1.96,.75,dark);
        box(x,y+.021,-5.608,1.86,.034,.017,wall);
        for(let j=0;j<7;j++){
          if((j+i+row*3)%14===10) continue;
          const xx=x-.82+j*.27;
          let h=.25+.041*Math.sin(j*11+row*7), tile=T.packs[(row+2*i)%10];
          if(i===3 && row<2){h=.118;tile=T.packs[3]}
          box(xx,y+.037+h*.5,-5.91,.222,h,.276,accents[(row+2*i)%9],.34);
          face(xx,y+.033+h*.50,-5.771,.218,h*.82,tile);
        }
      }
      const l=x-1.0,r=x+1.0;
      for(const xx of [l,r,x]){
        box(xx,1.28,-5.551,.034,2.25,.054,steel,.86);
        rail([xx-.087,1.03,-5.495],[xx-.087,1.32,-5.495],.015,steel,6);
      }
      quad([l,2.34,-5.515],[r,2.34,-5.515],[r,.25,-5.515],[l,.25,-5.515],front,
        color('9ed3d6'),undefined,-3,glass);
    }
    face(.72,1.61,-5.486,.57,.25,T.prices.egg);

    // Grocery gondolas: perforated backing, price rails and alternating gaps.
    for(const [i,x] of [-2.62,-.04,2.54].entries()){
      box(x,.14,-1.72,1.10,.287,3.5,dark);
      box(x,1.073,-1.72,.134,1.56,3.42,shade(steel,.71));
      for(const z of [-3.435,-.005])box(x,1.046,z,.137,1.61,.083,wall,.38);
      box(x,1.94,-1.72,.22,.152,3.52,teal);
      for(const side of [-1,1]){
        for(let row=0;row<4;row++){
          const y=.381+row*.424, xx=x+.302*side;
          tier(xx,y,-1.72,.469,3.41,shade(wall,.86));
          box(x+.527*side,y+.012,-1.72,.038,.046,3.41,steel);
          for(let j=0;j<11;j++){
            if((i*4+row+j+side)%12===0)continue;
            const z=-3.245+j*.307, tag=(i*2+row+6)%10;
            const h=.16+.16*(.5+.5*Math.sin(row*7+j*.6));
            const col=accents[(i*2+row+Math.floor(j/4))%9], p=xx+.061*side;
            box(p,y+.038+h*.50,z,.264,h,.245,col,.41);
            quad([p+.133*side,y+.034+h,z+.121],[p+.133*side,y+.034+h,z-.121],
              [p+.133*side,y+.041,z-.121],[p+.133*side,y+.041,z+.121],normals[side===1?0:1],white,T.packs[tag]);
            box(x+.548*side,y+.019,z,.007,.036,.115,(i+j)%9===0?sun:warm);
          }
        }
      }
      face(x,1.62,.083,1.00,.30,T.signs[3]);
      box(x,.69,.039,.678,.80,.064,pine);
      for(let j=0;j<3;j++) box(x,.401+j*.27,.076,.65,.13,.02,shade(kraft,.87));
    }

    // Satin-steel rails, scan head, rubber belts, till and customer display.
    for(const [i,z] of [2.05,4.66].entries()){
      box(5.37,.40,z,1.61,.80,.74,teal);
      box(5.37,.806,z,1.65,.07,.83,warm);
      box(5.30,.854,z,.94,.031,.555,ink);
      for(const dz of [-.315,.315])box(5.29,.894,z+dz,1.15,.066,.046,steel,.78);
      box(5.90,.895,z,.26,.075,.444,steel,.87);
      box(5.90,.942,z,.21,.02,.252,dark,.95);
      box(5.93,1.085,z-.26,.089,.23,.07,ink);
      box(5.93,1.184,z-.266,.218,.149,.059,ink);
      box(5.93,1.190,z-.233,.181,.092,.012,color('92c89d'),1.15);
      box(5.19,.90,z+.21,.30,.087,.131,dark,.52);
      if(!i){
        box(5.11,.94,z-.174,.25,.157,.17,accents[1],.5,T.packs[1]);
        box(4.88,.907,z+.064,.198,.092,.22,accents[3],.5,T.packs[3]);
      }
    }
    // Nested wire shopping carts with split yokes, handle sleeves and casters.
    for(let m=0;m<3;m++){
      const x=-7.06+m*.27, z=5.83-m*.352;
      const a=x-.27,b=x+.27,k=z-.35,f=z+.35;
      for(const y of [.31,.73]){
        for(const [s,t] of [[[a,y,k],[b,y,k]],[[a,y,f],[b,y,f]],[[a,y,k],[a,y,f]],[[b,y,k],[b,y,f]]])
          rail(s,t,.012,steel,4);
      }
      for(const xx of [a,b]){
        rail([xx,.22,k],[xx,.89,f+.17],.018,steel,5);
        for(let i=0;i<=6;i++)rail([xx,.32,k+i*.114],[xx,.73,k+i*.114],.006,steel,4);
        for(const zz of [k+.06,f-.019])fruit(xx,.121,zz,.037,.084,.084,ink);
      }
      rail([a,.91,f+.17],[b,.91,f+.17],.027,teal,8);
    }
    // Staff room behind the side passage: anodized kick plates and loaded rolls.
    box(5.14,1.76,-4.61,.18,3.49,3.92,wall);
    box(6.50,2.87,-1.49,2.7,1.38,.23,wall);
    box(7.24,1.50,-1.49,1.48,3.0,.23,wall);
    box(7.24,.24,-1.362,1.48,.47,.036,steel);
    face(7.24,1.63,-1.361,1.39,.43,T.signs[5]);
    box(5.15,.28,-4.6,.23,.53,3.90,steel);
    for(let i=0;i<5;i++){
      const z=-6.24+i*.232;
      box(7.16,.11,z,1.54,.102,.119,pine);
      box(7.15,.416,z,.99,.49,.197,kraft);
      box(7.15,.656,z,.097,.018,.197,pine);
      box(6.70,.472,z,.014,.108,.123,warm);
    }
    for(let i=0;i<3;i++) {
      box(7.16,.821,-5.714+(i-1)*.315,1.05,.32,.3,shade(kraft,.89+i*.04));
      box(7.16,.985,-5.714+(i-1)*.315,.12,.013,.299,pine);
    }
    face(6.52,2.44,-6.474,2.32,.44,T.signs[5]);
    return {opaque:new Float32Array(mesh), clear:new Float32Array(glass)};
  }

  function renderer(canvas,foods,night) {
    const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance'});
    if(!gl)return null;
    const tex=bakeTextures(foods,night);
    if(!tex)return null;
    const prog=gl.createProgram();
    function shader(kind,source){
      const s=gl.createShader(kind);
      gl.shaderSource(s,source);gl.compileShader(s);
      gl.attachShader(prog,s);gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER,`
      attribute vec3 aPos,aNorm,aCol;
      attribute vec2 aUv;
      attribute float aMat;
      uniform vec3 uEye;
      uniform vec2 uYaw,uPitch;
      uniform float uAspect;
      varying vec3 pos,n,base;
      varying vec2 uv;
      varying float mat;
      void main(){
        pos=aPos;n=aNorm;base=aCol;uv=aUv;mat=aMat;
        vec3 d=aPos-uEye;
        float z=dot(d.xz,vec2(uYaw.x,-uYaw.y));
        float x=dot(d.xz,vec2(uYaw.y,uYaw.x));
        vec3 view=vec3(x,d.y*uPitch.y-z*uPitch.x,z*uPitch.y+d.y*uPitch.x);
        gl_Position=vec4(view.x*1.56/uAspect,view.y*1.56,view.z*1.004-.119,view.z);
      }`);
    shader(gl.FRAGMENT_SHADER,`
      #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif
      uniform sampler2D uAtlas,uGround;
      uniform vec3 uEye;
      uniform float uNight;
      varying vec3 pos,n,base;
      varying vec2 uv;
      varying float mat;
      void main(){
        vec3 v=normalize(uEye-pos), norm=normalize(n);
        vec3 key=normalize(vec3(.28,.87,.4));
        vec3 lobe=normalize(key+v);
        float sun=(1.-smoothstep(0.,11.5,6.70-pos.z))*(1.-uNight);
        float beam=.76+ .21*pow(.5+.5*cos(pos.x*2.026),3.);
        float fresnel=pow(1.-clamp(abs(dot(v,norm)),0.,1.),3.);
        vec3 paint=base;
        float gloss=max(0.,mat), alpha=1.;
        if(mat < -2.5){
          float streak=pow(.5+.5*cos(pos.x*4.05+v.z*1.16+pos.y*.92),40.);
          paint=base*.46+vec3(.67,.84,.89)*(.15+streak*.67);
          alpha=.046+fresnel*.184+streak*.14;
        } else if(mat < -1.5){
          paint=texture2D(uAtlas,uv).rgb*base;
          gloss=.22;
        } else if(mat < -.5){
          vec2 f=fract(pos.xz/.68);
          vec2 a=min(f,1.-f);
          float edge=.008+min(.045,length(pos.xz-uEye.xz)*.0025);
          float grout=smoothstep(.007,edge,min(a.x,a.y));
          float age=texture2D(uGround,(pos.xz+vec2(8.,6.75))/vec2(16.,13.5)).r;
          float stone=fract(sin(dot(floor(pos.xz/.68),vec2(19.117,32.817)))*471.15);
          vec2 strip=pos.xz+(pos.xz-uEye.xz)*3.32/uEye.y;
          float shine=pow(.5+.5*cos(strip.x*2.015),35.)*smoothstep(.19,.88,.5+.5*cos(strip.y*2.22+.43));
          paint *= (.80+.20*grout)*age*(.96+.065*stone);
          paint += shine * fresnel * .38 * age * vec3(.97,.96,.84);
          gloss=.58*age;
        }
        float shadow=.87+.13*smoothstep(0.,1.8,pos.y);
        vec3 lit=paint*(.63+.28*max(0.,dot(norm,key)))*shadow*beam*(1.-.17*uNight);
        lit+=paint*sun*vec3(.23,.188,.09);
        lit+=pow(max(0.,dot(norm,lobe)),46.)*gloss*.24*vec3(.95,1.,.98);
        lit+=fresnel*gloss*vec3(.037,.062,.061);
        lit=mix(lit,paint,clamp(mat-1.,0.,1.));
        gl_FragColor=vec4(lit,alpha);
      }`);
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){
      gl.deleteProgram(prog);return null;
    }
    gl.enable(gl.DEPTH_TEST);gl.useProgram(prog);
    const attrs=['aPos','aNorm','aCol','aUv','aMat'].map(key=>gl.getAttribLocation(prog,key));
    const u=Object.fromEntries(['uEye','uYaw','uPitch','uAspect','uNight','uAtlas','uGround'].map(key=>[key,gl.getUniformLocation(prog,key)]));
    function texture(slot,key,src,mip){
      const t=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+slot);
      gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
      if(mip)gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(u[key],slot);return t;
    }
    const a=texture(0,'uAtlas',tex.atlas,true), g=texture(1,'uGround',tex.ground,false);
    const geometry=interior(tex,night), buffers=[];
    for(const type of ['opaque','clear']){
      const b=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.bufferData(gl.ARRAY_BUFFER,geometry[type],gl.STATIC_DRAW);
      buffers.push([b,geometry[type].length/12]);
    }
    gl.uniform1f(u.uNight,Number(night));
    function draw(pose,snapshot=false){
      if(gl.isContextLost())return;
      const {width,height}=snapshot ? canvas : canvas.getBoundingClientRect();
      if(width<8 || height<8)return;
      const dpr=snapshot ? 1 : Math.min(window.devicePixelRatio||1,width<550?1.4:1.55,Math.sqrt(580000/(width*height)));
      const w=Math.round(width*dpr), h=Math.round(height*dpr);
      if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);
      gl.clearColor(.57,.57,.51,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(u.uEye,pose.x,1.56,pose.z);
      gl.uniform2f(u.uYaw,Math.sin(pose.yaw),Math.cos(pose.yaw));
      gl.uniform2f(u.uPitch,Math.sin(pose.pitch),Math.cos(pose.pitch));
      gl.uniform1f(u.uAspect,w/h);
      buffers.forEach(([b,count],i)=>{
        gl.bindBuffer(gl.ARRAY_BUFFER,b);
        let offset=0;
        for(let j=0;j<attrs.length;j++){
          const n=j<3?3:j===3?2:1;
          gl.enableVertexAttribArray(attrs[j]);
          gl.vertexAttribPointer(attrs[j],n,gl.FLOAT,false,48,offset);
          offset+=n*4;
        }
        if(i){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);}
        gl.drawArrays(gl.TRIANGLES,0,count);
        if(i){gl.disable(gl.BLEND);gl.depthMask(true);}
      });
    }
    return {
      draw,
      destroy(){
        for(const [b] of buffers)gl.deleteBuffer(b);
        gl.deleteTexture(a);gl.deleteTexture(g);gl.deleteProgram(prog);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    };
  }

  function open(start='') {
    const core=window.__JUN_CORE, hub=window.__JUN_RPG;
    if(!core || !hub)return;
    const {rpg}=core.getSave(), night=rpg.timeSlot>=3;
    const foods=readFoods();
    const selected=stations.find(p=>p.id===start);
    const pose=selected ? {...spawn,...selected}: {...spawn};
    let close=()=>{};
    hub.openSubView('🛒 ハローズ｜食品売場',(body)=>{
      const mapW=150,mapH=128;
      const mx=x=>(x+8)/16*mapW, mz=z=>(z+6.75)/13.5*mapH;
      const host=document.createElement('section');
      host.className='jun-market';
      host.innerHTML=`
        <header class="jun-market-header">
          <div><small>尾道・坂を下った先の食品スーパー</small><h2>ハローズ 店内</h2></div>
          <span class="jun-market-hours">${night?'夜間営業・夜勤1.35倍':'営業中'}<small>${hub.TIME_SLOTS[rpg.timeSlot].label}</small></span>
        </header>
        <div class="jun-market-stage">
          <canvas id="junMarketCanvas" class="jun-market-canvas" tabindex="0" role="img"
            aria-label="ハローズの店内。WASDで歩き、左右矢印で見回し、Eで近くの売場を見る。下の売場案内からも移動できます。"></canvas>
          <div class="jun-market-aids">
            <svg class="jun-market-map" viewBox="0 0 ${mapW} ${mapH}" role="img" aria-label="店内案内図">
              <rect x=".5" y=".5" width="${mapW-1}" height="${mapH-1}" rx="6" fill="#102c28" stroke="#85a596"/>
              ${blocks.map(([l,h,a,b])=>`<rect x="${mx(l)}" y="${mz(a)}" width="${mx(h)-mx(l)}" height="${mz(b)-mz(a)}" fill="#6e9a89" opacity=".56"/>`).join('')}
              ${stations.map(p=>`<text x="${mx(p.x)}" y="${mz(p.z)+3}" fill="#fff8de" font-size="9" text-anchor="middle">${p.number}</text>`).join('')}
              <path id="junMarketDot" d="M0-5 3.8 3 0 2 -3.8 3Z" fill="#ffcf65" stroke="#172e2c" stroke-width=".8"/>
            </svg>
            <div class="jun-market-hint">
              <span id="junMarketHere" role="status">入口</span>
              <button type="button" id="junMarketInteract" disabled>売場を見る <kbd>E</kbd></button>
            </div>
          </div>
        </div>
        <div class="jun-market-nav" aria-label="移動操作">
          <div class="jun-market-pad">
            <button type="button" data-dir="KeyW" aria-label="前へ">↑</button>
            <button type="button" data-dir="KeyA" aria-label="左へ平行移動">←</button>
            <button type="button" data-dir="KeyS" aria-label="後ろへ">↓</button>
            <button type="button" data-dir="KeyD" aria-label="右へ平行移動">→</button>
          </div>
          <div class="jun-market-turn">
            <button type="button" data-dir="ArrowLeft" aria-label="左を向く">↶</button>
            <button type="button" data-dir="ArrowRight" aria-label="右を向く">↷</button>
          </div>
          <small>WASDで移動　←→で見回し<br>画面をドラッグして向きを変える</small>
        </div>
        <section class="jun-market-places" aria-label="売場案内">
          <strong>売場案内</strong>
          <div>${stations.map(p=>`<button type="button" data-station="${p.id}" aria-label="${p.title}の売場を見る">
            <small>${p.number}</small>${p.title}</button>`).join('')}</div>
        </section>
        <section class="jun-market-panel" id="junMarketPanel" aria-label="売場の詳細"></section>
        <footer class="jun-market-footer">
          <button type="button" id="junMarketBuy">食品のお会計</button>
          <button type="button" id="junMarketWork">全シフトを見る</button>
        </footer>`;
      body.append(host);
      const canvas=host.querySelector('canvas'), stage=host.querySelector('.jun-market-stage');
      const panel=host.querySelector('#junMarketPanel'), dot=host.querySelector('#junMarketDot');
      const here=host.querySelector('#junMarketHere'), use=host.querySelector('#junMarketInteract');
      let scene=null;
      try{scene=renderer(canvas,foods,night)}catch(_){}
      let enabled=!!scene, nearest=null, shown=null, moving=null, frame=0,last=0,dirty=true;
      const held=new Set();
      function fallback(){
        enabled=false;
        stage.classList.add('jun-market-fallback');
        host.querySelector('.jun-market-nav').hidden=true;
        use.hidden=true;
        here.textContent='売場案内から選べます（3D表示なし）';
        scene?.destroy();
        scene=null;
      }
      if(!scene)fallback();
      canvas.addEventListener('webglcontextlost',fallback);
      function shopping(item){
        window.__JUN_PORT?.open('store',item ? {item}:undefined);
      }
      function shift(mode,from){
        window.__JUN_LIFE?.openHalowsShift(mode,from);
      }
      function detail(s,focus=false){
        shown=s?.id || '';
        for(const b of host.querySelectorAll('[data-station]'))b.setAttribute('aria-pressed',String(b.dataset.station===shown));
        if(!s){
          panel.innerHTML='<h3 tabindex="-1">入口・カート置き場</h3><p>左は青果と惣菜、奥の壁には冷蔵棚。右手のレジでお会計。時間を使わずに店内を見て回れます。</p>';
          return;
        }
        const goods=foods.filter(row=>s.food?.includes(row.id));
        panel.innerHTML=`<h3 tabindex="-1"><small>部門 ${s.number}</small> ${s.title}</h3><p>${s.note}</p>
          ${goods.length?'<div class="jun-market-food">'+goods.map(f=>`<button type="button" data-market-item="${f.id}">
            <span>${f.name}<small>${f.unit}・お会計の確認へ</small></span><strong>¥${f.price}</strong></button>`).join('')+'</div>':''}
          <div class="jun-market-panel-actions">
            <button type="button" class="jun-market-primary">${s.task}<small>打刻するまで開始しません</small></button>
            ${s.buy?'<button type="button" data-market-checkout>食品のお会計<small>購入額と残高を確認</small></button>':''}
          </div>`;
        panel.querySelector('.jun-market-primary').onclick=()=>shift(s.shift,s.id);
        const active=panel.querySelector('[data-market-checkout]');
        if(active)active.onclick=()=>shopping();
        for(const b of panel.querySelectorAll('[data-market-item]'))b.onclick=()=>shopping(b.dataset.marketItem);
        if(focus)panel.querySelector('h3').focus({preventScroll:true});
      }
      function refreshNear(){
        if(!enabled)return;
        let best=Infinity,pick=null;
        for(const p of stations){
          const d=Math.hypot(pose.x-p.x,pose.z-p.z);
          if(d<1.25 && d<best){pick=p;best=d;}
        }
        if(pick!==nearest){
          nearest=pick;use.disabled=!nearest;
          here.textContent=nearest?'近く：'+nearest.title:'店内を歩く';
        }
        dot.setAttribute('transform',`translate(${mx(pose.x)} ${mz(pose.z)}) rotate(${pose.yaw*180/Math.PI})`);
      }
      function go(p){
        Object.assign(pose,p,{pitch:spawn.pitch});moving=null;held.clear();dirty=true;
        detail(p);request(); // the explicit directory action can also use the non-3D view
      }
      for(const b of host.querySelectorAll('[data-station]'))b.onclick=()=>go(stations.find(p=>p.id===b.dataset.station));
      use.onclick=()=>{if(nearest)detail(nearest,true)};
      host.querySelector('#junMarketBuy').onclick=()=>shopping();
      host.querySelector('#junMarketWork').onclick=()=>shift(undefined,shown);
      detail(selected||null);

      const controls=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyR']);
      function keydown(e){
        if(document.activeElement!==canvas || !enabled)return;
        if(e.code==='KeyE' && nearest){e.preventDefault();detail(nearest,true);return}
        if(!controls.has(e.code))return;
        e.preventDefault();held.add(e.code);request();
      }
      function keyup(e){held.delete(e.code)}
      function clear(){held.clear();moving=null}
      canvas.addEventListener('keydown',keydown);
      canvas.addEventListener('blur',clear);
      window.addEventListener('keyup',keyup);
      window.addEventListener('blur',clear);
      function step(dir,dt){
        const x=Number(dir('KeyD'))-Number(dir('KeyA'));
        const z=Number(dir('KeyW','ArrowUp'))-Number(dir('KeyS','ArrowDown'));
        const turn=Number(dir('ArrowRight','KeyR'))-Number(dir('ArrowLeft','KeyQ'));
        const c=Math.cos(pose.yaw), s=Math.sin(pose.yaw);
        if(turn)pose.yaw=(pose.yaw+turn*dt*1.6)%tau;
        if(x||z){
          const m=dt*2.31/(x&&z?Math.SQRT2:1), dx=(x*c+z*s)*m,dz=(x*s-z*c)*m;
          if(canStand(pose.x+dx,pose.z))pose.x+=dx;
          if(canStand(pose.x,pose.z+dz))pose.z+=dz;
        }
        if(x||z||turn)dirty=true;
      }
      function request(){
        if(enabled&&!frame)frame=requestAnimationFrame(draw);
      }
      function draw(ts){
        frame=0;
        if(!enabled || !host.isConnected)return;
        if(held.size)step((...keys)=>keys.some(k=>held.has(k)),Math.min(.037,Math.max(.009,(ts-last)/1000)));
        last=ts;
        if(dirty){
          scene.draw(pose);
          refreshNear();
          dirty=false;
        }
        if(held.size)request();
      }
      canvas.addEventListener('pointerdown',e=>{
        if(!enabled||moving || (e.pointerType==='mouse'&&e.button!==0))return;
        canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
        moving={x:e.clientX,y:e.clientY,id:e.pointerId};
      });
      canvas.addEventListener('pointermove',e=>{
        if(moving?.id!==e.pointerId)return;
        pose.yaw=(pose.yaw-(e.clientX-moving.x)*.007)%tau;
        pose.pitch=Math.max(-.54,Math.min(.43,pose.pitch+(e.clientY-moving.y)*.006));
        moving.x=e.clientX;moving.y=e.clientY; dirty=true;request();
      });
      canvas.addEventListener('lostpointercapture',()=>{moving=null});
      for(const b of host.querySelectorAll('[data-dir]')){
        b.addEventListener('pointerdown',e=>{
          b.focus({preventScroll:true});b.setPointerCapture(e.pointerId);held.add(b.dataset.dir);request();
        });
        b.addEventListener('lostpointercapture',()=>held.delete(b.dataset.dir));
        b.addEventListener('click',e=>{
          if(e.detail)return; // keyboard activation is a short directional step
          step(key=>key===b.dataset.dir,.20);request();
        });
      }
      const resize=new ResizeObserver(()=>{dirty=true;request()});
      resize.observe(canvas);
      close=()=>{
        window.removeEventListener('keyup',keyup);
        window.removeEventListener('blur',clear);
        cancelAnimationFrame(frame);
        resize.disconnect();
        canvas.removeEventListener('webglcontextlost',fallback);
        scene?.destroy();
      };
      request();
    },()=>close());
  }
  // Shift cameras are photoboards of the SAME model, drawn once and then
  // composited behind the existing timing windows. No WebGL context lives
  // alongside a playing shift and the canvas-only fallback stays playable.
  const previewCache=new Map();
  function shiftView(mode,night){
    const key=mode+Number(night);
    if(previewCache.has(key))return previewCache.get(key);
    const id={seal:'deli',regi:'register',shelf:'cooler',aruaru:'stock'}[mode];
    const p=stations.find(s=>s.id===id);
    if(!p)return null;
    const src=document.createElement('canvas'), shot=document.createElement('canvas');
    src.width=shot.width=720;src.height=shot.height=392;
    let scene;
    try{
      scene=renderer(src,readFoods(),night);
      if(!scene)return null;
      scene.draw({...p,pitch:-.095},true);
      const c=shot.getContext('2d');
      if(!c)return null;
      c.drawImage(src,0,0);
      if(previewCache.size>=4)previewCache.delete(previewCache.keys().next().value);
      previewCache.set(key,shot);
      return shot;
    }catch(_){return null}finally{scene?.destroy()}
  }
  window.__JUN_MARKET={open,shiftView};
})();
