// Simba: an orange tabby with a white chin, pink nose and striped legs.
// He is described as shapes on a 48x48 grid, so the same cat can be drawn small or large.
const INK = '#4a2413';
const FUR = { base: '#e8923c', light: '#f6b562', stripe: '#bf5f1e', cream: '#ffe9c9', white: '#fffaf0', ear: '#f3a6a0', nose: '#e8788a', shade: '#d07a2c' };

const ell = (cx, cy, rx, ry) => (u, v) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1;
const seg = (x1, y1, x2, y2, r) => (u, v) => {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const t = Math.max(0, Math.min(1, ((u - x1) * dx + (v - y1) * dy) / (dx * dx + dy * dy || 1)));
  return (u - x1 - t * dx) ** 2 + (v - y1 - t * dy) ** 2 <= r * r;
};
const tri = ([ax, ay], [bx, by], [cx, cy]) => (u, v) => {
  const side = (x1, y1, x2, y2) => (x2 - x1) * (v - y1) - (y2 - y1) * (u - x1);
  const s = [side(ax, ay, bx, by), side(bx, by, cx, cy), side(cx, cy, ax, ay)];
  return s.every((n) => n >= 0) || s.every((n) => n <= 0);
};
const any = (...shapes) => (u, v) => shapes.some((f) => f(u, v));
const mirror = (f) => (u, v) => f(u, v) || f(48 - u, v);

// k = canvas pixels per grid unit, cell = size of one visible "pixel" on the canvas.
function painter(c, x, y, k, cell, warp) {
  const n = Math.ceil((48 * k) / cell) + 2;
  let clip = null;
  const mask = (shape) => {
    const m = new Uint8Array(n * n);
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      const [u, v] = warp(((i - 0.5) * cell) / k, ((j - 0.5) * cell) / k);
      if (shape(u, v)) m[j * n + i] = 1;
    }
    return m;
  };
  const dot = (i, j, color) => c.rect(x + (i - 1) * cell, y + (j - 1) * cell, cell, cell, color);
  const each = (fn) => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fn(i, j, j * n + i); };
  return {
    // A body part: filled, with a dark outline, and later details stay inside it.
    part(shape, color) {
      const m = mask(shape);
      each((i, j, at) => {
        if (m[at]) dot(i, j, color);
        else if ((i && m[at - 1]) || (i < n - 1 && m[at + 1]) || (j && m[at - n]) || (j < n - 1 && m[at + n])) dot(i, j, INK);
      });
      clip = m;
    },
    detail(shape, color, free) {
      const m = mask(shape);
      each((i, j, at) => { if (m[at] && (free || clip[at])) dot(i, j, color); });
    },
  };
}

