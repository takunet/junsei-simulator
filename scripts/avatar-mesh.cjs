// Run with node scripts/avatar-mesh.cjs. Exercises the production renderer,
// without opening a WebGL context or creating, writing or migrating a save.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const save = { settings: {} };
const motion = { matches: false };
const window = { __JUN_CORE: { getSave: () => save }, matchMedia: () => motion };
let draws = 0;
const document = {
  createElement(tag) {
    assert.equal(tag, 'canvas');
    let pixels;
    return {
      getContext() {
        return {
          createImageData: (w,h) => ({data:new Uint8ClampedArray(w*h*4)}),
          putImageData: image => { pixels = image.data; }
        };
      },
      toDataURL() {
        draws++;
        assert(pixels.some(value => value > 0));
        return 'data:image/png;base64,' + createHash('sha256').update(pixels).digest('base64');
      }
    };
  }
};
const math = Object.create(Math);
math.random = () => { throw Error('visuals must not consume gameplay RNG'); };
for (const file of ['avatar_studio.js', 'onomichi_avatar.js']) {
  const script = fs.readFileSync(require.resolve('../src/' + file), 'utf8');
  vm.runInNewContext(script, { window, document, Math: math });
}
const { CATALOG, DEFAULT_AVATAR } = window.__JUN_AVATAR;
const { draw, drawNPC } = window.__JUN_WALKER;
const start = { junX: 0, junZ: 0, heading: 0, walkPhase: 0, time: 0, walking: false };

function check(buffer) {
  assert(buffer.length > 0 && buffer.length % 30 === 0, 'complete interleaved triangles');
  assert(buffer.every(Number.isFinite), 'finite vertex attributes');
  let low = Infinity;
  for (let i = 1; i < buffer.length; i += 10) low = Math.min(low, buffer[i]);
  assert(low > .075 && low < .116, 'grounded stance, no foot below the pavement');
}
function sample(overrides) {
  const before = JSON.stringify(save);
  const vertices = [];
  draw(vertices, Object.freeze({ ...start, ...overrides }), 'town');
  check(vertices);
  assert.equal(JSON.stringify(save), before, 'drawing must not change the save');
  const bytes = new Float32Array(vertices).buffer;
  return createHash('sha256').update(Buffer.from(bytes)).digest('hex');
}

const legacy = sample();
save.avatar = { ...DEFAULT_AVATAR };
assert.equal(sample(), legacy, 'old saves without avatar data use the same defaults');
let choices = 0;
for (const [field, options] of Object.entries(CATALOG)) {
  const styles = new Set();
  for (const option of options) {
    // The wardrobe changes individual fields in-place, not just by replacement.
    save.avatar[field] = option.id;
    styles.add(sample());
    choices++;
  }
  assert.equal(styles.size, options.length, field + ' must affect the 3D figure');
  save.avatar[field] = DEFAULT_AVATAR[field];
}
assert.equal(sample(), legacy, 'restoring the outfit resets all cached meshes');
assert.notEqual(sample({ heading: Math.PI / 2 }), legacy);
save.avatar = { ...DEFAULT_AVATAR, topColor: '#nope!', hairColor: 123 };
assert.equal(sample(), legacy, 'invalid color ids fall back to safe finite colors');
save.avatar = { ...DEFAULT_AVATAR };
motion.matches = true;
assert.equal(sample({ time: 1 }), sample({ time: 4 }), 'no idle sway with reduced motion');
motion.matches = false;
save.settings.flashLevel = 'mild';
assert.equal(sample({ time: 1 }), sample({ time: 4 }), 'in-game calm setting');
delete save.settings.flashLevel;
assert.notEqual(sample({ walking: true, walkPhase: .1 }), sample({ walking: true, walkPhase: .3 }));
for (let i = 0; i < 240; i++) {
  sample({ walkPhase: i / 60, walking: true, sprinting: i >= 120, heading: i * Math.PI / 120 });
}
const pedestrian = Object.freeze({
  axis: 'z', pos: -5, lane: 1, top: [.7,.4,.2], hair: [.1,.2,.3], speed: -1.2
});
const first = [], next = [];
drawNPC(first, pedestrian, 0);
drawNPC(next, pedestrian, .2);
check(first);
check(next);
assert.notDeepEqual(next, first);
const neighbors = new Set();
for (const name of ['澪','誠','律']) {
  const mesh = [];
  drawNPC(mesh, { ...pedestrian, name, speed: 0 }, 0);
  check(mesh);
  neighbors.add(createHash('sha256').update(Buffer.from(new Float32Array(mesh).buffer)).digest('hex'));
}
assert.equal(neighbors.size, 3, 'named residents should have distinct silhouettes');
const preview = facing => window.__JUN_AVATAR.renderFullBodySVG(save.avatar, 'normal', 112, 148, facing);
const views = [0,1,2,3].map(preview);
assert.equal(new Set(views).size, 4, 'studio views must display different angles');
assert.equal(preview(0), views[0]);
assert.equal(draws, 4, 'previously rendered angles should be cached');
console.log('AVATAR_MESH_OK', choices, 'wardrobe choices, 240 animated poses, calm modes and NPC');
