const { ell, seg, tri, any, mirror, placed, eyes } = require('./shapes');

// A cream bunny with one tall ear, one that flops over, and a cotton tail.
const DARK = '#3a2630';
const FUR = { base: '#f1dfcf', white: '#fffaf4', patch: '#c99a78', ear: '#f5a9b4', nose: '#ee7f95', shade: '#d9bfa9' };

function head(p, pose, place) {
  const { part, detail } = placed(p, place);
  if (pose.ears === 'flat') {
    part(mirror(any(seg(17, 13, 9.5, 15, 2.7), seg(9.5, 15, 7.6, 24, 2.7))), FUR.base);
    detail(mirror(seg(9.4, 17, 7.8, 23.6, 1.2)), FUR.ear);
  } else {
    part(seg(19, 13, 17, 5.4, 2.9), FUR.base);
    detail(seg(18.7, 12, 17.2, 6, 1.3), FUR.ear);
    part(any(seg(29, 13, 31.4, 6.2, 2.8), seg(31.4, 6.2, 37.4, 9.8, 2.7)), FUR.patch);
    detail(seg(33.6, 8.4, 37.4, 10.6, 1.2), FUR.ear);
  }
  part(any(ell(24, 19.6, 11.4, 8.8), mirror(ell(17.6, 23.2, 5, 4.4))), FUR.base);
  detail(ell(31.4, 15, 5.4, 6), FUR.patch);
  detail(any(mirror(ell(21.6, 24, 3.4, 2.8)), ell(24, 26, 3, 2)), FUR.white);
  detail(mirror(ell(14.8, 23.2, 1.9, 1.2)), FUR.ear);
  eyes(detail, pose.eyes, { x: 18.6, y: 18.6, iris: '#7a4a3a', dark: DARK, line: DARK, lid: FUR.base });
  if (pose.mouth === 'frown') detail(mirror(seg(24, 25, 22, 26.4, 0.45)), DARK);
  else {
    if (pose.mouth === 'open') detail(ell(24, 26, 2, 1.8), DARK);
    detail(any(seg(24, 23.6, 24, 24.8, 0.4), mirror(any(seg(24, 25, 22, 25.4, 0.45), seg(22, 25.4, 20.4, 24, 0.45)))), DARK);
    detail((u, v) => Math.abs(u - 24) < 1.2 && v > 25.2 && v < 27.2, '#ffffff'); // two front teeth
  }
  detail(tri([22.2, 21.6], [25.8, 21.6], [24, 23.8]), FUR.nose);
}

function sitting(p, pose) {
  p.part(ell(35.6 + (pose.tail || 0) * 0.5, 40, 4, 3.8), FUR.white);
  p.part((u, v) => v <= 46 && any(ell(24, 37.6, 10.6, 10), ell(16.4, 41, 5.4, 5.4), ell(31.6, 41, 5.4, 5.4))(u, v), FUR.base);
  p.detail(ell(24, 37, 6, 8), FUR.white);
  p.detail(ell(33.6, 38, 3, 4), FUR.patch);
  const lift = pose.step || 0;
  for (const [x, up] of [[16.8, lift === 1 ? 2 : 0], [31.2, lift === 2 ? 2 : 0]]) {
    p.part(ell(x, 44 - up, 4.8, 2.1), FUR.white); // big feet
    p.detail(any(seg(x - 1.4, 43.4 - up, x - 1.4, 45.4 - up, 0.35), seg(x + 1.4, 43.4 - up, x + 1.4, 45.4 - up, 0.35)), FUR.shade);
  }
  p.part(mirror(any(seg(18, 32.4, 21.6, 36.2, 2.1), ell(21.8, 36.6, 2.1, 1.9))), FUR.base); // paws held together
  head(p, pose, pose.head);
}

function sleeping(p, pose) {
  p.part(ell(44, 38, 3.4, 3.4), FUR.white);
  p.part(any(ell(32, 33, 12.6, 8.4), ell(25, 32, 8, 7.6)), FUR.base);
  p.detail(ell(31, 29.6, 9, 4.6), FUR.white);
  p.part(any(seg(40, 28, 41, 20.4, 2.4), ell(40.6, 18.4, 2.6, 4)), FUR.base);
  p.detail(any(ell(40.6, 19.6, 1.3, 1.5), ell(39.4, 16.4, 0.7, 0.7), ell(41.8, 16.4, 0.7, 0.7)), FUR.ear);
  p.part(any(seg(35, 28, 34, 22.6, 2.2), ell(33.6, 20.6, 2.4, 3.6)), FUR.base);
  p.detail(ell(33.6, 21.6, 1.2, 1.4), FUR.ear);
  p.part(any(seg(25, 28, 28, 24.6, 2)), FUR.base);
  head(p, { ...pose, eyes: pose.awake ? 'happy' : 'shut', mouth: 'smile', ears: 'flat' }, { x: 15.8, y: 32, turn: Math.PI * 0.87 });
}

module.exports = { outline: '#7a5560', head, sitting, sleeping };
