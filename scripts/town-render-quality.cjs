// Exercise the production quality controller without a GPU or a real clock.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const window = { devicePixelRatio: 1 };
const engine = fs.readFileSync(require.resolve('../src/engine_3d.js'), 'utf8');
assert.match(engine, /window\.__JUN_3D = \{/);
vm.runInNewContext(engine.replace('window.__JUN_3D = {','window.__JUN_3D = { streetResolution, syncCanvasSize,'), {window, performance: {now: () => 0}});
const {streetResolution, syncCanvasSize} = window.__JUN_3D;
let now = 0;
const sample = streetResolution();
const forFrames = (n, ms) => {
  let level;
  while (n-- > 0) level = sample(now += ms);
  return level;
};
assert.equal(sample(now), 1);
assert.equal(forFrames(48, 16.7), 1);
assert.equal(forFrames(24, 48), .85);
assert.equal(forFrames(24, 48), .72);
assert.equal(forFrames(1, 60000), .72); // Switching tabs is not a slow frame.
assert.equal(forFrames(119, 16.7), .72);
assert.equal(forFrames(1, 16.7), .85);
assert.equal(forFrames(120, 16.7), 1);
for (const [cssWidth,cssHeight,dpr,expected] of [[1365,622,1,983],[390,650,1,390],[390,650,3,562]]) {
  window.devicePixelRatio=dpr;
  const canvas = {getBoundingClientRect:()=>({width:cssWidth,height:cssHeight})};
  const size=syncCanvasSize(canvas, .72);
  assert.equal(size.aspect,cssWidth/cssHeight);
  assert.equal(canvas.width,expected);
  assert.equal(canvas.width,size.w);
}
console.log('TOWN_RENDER_QUALITY_OK: resolution, slow frames, recovery, background gap, CSS aspect, narrow screen');
