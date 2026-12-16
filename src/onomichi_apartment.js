/* Six-tatami apartment. Original procedural geometry; no network assets.
 * Meshes and the street avatar use the same P3 N3 C3 E interleave. */
(() => {
  'use strict';
  const {PI, sin, cos, hypot, atan2, min, max, abs}=Math;
  const clamp=(v,lo,hi)=>min(hi,max(lo,v));
  const norm=v=>{const d=hypot(...v)||1;return v.map(n=>n/d)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const sub=(a,b)=>a.map((n,i)=>n-b[i]);
  const dot=(a,b)=>a.reduce((v,n,i)=>v+n*b[i],0);
  const color=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
  const wood=color('94644b'), worn=color('6d4937'), dark=color('392a26'), ivory=color('d5c0a0'),
    sage=color('668876'), plaster=color('d2ba91'), alloy=color('b0b9b7'), linen=color('cec2a9');
  const mat={flat:0,wood:-1,tatami:-2,plaster:-3,water:-4,cloth:-5};
  const offset=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
  function tri(buf,a,b,c,col,e,n) {
    n=n||norm(cross(sub(b,a),sub(c,a)));
    buf.push(...a,...n,...col,e, ...b,...n,...col,e, ...c,...n,...col,e);
  }
  function quad(buf,a,b,c,d,col,e=0) {
    const n=norm(cross(sub(b,a),sub(c,a)));
    tri(buf,a,b,c,col,e,n);tri(buf,a,c,d,col,e,n);
  }
  function box(buf,x,y,z,w,h,d,col,e=0,bevel=0) {
    const a=w/2,b=h/2,c=d/2;
    const r=clamp(bevel,0,min(a,c)*.8);
    const corners=(px,py,pz)=>[
      [x-px+r,py,z-pz],[x-px,py,z-pz+r],[x-px,py,z+pz-r],[x-px+r,py,z+pz],
      [x+px-r,py,z+pz],[x+px,py,z+pz-r],[x+px,py,z-pz+r],[x+px-r,py,z-pz],
    ];
    const top=corners(a,y+b,c), bot=corners(a,y-b,c);
    for(let i=0;i<8;i++) {
      const j=(i+1)%8;
      if(hypot(top[i][0]-top[j][0],top[i][2]-top[j][2])<.0001)continue;
      tri(buf,[x,y+b,z],top[i],top[j],col,e,[0,1,0]);
      tri(buf,[x,y-b,z],bot[j],bot[i],col,e,[0,-1,0]);
      quad(buf,bot[i],bot[j],top[j],top[i],col,e);
    }
  }
  function lathe(buf,x,y,z,profile,col,e=0,steps=14) {
    for(let i=1;i<profile.length;i++) {
      const [a,h0]=profile[i-1], [b,h1]=profile[i];
      for(let k=0;k<steps;k++) {
        const u=k*2*PI/steps,v=(k+1)*2*PI/steps;
        const pt=(r,h,t)=>[x+r*cos(t),y+h,z+r*sin(t)];
        const na=norm([cos(u)*(h1-h0),a-b,sin(u)*(h1-h0)]);
        const nb=norm([cos(v)*(h1-h0),a-b,sin(v)*(h1-h0)]);
        for(const [p,n] of [[pt(a,h0,u),na],[pt(b,h1,u),na],[pt(a,h0,v),nb],
          [pt(a,h0,v),nb],[pt(b,h1,u),na],[pt(b,h1,v),nb]])buf.push(...p,...n,...col,e);
      }
    }
  }
  function rod(buf,a,b,r,col,steps=7,e=0) {
    const d=norm(sub(b,a)),u=norm(cross(d,abs(d[1])>.8?[1,0,0]:[0,1,0])),v=cross(d,u);
    for(let k=0;k<steps;k++) {
      const p=(base,t)=>offset(base,...u.map((n,i)=>r*(cos(t)*n+sin(t)*v[i])));
      const t=k*PI*2/steps,q=(k+1)*PI*2/steps;
      quad(buf,p(a,t),p(a,q),p(b,q),p(b,t),col,e);
    }
  }
  function plasterWall(buf,x,z,w,d,h=2.37) {
    box(buf,x,h/2,z,w,h,d,plaster,mat.plaster);
    box(buf,x,.071,z,w+.009,.141,d+.009,worn,mat.wood);
    box(buf,x,h-.04,z,w+.01,.082,d+.01,worn,mat.wood);
  }
  function bowl(buf,x,y,z,r,col) {
    lathe(buf,x,y,z,[[0,0],[r*.61,0],[r*.72,r*.20],[r,r*.67],[r*.96,r*.70],[r*.84,r*.61],[r*.50,r*.275],[0,r*.275]],col);
  }
  function pot(buf,x,y,z,tint) {
    lathe(buf,x,y,z,[[0,0],[.083,0],[.111,.105],[.117,.115],[.115,.14],[0,.14]],tint);
    lathe(buf,x,y+.142,z,[[.1,0],[0,.003]],color('322927'),0,10);
    for(let i=0;i<8;i++) {
      const a=i*2.40, dx=cos(a)*(.07+i*.008),dz=sin(a)*(.07+i*.005), h=.23+i*.019;
      rod(buf,[x,y+.14,z],[x+dx,y+h,z+dz],.005,color('466159'));
      tri(buf,[x+dx*.65-sin(a)*.032,y+h-.04,z+dz*.65+cos(a)*.032],
        [x+dx*1.48,y+h+.067,z+dz*1.48],
        [x+dx*.65+sin(a)*.035,y+h-.064,z+dz*.65-cos(a)*.035],
        i%2?color('60926e'):color('365b44'),0,[0,1,0]);
    }
  }
  function build() {
    const fixed=[], east=[],west=[],front=[],roof=[],window=[],bath=[],shore=[],night=[];
    const b=(x,y,z,w,h,d,c,e=0,r=0)=>box(fixed,x,y,z,w,h,d,c,e,r);
    const bed=(x,y,z,w,h,d,c,e=0,r=0)=>b(x,y,z,w,h,d,c,e,r);
    // Six woven mats on a raised timber sill. Keep each seam barely proud.
    b(0,-.17,.05,3.86,.27,3.8,worn,mat.wood,.025);
    b(0,-.19,2.94,3.86,.23,2.03,worn,mat.wood,.025);
    b(.15,-.168,-2.25,3.56,.24,.87,color('7a736b'),mat.plaster,.01);
    for(let i=0;i<6;i++) {
      const x=(i%3-1)*1.216,z=i<3?-.912:.912,w=1.216,d=1.824;
      b(x,-.037,z,w-.012,.085,d-.012,color(['b5a675','a7a374','bbb17f'][i%3]),mat.tatami,.012);
      if(w>d) for(const k of [-1,1]) b(x,.008,z+k*(d/2-.017),w-.014,.012,.026,color('485442'),mat.cloth);
      else for(const k of [-1,1]) b(x+k*(w/2-.017),.008,z,.027,.012,d-.014,color('53614b'),mat.cloth);
    }
    for(let i=0;i<24;i++) b(-1.84+i*.157,-.050,2.60,.149,.082,1.45,i%3===0?wood:worn,mat.wood);
    b(.26,-.119,3.635,2.82,.064,.58,color('8c8e7d'),mat.plaster);
    for(let i=0;i<6;i++) b(-.91+i*.45,-.083,3.62,.011,.006,.55,color('59534a'));
    b(.26,-.058,3.343,2.83,.11,.047,wood,mat.wood);
    // Room rectangle, door jambs, ceiling joists, vertical sash and coved sill.
    plasterWall(west,-1.917,1.02,.12,5.84);
    plasterWall(east,1.917,1.02,.12,5.84);
    plasterWall(front,-1.41,3.94,.98,.13);
    plasterWall(front,1.21,3.94,1.4,.13);
    box(front,-.34,.98,3.94,1.17,2.08,.14,color('739184'),mat.plaster,.017);
    box(front,-.3,.98,3.84,1.07,1.99,.037,color('557163'),0,.02);
    box(fixed,-.93,.95,3.78,.105,2.10,.12,worn,mat.wood);
    box(fixed,.26,.95,3.78,.103,2.10,.12,worn,mat.wood);
    box(front,.105,.96,3.81,.08,.072,.09,alloy,0,.02);
    box(front,-.26,.62,3.80,.38,.105,.04,color('2b5549'),0,.006);
    for(const [x,w] of [[-1.51,.75],[1.55,.74]]) plasterWall(fixed,x,-1.92,w,.16);
    box(fixed,0,2.20,-1.92,2.62,.32,.16,plaster,mat.plaster);
    box(fixed,0,.11,-1.92,2.56,.22,.16,worn,mat.wood);
    box(fixed,0,.25,-1.82,2.70,.055,.26,wood,mat.wood,.027);
    for(const x of [-1.26,0,1.26]) box(window,x,1.107,-1.94,.060,1.77,.081,alloy,0,.009);
    for(const y of [.31,1.25,1.99]) box(window,0,y,-1.94,2.54,.044,.082,alloy,0,.007);
    rod(fixed,[-1.43,2.139,-1.76],[1.43,2.139,-1.76],.022,dark);
    for(const s of [-1,1]) for(let j=0;j<15;j++) {
      const a=j*.035,b=(j+1)*.035, p=(n,h)=>[s*(.8+n-.19*sin(h*PI/2)),.29+1.82*h,-1.73+.052*cos(n*37)];
      quad(fixed,p(a,0),p(b,0),p(b,1),p(a,1),j%3?color('9cae8a'):color('b6bd97'),mat.cloth);
    }
    // Balcony grating with laundry rack, clay pots and a bowed towel.
    for(let i=0;i<12;i++) {
      b(-1.63+i*.298,.44,-2.65,.018,.89,.027,color('55594f'));
      if(i%3===0) b(-1.63+i*.298,.454,-2.65,.046,.91,.047,worn,mat.wood);
    }
    for(const y of [.103,.87]) b(.02,y,-2.65,3.62,.048,.069,worn,mat.wood,.015);
    for(const x of [-1.53,1.51]) rod(fixed,[x,.04,-2.48],[x,1.32,-2.46],.018,alloy);
    rod(fixed,[-1.53,1.32,-2.46],[1.51,1.32,-2.46],.015,alloy);
    for(let i=0;i<12;i++) {
      const p=(t,h)=>[.39+t*.51+t*.07*h,1.31-.52*h-.02*sin(t*PI),-2.444+sin(t*25)*.017];
      quad(fixed,p(i/12,0),p((i+1)/12,0),p((i+1)/12,1),p(i/12,1),color('ba946f'),mat.cloth);
    }
    pot(fixed,1.49,.02,-2.30,color('c37154'));
    pot(fixed,-1.47,.02,-2.31,ivory);
    // Raised bedroom furniture, wrinkled futon stitching, pillow and alarm.
    bed(-1.23,.11,-.66,.99,.21,1.93,worn,mat.wood,.045);
    bed(-1.23,.253,-.66,.94,.122,1.9,linen,mat.cloth,.095);
    for(let j=0;j<18;j++) {
      const p=(i,end)=>[-1.685+i*.05+(end?.017*cos(i):0),.335+.016*sin(i*.72)+(end?-.017:0),end?.237:-1.16-.045*sin(i*.92)];
      quad(fixed,p(j,0),p(j,1),p(j+1,1),p(j+1,0),
        color(j%6===0?'8ba49b':'658980'),mat.cloth);
    }
    b(-1.23,.297,.25,.91,.078,.052,color('668a7e'),mat.cloth,.013);
    b(-1.22,.348,-1.329,.64,.114,.263,color('ebddba'),mat.cloth,.088);
    b(-1.22,.409,-1.327,.43,.015,.18,linen,mat.cloth,.058);
    b(-1.58,.25,-1.725,.32,.48,.263,wood,mat.wood,.018);
    lathe(fixed,-1.58,.496,-1.72,[[.067,0],[.067,.025],[.058,.029],[0,.029]],color('ad5d45'));
    b(-1.59,.529,-1.72,.082,.02,.023,color('ead1a0'),.4);
    // Folded blankets, old radio and the long-handled lantern on a small shelf.
    b(-1.563,.608,1.10,.51,1.17,1.025,worn,mat.wood,.024);
    for(const z of [.751,1.079,1.415]) {
      b(-1.292,.573,z,.043,1.055,.298,wood,mat.wood,.011);
      b(-1.263,.57,z,.03,.31,.035,dark,0,.012);
    }
    b(-1.55,1.201,1.16,.515,.056,1.04,wood,mat.wood,.018);
    for(let j=0;j<3;j++) b(-1.55,1.245+j*.035,1.359,.39,.036,.51,color(['e0cba2','8ca49c','dc9b73'][j]),mat.cloth,.033);
    b(-1.59,1.285,.803,.38,.115,.24,color('505653'),0,.023);
    for(let j=0;j<7;j++) b(-1.478+j*.021,1.293,.925,.006,.056,.006,alloy);
    rod(fixed,[-1.683,1.324,.80],[-1.9,1.497,.66],.006,alloy);
    // Low table, tea tray, notebooks and a flat phone, all above the mats.
    b(.46,.42,.29,1.20,.096,.74,wood,mat.wood,.096);
    b(.46,.373,.29,1.04,.057,.60,worn,mat.wood,.065);
    for(const x of [-.026,.95]) for(const z of [.044,.545])
      rod(fixed,[x,.359,z],[x+(x>.4?.065:-.053),.032,z+(z>.3?.049:-.069)],.034,worn);
    b(.63,.476,.29,.494,.024,.343,dark,mat.wood,.042);
    bowl(fixed,.69,.494,.31,.109,color('ccae84'));
    lathe(fixed,.39,.492,.364,[[0,0],[.038,0],[.048,.085],[.047,.091],[.037,.091],[.035,.024],[0,.024]],sage);
    b(.06,.485,.266,.259,.026,.161,color('b05b48'),mat.cloth,.013);
    b(.062,.500,.266,.227,.008,.144,ivory,0,.013);
    for(let i=0;i<5;i++)b(.063,.506,.219+i*.022,.165,.002,.003,color('ab997d'));
    b(.164,.485,.475,.081,.027,.153,color('181d1a'),0,.015);
    b(.164,.500,.475,.069,.004,.129,color('384d50'),.11,.012);
    b(.47,.055,.995,.602,.088,.418,color('596c7f'),mat.cloth,.08);
    b(.484,.063,-.402,.54,.102,.399,color('b47159'),mat.cloth,.08);
    // Stainless kitchenette, backsplash grout, gas range and washing machine.
    b(1.528,.425,2.415,.629,.889,1.018,sage,mat.plaster,.033);
    b(1.528,.893,2.415,.671,.066,1.068,alloy,0,.036);
    b(1.842,1.119,2.40,.054,.399,1.065,color('897e6e'));
    for(let i=0;i<6;i++)for(let j=0;j<3;j++)
      b(1.808,.973+j*.139,1.956+i*.176,.014,.127,.167,color((i+j)%4===0?'d9d1b7':'ddd5c5'),mat.plaster);
    b(1.535,.933,2.205,.448,.019,.422,color('516561'),0,.073);
    b(1.535,.944,2.205,.374,.015,.342,color('333f42'),0,.058);
    rod(fixed,[1.77,.933,2.26],[1.77,1.076,2.26],.015,alloy);
    rod(fixed,[1.77,1.076,2.26],[1.61,1.076,2.26],.014,alloy);
    rod(fixed,[1.61,1.076,2.26],[1.61,1.045,2.26],.013,alloy);
    b(1.504,.936,2.734,.434,.056,.383,dark,0,.032);
    lathe(fixed,1.54,.963,2.736,[[0,0],[.113,0],[.109,.014],[.086,.014],[.08,.004],[0,.009]],alloy);
    b(1.34,.966,2.742,.032,.017,.061,color('bd8263'));
    b(1.538,.474,3.316,.583,.984,.534,ivory,mat.plaster,.038);
    b(1.241,.461,3.316,.035,.787,.48,color('c6c5ad'),0,.043);
    for(const y of [.4,.76]) b(1.218,y,3.162,.028,.023,.13,alloy,0,.004);
    b(-1.547,.404,2.077,.54,.803,.488,color('bcc4b8'),mat.plaster,.032);
    b(-1.547,.824,2.077,.526,.048,.463,color('e2ddd0'),0,.032);
    b(-1.547,.855,2.016,.387,.013,.25,color('8eaaa4'),0,.021);
    b(-1.735,.858,2.258,.102,.025,.041,color('596e74'),.11,.011);
    // Unit bath through an open pocket door. Wall shells peel away on orbit.
    b(-1.388,-.03,2.961,.989,.023,1.243,color('7e9d97'));
    for(let i=0;i<7;i++) for(let j=0;j<5;j++)
      b(-1.819+j*.164,-.012,2.399+i*.176,.157,.015,.168,color((i+j)%5===1?'b9c4ad':'c6cfbe'));
    b(-1.451,.254,3.384,.746,.54,.693,color('c5d2ba'),0,.078);
    b(-1.451,.534,3.384,.592,.028,.565,color('577370'),0,.082);
    b(-1.451,.551,3.384,.503,.028,.48,color('738f8c'),0,.068);
    b(-1.734,.756,3.544,.125,.11,.084,alloy,0,.018);
    rod(fixed,[-1.75,.774,3.55],[-1.75,1.65,3.55],.012,alloy);
    rod(fixed,[-1.75,1.65,3.55],[-1.61,1.613,3.55],.031,alloy);
    plasterWall(bath,-.859,3.47,.066,.79,2.13);
    plasterWall(bath,-1.41,2.389,.98,.08,2.09);
    b(-.86,.588,2.62,.079,1.18,.08,worn,mat.wood);
    b(-.86,.59,3.02,.079,1.19,.08,worn,mat.wood);
    b(-1.641,.052,3.687,.409,.123,.24,linen,mat.cloth,.024);
    b(.361,-.013,3.561,.335,.049,.224,color('79654b'),mat.cloth,.034);
    for(const x of [-.14,.06]){
      b(x,-.038,3.666,.145,.076,.238,color('60453b'),0,.053);
      b(x,.012,3.628,.144,.077,.151,color('704c3c'),mat.cloth,.031);
    }
    // Light shade and short pendant, plus the joists in the full-wall preset.
    rod(roof,[.07,2.35,.3],[.07,2.08,.3],.012,dark);
    lathe(roof,.07,2.07,.30,[[.27,-.105],[.185,0],[.056,.09],[0,.091]],linen,mat.cloth);
    lathe(roof,.07,1.964,.30,[[.193,0],[.186,.013],[0,.019]],color('fff0c6'),.65);
    for(const x of [-1.65,-.51,.63,1.78]) box(roof,x,2.359,.97,.091,.134,5.83,worn,mat.wood);
    // Terraced hillside at foot of the building. The road and retaining cap
    // share a seam, so the apartment never floats over the harbor on orbit.
    box(shore,0,-1.091,3.43,41,.38,12.07,color('8b8a76'),mat.plaster);
    box(shore,0,-.754,-2.74,41,.27,.27,color('746b5a'),mat.plaster);
    box(shore,0,-.606,-2.74,41,.05,.32,color('a89e88'),mat.plaster);
    for(let i=0;i<29;i++){
      const x=i*.77-10.5;
      box(shore,x,-.92,-2.95,.717,.184,.116,color(i%4===0?'8d8778':'776f62'),mat.plaster,.015);
      box(shore,x+.355,-.763,-2.93,.754,.13,.112,color(i%3===0?'998f79':'817764'),mat.plaster,.014);
    }
    box(shore,.027,-.453,.67,4.20,.67,6.79,color('958473'),mat.plaster,.021);
    box(shore,.028,-.108,.66,4.27,.068,6.88,color('a59a86'),mat.plaster,.026);
    for(let i=0;i<4;i++)
      box(shore,-.61,-.343-i*.115,4.23+i*.279,.92,.09,.363,color('a49d80'),mat.plaster,.018);
    // Water and relief of Mukaishima; no repeated billboards or scenic image.
    quad(shore,[-47,-1,-22],[47,-1,-22],[47,20,-22],[-47,20,-22],color('b0b0b0'),-6);
    box(shore,0,-.74,-10,45,.12,16,color('608d96'),mat.water);
    for(let k=0;k<3;k++){
      for(let i=0;i<31;i++) {
        const y=(u)=>-.22+.43*sin((u+.3)*.37+k*1.08)+.27*cos(u*.79-k)+k*.49;
        const x=i*1.34-20.1,z=-13.35-k*2.14;
        quad(shore,[x,-.87,z],[x+1.34,-.87,z],[x+1.34,y(i+1),z-.61],[x,y(i),z-.61],
          color(['557a69','5c827b','648588'][k]),.07+k*.055);
      }
    }
    // Concrete quay, rail and roofs on dry land beyond the ferry lane.
    box(shore,0,-.54,-11.28,41,.34,3.7,color('989789'),mat.plaster);
    box(shore,0,-.436,-9.436,41,.22,.13,color('7c8a83'),mat.plaster);
    box(shore,0,-.372,-9.68,41,.09,.55,color('bbb093'),mat.plaster);
    for(let i=0;i<22;i++){
      const x=i*.75-7.69,z=-10.15-(i%3)*.36,h=.16+.031*(i*13%7),rh=.096+i%4*.021;
      box(shore,x,-.34+h/2,z,.58,h,.45,color(['bab8a0','9faaa1','c7a78d','bb9a81'][i%4]),mat.plaster);
      const y=-.34+h,roofCol=color(i%3===0?'85594c':'60645f');
      const frontL=[x-.34,y,z+.254],frontR=[x+.34,y,z+.254],frontPeak=[x,y+rh,z+.254];
      const backL=[x-.34,y,z-.254],backR=[x+.34,y,z-.254],backPeak=[x,y+rh,z-.254];
      tri(shore,frontL,frontR,frontPeak,roofCol);tri(shore,backR,backL,backPeak,roofCol);
      quad(shore,frontL,frontPeak,backPeak,backL,roofCol,mat.wood);
      quad(shore,frontPeak,frontR,backR,backPeak,roofCol,mat.wood);
      for(const dx of [-.138,.126]){
        const wx=x+dx,wy=-.323+h*.57;
        box(shore,wx,wy,z+.230,.091,.061,.011,color('647b78'));
        box(night,wx,wy,z+.240,.091,.061,.011,color('ffe1a8'),.94);
      }
    }
    for(const x of [-1.8,3.8]) {
      rod(shore,[x,-.43,-12.1],[x,1.17,-12.11],.036,color('b4b9a5'));
      for(const side of [-1,1]) for(let i=1;i<=5;i++)
        rod(shore,[x,1.15-i*.12,-12.12],[x+side*i*.51,-.23,-12.2],.008,ivory);
    }
    box(shore,1.06,-.245,-12.18,15,.049,.18,color('adb498'));
    return {fixed,east,west,front,roof,window,bath,shore,night};
  }

  const vertex=`
    attribute vec3 aPos,aNormal,aColor; attribute float aMat;
    uniform mat4 uVP; varying vec3 pos,normal,albedo; varying float material;
    void main(){pos=aPos;normal=aNormal;albedo=aColor;material=aMat;gl_Position=uVP*vec4(aPos,1.);}
  `;
  const fragment=`
    precision mediump float;
    varying vec3 pos,normal,albedo; varying float material;
    uniform vec3 eye,sky,sun,sundir;
    uniform float time,daylight,lamp,rain;
    float hash(vec2 v){return fract(sin(dot(v,vec2(14.853,79.223)))*1789.257);}
    void main(){
      vec3 n=normalize(normal); vec3 al=albedo; float m=floor(-material+.4);
      vec2 uv = abs(n.y)>.55 ? pos.xz : abs(n.x)>.6 ? pos.zy : pos.xy;
      if(m==6.){
        float higher=smoothstep(-1.,6.,pos.y);
        float cloud=smoothstep(.35,.92,.5+.31*sin(pos.x*.31+pos.y*1.2)+.18*sin(pos.x*.71+pos.y*.96));
        vec3 horizon=sky+daylight*vec3(.09,.063,.048);
        gl_FragColor=vec4(mix(horizon,sky,higher)+cloud*higher*daylight*vec3(.095,.088,.080),1.);
        return;
      }
      if(m==1.){
        float warp=sin(uv.x*17.+uv.y*21.)*.34+sin(uv.x*5.-uv.y*7.)*.22;
        float grain=(sin(uv.x*124.+uv.y*5.+warp)*.045+sin(uv.x*33.-uv.y*5.+warp)*.045);
        al*=1.+grain;
      } else if(m==2.){
        float band = sin(uv.x*130.+sin(uv.y*20.)*.35)*.093+sin(uv.y*56.)*.026;
        al*=.94+band+.07*hash(floor(uv*98.));
      } else if(m==3.){
        al*=.92+hash(floor(uv*148.))*.14+.032*sin(uv.y*41.+uv.x*17.);
      } else if(m==4.){
        float a=pos.z*8.+pos.x*.94+sin(pos.x*1.3+pos.z*1.4+time*.55)*1.6-time*1.3;
        float chop=sin(a)+.55*sin(pos.z*18.-pos.x*2.6-time*.81)+.24*cos(pos.x*3.1+a*1.8);
        float glint=max(0.,1.-abs(pos.x+.42*pos.z+2.5)*.24)*smoothstep(.87,1.63,chop);
        al*=.89+.084*chop;
        al+=daylight*glint*sun*.24+glint*(1.-daylight)*vec3(.16,.21,.32);
      } else if(m==5.){
        al*=.93+.04*sin(uv.x*105.)+.037*sin(uv.y*101.);
      }
      float indoor = step(-2.69,pos.z)*step(abs(pos.x),1.96);
      float base=.66+.13*n.y+.085*n.z+.055*n.x;
      vec3 amb=(vec3(.40,.46,.55)+daylight*vec3(.32,.29,.21));
      float key=max(0.,dot(sundir,n)) * (1.-rain*.46)*daylight;
      float value=base; vec3 spec=vec3(0.);
      if(indoor>.5) {
        vec2 pane=vec2(pos.x-.35*pos.z,pos.z);
        float beam=(1.-smoothstep(.94,1.19,abs(pane.x)))*
          smoothstep(-1.83,-1.48,pane.y)*(1.-smoothstep(.97,1.33,pane.y));
        float bars=smoothstep(.021,.046,abs(pane.x+.05));
        float floorBeam=beam*max(0.,n.y)*(1.-rain)*daylight*bars;
        float warm=lamp*max(0.,dot(n,normalize(vec3(.07,2.2,.3)-pos)))/
          (1.+dot(pos-vec3(.07,1.27,.3),pos-vec3(.07,1.27,.3))*.56);
        amb=vec3(.36,.40,.52)+daylight*vec3(.30,.27,.19)+warm*vec3(.72,.45,.20);
        float occl=smoothstep(.0,.21,min(1.93-abs(pos.x),pos.z+1.93));
        value*=.83+.17*mix(1.,occl,1.-smoothstep(.02,.54,pos.y));
        spec+=floorBeam*vec3(.24,.158,.052);
        key*=.72;
      }
      float gloss=pow(max(0.,dot(normalize(eye-pos+sundir*3.),n)),20.);
      spec+=key*gloss*float(m==0.)*.12;
      vec3 c=al*(amb*value+key*sun*.34)+spec;
      if(material>.005)c=mix(c,al,min(.97,material));
      gl_FragColor=vec4(clamp(c,0.,1.),1.);
    }
  `;
  const palettes=[
    {sky:'849eac',warm:[1,.87,.65],sun:[-.54,.61,-.53],day:.81},
    {sky:'a2b1ab',warm:[1,.96,.80],sun:[-.29,.88,-.36],day:1},
    {sky:'aa867c',warm:[1,.68,.36],sun:[.68,.33,-.52],day:.75},
    {sky:'313f61',warm:[.55,.67,.94],sun:[.16,.27,-.87],day:.30},
    {sky:'20283f',warm:[.39,.47,.72],sun:[.58,.18,-.75],day:.13}
  ];
  const spots=[
    {id:'bed', label:'布団', x:-.47,z:-.96, ox:-1.22,oz:-.70,oy:.49, yaw:-PI/2, description:'起き抜けの布団。海の方から、かすかに汽笛が聞こえる。', actions:[['rest','水を飲んで仮眠'],['next','朝まで眠る']]},
    {id:'table',label:'ちゃぶ台',x:.47,z:.955,ox:.50,oz:.31,oy:.54,yaw:PI,description:'湯のみと読みかけのノート。スマホにも新着が届く。',actions:[['phone','ご近所便り'],['royale','ドパロワを開く']]},
    {id:'shelf', label:'収納', x:-.99,z:1.20,ox:-1.58,oz:1.12,oy:1.31,yaw:-PI/2,description:'ラジオの下に、冬物と集めた古道具。',actions:[['room','模様替え・掃除'],['dress','着替え']]},
    {id:'kitchen',label:'台所',x:.87,z:2.42,ox:1.51,oz:2.42,oy:1.08,yaw:PI/2,description:'流しと一口コンロ。冷蔵庫の中身で献立を決める。',actions:[['kitchen','冷蔵庫・自炊'],['ramen','カップ麺＆仮眠']]},
    {id:'bath',label:'浴室',x:-.67,z:2.84,ox:-1.39,oz:3.22,oy:.74,yaw:-PI/2,description:'タイル張りの小さな浴室。廊下には洗濯機と古い鏡。',actions:[['mirror','鏡の前で発声練習']]},
    {id:'window',label:'掃き出し窓',x:.61,z:-1.40,ox:.68,oz:-1.88,oy:1.39,yaw:PI,description:'尾道水道を行き交う船。夕方には、向こう岸に灯がともる。',actions:[['view','窓の眺め'],['balcony','ベランダに出る']]},
    {id:'door',label:'玄関',x:-.34,z:3.52,ox:-.35,oz:3.82,oy:.86,yaw:0,description:'靴を履いたら、坂を下って尾道の街へ。',actions:[['town','玄関から街へ出る']]}
  ];
  const blocked=[
    [-1.75,-.72,-1.63,.30],[-1.87,-1.28,.57,1.64],[-.14,1.06,-.08,.65],
    [1.20,1.87,1.86,2.98],[1.23,1.88,3.00,3.61],[-1.83,-1.27,1.83,2.35],
    [-1.89,-.91,2.34,2.44],[-.92,-.80,3.04,3.90],[-1.88,-1.06,3.04,3.79]
  ];
  const walkable=(x,z)=>x>-1.77&&x<1.77&&z>-2.48&&z<3.76&&
    (z> -1.97 || abs(x)<1.34)&&
    !blocked.some(([x0,x1,z0,z1])=>x>x0-.102&&x<x1+.102&&z>z0-.102&&z<z1+.102);
  const clearLine=(a,b)=>{
    const n=Math.ceil(hypot(a.x-b.x,a.z-b.z)/.075)||1;
    for(let i=1;i<=n;i++)if(!walkable(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
    return true;
  };
  // Several reversible routes around furniture; BFS only when clicked, not every frame.
  function route(a,b) {
    if(!walkable(b.x,b.z))return [];
    if(clearLine(a,b))return [b];
    const w=31,h=55, g=(i)=>({x:-1.75+i%w*.116,z:-2.47+Math.floor(i/w)*.116});
    const cell=p=>clamp(Math.round((p.x+1.75)/.116),0,w-1)+w*clamp(Math.round((p.z+2.47)/.116),0,h-1);
    const seen=new Int16Array(w*h).fill(-1),queue=[cell(a)]; seen[queue[0]]=queue[0];
    const goal=cell(b);
    for(let j=0;j<queue.length;j++){
      const i=queue[j],p=g(i);
      if(i===goal||((Math.abs(p.x-b.x)<.17&&Math.abs(p.z-b.z)<.17)&&clearLine(p,b))){
        const path=[b];let k=i;
        while(seen[k]!==k){path.push(g(k));k=seen[k]}
        path.reverse();
        const points=[];
        let prev=a;
        while(path.length){
          let last=path.length-1;
          while(last>0&&!clearLine(prev,path[last]))last--;
          prev=path[last];points.push(prev);path.splice(0,last+1);
        }
        return points;
      }
      for(const n of [i-1,i+1,i-w,i+w]){
        if(n<0||n>=w*h||seen[n]!==-1)continue;
        const q=g(n);
        if(abs(q.x-p.x)>.19||!walkable(q.x,q.z))continue;
        seen[n]=i;queue.push(n);
      }
    }
    return [];
  }
  const M=(a,b)=>new Float32Array(Array.from({length:16},(_,i)=>
    [0,1,2,3].reduce((v,k)=>v+a[i%4+k*4]*b[i-i%4+k],0)));
  function camera(target,yaw,pitch,distance,aspect,fov=.75){
    const f=1/Math.tan(fov/2), [x,y,z]=target;
    const eye=[x+distance*sin(yaw)*cos(pitch),y+distance*sin(pitch),z+distance*cos(yaw)*cos(pitch)];
    const back=norm(sub(eye,target)),right=norm(cross([0,1,0],back)),up=cross(back,right);
    const near=.14,far=52,c=(far+near)/(near-far),d=2*far*near/(near-far);
    const vp=M([f/aspect,0,0,0,0,f,0,0,0,0,c,-1,0,0,d,0],[
      right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,
      -dot(right,eye),-dot(up,eye),-dot(back,eye),1
    ]);
    return {eye,right,up,back,vp,f,aspect};
  }
  const project=(m,x,y,z,w,h)=>{
    const d=m[3]*x+m[7]*y+m[11]*z+m[15];
    if(d<.14)return null;
    return [(m[0]*x+m[4]*y+m[8]*z+m[12])/d*w/2+w/2,
      h/2-(m[1]*x+m[5]*y+m[9]*z+m[13])/d*h/2];
  };
  function renderer(canvas) {
    const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,lowLatency:true,powerPreference:'low-power'});
    if(!gl)return null;
    const shaders=[gl.VERTEX_SHADER,gl.FRAGMENT_SHADER].map((type,i)=>{
      const s=gl.createShader(type);gl.shaderSource(s,i?fragment:vertex);gl.compileShader(s);return s;
    });
    const prog=gl.createProgram();
    shaders.forEach(s=>gl.attachShader(prog,s));
    gl.linkProgram(prog);
    shaders.forEach(s=>gl.deleteShader(s));
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){
      gl.deleteProgram(prog);return null;
    }
    gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
    const meshes=Object.fromEntries(Object.entries(build()).map(([k,a])=>{
      const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return [k,[b,a.length/10]];
    }));
    const dyn=gl.createBuffer();
    let capacity=0;
    const attributes=['aPos','aNormal','aColor','aMat'].map((name,i)=>[gl.getAttribLocation(prog,name),i===3?1:3,i*12]);
    const uniforms=Object.fromEntries(['uVP','eye','sky','sun','sundir','time','daylight','lamp','rain']
      .map(k=>[k,gl.getUniformLocation(prog,k)]));
    function draw(buf,n){
      if(!n)return;
      gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      for(const [a,len,offset] of attributes) {
        if(a<0)continue;
        gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,len,gl.FLOAT,false,40,offset);
      }
      gl.drawArrays(gl.TRIANGLES,0,n);
    }
    return {
      frame(cam,options,extra){
        const {slot,rain,lamp,cut,view,windowOpen,time}=options;
        const p=palettes[slot]||palettes[0], sky=color(rain?(slot<3?'87999e':'303e55'):p.sky);
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(uniforms.uVP,false,cam.vp);
        gl.uniform3fv(uniforms.eye,cam.eye);gl.uniform3fv(uniforms.sky,sky);
        gl.uniform3fv(uniforms.sun,p.warm);gl.uniform3fv(uniforms.sundir,norm(p.sun));
        gl.uniform1f(uniforms.time,time);gl.uniform1f(uniforms.daylight,p.day);
        gl.uniform1f(uniforms.lamp,lamp?1:0);gl.uniform1f(uniforms.rain,rain?1:0);
        draw(...meshes.shore);if(slot>2)draw(...meshes.night);
        draw(...meshes.fixed);
        if(!windowOpen)draw(...meshes.window);
        if(!view) {
          if(!cut||cam.eye[0]<-.15)draw(...meshes.east);
          if(!cut||cam.eye[0]>.15)draw(...meshes.west);
          if(!cut||cam.eye[2]<0){draw(...meshes.front);draw(...meshes.bath)}
          if(!cut&&cam.eye[1]<2.25)draw(...meshes.roof);
        }
        if(extra.length){
          gl.bindBuffer(gl.ARRAY_BUFFER,dyn);
          if(capacity<extra.length){capacity=2**Math.ceil(Math.log2(extra.length));gl.bufferData(gl.ARRAY_BUFFER,capacity*4,gl.DYNAMIC_DRAW)}
          gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(extra));
          draw(dyn,extra.length/10);
        }
      },
      dispose(){
        gl.deleteBuffer(dyn);
        Object.values(meshes).forEach(([b])=>gl.deleteBuffer(b));
        gl.deleteProgram(prog);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    };
  }

  function furniture(buf,s,lamp) {
    const state=s.rpg?.portDays;
    const installed=new Set();
    [[1.54,-1.24],[.99,-1.74],[-1.46,1.68]].forEach(([x,z],i)=>{
      const id=state?.spots?.[i];
      if(!Number.isInteger(id)||!state.owned?.[id]||installed.has(id))return;
      installed.add(id);
      if(id===0){
        pot(buf,x,.013,z,color('cea77b'));
        for(let k=0;k<3;k++)lathe(buf,x+cos(k*2)*.09,.245+k*.05,z+sin(k*2)*.046,
          [[0,-.034],[.037,-.02],[.045,0],[.036,.026],[0,.042]],color('dfb84d'),0,9);
      }
      if(id===1){
        lathe(buf,x,.02,z,[[0,0],[.118,0],[.097,.024],[.06,.041],[.04,.12],[.107,.15],[.089,.27],[.049,.298],[0,.314]],color(lamp?'e7bc72':'a9c0ae'),lamp?.34:0);
        lathe(buf,x,.02,z,[[.087,.264],[.086,.278],[.05,.306]],worn);
      }
      if(id===2){
        box(buf,x,.305,z,.422,.610,.26,wood,mat.wood,.022);
        box(buf,x,.29,z+.139,.37,.49,.014,dark,mat.wood,.012);
        for(const y of [.17,.40]){
          box(buf,x,y-.02,z+.149,.37,.024,.041,wood,mat.wood);
          for(let j=0;j<6;j++){
            const h=.096+sin(j*16)*.026;
            box(buf,x-.15+j*.055,y+h/2,z+.171,.035,h,.064,color(['ae7651','8d9d7b','917d69'][j%3]),mat.cloth,.007);
          }
        }
      }
      if(id===3){
        box(buf,x,.236,z,.399,.065,.34,color('567f88'),mat.cloth,.039);
        box(buf,x,.418,z-.135,.393,.353,.058,color('567f88'),mat.cloth,.018);
        for(const a of [-1,1]) for(const b of [-1,1])
          rod(buf,[x+a*.144,.221,z+b*.114],[x+a*.181,.016,z+b*.152],.018,worn);
      }
    });
    for(let i=0;i<3;i++) if(state?.contacts?.[i]?.trust>=3){
      box(buf,1.7,.91+i*.115,1.45,.13,.092,.03,worn,mat.wood);
      box(buf,1.702,.91+i*.115,1.467,.103,.068,.013,color(['8cb6bb','c4ae75','8e927b'][i]));
    }
  }

  function mount(host,{read,onAction, snapshot}={}) {
    if(!host||!read)return null;
    host.innerHTML=`
      <div class="apt-header"><div><small>ONOMICHI / 駅裏の坂道</small><strong>六畳一間、港の見える部屋</strong></div>
        <span class="apt-date"></span></div>
      <div class="apt-stage"><canvas class="apt-canvas" aria-label="六畳一間の3D室内。床をタップして移動。ドラッグで見回す。キーボードは矢印かWASDで移動。" tabindex="0"></canvas>
        <div class="apt-markers" aria-label="部屋の場所"></div>
        <button class="apt-over apt-backview" type="button" hidden>↶ 部屋を見渡す</button>
        <div class="apt-over apt-controls" aria-label="カメラ">
          <button type="button" data-apt="left" aria-label="左に回す">↶</button><button type="button" data-apt="right" aria-label="右に回す">↷</button>
          <button type="button" data-apt="closer" aria-label="近づく">＋</button><button type="button" data-apt="farther" aria-label="離れる">－</button>
          <button type="button" data-apt="reset" aria-label="視点を戻す">◎</button></div>
      </div>
      <div class="apt-actions">
        <div class="apt-note"><strong>部屋を歩く</strong><p aria-live="polite">床をタップで移動。家具の名前を押すと近くまで歩きます。</p></div>
        <div class="apt-items"></div>
      </div>
      <div class="apt-tools" aria-label="部屋の状態">
        <button data-apt="cut" type="button" aria-pressed="true">手前の壁を隠す</button>
        <button data-apt="lamp" type="button" aria-pressed="false">照明</button>
        <button data-apt="window" type="button" aria-pressed="false">窓を開ける</button>
        <button data-apt="places" type="button" aria-expanded="false">場所を選ぶ</button>
      </div>
      <div class="apt-places" hidden></div>
      <p class="apt-fallback" hidden>この環境では3Dを表示できません。下のクイックメニューで、同じ暮らしの行動を選べます。</p>`;
    const $=sel=>host.querySelector(sel);
    const canvas=$('.apt-canvas'),stage=$('.apt-stage'),marks=$('.apt-markers'),note=$('.apt-note'),
      back=$('.apt-backview'),items=$('.apt-items'),places=$('.apt-places');
    const controller = new AbortController(), listen=(el,key,fn,opts={})=>el.addEventListener(key,fn,{signal:controller.signal,...opts});
    let gfx,dead=false,raf=0,observer;
    const useFast=matchMedia('(prefers-reduced-motion: reduce)');
    const scene=()=>read();
    const fallback=()=>{
      dead=true;stop();
      host.dataset.mode='fallback';
      host.querySelectorAll('.apt-stage,.apt-actions,.apt-tools,.apt-places').forEach(n=>{n.hidden=true});
      host.querySelector('.apt-fallback').hidden=false;
      const quick=host.nextElementSibling;
      if(quick?.tagName==='DETAILS')quick.open=true;
      observer?.disconnect();
    };
    function stop(){if(raf)cancelAnimationFrame(raf);raf=0}
    try {gfx=renderer(canvas)} catch(_){ /* Keep the menu usable even if shader/context creation fails. */ }
    if(!gfx){fallback();controller.abort();return null}
    host.dataset.mode='webgl';
    const saved=snapshot||{}, px=saved.x??-.40,pz=saved.z??-.11;
    const state={x:walkable(px,pz)?px:-.38,z:walkable(px,pz)?pz:.07,
      heading:saved.heading??.93,yaw:saved.yaw??.53,pitch:saved.pitch??.90,zoom:saved.zoom??1,
      cut:saved.cut??true,lamp:saved.lamp??null,windowOpen:saved.windowOpen??false,
      picked:spots.find(q=>q.id===saved.picked)||null,view:false,path:[],phase:0};
    let view,w=1,h=1,last=0,lastDraw=-100, nowTime=0,dirty=true,walking=false,visible=true;
    const pressed=new Set(),pointers=new Map();
    const ordered=spots.map(spot=>{
      const b=document.createElement('button');
      b.type='button';b.className='apt-marker';b.dataset.destination=spot.id;
      b.append(document.createElement('span'));b.firstChild.textContent=spot.label;
      b.setAttribute('aria-pressed','false');marks.append(b);
      const c=b.cloneNode(true);c.className='apt-place';places.append(c);
      for(const el of [b,c]) listen(el,'click',()=>choose(spot));
      return {spot,button:b,alternate:c};
    });
    let skyDay=-1,sky=null;
    function readSky(s){
      if(skyDay!==s.day){skyDay=s.day;sky=window.__JUN_PORT?.calendar(s.day)||null;}
      return sky;
    }
    function display(){
      const stateSave=scene();
      const sky=readSky(stateSave);
      const wet=sky?.weatherLabel||sky?.weather;
      const list=['朝','昼','夕方','夜','深夜'];
      $('.apt-date').textContent='DAY '+stateSave.day+'　'+(list[stateSave.rpg.timeSlot]||list[0])+(wet?' ・ '+wet:'');
      const p=state.picked;
      note.firstElementChild.textContent=p?.label||'部屋を歩く';
      note.lastElementChild.textContent=p?(p.description+(state.path.length?'　移動中…':'')):'床をタップで移動。家具の名前を押すと近くまで歩きます。';
      items.replaceChildren();
      for(const {button,alternate,spot} of ordered)
        for(const el of [button,alternate])el.setAttribute('aria-pressed',String(p===spot));
      if(p)for(const [action,label] of p.actions){
        if(action==='balcony'&&state.z< -1.97)continue;
        const b=document.createElement('button');
        b.type='button';b.dataset.aptAction=action;b.textContent=label;b.disabled=!!state.path.length;
        b.addEventListener('click',()=>{
          if(action==='view'){state.view=!state.view;refreshUI();return;}
          if(action==='balcony'){state.windowOpen=true;move({x:.38,z:-2.28},p);refreshUI();return;}
          onAction?.(action);
        },{signal:controller.signal});
        items.append(b);
      }
    }
    function move(to,picked=null) {
      state.path=route(state,to);
      state.picked=picked;
      if(!state.path.length&&picked)state.heading=picked.yaw;
      if(to.z< -1.97 || state.z< -1.97)state.windowOpen=true;
      display();dirty=true;kick();
    }
    function choose(p){
      if(state.view){state.view=false;refreshUI()}
      move(p,p);
    }
    function refreshUI(){
      $('.apt-tools [data-apt="cut"]').setAttribute('aria-pressed',String(state.cut));
      $('.apt-tools [data-apt="lamp"]').setAttribute('aria-pressed',String(state.lamp??scene().rpg.timeSlot>2));
      const open=$('.apt-tools [data-apt="window"]');
      open.textContent=state.windowOpen?'窓を閉める':'窓を開ける';open.setAttribute('aria-pressed',String(state.windowOpen));
      back.hidden=!state.view;
      const focus=state.view&&marks.contains(document.activeElement);
      marks.hidden=state.view;
      if(focus)back.focus({preventScroll:true});
      dirty=true;kick();
    }
    listen(host,'click',(e)=>{
      const id=e.target.closest('[data-apt]')?.dataset.apt;
      if(!id)return;
      if(id==='left'||id==='right')state.yaw+=(id==='left'?-.47:.47);
      if(id==='closer'||id==='farther')state.zoom=clamp(state.zoom*(id==='closer'?.86:1.16),.62,1.77);
      if(id==='reset'){
        Object.assign(state,{yaw:.53,pitch:.90,zoom:1,view:false});
      }
      if(id==='cut')state.cut=!state.cut;
      if(id==='lamp')state.lamp=!(state.lamp??scene().rpg.timeSlot>2);
      if(id==='window')state.windowOpen=!state.windowOpen;
      if(id==='places'){places.hidden=!places.hidden;e.target.closest('button').setAttribute('aria-expanded',String(!places.hidden));}
      refreshUI();
    });
    listen(back,'click',()=>{state.view=false;refreshUI();canvas.focus({preventScroll:true})});
    listen(canvas,'webglcontextlost',e=>{e.preventDefault();fallback()});
    const chooseGround=(x,y)=>{
      if(!view||state.view)return;
      const nx=(x/w*2-1)*view.aspect/view.f,ny=(1-y/h*2)/view.f;
      const d=view.back.map((v,i)=>view.right[i]*nx+view.up[i]*ny-v);
      const near=-view.eye[1]/d[1];
      if(near>0){
        const p={x:view.eye[0]+near*d[0],z:view.eye[2]+near*d[2]};
        if(walkable(p.x,p.z))move(p);
      }
    };
    listen(canvas,'pointerdown',(e)=>{
      if(e.button>0)return;
      canvas.focus({preventScroll:true});
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,drag:false});
    });
    listen(canvas,'pointermove',(e)=>{
      const p=pointers.get(e.pointerId);if(!p)return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;
      const other=[...pointers.values()].find(o=>o!==p);
      if(other){
        const old=hypot(p.x-other.x,p.y-other.y),cur=hypot(e.clientX-other.x,e.clientY-other.y);
        if(old>0&&cur>0)state.zoom=clamp(state.zoom*old/cur,.62,1.77);
        p.drag=other.drag=true;
      } else if(p.drag||hypot(e.clientX-p.ox,e.clientY-p.oy)>6) {
        if(!state.view) {
          state.yaw-=dx*.008;state.pitch=clamp(state.pitch+dy*.006,.29,1.24);
        }
        p.drag=true;
      }
      p.x=e.clientX;p.y=e.clientY;dirty=true;kick();
    });
    listen(canvas,'pointerup',(e)=>{
      const p=pointers.get(e.pointerId);pointers.delete(e.pointerId);
      if(!p||p.drag)return;
      const r=canvas.getBoundingClientRect();
      chooseGround(e.clientX-r.left,e.clientY-r.top);
    });
    listen(canvas,'pointercancel',(e)=>pointers.delete(e.pointerId));
    listen(canvas,'wheel',(e)=>{
      e.preventDefault();state.zoom=clamp(state.zoom*Math.exp(clamp(e.deltaY,-100,100)*.003),.62,1.77);dirty=true;kick();
    },{passive:false});
    const dirs=new Map([['ArrowUp',[0,-1]],['ArrowDown',[0,1]],['ArrowLeft',[-1,0]],['ArrowRight',[1,0]],
      ['w',[0,-1]],['s',[0,1]],['a',[-1,0]],['d',[1,0]]]);
    listen(canvas,'keydown',e=>{
      if(e.key==='Enter'){
        e.preventDefault();
        if(state.view){state.view=false; refreshUI();return}
        const p=spots.reduce((a,b)=>!a||hypot(state.x-a.x,state.z-a.z)>hypot(state.x-b.x,state.z-b.z)?b:a,null);
        choose(p);items.querySelector(':enabled')?.focus();
      }
      const k=e.key.length===1?e.key.toLowerCase():e.key;
      if(!dirs.has(k))return;
      e.preventDefault();
      if(!pressed.size){state.path=[];state.picked=null;display()}
      pressed.add(k);dirty=true;kick();
    });
    listen(canvas,'keyup',e=>pressed.delete(e.key.length===1?e.key.toLowerCase():e.key));
    listen(canvas,'blur',()=>pressed.clear());
    function resize(){
      w=max(1,canvas.clientWidth);h=max(1,canvas.clientHeight);
      const dpr=min(1.6,window.devicePixelRatio||1,1200/w,900/h);
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);dirty=true;kick();
    }
    function advance(dt){
      const scale=1.30; walking=false;
      if(pressed.size){
        const d=[0,0];
        for(const k of pressed){const v=dirs.get(k);d[0]+=v[0];d[1]+=v[1]}
        const s=scale*dt/(hypot(...d)||1);
        const dx=(d[0]*cos(state.yaw)+d[1]*sin(state.yaw))*s,dz=(d[1]*cos(state.yaw)-d[0]*sin(state.yaw))*s;
        if(walkable(state.x+dx,state.z)){state.x+=dx;walking=walking||abs(dx)>0}
        if(walkable(state.x,state.z+dz)){state.z+=dz;walking=walking||abs(dz)>0}
        if(walking)state.heading=atan2(dx,dz);
      } else if(state.path.length) {
        const next=state.path[0], dx=next.x-state.x,dz=next.z-state.z,d=hypot(dx,dz);
        if(d<=scale*dt+.01){
          state.x=next.x;state.z=next.z;state.path.shift();
          if(!state.path.length){state.heading=state.picked?.yaw??state.heading;display()}
        } else {
          state.x+=dx*scale*dt/d;state.z+=dz*scale*dt/d;state.heading=atan2(dx,dz);
        }
        walking=true;
      }
      if(walking)state.phase=(state.phase+dt*1.1)%1000;
      return walking;
    }
    function draw(t){
      const s=scene(),slot=s.rpg.timeSlot,sky=readSky(s),rain=sky?.weather==='雨',lamp=state.lamp??slot>2;
      const wx=window.__JUN_CORE?.mode==='free'?sky?.weatherKey:null;
      const chill=useFast.matches || s.settings?.flashLevel==='mild';
      const aspect=w/h;
      const focus=[-.08,.56,.72], yaw=state.yaw, pitch=state.pitch;
      let dist=8.9+1.47*max(0,1/aspect-1);
      if(!state.view&&state.zoom===1){
        // Fit the cutaway on narrow screens, allowing fingertips the space
        // to reach even the frontmost marker without panning.
        const envelope=[[-1.99,0,3.86],[1.96,0,3.86],[-1.92,2.30,-1.90],[1.92,2.30,-1.90]];
        for(let j=0;j<4;j++){
          const trial=camera(focus,yaw,pitch,dist,aspect);
          if(envelope.every(p=>{
            const point=project(trial.vp,...p,w,h);
            return point&&point[0]>16&&point[0]<w-16&&point[1]>12&&point[1]<h-19;
          }))break;
          dist*=1.058;
        }
      }
      view=state.view?camera([-.53,.25,-6.8],.04,.138,5.69*clamp(state.zoom,.95,1.10),aspect,.69):
        camera(focus,yaw,pitch,dist*state.zoom,aspect);
      const buff=[];
      const time=chill?0:t;
      // Ferry passes under the balcony without touching the save or the RNG.
      const fx=3.6*sin(time*.12)-.75, fz=-6.94;
      box(buff,fx,-.628,fz,.97,.17,.25,color('435461'),0,.095);
      box(buff,fx,-.487,fz,.59,.145,.26,color('e2d5b6'),.04,.053);
      box(buff,fx-.042,-.407,fz,.48,.031,.286,color('859586'),.05,.055);
      for(let j=0;j<4;j++)box(buff,fx-.211+j*.119,-.473,fz+.134,.069,.056,.008,color('355560'),slot>2?.47:0,.006);
      for(let j=0;j<10;j++) {
        const x=fx-.43-j*.081,z=fz+sin(j*.83)*.16;
        box(buff,x,-.668,z,.117,.012,.014,color('a8c1b5'),.21);
      }
      const drops=wx==='drizzle'?10:wx==='thunder'?36:28;
      if(rain)for(let j=0;j<drops;j++){
        const x= -1.15+(j*43%233)/100,y=.33+((j*.431-time*(wx==='drizzle'?.39:.68)+2500)%1.65);
        rod(buff,[x,y,-2.036],[x-.026,y-.101,-2.036],.0025,color('9ebcbd'),3,.28);
      }
      furniture(buff,s,lamp);
      if(!state.view) {
        const {x,z,heading}=state;
        const bedPose=!walking&&state.picked?.id==='bed'&&window.__JUN_WALKER?.drawPosed;
        const shadY=z>3.34?-.083:.017;
        if(!bedPose)lathe(buff,x,shadY,z,[[.24,.002],[.18,.004],[0,.004]],color('4b4b3a'),0,18);
        const walker=window.__JUN_WALKER;
        const avatar=[];
        if(bedPose)
          walker.drawPosed(avatar,s.avatar,{x:-1.23,y:.337,z:-.67,yaw:0,scale:.85,time,action:'rest'});
        else if(!walking&&state.picked?.id==='table'&&walker?.drawPosed&&abs(state.z-.955)<.16)
          walker.drawPosed(avatar,s.avatar,{x,z,yaw:heading,scale:.86,time,action:'sit'});
        else if(walker?.drawPosed)
          walker.drawPosed(avatar,s.avatar,{x,z,y:z>3.34?-.075:.009,yaw:heading,scale:.87,time:walking?state.phase:time,action:walking?'walk':'idle'});
        else {
          const old=state.oldAvatar || (state.oldAvatar={});
          Object.assign(old,{junX:x,junZ:z,heading,time,walkPhase:state.phase,walking});
          walker?.draw(avatar,old,'title');
          for(let i=0;i<avatar.length;i+=10) {
            avatar[i]=x+.87*(avatar[i]-x);avatar[i+1]=avatar[i+1]*.87+(z>3.34?-.075:.009);
            avatar[i+2]=z+.87*(avatar[i+2]-z);
          }
        }
        if(!avatar.length){
          box(avatar,x,.71,z,.33,.61,.25,color('517671'),0,.068);
          lathe(avatar,x,1.13,z,[[0,-.11],[.12,-.082],[.148,0],[.119,.093],[0,.133]],color('ca9670'));
        }
        for(let i=0;i<avatar.length;i++)buff.push(avatar[i]);
      }
      gfx.frame(view,{slot,rain,lamp,cut:state.cut,view:state.view,windowOpen:state.windowOpen,time},buff);
      if(!state.view)for(const {spot,button} of ordered){
        const p=project(view.vp,spot.ox,spot.oy,spot.oz,w,h);
        const on=p&&p[0]>22&&p[1]>16&&p[0]<w-22&&p[1]<h-16;
        button.classList.toggle('apt-off',!on);
        if(on)button.style.transform='translate('+p[0].toFixed(1)+'px,'+p[1].toFixed(1)+'px) translate(-50%,-50%)';
      }
    }
    function loop(mark){
      raf=0;
      if(dead||!visible||!host.isConnected||document.hidden)return;
      if(mark-lastDraw<33&&!dirty){kick();return}
      const dt=last?min(.05,(mark-last)/1000):0;last=mark;
      nowTime+=dt;
      const moved=advance(dt);
      if(moved||dirty||(!useFast.matches&&scene().settings?.flashLevel!=='mild')) {
        draw(nowTime);lastDraw=mark;dirty=false;
      }
      if(moved||pressed.size||state.path.length||(!useFast.matches&&scene().settings?.flashLevel!=='mild'))kick();
    }
    function kick(){if(!raf&&visible&&!dead&&!document.hidden)raf=requestAnimationFrame(loop)}
    listen(document,'visibilitychange',()=>{last=0;dirty=true;kick()});
    listen(useFast,'change',()=>{dirty=true;kick()});
    if(typeof ResizeObserver==='function'){observer=new ResizeObserver(resize);observer.observe(canvas)}
    listen(window,'resize',resize);
    let visibility;
    if(typeof IntersectionObserver==='function') {
      visibility=new IntersectionObserver(([entry])=>{
        visible=entry.isIntersecting;
        if(visible){last=0;dirty=true;kick()}else stop();
      });
      visibility.observe(canvas);
    }
    display();refreshUI();resize();
    return {
      snapshot:()=>({x:state.x,z:state.z,heading:state.heading,yaw:state.yaw,pitch:state.pitch,zoom:state.zoom,
        cut:state.cut,lamp:state.lamp,windowOpen:state.windowOpen,picked:state.picked?.id}),
      dispose(){
        dead=true;stop();observer?.disconnect();visibility?.disconnect();controller.abort();
        gfx.dispose();
      }
    };
  }
  window.__JUN_APARTMENT={mount};
})();
