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
  // Small, static cloth grid. The existing cloth material is unchanged;
  // interpolated normals supply the softness without bevel geometry or textures.
  function clothSurface(buf,xs,zs,sample,tint) {
    const points=zs.map(z=>xs.map(x=>[x,sample(x,z),z]));
    const rows=points.length, cols=xs.length;
    const verts=points.map((row,j)=>row.map((p,i)=>{
      const l=row[max(0,i-1)],r=row[min(cols-1,i+1)];
      const a=points[max(0,j-1)][i],b=points[min(rows-1,j+1)][i];
      const n=norm([(l[1]-r[1])/(r[0]-l[0]),1,(a[1]-b[1])/(b[2]-a[2])]);
      return [...p,...n,...tint(...p),mat.cloth];
    }));
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
      const a=verts[j][i],b=verts[j+1][i],c=verts[j+1][i+1],d=verts[j][i+1];
      buf.push(...a,...b,...c,...a,...c,...d);
    }
  }

  const fabricFade=t=>{const u=clamp(t,0,1);return u*u*(3-2*u)};
  function duvetHeight(x,z){
    const flattens=fabricFade((.469-abs(x+1.23))/.125)*
      fabricFade((z+1.182)/.060)*fabricFade((.279-z)/.089);
    // Keep the head/shoulder section low, clear of the established resting pose.
    const body=fabricFade((z+.88)/.46),crease=cos((x+1.17)*18+z*2.9);
    return .307+flattens*(.015+body*(.039+.008*crease));
  }
  function pillowHeight(x,z){
    const u=(x+1.22)/.32,v=(z+1.329)/.1315;
    const crown=fabricFade((1-abs(u))/.42)*fabricFade((1-abs(v))/.64);
    const compression=.028*fabricFade((.55-abs(u))/.55)*fabricFade((.8-abs(v))/.8);
    return .311+crown*(.093-compression);
  }
  function tailoredBedding(buf){
    const duvet=color('688f83'), pillow=color('e9dabb');
    const grain=(base,n)=>base.map(v=>v*n);
    // 80 triangles, replacing the 36 patch triangles plus the 32-triangle hem.
    clothSurface(buf,[-1.699,-1.666,-1.563,-1.406,-1.23,-1.057,-.91,-.797,-.761],
      [-1.182,-1.145,-.863,-.431,.133,.279],duvetHeight,
      (x,y,z)=>grain(duvet,.94+.052*cos((x+1.23)*18+z*2.9)+.029*fabricFade((y-.307)/.054)));
    // 48 triangles replace both original 32-triangle boxes. The low centre
    // and raised shoulders are structural, not a painted dark stripe.
    clothSurface(buf,[-1.54,-1.50,-1.36,-1.22,-1.08,-.941,-.9],
      [-1.4605,-1.426,-1.329,-1.232,-1.1975],pillowHeight,
      (x,y)=>grain(pillow,.92+.085*fabricFade((y-.311)/.081)));
  }

  function useSoftBedding(mode,property,preview) {
    return mode==='free'&&!preview&&(!property||property.id==='original');
  }

  function build(softBedding=false) {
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
    // The wooden frame and mattress keep their existing floor anchors.
    bed(-1.23,.11,-.66,.99,.21,1.93,worn,mat.wood,.045);
    bed(-1.23,.253,-.66,.94,.122,1.9,linen,mat.cloth,.095);
    if(softBedding)tailoredBedding(fixed);
    else {
      for(let j=0;j<18;j++) {
        const p=(i,end)=>[-1.685+i*.05+(end?.017*cos(i):0),.335+.016*sin(i*.72)+(end?-.017:0),end?.237:-1.16-.045*sin(i*.92)];
        quad(fixed,p(j,0),p(j,1),p(j+1,1),p(j+1,0),
          color(j%6===0?'8ba49b':'658980'),mat.cloth);
      }
      b(-1.23,.297,.25,.91,.078,.052,color('668a7e'),mat.cloth,.013);
      b(-1.22,.348,-1.329,.64,.114,.263,color('ebddba'),mat.cloth,.088);
      b(-1.22,.409,-1.327,.43,.015,.18,linen,mat.cloth,.058);
    }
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


  // The original six-mat apartment remains untouched. Other layouts use
  // the property registry's coordinates (one unit is one metre), not a
  // scaled copy of the original.
  const designs={
    'harbor-studio':{caption:'渡船桟橋の前 / 駅近の1R',name:'渡船場のワンルーム',floor:'ac8969',trim:'473b36',wall:'d8cfbc',accent:'5c7c88',linen:'d1cbbd',view:'terminal',style:'oak',story:'汽笛を聞きながら、窓際の机で朝を迎えられる。'},
    'market-flat':{caption:'本通り / 商店街の1DK',name:'商店街の1DK',floor:'9e7460',trim:'6a4b42',wall:'e4c8ac',accent:'995b46',linen:'d4b49e',view:'market',style:'tile',story:'下には商店街。琥珀色の灯りと、台所の深いタイル。'},
    'hill-duplex':{caption:'坂の中腹 / メゾネット',name:'坂の中腹のメゾネット',floor:'ab8059',trim:'5d4544',wall:'d4c0a4',accent:'5f6977',linen:'b5bdae',view:'slope',style:'plank',story:'吹き抜けの梁と、遠く海へ下る坂の屋根。'},
    'cedar-townhouse':{caption:'細い石畳の路地 / 杉町家',name:'路地の杉町家',floor:'a3a475',trim:'654a38',wall:'bdad87',accent:'596558',linen:'b9ae81',view:'yard',style:'tatami',story:'杉の格子と畳の間。窓の向こうに小さな坪庭。'},
    'channel-condo':{caption:'尾道水道沿い / ラウンジ',name:'水道沿いの分譲',floor:'b6aa94',trim:'514f4d',wall:'d9d4c5',accent:'788c89',linen:'d6cec1',view:'panorama',style:'marble',story:'大きな一枚窓から水道を望む。石と布の落ち着いた部屋。'},
    'island-house':{caption:'向島 / 小庭の家',name:'向島の小庭の家',floor:'a48464',trim:'654b3c',wall:'ded0ac',accent:'657c61',linen:'d3b895',view:'garden',style:'plank',story:'広い土間と木の軒先。庭の葉越しに尾道の灯が見える。'}
  };
  const isRect=r=>Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&r[0]<r[2]&&r[1]<r[3];
  function roomInfo(property){
    const kind=Object.hasOwn(designs,property?.id)?designs[property.id]:null;
    if(!kind)return null;
    const layout=property.layout||{};
    const [x0,z0,x1,z1]=isRect(layout.bounds)?layout.bounds:[-1.56,-2.31,1.56,2.88];
    const w=x1-x0,d=z1-z0,cx=(x0+x1)*.5,cz=(z0+z1)*.5;
    const fx=(a,b,c,e)=>[x0+w*a,z0+d*b,x0+w*c,z0+d*e];
    const seed={bed:fx(.024,.11,.315,.42),shelf:fx(.028,.45,.191,.58),kitchen:fx(.78,.60,.991,.81),
      bath:fx(.025,.77,.316,.968),table:fx(.52,.37,.72,.512)};
    const fixtures=Object.fromEntries(Object.entries(seed).map(([id,r])=>[id,isRect(layout.fixtures?.[id])?layout.fixtures[id]:r]));
    const blocked=Array.isArray(layout.walkBlocked)?layout.walkBlocked.filter(isRect):Object.values(fixtures);
    const entry=isRect(layout.entry)?layout.entry:fx(.374,.893,.629,.996),ex=(entry[0]+entry[2])/2;
    const spawn=layout.spawn&&Number.isFinite(layout.spawn.x)&&Number.isFinite(layout.spawn.z)?layout.spawn:{x:ex,z:z1-.67};
    const high=property.id==='hill-duplex'?2.85:property.id==='channel-condo'?2.62:2.37;
    const kindView=kind.view, ww=w*(kindView==='panorama'?.89:kindView==='garden'?.78:kind.style==='tatami'?.77:.66);
    const middle=cx+(kindView==='market'?w*.11:0);
    return {kind,property,blocked,fixtures,entry,spawn,ex,x0,x1,z0,z1,w,d,cx,cz,high,ww,middle,
      floor:color(kind.floor),trim:color(kind.trim),wall:color(kind.wall),accent:color(kind.accent),linen:color(kind.linen)};
  }
  const dec=(a,k)=>a.map(v=>clamp(v*k,0,1));
  function newFurniture(buf,r,layout,shape,variant=0,finish,shell,tag='',rotation=0){
    const [a,b,c,d]=r, x=(a+c)*.5,z=(b+d)*.5,w=c-a,dep=d-b;
    if(!(w>.05&&dep>.05))return;
    const baseY=Number.isFinite(layout?.baseY)?layout.baseY:0;
    const surface=finish||wood, body=shell||worn;
    const proposal=layout?.maxH;
    const height=h=>Number.isFinite(proposal)?min(proposal,h):h;
    const stop=buf.length;
    const B=(px,y,pz,sw,h,sd,col,matType=0,bev=.014)=>box(buf,x+px,baseY+y,z+pz,sw,h,sd,col,matType,bev);
    const tube=(a,b,s,col,e=0)=>rod(buf,offset(a,x,baseY,z),offset(b,x,baseY,z),s,col,7,e);
    const bottom=(h, leg=.055,col=body)=>{
      for(const f of [-1,1])for(const s of [-1,1])B(f*w*.391,h*.51,s*dep*.36,leg,h,leg,col,mat.wood,.008);
    };
    if(shape==='bed'){
      const ht=variant===0?.19:variant===2?.471:variant===3?.39:.43;
      B(0,ht*.35,0,w*.979,ht*.70,dep*.985,body,variant===0?mat.cloth:mat.wood,.023);
      B(0,ht*.84,0,w*.953,ht*.34,dep*.94,color('d9d1bd'),mat.cloth,.039);
      for(const s of variant===4?[-.23,.23]:[0])
        B(w*s,ht*1.12,-dep*.315,w*(variant===4?.34:.66),.082,dep*.211,color('ede5d2'),mat.cloth,.027);
      B(0,ht*1.02,dep*.11,w*.983,.067,dep*.643,surface,mat.cloth,.03);
      B(0,ht*.915,dep*.411,w*.987,.12,dep*.12,dec(surface,.86),mat.cloth,.023);
      for(let i=0;i<5;i++)B(-w*.407+i*w*.20,ht*1.077,dep*.18,.008,.002,dep*.43,dec(surface,.91),mat.cloth,.001);
      if(variant!==0)B(0,ht*.73,-dep*.451,w*.98,ht*.62,.046,body,mat.wood,.015);
      if(variant===2)for(const p of [-1,1])B(p*w*.263,.147,dep*.499,w*.418,.157,.018,dec(body,1.23),mat.wood,.006);
    }else if(shape==='table'||shape==='desk'){
      const h=height(shape==='desk'?.727:variant===0?.42:variant===4?.795:.703);
      bottom(h-.068,Math.min(w,dep)*.084);
      B(0,h-.051,0,w*.922,.093,dep*.845,body,mat.wood,.014);
      B(0,h,0,w,.065,dep,surface,variant===4?mat.plaster:mat.wood,.032);
      if(shape==='desk'){
        B(-w*.23,h+.04,-dep*.29,w*.33,.011,dep*.26,color('cbc2aa'),mat.cloth,.008);
        if(variant>=2){
          B(w*.25,h-.156,0,w*.33,.213,dep*.87,body,mat.wood);
          B(w*.24,h-.114,dep*.433,w*.13,.021,.027,alloy);
        }
      } else if(tag==='fitted'){
        bowl(buf,x+w*.18,baseY+h+.037,z,.071,color('ba906d'));
        B(-w*.21,h+.043,-dep*.11,w*.25,.019,dep*.234,color('62716e'),mat.cloth,.009);
      }
    }else if(shape==='sofa'||shape==='chair'){
      const low=height(shape==='chair'?.421:.385), wide=shape==='sofa';
      bottom(.165,.042);
      B(0,.29,0,w,.259,dep,dec(surface,.76),mat.cloth,.048);
      for(const i of wide?[-.23,.23]:[0]){
        B(i*w,low,dep*.061,w*(wide?.436:.91),.126,dep*.742,surface,mat.cloth,.044);
        B(i*w,low+.216,-dep*.388,w*(wide?.435:.93),.333,dep*.209,dec(surface,1.13),mat.cloth,.051);
      }
      if(wide)for(const s of [-1,1])B(s*w*.443,low+.119,.006,w*.127,.222,dep*.887,surface,mat.cloth,.048);
      if(variant>0)B(w*.14,low+.14,-dep*.124,w*.207,.13,dep*.295,dec(body,1.27),mat.cloth,.037);
    }else if(shape==='shelf'||shape==='chest'){
      const h=height(shape==='chest'?.72:variant===0?1.26:1.47), step=h/(variant%2?3:4);
      B(0,h*.516,-dep*.466,w*.951,h*.935,.037,body,mat.wood);
      for(const s of [-1,1])B(s*w*.463,h*.54,0,w*.075,h*.93,dep*.97,surface,mat.wood);
      for(let y=.067; y<h; y+=step){
        B(0,y,0,w,.044,dep,surface,mat.wood);
        if(shape==='chest'){
          B(0,y+step*.41,dep*.463,w*.838,step*.70,.03,dec(surface,1.12),mat.wood);
          B(0,y+step*.45,dep*.497,w*.18,.024,.035,alloy,0,.008);
        }else if(y+step<h){
          for(let i=0;i<6;i++){
            const hh=step*(.58+.137*sin(i*12.2+y*7));
            B(-w*.34+i*w*.108,y+.025+hh*.5,-dep*.12,w*.091,hh,dep*.39,
              color(['a86c56','81908c','cec49b','687363','b59874','988d82'][i]),mat.cloth,.004);
          }
        }
      }
      B(0,h,0,w*1.01,.049,dep,body,mat.wood,.014);
    }else if(shape==='plant'){
      pot(buf,x,baseY+.02,z,surface);
      if(variant>=2)pot(buf,x+w*.21,baseY+.02,z+dep*.22,body);
    }else if(shape==='lamp'){
      const h=height(variant>=2?1.23:.68);
      lathe(buf,x,baseY,z,[[0,.015],[w*.38,.02],[w*.38,.044],[.023,.057],[.018,h*.848]],alloy,0,9);
      lathe(buf,x,baseY+h*.67,z,[[w*.46,0],[w*.395,.112],[w*.234,h*.327],[w*.209,h*.34],[0,h*.34]],surface,0,10);
      lathe(buf,x,baseY+h*.673,z,[[w*.40,0],[.024,.023],[0,.023]],color('f8ce96'),.46,10);
    }else if(shape==='mat'){
      B(0,.013,0,w,.024,dep,surface,mat.cloth,.019);
      for(const s of [-1,1])B(s*w*.472,.026,0,.021,.008,dep*.968,body,mat.cloth,.002);
    }else if(shape==='appliance'){
      const h=height([1.19,.501,.36,.865,.301][variant]||.78);
      B(0,h*.51,0,w,h,dep,variant===1?color('354951'):surface,0,.032);
      if(variant===1){
        B(0,h*.57,dep*.484,w*.888,h*.82,.018,color('202d36'),0,.01);
        B(-w*.186,h*.79,dep*.50,w*.37,.028,.01,color('7399a0'),.14);
      }else{
        const tint=dec(surface,1.22);
        if(variant===0){
          B(0,h*.39,dep*.50,w*.903,h*.70,.025,tint,0,.017);
          B(0,h*.882,dep*.50,w*.903,h*.209,.026,tint,0,.014);
          B(w*.321,h*.592,dep*.538,.035,h*.15,.027,alloy,0,.01);
        }else if(variant===3){
          lathe(buf,x,baseY+h*.54,z+dep*.48,[[w*.28,0],[w*.31,.017],[0,.017]],color('798e89'),0,13);
          B(0,h*.812,dep*.517,w*.66,.052,.031,dec(body,1.37),0,.008);
        }else B(0,h*.55,dep*.508,w*.77,h*.64,.028,color('3b514f'),0,.012);
      }
    }
    if(rotation){
      // Meshes rotate about the furniture footprint; collision uses the
      // same 90 degree orientation as placement and movement.
      const ang=-rotation*PI/2,C=cos(ang),S=sin(ang);
      for(let i=stop;i<buf.length;i+=10){
        const dx=buf[i]-x,dz=buf[i+2]-z,nx=buf[i+3],nz=buf[i+5];
        buf[i]=x+dx*C+dz*S;buf[i+2]=z+dz*C-dx*S;
        buf[i+3]=nx*C+nz*S;buf[i+5]=nz*C-nx*S;
      }
    }
  }

  function builtKitchen(buf,r,home){
    const [a,b,c,d]=r,x=(a+c)*.5,z=(b+d)*.5,w=c-a,deep=d-b, front=a+.013,col=home.trim;
    box(buf,x,.36,z,w,.696,deep,col,mat.wood,.028);
    box(buf,x,.714,z,w+.025,.059,deep+.028,color(home.kind.style==='marble'?'d2cbbe':'a9a694'),mat.plaster,.026);
    for(let i=0;i<3;i++){
      const t=b+deep*(.16+i*.343);
      box(buf,front,.373,t,.031,.546,deep*.301,dec(col,1.30),mat.wood,.012);
      box(buf,front-.020,.575,t,.029,.024,deep*.147,alloy,0,.004);
      box(buf,c-.028,.908,t,.031,.18,deep*.323,home.kind.style==='tile'?color('bf846d'):color('b9bcaa'),mat.plaster,.004);
    }
    box(buf,x,.749,z-deep*.233,w*.725,.025,deep*.275,alloy,0,.034);
    box(buf,x,.766,z-deep*.228,w*.58,.012,deep*.210,color('626d6a'),0,.03);
    rod(buf,[x+w*.28,.768,z-deep*.224],[x+w*.28,.918,z-deep*.224],.014,alloy,8);
    rod(buf,[x+w*.28,.917,z-deep*.224],[x+.022,.917,z-deep*.224],.013,alloy,8);
    box(buf,x,.751,z+deep*.225,w*.64,.018,deep*.257,color('343838'),0,.023);
    for(const t of [-1,1])lathe(buf,x,.768,z+deep*(.224+.057*t),[[.054,0],[.053,.014],[.03,.014],[.03,.007]],alloy,0,10);
    if(deep>.68){
      bowl(buf,x+w*.181,.751,z+deep*.461,.044,home.accent);
      bowl(buf,x-w*.11,.752,z+deep*.451,.053,color('d4ac85'));
    }
  }
  function builtBath(buf,r,home){
    const [a,b,c,d]=r,x=(a+c)/2,z=(b+d)/2,w=c-a,dep=d-b;
    box(buf,x,-.013,z,w,.029,dep,color('a5a9a2'),mat.plaster);
    for(let ix=0;ix<5;ix++)for(let iz=0;iz<7;iz++)
      box(buf,a+(ix+.5)*w/5,.006,b+(iz+.5)*dep/7,w/5-.013,.008,dep/7-.012,
        color((ix+iz)%4?'adb1a7':'8f9d98'),mat.plaster);
    box(buf,x,.254,z+dep*.095,w*.87,.477,dep*.65,color('c8cbc4'),0,.05);
    box(buf,x,.496,z+dep*.095,w*.77,.025,dep*.545,color('526f76'),0,.06);
    box(buf,x,.505,z+dep*.096,w*.61,.013,dep*.404,color('8ea6a5'),mat.water,.055);
    box(buf,a+.030,1.05,z,.041,.489,dep*.548,color('465756'),0,.006);
    box(buf,a+.057,1.052,z,.018,.445,dep*.494,color('b1c1b5'),.16,.005);
    for(let j=0;j<3;j++)box(buf,a+.071,1.22-j*.123,z-dep*.214,.012,.006,dep*.367,color('deebe5'),.23);
    rod(buf,[a+.082,.67,d-.129],[a+.082,1.49,d-.129],.013,alloy);
  }
  function viewMesh(out,night,home){
    const {kind, z0,z1,cx,w,accent,trim}=home;
    const ground=color(kind.view==='terminal'?'8d9793':kind.view==='market'?'a98b78':
      kind.view==='yard'||kind.view==='garden'?'727d61':'788680');
    box(out,cx,1.82,z0-22,45,15,.13,color('a0bbb6'),-6);
    const B=(x,y,z,a,b,c,col,e=0,r=0)=>box(out,x,y,z,a,b,c,col,e,r);
    const terrain=kind.view==='garden'||kind.view==='yard'?color('72775d'):color('78837e');
    const apron=z1-z0+5.1;
    B(cx,-.388,z0+apron*.50,w+21,.317,apron,terrain,mat.plaster,.019);
    B(home.ex,-.200,z1+1.42,1.67,.065,2.76,dec(terrain,1.12),mat.plaster,.029);
    for(let i=0;i<6;i++)B(home.ex,-.163,z1+.243+i*.396,1.57,.019,.388,dec(terrain,.97+i%3*.044),mat.plaster,.012);
    const waterway=kind.view==='terminal'||kind.view==='panorama'||kind.view==='garden';
    if(waterway){
      const seaY=kind.view==='panorama'?-.87:-.44;
      B(cx,seaY-.06,z0-5.98,37,.12,11.04,color('4f7980'),mat.water);
      for(let i=0;i<14;i++){
        const x=cx-14+i*2.12, h=.30+.3*abs(sin(i*.62));
        const c=color(['65817e','717f78','738981','779298'][i%4]);
        B(x,seaY+h*.2-.03,z0-13.0,2.1,h,3.2,c);
        B(x+sin(i*.63)*.19,seaY+h*.75,z0-12.47,1.49,.489,.96,dec(c,1.095),mat.plaster,.042);
        B(x+.087,seaY+h*.75+.246,z0-12.43,1.65,.069,1.11,dec(c,.65),mat.wood,.021);
        if(i%2===0)box(night,x+.31,seaY+h*.72,z0-11.996,.084,.104,.021,color('e8bc7d'),.65);
      }
      for(let pass=0;pass<3;pass++){
        const col=color(['5a7a73','6c8583','7d9694'][pass]);
        let last=null;
        for(let i=-15;i<=15;i++){
          const x=cx+i*1.4,z=z0-13.1-pass*2.35;
          const h=seaY+.387+pass*.479+(1.3+pass*.24)*(.55+.45*sin(i*.36+.7*pass))+
            .48*sin(i*.81+pass);
          const now=[x,h,z];
          if(last)quad(out,[last[0],seaY-.31,last[2]],[x,seaY-.31,z],now,last,col);
          last=now;
        }
      }
      if(kind.view==='terminal'){
        const zz=z0-2.71;
        B(cx,.04,zz,18,.219,1.13,color('6c7975'),mat.plaster,.012);
        for(const x of [cx-2.9,cx+2.73]){
          B(x,.536,zz-.2,.058,1.02,.071,trim);
          B(x,1.063,zz-.2,2.04,.084,.871,accent,0,.022);
          B(x,.383,zz+.03,1.73,.052,.235,wood,mat.wood);
          B(x,1.003,zz+.18,1.73,.018,.021,color('d5cfaa'),.26);
        }
        B(cx+.34,-.093,zz-.85,2.31,.097,.899,worn,mat.wood,.021);
        for(let i=0;i<6;i++)B(cx+.34,-.038,zz-.43-i*.142,2.29,.019,.133,wood,mat.wood);
      }else if(kind.view==='panorama'){
        B(cx,-.09,z0-.69,w+.17,.237,1.11,ground,mat.plaster,.018);
        for(let i=0;i<9;i++)B(cx-w*.45+i*w*.112,.44,z0-1.208,.028,.92,.041,alloy,0,.004);
        B(cx,.89,z0-1.213,w+.12,.057,.051,color('ced3c5'),0,.011);
      }
    }
    if(kind.view==='market'||kind.view==='slope'){
      B(cx,-.305,z0-3.32,25,.209,5.71,ground,mat.plaster);
      for(let i=0;i<12;i++){
        const x=cx-9.5+i*1.69,z=z0-4.0-abs(sin(i*1.67))*.95;
        const rise=kind.view==='slope'?(-i+5)*.159:0;
        const ht=1.69+(i%3)*.29;
        const wall=color(['938d7a','b19678','a28578','928d83'][i%4]);
        B(x,rise+ht*.43,z,1.41,ht,1.34,wall,mat.plaster);
        for(const side of [-1,1])
          B(x,rise+ht*.925,z+side*.34,1.48,.123,.726,color(['555c62','7f6153','5b6162'][i%3]),mat.wood,.013);
        for(const f of [-1,1]){
          B(x+f*.29,rise+ht*.57,z+.681,.271,.433,.025,color('425c5c'),0,.012);
          B(x+f*.29,rise+ht*.503,z+.703,.271,.025,.049,trim);
          box(night,x+f*.29,rise+ht*.582,z+.698,.218,.315,.023,color(i%3?'d29b5e':'abc1ae'),.465,.008);
        }
        if(kind.view==='market'){
          B(x,rise+ht*.25,z+.75,1.49,.078,.422,color(['a05a4f','6d786b','c19f67','897365'][i%4]),mat.cloth,.021);
          B(x,rise+ht*.205,z+.955,1.47,.059,.028,dec(wall,.89),mat.cloth);
        }
      }
      if(kind.view==='slope'){
        for(let i=0;i<12;i++)B(cx-1.13,-.224+i*.104,z0-2.09-i*.227,1.05,.191,.241,ground,mat.plaster);
        for(const x of [cx-1.72,cx-.56]){
          rod(out,[x,.083,z0-1.95],[x,1.28,z0-4.61],.019,trim);
          for(let i=0;i<3;i++)B(x,.079+i*.374,z0-2.04-i*.876,.022,.61,.036,trim);
        }
      }
    }
    if(kind.view==='yard'||kind.view==='garden'){
      const garden=kind.view==='garden';
      B(cx,-.161,z0-2.69,garden?19:w+.885,.267,5.74,ground,mat.plaster,.012);
      B(cx,.014,z0-.42,w+.185,.092,.823,wood,mat.wood,.011);
      for(let i=0;i<9;i++)B(cx+sin(i*.82)*.374,-.018,z0-1.18-i*.38,
        .481+abs(cos(i*17))*.177,.048,.285,dec(ground,i%3===0?1.19:.94),mat.plaster,.061);
      for(const p of [-1,1]){
        for(let i=0;i<5;i++){
          const xx=cx+p*(w*.29+i*.072),zz=z0-1.65-i*.629;
          if(i===0&&!garden)pot(out,xx,-.043,zz,home.accent);
          const ht=.21+(i%4)*.091;
          lathe(out,xx,-.073,zz,[[0,0],[ht*.60,.054],[ht*.64,ht*.576],[ht*.382,ht*.967],[0,ht*1.21]],
            color(['667b60','566d52','607a61','748970'][i%4]),0,10);
        }
      }
      if(!garden){
        B(cx,.66,z0-4.78,w+.7,1.39,.12,trim,mat.wood);
        for(let i=0;i<20;i++)B(cx-w*.52+i*w*.055,.721,z0-4.71,.029,1.45,.017,dec(trim,1.25),mat.wood);
      }else{
        for(let i=0;i<9;i++)B(cx-w*.56+i*w*.139,.29,z0-3.77,.045,.682,.046,trim,mat.wood);
        B(cx,.601,z0-3.77,w*1.18,.034,.042,wood,mat.wood);
      }
    }
    B(cx,.11,z0-.83,w+.03,.074,.421,dec(ground,1.16),mat.plaster,.012);
  }

  function furnishingDetails(buf,home){
    const {kind,fixtures:f,x0,x1,z0,z1,w,d,cx,ex,trim,wall,accent}=home;
    const B=(x,y,z,w,h,d,c,e=0,r=.012)=>box(buf,x,y,z,w,h,d,c,e,r);
    const mid=r=>[(r[0]+r[2])*.5,(r[1]+r[3])*.5];
    const [bx,bz]=mid(f.bed),[sx,sz]=mid(f.shelf),[tx,tz]=mid(f.table);
    const tableW=f.table[2]-f.table[0],tableD=f.table[3]-f.table[1];
    function art(y,z,width,height,col){
      B(x0+.078,y,z,.048,height,width,trim,mat.wood);
      B(x0+.104,y,z,.009,height-.043,width-.046,col,mat.cloth,.001);
      for(let l=0;l<4;l++)B(x0+.111,y-height*.13+l*height*.09,
        z-width*.167+sin(l*4)*.03,.006,.013,width*(.45+l*.06),dec(col,.63+l*.12),mat.cloth,.001);
    }
    function wallShelf(y,z,span){
      B(x0+.174,y,z,.254,.033,span,trim,mat.wood,.009);
      for(const k of [-1,1])B(x0+.216,y-.106,z+k*span*.355,.042,.185,.049,trim,0,.006);
    }
    if(kind.view==='terminal'){
      art(1.453,bz+.133,.41,.317,color('a6aa95'));
      wallShelf(1.273,sz+.198,.559);
      bowl(buf,x0+.244,1.294,sz+.259,.046,color('c2a984'));
      B(cx,.009,z1-.873,.57,.012,.84,color('657b7d'),mat.cloth,.027);
      for(let i=0;i<6;i++)B(cx,.017,z1-.507-i*.138,.495,.005,.012,color('a59a81'),mat.cloth,.001);
      B(bx,.344,f.bed[1]+.101,f.bed[2]-f.bed[0]-.053,.602,.038,accent,mat.cloth,.025);
      B(tx,.829,tz+.125,tableW*.27,.079,tableD*.29,color('718788'),mat.cloth,.013);
    }
    if(kind.view==='market'){
      const n=f.bed[3]-.033,length=f.bed[2]-f.bed[0];
      B(bx,1.092,n,length,.062,.058,trim,mat.wood);
      for(let i=0;i<7;i++)B(f.bed[0]+.048+i*(length-.075)/6,.60,n,.026,.995,.028,trim,mat.wood);
      B(bx,.11,n,length,.206,.049,trim,mat.wood);
      art(1.503,sz+.04,.389,.42,color('b8745a'));
      const [kx,kz]=mid(f.kitchen);
      wallShelf(1.46,tz+.487,.489);
      for(let i=0;i<3;i++)bowl(buf,x0+.206,1.471,tz+.35+i*.114,.051,color(['ad7f58','bcb197','c8a694'][i]));
      for(let j=0;j<4;j++)B(f.kitchen[2]-.024,1.377+j*.11,kz,.033,.023,(f.kitchen[3]-f.kitchen[1])*.874,accent,mat.wood);
      B(kx,.866,kz+.21,.091,.232,.104,color('a06d53'),mat.plaster,.022);
    }
    if(kind.view==='slope'){
      // A compact access ladder is fitted entirely behind the existing bed
      // footprint; only the lower room is walkable.
      const bx2=f.bed[0]+.105,z=f.bed[1]+.194;
      for(const k of [-1,1])rod(buf,[bx2,.075,z+k*.21],[bx2-.104,1.86,z+k*.21],.023,trim);
      for(let j=0;j<7;j++)B(bx2-.014*j,.207+j*.228,z,.063,.032,.434,trim,mat.wood);
      B(x0+.342,1.947,f.bed[1]+.341,.73,.104,.861,trim,mat.wood,.016);
      for(let i=0;i<7;i++)B(x0+.699,2.126,f.bed[1]+.018+i*.116,.035,.341,.03,trim,mat.wood,.004);
      B(x0+.703,2.302,f.bed[1]+.339,.045,.037,.855,trim,mat.wood);
      art(1.623,sz+.187,.339,.48,color('7f9898'));
      B(tx,.805,tz-.063,tableW*.33,.023,tableD*.33,color('7e8d91'),mat.cloth,.006);
    }
    if(kind.view==='yard'){
      const zz=f.bed[3]-.014,width=f.bed[2]-f.bed[0];
      B(bx,.694,zz,width,1.34,.078,trim,mat.wood,.012);
      B(bx,.75,zz+.044,width-.07,1.192,.027,color('c8ba94'),mat.cloth,.003);
      for(let i=0;i<5;i++)B(f.bed[0]+.06+i*(width-.12)/4,.78,zz+.067,.029,1.115,.016,trim,mat.wood,.003);
      for(let i=0;i<5;i++)B(bx,.249+i*.248,zz+.066,width-.083,.021,.022,trim,mat.wood,.004);
      art(1.451,sz-.087,.473,.584,color('83907a'));
      B(ex,.014,z1-.547,.837,.027,.698,color('a18a71'),mat.wood,.017);
      const rr=f.table;
      for(const k of [-1,1])B(tx+k*tableW*.18,.19,tz+tableD*.13,tableW*.274,.059,tableD*.291,
        color('7a876e'),mat.cloth,.024);
    }
    if(kind.view==='panorama'||kind.view==='garden'){
      const ww=f.shelf[3]-f.shelf[1], dd=f.shelf[2]-f.shelf[0];
      newFurniture(buf,[sx-ww*.5,sz-dd*.5,sx+ww*.5,sz+dd*.5],{},'sofa',2,
        color(kind.view==='panorama'?'bbc4bb':'84947b'),accent,'',1);
      const ptr=kind.view==='panorama'?color('8b9694'):color('9a865f');
      B(tx,.009,tz,tableW*1.31,.021,tableD*1.39,ptr,mat.cloth,.033);
      if(kind.view==='panorama'){
        art(1.54,sz+.14,.652,.405,color('99a4a3'));
        B(x0+.164,1.891,sz-.017,.276,.074,1.13,trim,0,.013);
        B(x0+.18,1.847,sz-.01,.18,.024,1.04,color('ffdea8'),.67,.004);
      }else{
        art(1.58,sz-.14,.514,.306,color('a09266'));
        wallShelf(1.329,sz+.39,.509);
        bowl(buf,x0+.21,1.351,sz+.38,.069,color('c5b093'));
        B(ex,.011,z1-.851,.711,.021,.685,color('5f785d'),mat.cloth,.026);
      }
    }
  }

  function buildProperty(home){
    const fixed=[],east=[],west=[],front=[],roof=[],window=[],bath=[],shore=[],night=[];
    const B=(x,y,z,w,h,d,c,e=0,r=0)=>box(fixed,x,y,z,w,h,d,c,e,r);
    const {x0,x1,z0,z1,w,d,cx,cz,kind,high,trim,floor,wall,middle,ww,ex}=home;
    const rim=kind.style==='marble'?color('a59f90'):trim;
    // Foundation, individual boards / woven mats / ceramic slabs. Raised
    // skirtings pick up the actual overhead sunlight, not a pasted image.
    B(cx,-.11,cz,w+.27,.196,d+.265,rim,mat.wood,.039);
    if(kind.style==='tatami'){
      for(let i=0;i<8;i++){
        const cols=4,xx=x0+(i%cols+.5)*w/cols,zz=z0+(Math.floor(i/cols)+.5)*d/2;
        B(xx,-.018,zz,w/cols-.012,.037,d/2-.012,dec(floor,1+.058*sin(i*1.81)),mat.tatami,.017);
        for(const s of [-1,1])B(xx+s*(w/cols*.5-.022),.003,zz,.032,.008,d/2-.015,color('4c5949'),mat.cloth,.004);
      }
    } else if(kind.style==='tile'||kind.style==='marble'){
      const ch=kind.style==='marble',cols=ch?8:10,rows=ch?12:14;
      for(let ix=0;ix<cols;ix++)for(let iz=0;iz<rows;iz++){
        const tileW=w/cols,tileD=d/rows;
        B(x0+(ix+.5)*tileW,-.018,z0+(iz+.5)*tileD,tileW-(ch?.008:.015),.039,tileD-(ch?.009:.015),
          dec(floor,1+sin(ix*14+iz*25)*.062),mat.plaster,.006);
      }
    } else{
      const n=kind.style==='oak'?24:29;
      for(let i=0;i<n;i++)for(let j=0;j<3;j++){
        const t=w/n,k=d/3,delta=i%3===0&&j===1?.137:0;
        B(x0+(i+.5)*t,-.021,z0+(j+.5)*k+delta,t-.005,.037,k-.007,dec(floor,1+sin(i*2.41+j*3.12)*.098),mat.wood,.005);
      }
    }
    box(front,cx,high-.023,z1,w+.04,.094,.138,rim,mat.wood);
    function edge(buf,x,z,sw,sd){
      box(buf,x,high*.509,z,sw,high,sd,wall,mat.plaster);
      box(buf,x,.080,z,sw+.017,.163,sd+.016,rim,mat.wood);
      box(buf,x,high-.044,z,sw+.016,.091,sd+.014,rim,mat.wood);
      if(kind.style==='tatami'||kind.view==='slope'){
        box(buf,x,.45,z,sw+.015,.062,sd+.016,trim,mat.wood);
      }
    }
    edge(west,x0-.065,cz,.133,d+.12);edge(east,x1+.065,cz,.133,d+.12);
    const onLeft=max(.13,middle-ww*.5-x0),onRight=max(.13,x1-middle-ww*.5);
    edge(fixed,x0+onLeft*.5,z0,onLeft,.176);
    edge(fixed,x1-onRight*.5,z0,onRight,.176);
    const sill=kind.view==='terminal'?.44:kind.view==='market'?.60:kind.view==='slope'?.52:kind.style==='tatami'?.19:.30;
    B(middle,sill*.50,z0,ww,sill,.189,wall,mat.plaster,.013);
    B(middle,sill,z0+.092,ww+.097,.052,.241,rim,mat.wood,.017);
    B(middle,high-.213,z0,ww,.372,.18,wall,mat.plaster);
    const glaz=kind.style==='tatami'?trim:color(kind.style==='marble'?'6f8587':'7f8275');
    const crossN=kind.view==='panorama'?4:kind.style==='tatami'?8:4;
    const aw=ww/crossN, glassH=high-sill-.396;
    for(let j=0;j<=crossN;j++){
      const xx=middle-ww*.50+j*aw;
      B(xx,sill+glassH*.5,z0,.05,glassH,.119,glaz,mat.wood,.009);
      if(j===0||j===crossN)continue;
      box(window,xx-.104,sill+glassH*.41,z0-.013,.019,glassH*.745,.029,dec(glaz,1.15),0,.005);
      box(window,xx-.098,sill+glassH*.37,z0+.009,.038,.21,.031,alloy,0,.006);
    }
    if(kind.style==='tatami'){
      for(let y=sill+.31;y<high-.387;y+=.285)box(window,middle,y,z0-.002,ww,.019,.021,glaz,mat.wood,.005);
    }else box(window,middle,sill+glassH*.59,z0+.008,ww,.044,.096,glaz,0,.008);
    B(middle,high-.405,z0,ww+.061,.083,.139,glaz,0,.008);
    if(kind.style!=='marble'){
      rod(fixed,[middle-ww*.51,high-.23,z0+.166],[middle+ww*.51,high-.23,z0+.166],.018,alloy,8);
      for(const side of [-1,1])for(let i=0;i<7;i++){
        const xx=middle+side*(ww*.4+i*.041);
        B(xx,(high+sill)*.501,z0+.186+cos(i*2.1)*.041,.049,high-sill-.341,.032,dec(home.linen,.84+i*.026),mat.cloth,.007);
      }
    }
    const entryW=min(1.22,max(.76,home.entry[2]-home.entry[0]));
    const l=max(.06,ex-entryW*.5-x0),r=max(.06,x1-ex-entryW*.5);
    edge(front,x0+l*.5,z1,l,.14);
    edge(front,x1-r*.5,z1,r,.14);
    box(front,ex,1.031,z1,entryW,2.08,.092,home.accent,mat.wood,.016);
    for(const side of [-1,1])box(front,ex+side*entryW*.52,1.06,z1-.064,.059,2.11,.152,rim,mat.wood,.011);
    box(front,ex+entryW*.347,1.039,z1-.099,.114,.028,.052,alloy,0,.008);
    B(ex,.018,z1-.202,entryW+.137,.045,.345,dec(rim,1.17),mat.wood,.024);
    if(kind.view==='garden'){
      B(ex,.007,z1-.57,entryW+.349,.012,.621,color('777468'),mat.plaster,.017);
    }
    for(let i=0;i<5;i++)box(roof,cx,high+.035,z0+(i+.5)*d/5,w+.108,.114,.103,rim,mat.wood,.019);
    if(kind.view==='slope'){
      for(const x of [x0+.091,x1-.091]){
        B(x,high*.60,z0+d*.217,.136,high*.80,.157,rim,mat.wood,.018);
        B(x,high*.70,z0+d*.44,.134,.161,d*.543,rim,mat.wood,.018);
      }
      B(cx,high*.74,z0+.37,w*.93,.083,.126,trim,mat.wood);
    }
    const f=home.fixtures;
    const bedType=kind.style==='tatami'?0:kind.view==='panorama'?4:kind.view==='terminal'?3:1;
    const tableType=kind.style==='tatami'?0:kind.style==='marble'?4:2;
    newFurniture(fixed,f.bed,{},'bed',bedType,home.linen,trim,'fitted');
    if(kind.view!=='garden'&&kind.view!=='panorama')
      newFurniture(fixed,f.shelf,{},'shelf',kind.view==='market'?2:0,dec(floor,.89),trim,'fitted');
    const tbl=[...f.table],dine=kind.style!=='tatami'&&kind.view!=='terminal';
    if(dine)tbl[3]=tbl[1]+(tbl[3]-tbl[1])*.687;
    newFurniture(fixed,tbl,{},kind.view==='terminal'?'desk':'table',tableType,dec(floor,1.05),trim,'fitted');
    if(dine){
      const chair=[tbl[0]+(tbl[2]-tbl[0])*.273,tbl[3]+.013,tbl[2]-(tbl[2]-tbl[0])*.23,f.table[3]];
      newFurniture(fixed,chair,{},'chair',1,home.accent,trim,'',2);
    }
    builtKitchen(fixed,f.kitchen,home);builtBath(bath,f.bath,home);
    furnishingDetails(fixed,home);
    // Downlight and two light sources at room scale; no transient flashing.
    lathe(fixed,cx,high-.245,cz,[[.137,0],[.173,.031],[.14,.135],[.046,.21],[0,.224]],dec(home.linen,1.13),0,11);
    lathe(fixed,cx,high-.246,cz,[[.113,0],[0,.002]],color('f5d399'),.53,11);
    const bed=f.bed,xBed=(bed[0]+bed[2])*.5;
    if(kind.view!=='panorama')box(fixed,xBed,1.482,z0+.098,.318,.267,.036,trim,mat.wood,.011);
    const potX=x1-.181,potZ=z0+.212;
    if(potX>middle+ww*.42||kind.view==='garden')pot(fixed,potX,.015,potZ,home.accent);
    viewMesh(shore,night,home);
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
    uniform vec4 uRoom;uniform float uModern,uMorningFloor;

    // Project the light back toward the actual sill and sash of the six-mat
    // room. This does not alter any geometry, or produce a shadow map.
    float throughMorningWindow(vec3 p){
      float t=(p.z+1.94)/max(.10,-sundir.z);
      vec2 pane=p.xy+t*sundir.xy;
      float light=(1.-smoothstep(1.12,1.25,abs(pane.x)))*
        smoothstep(.31,.44,pane.y)*(1.-smoothstep(1.84,1.99,pane.y));
      float rails=smoothstep(.023,.065,abs(pane.x))*smoothstep(.021,.061,abs(pane.y-1.25));
      return light*mix(.25,1.,max(rails,step(1.5,uMorningFloor)));
    }
    float morningContacts(vec2 p){
      // The wood frame ends near these edges. Fade into the mat rather
      // than placing opaque quads on top of the weave.
      vec2 frame=max(abs(p-vec2(-1.23,-.66))-vec2(.405,.856),0.);
      float bed=1.-smoothstep(.0003,.010,dot(frame,frame));
      // Nearest of the four existing leg endpoints in build().
      vec2 leg=min(abs(p-vec2(-.079,-.025)),abs(p-vec2(1.015,.594)));
      float table=1.-smoothstep(.0003,.008,dot(leg,leg));
      return max(bed*.19,table*.24);
    }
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
        al*=uModern>.5?.966+hash(floor(uv*91.))*.055+.017*sin(uv.y*23.+uv.x*17.):
          .92+hash(floor(uv*148.))*.14+.032*sin(uv.y*41.+uv.x*17.);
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
      if(uModern>.5)indoor=step(uRoom.y-.011,pos.z)*step(pos.z,uRoom.w+.036)*step(uRoom.x-.015,pos.x)*step(pos.x,uRoom.z+.015);
      float base=.66+.13*n.y+.085*n.z+.055*n.x;
      vec3 amb=(vec3(.40,.46,.55)+daylight*vec3(.32,.29,.21));
      float key=max(0.,dot(sundir,n)) * (1.-rain*.46)*daylight;
      float value=base,contact=0.; vec3 spec=vec3(0.);
      if(indoor>.5) {
        vec2 pane=vec2(pos.x-.35*pos.z,pos.z);
        float beam=(1.-smoothstep(.94,1.19,abs(pane.x)))*
          smoothstep(-1.83,-1.48,pane.y)*(1.-smoothstep(.97,1.33,pane.y));
        if(uModern>.5){
          float cx=(uRoom.x+uRoom.z)*.5;
          float lx=(pos.x-cx)-.27*(pos.z-uRoom.y);
          beam=(1.-smoothstep((uRoom.z-uRoom.x)*.26,(uRoom.z-uRoom.x)*.31,abs(lx)))*
            smoothstep(uRoom.y+.05,uRoom.y+.27,pos.z)*(1.-smoothstep(uRoom.y+2.42,uRoom.y+3.2,pos.z));
          pane=vec2(lx,pos.z-uRoom.y);
        }
        float bars=smoothstep(.021,.046,abs(pane.x+.05));
        float floorBeam=beam*max(0.,n.y)*(1.-rain)*daylight*bars;
        // Only the top of the original tatami receives this detail. No
        // change to walls, furniture materials, the exterior, or the quay.
        if(uMorningFloor>.5&&m==2.&&n.y>.95&&pos.y>-.005&&pos.y<.022&&
          abs(pos.x)<1.83&&abs(pos.z)<1.83){
          floorBeam+=throughMorningWindow(pos)*daylight*.49;
          contact=morningContacts(pos.xz);
        }
        float warm=lamp*max(0.,dot(n,normalize(vec3(.07,2.2,.3)-pos)))/
          (1.+dot(pos-vec3(.07,1.27,.3),pos-vec3(.07,1.27,.3))*.56);
        amb=vec3(.36,.40,.52)+daylight*vec3(.30,.27,.19)+warm*vec3(.72,.45,.20);
        if(uModern>.5)amb+=vec3(.081,.079,.067)*(.39+daylight*.61);
        float occl=smoothstep(.0,.21,min(1.93-abs(pos.x),pos.z+1.93));
        if(uModern>.5) occl=smoothstep(.008,.24,min(min(pos.x-uRoom.x,uRoom.z-pos.x),pos.z-uRoom.y));
        value*=.83+.17*mix(1.,occl,1.-smoothstep(.02,.54,pos.y));
        spec+=floorBeam*vec3(.24,.158,.052);
        key*=.72;
      }
      float gloss=pow(max(0.,dot(normalize(eye-pos+sundir*3.),n)),20.);
      spec+=key*gloss*float(m==0.)*.12;
      vec3 c=(al*(amb*value+key*sun*.34)+spec)*(1.-contact);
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

  // Same rectangles and clearance as the placement view. The room tool
  // never mutates a property, owned item, or save while rendering.
  function installed(save,preview){
    if(preview||window.__JUN_CORE?.mode!=='free')return [];
    try{
      const list=window.__JUN_FURNITURE?.scene?.(save);
      return Array.isArray(list)?list.filter(p=>[p?.x,p?.z,p?.w,p?.d].every(Number.isFinite)&&p.w>.05&&p.d>.05).slice(0,32):[];
    }catch(_){return [];}
  }
  function furnBounds(item){
    const rotated=(Math.round(item.rot)||0)%2!==0;
    const w=rotated?item.d:item.w,d=rotated?item.w:item.d;
    return [item.x-w*.5,item.z-d*.5,item.x+w*.5,item.z+d*.5];
  }
  function geometryOf(data){
    const mesh=[];
    const pigment=(p,fallback)=>typeof p==='string'&&/^#[0-9a-f]{6}$/i.test(p)?color(p.slice(1)):fallback;
    for(const p of data){
      const {x,z,w,d,shape}=p;
      const variant=Number.isInteger(p.variant)?clamp(p.variant,0,4):0;
      newFurniture(mesh,[x-w/2,z-d/2,x+w/2,z+d/2],{maxH:p.h},shape,variant,
        pigment(p.finish,sage),pigment(p.secondary,worn),'',clamp(Math.round(p.rot)||0,0,3));
    }
    return mesh;
  }
  function homeWalk(home,furnishings,x,z){
    if(!Number.isFinite(x)||!Number.isFinite(z))return false;
    if(!home){
      if(!walkable(x,z))return false;
    }else{
      if(x<home.x0+.092||x>home.x1-.092||z<home.z0+.094||z>home.z1-.091)return false;
      for(const [a,b,c,d] of home.blocked)
        if(x>a-.104&&x<c+.104&&z>b-.106&&z<d+.106)return false;
    }
    return !furnishings.some(p=>{
      if(p.shape==='mat'||p.h<.039)return false;
      const [a,b,c,d]=furnBounds(p);
      return x>a-.098&&x<c+.098&&z>b-.104&&z<d+.104;
    });
  }
  function homeSpots(home,check,isPreview){
    if(!home)return isPreview?spots.map(p=>({...p,actions:p.actions.filter(a=>a[0]==='view')})):spots;
    const {fixtures,x0,x1,z0,z1,ex,middle}=home;
    const data=[
      ['bed',home.kind.style==='tatami'?'布団':'寝床','布の織り目と、窓から入る光。',[['rest','水を飲んで仮眠'],['next','朝まで眠る']]],
      ['table',home.kind.view==='terminal'?'窓際の机':'居間のテーブル','手に触れる天板。部屋ごとに素材が違う。',[['phone','ご近所便り'],['royale','ドパロワを開く']]],
      ['shelf','収納','棚の高さに合わせて、本や生活道具をまとめてある。',[['room','模様替え・掃除'],['dress','着替え']]],
      ['kitchen','台所','磨かれた蛇口と小さな作業台。窓の光が当たる。',[['kitchen','冷蔵庫・自炊'],['ramen','カップ麺＆仮眠']]],
      ['bath','浴室','タイル張りの浴室。小さな鏡が付いている。',[['mirror','鏡の前で発声練習']]]
    ];
    function nearest(x,z,base){
      const pos=[{x,z}];
      if(base){
        const [a,b,c,d]=base;
        for(let i=0;i<3;i++){
          const off=.151+i*.087;
          pos.push({x:a-off,z},{x:c+off,z},{x,z:b-off},{x,z:d+off});
        }
      }
      for(let i=1;i<12;i++)for(let j=0;j<12;j++){
        const a=j*PI/6; pos.push({x:x+cos(a)*i*.121,z:z+sin(a)*i*.121});
      }
      return pos.filter(p=>check(p.x,p.z)).sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z))[0];
    }
    const out=[];
    for(const [id,label,description,actions] of data){
      const r=fixtures[id];
      const ox=(r[0]+r[2])*.5,oz=(r[1]+r[3])*.5;
      const p=nearest(ox,oz,r);if(!p)continue;
      out.push({...p,id,label,description,actions:isPreview?[]:actions,ox,oz,
        oy:{bed:.38,table:.54,shelf:.94,kitchen:.8,bath:.66}[id],
        yaw:atan2(ox-p.x,oz-p.z)});
    }
    const at=nearest(clamp(middle,x0+.3,x1-.3),z0+.381);
    if(at)out.push({...at,id:'window',label:'窓・外の景色',description:home.kind.story,yaw:PI,
      ox:middle,oz:z0+.052,oy:1.49,actions:[['view','窓の眺め']]});
    const exit=nearest(ex,z1-.292);
    if(exit)out.push({...exit,id:'door',label:'玄関',description:isPreview?'内見はいつでも終了できます。':'玄関から尾道の街へ。',
      yaw:0,ox:ex,oz:z1-.034,oy:.82,actions:isPreview?[['exit','内見を終える']]:[['town','玄関から街へ出る']]});
    return out;
  }
  function walkRoute(a,b,test,extent){
    if(!test(b.x,b.z))return [];
    const clear=(p,q)=>{
      const n=Math.ceil(hypot(p.x-q.x,p.z-q.z)/.069)||1;
      for(let i=1;i<=n;i++)if(!test(p.x+(q.x-p.x)*i/n,p.z+(q.z-p.z)*i/n))return false;
      return true;
    };
    if(clear(a,b))return [b];
    const [x0,z0,x1,z1]=extent, step=.108;
    const w=Math.ceil((x1-x0)/step), h=Math.ceil((z1-z0)/step);
    if(w*h>6600)return [];
    const center=i=>({x:x0+(i%w+.5)*step,z:z0+(Math.floor(i/w)+.5)*step});
    const index=p=>clamp(Math.floor((p.x-x0)/step),0,w-1)+w*clamp(Math.floor((p.z-z0)/step),0,h-1);
    const q=[index(a)],visited=new Int16Array(w*h).fill(-1);visited[q[0]]=q[0];
    for(let j=0;j<q.length;j++){
      const k=q[j],p=center(k);
      if(hypot(b.x-p.x,b.z-p.z)<.206&&clear(p,b)){
        const path=[b];let cur=k;
        while(visited[cur]!==cur){path.push(center(cur));cur=visited[cur];}
        path.reverse();
        const out=[];let c=a;
        while(path.length){
          let i=path.length-1;
          while(i>=0&&!clear(c,path[i]))i--;
          if(i<0)return [];
          c=path[i];out.push(c);path.splice(0,i+1);
        }
        return out;
      }
      for(const i of [k-1,k+1,k-w,k+w]){
        if(i<0||i>=w*h||visited[i]!==-1)continue;
        const n=center(i);
        if(abs(n.x-p.x)>.14||!test(n.x,n.z))continue;
        visited[i]=k;q.push(i);
      }
    }
    return [];
  }

  function flatPreview(host,home,isPreview,changes,doc){
    const canvas=doc.createElement('canvas');canvas.className='apt-canvas apt-floorplan';
    canvas.width=525;canvas.height=405;canvas.style.height='auto';
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',home.kind.name+'の間取り図');
    const c=canvas.getContext('2d');
    if(!c)return false;
    const {x0,x1,z0,z1,w,d,kind}=home;
    const rgb=a=>'rgb('+a.map(v=>Math.round(255*v)).join(',')+')';
    const k=Math.min(270/w,276/d), Y=z=>77+(z-z0)*k, X=x=>262.5+(x-(x0+x1)*.5)*k;
    const sky=c.createLinearGradient(0,0,0,405);
    sky.addColorStop(0,'#263e48');sky.addColorStop(.51,'#40574f');sky.addColorStop(1,'#192b32');
    c.fillStyle=sky;c.fillRect(0,0,525,405);
    const tint=rgb(home.accent);
    c.font='700 13px sans-serif';c.textAlign='center';c.fillStyle='#e5dcc7';
    c.fillText(kind.caption,262.5,39);
    c.fillStyle=rgb(home.floor);c.fillRect(X(x0),Y(z0),w*k,d*k);
    c.strokeStyle='#302c29';c.lineWidth=4;c.strokeRect(X(x0),Y(z0),w*k,d*k);
    c.strokeStyle='#e6e3cf50';c.lineWidth=1;
    for(let i=1;i<11;i++){
      const x=X(x0+i*w/11);c.beginPath();c.moveTo(x,Y(z0));c.lineTo(x,Y(z1));c.stroke();
    }
    function furnitureRect(r,title){
      const [x,z,a,b]=r, W=(a-x)*k,D=(b-z)*k;
      const paint=c.createLinearGradient(0,Y(z),0,Y(b));
      paint.addColorStop(0,'#c1b498');paint.addColorStop(1,tint);
      c.fillStyle='#25313b4b';c.fillRect(X(x)+3,Y(z)+4,W,D);
      c.fillStyle=paint;c.fillRect(X(x),Y(z),W,D);
      c.strokeStyle='#2a392f';c.lineWidth=1.4;c.strokeRect(X(x),Y(z),W,D);
      if(W>24&&D>15){c.fillStyle='#14252a';c.font='700 10px sans-serif';c.fillText(title,X(x)+W*.5,Y(z)+D*.5+4,W-3);}
    }
    for(const [key,r] of Object.entries(home.fixtures))furnitureRect(r,{bed:'寝床',table:'居間',shelf:'収納',kitchen:'台所',bath:'浴室'}[key]);
    for(const p of changes)furnitureRect(furnBounds(p),p.name||'家具');
    c.fillStyle='#ccdcd0';c.fillRect(X(home.middle-home.ww*.5),Y(z0)-2,home.ww*k,5);
    c.fillStyle='#dfba78';c.fillRect(X(home.ex-.34),Y(z1)-2,.68*k,5);
    c.font='600 11px sans-serif';c.fillStyle='#dbe9df';
    c.fillText('窓／ '+({terminal:'渡船桟橋',market:'商店街',slope:'坂の街並み',yard:'坪庭',panorama:'尾道水道',garden:'小庭'}[kind.view]),262.5,62);
    c.fillText('玄関',X(home.ex),Y(z1)+18);
    host.querySelector('.apt-stage').replaceChildren(canvas);
    if(isPreview)host.querySelector('.apt-fallback').textContent='3D非対応の環境では、この間取り図で内見できます。閉じても時間や所持金は変わりません。';
    return true;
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
  function renderer(canvas,home,softBedding) {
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
    const meshes=Object.fromEntries(Object.entries(home?buildProperty(home):build(softBedding)).map(([k,a])=>{
      const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return [k,[b,a.length/10]];
    }));
    const dyn=gl.createBuffer(), housingVbo=gl.createBuffer();
    let furnishingCount=0;
    let capacity=0;
    const attributes=['aPos','aNormal','aColor','aMat'].map((name,i)=>[gl.getAttribLocation(prog,name),i===3?1:3,i*12]);
    const uniforms=Object.fromEntries(['uVP','eye','sky','sun','sundir','time','daylight','lamp','rain','uRoom','uModern','uMorningFloor']
      .map(k=>[k,gl.getUniformLocation(prog,k)]));
    if(home)gl.uniform4f(uniforms.uRoom,home.x0,home.z0,home.x1,home.z1);
    gl.uniform1f(uniforms.uModern,home?1:0);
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
      furnish(mesh){
        gl.bindBuffer(gl.ARRAY_BUFFER,housingVbo);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);
        furnishingCount=mesh.length/10;
      },
      frame(cam,options,extra){
        const {slot,rain,lamp,cut,view,windowOpen,time,morningFloor}=options;
        const p=palettes[slot]||palettes[0], sky=color(rain?(slot<3?'87999e':'303e55'):p.sky);
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(uniforms.uVP,false,cam.vp);
        gl.uniform3fv(uniforms.eye,cam.eye);gl.uniform3fv(uniforms.sky,sky);
        gl.uniform3fv(uniforms.sun,p.warm);gl.uniform3fv(uniforms.sundir,norm(p.sun));
        gl.uniform1f(uniforms.time,time);gl.uniform1f(uniforms.daylight,p.day);
        gl.uniform1f(uniforms.lamp,lamp?1:0);gl.uniform1f(uniforms.rain,rain?1:0);
        gl.uniform1f(uniforms.uMorningFloor,morningFloor?(windowOpen?2:1):0);
        draw(...meshes.shore);if(slot>2)draw(...meshes.night);
        draw(...meshes.fixed);
        if(!windowOpen)draw(...meshes.window);
        if(!view) {
          if(!cut||cam.eye[0]<-.15)draw(...meshes.east);
          if(!cut||cam.eye[0]>.15)draw(...meshes.west);
          if(!cut||cam.eye[2]<0)draw(...meshes.front);
          if(home||!cut||cam.eye[2]<0)draw(...meshes.bath);
          if(!cut&&cam.eye[1]<2.25)draw(...meshes.roof);
        }
        draw(housingVbo,furnishingCount);
        if(extra.length){
          gl.bindBuffer(gl.ARRAY_BUFFER,dyn);
          if(capacity<extra.length){capacity=2**Math.ceil(Math.log2(extra.length));gl.bufferData(gl.ARRAY_BUFFER,capacity*4,gl.DYNAMIC_DRAW)}
          gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(extra));
          draw(dyn,extra.length/10);
        }
      },
      dispose(){
        gl.deleteBuffer(dyn);gl.deleteBuffer(housingVbo);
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

  function originalMorningFloor(mode,property,preview,view,slot,weatherKey) {
    return mode==='free'&&(!property||property.id==='original')&&!preview&&!view&&slot===0&&weatherKey==='clear';
  }

  const detailTarget=[-.32,.82,-1.15];
  const detailBounds=[
    ...[-1.34,1.34].flatMap(x=>[.25,2.15].map(y=>[x,y,-1.93])),
    ...[-1.75,-.71].flatMap(x=>[.18,.90].flatMap(y=>[-1.53,.35].map(z=>[x,y,z])))
  ];
  function windowBeddingCamera(w,h,yaw,pitch,detailZoom=1) {
    const aspect=w/h, axes=camera(detailTarget,yaw,pitch,1,aspect);
    // Fit the actual window and bedding (including a resting character).
    // Leave room for the 44px camera controls above and below the picture.
    const maxX=max(.24,1-34/w), maxY=max(.24,1-116/h);
    let distance=1.8;
    for(const vertex of detailBounds){
      const delta=sub(vertex,detailTarget), ahead=dot(delta,axes.back);
      distance=max(distance,ahead+.22,
        ahead+abs(dot(delta,axes.right))*axes.f/(maxX*aspect),
        ahead+abs(dot(delta,axes.up))*axes.f/maxY);
    }
    return camera(detailTarget,yaw,pitch,distance*detailZoom,aspect);
  }
  function allowWindowBeddingFrame(mode,property,preview) {
    return mode==='free'&&!preview&&(!property||property.id==='original');
  }
  function windowBeddingView() {
    let active=false, zoom=1, key, cached;
    return {
      get active(){return active},
      toggle(){active=!active;zoom=1},
      reset(){active=false;zoom=1},
      zoomBy(factor){zoom=clamp(zoom*factor,.86,1.40)},
      get(w,h,yaw,pitch){
        const next=[w,h,yaw,pitch,zoom];
        if(!key||next.some((v,i)=>v!==key[i])){
          key=next;cached=windowBeddingCamera(w,h,yaw,pitch,zoom);
        }
        return cached;
      }
    };
  }

  function mount(host,{read,onAction,snapshot,property,preview=false,onExit}={}) {
    if(!host||typeof read!=='function')return null;
    const doc=host.ownerDocument;
    if(!property&&!preview&&window.__JUN_CORE?.mode==='free'){
      try{property=window.__JUN_HOUSING?.current?.(read())||null;}catch(_){}
    }
    const home=roomInfo(property);
    const detailView=allowWindowBeddingFrame(window.__JUN_CORE?.mode,property,preview)?windowBeddingView():null;
    let fixtures=installed(read(),preview),furnitureKey='';
    const usable=(x,z)=>homeWalk(home,fixtures,x,z);
    const points=homeSpots(home,usable,preview);
    const extent=home?[home.x0,home.z0,home.x1,home.z1]:[-1.77,-2.48,1.77,3.76];
    const planPath=(a,b)=>home||fixtures.length?walkRoute(a,b,usable,extent):route(a,b);
    host.dataset.property=home?property.id:'original';
    if(preview)host.dataset.preview='true';else delete host.dataset.preview;
    host.innerHTML=`
      <div class="apt-header"><div><small>ONOMICHI / 駅裏の坂道</small><strong>六畳一間、港の見える部屋</strong></div>
        <span class="apt-date"></span></div>
      <div class="apt-stage"><canvas class="apt-canvas" aria-label="六畳一間の3D室内。床をタップして移動。ドラッグで見回す。キーボードは矢印かWASDで移動。" tabindex="0"></canvas>
        <div class="apt-markers" aria-label="部屋の場所"></div>
        <button class="apt-over apt-backview" type="button" hidden>↶ 部屋を見渡す</button>
        ${detailView?'<button class="apt-over apt-room-detail" type="button" data-apt="room-detail" aria-label="窓・布団に寄る" title="窓と布団に寄る">窓・布団</button>':''}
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
      back=$('.apt-backview'),detailButton=$('.apt-room-detail'),items=$('.apt-items'),places=$('.apt-places');
    const controller = new AbortController(), listen=(el,key,fn,opts={})=>el.addEventListener(key,fn,{signal:controller.signal,...opts});
    if(home){
      $('.apt-header small').textContent=home.kind.caption;
      $('.apt-header strong').textContent=home.kind.name;
      canvas.setAttribute('aria-label',home.kind.name+'の3D室内。床タップまたは矢印かWASDで移動。');
    }
    if(preview&&typeof onExit==='function'){
      const exit=doc.createElement('button');exit.className='apt-safe-exit';exit.type='button';exit.textContent='内見を終える';
      $('.apt-header').append(exit);listen(exit,'click',()=>onExit());
      listen(host,'keydown',e=>{if(e.key==='Escape'){
        e.preventDefault();e.stopPropagation();onExit();
      }});
    }
    let gfx,dead=false,raf=0,observer;
    const useFast=matchMedia('(prefers-reduced-motion: reduce)');
    const scene=()=>read();
    const fallback=()=>{
      dead=true;stop();
      host.dataset.mode='fallback';
      const floorplan=home&&flatPreview(host,home,preview,fixtures,doc);
      host.querySelectorAll(floorplan?'.apt-actions,.apt-tools,.apt-places':'.apt-stage,.apt-actions,.apt-tools,.apt-places').forEach(n=>{n.hidden=true});
      host.querySelector('.apt-fallback').hidden=false;
      const quick=host.nextElementSibling;
      if(quick?.tagName==='DETAILS')quick.open=true;
      observer?.disconnect();
    };
    function stop(){if(raf)cancelAnimationFrame(raf);raf=0}
    const originalSoftBedding=useSoftBedding(window.__JUN_CORE?.mode,property,preview);
    try {gfx=renderer(canvas,home,originalSoftBedding)} catch(_){ /* Keep the menu usable even if shader/context creation fails. */ }
    if(!gfx){
      fallback();
      if(preview||home)return {snapshot:()=>null,dispose:()=>controller.abort()};
      controller.abort();return null;
    }
    host.dataset.mode='webgl';
    const saved=snapshot&&(!home||snapshot.property===property.id)?snapshot:{};
    const initial=home?.spawn||{x:-.40,z:-.11};
    const px=saved.x??initial.x,pz=saved.z??initial.z;
    const safe=usable(px,pz)?{x:px,z:pz}:usable(initial.x,initial.z)?initial:
      (points.find(p=>p.id==='door')||points[0]||{x:-.38,z:.07});
    const startYaw=home?(home.kind.view==='market'?.31:.51):.53;
    const state={x:safe.x,z:safe.z,
      heading:saved.heading??.93,yaw:saved.yaw??startYaw,pitch:saved.pitch??.90,zoom:saved.zoom??1,
      cut:saved.cut??true,lamp:saved.lamp??null,windowOpen:saved.windowOpen??false,
      picked:points.find(q=>q.id===saved.picked)||null,view:false,path:[],phase:0};
    let view,w=1,h=1,last=0,lastDraw=-100, nowTime=0,dirty=true,walking=false,visible=true;
    const pressed=new Set(),pointers=new Map();
    const ordered=points.map(spot=>{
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
      $('.apt-date').textContent=(preview?'内見　':'DAY '+stateSave.day+'　')+(list[stateSave.rpg.timeSlot]||list[0])+(wet?' ・ '+wet:'');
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
          if(action==='exit'){onExit?.();return;}
          if(action==='balcony'){state.windowOpen=true;move({x:.38,z:-2.28},p);refreshUI();return;}
          if(!preview)onAction?.(action);
        },{signal:controller.signal});
        items.append(b);
      }
    }
    function move(to,picked=null) {
      // Placements may have moved since selecting a marker; make sure it
      // is reachable from the latest footprint, not the older highlight.
      let target=to;
      if(picked&&!usable(to.x,to.z)){
        const tryNext=[];
        for(let i=1;i<=5;i++)for(let j=0;j<8;j++)
          tryNext.push({x:to.x+cos(j*PI/4)*i*.105,z:to.z+sin(j*PI/4)*i*.105});
        target=tryNext.find(p=>usable(p.x,p.z))||target;
      }
      state.path=planPath(state,target);
      state.picked=picked;
      if(!state.path.length&&picked)state.heading=picked.yaw;
      if(!home&&(target.z< -1.97 || state.z< -1.97))state.windowOpen=true;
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
      if(detailButton){
        detailButton.hidden=state.view;
        detailButton.textContent=detailView.active?'全景':'窓・布団';
        detailButton.setAttribute('aria-label',detailView.active?'全景に戻す':'窓・布団に寄る');
        detailButton.title=detailView.active?'部屋全体に戻す':'窓と布団に寄る';
      }
      const focus=state.view&&(marks.contains(doc.activeElement)||(detailButton&&doc.activeElement===detailButton));
      marks.hidden=state.view;
      if(focus)back.focus({preventScroll:true});
      dirty=true;kick();
    }
    const zoomRoom=(factor,divisor=1)=>{
      if(detailView?.active&&!state.view)detailView.zoomBy(factor/divisor);
      else state.zoom=clamp(state.zoom*factor/divisor,.62,1.77);
    };
    listen(host,'click',(e)=>{
      const id=e.target.closest('[data-apt]')?.dataset.apt;
      if(!id)return;
      if(id==='left'||id==='right')state.yaw+=(id==='left'?-.47:.47);
      if(id==='closer'||id==='farther')zoomRoom(id==='closer'?.86:1.16);
      if(id==='room-detail'&&!state.view)detailView?.toggle();
      if(id==='reset'){
        detailView?.reset();
        Object.assign(state,{yaw:startYaw,pitch:.90,zoom:1,view:false});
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
        if(usable(p.x,p.z))move(p);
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
        if(old>0&&cur>0)zoomRoom(old,cur);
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
      e.preventDefault();zoomRoom(Math.exp(clamp(e.deltaY,-100,100)*.003));dirty=true;kick();
    },{passive:false});
    const dirs=new Map([['ArrowUp',[0,-1]],['ArrowDown',[0,1]],['ArrowLeft',[-1,0]],['ArrowRight',[1,0]],
      ['w',[0,-1]],['s',[0,1]],['a',[-1,0]],['d',[1,0]]]);
    listen(canvas,'keydown',e=>{
      if(e.key==='Enter'){
        e.preventDefault();
        if(state.view){state.view=false; refreshUI();return}
        const p=points.reduce((a,b)=>!a||hypot(state.x-a.x,state.z-a.z)>hypot(state.x-b.x,state.z-b.z)?b:a,null);
        if(p)choose(p);items.querySelector(':enabled')?.focus();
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
        if(usable(state.x+dx,state.z)){state.x+=dx;walking=walking||abs(dx)>0}
        if(usable(state.x,state.z+dz)){state.z+=dz;walking=walking||abs(dz)>0}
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
      const mode=window.__JUN_CORE?.mode;
      const wx=mode==='free'?sky?.weatherKey:null;
      const morningFloor=originalMorningFloor(mode,property,preview,state.view,slot,wx);
      const chill=useFast.matches || s.settings?.flashLevel==='mild';
      const aspect=w/h;
      const focus=home?[home.cx,.55,home.cz]:[-.08,.56,.72], yaw=state.yaw, pitch=state.pitch;
      let dist=(home?max(7.62,home.d*1.31,home.w*1.41):8.9)+1.47*max(0,1/aspect-1);
      const list=installed(s,preview),key=list.map(p=>[p.uid,p.id,p.x,p.z,p.w,p.d,p.h,p.rot,p.finish,p.secondary].join(':')).join('|');
      if(key!==furnitureKey){
        gfx.furnish(geometryOf(list));fixtures=list;furnitureKey=key;
      }
      if(!state.view&&!detailView?.active&&state.zoom===1){
        // Fit the cutaway on narrow screens, allowing fingertips the space
        // to reach even the frontmost marker without panning.
        const envelope=home?[[home.x0,0,home.z1],[home.x1,0,home.z1],[home.x0,home.high,home.z0],[home.x1,home.high,home.z0]]:
          [[-1.99,0,3.86],[1.96,0,3.86],[-1.92,2.30,-1.90],[1.92,2.30,-1.90]];
        for(let j=0;j<4;j++){
          const trial=camera(focus,yaw,pitch,dist,aspect);
          if(envelope.every(p=>{
            const point=project(trial.vp,...p,w,h);
            return point&&point[0]>16&&point[0]<w-16&&point[1]>12&&point[1]<h-19;
          }))break;
          dist*=1.058;
        }
      }
      view=state.view?(home?camera([home.middle,.56,home.z0-4.78],-.02,.097,5.14*clamp(state.zoom,.92,1.15),aspect,.71):
        camera([-.53,.25,-6.8],.04,.138,5.69*clamp(state.zoom,.95,1.10),aspect,.69)):
        detailView?.active?detailView.get(w,h,yaw,pitch):
        camera(focus,yaw,pitch,dist*state.zoom,aspect);
      const buff=[];
      const time=chill?0:t;
      // Ferry passes under the balcony without touching the save or the RNG.
      const fx=3.6*sin(time*.12)-.75, fz=home?home.z0-5.56:-6.94;
      const tide=home?(home.kind.view==='panorama'?-.15:.18):0;
      const seaworthy=!home||['terminal','panorama','garden'].includes(home.kind.view);
      if(seaworthy){
      box(buff,fx,-.628+tide,fz,.97,.17,.25,color('435461'),0,.095);
      box(buff,fx,-.487+tide,fz,.59,.145,.26,color('e2d5b6'),.04,.053);
      box(buff,fx-.042,-.407+tide,fz,.48,.031,.286,color('859586'),.05,.055);
      for(let j=0;j<4;j++)box(buff,fx-.211+j*.119,-.473+tide,fz+.134,.069,.056,.008,color('355560'),slot>2?.47:0,.006);
      for(let j=0;j<10;j++) {
        const x=fx-.43-j*.081,z=fz+sin(j*.83)*.16;
        box(buff,x,-.668+tide,z,.117,.012,.014,color('a8c1b5'),.21);
      }}
      const drops=wx==='drizzle'?10:wx==='thunder'?36:28;
      if(rain)for(let j=0;j<drops;j++){
        const cx=home?home.middle-home.ww*.48:-1.15, run=home?home.ww*.96:2.33;
        const x=cx+(j*43%233)/233*run,y=.33+((j*.431-time*(wx==='drizzle'?.39:.68)+2500)%1.65),z=home?home.z0-.081:-2.036;
        rod(buff,[x,y,z],[x-.026,y-.101,z],.0025,color('9ebcbd'),3,.28);
      }
      if(!home&&!preview)furniture(buff,s,lamp);
      if(!state.view) {
        const {x,z,heading}=state;
        const bedPose=!home&&!preview&&!walking&&state.picked?.id==='bed'&&window.__JUN_WALKER?.drawPosed;
        const shadY=!home&&z>3.34?-.083:.017;
        if(!bedPose)lathe(buff,x,shadY,z,[[.24,.002],[.18,.004],[0,.004]],color('4b4b3a'),0,18);
        const walker=window.__JUN_WALKER;
        const avatar=[];
        if(bedPose)
          walker.drawPosed(avatar,s.avatar,{x:-1.23,y:.337,z:-.67,yaw:0,scale:.85,time,action:'rest'});
        else if(!home&&!preview&&!walking&&state.picked?.id==='table'&&walker?.drawPosed&&abs(state.z-.955)<.16)
          walker.drawPosed(avatar,s.avatar,{x,z,yaw:heading,scale:.86,time,action:'sit'});
        else if(walker?.drawPosed)
          walker.drawPosed(avatar,s.avatar,{x,z,y:!home&&z>3.34?-.075:.009,yaw:heading,scale:.87,time:walking?state.phase:time,action:walking?'walk':'idle'});
        else {
          const old=state.oldAvatar || (state.oldAvatar={});
          Object.assign(old,{junX:x,junZ:z,heading,time,walkPhase:state.phase,walking});
          walker?.draw(avatar,old,'title');
          for(let i=0;i<avatar.length;i+=10) {
            avatar[i]=x+.87*(avatar[i]-x);avatar[i+1]=avatar[i+1]*.87+(home||z<=3.34?.009:-.075);
            avatar[i+2]=z+.87*(avatar[i+2]-z);
          }
        }
        if(!avatar.length){
          box(avatar,x,.71,z,.33,.61,.25,color('517671'),0,.068);
          lathe(avatar,x,1.13,z,[[0,-.11],[.12,-.082],[.148,0],[.119,.093],[0,.133]],color('ca9670'));
        }
        for(let i=0;i<avatar.length;i++)buff.push(avatar[i]);
      }
      gfx.frame(view,{slot,rain,lamp,cut:state.cut,view:state.view,windowOpen:state.windowOpen,time,morningFloor},buff);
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
      snapshot:()=>({...(home?{property:property.id}:{}),x:state.x,z:state.z,heading:state.heading,yaw:state.yaw,pitch:state.pitch,zoom:state.zoom,
        cut:state.cut,lamp:state.lamp,windowOpen:state.windowOpen,picked:state.picked?.id}),
      dispose(){
        dead=true;stop();observer?.disconnect();visibility?.disconnect();controller.abort();
        gfx.dispose();
      }
    };
  }
  window.__JUN_APARTMENT={mount};
})();