// Draws the head at its usual spot, or moved and turned for the sleeping pose.
function head(p, pose, place) {
  let put = (f) => f;
  if (place) {
    const [cos, sin] = [Math.cos(place.turn), Math.sin(place.turn)];
    put = (f) => (u, v) => {
      const [a, b] = [u - place.x, v - place.y];
      return f(24 + a * cos + b * sin, 19 - a * sin + b * cos);
    };
  }
  const part = (f, color) => p.part(put(f), color);
  const detail = (f, color, free) => p.detail(put(f), color, free);
  const flat = pose.ears === 'flat';
  const ear = flat ? [[12, 18], [5, 10], [20, 10]] : [[11.6, 17], [12, 2.5], [22.5, 10]];
  const inner = flat ? [[12.5, 15.5], [7.5, 11], [17, 11]] : [[13.4, 13], [13.6, 5.5], [19, 10]];
  part(any(ell(24, 19.5, 13, 10.2), mirror(tri(...ear))), FUR.base);
  detail(mirror(tri(...inner)), FUR.ear);
  detail(ell(24, 11.5, 7, 3), FUR.light);
  // Forehead "M" and cheek stripes.
  detail(any(seg(24, 9.5, 24, 13.5, 0.75), mirror(seg(20.6, 9.8, 21.2, 13.2, 0.7)), mirror(seg(17.4, 11.4, 18.4, 13.6, 0.6))), FUR.stripe);
  detail(mirror(any(seg(10, 18.5, 14, 19.6, 0.7), seg(10, 22.4, 14, 22.6, 0.7))), FUR.stripe);
  // Pale fur around the eyes, white muzzle and chin.
  detail(mirror(ell(19, 18.8, 3.3, 3.5)), FUR.light);
  detail(mirror(seg(21.9, 17, 22.4, 21, 0.6)), FUR.cream);
  detail(any(mirror(ell(21.8, 25, 3.3, 2.7)), ell(24, 27, 3, 2.4)), FUR.white);
  const eyes = pose.eyes;
  if (eyes === 'open' || eyes === 'sad' || eyes === 'cross' || eyes === 'wide' || eyes === 'huge') {
    const big = eyes === 'wide' || eyes === 'huge' ? 0.4 : 0;
    detail(mirror(ell(19, 19, 2.3 + big, 2.7 + big)), INK);
    detail(mirror(ell(19, 19, 1.7 + big, 2.1 + big)), '#e2b23c');
    detail(mirror(ell(19.1, 19, { wide: 0.8, huge: 1.9 }[eyes] || 1.35, { wide: 1.5, huge: 2.3 }[eyes] || 1.9)), '#1d0f0a');
    detail(any(ell(18.4, 18, 0.65, 0.65), ell(28.4, 18, 0.65, 0.65)), '#ffffff');
    if (eyes === 'cross') detail(mirror(tri([15.8, 14.6], [22.4, 14.6], [22.4, 19.2])), FUR.base);
    if (eyes === 'sad') detail(mirror(tri([15.8, 14.6], [22.4, 14.6], [15.8, 18.6])), FUR.base);
  } else if (eyes === 'happy') detail(mirror(any(seg(17, 20, 19, 18, 0.55), seg(19, 18, 21, 20, 0.55))), INK);
  else detail(mirror(any(seg(17, 19, 19, 20.2, 0.55), seg(19, 20.2, 21, 19, 0.55))), INK);
  detail(tri([22.2, 22.3], [25.8, 22.3], [24, 24.6]), FUR.nose);
  if (pose.mouth === 'open') { detail(ell(24, 26.6, 1.7, 1.7), INK); detail(ell(24, 27.2, 1, 0.8), '#ff7d8f'); } else if (pose.mouth === 'frown') detail(any(mirror(seg(22, 27.2, 23.6, 26, 0.45))), INK);
  else detail(any(seg(24, 24.6, 24, 25.4, 0.4), mirror(any(seg(24, 25.4, 23, 26.4, 0.4), seg(23, 26.4, 21.4, 25.6, 0.4)))), INK);
  detail(mirror(any(seg(17, 24.4, 8.5, 23.2, 0.3), seg(17, 26, 9, 27.4, 0.3))), '#fff3dd', true);
}

function sitting(p, pose) {
  const sway = pose.tail || 0;
  p.part(any(seg(32, 43.5, 40, 42, 2.1), seg(40, 42, 42.5, 35, 2.1), seg(42.5, 35, 40.5 + sway, 29, 2)), FUR.base);
  p.detail(any(seg(37, 40, 38, 46, 0.8), seg(40, 38, 46, 39, 0.8), seg(39, 34, 46, 34, 0.8)), FUR.stripe);
  p.detail(ell(40.5 + sway, 28, 3, 2), FUR.stripe);
  p.part((u, v) => v <= 46 && any(ell(24, 38, 11.5, 11), ell(16, 42, 5.5, 4.6), ell(32, 42, 5.5, 4.6))(u, v), FUR.base);
  p.detail(mirror(any(seg(12, 33, 16, 34, 0.75), seg(11, 37, 15.5, 37.6, 0.75), seg(10, 41, 14, 41.4, 0.75))), FUR.stripe);
  const lift = pose.step || 0;
  const leg = (x, up) => {
    p.part(any(seg(x, 34, x, 43 - up, 2.7), ell(x, 44.3 - up, 3.5, 1.9)), FUR.light);
    p.detail(any(seg(x - 3, 36, x + 3, 36.4, 0.6), seg(x - 3, 39, x + 3, 39.4, 0.6)), FUR.stripe);
    p.detail(any(seg(x - 1.1, 44.4 - up, x - 1.1, 46, 0.35), seg(x + 1.1, 44.4 - up, x + 1.1, 46, 0.35)), FUR.shade);
  };
  leg(20, lift === 1 ? 2 : 0); leg(28, lift === 2 ? 2 : 0);
  p.detail(any(ell(24, 31.5, 5.5, 4.5), tri([19.5, 34], [28.5, 34], [24, 39.5]), mirror(tri([19, 32], [22, 34], [20.4, 37.4]))), FUR.cream, true);
  head(p, pose);
}

