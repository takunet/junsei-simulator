/* Demonstration only: qualified, deterministic event script. It is not a
   renderer, a physical simulation, an odds table or an economy source. */
((root)=>{
  'use strict';
  function createScriptedAdapter(){
    return {async act(command,scope){
      const {state,aim,key}=command;
      const emit=(kind,suffix,fields={})=>scope.emit({kind,key:key+':'+suffix,...fields});
      if(command.kind==='insert'){
        const standing=state.towers.find(x=>x.phase==='standing');
        if(!standing){
          scope.cue('orb','台の手前でオーブを確認中。');
          if(!await scope.wait(135))return;
          return emit('orbCaptured','orb');
        }
        scope.cue('push','押し板が塔の下へ。まだ受け皿には入りません。');
        if(!await scope.wait(175))return;
        const r=emit('sweep','push',{tower:standing.id,support:'over-edge'});
        if(r!=='ok')return r;
        scope.cue('crash','塔が傾きました。受け口を通過した分だけを数えます。');
        const stock=standing.stock;
        const center=aim.lane==='center'?Math.ceil(stock*.55):Math.floor(stock*.4);
        const remain=stock-center;
        const left=aim.lane==='left'?Math.ceil(remain*.73):aim.lane==='right'?Math.floor(remain*.27):Math.floor(remain/2);
        const right=remain-left;
        const groups=[['tray',null,center],['side','left',left],['side','right',right]];
        for(let i=0;i<groups.length;i++){
          const [lane,side,pieces]=groups[i];
          if(!pieces)continue;
          if(!await scope.wait(165))return;
          const payload={tower:standing.id,group:i,pieces,lane,side};
          const passed=emit('groupCrossed','group-'+i,payload);
          if(passed!=='ok')return passed;
          // Exercise retransmission of a CCD/input notification. Pure loop
          // authorizes neither the repeated event key nor a new key for an
          // already-crossed group; the view only counts accepted events.
          if(i===0&&remain>0){
            emit('groupCrossed','group-'+i,payload);
            emit('groupCrossed','repeated-group',{...payload,pieces:1});
          }
        }
        return 'ok';
      }
      if(command.kind==='satellite'||command.kind==='reroute'){
        scope.cue('satellite','港のサテライトを通過中。');
        if(!await scope.wait(205))return;
        return emit('satelliteSettled','satellite',{outcome:command.kind==='reroute'?'reroute':'build'});
      }
      if(command.kind==='build'){
        const final=state.rounds===1;
        scope.cue('build',final?'最後の段を積み上げています。':'塔の台座に仮の段を重ねています。');
        if(!await scope.wait(175))return;
        return emit('cradleSettled','build',{visualLayers:final?6:8,mockPieces:final?8:10,finish:final});
      }
      return 'unknown-action';
    }};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={createScriptedAdapter};
  else root.__JUN_TOWER_SCRIPTED_ADAPTER=createScriptedAdapter;
})(globalThis);
