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
        const gloss = .946+.045*sin(r*1.67+a*2.45)+.022*c;
        next.push([x+w*s,y,z+d*c,nx*q,ny*q,nz*q,...shade(color,gloss),.02]);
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
  const faceRings=[[-.267,0,0,.045],[-.242,.098,.124,.042],[-.215,.149,.165,.04],
    [-.169,.187,.186,.028],[-.103,.217,.207,.013],[-.038,.229,.212,.01],
    [.025,.224,.211,.009],[.112,.217,.204,.004],[.188,.184,.175,-.007],[.239,.113,.115,-.018],[.268,0,0,-.018]];
  function faceSection(y) {
    let i=1;
    while(i<faceRings.length-1&&faceRings[i][0]<y)i++;
    const lo=faceRings[i-1],hi=faceRings[i], t=(y-lo[0])/(hi[0]-lo[0]);
    return [lo[1]+(hi[1]-lo[1])*t,lo[2]+(hi[2]-lo[2])*t,lo[3]+(hi[3]-lo[3])*t];
  }
  function face(b, a, skin, hair, mood) {
    const cheekStart=b.length;
    shape(b,skin,faceRings,18);
    // A diffuse cheek tint lives in the sculpted surface. The selected blush
    // accessory still adds its own, brighter accent.
    for(let i=cheekStart;i<b.length;i+=10) {
      const [x,y,z]=[b[i],b[i+1],b[i+2]];
      const glow=max(0,1-((Math.abs(x)-.141)/.081)**2-((y+.108)/.083)**2)
        *min(1,max(0,(z-.055)/.136));
      b[i+6]=min(1,b[i+6]+.048*glow);
      b[i+7]*=1-.075*glow;
      b[i+8]*=1-.052*glow;
    }
    // Curved decals remain seated on the cheek and eyelids as the body turns.
    const profile=(x,y)=>{
      const [w,d,z]=faceSection(y);
      return z+d*sqrt(max(0,1-(x/w)**2));
    };
    const p=(x,y,depth=.005)=>[x,y,profile(x,y)+depth];
    const ovalPatch=(color,cx,cy,w,h,tilt=0,z=.006)=>{
      const center=p(cx,cy,z), edge=[];
      for(let i=0;i<=10;i++) {
        const f=2*PI*i/10, dx=w*cos(f);
        edge.push(p(cx+dx,cy+h*sin(f)+tilt*dx,z));
      }
      for(let i=0;i<edge.length-1;i++)patch(b,color,center,edge[i],edge[i+1]);
    };
    const shadowTone=mix(skin,[.29,.14,.16],.29);
    const upper=mix(hair,[.084,.045,.042],.58), lower=mix(skin,[.36,.14,.13],.46);
    for(const s of [-1,1]){
      const x=s*.102, y=-.034, tired=mood==='tired';
      // Upper helix arches back toward the scalp; the lobe meets the jaw.
      shape(b,skin,[[-.135,0,0,-.038,s*.221],[-.116,.025,.024,-.035,s*.229],
        [-.080,.030,.035,-.044,s*.235],[-.043,.023,.031,-.054,s*.229],
        [-.021,0,0,-.057,s*.219]],8);
      oval(b,mix(skin,[.48,.23,.19],.33),s*.249,-.074,-.016,.012,.025,.008,7);
      if(a.faceAcc==='blush')ovalPatch(mix(skin,[.8,.4,.33],.46),s*.147,-.108,.046,.026,s*.14);
      if(a.faceAcc==='bags')ovalPatch(mix(skin,[.35,.23,.27],.32),x,-.076,.041,.011,s*.10);
      // The lid, iris and small glint sit close to the face rather than above it.
      ovalPatch(shadowTone,x,y,.045,tired?.015:.021,s*.075);
      ovalPatch([.77,.754,.717],x,y-.002,.036,tired?.009:.014,s*.075,.007);
      const iris=mood==='dopa'?coral:[.247,.151,.108], pupilX=x-s*.003;
      ovalPatch(iris,pupilX,y-.001,.013,tired?.0085:.013,0,.0088);
      ovalPatch([.06,.043,.041],pupilX,y-.001,.0074,tired?.007:.010,0,.0105);
      ovalPatch([.97,.95,.90],pupilX-.003,y+.003,.0037,.0037,0,.0119);
      line(b,upper,.0036,p(s*.058,y+.001,.010),p(s*.081,y+(tired?.007:.012),.010),
        p(s*.109,y+(tired?.007:.015),.010),p(s*.144,y+.002,.009));
      line(b,upper,.007,p(s*.055,.031),p(s*.094,.046),p(s*.124,.043),p(s*.153,.028));
      if(a.faceAcc==='glass'||a.faceAcc==='shades'){
        const ends=[[.037,.005],[.069,.018],[.136,.014],[.176,-.008],[.169,-.065],[.141,-.081],[.067,-.078],[.046,-.057]];
        const rim=ends.map(([u,v])=>p(s*u,v,.032));
        if(a.faceAcc==='shades')patch(b,navy,...rim);
        line(b,a.faceAcc==='glass'?[.095,.072,.066]:mix(hair,brass,.58),.007,...rim,rim[0]);
        line(b,a.faceAcc==='shades'?[.38,.45,.49]:[.72,.67,.58],.004,p(s*.088,.006,.036),p(s*.136,-.004,.036));
      }
    }
    // Small sculpted planes, not a sphere pasted to the face.
    const tip=p(0,-.097,.027), bridge=p(0,-.015,.006);
    const left=p(-.030,-.104,.009), right=p(.030,-.104,.009), bottom=p(0,-.122,.011);
    patch(b,mix(skin,[1,.83,.69],.24),bridge,left,tip);
    patch(b,mix(skin,[.61,.31,.22],.18),bridge,tip,right);
    patch(b,mix(skin,[.49,.21,.16],.22),left,bottom,right,tip);
    if(a.faceAcc==='band'){
      line(b,[.94,.77,.56],.012,p(-.056,-.099,.018),p(0,-.092,.040),p(.056,-.099,.018));
      line(b,[.77,.49,.32],.008,p(-.014,-.092,.039),p(0,-.092,.043),p(.014,-.092,.039));
    }
    if(a.faceAcc==='glass'||a.faceAcc==='shades')
      line(b,[.11,.085,.07],.006,p(-.04,-.019,.034),p(0,-.014,.034),p(.04,-.019,.034));
    const curl=mood==='dopa'?.011:mood==='tired'?-.006:.004;
    const l=p(-.048,-.168+curl,.008), r=p(.048,-.168+curl,.008);
    patch(b,lower,l,p(-.015,-.163,.01),p(0,-.165,.013),p(.015,-.163,.01),r,p(0,-.181,.013));
    line(b,mix(skin,[.37,.112,.114],.68),.0032,l,p(0,-.173,.016),r);
  }

  function haircut(b,a,c) {
    const style=a.hairStyle, hat=a.hat, covered=['cap','beanie','halows'].includes(hat);
    const long=style==='long', buzz=style==='buzz', center=style==='center';
    const spiky=style==='spiky', messy=style==='messy', mash=style==='mash';
    const loose=messy&&!covered;
    // Continuous scalp with a shaped hairline and raised sections around its part.
    // The section ends match at the nape, so there is no separate helmet layer.
    const n=20, rows=7;
    const base=covered?.247:buzz?.232:mash?.261:.255;
    const cap=(i,j)=>{
      const u=2*PI*i/n, front=max(0,cos(u)), back=max(0,-cos(u));
      const fringe=sin(3*u+.25)*sin(4*u-.18);
      const low=-.159-.043*back+(buzz?.332:center?.287:mash?.217:.263)*front**2.4
        +front*(buzz?0:messy?.037*fringe:center?.057*max(0,cos(5*u))**4:-.018*sin(u*5))
        -(long?.27*back+.13*absSin(u):0)
        +(loose ? back*(.013*sin(3*u+.8)-.018*cos(5*u-.7))
          +.020*max(0,1-Math.abs(cos(u))/.43)**2 : 0);
      const t=j/rows, crown=covered?.279:buzz?.276:spiky?.348:.315;
      const y=low+(crown-low)*t;
      const spread=[.93,1.006,1.023,.94,.77,.60,.375,0][j];
      const ridge=loose ? .011*sin(4*u-2.2*t)+.018*cos(3*u+2*t-.9)
        : (sin(5*u+t*.92)*.015+cos(8*u-t)*.009)*(buzz?.27:1);
      const skull=.25*sqrt(max(0,1-(max(0,y)/.289)**2));
      const z=(-.024+.018*front*(loose?1-t**4:1))*t, drop=(!buzz&&!center?.015:0)*t;
      let w=max((base+ridge)*spread,skull), d=w*.993+.016*(1-t);
      // Stay outside the sculpted temples as the local shell tapers. A broad
      // rear ridge and broken nape show locks without adding a helmet layer.
      if(loose&&y<.268) {
        const [sw,sd,sz]=faceSection(y);
        w=max(w,sw+.014+drop*.6);
        d=max(d,sd+.012+(sz-z)*cos(u));
      }
      const lobe=loose?.47+.39*cos(3*u+2*t-.9)+.10*sin(6*u-2*t):.5+.5*sin(7*u+3*t);
      const col=mix(shade(c,.73+.31*t),paper,(loose?.053:buzz?.046:.076)*lobe);
      const nx=sin(u)*cos(PI*.5*t),nz=cos(u)*cos(PI*.5*t),ny=sin(PI*.5*t);
      return [sin(u)*w+drop,y,z+cos(u)*d,nx,ny,nz,...col,.025];
    };
    const absSin=u=>Math.abs(sin(u));
    for(let j=1;j<=rows;j++)for(let i=0;i<n;i++) {
      const a=cap(i,j-1), b0=cap((i+1)%n,j-1), c0=cap(i,j), d=cap((i+1)%n,j);
      b.push(...a,...b0,...c0);
      if(j<rows)b.push(...c0,...b0,...d);
    }
    if(!buzz&&!covered&&(long||spiky||messy||center)) {
      for(let i=-2;i<=2;i++) {
        const x=i*.089, tip = long ? -.19 - .04*Math.abs(i) : spiky ? .135+absSin(i*3.1)*.087
          : center ? .102+.035*(2-Math.abs(i)) : .077+.019*sin(i*4);
        if(center&&i===0) continue;
        if(long&&Math.abs(i)<2) continue;
        const z=.243-x*x*1.8;
        const flick=(center||long)?Math.sign(i)*.028:-.031;
        const pts=spiky?[[.169,.049,.054,z*.92,x],[.25,.043,.055,z*.83,x+.019],[.353+.029*sin(i*3.3),0,0,z*.63,x+.09]]:
          [[tip,0,0,z-.014,x+flick],[tip+.064,.032,.036,z-.019,x],[.22,.05,.041,z-.049,x*.88],[.278,0,0,z-.119,x*.83]];
        shape(b,mix(c,paper,.037+(i+2)*.008),pts,7);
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
    shape(b,mix(skin,coral,.10),[[.448,.097,.104],[.514,.095,.091],[.585,.07,.077],[.693,.068,.075],[.712,.08,.081]],12);
    shape(b,shirt,[[-.048,.204,.147,-.006],[.016,.228,.158,-.004],[.083,.226,.166],
      [.164,.211,.153],[.222,.209,.148,-.003],[.291,.224,.16], [.366,.248,.165,-.006],
      [.414,.252,.154,-.014],[.46,.228,.143,-.012],[.496,.185,.126],[.519,.066,.073],[.522,0,0]],12);
    // Side folds and laundering marks are woven into the same surface.
    for(const side of [-1,1]){
      line(b,dark,.005,[side*.191,.037,.103],[side*.161,.069,.129],[side*.192,.081,.105]);
      line(b,light,.004,[side*.205,.35,.106],[side*.182,.377,.126],[side*.165,.365,.134]);
    }
    shape(b,dark,[[-.035,.227,.152],[.012,.245,.165]],10);
    if(style==='hoodie'){
      // The hood hangs between the shoulder blades, not across both sleeves.
      // Keep the neck opening forward and let the cloth taper down to one fold.
      shape(b,mix(cloth,paper,.061),[[.228,0,0,-.179,.013],
        [.284,.081,.052,-.171,.011],[.358,.128,.084,-.168,.005],
        [.427,.166,.101,-.151,-.007],[.484,.141,.074,-.137,-.008],
        [.524,0,0,-.104,-.002]],8);
      shape(b,mix(cloth,paper,.088),[[.441,.156,.103,.032],[.478,.171,.127,.033],
        [.531,.136,.111,.029],[.536,.096,.078,.018]],10);
      shape(b,dark,[[.518,.124,.111,.017],[.54,.103,.088,.017]],10);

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
    // Broader cloth over the upper arm, tapered into the shoulder socket.
    // Keep the socket, elbow and joint overlap unchanged.
    if(style==='hoodie') shape(arm,sleeve,[[-.297,.081,.09,0,side*.031],[-.141,.096,.104,0,side*.024],
      [-.058,.100,.104,-.004,side*.013],[.042,.074,.081,-.003],[.088,0,0]]);
    else shape(arm,sleeve,[[tee?-.19:-.297,.081,.09,0,side*.031],[-.132,.1,.11,0,side*.022],
      [-.02,.105,.107],[.056,.082,.086],[.088,0,0]]);
    if(tee) shape(arm,skin,[[-.302,.062,.063,0,side*.03],[-.185,.071,.077,0,side*.03]]);
    shape(wrist,tee?skin:sleeve,[[-.246,.057,.061],[-.169,.075,.086],[-.048,.084,.091],[.027,.08,.085]]);
    if(!tee) shape(wrist,band,[[-.262,.057,.062],[-.21,.068,.075]]);
    shape(wrist,skin,[[-.361,0,0,.013],[-.347,.037,.024,.008],[-.309,.049,.035],
      [-.278,.048,.038],[-.243,.04,.041]],10);
    oval(wrist,skin,-side*.039,-.286,.022,.024,.041,.026,8);
    for(const off of [-.026,-.009,.008,.024]) {
      line(wrist,mix(skin,[.58,.32,.23],.25),.0025,[off,-.332,.035],[off*.94,-.349+.07*Math.abs(off),.029]);
    }
    shape(thigh,pants,[[-.462,.084,.087],[-.396,.089,.103],[-.299,.095,.097],
      [-.186,.104,.112],[-.074,.119,.131,-.011],[.045,.107,.124,-.003]],9);
    shape(shin,pants,[[-.355,.069,.073],[-.317,.076,.082],[-.215,.079,.089],[-.131,.087,.092,-.009],
      [-.053,.086,.101,-.008],[.03,.087,.096]],9);
    const thread=mix(pants,paper,.19);
    shape(shin,mix(pants,paper,.132),[[-.366,.072,.08],[-.346,.077,.082]],9);
    shape(shin,sock,[[-.447,.066,.073],[-.332,.068,.076]],8);
    line(thigh,thread,.0035,[side*.043,-.389,.097],[side*.056,-.279,.08],[side*.063,-.159,.09]);
    line(shin,thread,.0034,[side*.045,-.084,.082],[side*.038,-.22,.084],[side*.04,-.339,.077]);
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
    // About 6.6 heads tall, with all existing hats and features scaled together.
    for(let i=0;i<head.length;i+=10){
      head[i]*=.657;head[i+1]*=.608;head[i+2]*=.664;
    }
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
      const cut=n.hairStyle;
      if(cut==='bun')oval(head,n.hair,0,.139,-.236,.112,.105,.103,8);
      else if(cut==='bob'||cut==='long')shape(head,n.hair,
        [[cut==='long'?-.36:-.222,.166,.086,-.119],[-.025,.244,.121,-.092],[.118,.224,.16,-.075]],8);
      else if(cut==='wavy')for(const side of [-1,1])
        oval(head,n.hair,side*.155,.084,.08,.105,.102,.13,8);
      else if(!cut&&n.lane>0)shape(head,n.hair,[[-.287,.178,.061,-.113],[.092,.223,.11,-.113]],6);
      if(n.accessory==='cap'||(!cut&&n.axis==='x')){
        shape(head,n.top,[[.112,.25,.258],[.245,.165,.181],[.291,0,0]],8);
        oval(head,shade(n.top,.82),0,.119,.211,.203,.021,.124,8);
      } else if(n.accessory==='bandana'){
        shape(head,coral,[[.065,.238,.257],[.122,.261,.259]],10);
        oval(head,shade(coral,.67),.217,.108,-.06,.085,.045,.044);
      } else if(n.accessory==='glasses'){
        for(const side of [-1,1])line(head,brass,.011,[side*.029,.018,.221],[side*.126,.018,.208],
          [side*.142,-.044,.222],[side*.045,-.051,.222],[side*.029,.018,.221]);
        line(head,brass,.008,[-.03,.009,.23],[.03,.009,.23]);
      }
      if(n.accessory==='satchel'){
        line(torso,brass,.014,[-.165,.453,.14],[.096,.12,.167]);
        oval(torso,[.308,.164,.08],.141,.107,.171,.103,.105,.059,8);
      } else if(n.accessory==='scarf'){
        const thread=[.68,.28,.16];
        shape(torso,thread,[[.441,.169,.122],[.527,.128,.137],[.575,.088,.101]],8);
        line(torso,thread,.031,[.067,.48,.134],[.083,.304,.188],[.062,.197,.18]);
      } else if(n.accessory==='vest'){
        for(const side of [-1,1]){
          line(torso,brass,.025,[side*.108,.436,.16],[side*.118,.147,.17]);
          line(torso,brass,.016,[side*.041,.114,.184],[side*.185,.114,.138]);
        }
      }
    }
    for (const s of [-1,1]) line(head,navy,.015,[s*.083,-.056,.196],[s*.083,-.008,.196]);
    for(let i=0;i<head.length;i+=10){
      head[i]*=.692;head[i+1]*=.647;head[i+2]*=.682;
    }
    shape(torso,skin,[[.463,.094,.098],[.592,.07,.077],[.697,.069,.081]],8);
    shape(torso,n.top,[[-.061,.237,.158],[.348,.251,.182],[.501,.113,.113]],6);
    for(const side of [-1,1]) {
      const arm=[], wrist=[], thigh=[], shin=[], foot=[];
      shape(arm,n.top,[[-.286,.078,.088,0,.03*side],[-.042,.108,.125],[.061,0,0]],4);
      shape(wrist,n.top,[[-.242,.058,.07],[.016,.081,.088]],4);
      shape(wrist,skin,[[-.372,.048,.057],[-.227,.067,.07]],4);
      shape(thigh,navy,[[-.438,.087,.094],[.031,.107,.138]],5);
      shape(shin,navy,[[-.428,.071,.076],[.022,.108,.12]],5);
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

  // Local X rotation after local Z roll, followed by the actor's heading.
  // Normals use the same orthonormal transform as positions.
  function place(buf,part,yaw,pitch,x,y,z,scale,roll=0,lie=false) {
    const angle=lie ? pitch-PI/2 : pitch;
    const cp=cos(angle),sp=sin(angle),cy=cos(yaw),sy=sin(yaw),cr=cos(roll),sr=sin(roll);
    const m00=cy*cr+sy*sp*sr,m01=-cy*sr+sy*sp*cr,m02=sy*cp;
    const m10=cp*sr,m11=cp*cr,m12=-sp;
    const m20=-sy*cr+cy*sp*sr,m21=sy*sr+cy*sp*cr,m22=cy*cp;
    for(let i=0;i<part.length;i+=10) {
      const a=part[i],b=part[i+1],c=part[i+2],nx=part[i+3],ny=part[i+4],nz=part[i+5];
      buf.push(x+scale*(m00*a+m01*b+m02*c),y+scale*(m10*a+m11*b+m12*c),z+scale*(m20*a+m21*b+m22*c),
        m00*nx+m01*ny+m02*nz,m10*nx+m11*ny+m12*nz,m20*nx+m21*ny+m22*nz,part[i+6],part[i+7],part[i+8],part[i+9]);
    }
  }

  // Exact two-link solve. Use the projected bend-plane vector, so the knee
  // points toward the toes and the elbows can fold naturally around a prop.
  function solve(a,b,upper,lower,hint) {
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const target=Math.hypot(dx,dy,dz)||.0001;
    const t=min(upper+lower-.0001,max(.0001,target));
    const nx=dx/target, ny=dy/target, nz=dz/target;
    const along=(upper*upper-lower*lower+t*t)/(2*t), h=sqrt(max(0,upper*upper-along*along));
    const dot=hint[0]*nx+hint[1]*ny+hint[2]*nz;
    const sx=hint[0]-dot*nx,sy=hint[1]-dot*ny,sz=hint[2]-dot*nz,q=h/(Math.hypot(sx,sy,sz)||1);
    return [[a[0]+along*nx+sx*q,a[1]+along*ny+sy*q,a[2]+along*nz+sz*q],
      [a[0]+t*nx,a[1]+t*ny,a[2]+t*nz]];
  }
  // One foot rolls off its toe; the other swings on a smooth lifted arc.
  // The stance phase is linear in *distance*, not a sinusoidal sliding foot.
  function contact(phase, range, lift, duty) {
    if(phase<duty) return [range*(.5-phase/duty), 0, -.13*(phase/duty)**5];
    const t=(phase-duty)/(1-duty), ease=t*t*(3-2*t);
    return [range*(ease-.5),lift*sin(PI*t)**2,-.31*sin(2*PI*t)];
  }
  const phone=[], bowl=[];
  shape(phone,[.034,.042,.049],[[-.18,.041,.012],[.01,.041,.012]],10);
  patch(phone,[.34,.57,.66],[-.033,-.163,.012],[.033,-.163,.012],[.033,-.008,.012],[-.033,-.008,.012]);
  shape(bowl,[.18,.34,.36],[[-.053,0,0],[-.051,.056,.054],[-.031,.086,.08],[0,.109,.101],[.014,.11,.102]],14);
  shape(bowl,[.92,.781,.56],[[.01,.102,.093],[.021,.088,.068],[.029,0,0]],14);

  function pose(buf,rig,x,z,yaw,phase,stride,breath,scale,{portrait=false, action='idle',floor=.095,time=0,run=0,npc=false,castShadow=false,ride=null}={}) {
    const cy=cos(yaw),sy=sin(yaw);
    const sit=action==='sit'||action==='food'||action==='phone', lie=action==='rest';
    const swing=sin(phase*2*PI)*stride;
    const shift=.022*swing+(sit||lie ? 0 : .013*(1-stride));
    const hip=sit?.497:.955-stride*(.028+.061*run+.019*cos(phase*4*PI));
    const lean=sit?.12:.012+stride*(.047+.097*run);
    const part=(mesh,dx,y,dz,tilt=0,turn=0,roll=0)=>{
      const yy=lie?.249+dz:y, zz=lie?.94-y:dz;
      place(buf,mesh,yaw+turn,tilt,x+(dx*cy+zz*sy)*scale,floor+yy*scale,
        z+(zz*cy-dx*sy)*scale,scale,roll,lie);
    };
    const bone=(mesh,a,b)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
      part(mesh,...a,Math.atan2(-dz,-dy),0,Math.atan2(dx,Math.hypot(dy,dz)));
    };
    if(action==='bicycle'&&ride?.saddle&&ride?.hands&&ride?.pedals){
      // Project the same clothing rig onto the saddle, two pedals and
      // handle grips. This path is opt-in; walking and indoor poses retain
      // their original IK targets. The bike and rider share a signed lean.
      const cant=ride.lean||0, c=cos(cant),s=sin(cant);
      const body=(v)=>[v[0]*c+v[1]*s,v[1]*c-v[0]*s,v[2]];
      const saddle=ride.saddle, hipY=saddle[1]+.059, hipZ=saddle[2]+.042;
      const lean=.47;
      const paintPart=(mesh,v,tilt=0,turn=0,roll=0)=>part(mesh,...body(v),tilt,turn,roll-cant);
      paintPart(rig.torso,[0,hipY-.019,hipZ+.067],lean);
      paintPart(rig.head,[0,hipY+.668,hipZ+.31],-.11);
      for(let i=0;i<rig.limbs.length;i++){
        const limb=rig.limbs[i],sid=limb.side,index=sid>0?1:0,pedal=ride.pedals[index],grasp=ride.hands[index];
        const hip=[sid*.099,hipY,hipZ];
        const foot=[pedal[0],pedal[1]+.108,pedal[2]-.06];
        const [knee,ankle]=solve(hip,foot,.428,.427,[sid*.13,0,1]);
        bone(limb.thigh,body(hip),body(knee));bone(limb.shin,body(knee),body(ankle));
        paintPart(limb.foot,ankle,-.06,sid*.046);
        const shoulder=[sid*.228,hipY+.362,hipZ+.306];
        const [elbow,wrist]=solve(shoulder,[grasp[0],grasp[1]+.012,grasp[2]-.013],.278,.248,[sid*.46,-.35,-.25]);
        bone(limb.arm,body(shoulder),body(elbow));bone(limb.wrist,body(elbow),body(wrist));
      }
      return;
    }
    if(castShadow) {
      // Feather the apparent contact on the ground; no moving ellipse in interiors.
      part(shadow,.013,.006,.006);
    }
    part(rig.torso,shift,hip+breath*.23,0,lean,swing*.11,swing*.034);
    part(rig.head,shift+.006,hip+.741+breath,lean*.41,
      (portrait?.005:-.154)+(action==='phone'?.31:action==='food'?.16:0)+.029*swing,swing*.06,-swing*.025);
    for(const l of rig.limbs) {
      const s=l.side, q=(phase+(s===1?.5:0))%1;
      const range=(.65+.31*run)*stride;
      const [stepZ,lift,pitch]=contact(q,range,(.115+.133*run)*stride,.64-.13*run);
      const socket=[s*.104+shift,hip,0];
      const rock=sit||lie?0:pitch*stride;
      // Support points of the sole keep heel/toe rotations above the floor.
      const direction=Math.sign(rock);
      const base=max(.121*cos(rock)+(.044+direction*.145)*sin(rock),
        .098*cos(rock)+(.046+direction*.168)*sin(rock))+.001;
      const shoe=[s*.119,sit?.125:base+lift,sit?.412:(lie?.034:stepZ)];
      const [knee,ankle]=solve(socket,shoe,.428,.427,[0,0,1]);
      bone(l.thigh,socket,knee);
      bone(l.shin,knee,ankle);
      // Laces/sole track the planted ankle; toe-up at landing, toe-down at release.
      part(l.foot,...ankle,rock,s*.071);
      const shoulder=[s*.242+shift,hip+.411,lean*.37];
      const task=action==='phone'&&s===1 || action==='food'&&s===1;
      const grasp=sit&&task ? (action==='phone'
        ? [.091,hip+.215,.295] : [.071,hip+.273+.015*sin(time*2.1),.371])
        : sit ? [s*.145,hip+.121,.284] : lie ? [s*.317,hip-.118,.022]
        : [s*(.272+.023*stride)+shift,hip-.115+(.055+.115*run)*Math.abs(swing),s*swing*(.227+.094*run)+.034-s*.019*(1-stride)];
      // Solved to the wrist pivot plus the remaining short forearm/hand segment.
      const armLen=npc?.272:.278, foreLen=npc?.238:.248;
      const [elbow,wrist]=solve(shoulder,grasp,armLen,foreLen,[s*.30,-.17,-1]);
      bone(l.arm,shoulder,elbow);
      bone(l.wrist,elbow,wrist);
      if(task) {
        if(action==='phone')part(phone,wrist[0]-.02,wrist[1]+.115,wrist[2]+.039,.57,PI-.15,-.18);
        else part(bowl,wrist[0]-.035,wrist[1]+.016,wrist[2]+.055,0);
      }
    }
  }

  const outfits=Object.keys(window.__JUN_AVATAR.DEFAULT_AVATAR);
  const people=new WeakMap(), gait=new WeakMap(), rigs=new Map();
  const key=(look,mood)=>JSON.stringify([mood,...outfits.map(k=>look?.[k])]);
  function wardrobe(look,mood='normal') {
    const id=key(look,mood);
    if(!rigs.has(id)){
      if(rigs.size>=6)rigs.delete(rigs.keys().next().value);
      rigs.set(id,tailor(look,mood));
    }
    return rigs.get(id);
  }
  let current, style;
  function draw(buf,state,mode) {
    const save=window.__JUN_CORE?.getSave();
    const look=save?.avatar || window.__JUN_AVATAR.DEFAULT_AVATAR;
    if(!style || outfits.some(k=>look[k]!==style[k])) {
      style={...look};
      current=wardrobe(style);
    }
    const calm=mild(),time=Number.isFinite(state.time)?state.time:0;
    const {junX:x,junZ:z,heading}=state;
    if(!gait.has(state)) {
      // A caller may supply one snapshot per frame. Seed its first pose
      // from the legacy phase; persistent actors then use travelled distance.
      const walking=state.walking&&Number.isFinite(state.walkPhase);
      const turns=walking?state.walkPhase*12/(2*PI)*(calm?.79:1):0;
      gait.set(state,{x,z,time,yaw:heading,phase:(turns%1+1)%1,
        stride:walking?(calm?.43:.92):0,run:walking&&state.sprinting?1:0});
    }
    const g=gait.get(state), dt=min(.07,max(0,time-g.time));
    const travel=Math.hypot(x-g.x,z-g.z), reset=travel>2.5||time<g.time;
    const speed=reset||!dt?0:travel/dt;
    const want=state.walking?min(1,speed/4.4):0;
    const blend=1-Math.exp(-12*dt);
    g.stride=reset?0:g.stride+((calm?want*.43:want)-g.stride)*blend;
    const run=state.sprinting?1:0;
    g.run=reset?0:g.run+(run-g.run)*blend;
    const turn=heading-g.yaw;
    g.yaw=reset?heading:g.yaw+Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-18*dt));
    if(reset)g.phase=0;
    // Preserve the traversal speed of the game. The travel-driven walk caps
    // cadence at a readable pace even during the legacy rapid town movement.
    if(g.stride>.015)g.phase=(g.phase+min(travel/(1.1+.55*g.run),dt*(1.88+.71*g.run))*(calm?.79:1))%1;
    const breath=calm||g.stride>.045 ? 0 : .007*sin(time*2.3);
    pose(buf,current,x,z,g.yaw,g.phase,g.stride,breath,1,{run:g.run,castShadow:true});
    if(mode!=='title')place(buf,pointer,.5+time*(calm?0:.68),0,
      x,2.265+(calm?0:.027*sin(time*3.38)),z,.82);
    g.x=x;g.z=z;g.time=time;
  }
  function drawNPC(buf,n,t) {
    if(!people.has(n)) people.set(n,passer(n));
    const east=n.axis==='x', x=east?n.pos:n.lane, z=east?n.lane:n.pos;
    const yaw=n.name ? Math.atan2(-x,-z) : (east?PI/2:0)+(n.speed<0?PI:0);
    const height=n.name ? (n.name==='誠' ? .926 : .871) : (n.lane<0 ? .914 : .859);
    const stride=n.speed ? (mild() ? .36 : .62) : 0;
    pose(buf,people.get(n),x,z,yaw,((t*.97*Math.abs(n.speed)+n.lane)%1+1)%1,stride,0,height,{npc:true,castShadow:true});
  }
  // Explicit, render-only actions for indoor scenes and previews. Coordinates
  // are floor-relative; caller provides floors/furniture and timing.
  function drawPosed(buf,look,{x=0,y=0,z=0,yaw=0,scale=1,time=0,action='idle',mood='normal',ride=null}={}) {
    const moving=action==='walk'||action==='run', calm=mild(), run=action==='run'?1:0;
    const phase=((time*(run?2.33:1.71))%1+1)%1;
    pose(buf,wardrobe(look,mood),x,z,yaw,phase,moving?(calm?.42:.92):0,calm?0:.006*sin(time*2.3),scale,
      {floor:y,time:calm?0:time,run,action,ride});
  }

  // Render the *same* outfit in the studio, even without a spare WebGL context.
  // A tiny depth buffer avoids painter's-order artifacts on limbs and collars.
  // Only wardrobe/mood changes need to rasterize, not ordinary HUD refreshes.
  const portraits = new Map();
  function renderPortrait(look,mood,facing,action) {
    if(typeof document === 'undefined')return '';
    const W=264, H=360, screen=document.createElement('canvas');
    screen.width=W; screen.height=H;
    const ctx=screen.getContext('2d');
    if(!ctx) return '';
    const img=ctx.createImageData(W,H), pixels=img.data;
    const depth=new Float32Array(W*H).fill(-Infinity);
    const mesh=[];
    const lying=action==='rest';
    const seated=action==='sit'||action==='phone'||action==='food';
    const yaw=(lying?[1.14,1.54,2.16,-1.54]:[seated||action==='run'||action==='walk'?.52:.19,1.42,PI,-1.42])[facing] ?? .19;
    const run=action==='run'?1:0;
    const stride=action==='walk'||run ? .89 : 0;
    pose(mesh,wardrobe(look,mood),0,0,yaw,.79,stride,0,1,{portrait:true,action,run,floor:0});
    const pitch=lying?.399:.065;
    const py=cos(pitch), pz=sin(pitch), zoom=lying?121:158;
    const project = i => [W*.5+mesh[i]*zoom,H-(lying?90:12)-(mesh[i+1]*py-mesh[i+2]*pz)*zoom,mesh[i+2]*py+mesh[i+1]*pz];
    const light = (i) => {
      const nx=mesh[i+3],ny=mesh[i+4],nz=mesh[i+5];
      return .62+.50*max(0,-.44*nx+.66*ny+.61*nz)+.13*max(0,.69*nx+.18*ny-.72*nz);
    };
    for(let i=0;i<mesh.length;i+=30) {
      const [ax,ay,az]=project(i), [bx,by,bz]=project(i+10), [cx,cy,cz]=project(i+20);
      const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(det>=-.0001)continue;
      const x0=max(0,Math.floor(min(ax,bx,cx))), x1=min(W-1,Math.ceil(max(ax,bx,cx)));
      const y0=max(0,Math.floor(min(ay,by,cy))), y1=min(H-1,Math.ceil(max(ay,by,cy)));
      const la=light(i), lb=light(i+10), lc=light(i+20);
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++) {
        const b=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
        const c=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/det, a=1-b-c;
        if(a<0 || b<0 || c<0)continue;
        const z=a*az+b*bz+c*cz, k=y*W+x;
        if(depth[k]>=z)continue;
        depth[k]=z;
        const l=255*(a*la+b*lb+c*lc);
        for(let q=0;q<3;q++)pixels[k*4+q]=(a*mesh[i+6+q]+b*mesh[i+16+q]+c*mesh[i+26+q])*l;
        pixels[k*4+3]=255;
      }
    }
    ctx.putImageData(img,0,0);
    return screen.toDataURL();
  }

  function portrait(look,mood,width,height,facing=0,action='idle') {
    const key=JSON.stringify([facing,action,...outfits.map(k=>look?.[k]),mood]);
    if(!portraits.has(key)) {
      const png=renderPortrait(look,mood,facing,action);
      if(!png)return '';
      if(portraits.size>=6)portraits.delete(portraits.keys().next().value);
      portraits.set(key,png);
    }
    const shadow=action==='rest' ? 'cy="295" rx="88"' : 'cy="347" rx="57"';
    return `<svg viewBox="0 0 264 360" width="${Number(width)}" height="${Number(height)}" aria-hidden="true">
      <ellipse cx="132" ${shadow} ry="8" fill="#121c20" opacity=".28"/>
      <image width="264" height="360" href="${portraits.get(key)}"/>
    </svg>`;
  }
  window.__JUN_WALKER = {draw,drawNPC,drawPosed,portrait};
})();
