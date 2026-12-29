'use strict';
const assert=require('node:assert/strict'), crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const exact={
 base:'4e07bb515515d174adc45a2f1dc632d249560b8237dfb77c0d8d0d7fcbe5cf90',
 candidate:'bc1c2884cb8c1ff54b2bb8babdcce05d236eac810b70b1ba12699024ec282338'
};
const marker='    const markFall = (coin, label, color) => {';
const start='    const drawMedal = (ctx) => {';
const end='    const drawSmart = (ctx) => {';
function once(s,a,b){assert.equal(s.split(a).length,2,'ambiguous diagnostic anchor '+a.slice(0,75));return s.replace(a,b);}
const prefix=`    // SHA-bound diagnostics-only observer; not a shipped game API.
    const __pdReceipts=[], __pdDrops=[];
    let __pdArm=false,__pdBefore=null,__pdBeforeSave=null,__pdRects=[],__pdLast=null;
    const __pdSave=()=>{const o=JSON.parse(JSON.stringify(core.getSave()));delete o.lastSavedAt;return o;};
    const __pdSnapshot=()=>({coins:coins.map(c=>({
      id:upperTray.ownerId(c),kind:c.kind,silver:!!c.silver,x:c.x,y:c.y,r:c.r,vx:c.vx,vy:c.vy,spin:c.spin,
      upper:upperTray.view(c),checker:checkerTrack.get(c)?JSON.parse(JSON.stringify(checkerTrack.get(c))):null
    })),upper:upperTray.inspect(),detached:upperTray.inspectDetached(),tower:towerPort.inspect(),
      pusherT,dropCd,dropX,dropTotal,collected,sideFalls,jp:jpCount,orb:orbCount,jpPool,feverUntil,slotQueue,slotSpinUntil,slotResult,
      paused:medalPhysicsPaused,medals:r.medals,wallet:core.getSave().walletYen,
      rng:window.__PD_RNG_AUDIT__.calls(),receipts:__pdReceipts.slice(),drops:__pdDrops.slice()});
    window.__PD_SHIOGANE_AUDIT__=Object.freeze({
      snapshot:__pdSnapshot,save:__pdSave,arm:()=>{__pdLast=null;__pdArm=true;},last:()=>__pdLast
    });
    const __pdBegin=()=>{if(!__pdArm)return null;__pdRects=[];__pdBefore=__pdSnapshot();__pdBeforeSave=__pdSave();return __pdBefore;};
    const __pdDraw=(c,img,x,y,w,h)=>{if(__pdArm){const m=c.getTransform(),pp=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([u,v])=>[m.a*u+m.c*v+m.e,m.b*u+m.d*v+m.f]);
      __pdRects.push([Math.floor(Math.min(...pp.map(q=>q[0])))-1,Math.floor(Math.min(...pp.map(q=>q[1])))-1,Math.ceil(Math.max(...pp.map(q=>q[0])))+1,Math.ceil(Math.max(...pp.map(q=>q[1])))+1]);}
      return c.drawImage(img,x,y,w,h);
    };
    const __pdEnd=(c,b)=>{if(!b)return;__pdLast={before:b,after:__pdSnapshot(),beforeSave:__pdBeforeSave,afterSave:__pdSave(),rects:__pdRects.slice(),width:c.canvas.width,height:c.canvas.height,png:c.canvas.toDataURL('image/png')};__pdArm=false;};
`;
function instrument(s){
 const before=s;
 s=once(s,marker,marker+`\n      __pdReceipts.push({id:upperTray.ownerId(coin),kind:coin.kind,label,x:coin.x,y:coin.y,r:coin.r,pusherT,dropTotal});`);
 const drop='coins.push(c); trackChecker(c); upperTray.admit(c);';
 s=once(s,drop,drop+`\n        __pdDrops.push({id:upperTray.ownerId(c),kind:c.kind,x:c.x,y:c.y,r:c.r,dropTotal,pusherT});`);
 const a=s.indexOf(start),b=s.indexOf(end,a);assert(a>=0&&b>a&&s.indexOf(start,a+start.length)<0);
 let draw=s.slice(a,b);assert.equal(draw.split('ctx.drawImage(chipImage(').length,5);
 draw=draw.replaceAll('ctx.drawImage(chipImage(','__pdDraw(ctx,chipImage(');
 draw=once(draw,start,start+'\n      const __pdHeld=__pdBegin();');
 assert(draw.endsWith('    };\n'));
 draw=draw.slice(0,-'    };\n'.length)+'      __pdEnd(ctx,__pdHeld);\n    };\n';
 return {text:s.slice(0,a)+prefix+draw+s.slice(b),anchorCount:8,shaOriginal:sha(before)};
}
module.exports={sha,exact,instrument};
