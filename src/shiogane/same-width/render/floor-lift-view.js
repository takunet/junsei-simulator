/* Original floor elevator and split steel shutters. An exclusively read-only Canvas pass.
 * Geometry, actual shutter opening, and every medal position belong to the producer.
 * A construction announcement or a target count never creates a visible medal.
 */
((root)=>{
  'use strict';
  const f=Number.isFinite,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const phases=new Set(['open','rise','close']);
  const courseProgress=(a)=>Number.isFinite(a?.rowClock)?clamp(a.rowClock,0,1):null;
  function reflectedWarmth(a,reduced=false){
    if(a?.phase!=='rise'||a.shutter<.90)return .05;
    if(reduced)return .35;
    const t=a.rowClock;
    if(!Number.isFinite(t)||!['climbing','seating'].includes(a.rowPhase))return .28;
    // A small continuous reflection on the lip, not a flashing lamp. Mechanical
    // time comes from the solver. Full amplitude is sub-pixel even at desktop.
    const u=Math.sin(Math.PI*clamp(t,0,1))**2;
    return .33+.11*u;
  }
  function intake(scene,deck,fallback){
    const op=scene?.liftAperture??scene?.construction?.aperture??scene?.geometry?.liftAperture??fallback;
    if(!op||![op.x,op.z,op.width,op.depth,deck?.mainY,deck?.mainHalf,deck?.mainBack,deck?.mainLip].every(f)||
      op.width<.20||op.depth<.20||op.width>.84||op.depth>.84)return null;
    const h={x0:op.x-op.width*.5,x1:op.x+op.width*.5,z0:op.z-op.depth*.5,z1:op.z+op.depth*.5,y:deck.mainY};
    const margin=.019;
    if(h.x0< -deck.mainHalf+margin||h.x1>deck.mainHalf-margin||h.z0<deck.mainBack+margin||h.z1>deck.mainLip-margin)return null;
    // Real checker mouths are measured in the same world plane, and take precedence.
    for(const o of scene.checkers||[]){
      if(![o?.x,o?.z,o?.width,o?.depth].every(f)||o.width<=0||o.depth<=0)continue;
      if(o.x+o.width*.5>h.x0-margin&&o.x-o.width*.5<h.x1+margin&&
         o.z+o.depth*.5>h.z0-margin&&o.z-o.depth*.5<h.z1+margin)return null;
    }
    const a=scene.construction;
    const active=!!(a&&phases.has(a.phase)&&typeof a.towerId==='string'&&a.towerId.length);
    const shutter=active&&f(a.shutter)?clamp(a.shutter,0,1):0;
    const halfGap=op.width*.5*shutter;
    return {h,x:op.x,z:op.z,width:op.width,depth:op.depth,shutter,
      gap:[op.x-halfGap,op.x+halfGap],phase:active?a.phase:'closed',
      towerId:active?a.towerId:null,rowClock:active?courseProgress(a):null,rowPhase:active?a.rowPhase:null,
      yaw:active&&f(a.yaw)?a.yaw:null,rows:active&&Number.isInteger(a.raised)?a.raised:null,
      ids:active&&Array.isArray(a.pieceIds)?new Set(a.pieceIds.slice(0,1000)):null};
  }
  function belongs(q,opening){
    return !!(opening?.towerId&&q?.towerId===opening.towerId&&
      (!opening.ids||opening.ids.has(q.key??q.medalId)));
  }
  function parts(coins,a,thickness=.0063,floorY=0){
    if(!a?.towerId){
      // A physically blocked lift can temporarily omit construction state.
      // Never make its below-floor IDs visible over the stationary deck.
      const above=coins.filter(p=>!((p?.stage==='lift'||p?.support==='lift')&&f(p.y)&&p.y<floorY));
      return {above,below:[],hidden:coins.length-above.length};
    }
    const above=[],below=[];
    let hidden=0;
    for(const q of coins){
      if(!f(q?.y)||q.y>=a.h.y){above.push(q);continue;}
      if(!belongs(q,a)){
        if(q?.stage==='lift'||q?.support==='lift')hidden++;
        else above.push(q);
        continue;
      }
      const {h,gap}=a;
      if(a.shutter>0&&q.y>=h.y-.10-thickness&&q.x>=gap[0]&&q.x<=gap[1]&&q.z>=h.z0&&q.z<=h.z1)below.push(q);
      else hidden++;
    }
    return {above,below,hidden};
  }
  function drawDeck(p,g,{reduced=false}={}){
    if(!g)return;
    const {h,gap:g0,x,shutter}=g,{x0,x1,z0,z1,y}=h;
    const Y=y+.008,wall=y-.115;
    // The lip is level with the fixed deck. No opaque backdrop across gameplay.
    p.bed(x0-.016,x1+.016,z0-.016,z1+.016,Y,['#594336','#a58966','#65523e'],'#29212a');
    p.bed(x0,x1,z0,z1,Y+.001,['#1f151a','#100d11','#1d181c'],'#32242a');
    if(shutter>0){
      p.front(g0[0],g0[1],z0,wall,Y,['#22181c','#141013','#09070b'],'#21161a');
      p.line([[g0[0],wall+.035,z0],[g0[1],wall+.035,z0]],'#7944269a',.65);
    }
    const panels=[[x0,g0[0],1],[g0[1],x1,-1]];
    for(const [j,k,side] of panels){
      if(k-j<.003)continue;
      const edge=side===1?k:j;
      p.bed(j,k,z0+.004,z1-.004,Y+.002,['#453333','#775b49','#9b7c59','#5c4339'],'#36272a');
      p.line([[edge,Y+.005,z0+.012],[edge,Y+.005,z1-.011]],'#d0a578a3',.77);
      for(let i=1;i<=3;i++){
        const v=side===1?j+(k-j)*i/5:k-(k-j)*i/5;
        p.line([[v,Y+.005,z0+.025],[v,Y+.005,z1-.022]],i%2?'#cfab7b3b':'#291b2465',.54);
      }
    }
    p.line([[x0,Y+.006,z1],[x1,Y+.006,z1]],'#d7b77f9e',1.05);
    // Recessed amber indicators only. No flashing or synthetic material.
    const lit=g.phase==='rise'&&shutter>.90,warm=reflectedWarmth(g,reduced);
    for(const sign of [-1,1]){
      const left=x+sign*(g.width*.5+.006)-.003;
      p.bed(left,left+.006,z0+.03,z0+.071,Y+.003,lit?'#caa273':'#554135');
    }
    if(lit){
      // The recessed lamp is static. A faint brass specular glint marks the
      // mechanical lead-in into a seating row. Yaw is never applied here:
      // the six world positions from the solver already include it.
      const shoulder=.070,range=Math.min(g.width*.29,.09);
      p.line([[x0+.011,Y+.004,z1-shoulder],[x0+.011+range,Y+.004,z1-shoulder]],
        'rgba(231,172,102,'+warm.toFixed(3)+')',.61);
      p.line([[x1-.011-range,Y+.004,z1-shoulder],[x1-.011,Y+.004,z1-shoulder]],
        'rgba(231,172,102,'+warm.toFixed(3)+')',.61);
    }
  }
  function clipUnder(c,p,g,draw){
    if(!g||g.shutter<=0||typeof draw!=='function')return 0;
    const {h,gap}=g,Y=h.y+.008;
    c.save();
    try{
      p.path([[gap[0],Y,h.z0],[gap[1],Y,h.z0],[gap[1],Y,h.z1],[gap[0],Y,h.z1]]);
      c.clip();return draw();
    }finally{c.restore();}
  }
  const api=Object.freeze({intake,belongs,parts,drawDeck,clipUnder,reflectedWarmth});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.__JUN_SHIOGANE_FLOOR_LIFT_VIEW=api;
})(globalThis);
