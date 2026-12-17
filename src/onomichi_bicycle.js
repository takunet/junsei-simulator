/* A free-life loan bicycle for the existing small Onomichi street grid.
 * Presentation and movement only; no inventory, wallet, clock, RNG or save writes.
 */
(() => {
  'use strict';
  const TAU=2*Math.PI, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const toward=(n,to,d)=>n+clamp(to-n,-d,d), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const length=(x,z)=>Math.hypot(x,z);
  // Coordinates follow the painted two arms of the existing cross, not the
  // map's entire walkable rectangle. There is no riding through lots or piers.
  const lanes=[[-1.92,-9.55,1.92,9.65],[-9.65,-.54,9.65,3.02]];
  const racks=[
    {id:'home',name:'坂の下',x:-4.56,z:2.35,yaw:Math.PI/2,outX:-4.63,outZ:3.48},
    {id:'shops',name:'商店街',x:5.84,z:2.30,yaw:-Math.PI/2,outX:5.78,outZ:3.38},
    // Keep both handlebars clear of the police box on the west curb.
    {id:'station',name:'駅前',x:-.62,z:-8.36,yaw:0,outX:-1.81,outZ:-8.70},
    {id:'south',name:'坂の入口',x:.98,z:8.49,yaw:Math.PI,outX:1.90,outZ:8.99}
  ].map(Object.freeze);
  const frontZ=.68, rearZ=-.65, radius=.424, floor=.081, wheelY=.433;
  const pivotZ=.46, barY=1.157, barZ=.53, crankZ=-.04, crankY=.49, crankR=.164;
  const within=(x,z,[a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d;
  const AHEAD=[[-.23,-.63],[.23,-.63],[-.25,.62],[.25,.62],[0,-1.07],[0,1.10],[0,0]];
  const maxSpeed=11.1, maxSteer=.68, brakingRate=15.4;
  function supported(x,z,heading,buildings=[]){
    const c=Math.cos(heading),s=Math.sin(heading);
    return AHEAD.every(([w,a])=>{
      const xx=x+w*c+a*s,zz=z-w*s+a*c;
      if(!lanes.some(r=>within(xx,zz,r)))return false;
      return !buildings.some(b=>Number.isFinite(b.w)&&Number.isFinite(b.d) &&
        Math.abs(xx-b.x)<b.w*.5+.06&&Math.abs(zz-b.z)<b.d*.5+.06);
    });
  }
  function physics(p,input,dt,canRide=supported){
    const gas=clamp(input.gas||0,0,1), goal=Number.isFinite(input.heading)?input.heading:p.yaw;
    // Bound the distance of a single contact step for low frame rates.
    let left=clamp(dt,0,.075), hit=false;
    while(left>1e-6){
      const h=Math.min(left,1/100);left-=h;
      const delta=wrap(goal-p.yaw), angle=Math.abs(delta);
      const steerGoal=gas>.08 ? clamp(delta*1.58,-maxSteer,maxSteer):0;
      p.steer=toward(p.steer,steerGoal,h*(p.speed>6?2.25:4.95));
      const aligning=angle>1.45;
      const desired=input.braking ? 0 : gas*maxSpeed*(aligning?.115:
        clamp(1-.60*angle,.22,1))*(1-Math.abs(p.steer)*.37);
      const rate=input.braking ? brakingRate : gas<.08 ? 4.3 : p.speed>desired ? 9.0 : 7.9;
      p.speed=toward(p.speed,desired,h*rate);
      const speedYaw=p.speed*Math.tan(p.steer)/1.29;
      // Near rest the player can balance with a foot down and turn the bars;
      // the frame is still contact-tested. At riding speed there is no strafe.
      const assist=!input.braking&&gas>.08&&p.speed<1.6?Math.sign(delta)*Math.min(angle*3.5,1.48)*(1-p.speed/1.6):0;
      const dyaw=clamp((speedYaw+assist)*h,-angle-.018,angle+.018);
      const yaw=wrap(p.yaw+dyaw), mid=wrap(p.yaw+dyaw*.5);
      const forward=p.speed*h, nx=p.x+Math.sin(mid)*forward,nz=p.z+Math.cos(mid)*forward;
      const faced=canRide(nx,nz,yaw);
      if(faced){
        p.x=nx;p.z=nz;p.yaw=yaw;
        p.spin=(p.spin+forward/radius)%TAU;
        if(gas>.09&&!input.braking)p.crank=(p.crank+h*(.9+Math.min(p.speed,8)*.84)*gas)%TAU;
      }else{
        // No teleport, bounce, or snap through a curb. A valid stationary
        // orientation can still swing the front wheel away from the edge.
        if(canRide(p.x,p.z,yaw))p.yaw=yaw;
        else if(!input.braking&&gas>.08&&angle>.40&&p.speed<1.3){
          // Low-speed foot dab at a curb: make space to turn without a
          // free on-the-spot spin or a jump beyond the safe footprint.
          const back=.82*h, bx=p.x-Math.sin(p.yaw)*back,bz=p.z-Math.cos(p.yaw)*back;
          if(canRide(bx,bz,p.yaw)){
            p.x=bx;p.z=bz;p.spin=(p.spin-back/radius+TAU)%TAU;
          }
        }
        p.speed=toward(p.speed,0,h*29);
        hit=true;
      }
      const leanGoal=clamp(p.steer*p.speed*.075,-.28,.28);
      p.lean=toward(p.lean,leanGoal,h*2.9);
    }
    if(p.speed<.015)p.speed=0;
    return hit;
  }

  // Original procedural commuter model. Locally +Z is forward, +X is axle.
  const ink=[.085,.103,.109], graphite=[.15,.18,.19], chrome=[.60,.69,.68];
  const deep=[.045,.22,.22], teal=[.07,.41,.39], cream=[.92,.84,.62], rubber=[.064,.071,.081];
  const bodyMesh=[], turningMesh=[], tireMesh=[], rackMesh=[];
  const vec=(x,y,z)=>[x,y,z], mul=(a,b)=>a.map(v=>v*b);
  const plus=(a,b)=>a.map((v,i)=>v+b[i]), minus=(a,b)=>a.map((v,i)=>v-b[i]);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>mul(a,1/(Math.hypot(...a)||1));
  function vertex(mesh,p,n,col,light=0){mesh.push(...p,...n,...col,light)}
  function tube(mesh,a,b,r,col,light=0,k=8,rEnd=r){
    const axis=unit(minus(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.82?[1,0,0]:[0,1,0])),v=cross(axis,u);
    function at(t){
      const n=plus(mul(u,Math.cos(t)),mul(v,Math.sin(t)));
      return [plus(a,mul(n,r)),plus(b,mul(n,rEnd)),n];
    }
    for(let j=0;j<k;j++){
      const [q,w,n]=at(TAU*j/k),[p,e,m]=at(TAU*(j+1)/k);
      for(const [px,nx] of [[q,n],[p,m],[e,m],[q,n],[e,m],[w,n]])vertex(mesh,px,nx,col,light);
      for(const px of [b,w,e])vertex(mesh,px,axis,col,light);
      for(const px of [a,p,q])vertex(mesh,px,mul(axis,-1),col,light);
    }
  }
  function torus(mesh,axisX,major,minor,col,glow=0,segments=32,sides=7,base=[0,0,0]){
    function at(t,a){
      const sn=Math.sin(t),cn=Math.cos(t),c=Math.cos(a),s=Math.sin(a);
      const p=[minor*s,(major+minor*c)*cn,(major+minor*c)*sn],n=[s,c*cn,c*sn];
      return axisX?[plus(p,base),n]:[plus([p[2],p[1],p[0]],base),[n[2],n[1],n[0]]];
    }
    for(let j=0;j<segments;j++)for(let k=0;k<sides;k++){
      const t=TAU*j/segments,u=TAU*(j+1)/segments,a=TAU*k/sides,b=TAU*(k+1)/sides;
      const P=at(t,a),Q=at(u,a),R=at(u,b),S=at(t,b);
      for(const [x,n] of axisX?[P,Q,R,P,R,S]:[P,R,Q,P,S,R])vertex(mesh,x,n,col,glow);
    }
  }
  function slab(mesh,x,y,z,sx,sy,sz,col,gloss=0){
    const a=sx/2,b=sy/2,c=sz/2;
    for(const [n,cs] of [
      [[0,1,0],[[-a,b,-c],[-a,b,c],[a,b,c],[a,b,-c]]],
      [[0,-1,0],[[-a,-b,c],[-a,-b,-c],[a,-b,-c],[a,-b,c]]],
      [[1,0,0],[[a,-b,-c],[a,b,-c],[a,b,c],[a,-b,c]]],
      [[-1,0,0],[[-a,-b,c],[-a,b,c],[-a,b,-c],[-a,-b,-c]]],
      [[0,0,1],[[-a,-b,c],[a,-b,c],[a,b,c],[-a,b,c]]],
      [[0,0,-1],[[a,-b,-c],[-a,-b,-c],[-a,b,-c],[a,b,-c]]]
    ])for(const j of [0,1,2,0,2,3])vertex(mesh,plus(cs[j],[x,y,z]),n,col,gloss);
  }
  const stem=[0,.86,.467], neck=[0,.65,.44], bb=[0,crankY,crankZ], join=[0,.83,-.25], seat=[0,1.01,-.282];
  tube(bodyMesh,bb,neck,.044,teal,.06,11);
  tube(bodyMesh,neck,stem,.050,deep,.08,11);
  tube(bodyMesh,bb,join,.039,teal,.06,10);
  tube(bodyMesh,join,[0,.964,-.28],.032,chrome,.15);
  tube(bodyMesh,[0,.954,-.392],[0,1.005,-.114],.087,graphite,.07,8,.039);
  for(const s of [-1,1]){
    tube(bodyMesh,[s*.092,wheelY,rearZ],[s*.04,.76,-.26],.021,teal,.05);
    tube(bodyMesh,[s*.094,wheelY,rearZ],[s*.053,crankY,crankZ],.022,deep,.04);
    tube(bodyMesh,[s*.088,.88,-.87],[s*.088,.88,-.36],.016,chrome,.16);
    tube(bodyMesh,[s*.088,.88,-.57],[s*.08,wheelY+.077,rearZ],.014,chrome,.13);
    tube(bodyMesh,[0,crankY,0],[s*.13,crankY,0],.034,chrome,.08);
  }
  for(const z of [-.84,-.68,-.52,-.36])tube(bodyMesh,[-.087,.88,z],[.087,.88,z],.014,chrome,.17);
  tube(bodyMesh,[.11,.479,-.648],[.11,.51,.02],.049,deep,.04,9,.075);
  slab(bodyMesh,0,.788,-.969,.102,.046,.035,[.81,.103,.071],.24);
  for(const [z,y,w] of [[.46,.838,.079],[.35,.656,.072]])slab(bodyMesh,0,y,z,w,.026,.051,cream,.09);
  const hand=(side)=>{
    // Local to the turning head. Used by the articulated avatar as well.
    return [side*.292,barY,barZ];
  };
  for(const s of [-1,1]){
    tube(turningMesh,[s*.073,wheelY,frontZ],[s*.06,.773,.461],.024,chrome,.10,9);
    tube(turningMesh,[0,1.11,.465],[s*.181,1.13,.617],.018,chrome,.11);
    tube(turningMesh,[s*.181,1.13,.617],hand(s),.018,chrome,.09);
    tube(turningMesh,[s*.224,barY-.013,barZ+.049],[s*.331,barY+.002,barZ-.02],.029,rubber);
    tube(turningMesh,[s*.221,barY-.035,barZ-.027],[s*.309,barY-.033,barZ-.062],.011,chrome,.12);
  }
  tube(turningMesh,[0,.77,.459],[0,1.12,.466],.027,chrome,.10);
  tube(turningMesh,[0,.786,.596],[0,.786,.695],.064,ink,.06,12);
  tube(turningMesh,[0,.786,.690],[0,.786,.703],.051,[.98,.93,.78],.55,12);
  torus(tireMesh,true,radius-.045,.040,rubber,.015);
  torus(tireMesh,true,radius-.071,.021,chrome,.135,28,5);
  tube(tireMesh,[-.093,0,0],[.093,0,0],.031,chrome,.07,9);
  for(let j=0;j<12;j++){
    const a=TAU*j/12,b=a+(j%2?.16:-.16);
    tube(tireMesh,[(j%2?.047:-.044),Math.cos(b)*.013,Math.sin(b)*.013],
      [0,Math.cos(a)*.354,Math.sin(a)*.354],.005,chrome,.08,4);
  }
  for(const w of [-.05,.05])torus(bodyMesh,true,.096,.012,chrome,.12,16,6,[w,crankY,crankZ]);
  for(const x of [-.31,0,.31]){
    tube(rackMesh,[x,.162,-.22],[x,.59,-.22],.031,chrome,.06,8);
    tube(rackMesh,[x,.59,-.22],[x,.64,.025],.031,chrome,.06,8);
    tube(rackMesh,[x,.64,.025],[x,.55,.25],.031,chrome,.06,8);
    tube(rackMesh,[x,.55,.25],[x,.162,.25],.031,chrome,.06,8);
  }
  for(const z of [-.24,.24])slab(rackMesh,0,.065,z,.77,.062,.10,graphite);

  const crankMesh=[], pedalMesh=[];
  tube(crankMesh,[0,0,0],[0,crankR,0],.018,chrome,.11);
  slab(pedalMesh,0,0,0,.103,.028,.069,graphite);
  slab(pedalMesh,.046,0,.032,.041,.018,.009,[.94,.56,.16],.19);
  const inkStrip=[];
  slab(inkStrip,0,.021,0,.76,.012,.32,[.18,.29,.275],.02);
  function emit(out,mesh,p,{ox=0,oy=0,oz=0,spin=0,steer=0,frame=0,lean=0}={}){
    const cy=Math.cos(p.yaw+frame),sy=Math.sin(p.yaw+frame);
    const cs=Math.cos(steer),ss=Math.sin(steer),ci=Math.cos(spin),si=Math.sin(spin);
    const cb=Math.cos(lean),sb=Math.sin(lean);
    for(let i=0;i<mesh.length;i+=10){
      const qx=mesh[i]+ox,qy=mesh[i+1]*ci-mesh[i+2]*si+oy,qz=mesh[i+1]*si+mesh[i+2]*ci+oz;
      const nx=mesh[i+3],ny=mesh[i+4]*ci-mesh[i+5]*si,nz=mesh[i+4]*si+mesh[i+5]*ci;
      const x=qx*cs+(qz-pivotZ)*ss,z=(qz-pivotZ)*cs-qx*ss+pivotZ;
      const u=nx*cs+nz*ss,w=nz*cs-nx*ss;
      const lx=x*cb+qy*sb,ly=qy*cb-x*sb,nu=u*cb+ny*sb,nv=ny*cb-u*sb;
      out.push(p.x+lx*cy+z*sy,floor+ly,p.z+z*cy-lx*sy,
        nu*cy+w*sy,nv,w*cy-nu*sy,mesh[i+6],mesh[i+7],mesh[i+8],mesh[i+9]);
    }
  }
  function linkTargets(p){
    const c=Math.cos(p.steer),s=Math.sin(p.steer);
    return {
      saddle:seat.slice(),
      pedals:[-1,1].map((side,i)=>{
        const a=p.crank+(side<0?Math.PI:0);
        return [side*.167,crankY+Math.cos(a)*crankR,crankZ+Math.sin(a)*crankR];
      }),
      hands:[-1,1].map(side=>{
        const [x,y,z]=hand(side);
        return [x*c+(z-pivotZ)*s,y,(z-pivotZ)*c-x*s+pivotZ];
      }),
      lean:p.lean,speed:p.speed
    };
  }

  function create(state,{canvas=null,buildings=[]}={}){
    // Only a borrowed bicycle in this town, not a purchase or another save slot.
    let dock=racks[0],mounted=false,brake=false,manualBrake=false,edge='',ui=null,obs=null;
    let owner=null, loan=null, lastStatus='',lastSpeed='';
    const p={x:dock.x,z:dock.z,yaw:dock.yaw,speed:0,steer:0,lean:0,spin:0,crank:0};
    const root=()=>window.__JUN_CORE;
    const free=()=>root()?.mode==='free';
    const visible=()=>free()&&canvas?.isConnected&&canvas.dataset.townWebgl==='active'&&!document.hidden&&
      !document.querySelector('#titleScreen:not(.hidden),#rpgShell.hidden,#rpgSubView.open,#rpgEventModal.open,#hamburgerBackdrop.open,#travelOverlay.show');
    const fixed=(x,z,yaw)=>supported(x,z,yaw,buildings);
    const inReach=(q,x,z,range=1.78)=>length(q.x-x,q.z-z)<range;
    const campusApproach=racks.find(r=>r.id==='south');
    const atCampusApproach=()=>mounted&&inReach(campusApproach,p.x,p.z,2.1);
    const nearest=()=>racks.reduce((a,b)=>length(a.x-p.x,a.z-p.z)<length(b.x-p.x,b.z-p.z)?a:b);
    const lockWalker=()=>{
      state.junX=p.x;state.junZ=p.z;state.heading=p.yaw;
      state.targetX=p.x;state.targetZ=p.z;
      state.walking=false;state.onArrive=null;
    };
    function consume(){
      state.joyX=state.joyY=state.keyX=state.keyY=0;
      state.sprinting=false;
      brake=manualBrake=false;
    }
    function cancelMomentum(){
      if(!mounted)return;
      consume();p.speed=0;p.steer=0;p.lean=0;
    }
    function park(q){
      mounted=false; dock=q; consume();
      Object.assign(p,{x:q.x,z:q.z,yaw:q.yaw,speed:0,steer:0,lean:0});
      edge='';
    }
    function stopAt(q){
      park(q);
      state.junX=state.targetX=q.outX;state.junZ=state.targetZ=q.outZ;
      state.heading=q.yaw;state.walking=false;state.onArrive=null;
    }
    function toggle(){
      if(!visible()||loan)return false;
      if(!mounted){
        if(!inReach(dock,state.junX,state.junZ)||!fixed(dock.x,dock.z,dock.yaw))return false;
        Object.assign(p,{x:dock.x,z:dock.z,yaw:dock.yaw,speed:0,steer:0,lean:0,spin:0,crank:0});
        consume();lockWalker();mounted=true;owner=root()?.getSave();edge='';
        if(canvas.tabIndex<0)canvas.tabIndex=-1;
        canvas.focus({preventScroll:true});
      }else{
        const q=nearest();
        if(p.speed>.39 || !inReach(q,p.x,p.z,1.54))return false;
        stopAt(q);
      }
      update();
      return true;
    }
    const keyBrake=e=>{
      if(!mounted || !visible() || ['INPUT','TEXTAREA','SELECT','BUTTON'].includes(document.activeElement?.tagName))return;
      if(e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();brake=true;}
    };
    const keys=e=>{
      if(!visible()||e.repeat||document.activeElement?.isContentEditable ||
        ['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;
      if(e.code==='KeyB'){
        e.preventDefault();e.stopImmediatePropagation();toggle();
      }
    };
    function mountHUD(){
      if(ui||!canvas?.parentElement)return;
      const host=document.createElement('section');
      host.className='jun-bike-hud';host.id='junBikeHUD';host.hidden=true;
      host.setAttribute('aria-label','貸出自転車');
      const badge=document.createElement('div');
      badge.className='jun-bike-tag'; badge.textContent='自転車 ／ 尾道の街なか';
      const btn=document.createElement('button');btn.type='button';btn.id='junBikeToggle';
      btn.addEventListener('click',toggle);
      const lever=document.createElement('button');lever.type='button';lever.id='junBikeBrake';
      lever.textContent='ブレーキ';lever.hidden=true;
      lever.setAttribute('aria-label','ブレーキ。長押しまたは切り替え');lever.setAttribute('aria-pressed','false');
      let press=null;
      lever.addEventListener('pointerdown',e=>{
        if(!mounted)return;
        press=e.pointerId;lever.setPointerCapture(e.pointerId);
        brake=true;manualBrake=false;lever.setAttribute('aria-pressed','true');
      });
      function release(){
        press=null;brake=false;lever.setAttribute('aria-pressed',String(manualBrake));
      }
      lever.addEventListener('lostpointercapture',release);
      lever.addEventListener('pointercancel',release);
      lever.addEventListener('pointerup',release);
      lever.addEventListener('click',e=>{
        if(!mounted || e.detail || press!==null)return;
        manualBrake=!manualBrake;lever.setAttribute('aria-pressed',String(manualBrake));
      });
      const campus=document.createElement('button');
      campus.type='button';campus.id='junBikeCampus';campus.hidden=true;
      campus.textContent='大学の坂へ';
      campus.addEventListener('click',()=>{
        if(!visible()||!atCampusApproach()||p.speed>.39||loan)return;
        if(window.__JUN_CAMPUS?.open(root(),window.__JUN_RPG,{commuteFromTown:true}))stopAt(campusApproach);
      });
      const number=document.createElement('span');
      number.className='jun-bike-speed';number.hidden=true;
      const help=document.createElement('p');help.setAttribute('role','status');
      host.append(badge,btn,lever,campus,number,help);canvas.parentElement.append(host);
      ui={host,btn,lever,campus,number,help};
      window.addEventListener('keydown',keys,{capture:true});
      window.addEventListener('keydown',keyBrake,{capture:true});
      window.addEventListener('keyup',up);
      window.addEventListener('blur',cancelMomentum);
      document.addEventListener('visibilitychange',update);
      obs=new MutationObserver(update);
      for(const node of document.querySelectorAll('#titleScreen,#rpgShell,#rpgSubView,#rpgEventModal,#hamburgerBackdrop,#travelOverlay')){
        obs.observe(node,{attributes:true,attributeFilter:['class']});
      }
    }
    function up(e){if(e.code==='Space')brake=false;}
    function update(){
      if(!ui)return;
      const active=visible();
      if(!active && mounted)cancelMomentum();
      ui.host.hidden=!active;
      if(!active)return;
      const q=mounted?nearest():dock, close=mounted?inReach(q,p.x,p.z,1.54):inReach(q,state.junX,state.junZ);
      const can=mounted?p.speed<=.39&&close:close&&fixed(q.x,q.z,q.yaw);
      const label=mounted?'降りて駐輪':'自転車に乗る';
      if(ui.btn.textContent!==label)ui.btn.textContent=label;
      if(ui.btn.disabled===can)ui.btn.disabled=!can;
      ui.host.dataset.riding=String(mounted);
      ui.host.dataset.dock=q.id;
      ui.lever.hidden=!mounted;
      ui.number.hidden=!mounted;
      const campusNearby=atCampusApproach();
      if(ui.campus.hidden===campusNearby)ui.campus.hidden=!campusNearby;
      const campusCanEnter=campusNearby&&p.speed<=.39;
      if(ui.campus.disabled===campusCanEnter)ui.campus.disabled=!campusCanEnter;
      ui.lever.setAttribute('aria-pressed',String(brake||manualBrake));
      const speed=p.speed<.05?'停車中':Math.max(1,Math.round(p.speed*2.2))+' km/h';
      if(mounted&&lastSpeed!==speed){ui.number.textContent=speed;lastSpeed=speed;}
      const message=mounted?
        ((campusNearby&&p.speed>.39?'大学方面の分岐。ブレーキで停車できます。':edge) || (close ? q.name+'の駐輪場'+(can?'に停められます。':'。ブレーキで停車。'):
          '道なりに進む。大学へは坂の入口で停車。'))
        : (close ? q.name+'の貸出自転車。無料・時間消費なし。海岸通りで渡船に載せられます。' : q.name+'の駐輪場に自転車があります。');
      if(lastStatus!==message){ui.help.textContent=message;lastStatus=message;}
    }
    function tick(dt){
      if(free()&&canvas?.dataset.townWebgl==='active')mountHUD();
      if(mounted&&(!free()||owner!==root()?.getSave()))stopAt(dock);
      if(!mounted||!visible()){update();return mounted;}
      const inX=Math.abs(state.keyX)>.05?state.keyX:state.joyX,inY=Math.abs(state.keyY)>.05?state.keyY:state.joyY;
      const c=Math.cos(state.camYaw),s=Math.sin(state.camYaw);
      const gas=length(inX,inY), heading=gas>.08?Math.atan2(inX*c-inY*s,inX*s+inY*c):p.yaw;
      const braking=brake||manualBrake;
      const aboutToHit=physics(p,{gas:gas<.105?0:gas,heading,braking},dt,fixed);
      edge=aboutToHit?'車道の端です。ハンドルを戻すか、向きを変えてください。':'';
      lockWalker();update();
      return true;
    }
    function draw(out,look){
      if(!free())return false;
      for(const q of racks){
        const n={x:q.outX,z:q.outZ,yaw:q.yaw};
        emit(out,rackMesh,n);
        emit(out,inkStrip,q);
      }
      if(loan)return false;
      const lean=mounted?p.lean:-.096;
      emit(out,bodyMesh,p,{lean});
      emit(out,tireMesh,p,{oy:wheelY,oz:rearZ,spin:p.spin,lean});
      emit(out,tireMesh,p,{oy:wheelY,oz:frontZ,spin:p.spin,steer:p.steer,lean});
      emit(out,turningMesh,p,{steer:p.steer,lean});
      for(const side of [-1,1]){
        const a=p.crank+(side<0?Math.PI:0);
        emit(out,crankMesh,p,{ox:side*.137,oy:crankY,oz:crankZ,spin:a,lean});
        emit(out,pedalMesh,p,{ox:side*.167,oy:crankY+Math.cos(a)*crankR,oz:crankZ+Math.sin(a)*crankR,lean});
      }
      if(!mounted)return false;
      window.__JUN_WALKER?.drawPosed?.(out,look||window.__JUN_AVATAR?.DEFAULT_AVATAR,
        {x:p.x,y:floor,z:p.z,yaw:p.yaw,time:state.time,action:'bicycle',ride:linkTargets(p)});
      return true;
    }
    const canBoard=()=>free()&&canvas?.dataset.townWebgl==='active'&&!mounted&&!loan&&
      dock.id==='station'&&owner===root().getSave();
    function takeFerryBike(){
      if(!canBoard())return null;
      // One session-only commuter. Hide it from the street until cancellation,
      // disembarkation or closing the local scene returns this exact loan.
      const motion=loan={...p,x:0,z:0,yaw:0};
      return Object.freeze({
        motion,
        step(dt,braking,remaining){
          const brake=braking||remaining<motion.speed**2/(2*brakingRate)+.22;
          if(loan===motion)physics(motion,{gas:brake?0:.58,braking:brake},dt,()=>true);
        },
        adoptSave(expected,next){
          if(loan===motion&&owner===expected&&next===root()?.getSave())owner=next;
        },
        release(){
          if(loan!==motion)return;
          loan=null;
          p.spin=motion.spin;p.crank=motion.crank;
        }
      });
    }
    function leaveForTravel(locId){
      if(!mounted)return;
      // One-touch facility travel remains a walking action. Return the loan
      // bike to its pickup rack without teleporting the player's body.
      const x=p.x,z=p.z,yaw=p.yaw;
      stopAt(dock);
      state.junX=state.targetX=x;state.junZ=state.targetZ=z;state.heading=yaw;
      // Commit the transfer only if this trip actually reaches the station.
      // A cancelled walk must not send a bike ahead of its rider.
      if(locId==='locQuay')return ()=>{
        if(!mounted&&free()&&owner===root().getSave())park(racks.find(r=>r.id==='station'));
      };
      window.__JUN_RPG?.showToast?.(dock.name+'に貸出自転車を返し、徒歩で移動します。');
      update();
    }
    function dispose(){
      obs?.disconnect();ui?.host.remove();ui=null;
      window.removeEventListener('keydown',keys,true);
      window.removeEventListener('keydown',keyBrake,true);
      window.removeEventListener('keyup',up);
      window.removeEventListener('blur',cancelMomentum);
      document.removeEventListener('visibilitychange',update);
    }
    return {tick,draw,leaveForTravel,takeFerryBike,dispose,mounted:()=>mounted,
      snapshot:()=>({...p,mounted,dock:dock.id,canBoard:canBoard(),onFerry:!!loan})};
  }
  window.__JUN_BICYCLE=Object.freeze({create,physics,supported,racks:Object.freeze(racks)});
})();
