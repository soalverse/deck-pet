const { ell, any, mirror, painter, placed } = require('./shapes');

const LOOKS = { cat: require('./simba'), dog: require('./cleo'), bunny: require('./bunny'), turtle: require('./turtle') };

// Worn for dancing. They sit over the ears and move with the head.
function headphones(p, place) {
  const { part, detail } = placed(p, place);
  part((u, v) => v < 19 && ell(24, 20, 14.6, 13.6)(u, v) && !ell(24, 20, 12.6, 11.4)(u, v), '#f2f0fa');
  part(mirror(ell(10.6, 20.4, 3, 4.4)), '#a77bff');
  detail(mirror(ell(10, 19.2, 1.1, 1.8)), '#d3bcff');
}

function drawPet(id, c, x, y, k, cell, pose) {
  const look = LOOKS[id];
  const stretch = 1 - (pose.squash || 0) * 0.035; // breathing and bouncing
  const p = painter(c, x, y, k, cell, look.outline, (u, v) => [u - (pose.lean || 0) * (46 - v) / 32, 46 + (v - 46) / stretch]);
  if (pose.sleeping) look.sleeping(p, pose); else look.sitting(p, pose);
  if (pose.headphones && !pose.sleeping) headphones(p, pose.head);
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
