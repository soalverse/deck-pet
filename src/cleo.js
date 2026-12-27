const { ell, seg, tri, any, mirror, placed, eyes } = require('./shapes');

// Cleo: a black dog with tan eyebrows, floppy ears, white cheeks and chest, and a big grin.
// Her outline is pale so that a black coat shows up on a black key.
const DARK = '#0d0c12';
const FUR = { base: '#30303a', shine: '#474756', tan: '#d99a55', white: '#fff6e6', shade: '#d8c4a4', tongue: '#f0788a' };

function head(p, pose, place) {
  const { part, detail } = placed(p, place);
  part(any(ell(24, 18.6, 11.8, 9.8), ell(24, 25, 8, 5.6)), FUR.base);
  detail(ell(24, 11, 6, 1.6), FUR.shine);
  // White cheeks and muzzle, with the black of her forehead running down to the nose.
  detail(any(mirror(ell(17.2, 24.6, 3.6, 4.6)), ell(24, 26.6, 8.4, 4.4)), FUR.white);
  detail(mirror(seg(20.3, 21.6, 19.6, 23.4, 1)), FUR.tan);
  detail(any(tri([19.6, 18], [28.4, 18], [24, 27]), ell(24, 20, 2.6, 3)), FUR.base);
  detail(mirror(ell(19.6, 13.9, 1.9, 1.4)), FUR.tan);
  eyes(detail, pose.eyes, { x: 18.6, y: 18.4, iris: '#a8703a', dark: DARK, line: '#f4dcb8', lid: FUR.base });
  if (pose.mouth === 'frown') detail(any(seg(24, 25, 24, 26.4, 0.4), mirror(seg(24, 26.4, 21, 28, 0.5))), DARK);
  else {
    const open = pose.mouth === 'open';
    detail(any(mirror(seg(18.6, 25.2, 20.8, 27, 0.55)), ell(24, open ? 27.6 : 27, 3.8, open ? 2.4 : 1.7)), DARK);
    detail(ell(24, open ? 28.8 : 28.2, 2, open ? 2.2 : 1.5), FUR.tongue);
  }
  detail(ell(24, 23.7, 2.7, 1.9), DARK);
  detail(ell(23.2, 23, 0.8, 0.5), '#8c8ca0');
  // Floppy ears with a tan edge. They hang lower when she's unhappy.
  const low = pose.ears === 'flat' ? 2.5 : 0;
  for (const side of [(f) => f, (f) => (u, v) => f(48 - u, v)]) {
    part(side(any(seg(14.8, 12.4, 12.2, 15 + low, 2.1), seg(12.2, 15 + low, 10.8, 23.4 + low, 2.4))), FUR.base);
    detail(side(seg(13.8, 18 + low, 12.8, 24.6 + low, 0.8)), FUR.tan);
  }
}

const leg = (p, x, up) => {
  p.part(any(seg(x, 34, x, 43 - up, 2.8), ell(x, 44.2 - up, 3.7, 2)), FUR.white);
  p.detail((u, v) => v < 38.5, FUR.tan);
  p.detail((u, v) => v < 34.5, FUR.base);
  p.detail(any(seg(x - 1.2, 44.4 - up, x - 1.2, 46, 0.35), seg(x + 1.2, 44.4 - up, x + 1.2, 46, 0.35)), DARK);
};

function sitting(p, pose) {
  const sway = (pose.tail || 0) * 1.6; // a proper wag
  p.part(any(seg(33, 42, 39.5, 38, 2.2), seg(39.5, 38, 40.5 + sway, 31, 1.9)), FUR.base);
  p.detail(ell(40.5 + sway, 29.6, 2.4, 1.6), FUR.tan);
  p.part((u, v) => v <= 46 && any(ell(24, 37.5, 11.5, 11), ell(15.6, 42, 5.6, 4.6), ell(32.4, 42, 5.6, 4.6))(u, v), FUR.base);
  p.detail(mirror(ell(13, 44.8, 3.6, 1.8)), FUR.tan);
  leg(p, 20, pose.step === 1 ? 2 : 0);
  leg(p, 28, pose.step === 2 ? 2 : 0);
  // The white V on her chest.
  p.detail(mirror(any(seg(16.6, 31, 24, 36.4, 1.9), tri([20, 33], [24, 33], [24, 39]))), FUR.white, true);
  head(p, pose, pose.head);
}

// Belly up on the sofa, paws in the air.
function sleeping(p, pose) {
  p.part(any(seg(41, 38, 45, 42, 1.9), seg(45, 42, 39, 45, 1.8)), FUR.base);
  p.part(any(ell(32, 32, 13.5, 8.8), ell(25, 31, 8, 7.8)), FUR.base);
  p.detail(any(seg(21, 25, 27, 29, 2), seg(27, 29, 23, 35, 1.7)), FUR.white);
  p.detail(ell(36, 29, 6, 2.6), FUR.shine);
  for (const [x1, y1, x2, y2, x3, y3] of [[26, 28, 27, 19, 21.5, 17.5], [39, 28, 41, 20, 36, 18]]) {
    p.part(any(seg(x1, y1, x2, y2, 2.6), seg(x2, y2, x3, y3, 2.5)), FUR.tan);
    p.detail(any(seg(x2, y2 - 1, x3, y3, 2.6)), FUR.white);
    p.detail(any(seg(x3 - 2.4, y3 - 0.8, x3 - 1, y3 - 0.6, 0.35), seg(x3 - 2.4, y3 + 1, x3 - 1, y3 + 1, 0.35)), DARK);
  }
  head(p, { ...pose, eyes: pose.awake ? 'happy' : 'shut', mouth: 'smile' }, { x: 15.5, y: 31.5, turn: Math.PI * 0.87 });
}

module.exports = { outline: '#85859c', head, sitting, sleeping };
