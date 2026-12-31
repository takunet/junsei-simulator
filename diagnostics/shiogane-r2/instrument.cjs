'use strict';
// Source-only diagnostic. No simulation setters, clock manipulation, game input or storage writes.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,'ambiguous anchor '+a.slice(0,85));return s.replace(a,b);};
const prefix=`    // SHA-bound read-only diagnostics. Never ship this observer.
    let __abCurrentTerminal=null;const __abTerminals=[];const __abBirths=[],__abFalls=[],__abDrops=[],__abCheckers=[],__abHandoffs=[],__abWitnesses=new Map();
    let __abSeedProof=null,__abN=0,__abRows=[],__abChars=0,__abOverflow=false,__abArm=false,__abLast=null,__abBeginState=null,__abRects=[],__abTiles=[],__abTileIds=new WeakMap(),__abRenderMs=[],__abWallStart=0;
    const __abEncode=o=>JSON.stringify(o,(k,v)=>typeof v==='number'&&(!Number.isFinite(v)||Object.is(v,-0))?{'$exactNumber':String(Object.is(v,-0)?'-0':v)}:v);
    const __abClone=o=>JSON.parse(__abEncode(o));
    const __abSave=()=>{const o=JSON.parse(JSON.stringify(core.getSave()));delete o.lastSavedAt;return o;};
    const __abCoin=c=>[upperTray.ownerId(c),c,upperTray.view(c),checkerTrack.get(c)??null];
    const __abBorn=(source,c)=>__abBirths.push({source,id:upperTray.ownerId(c),kind:c.kind,step:__abN,time:performance.now()});
    const __abPhysical=()=>({coins:coins.map(__abCoin),upper:upperTray.inspect(),detached:upperTray.inspectDetached(),deferred:deferredPrizes.map(q=>[__abCoin(q.c),q.meter]),tower:towerPort.inspect(),towerPending:towerPort.pendingCount(),
      pusherT,dropCd,dropX,dropTotal,collected,sideFalls,jpCount,orbCount,jpPool,feverUntil,slotQueue,slotSpinUntil,slotResult,slotReels,checkerWaiting,checkerActive,checkerLight,checkerId,
      paused:medalPhysicsPaused,medals:r.medals,wallet:core.getSave().walletYen,rng:window.__PD_RNG_AUDIT__.calls(),
      terminalCount:__abTerminals.length,births:__abBirths.length,falls:__abFalls.length,drops:__abDrops.length,checkers:__abCheckers.length,handoffs:__abHandoffs.length});
    const __abSnapshot=()=>__abClone({step:__abN,time:performance.now(),quiet:quietCabinet(),physical:__abPhysical(),terminals:__abTerminals,births:__abBirths,falls:__abFalls,drops:__abDrops,checkers:__abCheckers,handoffs:__abHandoffs});
    const __abWitness=(c,token,side,fraction,kind)=>{__abWitnesses.set(token.id,{id:token.id,ownerId:upperTray.ownerId(c),side,fraction,rawFraction:fraction,kind,step:__abN+1,x:c.x,y:c.y,r:c.r});};
    const __abPre=()=>[__abN+1,performance.now(),pusherT,window.__PD_RNG_AUDIT__.calls()];
    const __abPost=(pre,result)=>{__abN++;const row=__abEncode({pre,ok:result!==false,post:{coins:coins.map(c=>[upperTray.ownerId(c)]),deferred:deferredPrizes.map(q=>[[upperTray.ownerId(q.c)]]),births:__abBirths.length,falls:__abFalls.length,drops:__abDrops.length,checkers:__abCheckers.length,handoffs:__abHandoffs.length,terminalCount:__abTerminals.length,towerPending:towerPort.pendingCount(),dropTotal,medals:r.medals,wallet:core.getSave().walletYen,sideFalls,collected,paused:medalPhysicsPaused}});
      if(__abChars+row.length+1>24*1024*1024||__abRows.length>=400){__abOverflow=true;return;}
      __abRows.push(row);__abChars+=row.length+1;};
    const __abBegin=()=>{__abWallStart=window.__AB_NATIVE_TIME__();if(!__abArm)return null;__abRects=[];__abTiles=[];__abTileIds=new WeakMap();__abBeginState={snapshot:__abSnapshot(),save:__abSave()};return __abBeginState;};
    const __abDraw=(c,img,x,y,w,h)=>{if(__abArm){const m=c.getTransform(),pp=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([u,v])=>[m.a*u+m.c*v+m.e,m.b*u+m.d*v+m.f]);let id=__abTileIds.get(img);
      if(id===undefined){id=__abTiles.length;__abTileIds.set(img,id);__abTiles.push({width:img.width,height:img.height,png:img.toDataURL('image/png')});}
      __abRects.push({id,rect:[x,y,w,h],transform:[m.a,m.b,m.c,m.d,m.e,m.f],bounds:[Math.floor(Math.min(...pp.map(q=>q[0])))-1,Math.floor(Math.min(...pp.map(q=>q[1])))-1,Math.ceil(Math.max(...pp.map(q=>q[0])))+1,Math.ceil(Math.max(...pp.map(q=>q[1])))+1]});}return c.drawImage(img,x,y,w,h);};
    const __abEnd=(c,b)=>{if(__abRenderMs.length<8192)__abRenderMs.push([__abN,window.__AB_NATIVE_TIME__()-__abWallStart,!!b]);if(!b)return;
      __abLast={before:b,after:{snapshot:__abSnapshot(),save:__abSave()},rects:__abRects.slice(),tiles:__abTiles.slice(),width:c.canvas.width,height:c.canvas.height,png:c.canvas.toDataURL('image/png')};__abArm=false;};
    window.__PD_SHIOGANE_AUDIT__=Object.freeze({snapshot:__abSnapshot,save:__abSave,seedProof:()=>__abClone(__abSeedProof),arm:()=>{__abLast=null;__abArm=true;},last:()=>__abLast,drain:()=>{const q={rows:__abRows,overflow:__abOverflow,step:__abN};__abRows=[];__abChars=0;return q;},renderTimes:()=>__abRenderMs.slice()});
`;
function instrument(source){
 let s=source,anchors=0;const insert=(a,b)=>{s=one(s,a,b);anchors++};

 const terminalStart="          coins.splice(i, 1);\n          const side = c.x < 84 || c.x > 276;";
 insert(terminalStart,terminalStart+"\n          if(__abCurrentTerminal)throw Error('nested terminal'); const __abTerm={id:upperTray.ownerId(c),kind:c.kind,x:c.x,y:c.y,side,step:__abN+1,before:r.medals,after:null,fever:performance.now()<feverUntil,jpBefore:jpCount,pool:jpPool,credits:[]}; __abTerminals.push(__abTerm);__abCurrentTerminal=__abTerm;");
 const terminalEnd="          }\n        }\n      }\n      collected += r.medals - balanceBefore;";
 insert(terminalEnd,"          }\n          __abTerm.after=r.medals;__abCurrentTerminal=null;\n        }\n      }\n      collected += r.medals - balanceBefore;");
 const gain="    const gainMedals = (n, why) => {\n      r.medals += n;";
 insert(gain,"    const gainMedals = (n, why) => {\n      const __abBalance=r.medals; r.medals += n;\n      if(__abCurrentTerminal)__abCurrentTerminal.credits.push({n,before:__abBalance,after:r.medals});");

 const marker='    const markFall = (coin, label, color) => {';
 insert(marker,prefix+marker+`\n      __abFalls.push({id:upperTray.ownerId(coin),kind:coin.kind,label,x:coin.x,y:coin.y,r:coin.r,step:__abN+1,pusherT,dropTotal});`);
 const paid='coins.push(c); trackChecker(c); upperTray.admit(c);';
 insert(paid,paid+`\n        __abBorn('paid',c);__abDrops.push({id:upperTray.ownerId(c),kind:c.kind,x:c.x,y:c.y,r:c.r,step:__abN,time:performance.now(),rng:window.__PD_RNG_AUDIT__.calls(),dropTotal,pusherT,dropX});`);
 const initial='seedPile(); for (const c of coins) upperTray.id(c);';
 insert(initial,"const __abSeedBefore={date:Date.now(),time:performance.now(),rng:window.__PD_RNG_AUDIT__.calls()}; "+initial+" __abSeedProof={before:__abSeedBefore,after:{date:Date.now(),time:performance.now(),rng:window.__PD_RNG_AUDIT__.calls()},coins:__abClone(coins.map(__abCoin))}; for(const c of coins)__abBorn('initial',c);");
 const prize='function putLegacyPrize(c,meter=false){upperTray.id(c);';
 insert(prize,prize+"__abBorn('prize',c);");
 const tower='towerPieces.push(piece); upperTray.id(piece);';
 insert(tower,tower+" __abBorn('tower',piece);");
 const descended='hits.push({id:token.id,side:p.side,fraction:(motion.offset+motion.fraction*motion.duration)/motion.outerDt});';
 insert(descended,"__abWitness(c,token,p.side,(motion.offset+motion.fraction*motion.duration)/motion.outerDt,'descend'); "+descended);
 const normal='hits.push({ id: token.id, side: port.side, fraction });';
 insert(normal,"__abWitness(c,token,port.side,fraction,'cross'); "+normal);
 const normalized='if(hits.length>before) hits.at(-1).fraction=(motion.offset+elapsed)/motion.outerDt;';
 insert(normalized,"if(hits.length>before){ hits.at(-1).fraction=(motion.offset+elapsed)/motion.outerDt; const __abH=hits.at(-1); const __abW=__abWitnesses.get(__abH.id); if(__abW)__abW.fraction=__abH.fraction; }");
 const handoff="      for (const c of coins) {\n        if (upperTray.has(c) || upperHandoff.has(c)) continue;";
 insert(handoff,"      for(const c of upperHandoff)__abHandoffs.push({step:__abN+1,id:upperTray.ownerId(c),x:c.x,y:c.y,r:c.r,finiteReceiver:upperHandoff.finiteReceived.has(c),detached:upperTray.detachedHas(c)});\n"+handoff);
 const enqueue='checkerWaiting.push(hit); checkerLight[hit.side] = performance.now();';
 insert(enqueue,enqueue+" __abCheckers.push({step:__abN+1,hit:{...hit},witness:__abWitnesses.get(hit.id)??null});");
 const outer='if (stepMedal(medalStep) === false) { accumulated = 0; break; }';
 insert(outer,'const __abStepBefore=__abPre(); const __abResult=stepMedal(medalStep); __abPost(__abStepBefore,__abResult); if (__abResult === false) { accumulated = 0; break; }');
 const start='    const drawMedal = (ctx) => {',end='    const drawSmart = (ctx) => {';
 const a=s.indexOf(start),b=s.indexOf(end,a);assert(a>=0&&b>a&&s.indexOf(start,a+start.length)<0);
 let draw=s.slice(a,b);assert.equal(draw.split('ctx.drawImage(chipImage(').length,5);
 draw=draw.replaceAll('ctx.drawImage(chipImage(','__abDraw(ctx,chipImage(');
 draw=one(draw,start,start+'\n      const __abHeld=__abBegin();');
 assert(draw.endsWith('    };\n'));
 draw=draw.slice(0,-'    };\n'.length)+'      __abEnd(ctx,__abHeld);\n    };\n';
 return {text:s.slice(0,a)+draw+s.slice(b),anchorCount:anchors+6,shaOriginal:sha(source)};
}
module.exports={instrument,sha,one};
