const zlib = require('node:zlib');

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  let crc = 0xffffffff;
  for (const b of body) crc = CRC[(crc ^ b) & 255] ^ (crc >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}

const rgb = (hex) => (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0;

class Canvas {
  // Without a fill colour the canvas starts out transparent.
  constructor(w, h, fill) {
    this.w = w; this.h = h;
    this.px = new Uint32Array(w * h).fill(fill ? rgb(fill) : 0);
  }
  rect(x, y, w, h, color) {
    const c = rgb(color);
    const [x0, y0] = [Math.max(0, Math.round(x)), Math.max(0, Math.round(y))];
    const [x1, y1] = [Math.min(this.w, Math.round(x + w)), Math.min(this.h, Math.round(y + h))];
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.px[j * this.w + i] = c;
  }
  disc(cx, cy, r, color) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.5) this.rect(cx + x, cy + y, 1, 1, color);
  }
  // Draws rows of characters; each character is looked up in the palette, others are clear.
  art(rows, x, y, palette, s = 1) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (palette[ch]) this.rect(x + i * s, y + j * s, s, s, palette[ch]); }));
  }
  // Colours the empty cells touching the drawing, for a glowing edge.
  glow(color, cell) {
    const before = this.px.slice();
    const filled = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && before[y * this.w + x];
    for (let y = 0; y < this.h; y += cell) for (let x = 0; x < this.w; x += cell) {
      if (!filled(x, y) && (filled(x - cell, y) || filled(x + cell, y) || filled(x, y - cell) || filled(x, y + cell))) this.rect(x, y, cell, cell, color);
    }
  }
  crop(x, y, w, h) {
    const out = new Canvas(w, h);
    for (let j = 0; j < h; j++) out.px.set(this.px.subarray((y + j) * this.w + x, (y + j) * this.w + x + w), j * w);
    return out;
  }
  png(scale = 1) {
    const [w, h] = [this.w * scale, this.h * scale];
    const raw = Buffer.alloc((w * 4 + 1) * h);
    for (let y = 0; y < h; y++) {
      let o = y * (w * 4 + 1) + 1;
      for (let x = 0; x < w; x++) {
        const c = this.px[Math.floor(y / scale) * this.w + Math.floor(x / scale)];
        raw[o++] = (c >> 16) & 255; raw[o++] = (c >> 8) & 255; raw[o++] = c & 255; raw[o++] = c >>> 24;
      }
    }
    const head = Buffer.alloc(13);
    head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  }
}

module.exports = { Canvas };
