const { ell, any, painter } = require('./shapes');

const LOOKS = { cat: require('./simba'), dog: require('./cleo'), bunny: require('./bunny'), turtle: require('./turtle') };

function drawPet(id, c, x, y, k, cell, pose) {
  const look = LOOKS[id];
  const stretch = 1 - (pose.squash || 0) * 0.035; // breathing and bouncing
  const p = painter(c, x, y, k, cell, look.outline, (u, v) => [u, 46 + (v - 46) / stretch]);
  if (pose.sleeping) look.sleeping(p, pose); else look.sitting(p, pose);
  if (pose.dirty) p.detail(any(ell(15, 40, 1.4, 0.9), ell(31, 35, 1.3, 0.8), ell(29, 13, 1.2, 0.8), ell(27, 42, 1.2, 0.8)), '#6b4a35', true);
}

// Just a tilted head, leaning in from the side of the screen. out runs from 0 (hidden) to 1.
function drawPeek(id, c, side, out, pose) {
  const left = side === 'left';
  const k = 2.6;
  const centre = left ? -44 + out * 66 : 204 - out * 66;
  const p = painter(c, Math.round(centre - 24 * k), Math.round(80 - 24 * k), k, 2, LOOKS[id].outline, (u, v) => [u, v]);
  LOOKS[id].head(p, pose, { x: 24, y: 24, turn: left ? 1.05 : -1.05 });
}

module.exports = { drawPet, drawPeek };
