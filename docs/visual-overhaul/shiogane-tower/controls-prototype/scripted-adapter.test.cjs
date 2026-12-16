'use strict';
const assert=require('node:assert/strict');
const {makeSession,transition}=require('./tower-loop.cjs');
const {createScriptedAdapter}=require('./scripted-adapter');
const adapter=createScriptedAdapter();
const test=async()=>{
 let state=makeSession(),id=0,rejected=[],groups=[];
 const act=(kind,lane='center',wait=async()=>true)=>adapter.act({
    kind,aim:{lane},state,key:'A:'+ ++id
  },{
    wait,cue(){},
    emit(event){
      const r=transition(state,event);
      if(r.code==='ok'&&event.kind==='groupCrossed')groups.push([event.lane,event.side,event.pieces]);
      if(r.code!=='ok')rejected.push(r.code);
      state=r.state;
      assert.equal(state.returned,state.fieldStock+state.tray+state.house);
      return r.code;
    }
  });
 await act('insert'); await act('insert'); await act('insert');
 assert.equal(state.phase,'satellite');assert.equal(state.orbs,3);
 await act('reroute');assert.equal(state.phase,'field');assert.equal(state.tray,0);
 for(let i=0;i<3;i++)await act('insert');
 await act('satellite');assert.equal(state.phase,'cradle');
 await act('build');assert.equal(state.phase,'cradle');assert.equal(state.cueLayers,8);assert.equal(state.tray,0);
 await act('build');assert.equal(state.phase,'field');assert.equal(state.fieldStock,18);assert.equal(state.tray,0);
 assert.equal(state.towers[0].layers,14);
 await act('insert');
 assert.deepEqual(groups,[['tray',null,10],['side','left',4],['side','right',4]]);
 assert.deepEqual(rejected,['duplicate','group-duplicate']);
 assert.deepEqual([state.tray,state.house,state.fieldStock],[10,8,0]);
 const prev=state;
 await act('insert','left',async()=>false); assert.equal(state,prev,'cancelled timers never arrive');
 state=transition(state,{kind:'leave'}).state;
 assert.equal(state.tray,10); assert.equal(state.phase,'closed');
 assert.equal(transition(state,{kind:'orbCaptured',key:'late'}).code,'closed');
 console.log('SHIOGANE_CANARY_SCRIPT_OK: same pure state, central/left/right, two rejected duplicates, stale animation cancelled');
};
test().catch(e=>{console.error(e);process.exitCode=1;});
