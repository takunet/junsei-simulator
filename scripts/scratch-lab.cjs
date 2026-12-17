const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const body=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../docs/scratch-lab/index.html'));
(async()=>{
  const browser=await chromium.launch();
  try {
    const p=await browser.newPage({viewport:{width:320,height:700},hasTouch:true});
    await p.route('http://localhost/',r=>r.fulfill({body,contentType:'text/html'}));
    await p.goto('http://localhost/');
    const totals=await p.evaluate(()=>{
      const counts=[0,0,0,0,0];
      for(let i=0;i<30000;i++){
        const {cards,win}=issue(i);
        const triplet=cards.find(k=>cards.filter(x=>x===k).length===3);
        if((triplet??0)!==win)throw Error('symbol mismatch');
        counts[win]++;
      }
      return counts;
    });
    assert.deepEqual(totals,[24000,5000,900,99,1]);
    await p.tap('#buy');
    await p.tap('canvas',{position:{x:45,y:45}});
    const read=()=>p.evaluate(()=>state);
    const before=await read();
    assert.equal(before.balance,9800);
    assert.ok(before.ticket.bits[0]);
    await p.reload();
    assert.deepEqual(await read(),before);
    assert.ok(await p.isDisabled('#buy'));
    await p.tap('#take');
    const paid=await read();
    assert.equal(paid.balance,9800+[0,200,1000,10000,1000000][before.ticket.win]);
    await p.reload();
    assert.deepEqual(await read(),paid);
    assert.ok(await p.isDisabled('#take'));
    await p.evaluate(()=>update({balance:9800,ticket:issue(0)}));
    await p.tap('#take');
    await p.evaluate(()=>$('take').onclick());
    assert.equal((await read()).balance,1009800);
    console.log('SCRATCH_OK',totals);
  } finally {await browser.close()}
})();
