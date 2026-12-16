'use strict';
// A dimensional acceptance helper for the real solver/renderer shared geometry.
// This does not simulate friction, coin drops, or successful play.
const assert = require('node:assert/strict');
function measure({diameter, width, depth, home, forward, cover, chute, outputLip}) {
  const data = [diameter, width, depth, home, forward, cover, chute, outputLip];
  if (!data.every(Number.isFinite) || Math.min(diameter,width,depth) <= 0 || home >= forward || forward >= outputLip)
    throw new TypeError('invalid board geometry');
  const exposed = front => Math.max(0, front - Math.max(cover, front-depth));
  const r = diameter * .5;
  const sharedRear = Math.max(cover,forward-depth)+r;
  const sharedFront = home-r;
  return Object.freeze({
    widthInMedals: width/diameter, fullInMedals: depth/diameter,
    inExposure: exposed(home)/diameter, outExposure: exposed(forward)/diameter,
    strokeInMedals: (forward-home)/diameter,
    stillCoveredAtFront: Math.max(0,depth-exposed(forward)),
    sharedRear, sharedFront,
    chuteSupportedAtBothEnds: sharedRear <= chute && chute <= sharedFront,
    fixedRunoutInMedals: (outputLip-forward)/diameter
  });
}
function matchesPreference(m, tolerances={width:.7,depth:.35,exposure:.35,stroke:.35}) {
  return Math.abs(m.widthInMedals-15)<=tolerances.width &&
    Math.abs(m.fullInMedals-6)<=tolerances.depth &&
    Math.abs(m.inExposure-3)<=tolerances.exposure &&
    Math.abs(m.outExposure-6)<=tolerances.exposure &&
    Math.abs(m.strokeInMedals-3)<=tolerances.stroke &&
    m.chuteSupportedAtBothEnds;
}
module.exports = {measure,matchesPreference};
if (require.main === module) {
  const candidate = {diameter:.096,width:1.44,depth:.576,home:2.612,forward:2.9,cover:2.324,chute:2.46,outputLip:3.78};
  const m = measure(candidate);
  assert.equal(matchesPreference(m),true);
  assert.equal(matchesPreference(measure({...candidate, width:2.4})),false);
  assert.equal(matchesPreference(measure({...candidate, cover:2.2})),false);
  assert.equal(matchesPreference(measure({...candidate, chute:1.53})),false);
  assert.equal(matchesPreference(measure({...candidate, home:2.79})),false);
  console.log('SHIOGANE_GEOMETRY_WITNESS_ONLY',JSON.stringify(m));
}
