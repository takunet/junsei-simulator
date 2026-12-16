/* Free-life demonstration ferry. Original procedural geometry; no network, save,
 * fares or time progression. This local scene is not part of the town collider. */
(() => {
  'use strict';
  const SIDES = ['尾道','向島'], DIST = 22, ROUTE_MS = 8600;
  const ss = x => x*x*(3-2*x);
  const cap = (x,a=0,b=1) => Math.max(a,Math.min(b,x));
  const lerp = (a,b,t) => a+(b-a)*t;
  const TAU = Math.PI*2;
  function createTrip() {
    let phase='pier', side=0, elapsed=0, observation=false, sequence=0;
    return Object.freeze({
      input(action) {
        if (phase==='pier' && action==='board' && !observation) { phase='aboard'; elapsed=0; sequence++; }
        else if (phase==='pier' && action==='look' && side===1) observation=!observation;
        else if (phase==='aboard' && action==='cancel') phase='pier';
        else if (phase==='aboard' && action==='depart') phase='sailing';
        else if (phase==='sailing' && action==='skip') { elapsed=ROUTE_MS; phase='moored'; }
        else if (phase==='moored' && action==='land') { side=1-side; elapsed=0; phase='pier'; }
        else return false;
        return true;
      },
      advance(ms) {
        if (phase!=='sailing' || !Number.isFinite(ms) || ms<=0) return false;
        elapsed=Math.min(ROUTE_MS,elapsed+ms);
        if (elapsed<ROUTE_MS) return false;
        phase='moored';
        return true;
      },
      snapshot() {
        const dest=1-side, dir=side===0 ? 1 : -1;
        const progress=elapsed/ROUTE_MS, position=ss(progress);
        const speed=phase==='sailing' ? 4*progress*(1-progress) : 0;
        return {phase,side,dest,dir,progress,speed,sequence,observation,z:dir*lerp(-DIST,DIST,position)};
      }
    });
  }

  const palette = [
    ['#b3ced6','#dce4d9','#6f98aa','#24586c','#9ed1ce','#546d64','#f3ddaf','#8d7d54','#4d5c6a'],
    ['#82b3cf','#d3ddd6','#5b91aa','#235a72','#80bebb','#4b6756','#e2cfa3','#87724d','#4c5d69'],
    ['#716d8c','#f2b091','#827483','#31475e','#bca198','#645968','#f5c098','#a4795c','#4f5163'],
    ['#263b59','#827284','#4a6579','#152936','#638c9a','#435363','#c2ac8d','#5a5345','#3d5264'],
    ['#18263b','#616978','#374c59','#101f30','#567482','#3c4e58','#aaa7a3','#554e43','#384856']
  ];
  const rgba=(hex,a)=>{
    const k=parseInt(hex.slice(1),16);
    return 'rgba('+[k>>16,(k>>8)&255,k&255,a].join(',')+')';
  };
  const fade=(hex,d,tone,alpha) => {
    const code=parseInt(hex.slice(1),16), m=parseInt(tone.slice(1),16);
    const channel=i=>Math.round(lerp(((code>>i)&255)*d,(m>>i)&255,.06)).toString(16).padStart(2,'0');
    return '#'+channel(16)+channel(8)+channel(0)+(alpha===undefined?'':Math.round(alpha*255).toString(16).padStart(2,'0'));
  };
  function quad(out,a,b,c,d,paint) { out.push([[a,b,c,d],paint]); }
  function box(out,x,y,z,w,h,l,col,m,shade=1) {
    const q=[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]]
      .map(p=>[x+p[0]*w*.5,y+p[1]*h,z+p[2]*l*.5]).map(m||((p)=>p));
    for (const [a,b,c,d,lamp] of [[0,1,5,4,.79],[3,7,6,2,.93],[0,4,7,3,.85],[1,2,6,5,.68],[4,5,6,7,1]])
      quad(out,q[a],q[b],q[c],q[d],shade===0?col:fade(col,lamp*shade,'#b1baae'));
  }
  // Six transverse stations loft a displacement hull, rather than a box or a race hydroplane.
  function buildBoat() {
    const out=[];
    const stations=[[-2.75,.61],[-2.43,.94],[-1.65,1.01],[.35,.98],[1.42,.86],[2.15,.58],[2.65,.13]];
    const rows=stations.map(([z,w],i)=>{
      const lift=i===6?.17:i===0?.06:0;
      return [[-w*.72,.025,z],[-w,-.09+.29+lift,z],[-w,.51+lift,z],[w,.51+lift,z],[w,.20+lift,z],[w*.72,.025,z]];
    });
    for(let j=0;j<rows.length-1;j++) {
      const a=rows[j], b=rows[j+1];
      for(let k=0;k<5;k++) quad(out,a[k],b[k],b[k+1],a[k+1],
        ['#783a31','#e6dfcb','#9f9d87','#c5c4b2','#963f36'][k]);
      for(const sign of [-1,1]){
        const w0=stations[j][1],w1=stations[j+1][1],z0=stations[j][0],z1=stations[j+1][0];
        const high0=a[2][1],high1=b[2][1];
        quad(out,[sign*(w0+.006),high0-.08,z0],[sign*(w1+.006),high1-.08,z1],
          [sign*(w1+.006),high1-.03,z1],[sign*(w0+.006),high0-.03,z0],'#2f5d64');
      }
    }
    for(const j of [0,rows.length-1])quad(out,rows[j][0],rows[j][2],rows[j][3],rows[j][5],'#7e4037');
    const add=(x,y,z,w,h,d,paint)=>box(out,x,y,z,w,h,d,paint);
    add(0,.51,-.11,1.62,.19,2.62,'#dddac7');
    add(0,1.10,-.37,1.62,.15,2.35,'#f1e6d2'); // cambered roof, rain gutter and brow
    add(0,1.25,-.37,1.43,.055,2.18,'#c9c4b4');
    add(0,1.175,-.37,1.67,.05,2.37,'#a29e8e');
    for(const sign of [-1,1]) {
      add(sign*.779,.70,-.37,.045,.395,2.20,'#244b59');
      for(let i=0;i<4;i++) {
        const z=-1.42+.70*i;
        add(sign*.808,.70,z,.046,.412,.058,'#ddd9c6');
        if(i<3) {
          const x=sign*.808;
          quad(out,[x,.74,z+.11],[x,1.06,z+.32],[x,1.06,z+.47],[x,.74,z+.26],'#3c6470');
        }
      }
      add(sign*.794,.695,-.37,.080,.055,2.21,'#e0dec7');
      add(sign*.843,.26,-1.03,.18,.24,.22,'#282b2b');
      add(sign*.882,.26,.44,.19,.24,.22,'#262a2a');
      for(const z of [-2.55,-1.96,1.11,1.58,1.98]){
        const w=z>1.45 ? (z>1.80?.48:.66) : z<-2.40 ? .69 : .88;
        add(sign*w,.53+(z>1.8?.06:0),z,.039,.36,.042,'#9caaa3');
      }
      add(sign*.78,.852,-2.19,.046,.039,.70,'#c9d1c3');
      add(sign*.80,.848,1.14,.048,.045,.62,'#dbe0c8');
      add(sign*.58,.899,1.78,.044,.042,.52,'#c2d0c6');
      add(sign*.35,.58,-2.03,.30,.12,.45,'#795f49');
      add(sign*.59,1.16,.82,.16,.12,.16,sign>0?'#b65a41':'#65a99a');
    }
    for(const z of [-1.48,.755]) {
      add(0,.69,z,1.45,.401,.075,'#315663');
      add(0,.69,z,.045,.411,.09,'#e5dfcc');
    }
    add(0,1.28,.37,.06,.82,.063,'#b3c0be');
    add(0,1.93,.37,.45,.041,.055,'#d1d2be');
    add(0,2.08,.37,.112,.075,.085,'#efd1a7');
    add(0,1.48,.42,.22,.045,.21,'#b9c8c8');
    add(-.41,1.279,-1.04,.224,.317,.27,'#52676d');
    add(-.41,1.553,-1.04,.242,.058,.29,'#a5aba4');
    add(.47,1.28,-.95,.23,.07,.31,'#b64f39'); // stowed safety equipment
    add(.42,1.35,-.95,.041,.044,.31,'#ece0c7');
    add(.52,1.35,-.95,.041,.044,.31,'#ece0c7');
    add(0,.59,-2.44,.61,.077,.24,'#9d9a79'); // boarding plate
    add(0,.59,2.06,.43,.057,.20,'#6c797c');
    return out;
  }
  const hull=buildBoat();
  function buildPier(side) {
    const out=[], d=side===0?-1:1, land=side===0?'#7f8580':'#747e6c';
    const put=(x,y,z,w,h,l,c)=>box(out,x,y,d*z,w,h,l,c);
    for(let i=-5;i<=5;i++) {
      put(i*4,-.55,31,4,.89,6.35,'#5e6e6c');
      put(i*4,.34,31,4,.13,6.30,(i&1)?land:'#77837a');
      for(const py of [.14,.27])put(i*4,py,27.82,3.9,.037,.055,'#8b9385');
    }
    put(.48,.36,26.0,6.6,.19,4.1,'#858a7d');
    put(2.23,-.16,22.78,2.07,.59,5.44,'#647b7c');
    put(2.23,.39,22.78,2.10,.13,5.50,'#a4a89a');
    put(1.32,.49,22.78,.095,.037,5.32,'#e0b355');
    put(2.98,.49,22.78,.069,.036,5.32,'#dcb561');
    for(let k=0;k<10;k++){
      put(2.22,.527,20.32+k*.535,1.75,.011,.027,'#7a8077');
      if(k%3===0)put(1.17,.001,20.34+k*.54,.31,.37,.28,'#303f41');
    }
    for(const z of [20.55,24.6,26.9]) {
      put(3.14,.50,z,.144,.91,.144,'#607b79');
      put(3.14,1.41,z,.184,.046,.184,'#bdc1a7');
    }
    put(3.14,1.296,23.69,.065,.047,6.35,'#b4b9a5');
    put(3.14,1.00,23.69,.035,.041,6.35,'#b0b7a3');
    for(const z of [20.5,22.7,24.65]){
      put(1.38,.52,z,.19,.14,.21,'#445b5b'); put(1.38,.66,z,.26,.039,.29,'#344949');
    }
    for(const x of [1.10,4.7])for(const z of [25.53,27.05]){
      put(x,.51,z,.087,1.92,.087,'#547471');
      put(x,2.403,z,.13,.057,.13,'#678984');
    }
    put(2.88,2.446,26.28,3.89,.106,1.96,side===0?'#41646c':'#4b675e');
    put(2.88,2.56,26.29,3.72,.043,1.87,'#899b8a');
    put(2.60,.58,27.03,2.63,.20,.405,'#766656');
    put(2.60,.88,27.19,2.6,.242,.068,'#7b6d58');
    put(4.45,1.38,25.51,.742,.51,.048,'#d4ceaf');
    for(let i=0;i<2;i++)put(4.45,1.57+i*.15,25.475,.514,.036,.022,'#566d68');
    // A pair of aids to navigation, visible above the roof of the waiting shelter.
    const lighthouse=side===0?-6.2:7.3;
    put(lighthouse,.46,27.5,.43,2.74,.45,side===0?'#d1cbbc':'#9c433b');
    put(lighthouse,3.2,27.5,.61,.21,.58,'#b0a188');
    put(lighthouse,3.42,27.5,.42,.29,.41,side===0?'#efe4a9':'#e4765e');
    put(lighthouse,3.70,27.5,.61,.13,.58,side===0?'#ded6bb':'#844d43');
    for(let i=0;i<9;i++){
      const x=-18+i*4.56,z=31.85+Math.sin(i*1.85)*1.15,h=1.1+((i*31+side*17)%7)*.38;
      put(x,.44,z,2.52,h,2.39,side===0?['#b8a99a','#a0a9a1','#c3b7a2'][i%3]:['#7b8679','#a7ac90','#a5a18e'][i%3]);
      put(x,h+.44,z,2.69,.16,2.55,i%3===0?'#6d6e67':'#4f6769');
      for(let j=-1;j<=1;j++) {
        put(x+j*.53,.88,z-1.205,.32,.37,.049,'#525f5d');
        if(h>1.7)put(x+j*.53,1.77,z-1.205,.32,.39,.049,i%3===0?'#aa9169':'#607574');
      }
    }
    return out;
  }
  const pier=[buildPier(0),buildPier(1)];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const unit=a=>{const m=Math.hypot(...a)||1;return a.map(n=>n/m)};
  const minus=(a,b)=>a.map((n,i)=>n-b[i]);
  function projector(w,h,eye,target){
    const f=unit(minus(target,eye)), x=unit(cross(f,[0,1,0])), y=cross(x,f);
    const focal=Math.max(w*.61,h*1.02);
    return point=>{
      const v=minus(point,eye), z=dot(f,v);
      if(z<.27)return null;
      return [w*.50+focal*dot(x,v)/z,h*.47-focal*dot(y,v)/z,z];
    };
  }
  function paintPolygon(c,p,col) {
    c.fillStyle=col; c.beginPath(); c.moveTo(p[0][0],p[0][1]);
    for(let i=1;i<p.length;i++)c.lineTo(p[i][0],p[i][1]);
    c.closePath(); c.fill();
  }
  function layer(c,w,h,phase,base,amp,paint) {
    const points=[[0,h]];
    for(let i=0;i<=42;i++){
      const wave=(Math.sin(i*.17+phase)*.64+Math.cos(i*.30+phase)*.27+Math.sin(i*.72+.5)*.08);
      points.push([w*i/42,h*(base-amp*wave)]);
    }
    points.push([w,h]); paintPolygon(c,points,paint);
  }
  function shadeScene(c,w,h,opts,trip,t) {
    const paletteId=opts.slot, [sky,haze,sea,deep,glint,rock,sand,lamp,concrete]=palette[paletteId];
    let wet=['rain','storm','drizzle','thunder','light-rain','heavy-rain'].includes(opts.weatherKey);
    if(/雨/.test(opts.weather||''))wet=true;
    const dusk=paletteId>=2;
    const g=c.createLinearGradient(0,0,0,h*.46);
    g.addColorStop(0,wet?fade(sky,.82,rock):sky);g.addColorStop(1,haze);
    c.fillStyle=g;c.fillRect(0,0,w,h*.48);
    if(!wet) {
      const cx=w*(.78+(trip.dir<0?-.53:0)),cy=h*(dusk?.19:.07),r=Math.max(w,h)*.45;
      const glow=c.createRadialGradient(cx,cy,0,cx,cy,r);
      glow.addColorStop(0,rgba(sand,dusk?.74:.43));glow.addColorStop(1,rgba(sand,0));
      c.fillStyle=glow;c.fillRect(0,0,w,h*.45);
      const sun=Math.max(7,h*(dusk?.026:.019));
      c.beginPath();c.arc(cx,cy,sun,0,TAU);c.fillStyle=rgba(sand,dusk?.91:.78);c.fill();
    }
    layer(c,w,h,trip.dir*.8+t*.008,.352,.085,fade(rock,.88,haze,.58));
    layer(c,w,h,trip.dir*1.35+t*.012,.367,.057,fade(rock,.96,haze,.92));
    const horizon=h*.376;
    c.fillStyle=fade(concrete,.87,rock); c.fillRect(0,horizon-h*.017,w,h*.024);
    const water=c.createLinearGradient(0,horizon,0,h);
    water.addColorStop(0,sea);water.addColorStop(.40,fade(sea,.77,deep));water.addColorStop(1,deep);
    c.fillStyle=water;c.fillRect(0,horizon,w,h-horizon);
    // Fixed-length list of capillary facets, progressively longer towards the observer.
    c.lineWidth=1;
    for(let i=0;i<84;i++){
      const v=((i*47)%97)/97, y=horizon+(h-horizon)*v*v;
      const wave=(Math.sin(i*5.94+t*.76+trip.z*.095)*.5+.5);
      const lng=(.012+.054*v*v)*w*(.5+wave*.75), x=(i*.618034+wave*.031)%1*w;
      c.strokeStyle=rgba(glint,(.04+wave*.15)*(.33+v*.67));c.lineWidth=.48+v*1.27;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+lng,y+v*.95);c.stroke();
    }
    for(let i=0;i<22;i++){
      const x=w*(.04+i*.042+Math.sin(i*4.5)*.012), y=horizon-(Math.sin(i*.31)**2)*h*.036;
      c.fillStyle=rgba(dusk?sand:haze,dusk?.61:.43);
      c.fillRect(x,y,1.3+(i%3)*.87,1.15);
      if(dusk){
        c.fillStyle=rgba(sand,.17);c.fillRect(x+.4,horizon+2,1.4,h*.012+(i%4)*1.1);
      }
    }
    const nearing=trip.progress>.5;
    const docked=trip.phase!=='sailing';
    const shore=trip.phase==='moored'||nearing?trip.dest:trip.side;
    const onPier=trip.phase==='pier', observation=trip.observation;
    const sign=shore===0?-1:1;
    const direction=trip.dir;
    const z=trip.z, px=trip.phase==='sailing'?ss(cap(trip.progress*3))*ss(cap((1-trip.progress)*3))*.35:0;
    const turn = trip.dir===1?0:Math.PI;
    const boatX=-.16-px;
    const target = onPier ? [.52,.62,z+sign*1.72] : [0,.63,z+direction*.34];
    const eye = onPier ?
      [observation?-6.7:4.9,observation?4.8:4.3,z+(observation?-sign*3.4:-sign*5.9)] :
      [5.1,4.15,z-direction*8.0];
    const proj=projector(w,h,eye,target);
    const speed=trip.speed;
    const roll=Math.sin(t*.86+z*.18)*(.026+.043*speed);
    const pitch=Math.cos(t*.96+z*.22)*(.018+.025*speed);
    const bob=Math.sin(t*1.25+z*.078)*(.044+.051*speed);
    const yaw=turn+(docked?0:Math.sin(trip.progress*TAU)*.05);
    const sy=Math.sin(yaw),cy=Math.cos(yaw),sr=Math.sin(roll),cr=Math.cos(roll),sp=Math.sin(pitch),cp=Math.cos(pitch);
    const part=p=>{
      const xx=p[0]*cr-p[1]*sr, yy=p[0]*sr+p[1]*cr;
      const y=yy*cp-p[2]*sp,zr=yy*sp+p[2]*cp;
      return [boatX+xx*cy+zr*sy,y+bob,z-xx*sy+zr*cy];
    };
    const paintWorld=(pts,col)=>{
      const p=pts.map(proj);
      if(p.every(Boolean))paintPolygon(c,p,col);
    };
    // The short contact shadow is feathered rather than a painted hull rectangle.
    for(let i=4;i>0;i--){
      const radius=.80+i*.12,seam=[];
      for(let j=0;j<20;j++){
        const t=TAU*j/20;
        seam.push([boatX+Math.cos(t)*radius,.013,z+Math.sin(t)*(2.35+i*.14)]);
      }
      paintWorld(seam,rgba(deep,.12));
    }
    const foam=dusk?'#b7dedb':'#dce8d8';
    const end=-direction;
    const wash=.55+speed*6.2;
    // Two continuous tapered pressure ridges and shorter irregular patches inside.
    if(speed>.04) for(const side of [-1,1]) for(let i=0;i<24;i++){
      const a=i/24,b=(i+1)/24;
      const w0=.55+a*(.55+speed*.90), w1=.55+b*(.55+speed*.90);
      const za=z+end*(2.37+a*wash),zb=z+end*(2.37+b*wash);
      if(Math.abs(zb)>26.8)continue;
      const airy=.23+Math.sin(i*.93+side+t*4.2)**2*.57;
      const band=.04+.056*airy;
      paintWorld([[boatX+side*w0,0,za],[boatX+side*w1,0,zb],
        [boatX+side*(w1+band),0,zb],[boatX+side*(w0+band),0,za]],rgba(foam,speed*airy*(1-a)**1.05*.74));
    }
    for(let i=0;i<45;i++) {
      const k=(i*.618034)%1;
      const phase=(k+(opts.still?0:t*.37*speed))%1;
      const sgn=i%2===0?1:-1;
      const lateral=k<.62?k*.67:k*.96;
      const width=.4+phase*(speed+.23);
      const x=boatX+sgn*lateral*width;
      const za=z+end*(2.41+phase*wash);
      if(Math.abs(za)>26.8)continue;
      const span=.036+(i%7)*.016, streak=.09+phase*.19;
      const a=(1-phase)**1.63*speed*(.48+lateral*.46);
      const patch=[];
      for(let j=0;j<7;j++){
        const angle=TAU*j/7;
        const wiggle=.73+.27*Math.sin(i*1.8+j*3.1+t*2.4)**2;
        patch.push([x+Math.cos(angle)*span*wiggle,0,za+Math.sin(angle)*streak*wiggle]);
      }
      paintWorld(patch,rgba(foam,a*.72));
    }
    const list=[];
    const gather=(pts,col,alpha=1)=>{
      const p=pts.map(proj);
      if(p.some(q=>!q))return;
      const avg=p.reduce((sum,e)=>sum+e[2]/p.length,0);
      if(p.every(q=>q[0]<-8)||p.every(q=>q[0]>w+8)||p.every(q=>q[1]<-8)||p.every(q=>q[1]>h+8))return;
      list.push([avg,p,col,alpha]);
    };
    for(const idx of [0,1]){
      const shoreZ=idx===0?-DIST:DIST;
      const alpha=ss(cap((16-Math.abs(z-shoreZ))/6));
      if(alpha>0)for(const [ps,col] of pier[idx])gather(ps,col,alpha);
    }
    for(const [ps,col] of hull)gather(ps.map(part),col);
    // Gangway is aligned only when stationary against a terminal.
    if(docked) {
      const dz=z+(shore===0?-1:1)*1.1;
      gather([[.76,.56,dz-.37],[1.34,.55,dz-.37],[1.34,.55,dz+.37],[.76,.56,dz+.37]],'#b6b79e');
    }
    list.sort((a,b)=>b[0]-a[0]);
    for(const [depth,screen,col,alpha] of list)
      paintPolygon(c,screen,fade(col,paletteId>=3?.79:1,depth>24?sea:glint,alpha));
    if(wet&&!opts.still){
      c.strokeStyle=rgba('#cce8e9',.19);c.lineWidth=.65;c.beginPath();
      for(let i=0;i<28;i++){
        const x=((i*.38197+t*.11)%1)*w,y=((i*.61803+t*.65)%1)*h;
        c.moveTo(x,y);c.lineTo(x-4,y+9+i%5);
      }
      c.stroke();
    }
  }
  const ui=(s)=>{
    const a=SIDES[s.side],b=SIDES[s.dest];
    if(s.phase==='pier') return s.observation ?
      ['向島側・海峡の見晴らし','尾道の山並みと街灯が水道の向こうに見えます。ここから広域の移動はできません。','向島側の桟橋へ戻る','look','',null] :
      [a+'側の桟橋',s.side?'向島に上陸しました。見晴らしへ歩くか、折り返し便で尾道へ。':'係留中。案内に沿って、船が動く前に乗り込みます。',b+'行きに乗船','board',s.side?'海峡の見晴らしまで歩く':'海岸通りに戻る',s.side?'look':'back'];
    if(s.phase==='aboard')return ['乗船済み',b+'行き。出航前ならそのまま桟橋へ戻れます。','出航する','depart','乗船を取りやめる','cancel'];
    if(s.phase==='sailing')return ['航行中',a+'を出航しました。'+b+'側の桟橋へ向かいます。','到着まで進める','skip','',null];
    return [b+'側に着岸',b+'側の桟橋に着岸しました。足元の渡り板から下船できます。',b+'側の桟橋に降りる','land','',null];
  };
  function mount(host,{slot,weather,weatherKey,timeLabel,weatherLabel,mild=false,onBack}={}) {
    const initial=Number(slot)||0;
    const conditions={slot:Math.trunc(cap(initial,0,4)),weather,weatherKey,still:false};
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const trip=createTrip();
    let frame=0, disposed=false, prevTime=0, visualAge=0, painted=-Infinity, dirty=true;
    let scale=1,w=640,h=315,lastText='';
    host.className='ferry-local';
    host.innerHTML='<header class="ferry-head"><div><p>尾道水道 <span aria-hidden="true">／</span> 生活航路</p><h2>向島行きの渡し</h2></div><span class="ferry-tag">無料の体験便</span></header>'+
      '<figure class="ferry-view"><canvas class="ferry-canvas" aria-hidden="true"></canvas><figcaption class="ferry-caption"></figcaption></figure>'+
      '<div class="ferry-terms"><span id="ferryConditions"></span><span>所持金・ゲーム内時刻は変わりません</span></div>'+
      '<section class="ferry-itinerary" aria-label="渡船の行程"><div class="ferry-ports"><span>尾道</span><span>向島</span></div><div class="ferry-line" aria-hidden="true"><i></i></div></section>'+
      '<section class="ferry-controls"><div id="ferryState" role="status" aria-atomic="true"><strong></strong><p></p></div><div class="ferry-actions">'+
      '<button type="button" id="ferryPrimary"></button><button type="button" id="ferrySecondary"></button></div></section>'+
      '<p class="ferry-exit">渡船画面を閉じると、この体験を終えて尾道の街へ戻ります。</p>';
    const Q=sel=>host.querySelector(sel);
    const canvas=Q('canvas'), primary=Q('#ferryPrimary'),secondary=Q('#ferrySecondary'),line=Q('.ferry-line i');
    let context=null;
    try {context=canvas.getContext('2d',{alpha:false});} catch (_) {}
    if(!context)host.dataset.noCanvas='true';
    Q('#ferryConditions').textContent=[timeLabel,weatherLabel||weather].filter(Boolean).join(' ・ ');
    const caption=Q('.ferry-caption'), box=Q('#ferryState'), title=box.querySelector('strong'), desc=box.querySelector('p');
    function update(s=trip.snapshot()) {
      const [name,note,label,action,alt,altAction]=ui(s);
      host.dataset.phase=s.phase;
      host.dataset.side=String(s.side);
      host.dataset.observation=s.observation?'1':'0';
      host.dataset.still=conditions.still?'1':'0';
      primary.textContent=label;
      primary.dataset.action=action;
      secondary.hidden=!altAction;
      secondary.textContent=alt;
      secondary.dataset.action=altAction||'';
      if(lastText!==name){
        title.textContent=name; desc.textContent=note;
        caption.textContent=s.observation?'向島側・見晴らし':s.phase==='sailing'?'尾道水道・航行中':name;
        lastText=name;
      }
      route(s);
      dirty=true;
    }
    function route(s) {
      const pos=s.side===0?s.progress:1-s.progress;
      line.style.left=(100*pos).toFixed(1)+'%';
    }
    function resize() {
      if(!context)return;
      const rect=canvas.getBoundingClientRect(), width=Math.max(2,rect.width), height=Math.max(2,rect.height);
      scale=Math.min(1.7,window.devicePixelRatio||1,Math.sqrt(790000/(width*height)));
      w=width;h=height;
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
      dirty=true;
    }
    const draw = (s) => {
      if(!context)return;
      context.setTransform(scale,0,0,scale,0,0);
      // Reduction mode draws only one still per phase, never pans or bobs on successive frames.
      const still=s.phase==='sailing'?{...s,progress:.44,z:-s.dir*3.82,speed:.68}:s;
      shadeScene(context,w,h,conditions,conditions.still?still:s,conditions.still?0:visualAge);
    };
    function settings(){
      conditions.still=Boolean(mild||motion.matches);
      host.dataset.still=conditions.still?'1':'0';
      dirty=true;
    }
    function tick(now){
      if(disposed)return;
      const dt=prevTime?cap(now-prevTime,0,100):0;
      prevTime=now;
      if (document.visibilityState!=='hidden') {
        visualAge+=dt/1000;
        if(trip.advance(dt))update();
        const s=trip.snapshot();
        if(s.phase==='sailing'&&!conditions.still)route(s);
        if(context&&(dirty||(!conditions.still&&now-painted>31))){
          draw(s); dirty=false; painted=now;
        }
      }
      frame=requestAnimationFrame(tick);
    }
    function click(event) {
      const control=event.currentTarget,action=control.dataset.action;
      if(action==='back')return onBack?.();
      if(trip.input(action)) {
        update();
        if(document.activeElement===secondary && secondary.hidden)
          primary.focus({preventScroll:true});
      }
    }
    function visibility(){prevTime=0;dirty=true;}
    function hold(e){if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();}
    const ro = typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
    if(ro)ro.observe(canvas); else window.addEventListener('resize',resize);
    motion.addEventListener?.('change',settings);
    document.addEventListener('visibilitychange',visibility);
    primary.addEventListener('click',click);secondary.addEventListener('click',click);
    host.addEventListener('keydown',hold);
    settings();resize();update();draw(trip.snapshot());frame=requestAnimationFrame(tick);
    return Object.freeze({
      dispose(){
        if(disposed)return;
        disposed=true; cancelAnimationFrame(frame); ro?.disconnect();
        if(!ro)window.removeEventListener('resize',resize);
        motion.removeEventListener?.('change',settings);
        document.removeEventListener('visibilitychange',visibility);
        primary.removeEventListener('click',click);secondary.removeEventListener('click',click);
        host.removeEventListener('keydown',hold);
      },
      snapshot:trip.snapshot
    });
  }
  const api=Object.freeze({createTrip,mount,ROUTE_MS});
  if(typeof window!=='undefined') window.__JUN_FERRY=api;
  if(typeof module!=='undefined' && module.exports) module.exports=api;
})();
