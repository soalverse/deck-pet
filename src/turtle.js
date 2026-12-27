const { ell, seg, any, mirror, placed, eyes } = require('./shapes');

// A small green turtle who pulls his head in when he's upset.
const DARK = '#16301f';
const SKIN = { base: '#7cc46a', light: '#a9e08a', spot: '#57a04e', shell: '#a8683a', plate: '#c98a4e', rim: '#e0b070', belly: '#f7e3a4', line: '#dcb968', blush: '#f59a8a' };

function head(p, pose, place) {
  const { part, detail } = placed(p, place);
  part(any(ell(24, 18.4, 11, 9.6), ell(24, 22.6, 11.6, 6)), SKIN.base);
  detail(ell(24, 11.6, 6, 2), SKIN.light);
  detail(any(ell(20.4, 11.6, 1.3, 0.9), ell(28, 12.4, 1.1, 0.8), ell(24.6, 10.2, 1, 0.7)), SKIN.spot);
  detail(ell(24, 25.6, 7.4, 3), SKIN.light);
  detail(mirror(ell(15, 23, 1.9, 1.2)), SKIN.blush);
  eyes(detail, pose.eyes, { x: 17.8, y: 18.6, iris: '#ffffff', dark: DARK, line: DARK, lid: SKIN.base });
  detail(mirror(ell(23, 21.6, 0.45, 0.45)), DARK);
  if (pose.mouth === 'open') { detail(ell(24, 25, 2.8, 2), DARK); detail(ell(24, 26, 1.7, 1), '#f0788a'); } else if (pose.mouth === 'frown') detail(mirror(any(seg(24, 24.4, 22, 24.8, 0.5), seg(22, 24.8, 20.6, 26, 0.5))), DARK);
  else detail(mirror(any(seg(24, 25.4, 21.6, 25, 0.5), seg(21.6, 25, 19.8, 23.6, 0.5))), DARK);
}

function sitting(p, pose) {
  p.part(seg(36, 43, 41 + (pose.tail || 0) * 0.5, 44.4, 1.3), SKIN.base);
  p.part((u, v) => v <= 45 && ell(24, 35, 15.4, 12.4)(u, v), SKIN.rim); // the shell, behind him
  p.detail(ell(24, 34.4, 13.2, 10.6), SKIN.shell);
  p.detail(mirror(any(ell(12.8, 31.6, 2.1, 2.6), ell(12.4, 37.8, 2, 2.4))), SKIN.plate);
  const lift = pose.step || 0;
  for (const [x, up] of [[17.6, lift === 1 ? 2 : 0], [30.4, lift === 2 ? 2 : 0]]) {
    p.part(any(seg(x, 40, x, 43 - up, 3), ell(x, 44 - up, 4, 2)), SKIN.base);
    p.detail(any(ell(x - 2, 45 - up, 0.6, 0.6), ell(x, 45.3 - up, 0.6, 0.6), ell(x + 2, 45 - up, 0.6, 0.6)), SKIN.light);
  }
  p.part(ell(24, 36, 8.6, 8), SKIN.belly);
  p.detail(any(seg(24, 28, 24, 45, 0.45), seg(15, 34.4, 33, 34.4, 0.45), seg(15, 39, 33, 39, 0.45)), SKIN.line);
  p.part(mirror(any(seg(15.6, 31.4, 12, 36.6, 2.3), ell(11.6, 37.4, 2.4, 2.2))), SKIN.base);
  p.detail(mirror(ell(13.4, 34, 0.9, 0.9)), SKIN.spot);
  const tuck = pose.ears === 'flat' ? 3.5 : 0;
  head(p, pose, tuck ? { x: 24, y: 19 + tuck, turn: 0 } : undefined);
}

// Rocking on his shell, belly up.
function sleeping(p, pose) {
  p.part(any(seg(43, 33, 46, 31.6, 1.2)), SKIN.base);
  p.part(any(ell(31.6, 34.4, 13.6, 9.8)), SKIN.shell);
  p.detail(any(ell(25, 41.6, 3, 1.9), ell(33, 42.6, 3, 1.6), ell(40, 39.6, 2.4, 2)), SKIN.plate);
  p.detail((u, v) => v < 33 && v > 30.6, SKIN.rim);
  for (const [x1, y1, x2, y2] of [[39, 27, 42, 20], [25, 27, 26, 19.6]]) {
    p.part(any(seg(x1, y1, x2, y2, 2.5), ell(x2, y2 - 0.6, 2.8, 2.4)), SKIN.base);
    p.detail(any(ell(x2 - 1.4, y2 - 2, 0.6, 0.6), ell(x2 + 0.6, y2 - 2.2, 0.6, 0.6)), SKIN.light);
  }
  p.part(ell(32, 28.6, 10.4, 4.4), SKIN.belly);
  p.detail(any(seg(32, 24, 32, 33, 0.45), seg(22, 28.6, 42, 28.6, 0.45)), SKIN.line);
  head(p, { ...pose, eyes: pose.awake ? 'happy' : 'shut', mouth: 'smile' }, { x: 14.6, y: 32, turn: Math.PI * 0.87 });
}

module.exports = { outline: '#2c5a38', head, sitting, sleeping };
