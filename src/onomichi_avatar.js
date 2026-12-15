// Portrait and street model share original procedural geometry; no network assets.
// Each joint has a small local triangle list, tessellated only on wardrobe change.
(() => {
  'use strict';
  const {sin, cos, PI, max, min, sqrt} = Math;
  const navy = [.065,.087,.128], paper = [.97,.965,.925], coral = [.94,.245,.17];
  const brass = [1,.76,.28], water = [.14,.69,.69];
  const mix = (a, b, t) => a.map((v,i) => v + t * (b[i] - v));
  const shade = (c, f) => c.map(v => min(v * f, 1));
  const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const mild = () => media?.matches || window.__JUN_CORE?.getSave()?.settings?.flashLevel === 'mild';

  // Cross-sections run from foot to crown: [height, half-width, depth, z, x].
  // Smooth normals track the local slope. Faces wind outwards for GL culling.
  function shape(buf, color, rings, n = 8) {
    let prev;
    for (let r = 0; r < rings.length; r++) {
      const [y,w,d,z=0,x=0] = rings[r], next = [];
      const lo = rings[max(0,r-1)], hi = rings[min(rings.length-1,r+1)];
      const slope = (lo[1] + lo[2] - hi[1] - hi[2]) / max(.0001, 2*(hi[0]-lo[0]));
      for (let k = 0; k < n; k++) {
        const a = 2*PI*k/n, s = sin(a), c = cos(a);
        const nx = w ? s*d/w : 0, ny = w ? slope : (r ? 1 : -1), nz = w ? c : 0;
        const q = 1/(Math.hypot(nx,ny,nz) || 1);
        next.push([x+w*s,y,z+d*c,nx*q,ny*q,nz*q,...color,.055]);
      }
      if (prev) for (let k=0; k<n; k++) {
        const j = (k+1)%n;
        if (lo[1]) buf.push(...prev[k], ...prev[j], ...next[k]);
        if (w) buf.push(...next[k], ...prev[j], ...next[j]);
      }
      prev = next;
    }
  }
  function oval(buf, c, x,y,z,w,h,d, n=6) {
    shape(buf,c,[[y-h,0,0,z,x],[y-h*.48,w*.88,d*.88,z,x],[y+h*.32,w,d,z,x],[y+h,0,0,z,x]],n);
  }
  // Thin appliqués (seams, eye highlights, etc.) follow the curved garment/face.
  function patch(buf,col,...pts) {
    for(let i=2;i<pts.length;i++) {
      const [a,b,c] = [pts[0],pts[i-1],pts[i]];
      const front = (b[0]-a[0])*(c[1]-a[1]) >= (b[1]-a[1])*(c[0]-a[0]);
      for(const p of front ? [a,b,c] : [a,c,b]) buf.push(...p,0,0,1,...col,.1);
    }
  }
  function line(buf,col,r, ...p) {
    for(let i=1;i<p.length;i++) {
      const [x,y,z] = p[i-1], [u,v,w] = p[i];
      const f = r / (Math.hypot(u-x,v-y) || 1);
      const dx = (v-y)*f, dy = (x-u)*f;
      patch(buf,col,[x-dx,y-dy,z],[x+dx,y+dy,z],[u+dx,v+dy,w],[u-dx,v-dy,w]);
    }
  }
  function face(b, a, skin, hair, mood) {
    const dark = [.115,.096,.11], lip = mix(skin,[.38,.12,.1],.8);
    shape(b,skin,[[-.262,0,0,.068],[-.227,.124,.146,.06],[-.156,.213,.207,.03],
      [-.04,.257,.242,.012],[.1,.253,.24],[.222,.182,.165],[.266,0,0]],14);
    for(const side of [-1,1]) {
      oval(b,mix(skin,coral,.16),side*.251,-.047,.018,.04,.073,.045);
      const x = side*.10;
      // Slightly turned, warm umber irises. Project the decals to the surface.
      const dot = (c,X,Y,z,w,h,n=10) => {
        const points=[];
        for(let i=0;i<n;i++){
          const k=2*PI*i/n, dx=w*sin(k),dy=h*cos(k);
          points.push([X+dx,Y+dy,z-dx*side*.39+dy*.04]);
        }
        patch(b,c,...points);
      };
      const tired = mood === 'tired';
      if(a.faceAcc==='bags') dot(mix(skin,[.21,.15,.21],.29),x,-.076,.228,.044,.012);
      if(a.faceAcc==='blush') dot(mix(skin,coral,.57),side*.155,-.095,.199,.042,.023);
      const iris = mood === 'dopa' ? coral : dark;
      dot(iris,x,-.023,.241,.029,tired ? .021 : .04);
      dot(paper,x-.009,-.01,.246,.009,.009,6);
      line(b,mix(hair,dark,.68),.008,[side*.047,.061,.247],[x,.073,.231],[side*.152,.057,.202]);
      if(a.faceAcc==='glass' || a.faceAcc==='shades'){
        const shades = a.faceAcc==='shades', rim = shades ? brass : navy;
        const points = [[.026,.031,.278],[.142,.034,.255],[.18,.019,.23],[.17,-.04,.235],
          [.14,-.065,.253],[.069,-.065,.274],[.037,-.044,.279]].map(([u,v,w])=>[side*u,v,w]);
        if(shades) patch(b,navy,...points);
        line(b,rim,.009,...points,points[0]);
        line(b,shades ? [.4,.52,.63] : paper,.008,[side*.109,.015,.274],[side*.137,.015,.266]);
      }
    }
    if(a.faceAcc==='glass' || a.faceAcc==='shades')
      line(b,a.faceAcc==='glass'?navy:brass,.01,[-.035,.005,.28],[.035,.005,.28]);
    oval(b,mix(skin,coral,.12),0,-.071,.242,.026,.026,.034,5);
    if(a.faceAcc==='band') {
      line(b,[1,.9,.69],.02,[-.066,-.072,.252],[0,-.072,.285],[.066,-.072,.252]);
      line(b,[.81,.52,.34],.016,[-.019,-.072,.285],[0,-.072,.29],[.019,-.072,.285]);
    }
    const rise = mood==='tired' ? -.017 : mood==='dopa' ? .037 : .014;
    line(b,lip,.007,[-.046,-.143+rise,.239],[0,-.143,.247],[.046,-.143+rise,.239]);
  }

  function haircut(b,a,c) {
    const style = a.hairStyle, hat = a.hat;
    const long = style==='long', cropped = style==='buzz';
    const covered = ['cap','beanie','halows'].includes(hat);
    const crown = cropped || covered ? .279 : .316;
    const radius = cropped ? .26 : covered ? .271 : style==='mash' ? .303 : .289;
    const near = mix(c,paper,.055), deep = shade(c,.78);
    // Back and upper cap, with separate face-framing locks below the temple.
    shape(b,deep,[[long?-.43:-.203,0,0,-.112],[long?-.361:-.144,long ? .254:.214,.117,-.125],
      [.006,radius,.15,-.129],[.159,radius*.94,.17,-.079],[.23,.191,.118,-.059],[crown-.018,0,0]],10);
    shape(b,c,[[cropped ? .13:.105,radius*.92,.228,-.007],[.164,radius,.253,-.012],
      [crown-.041,radius*.73,.204,-.026],[crown,0,0,-.017]],12);
    if(!cropped) {
      for(const s of [-1,1]) {
        shape(b,shade(c,.87),[[long?-.33:-.073,0,0,.095,s*.225],[.053,.046,.086,.1,s*.235],
          [.153,.061,.102,.083,s*.209],[.223,0,0,.03,s*.209]],6);
      }
      // Variation comes from the part, curl length, silhouette and direction,
      // not just the swatch. Each lock tapers towards the cheek.
      for(let k=-3;k<=3;k++) {
        const x=k*.064, z=(covered ? .225 : .247)-x*x*1.9;
        const center = style==='center', messy=style==='messy';
        if(center && k===0) continue;
        const bend = center || long ? Math.sign(k)*.053 : messy ? -(k%2 ? .049:.026) : .008;
        const tip = center ? .152-.046*Math.abs(k) : style==='spiky' ? .115 :
          style==='mash' ? .089-.005*k*k : (messy ? .085+.032*sin(4.6*k+1):.124)-.007*k*k;
        shape(b,k%2?c:near,[[tip,0,0,z+.017,x+bend],[.148,.058,.036,z,x],
          [.219,.068,.045,z-.04,x*.85],[.272,0,0,z-.122,x*.65]],5);
      }
      if(style==='spiky' && !covered && hat!=='crown') for(let k=-3;k<=3;k++){
        const x=k*.067;
        shape(b,k%2?near:c,[[.188,.078,.132,-.026,x],[.36+.026*cos(k*4)-.008*k*k,0,0,.018,x*1.34+.017]],5);
      }
    }
    if(hat==='beanie' || hat==='halows' || hat==='cap') {
      const beanie=hat==='beanie', cloth = beanie ? [.24,.29,.64] : hat==='halows' ? [.99,.411,.104] : navy;
      shape(b,cloth,[[.122,.306,.299],[.224,.297,.274],[.303,.217,.202,-.009],[beanie ? .385:.337,0,0,-.035]],12);
      shape(b,beanie?shade(cloth,.77):hat==='halows'?paper:coral,
        [[.107,.309,.303],[.125,.317,.308],[beanie ? .192:.15,.317,.302]],12);
      if(beanie) oval(b,[.72,.76,.94],0,.374,-.042,.074,.075,.075,8);
      else {
        oval(b,hat==='halows'?cloth:coral,0,.125,.242,.244,.024,.175,10);
        patch(b,paper,[-.03,.211,.28],[0,.249,.258],[.03,.211,.28],[0,.178,.29]);
      }
    } else if(hat==='hachi') {
      shape(b,paper,[[.101,.302,.307],[.182,.306,.312]],14);
      oval(b,coral,0,.142,.317,.034,.034,.012,8);
      for(const s of [-1,1]) shape(b,paper,[[-.14,0,0,-.293,s*.139],[.139,.051,.035,-.289,0]],5);
    } else if(hat==='crown') {
      shape(b,brass,[[.213,.212,.206],[.236,.233,.237],[.304,.244,.253]],12);
      for(let k=0;k<7;k++){
        const x=sin(2*PI*k/7),z=cos(2*PI*k/7);
        shape(b,brass,[[.286,.104,.094,z*.203,x*.2],[.437,0,0,z*.268,x*.271]],5);
      }
      oval(b,coral,0,.308,.25,.039,.047,.02);
    }
  }
  function jacket(b, style, cloth, skin) {
    const dark=shade(cloth,.62), light=mix(cloth,paper,.15);
    const shirt=style==='apron'?paper:cloth;
    shape(b,mix(skin,coral,.17),[[.432,.105,.111],[.627,.097,.105]]);
    shape(b,shirt,[[-.031,.222,.149],[.025,.24,.16],[.185,.233,.167],
      [.355,.252,.178],[.444,.244,.154],[.505,.161,.118],[.517,0,0]],10);
    shape(b,dark,[[-.035,.227,.152],[.012,.245,.165]],10);
    if(style==='hoodie'){
      // Dropped hood with two-tone lining, ribbing and patch pocket.
      oval(b,light,0,.406,-.146,.24,.167,.109,10);
      shape(b,light,[[.441,.181,.142],[.478,.214,.164],[.531,.176,.14],[.536,.096,.096]],10);
      shape(b,dark,[[.518,.146,.127],[.54,.108,.105]],10);

      for(const s of [-1,1]){
        const x=s*.069;
        patch(b,dark,[0,.04,.18],[s*.144,.043,.148],[s*.144,.088,.148],
          [s*.088,.164,.175],[0,.164,.181]);
        line(b,light,.004,[s*.142,.092,.154],[s*.089,.164,.178]);
        line(b,paper,.008,[x,.468,.157],[x*1.06,.362,.177],[x*1.14,.265-(s*.016),.171]);
        line(b,brass,.012,[x*1.14,.265-(s*.016),.173],[x*1.16,.23-(s*.016),.174]);
      }
    } else if(style==='suit'){
      patch(b,paper,[-.117,.478,.142],[0,.49,.172],[.117,.478,.142],[0,.217,.183]);
      for(const s of [-1,1]) patch(b,light,[s*.105,.491,.143],[s*.18,.407,.122],
        [s*.119,.318,.16],[0,.212,.185]);
      patch(b,coral,[-.032,.468,.173],[.032,.468,.173],[0,.397,.186]);
      patch(b,coral,[0,.421,.186],[.029,.295,.19],[0,.238,.19],[-.029,.295,.19]);
      line(b,paper,.011,[.127,.315,.156],[.192,.328,.115]);
    } else if(style==='apron'){
      for(const s of [-1,1]) line(b,cloth,.021,[s*.13,.491,.139],[s*.119,.311,.161]);
      shape(b,cloth,[[-.073,.243,.177],[.181,.241,.18],[.314,.257,.189]],10);
      patch(b,cloth,[-.131,.371,.172],[0,.374,.192],[.131,.371,.172],[.136,.305,.177],
        [0,.272,.196],[-.136,.305,.177]);
      line(b,paper,.012,[-.112,.214,.175],[0,.214,.192],[.112,.214,.175]);
      line(b,water,.014,[.037,.317,.194],[.113,.317,.182]);
    } else if(style==='sukajan'){
      shape(b,brass,[[.443,.161,.143],[.478,.192,.151],[.537,.148,.123]]);
      line(b,brass,.013,[0,.011,.172],[0,.35,.189],[0,.486,.16]);
      for(const s of [-1,1]) {
        line(b,brass,.01,[s*.076,.301,.176],[s*.123,.281,.157],[s*.187,.345,.125]);
        line(b,paper,.008,[s*.092,.317,.165],[s*.124,.302,.162],[s*.166,.347,.142]);
      }
    } else if(style==='knit') {
      shape(b,dark,[[.43,.163,.145],[.495,.195,.147],[.552,.169,.125],[.558,.115,.113]],10);
      for(const y of [.158,.278])shape(b,mix(cloth,paper,.4),[[y,.248,.181],[y+.034,.251,.185]],10);
    } else {
      // Small abstract sun and wake printed on the tee.
      oval(b,brass,0,.269,.177,.08,.075,.013,10);
      for(const y of [.215,.252])line(b,paper,.01,[-.107,y,.17],[0,y,.194],[.11,y,.17]);
    }
  }

  function limb(side, a, cloth, skin, pants, shoe, sock) {
    const arm=[], wrist=[], thigh=[], shin=[], foot=[];
    const style=a.topStyle, type=a.shoeStyle, tee=style==='tee';
    const sleeve=style==='sukajan'?paper:style==='apron'?[.89,.89,.84]:cloth;
    const band=shade(cloth,.68);
    shape(arm,sleeve,[[tee?-.19:-.297,.081,.09,0,side*.031],[-.132,.1,.11,0,side*.022],
      [-.02,.105,.107],[.056,.082,.086],[.088,0,0]]);
    if(tee) shape(arm,skin,[[-.302,.062,.063,0,side*.03],[-.185,.071,.077,0,side*.03]]);
    shape(wrist,tee?skin:sleeve,[[-.246,.057,.061],[-.169,.075,.086],[-.048,.084,.091],[.027,.08,.085]]);
    if(!tee) shape(wrist,band,[[-.262,.057,.062],[-.21,.068,.075]]);
    oval(wrist,skin,0,-.306,0,.058,.091,.069);
    oval(wrist,skin,-side*.044,-.286,.042,.03,.046,.037,5);
    shape(thigh,pants,[[-.359,.094,.105],[-.284,.098,.11],[-.069,.114,.135],[.041,.105,.127]]);
    shape(shin,pants,[[-.196,.081,.091],[-.148,.096,.098],[-.04,.092,.103],[.035,.094,.11]]);
    shape(shin,mix(pants,paper,.147),[[-.212,.083,.096],[-.174,.093,.099]]);
    shape(shin,sock,[[-.334,.071,.084],[-.185,.072,.085]],6);
    const sandal=type==='sandal', tall=type==='boots'||type==='high', formal=type==='loafer';
    const sole=sandal ? shoe : (type==='boots'||formal ? navy : paper);
    shape(foot,sole,[[-.121,.087,.145,.044],[-.098,.104,.168,.046],[-.076,.104,.171,.046]],8);
    shape(foot,sandal?sock:shoe,[[-.082,.098,.159,.046],[-.036,.098,.157,.044],
      [sandal?-.012:.022,.087,.098,.006],[tall ? .094:.03,.084,.09]],8);
    if(sandal) shape(foot,shoe,[[-.07,.109,.054,.117],[-.003,.089,.062,.117],[.005,0,0,.105]]);
    else if(!formal) {
      for(const y of [-.025,.003])line(foot, type==='boots'?brass:paper,.008,
        [-.046,y,.142-y*1.53],[0,y,.154-y*1.53],[.046,y,.142-y*1.53]);
      if(tall)shape(foot,shade(shoe,.61),[[.065,.093,.101],[.096,.087,.093]]);
    }
    return {side,arm,wrist,thigh,shin,foot};
  }

  function tailor(look,mood) {
    const a={...window.__JUN_AVATAR.DEFAULT_AVATAR,...look};
    const color = id => {
      const raw=a[id];
      const hex = typeof raw==='string' && /^#[\da-f]{6}$/i.test(raw) ? raw : window.__JUN_AVATAR.DEFAULT_AVATAR[id];
      return window.__JUN_AVATAR.hexToRgb01(hex);
    };
    const hair=color('hairColor'), skin=color('skinColor'), cloth=color('topColor');
    const pants=color('bottomColor'), shoe=color('shoeColor'), head=[], torso=[];
    face(head,a,skin,hair,mood);
    haircut(head,a,hair);
    jacket(torso,a.topStyle,cloth,skin);
    const limbs=[-1,1].map(s=>limb(s,a,cloth,skin,pants,shoe,
      a.sockColor==='mismatch'?(s===1?[.219,.741,.972]:coral):color('sockColor')));
    return {head,torso,limbs};
  }

  // Pedestrians keep their individual palettes and directions. Shorter profiles
  // and fewer radial sections prevent the four background actors dominating CPU.
  function passer(n) {
    const head=[], torso=[], limbs=[], skin=[.95,.745,.583];
    shape(head,skin,[[-.241,0,0],[-.136,.212,.197],[.09,.226,.21],[.183,0,0]],6);
    shape(head,n.hair,[[.028,.234,.229,-.036],[.16,.244,.254,-.035],[.271,0,0]],6);
    // Keep named residents recognizable even when their schedule changes lane.
    if(n.name==='澪'){
      oval(head,n.hair,0,.064,-.217,.143,.139,.142);
      shape(torso,paper,[[.386,.16,.178],[.46,.171,.154]],6);
    } else if(n.name==='誠'){
      shape(head,navy,[[.11,.255,.267],[.184,.24,.241],[.287,0,0]],6);
      oval(head,navy,0,.118,.198,.186,.026,.162);
      shape(torso,[.124,.29,.255],[[-.065,.257,.183],[.217,.245,.181]],6);
    } else if(n.name==='律'){
      shape(head,n.hair,[[-.297,.183,.068,-.115],[.095,.226,.138,-.119]],6);
      line(torso,navy,.014,[-.134,.436,.143],[0,.196,.186],[.134,.436,.143]);
      oval(torso,navy,0,.185,.177,.114,.09,.087);
      oval(torso,water,0,.185,.251,.047,.044,.033,5);
    } else {
      if(n.axis==='x') shape(head,n.top,[[.112,.25,.258],[.245,.165,.181],[.291,0,0]],6);
      if(n.lane>0) shape(head,n.hair,[[-.287,.178,.061,-.113],[.092,.223,.11,-.113]],6);
    }
    for (const s of [-1,1]) line(head,navy,.015,[s*.083,-.056,.196],[s*.083,-.008,.196]);
    shape(torso,n.top,[[-.061,.237,.158],[.348,.251,.182],[.501,.113,.113]],6);
    for(const side of [-1,1]) {
      const arm=[], wrist=[], thigh=[], shin=[], foot=[];
      shape(arm,n.top,[[-.286,.078,.088,0,.03*side],[-.042,.108,.125],[.061,0,0]],4);
      shape(wrist,n.top,[[-.242,.058,.07],[.016,.081,.088]],4);
      shape(wrist,skin,[[-.372,.048,.057],[-.227,.067,.07]],4);
      shape(thigh,navy,[[-.328,.107,.112],[-.011,.122,.156]],5);
      shape(shin,navy,[[-.299,.088,.092],[.022,.108,.12]],5);
      shape(foot,(n.name ? n.name==='律' : n.lane>0) ? paper : navy,[[-.121,.105,.169,.057],[.012,.086,.121,.029]],5);
      limbs.push({side,arm,wrist,thigh,shin,foot});
    }
    return {head,torso,limbs};
  }
  const shadow=[], pointer=[];
  for(let i=0;i<16;i++) {
    shadow.push(0,0,0,0,1,0,.045,.055,.068,0);
    for(let j=i;j<=i+1;j++) {
      const a=PI*j/8;
      shadow.push(sin(a)*.398,0,cos(a)*.233,0,1,0,.138,.151,.166,0);
    }
  }
  shape(pointer,brass,[[-.142,0,0],[.043,.133,.133],[.101,0,0]],4);
  for(let i=9;i<pointer.length;i+=10)pointer[i]=.93;

  // Bake the joint poses directly into the renderer's interleaved dynamic mesh.
  // Angle around local X, followed by heading around Y; normals rotate too.
  function place(buf, part, yaw, pitch, x, y, z, scale) {
    const cr=cos(pitch),sr=sin(pitch),cy=cos(yaw),sy=sin(yaw);
    for(let i=0;i<part.length;i+=10) {
      const vx=part[i], vy=part[i+1], vz=part[i+2];
      const nx=part[i+3], ny=part[i+4], nz=part[i+5];
      const pz=vy*sr+vz*cr, normalZ=ny*sr+nz*cr;
      buf.push(x+scale*(vx*cy+pz*sy),y+scale*(vy*cr-vz*sr),z+scale*(pz*cy-vx*sy),
        nx*cy+normalZ*sy,ny*cr-nz*sr,normalZ*cy-nx*sy,part[i+6],part[i+7],part[i+8],part[i+9]);
    }
  }

  function pose(buf, rig, x, z, yaw, step, stride, breath, scale, portrait=false) {
    const cy=cos(yaw), sy=sin(yaw);
    const sway=sin(step)*stride;
    const shift=.018*sway, hip=.744-.046*sway*sway;
    const pitch=.034+stride*.061;
    const part = (mesh,dx,y,dz,tilt=0,turn=0) => {
      place(buf,mesh,yaw+turn,tilt,x+(dx*cy+dz*sy)*scale,.095+y*scale,
        z+(dz*cy-dx*sy)*scale,scale);
    };
    if(!portrait) part(shadow,.029,.011,.006);
    part(rig.torso,shift,hip+breath*.35,0,pitch,sway*.11);
    part(rig.head,shift,hip+.856+breath,pitch*.685,portrait?-.045:-.225,sway*.047);
    for(const l of rig.limbs) {
      const s=l.side, swing=s*sway;
      // Plant the stance foot. During the swing phase an analytic two-link
      // knee keeps the hip and shin joined even on the longest strides.
      const dz=swing*.262, lift=max(0,cos(step)*s)*stride;
      const dy=.124+lift*.136-hip;
      const kneeBend=sqrt(max(0,.317**2/(dy*dy+dz*dz)-.25));
      const ky=dy*.5+dz*kneeBend, kz=dz*.5-dy*kneeBend;
      const lx=s*.114+shift;
      part(l.thigh,lx,hip,0,Math.atan2(-kz,-ky));
      part(l.shin,lx,hip+ky,kz,Math.atan2(kz-dz,ky-dy));
      part(l.foot,lx,hip+dy,dz,-lift*swing*.42,s*.092);

      const ax=s*.258+shift, ay=hip+.419+breath*.5;
      const az=pitch*.42-swing*.027, armAngle=swing*.508+.094;
      part(l.arm,ax,ay,az,armAngle);
      part(l.wrist,ax+s*.031,ay-.278*cos(armAngle),az-.278*sin(armAngle),armAngle-.225-.185*stride);
    }
  }
  const outfits=Object.keys(window.__JUN_AVATAR.DEFAULT_AVATAR);
  const people=new WeakMap();
  let current, style;
  function draw(buf,state,mode) {
    const save=window.__JUN_CORE?.getSave();
    const look=save?.avatar || window.__JUN_AVATAR.DEFAULT_AVATAR;
    if(!style || outfits.some(k=>look[k]!==style[k])) {
      style={...look};
      current=tailor(style,'normal');
    }
    const calm=mild(), time=state.time;
    const stride=state.walking ? (calm ? .56:state.sprinting?1.12:1) : 0;
    const breath=calm||stride ? 0 : .009*sin(time*2.7);
    pose(buf,current,state.junX,state.junZ,state.heading,state.walkPhase*12,stride,breath,1);
    if(mode!=='title')place(buf,pointer,.5+time*(calm?0:.68),0,
      state.junX,2.493+(calm?0:.043*sin(time*3.75)),state.junZ,1);
  }
  function drawNPC(buf,n,t) {
    if(!people.has(n)) people.set(n,passer(n));
    const east=n.axis==='x', x=east?n.pos:n.lane, z=east?n.lane:n.pos;
    const yaw=n.name ? Math.atan2(-x,-z) : (east?PI/2:0)+(n.speed<0?PI:0);
    const height=n.name ? (n.name==='誠' ? .926 : .871) : (n.lane<0 ? .914 : .859);
    const stride=n.speed ? (mild() ? .4 : .675) : 0;
    pose(buf,people.get(n),x,z,yaw,t*6.1*Math.abs(n.speed)+n.lane,stride,0,height);
  }
  // Render the *same* outfit in the studio, even without a spare WebGL context.
  // A tiny depth buffer avoids painter's-order artifacts on limbs and collars.
  // Only wardrobe/mood changes need to rasterize, not ordinary HUD refreshes.
  const portraits = new Map();
  function renderPortrait(look,mood,facing) {
    if(typeof document === 'undefined')return '';
    const W=198, H=270, screen=document.createElement('canvas');
    screen.width=W; screen.height=H;
    const ctx=screen.getContext('2d');
    if(!ctx) return '';
    const img=ctx.createImageData(W,H), pixels=img.data;
    const depth=new Float32Array(W*H).fill(-Infinity);
    const mesh=[];
    const yaw=[.28,1.456,PI,-1.456][facing] ?? .28;
    pose(mesh,tailor(look,mood),0,0,yaw,.62,.195,0,1,true);
    const light = (i) => {
      const nx=mesh[i+3],ny=mesh[i+4],nz=mesh[i+5];
      return .71+.38*max(0,-.49*nx+.63*ny+.6*nz)+.24*max(0,nx-.47*nz);
    };
    for(let i=0;i<mesh.length;i+=30) {
      const ax=W*.5+mesh[i]*111, ay=H-3-mesh[i+1]*111;
      const bx=W*.5+mesh[i+10]*111, by=H-3-mesh[i+11]*111;
      const cx=W*.5+mesh[i+20]*111, cy=H-3-mesh[i+21]*111;
      const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(det>=-.0001)continue;
      const x0=max(0,Math.floor(min(ax,bx,cx))), x1=min(W-1,Math.ceil(max(ax,bx,cx)));
      const y0=max(0,Math.floor(min(ay,by,cy))), y1=min(H-1,Math.ceil(max(ay,by,cy)));
      const la=light(i), lb=light(i+10), lc=light(i+20);
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++) {
        const b=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
        const c=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/det, a=1-b-c;
        if(a<0 || b<0 || c<0)continue;
        const z=a*mesh[i+2]+b*mesh[i+12]+c*mesh[i+22], k=y*W+x;
        if(depth[k]>=z)continue;
        depth[k]=z;
        const l=255*(a*la+b*lb+c*lc);
        for(let rgb=0;rgb<3;rgb++)pixels[k*4+rgb]=mesh[i+6+rgb]*l;
        pixels[k*4+3]=255;
      }
    }
    ctx.putImageData(img,0,0);
    return screen.toDataURL();
  }

  function portrait(look,mood,width,height,facing=0) {
    const key=JSON.stringify([mood,facing,...outfits.map(k=>look?.[k])]);
    if(!portraits.has(key)) {
      const png=renderPortrait(look,mood,facing);
      if(!png)return '';
      if(portraits.size>=6)portraits.delete(portraits.keys().next().value);
      portraits.set(key,png);
    }
    return `<svg viewBox="0 0 198 270" width="${Number(width)}" height="${Number(height)}" aria-hidden="true">
      <ellipse cx="99" cy="256" rx="55" ry="8" fill="#101e2c" opacity=".28"/>
      <image width="198" height="270" href="${portraits.get(key)}"/>
    </svg>`;
  }
  window.__JUN_WALKER = {draw,drawNPC,portrait};
})();
