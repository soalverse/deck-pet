// Drawing tools shared by every pet. Pets are shapes on a 48x48 grid, so the same one can be drawn small or large.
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
function painter(c, x, y, k, cell, outline, warp) {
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
        else if ((i && m[at - 1]) || (i < n - 1 && m[at + 1]) || (j && m[at - n]) || (j < n - 1 && m[at + n])) dot(i, j, outline);
      });
      clip = m;
    },
    detail(shape, color, free) {
      const m = mask(shape);
      each((i, j, at) => { if (m[at] && (free || clip[at])) dot(i, j, color); });
    },
  };
}

// The same painter, with the head (centred on 24,19) moved and turned to another place.
function placed(p, place) {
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
  return { part, detail };
}

// Eyes for a dark or light face. lid covers part of them for sad and cross looks.
function eyes(detail, look, { x = 19, y = 19, iris, dark, line, lid }) {
  if (look === 'happy') detail(mirror(any(seg(x - 2, y + 1, x, y - 1, 0.6), seg(x, y - 1, x + 2, y + 1, 0.6))), line);
  else if (look === 'shut') detail(mirror(any(seg(x - 2, y, x, y + 1.2, 0.6), seg(x, y + 1.2, x + 2, y, 0.6))), line);
  else {
    const big = look === 'wide' || look === 'huge' ? 0.4 : 0;
    const [rx, ry] = { wide: [0.9, 1.5], huge: [2, 2.4] }[look] || [1.5, 2];
    detail(mirror(ell(x, y, 2.1 + big, 2.5 + big)), iris);
    detail(mirror(ell(x, y, rx, ry)), dark);
    detail(any(ell(x - 0.6, y - 1, 0.7, 0.7), ell(48 - x - 0.6, y - 1, 0.7, 0.7)), '#ffffff');
    if (look === 'cross') detail(mirror(tri([x - 3.2, y - 4.4], [x + 3.4, y - 4.4], [x + 3.4, y + 0.2])), lid);
    if (look === 'sad') detail(mirror(tri([x - 3.2, y - 4.4], [x + 3.4, y - 4.4], [x - 3.2, y - 0.4])), lid);
  }
}

module.exports = { ell, seg, tri, any, mirror, painter, placed, eyes };
