/* Free-life harbor routes. Original procedural geometry; no network or time progression.
 * The paid harbor crossing and the optional shop use the free-life wallet and save. */
(() => {
  'use strict';
  const SIDES = ['尾道','向島'], DIST = 22, ROUTE_MS = 8600;
  const KENKICHI=Object.freeze(['尾道・土堂','向島・兼吉']);
  const TOMIHAMA=Object.freeze(['尾道駅前','向島・富浜']);
  const fare=s=>s.kenkichi?(s.carrying?110:100):0;
  const ports=s=>s.kenkichi?KENKICHI:TOMIHAMA;
  const ss = x => x*x*(3-2*x);
  const cap = (x,a=0,b=1) => Math.max(a,Math.min(b,x));
  const lerp = (a,b,t) => a+(b-a)*t;
  const TAU = Math.PI*2;
  // A short, fictional waterfront stretch, measured in the town bike's units.
  const COAST=34;
  const SHOP='凪のよろず店';
  const canVisit=s=>s.phase==='pier'&&s.side===1&&s.observation;
  const GOODS=Object.freeze({
    soda:['島レモンのソーダ','青緑のびんに、島のレモンを使ったソーダ。小さな気泡がガラスの内側に残っています。'],
    tote:['帆布の手提げ','買い物に使う生成りの手提げ。自転車の前かごに収まり、持ち手は太い糸で縫い留められています。']
  });
  const SODA=Object.freeze({name:GOODS.soda[0],price:180,hp:6});
  const hasSoda=s=>s?.rpg?.islandLemonSoda===true;
  const yen=n=>'¥'+Number(n).toLocaleString('ja-JP');
  let sodaInFlight=false;
  async function settleSoda(core,action,open=()=>true) {
    const reject=reason=>({ok:false,reason});
    if(!['carry','here','bag'].includes(action)||!open()||core?.mode!=='free'||core.canReplaceSave?.()===false||
      typeof core.persistHousingReplacement!=='function')return reject('今は保存できません。');
    if(sodaInFlight)return reject('前の操作を保存しています。');
    const old=core.getSave();
    if(!old?.rpg||!Number.isSafeInteger(old.walletYen)||!Number.isFinite(old.rpg.hp))return reject('財布や体力を読み込めませんでした。');
    const buying=action!=='bag',carry=action==='carry';
    if(buying&&old.walletYen<SODA.price)return reject('所持金が足りません。購入していません。');
    if(carry&&hasSoda(old))return reject('持ち帰れるのは1本です。持ち物の1本を先に飲んでください。');
    if(!buying&&!hasSoda(old))return reject('持ち物にソーダはありません。');
    const hp=carry?old.rpg.hp:Math.min(100,old.rpg.hp+SODA.hp), recovered=hp-old.rpg.hp;
    const walletYen=old.walletYen-(buying?SODA.price:0);
    const story=carry?SODA.name+'を持ち帰った（−'+yen(SODA.price)+'）。':
      SODA.name+'を'+(buying?'見晴らしで':'持ち物から')+'飲んだ。';
    const rpg={...old.rpg,hp,diary:['DAY'+old.day+' '+story,...(Array.isArray(old.rpg.diary)?old.rpg.diary:[])].slice(0,42)};
    if(carry)rpg.islandLemonSoda=true;
    else if(!buying)delete rpg.islandLemonSoda;
    const cashLedger=buying?[...(Array.isArray(old.cashLedger)?old.cashLedger:[]),{day:old.day,delta:-SODA.price,balance:walletYen}].slice(-24):old.cashLedger;
    const next={...old,rpg,walletYen,...(buying?{cashLedger}:{})};
    sodaInFlight=true;
    try {
      // Same staged save used for a wallet + deed purchase. No live changes until stored.
      if(await core.persistHousingReplacement(old,next,open))return {ok:true,wallet:walletYen,recovered};
    } catch (_) {
      // Keep the committed state authoritative; never replay a failed receipt.
    } finally {
      sodaInFlight=false;
    }
    return reject(core.saveNeedsReload?.()?'保存結果を確認できません。再読み込みして持ち物と財布を確認してください。':'保存できなかったため、操作は取り消されました。');
  }
  async function settleCrossing(core,s,open) {
    const amount=fare(s),old=core?.getSave();
    if(!amount&&!old?.rpg?.kenkichiArrival)return {ok:true,amount};
    if(core?.mode!=='free'||core.canReplaceSave?.()===false||!old?.rpg||
      !Number.isSafeInteger(old.walletYen)||typeof core.persistHousingReplacement!=='function')
      return {ok:false,reason:'今は運賃と到着先を保存できません。'};
    if(old.walletYen<amount)return {ok:false,reason:'所持金が足りません。運賃は引かれていません。'};
    const walletYen=old.walletYen-amount, rpg={...old.rpg};
    if(s.dest)rpg.kenkichiArrival=s.kenkichi?'kenkichi':'tomihama';
    else delete rpg.kenkichiArrival;
    const next={...old,rpg,walletYen};
    if(amount){
      next.cashLedger=[...(Array.isArray(old.cashLedger)?old.cashLedger:[]),
        {day:old.day,delta:-amount,balance:walletYen}].slice(-24);
      rpg.diary=['DAY'+old.day+' '+ports(s)[s.side]+'から'+ports(s)[s.dest]+'へ渡った（−'+yen(amount)+'）。',
        ...(Array.isArray(old.rpg.diary)?old.rpg.diary:[])].slice(0,42);
    }
    try{
      if(await core.persistHousingReplacement(old,next,open))return {ok:true,amount,old,walletYen};
    }catch(_){}
    return {ok:false,reason:core.saveNeedsReload?.()?'保存結果を確認できません。再読み込みして運賃と到着先を確認してください。':'保存できなかったため、運賃は引かれていません。'};
  }
  function createTrip(takeBike,arrival) {
    let kenkichi=arrival==='kenkichi'||arrival==='tsuchido';
    let phase='pier', side=(arrival==='kenkichi'||arrival==='tomihama')?1:0, elapsed=0, observation=false, sequence=0;
    let bike=null, braking=false, disposed=false, shopItem=null;
    function returnBike(){
      bike?.release();
      bike=null;
    }
    function park(){
      bike.motion.speed=0;
      braking=false;
      observation=!observation;
      phase='pier';
      return true;
    }
    return Object.freeze({
      input(action) {
        if (disposed) return false;
        if(action==='otherPier'&&phase==='pier'&&!observation){kenkichi=!kenkichi;elapsed=0;}
        else if(action==='visitShop'&&canVisit({phase,side,observation}))phase='shop';
        else if(phase==='shop'&&action==='leaveShop'){phase='pier';shopItem=null;}
        else if(phase==='shop'&&(action==='soda'||action==='tote'))shopItem=shopItem===action?null:action;
        else if (phase==='pier' && !observation && (action==='board'||action==='boardBike')) {
          if(action==='boardBike'){
            if(side!==0)return false;
            bike=takeBike?.();
            if(!bike)return false;
          }
          phase='aboard'; elapsed=0; sequence++;
        }
        else if (phase==='pier' && action==='look' && side===1 && !bike) observation=!observation;
        else if (phase==='pier' && action==='ride' && side===1 && bike) {
          phase='riding'; bike.motion.z=0; braking=false;
        }
        else if (phase==='riding' && action==='brake' && !braking) braking=true;
        else if (phase==='riding' && action==='pedal' && braking) braking=false;
        else if (phase==='riding' && action==='skip') return park();
        else if (phase==='aboard' && action==='cancel') {
          phase='pier';
          if(!side)returnBike();
        }
        else if (phase==='aboard' && action==='depart') phase='sailing';
        else if (phase==='sailing' && action==='skip') { elapsed=ROUTE_MS; phase='moored'; }
        else if (phase==='moored' && action==='land') {
          side=1-side; elapsed=0; phase='pier';
          if(!side)returnBike();
        }
        else return false;
        return true;
      },
      advance(ms) {
        if(disposed || !Number.isFinite(ms) || ms<=0)return false;
        if(phase==='riding'){
          const m=bike.motion;
          let left=Math.min(ms/1000,10);
          while(left>0){
            const dt=Math.min(.025,left);
            const remaining=COAST-m.z;
            // Ease to a stop at the rack using the town's braking distance.
            bike.step(dt,braking,remaining);
            left-=dt;
            if(COAST-m.z<=.23&&m.speed<1)return park();
            if(braking&&!m.speed)break;
          }
          return false;
        }
        if(phase!=='sailing')return false;
        elapsed=Math.min(ROUTE_MS,elapsed+ms);
        if (elapsed<ROUTE_MS) return false;
        phase='moored';
        return true;
      },
      adoptSave(old,next){bike?.adoptSave?.(old,next);},
      dispose(){disposed=true;returnBike();},
      snapshot() {
        const dest=1-side, dir=side===0 ? 1 : -1;
        const progress=elapsed/ROUTE_MS, position=ss(progress);
        const speed=phase==='sailing' ? 4*progress*(1-progress) : 0;
        const m=bike?.motion;
        const along=phase==='riding'&&m?cap(m.z/COAST):0;
        return {phase,side,dest,dir,progress,speed,sequence,observation,shopItem,kenkichi,z:dir*lerp(-DIST,DIST,position),
          carrying:!!bike,braking,coast:observation?1-along:along,
          spin:m?.spin||0,crank:m?.crank||0,velocity:m?.speed||0};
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
  function buildPier(side,kenkichi=false) {
    const out=[], d=side===0?-1:1, land=side===0?'#7f8580':'#747e6c';
    const put=(x,y,z,w,h,l,c)=>box(out,x,y,d*z,w,h,l,c);
    for(let i=-5;i<=5;i++) {
      put(i*4,-.55,31,4,.89,6.35,'#5e6e6c');
      put(i*4,.34,31,4,.13,6.30,(i&1)?land:'#77837a');
      for(const py of [.14,.27])put(i*4,py,27.82,3.9,.037,.055,'#8b9385');
    }
    // The apron must stop at the jetty; a full-width slab intersects the stern.
    put(3,.36,26.0,3.8,.19,4.1,'#858a7d');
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
    if(kenkichi) {
      // Wider piled apron and two ochre wheel guides distinguish the eastern pier.
      put(-1.75,.35,25.60,5.45,.18,5.20,'#979282');
      for(const x of [-3.68,.05]){
        put(x,.533,25.25,.12,.036,4.25,'#ce9d51');
        put(x,.52,23.55,.27,.58,.32,'#535d59');
      }
      put(-2.85,.48,27.48,.13,1.55,.13,'#546d68');
      put(-2.85,1.39,27.4,1.40,.52,.10,'#a06a43');
      put(-2.85,1.47,27.34,1.26,.35,.045,'#e1c9a0');
    }
    for(const x of [1.10,4.7])for(const z of [25.53,27.05]){
      put(x,.51,z,.087,1.92,.087,'#547471');
      put(x,2.403,z,.13,.057,.13,'#678984');
    }
    put(2.88,2.446,26.28,3.89,.106,1.96,kenkichi?'#8c5836':side===0?'#41646c':'#4b675e');
    put(2.88,2.56,26.29,3.72,.043,1.87,'#899b8a');
    put(2.60,.58,27.03,2.63,.20,.405,'#766656');
    put(2.60,.88,27.19,2.6,.242,.068,'#7b6d58');
    put(4.45,1.38,25.51,.742,.51,.048,'#d4ceaf');
    for(let i=0;i<2;i++)put(4.45,1.57+i*.15,25.475,.514,.036,.022,'#566d68');
    // A pair of aids to navigation, visible above the roof of the waiting shelter.
    const lighthouse=side===0?-6.2:7.3;
    put(lighthouse,.46,27.5,.43,2.74,.45,kenkichi?'#b89a55':side===0?'#d1cbbc':'#9c433b');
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
  const pier=[buildPier(0),buildPier(1)], kenkichiPier=[buildPier(0,true),buildPier(1,true)];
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
  // The same teal step-through in profile: this light canvas pass can ride
  // the deck's projected axes without opening a second WebGL context.
  function stroke(c,ink,width,...pts){
    c.strokeStyle=ink;c.lineWidth=width;c.beginPath();c.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
    c.stroke();
  }
  function oval(c,x,y,rx,ry,paint){
    c.fillStyle=paint;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();
  }
  function commuter(c,s,rider){
    c.lineJoin=c.lineCap='round';
    const ink='#18242b',chrome='#cedcd5',teal='#047973',gold='#ffd384';
    const paint=(key,base)=>/^#[0-9a-f]{6}$/i.test(rider?.[key])?rider[key]:base;
    const coat=paint('topColor','#334155'),trouser=paint('bottomColor','#1e293b');
    const shoe=paint('shoeColor','#e11d48'),skin=paint('skinColor','#fde2c4'),hair=paint('hairColor','#1b1828');
    const rise=Math.cos(s.crank*2)*.016;
    const knee=(angle,far)=>{
      const foot=[-.04+.164*Math.sin(angle),-.535-.164*Math.cos(angle)];
      const joint=[.109+.173*Math.sin(angle+.3),-.839-.104*Math.cos(angle)];
      const shade=far?fade(trouser,.73,ink):trouser;
      stroke(c,shade,.15,[-.24,-1.05],joint);
      stroke(c,shade,.105,joint,foot);
      if(!far)stroke(c,'#c4d2ed30',.013,[-.264,-1.09],[joint[0],joint[1]-.051]);
      stroke(c,'#f9f3df',.051,foot,[foot[0]+.147,foot[1]]);
      stroke(c,shoe,.069,[foot[0]-.04,foot[1]-.03],[foot[0]+.12,foot[1]-.024]);
    };
    oval(c,0,0,1.09,.044,'#12222851');
    for(const x of [-.65,.68]){
      for(let i=0;i<6;i++){
        const a=s.spin+i*Math.PI/6,u=.36*Math.cos(a),v=.36*Math.sin(a);
        stroke(c,'#ddefecb0',.009,[x+u,-.426+v],[x-u,-.426-v]);
      }
      for(const [r,width,col] of [[.395,.066,ink],[.354,.023,chrome],[.422,.008,'#53636a']]){
        c.beginPath();c.arc(x,-.426,r,0,TAU);c.strokeStyle=col;c.lineWidth=width;c.stroke();
      }
      oval(c,x,-.426,.044,.044,chrome);
      oval(c,x+.299*Math.cos(s.spin),-.426+.299*Math.sin(s.spin),.034,.017,gold);
    }
    if(rider)knee(s.crank+Math.PI,true);
    stroke(c,chrome,.022,[-.89,-.88],[-.36,-.88],[-.65,-.43],[-.84,-.88]);
    stroke(c,teal,.048,[-.65,-.43],[-.244,-.85],[-.04,-.49],[-.65,-.43]);
    stroke(c,'#093e43',.093,[-.04,-.49],[.35,-.664],[.47,-.844]);
    stroke(c,teal,.063,[-.04,-.49],[.35,-.67],[.47,-.852]);
    stroke(c,chrome,.048,[.68,-.43],[.46,-.85],[.515,-1.136],[.37,-1.144]);
    stroke(c,ink,.045,[.39,-1.14],[.504,-1.14]);
    c.strokeStyle=ink;c.lineWidth=.01;
    c.beginPath();c.moveTo(.433,-1.136);c.bezierCurveTo(.23,-.93,.835,-1.115,.548,-.667);c.stroke();
    stroke(c,chrome,.013,[.42,-1.12],[.385,-1.057]);
    stroke(c,chrome,.046,[-.24,-.85],[-.28,-.997]);
    stroke(c,'#0a423d',.099,[-.65,-.466],[-.04,-.49]);
    stroke(c,ink,.097,[-.383,-1.013],[-.141,-.995]);
    stroke(c,'#be3c2d',.045,[-.926,-.82],[-.963,-.82]);
    oval(c,.561,-.874,.053,.044,gold);
    oval(c,-.04,-.49,.102,.102,chrome);
    oval(c,-.04,-.49,.074,.074,ink);
    stroke(c,chrome,.024,[-.04,-.49],[-.04+.164*Math.sin(s.crank),-.49-.164*Math.cos(s.crank)]);
    if(!rider)return;
    const shoulder=[.026,-1.62+rise];
    stroke(c,fade(coat,.74,ink),.106,shoulder,[.223,-1.296],[.45,-1.15]);
    stroke(c,coat,.31,[-.25,-1.11],shoulder);
    stroke(c,'#ffffff30',.029,[-.379,-1.148],[-.114,-1.66+rise]);
    stroke(c,'#020c2135',.043,[-.29,-1.136],[-.136,-1.134]);
    stroke(c,'#ffffff42',.014,[-.234,-1.17],[-.132,-1.231]);
    stroke(c,'#11263461',.018,[-.321,-1.241],[-.22,-1.2]);
    oval(c,-.111,-1.66+rise,.132,.081,fade(coat,.85,ink));
    stroke(c,skin,.13,[.044,-1.657+rise],[.139,-1.881+rise]);
    oval(c,.164,-1.887+rise,.149,.186,skin);
    oval(c,.309,-1.884+rise,.034,.027,skin);
    oval(c,.254,-1.911+rise,.015,.017,ink);
    oval(c,.054,-1.945+rise,.11,.136,hair);
    stroke(c,ink,.016,[.123,-1.949+rise],[.21,-1.745+rise]);
    oval(c,.123,-1.906+rise,.028,.041,skin);
    oval(c,.124,-2.029+rise,.207,.109,'#f3e2bc');
    for(let i=0;i<3;i++)stroke(c,'#7a756a',.013,[.02+i*.063,-2.084+rise],[.034+i*.063,-2.116+rise]);
    stroke(c,ink,.035,[-.052,-2.032+rise],[.353,-2.008+rise]);
    stroke(c,teal,.022,[.006,-2.065+rise],[.204,-2.055+rise]);
    stroke(c,fade(coat,1.04,chrome),.123,shoulder,[.178,-1.308],[.424,-1.163]);
    oval(c,.426,-1.15,.058,.047,skin);
    knee(s.crank,false);
  }
  function coast(c,w,h,s,opts,t){
    const [,haze,sea,deep,glint,rock,sand,,concrete]=palette[opts.slot];
    const dim=opts.slot>=3, q=s.coast, xShift=q*h, y=h*.377;
    const dark=fade(concrete,.69,sea), sun=dim?'#fedb92':sand;
    c.save();
    // The opposite shore scrolls more slowly than the guardrail and road.
    const ridge=i=>h*(.307-.091*Math.cos(i*.118)**2-.045*Math.sin(i*.31));
    const hillside=[[0,y]];
    for(let i=0;i<=72;i++)hillside.push([i*w/63-xShift*.08,ridge(i)]);
    hillside.push([w,y]);paintPolygon(c,hillside,fade(rock,.92,haze));
    for(let i=0;i<71;i++){
      const x=i*w/63-xShift*.08, width=w/61, roof=ridge(i)+h*(.015+.044*Math.sin(i*23.1)**2);
      if(roof+h*.024>y)continue;
      c.fillStyle=rgba(i%3?sand:haze,dim?.19:.31);c.fillRect(x,roof,width,h*.024);
      paintPolygon(c,[[x-1,roof],[x+.42*width,roof-h*.013],[x+width+1,roof]],dark);
      if(i%3){c.fillStyle=rgba(sun,.65);c.fillRect(x+2,roof+h*.006,width*.23,h*.007);}
    }
    for(let i=-1;i<40;i++){
      const x=(i/32)*w-xShift*.21, size=h*(.026+.047*Math.sin(i*47.91+i*i*.07)**2);
      const top=y-size,wide=w/30;
      c.fillStyle=fade(rock,.87+.15*Math.sin(i*1.78),haze);c.fillRect(x,top,wide,size);
      c.fillStyle=dark;c.fillRect(x-1,top-1,wide+2,1.6);
      if(i%3)paintPolygon(c,[[x-1,top],[x+wide*.42,top-h*.016],[x+wide+1,top]],dark);
      for(let k=1;k<4;k++){
        c.fillStyle=rgba(i%3?sun:haze,dim?.93:.50);
        c.fillRect(x+k*wide/5,top+size*.28,wide*.12,size*.2);
        c.fillStyle=rgba(sun,.18);c.fillRect(x+k*wide/5,y+2,wide*.095,h*(.014+.043*Math.sin(i+k+t*.89)**2));
      }
    }
    c.save();c.translate(w*.32-xShift*.3,y);c.scale(h,h);
    for(const a of [-.04,.04])stroke(c,dark,.014,[a,0],[0,-.092],[0,-.18]);
    stroke(c,dark,.01,[-.066,-.126],[.159,-.126]);
    stroke(c,rock,.005,[-.066,-.126],[0,-.18],[.159,-.126],[.131,-.126],[.131,-.063]);
    for(let i=0;i<5;i++)stroke(c,dark,.005,[i*.025,-.128],[i*.025+.016,-.158+i*.005],[(i+1)*.025,-.128]);
    c.fillStyle=dim?sun:'#b3523a';c.fillRect(-.03,-.127,.056,.036);
    c.restore();
    const ferryX=w*(.79-q*.18)-h*.032*Math.sin(t*.25);
    c.save();c.translate(ferryX,h*.478);c.scale(h*.79,h*.79);
    paintPolygon(c,[[-.18,-.03],[.18,-.03],[.14,0],[-.14,0]],sand);
    c.fillStyle=haze;c.fillRect(-.111,-.085,.197,.063);
    c.fillStyle=deep;c.fillRect(-.108,-.072,.194,.021);
    for(let i=0;i<5;i++)stroke(c,haze,.006,[i*.037-.086,-.072],[i*.037-.086,-.048]);
    stroke(c,rock,.005,[0,-.085],[0,-.151]);
    stroke(c,rock,.003,[-.065,-.086],[0,-.134],[.081,-.086]);
    stroke(c,rgba(glint,.69),.012,[-.22,.006],[.17,.006]);
    c.restore();
    const road=c.createLinearGradient(0,.658*h,0,h);
    road.addColorStop(0,fade(concrete,1.14,haze));road.addColorStop(1,fade(concrete,.68,rock));
    c.fillStyle=road;c.fillRect(0,.65*h,w,.35*h);
    c.fillStyle=dark;c.fillRect(0,.641*h,w,.042*h);
    c.fillStyle=glint;c.fillRect(0,.64*h,w,.006*h);
    const stripe=dim?'#315e7a':'#3798ae';
    c.fillStyle=stripe;c.fillRect(0,.895*h,w,h*.044);
    c.fillStyle=rgba(haze,.84);c.fillRect(0,.887*h,w,h*.008);
    const d=h*.62;
    for(let x=-(xShift*2.92%d);x<w+d;x+=d){
      c.fillStyle=dark;c.fillRect(x,.506*h,h*.018,h*.14);
      c.fillStyle=glint;c.fillRect(x,.506*h,h*.005,h*.128);
      c.fillStyle=sun;c.fillRect(x,.511*h,h*.018,h*.014);
      stroke(c,rgba(rock,.64),h*.005,[x,.69*h],[x+h*.18,.89*h]);
      stroke(c,rgba(haze,.95),h*.008,[x,.902*h],[x+(s.observation?-.021:.021)*h,.917*h],[x,.932*h]);
      for(let j=0;j<26;j++){
        c.fillStyle=j%2?'#eef4ee12':'#00081517';
        c.fillRect(x+d*((j*.618)%1),h*(.692+.186*Math.sin(j*5.19)**2),1+(j%4),1);
      }
    }
    for(const l of [.507,.583]){
      stroke(c,dark,.014*h,[0,l*h],[w,l*h]);
      stroke(c,glint,.004*h,[0,(l-.005)*h],[w,(l-.005)*h]);
    }
    if(q>.6){
      // A short bench comes into view at the lookout.
      c.save();c.translate(w*.76+(1-q)*h*2.92,h*.76);c.scale(.18*h,.18*h);
      for(const x of [-.61,.61])stroke(c,dark,.07,[x,0],[x,-.70]);
      c.fillStyle=dim?'#805548':'#bc7c53';
      for(const y of [-.74,-.56,-.34])c.fillRect(-.79,y,1.58,.135);
      c.restore();
    }
    if(q>.8){
      // A small wayfinding sign sits beyond the bench, off the cycle lane.
      const x=w*.91+(1-q)*h*2.92,y=h*.722;
      stroke(c,dark,h*.011,[x,y],[x,y-h*.167]);
      const wood=c.createLinearGradient(x,y-h*.191,x,y-h*.123);
      wood.addColorStop(0,'#bc9b69');wood.addColorStop(1,'#70543a');
      c.fillStyle=wood;c.fillRect(x-h*.105,y-h*.194,h*.21,h*.071);
      c.fillStyle='#fcf0ce';c.font='700 '+Math.max(7,h*.038)+'px sans-serif';c.textAlign='center';
      c.fillText('よろず店',x,y-h*.147);
    }
    const mounted=s.phase==='riding',size=h*.291;
    c.translate(w*(mounted?.48:.367),h*.81);
    c.scale(s.observation&&mounted?-size:size,size);
    if(dim&&mounted){
      const light=c.createLinearGradient(.56,0,2.32,0);
      light.addColorStop(0,'#fff4ae66');light.addColorStop(1,'#fff4ae00');
      paintPolygon(c,[[.55,-.91],[2.48,-.72],[2.2,.02],[.55,-.82]],light);
    }
    commuter(c,s,mounted?(opts.avatar||{}):null);
    c.restore();
  }
  // Draw the room from a stopped visitor's eye line. The same geometry moves
  // closer when inspecting a bottle or bag; the room never reads the game state.
  function drawShop(c,w,h,opts,item){
    const [sky,haze,sea,deep,glint,rock,sand]=palette[opts.slot];
    const rainy=/rain|storm|drizzle|thunder/i.test(opts.weatherKey||'')||/雨/.test(opts.weather||'');
    const late=opts.slot>=3, interior=late?.82:1;
    const look=item==='soda'?[1.19,1.09,3.04]:item==='tote'?[-1.03,1.17,3.16]:[.03,1.38,4.65];
    const eye=item?[look[0]*.87,1.50,1.69]:[.06,1.60,.46];
    const width=Math.min(w,h*1.68), frame=projector(width,h,eye,look);
    const project=point=>{
      const q=frame(point);
      return q?[q[0]+(w-width)*.5,q[1],q[2]]:null;
    };
    const wall='#bba786', near=eye[2]+.72, back=4.86;
    const tone=hex=>fade(hex,interior,'#b19c76');
    const flat=(points,color)=>{
      const p=points.map(project);
      if(p.every(Boolean))paintPolygon(c,p,color);
    };
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,tone('#69533d'));shade.addColorStop(.63,tone('#9c7d5b'));shade.addColorStop(1,tone('#332b24'));
    // Overpaint the last physical pixel when CSS sizes are fractional.
    c.fillStyle=shade;c.fillRect(0,0,w+1,h+1);
    flat([[-3,2.88,near],[3,2.88,near],[3,2.88,back],[-3,2.88,back]],tone('#887153'));
    flat([[-3,0,near],[-3,0,back],[-3,2.88,back],[-3,2.88,near]],tone('#ad8f68'));
    flat([[3,0,near],[3,2.88,near],[3,2.88,back],[3,0,back]],tone('#977c60'));
    const backLight=c.createRadialGradient(w*.52,h*.45,h*.08,w*.51,h*.44,w*.62);
    backLight.addColorStop(0,tone(late?'#bc9466':'#e3ccb0'));
    backLight.addColorStop(1,tone(late?'#806b55':wall));
    flat([[-3,0,back],[3,0,back],[3,2.88,back],[-3,2.88,back]],backLight);
    for(let i=0;i<82;i++){
      const x=-3+(i*.61803%1)*6,y=(i*.41421%1)*2.88,k=.008+(i%4)*.003;
      flat([[x,y,back],[x+k,y+.002,back],[x+k*.91,y+k*.45,back],[x,y+k*.55,back]],i%3?'#714b3030':'#e9d8be54');
    }
    const wood=['#8d6041','#a4744f','#996644','#806048','#956e4c'];
    for(let i=0;i<16;i++){
      const x=-3.35+i*.42;
      flat([[x,0,near],[x+.414,0,near],[x+.414,0,back],[x,0,back]],tone(wood[i%5]));
      const z=near+(i*.618%1)*(back-near);
      flat([[x,0,z],[x+.414,0,z],[x+.414,0,z+.014],[x,0,z+.014]],'#25251f3a');
      for(let k=0;k<3;k++){
        const v=x+.065+k*.111,d=near+(i*.456+k*.17)%(back-near-.22);
        flat([[v,0,d],[v+.015,0,d],[v+.030,0,Math.min(back,d+.6)],[v+.026,0,Math.min(back,d+.54)]],'#39271834');
      }
    }
    // Glass: perspective frame, cool strait light, tiny roofs and wakes behind the counter.
    const opening=[[-.975,1.31,4.84],[.975,1.31,4.84],[.975,2.44,4.84],[-.975,2.44,4.84]].map(project);
    if(opening.every(Boolean)){
      const left=Math.min(...opening.map(p=>p[0])),right=Math.max(...opening.map(p=>p[0]));
      const top=Math.min(...opening.map(p=>p[1])),bottom=Math.max(...opening.map(p=>p[1]));
      const dw=right-left,dh=bottom-top,horizon=top+dh*.53;
      c.save();c.beginPath();c.moveTo(...opening[0].slice(0,2));
      for(const p of opening.slice(1))c.lineTo(...p.slice(0,2));
      c.closePath();c.clip();
      const out=c.createLinearGradient(0,top,0,bottom);
      out.addColorStop(0,rainy?fade(sky,.76,rock):sky);out.addColorStop(.48,haze);
      out.addColorStop(.54,sea);out.addColorStop(1,deep);
      c.fillStyle=out;c.fillRect(left,top,dw,dh);
      const bank=[[left,horizon]];
      for(let i=0;i<=28;i++)bank.push([left+i*dw/28,horizon-dh*(.18+.092*Math.sin(i*.29)**2+.034*Math.cos(i*.36))]);
      bank.push([right,horizon]);paintPolygon(c,bank,fade(rock,.91,haze));
      for(let i=0;i<25;i++){
        const x=left+dw*i/24,y=horizon-dh*(.078+.087*Math.sin(i*1.77)**2);
        c.fillStyle=i%3?tone('#adab90'):tone('#8d715b');c.fillRect(x,y,dw*.034,horizon-y);
        paintPolygon(c,[[x,y],[x+dw*.017,y-dh*.035],[x+dw*.036,y]],tone('#555548'));
      }
      for(let i=0;i<21;i++){
        const x=left+dw*((i*.618)%1),y=horizon+dh*.45*((i*.256)%1);
        stroke(c,rgba(glint,.37),dh*.014,[x,y],[x+dw*(.03+(i%4)*.012),y+.4]);
      }
      const fx=left+dw*.62,fy=horizon+dh*.244;
      paintPolygon(c,[[fx-dw*.071,fy-dh*.035],[fx+dw*.067,fy-dh*.035],[fx+dw*.043,fy],[fx-dw*.059,fy]],'#eee2c9');
      c.fillStyle='#c9d8cb';c.fillRect(fx-dw*.048,fy-dh*.097,dw*.093,dh*.064);
      c.fillStyle='#4f727e';c.fillRect(fx-dw*.045,fy-dh*.079,dw*.087,dh*.024);
      if(rainy)for(let i=0;i<14;i++){
        const x=left+dw*((i*.721)%1),y=top+dh*((i*.517)%1);
        stroke(c,'#dbeee75a',1,[x,y],[x-dh*.012,y+dh*.064]);
      }
      paintPolygon(c,[[left+dw*.40,top],[left+dw*.52,top],[left+dw*.72,bottom],[left+dw*.65,bottom]],'#f2fbff1a');
      c.restore();
    }
    if(!late&&!rainy)
      flat([[-.68,.003,4.35],[.98,.003,4.35],[2.28,.003,near],[.54,.003,near]],'#fff0c52a');
    const forms=[];
    const put=(x,y,z,dx,dy,dz,color)=>box(forms,x,y,z,dx,dy,dz,color,null,interior);
    // Window joinery, lower wall panels and cross-beams on the ceiling.
    for(const x of [-.981,.004,.981])put(x,1.28,4.81,.078,1.20,.086,'#4b675b');
    for(const y of [1.29,1.92,2.435])put(0,y,4.81,2.066,.065,.086,'#546c5b');
    put(0,1.255,4.78,2.29,.058,.265,'#b18356');
    put(.085,1.838,4.75,.099,.029,.036,'#a18b66');
    put(.085,1.855,4.708,.081,.041,.018,'#d4b373');
    put(0,.10,4.79,5.9,.094,.12,'#6c4d3f');
    put(0,2.68,4.74,5.9,.16,.18,'#71553b');
    put(0,2.76,3.42,5.9,.115,.152,'#77543b');
    const counter=(x,z,wide,depth)=>{
      put(x,.13,z,wide-.19,.77,depth-.17,'#76523a');
      put(x,.90,z,wide,.092,depth,'#b48960');
      const face=z-(depth-.17)*.505;
      for(let i=0;i<6;i++){
        const k=x+(i-2.5)*(wide-.24)/6;
        put(k,.25,face,.028,.61,.025,'#8e6547');
        for(let j=1;j<=6;j++){
          const g=k+Math.sin(j*42.13)*.078, y=.20+(j*.119)% .65;
          quad(forms,[g,y,face-.016],[g+.005,y,face-.016],[g+.012,y+.135,face-.016],[g+.009,y+.153,face-.016],'#36251424');
        }
      }
      for(let i=0;i<36;i++){
        const z0=z+depth*((i*.2679)%1-.5)*.95, x0=x+wide*((i*.61803)%1-.5)*.91;
        const span=Math.min(wide*.47,x+wide*.49-x0), k=Math.sin(i)*.009;
        quad(forms,[x0,.994,z0],[x0+span,.994,z0+k],[x0+span,.994,z0+k+.008],[x0,.994,z0+.006],i%3?'#5c3d2828':'#efcea83f');
      }
      put(x,.18,face,wide-.14,.086,.072,'#5d4633');
    };
    counter(1.17,3.17,1.54,1.30);
    counter(-1.24,3.60,1.74,1.16);
    put(1.38,1.00,3.51,1.01,.046,.42,'#6e684d');
    put(-1.12,1.00,3.35,.96,.023,.68,'#b98c60');
    put(-2.23,.25,4.57,1.31,.62,.51,'#654d3c');
    put(-2.23,.86,4.57,1.42,.071,.56,'#79573f');
    put(-2.23,1.51,4.57,1.41,.068,.48,'#967050');
    put(-2.23,2.09,4.59,1.38,.065,.43,'#a37a54');
    for(const x of [-2.88,-1.60])put(x,.25,4.50,.063,1.94,.38,'#7a5b41');
    for(let i=0;i<6;i++){
      put(-2.74+i*.204,.93,4.52,.16,.21+(i%3)*.068,.21,['#b1a580','#77745c','#8c7857'][i%3]);
      put(-2.74+i*.204,1.32,4.72,.139,.066,.015,'#c7b489');
    }
    for(let i=0;i<4;i++){
      put(-2.61+i*.217,1.575,4.54,.172,.24,.163,i%2?'#9c7953':'#5d7469');
      put(-2.61+i*.217,1.647,4.453,.094,.061,.016,'#d8c098');
    }
    put(2.26,.51,4.76,1.22,1.25,.094,'#766755');
    put(2.26,.54,4.704,1.12,1.18,.032,'#979482');
    for(let i=0;i<6;i++)put(1.83+i*.165,.714,4.68,.021,.83,.036,'#a69c81');
    put(2.22,.50,4.657,1.01,.074,.034,'#9f8a58');
    // A little stool by the window gives scale to the walk-in gap.
    for(const [x,z] of [[-.34,4.41],[.24,4.41],[-.34,4.73],[.24,4.73]])put(x,.022,z,.064,.50,.064,'#6a503e');
    put(-.053,.505,4.58,.73,.078,.438,'#9a734e');
    // Contact falls immediately under the things sitting on the counters.
    const shadow=(x,z,rx,rz)=>{
      for(let ring=3;ring>0;ring--){
        const path=Array.from({length:18},(_,i)=>[x+Math.cos(i*TAU/18)*rx*(1+ring*.18),1.000+ring*.001,z+Math.sin(i*TAU/18)*rz*(1+ring*.18)]);
        forms.push([path,rgba('#483327',.079)]);
      }
    };
    shadow(1.10,3.02,.083,.081);
    shadow(-1.075,3.47,.297,.095);
    // Curved glass shoulder and separate neck, contents, paper label and cap.
    function bottle(x,z,scale,highlight){
      const levels=[[0,.076],[.025,.079],[.247,.078],[.286,.066],[.323,.027],[.385,.024],[.399,.036],[.43,.038]];
      const bands=['#255d50','#659c79','#adc289','#619c7b','#3a8876','#8ab9aa','#cdaa55'];
      const vertex=(row,i)=>[x+Math.cos(i*TAU/16)*row[1]*scale,1.004+row[0]*scale,z+Math.sin(i*TAU/16)*row[1]*scale];
      for(let k=0;k<levels.length-1;k++)for(let i=0;i<16;i++){
        const a=levels[k],b=levels[k+1],shine=Math.max(0,Math.sin(i*TAU/16+.69))**7;
        const col=fade(bands[k],interior*(.62+.28*Math.sin(i*TAU/16+.8)**2+shine*.19),highlight?'#e9deb0':'#abae93');
        quad(forms,vertex(a,i),vertex(a,i+1),vertex(b,i+1),vertex(b,i),col);
      }
      forms.push([Array.from({length:16},(_,i)=>vertex(levels[7],i)),'#bc9c4b']);
      put(x,1.026+scale*.082,z-.075*scale,.102*scale,.071*scale,.022*scale,'#efe0ae');
      put(x+.049*scale,1.026+scale*.040,z-.075*scale,.009*scale,.138*scale,.005*scale,'#d5e4b9');
      if(highlight){
        const labelY=1.027+scale*.118,front=z-.088*scale;
        forms.push([Array.from({length:12},(_,i)=>[x+Math.cos(i*TAU/12)*.027*scale,labelY+Math.sin(i*TAU/12)*.014*scale,front]),'#d1a757']);
        for(let i=0;i<6;i++){
          const b=x+Math.sin(i*13)*.024*scale, y=1.021+(i*.019+.146)*scale;
          put(b,y,z-.078*scale,.007*scale,.008*scale,.004*scale,'#cbe0b7');
        }
      }
    }
    for(let i=0;i<4;i++)bottle(1.07+i*.206,3.52+(i%2)*.105,.78,i===1);
    bottle(1.10,3.02,1.15,true);
    put(1.40,1.023,2.97,.36,.046,.23,'#ad9c68');
    put(1.40,1.06,2.93,.27,.029,.126,'#ceb870');
    // The bag has pinched corners, a deep opening, and two cotton straps.
    const x=-1.075, z=3.47, bottom=1.025, top=1.369;
    const body=(y,dx,dz)=>[[-dx,-.57],[-dx*.92,-1],[dx*.9,-1],[dx,-.59],[dx,.59],[dx*.86,1],[-dx*.93,1],[-dx,.62]].map(([a,b])=>[x+a,y,z+b*dz]);
    const low=body(bottom,.255,.092),wide=body(bottom+.099,.305,.114),lip=body(top,.328,.097);
    for(const [a,b] of [[low,wide],[wide,lip]])for(let i=0;i<8;i++){
      const j=(i+1)%8;
      quad(forms,a[i],a[j],b[j],b[i],tone(['#a48760','#d1b58b','#bea177','#9c805f','#b59a73','#b39a73','#8b7150','#8d7458'][i]));
    }
    forms.push([lip,tone('#8a7457')]);
    for(let i=0;i<8;i++){
      const j=(i+1)%8, p=lip[i], q=lip[j];
      quad(forms,p,q,[q[0]*.971+x*.029,top+.012,q[2]*.80+z*.20],[p[0]*.971+x*.029,top+.012,p[2]*.80+z*.20],tone('#d7b98c'));
    }
    for(const sign of [-1,1]){
      const at=t=>[x+Math.cos(t)*.233,1.294+.266*Math.sin(t),z+sign*.104];
      for(let i=0;i<14;i++){
        const a=at(i*Math.PI/14),b=at((i+1)*Math.PI/14);
        quad(forms,a,b,[b[0]+.042*Math.cos(i*Math.PI/14),b[1]+.031*Math.sin(i*Math.PI/14),b[2]-.018],[a[0]+.042*Math.cos(i*Math.PI/14),a[1]+.031*Math.sin(i*Math.PI/14),a[2]-.018],tone(sign>0?'#a88761':'#dbc19a'));
      }
      for(const k of [-.231,.231])put(x+k,1.21,z+sign*.11,.046,.098,.020,'#b39166');
    }
    for(let i=0;i<17;i++){
      const g=x-.24+i*.028;
      put(g,1.091,z-.117,.012,.010,.003,'#876e50');
      if(i%2===0)put(g,1.19,z-.115,.009,.102,.003,'#ceb087');
    }
    put(-1.43,.999,3.45,.288,.106,.438,'#7c9287');
    put(-1.43,1.104,3.45,.265,.022,.407,'#a2a799');
    put(1.22,2.43,3.68,.028,.39,.028,'#39382e');
    const lamp=(y,r,i)=>[1.22+r*Math.cos(i*TAU/16),y,3.68+r*Math.sin(i*TAU/16)];
    forms.push([Array.from({length:16},(_,i)=>lamp(2.327,.213,i)),late?'#ffe5ad':'#d9c299']);
    for(let i=0;i<16;i++)
      quad(forms,lamp(2.33,.219,i),lamp(2.33,.219,i+1),lamp(2.458,.112,i+1),lamp(2.458,.112,i),fade('#af8d56',.72+.27*Math.sin(i*.40)**2,sand));
    const painted=forms.flatMap(([coords,ink])=>{
      const p=coords.map(project);
      if(!p.every(Boolean))return [];
      return [[p.reduce((z,q)=>z+q[2],0)/p.length,p,ink]];
    }).sort((a,b)=>b[0]-a[0]);
    for(const [,p,ink] of painted)paintPolygon(c,p,ink);
    // Falloff at the doorway, without a white overlay over the materials.
    const surround=c.createRadialGradient(w*.50,h*.43,h*.28,w*.50,h*.46,Math.max(h*.77,w*.66));
    surround.addColorStop(0,'#261e1800');surround.addColorStop(1,late?'#24140d88':'#1917125b');
    c.fillStyle=surround;c.fillRect(0,0,w,h);
  }
  function rain(c,w,h,t){
    c.strokeStyle=rgba('#cce8e9',.19);c.lineWidth=.65;c.beginPath();
    for(let i=0;i<28;i++){
      const x=((i*.38197+t*.11)%1)*w,y=((i*.61803+t*.65)%1)*h;
      c.moveTo(x,y);c.lineTo(x-4,y+9+i%5);
    }
    c.stroke();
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
    if(trip.carrying&&(trip.observation||trip.phase==='riding')){
      coast(c,w,h,trip,opts,t);
      if(wet&&!opts.still)rain(c,w,h,t);
      return;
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
    // Look across the aft rack from the water side. From behind the
    // terminal the waiting shelter would obscure the deck before departure.
    const zoom=trip.carrying?px/.35:1;
    const target = onPier ? [.52,.62,z+sign*1.72] : [0,trip.carrying?.79:.63,z+direction*lerp(-1.89,.34,zoom)];
    const eye = onPier ?
      [observation?-6.7:4.9,observation?4.8:4.3,z+(observation?-sign*3.4:-sign*5.9)] :
      [trip.carrying?lerp(-1.55,-4.3,zoom):5.1,lerp(2.18,4.15,zoom),z-direction*lerp(5.03,8,zoom)];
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
      if(alpha>0)for(const [ps,col] of (trip.kenkichi?kenkichiPier:pier)[idx])gather(ps,col,alpha);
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
    if(trip.carrying||opts.waitingBike){
      // Project both axes so the tyres follow the deck's pitch and roll.
      const at=(x,y)=>proj(onPier?[2.27+x*.58,.553+y*.58,sign*21.88]:part([x*.59,.71+y*.59,-2.129]));
      const o=at(0,0),right=at(1,0),down=at(0,-1);
      if(o&&right&&down){
        c.save();c.transform(right[0]-o[0],right[1]-o[1],down[0]-o[0],down[1]-o[1],o[0],o[1]);
        commuter(c,trip,null);
        if(!onPier){
          stroke(c,'#e3ae52',.044,[-.81,0],[-.69,-.42],[-.55,0]);
          stroke(c,'#e3ae52',.044,[.55,0],[.68,-.42],[.81,0]);
        }
        c.restore();
      }
    }
    if(wet&&!opts.still)rain(c,w,h,t);
  }
  const ui=(s)=>{
    const p=ports(s),a=s.kenkichi?p[s.side]:SIDES[s.side],b=s.kenkichi?p[s.dest]:SIDES[s.dest];
    if(s.phase==='shop'){
      const info=GOODS[s.shopItem]||[SHOP,'海を向く木枠の窓と古い棚。気になる品物を近くで眺められます。'];
      return [...info,'ソーダの瓶','soda','帆布の手提げ','tote'];
    }
    if(s.kenkichi&&!s.observation&&s.phase!=='riding'){
      const charge=yen(fare(s)),ride=s.carrying?'海沿いを走る':'海峡の見晴らしまで歩く';
      if(s.phase==='pier')return s.side?
        [a+'の桟橋','土堂行きの有料便。富浜へ移動すると駅前行きの無料便も使えます。',s.carrying?ride:b+'行きに乗船',s.carrying?'ride':'board',s.carrying?b+'行きに乗船':ride,s.carrying?'board':'look']:
        [a+'の桟橋','兼吉行き。片道・徒歩 ¥100 ／ 自転車込み ¥110。',b+'行きに乗船','board','海岸通りに戻る','back'];
      if(s.phase==='aboard')return [s.carrying?'自転車を甲板に固定':'乗船済み',b+'行き。下船時に'+charge+'を払います。出航前の取消は無料です。','出航する','depart','乗船を取りやめる','cancel'];
      if(s.phase==='sailing')return ['航行中',a+'を出航。'+b+'へ向かいます。','到着まで進める','skip','',null];
      return [b+'に着岸',s.carrying?'自転車を押して渡り板を渡ります。':'足元の渡り板から下船できます。',charge+'を払って下船','land','',null];
    }
    if(s.carrying){
      if(s.phase==='riding'){
        const dest=s.observation?p[1]+'の桟橋':'海峡の見晴らし';
        return [s.braking?'海沿いでひと休み':'向島の海沿い',s.braking?'「こぎ出す」で'+dest+'へ向かいます。':dest+'へ。好きな場所で停まって海を眺められます。',
          s.braking?'こぎ出す':'ブレーキで停まる',s.braking?'pedal':'brake',(s.observation?'桟橋':'見晴らし')+'まで進む','skip'];
      }
      if(s.phase==='pier')return s.observation?
        ['海峡の見晴らし','自転車を停めました。窓辺に海が見えるよろず店もあります。',s.kenkichi?'自転車で兼吉へ戻る':'自転車で富浜へ戻る','ride','よろず店に入る','visitShop']:
        ['向島・富浜の桟橋','自転車と一緒に上陸しました。海沿いの道を走れます。','海沿いを走る','ride','尾道へ乗船','board'];
      if(s.phase==='aboard')return ['自転車を甲板に固定',b+'行き。出航前なら自転車と一緒に桟橋へ戻れます。','出航する','depart','乗船を取りやめる','cancel'];
      if(s.phase==='sailing')return ['航行中',a+'を出航しました。自転車は甲板のラックに固定しています。','到着まで進める','skip','',null];
      return [b+'側に着岸','自転車を押して渡り板を渡ります。','自転車と'+b+'に降りる','land','',null];
    }
    if(s.phase==='pier') return s.observation ?
      ['向島側・海峡の見晴らし','水道の向こうに尾道の山並み。道沿いによろず店の看板が出ています。','向島側の桟橋へ戻る','look','よろず店に入る','visitShop'] :
      [a+'側の桟橋',s.side?'向島に上陸しました。見晴らしへ歩くか、折り返し便で尾道へ。':'係留中。案内に沿って、船が動く前に乗り込みます。',b+'行きに乗船','board',s.side?'海峡の見晴らしまで歩く':'海岸通りに戻る',s.side?'look':'back'];
    if(s.phase==='aboard')return ['乗船済み',b+'行き。出航前ならそのまま桟橋へ戻れます。','出航する','depart','乗船を取りやめる','cancel'];
    if(s.phase==='sailing')return ['航行中',a+'を出航しました。'+b+'側の桟橋へ向かいます。','到着まで進める','skip','',null];
    return [b+'側に着岸',b+'側の桟橋に着岸しました。足元の渡り板から下船できます。',b+'側の桟橋に降りる','land','',null];
  };
  function mount(host,{slot,weather,weatherKey,timeLabel,weatherLabel,mild=false,fromTsuchido=false,onBack,onShopChange}={}) {
    const initial=Number(slot)||0;
    const conditions={slot:Math.trunc(cap(initial,0,4)),weather,weatherKey,still:false};
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const town=window.__JUN_3D, core=window.__JUN_CORE;
    const arrival=core?.getSave()?.rpg?.kenkichiArrival;
    const trip=createTrip(()=>town?.takeFerryBike?.(),arrival==='kenkichi'||arrival==='tomihama'?arrival:fromTsuchido?'tsuchido':undefined);
    conditions.avatar=window.__JUN_CORE?.getSave()?.avatar;
    let frame=0, disposed=false, prevTime=0, visualAge=0, painted=-Infinity, dirty=true;
    let scale=1,w=640,h=315,lastText='', quoting=false, settling=false, receipt='', crossingNote='';
    host.className='ferry-local';
    host.innerHTML='<header class="ferry-head"><div><p>尾道水道 <span aria-hidden="true">／</span> 生活航路</p><h2>向島行きの渡し</h2></div><span class="ferry-tag">無料の体験便</span></header>'+
      '<figure class="ferry-view"><canvas class="ferry-canvas" aria-hidden="true"></canvas><figcaption class="ferry-caption"></figcaption></figure>'+
      '<div class="ferry-terms"><span id="ferryConditions"></span><span id="ferryFare"></span></div>'+
      '<section class="ferry-itinerary" aria-label="渡船の行程"><div class="ferry-ports"><span>尾道駅前</span><span>向島・富浜</span></div><div class="ferry-line" aria-hidden="true"><i></i></div></section>'+
      '<section class="ferry-controls"><div id="ferryState" role="status" aria-atomic="true"><strong></strong><p></p></div><div class="ferry-actions">'+
      '<button type="button" id="ferryBicycle" data-action="boardBike" hidden>自転車と乗船</button>'+
      '<button type="button" id="ferryPrimary"></button><button type="button" id="ferrySecondary"></button>'+
      '<button type="button" id="ferrySodaQuote" data-action="quote" hidden></button>'+
      '<button type="button" id="ferryShopBack" data-action="leaveShop" hidden>見晴らしに戻る</button></div>'+
      '<div class="ferry-soda-checkout" id="ferrySodaCheckout" role="group" aria-label="購入の確認" hidden>'+
      '<p id="ferrySodaTerms"></p><div class="ferry-soda-options">'+
      '<button type="button" id="ferrySodaHere" data-action="here">ここで飲む</button>'+
      '<button type="button" id="ferrySodaCarry" data-action="carry">持ち帰る</button>'+
      '<button type="button" id="ferrySodaCancel" data-action="cancelQuote">やめる</button></div></div>'+
      '<p id="ferrySodaReceipt" role="status" aria-atomic="true"></p></section>'+
      '<button type="button" id="ferryOtherPier" class="ferry-other" data-action="otherPier" hidden></button>'+
      '<p id="ferryCrossingNote" class="ferry-crossing-note" role="status" hidden></p>'+
      '<p class="ferry-hint" hidden>街で貸出自転車に乗って「尾道駅前・海岸通り」へ移動すると、自転車も船に載せられます。</p>'+
      '<p class="ferry-exit">閉じると尾道の街に戻ります。</p>';
    const Q=sel=>host.querySelector(sel);
    const canvas=Q('canvas'), primary=Q('#ferryPrimary'),secondary=Q('#ferrySecondary'),line=Q('.ferry-line i');
    const load=Q('#ferryBicycle'), hint=Q('.ferry-hint'), exit=Q('.ferry-exit');
    const shopBack=Q('#ferryShopBack'), itinerary=Q('.ferry-itinerary'),tag=Q('.ferry-tag');
    const quote=Q('#ferrySodaQuote'), checkout=Q('#ferrySodaCheckout'), terms=Q('#ferrySodaTerms');
    const here=Q('#ferrySodaHere'), carry=Q('#ferrySodaCarry'), cancel=Q('#ferrySodaCancel'), status=Q('#ferrySodaReceipt');
    const other=Q('#ferryOtherPier'), crossing=Q('#ferryCrossingNote'), fareDisplay=Q('#ferryFare');
    const buttons=[primary,secondary,load,shopBack,quote,here,carry,cancel,other];
    quote.textContent=yen(SODA.price)+'で買う';
    const footExit=exit.textContent;
    const available=()=>town?.getBicycle?.()?.canBoard;
    let context=null;
    try {context=canvas.getContext('2d',{alpha:false});} catch (_) {}
    if(!context)host.dataset.noCanvas='true';
    Q('#ferryConditions').textContent=[timeLabel,weatherLabel||weather].filter(Boolean).join(' ・ ');
    const caption=Q('.ferry-caption'), box=Q('#ferryState'), title=box.querySelector('strong'), desc=box.querySelector('p');
    function update(s=trip.snapshot()) {
      const [name,note,label,action,alt,altAction]=ui(s);
      const wasShop=host.dataset.phase==='shop';
      host.dataset.phase=s.phase;
      host.dataset.route=s.kenkichi?'kenkichi':'tomihama';
      host.dataset.side=String(s.side);
      host.dataset.observation=s.observation?'1':'0';
      host.dataset.still=conditions.still?'1':'0';
      host.dataset.bike=s.carrying?'1':'0';
      const home=s.phase==='pier'&&s.side===0,shop=s.phase==='shop';
      if (wasShop!==shop) onShopChange?.(shop);
      shopBack.hidden=!shop;
      itinerary.hidden=shop;
      tag.textContent=shop?'向島の売店':s.kenkichi?'兼吉渡し':'無料の体験便';
      const sale=shop&&s.shopItem==='soda', save=core?.getSave();
      const balance=save?.walletYen??0, stocked=hasSoda(save), paid=fare(s);
      const short=s.kenkichi&&balance<paid;
      fareDisplay.textContent=s.kenkichi?'片道 徒歩 ¥100 ／ 自転車込み ¥110':'渡船では所持金・ゲーム内時刻は変わりません';
      other.hidden=s.phase!=='pier'||s.observation||(!s.side&&!s.kenkichi);
      other.disabled=settling;
      const terminal=(s.kenkichi?TOMIHAMA:KENKICHI)[s.side];
      other.textContent=(s.carrying?'自転車で':'海沿いを通って')+terminal+'の桟橋へ';
      const message=crossingNote||(short?'所持金が足りません。別の桟橋から無料便を利用できます。':'');
      crossing.hidden=shop||!message;
      if(crossing.textContent!==message)crossing.textContent=message;
      quote.hidden=!sale||quoting;
      checkout.hidden=!sale||!quoting;
      here.hidden=carry.hidden=cancel.hidden=checkout.hidden;
      if(sale&&quoting) {
        terms.textContent='1本 '+yen(SODA.price)+' ／ 財布 '+yen(balance)+
          (balance<SODA.price?' ・ 所持金が足りません。':stocked?' ・ 持ち物に1本あります。':' ・ 飲むとHP最大＋'+SODA.hp);
        here.disabled=settling||balance<SODA.price;
        carry.disabled=here.disabled||stocked;
        cancel.disabled=settling;
      }
      const blocked=a=>short&&['board','boardBike','depart','land'].includes(a);
      primary.disabled=settling||blocked(action);
      secondary.disabled=settling||blocked(altAction);
      load.disabled=settling||s.kenkichi&&balance<110;
      shopBack.disabled=settling;
      if(status.textContent!==receipt)status.textContent=receipt;
      for(const [node,item] of [[primary,'soda'],[secondary,'tote']]){
        if(shop)node.setAttribute('aria-pressed',String(s.shopItem===item));
        else node.removeAttribute('aria-pressed');
      }
      load.hidden=!(home&&available());
      conditions.waitingBike=!load.hidden;
      hint.hidden=!home||!load.hidden||document.getElementById('town3dCanvas')?.dataset.townWebgl!=='active';
      const savedPier=save?.rpg?.kenkichiArrival;
      exit.textContent=savedPier||s.kenkichi?
        '下船前に閉じても運賃はかかりません。下船後は、画面を開き直すと最後に下船した向島の桟橋から再開します。'+(s.carrying?' 貸出自転車は駅前に戻ります。':''):
        s.carrying?'画面を閉じると尾道に戻り、自転車は駅前の駐輪場に戻ります。':footExit;
      Q('h2').textContent=shop?SHOP:s.phase==='riding'||s.observation&&s.carrying?'向島の海沿い':s.side?'尾道行きの渡し':'向島行きの渡し';
      primary.textContent=load.hidden?label:s.kenkichi?'徒歩で乗船 ¥100':'徒歩で乗船';
      load.textContent=s.kenkichi?'自転車と乗船 ¥110':'自転車と乗船';
      primary.dataset.action=action;
      secondary.hidden=!altAction;
      secondary.textContent=alt;
      secondary.dataset.action=altAction||'';
      if(lastText!==name){
        title.textContent=name;
        desc.textContent=load.hidden||s.kenkichi?note:'駅前の貸出自転車を載せるか、駐輪して徒歩で渡れます。';
        caption.textContent=shop?(s.shopItem?name:'向島の海沿い・店内'):s.phase==='riding'?(s.observation?'桟橋へ':'見晴らしへ'):s.observation?'向島側・見晴らし':s.phase==='sailing'?'尾道水道・航行中':name;
        lastText=name;
      }
      route(s);
      dirty=true;
    }
    function route(s) {
      if(s.phase==='shop')return;
      if(s.phase==='riding'){
        const speed=conditions.still?(s.braking?'ひと休み':'走行中'):
          s.velocity<.1?'停車中':Math.max(1,Math.round(s.velocity*2.2))+' km/h';
        const label=(s.observation?'桟橋へ':'見晴らしへ')+' ・ '+speed;
        if(caption.textContent!==label)caption.textContent=label;
      }
      const road=s.carrying&&(s.phase==='riding'||s.observation);
      const ports=Q('.ferry-ports');
      const marks=s.kenkichi?KENKICHI:TOMIHAMA;
      if(ports.dataset.coast!==String(road)||ports.dataset.kenkichi!==String(s.kenkichi)){
        ports.dataset.coast=String(road);
        ports.dataset.kenkichi=String(s.kenkichi);
        ports.firstElementChild.textContent=road?(s.kenkichi?'兼吉':'富浜'):marks[0];
        ports.lastElementChild.textContent=road?'海峡の見晴らし':marks[1];
      }
      const pos=road?s.coast:s.side===0?s.progress:1-s.progress;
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
      if(s.phase==='shop')drawShop(context,w,h,conditions,s.shopItem);
      else shadeScene(context,w,h,conditions,conditions.still?still:s,conditions.still?0:visualAge);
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
        if((s.phase==='sailing'||s.phase==='riding')&&!conditions.still)route(s);
        if(context&&(dirty||(s.phase!=='shop'&&!conditions.still&&now-painted>31))){
          draw(s); dirty=false; painted=now;
        }
      }
      frame=requestAnimationFrame(tick);
    }
    async function click(event) {
      const control=event.currentTarget,action=control.dataset.action;
      if(settling)return;
      if(action==='back')return onBack?.();
      const sale=()=>!disposed&&trip.snapshot().phase==='shop'&&trip.snapshot().shopItem==='soda';
      if(action==='quote'&&sale()) {
        quoting=true;receipt='';update();
        (here.disabled?cancel:here).focus();
        return;
      }
      if(action==='cancelQuote'&&quoting) {
        quoting=false;receipt='';update();quote.focus();return;
      }
      if((action==='here'||action==='carry')&&quoting&&sale()) {
        quoting=false;settling=true;receipt='保存しています…';update();
        const prior=core?.getSave();
        const result=await settleSoda(core,action,sale);
        if(result.ok){trip.adoptSave(prior,core.getSave());core.syncAll();}
        if(disposed)return;
        settling=false;
        receipt=result.ok?(action==='carry'?'持ち物に1本入れました。スマホの「持ち物」から飲めます。':
          '海を眺めながら飲みました。HP＋'+result.recovered+'。')+' 財布 '+yen(result.wallet):result.reason;
        if(result.ok&&action==='here')trip.input('leaveShop');
        update();
        (result.ok&&action==='here'?secondary:quote).focus({preventScroll:true});
        return;
      }
      if(action==='land'){
        const before=trip.snapshot();
        if(before.phase!=='moored')return;
        settling=true;crossingNote='';update();
        const valid=()=>!disposed&&trip.snapshot().phase==='moored';
        const settlement=await settleCrossing(core,before,valid);
        if(disposed)return;
        settling=false;
        if(settlement.ok){
          if(settlement.old)trip.adoptSave(settlement.old,core.getSave());
          trip.input('land');
          if(settlement.old)core.syncAll();
          if(settlement.amount)crossingNote=yen(settlement.amount)+'を支払い、'+ports(before)[before.dest]+'に着きました。 財布 '+yen(settlement.walletYen);
        } else crossingNote=settlement.reason;
        if(!settlement.ok)(primary.disabled?other:primary).focus({preventScroll:true});
        update();return;
      }
      if(trip.input(action)) {
        quoting=false;receipt='';crossingNote='';
        update();
        if(action==='otherPier')primary.focus({preventScroll:true});
        if(action==='leaveShop')secondary.focus({preventScroll:true});
        else if(action==='visitShop'||(control===secondary && secondary.hidden)||control===load)
          primary.focus({preventScroll:true});
      }
    }
    function visibility(){prevTime=0;dirty=true;}
    function hold(e){if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();}
    const ro = typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
    if(ro)ro.observe(canvas); else window.addEventListener('resize',resize);
    motion.addEventListener?.('change',settings);
    document.addEventListener('visibilitychange',visibility);
    for(const button of buttons)button.addEventListener('click',click);
    host.addEventListener('keydown',hold);
    settings();resize();update();draw(trip.snapshot());frame=requestAnimationFrame(tick);
    return Object.freeze({
      dispose(){
        if(disposed)return;
        disposed=true; trip.dispose(); cancelAnimationFrame(frame); ro?.disconnect();
        if(!ro)window.removeEventListener('resize',resize);
        motion.removeEventListener?.('change',settings);
        document.removeEventListener('visibilitychange',visibility);
        for(const button of buttons)button.removeEventListener('click',click);
        host.removeEventListener('keydown',hold);
      },
      snapshot:trip.snapshot
    });
  }
  const api=Object.freeze({createTrip,mount,ROUTE_MS,SODA,hasSoda,settleSoda});
  if(typeof window!=='undefined') window.__JUN_FERRY=api;
  if(typeof module!=='undefined' && module.exports) module.exports=api;
})();