// Flopped on his back, chin up, one arm stretched past his head.
function sleeping(p, pose) {
  p.part(any(seg(41, 40, 45, 43, 1.8), seg(45, 43, 38, 45, 1.8)), FUR.base);
  p.detail(any(seg(44, 40, 46, 45, 0.8), seg(40, 42, 41, 47, 0.8)), FUR.stripe);
  p.part(any(seg(22, 25, 6, 17.5, 2.6), ell(4.8, 17, 3, 2.8)), FUR.light);
  p.detail(any(seg(17, 19, 15, 25, 0.7), seg(13, 17, 11, 23, 0.7)), FUR.stripe);
  p.detail(any(ell(4.6, 17.8, 1.1, 0.9), ell(3, 15.8, 0.6, 0.6), ell(4.8, 15.2, 0.6, 0.6), ell(6.5, 15.8, 0.6, 0.6)), FUR.ear);
  p.part(any(ell(32, 32, 13.5, 8.6), ell(25, 31, 8, 7.6)), FUR.base);
  p.detail(ell(31, 28.5, 11, 4), FUR.cream);
  p.detail(any(seg(28, 35, 29, 42, 0.8), seg(33, 35, 34, 42, 0.8), seg(38, 34, 39.5, 41, 0.8), seg(42, 31, 46, 33, 0.8)), FUR.stripe);
  p.part(any(seg(39, 28, 41, 21, 2.6), ell(41.3, 19.6, 2.8, 2.4)), FUR.light);
  p.detail(seg(36, 25, 44, 25.5, 0.7), FUR.stripe);
  p.part(any(seg(27, 34, 25, 42, 2.6), ell(24.6, 43.4, 3.2, 2.3)), FUR.light);
  p.detail(any(seg(22, 37, 30, 37.6, 0.7), seg(22, 40, 30, 40.4, 0.6)), FUR.stripe);
  head(p, { ...pose, eyes: pose.awake ? 'happy' : 'shut', mouth: 'smile' }, { x: 15.5, y: 31.5, turn: Math.PI * 0.87 });
}

// Just his tilted head, leaning in from the side of the screen. out runs from 0 (hidden) to 1.
function drawPeek(c, side, out, pose) {
  const left = side === 'left';
  const k = 2.6;
  const centre = left ? -44 + out * 66 : 204 - out * 66;
  const p = painter(c, Math.round(centre - 24 * k), Math.round(80 - 24 * k), k, 2, (u, v) => [u, v]);
  head(p, pose, { x: 24, y: 24, turn: left ? 1.05 : -1.05 });
}

function drawSimba(c, x, y, k, cell, pose) {
  const stretch = 1 - (pose.squash || 0) * 0.035; // breathing and bouncing
  const p = painter(c, x, y, k, cell, (u, v) => [u, 46 + (v - 46) / stretch]);
  if (pose.sleeping) sleeping(p, pose); else sitting(p, pose);
  if (pose.dirty) p.detail(any(ell(15, 40, 1.4, 0.9), ell(31, 35, 1.3, 0.8), ell(29, 13, 1.2, 0.8), ell(27, 42, 1.2, 0.8)), '#6b4a35', true);
}

module.exports = { drawSimba, drawPeek };
