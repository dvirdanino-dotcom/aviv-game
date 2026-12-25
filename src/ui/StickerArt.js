import { STICKERS } from '../data/stickers.js';

// ציורי המדבקות. כל ציור נכנס בעיגול ברדיוס 26 סביב הנקודה (0,0), ומוכפל ב-s.
const ART = {
  fox(d) {
    d.tri(-15, -4, -11, -21, -2, -9, 0xf28c38);
    d.tri(15, -4, 11, -21, 2, -9, 0xf28c38);
    d.tri(-12, -8, -10.5, -16, -6, -10, 0xffd9b0);
    d.tri(12, -8, 10.5, -16, 6, -10, 0xffd9b0);
    d.oval(0, 2, 30, 24, 0xf28c38);
    d.oval(-7, 8, 12, 10, 0xffffff);
    d.oval(7, 8, 12, 10, 0xffffff);
    d.dot(-6, 0, 2.1, 0x4a2f27);
    d.dot(6, 0, 2.1, 0x4a2f27);
    d.dot(0, 8, 2.4, 0x4a2f27);
  },
  ibex(d) {
    d.line(-5, -7, -11, -17, 3.4, 0x8a6a4a);
    d.line(-11, -17, -18, -17, 3.4, 0x8a6a4a);
    d.line(5, -7, 11, -17, 3.4, 0x8a6a4a);
    d.line(11, -17, 18, -17, 3.4, 0x8a6a4a);
    d.oval(-11, 0, 9, 5, 0xb88a5e);
    d.oval(11, 0, 9, 5, 0xb88a5e);
    d.oval(0, 4, 18, 23, 0xc79a6b);
    d.oval(0, 11, 9, 6, 0xe8cfa8);
    d.dot(-4.5, 1, 1.8, 0x4a2f27);
    d.dot(4.5, 1, 1.8, 0x4a2f27);
    d.oval(0, 10.5, 4.5, 2.6, 0x4a2f27);
    d.tri(-2.5, 15, 2.5, 15, 0, 21, 0x8a6a4a);
  },
  camel(d) {
    d.box(-13, 8, 3.4, 12, 0xc29250);
    d.box(-5, 8, 3.4, 12, 0xc29250);
    d.box(3, 8, 3.4, 12, 0xc29250);
    d.box(9, 8, 3.4, 12, 0xc29250);
    d.dot(-7, 0, 6.5, 0xd9a760);
    d.dot(4, 0, 6.5, 0xd9a760);
    d.oval(-2, 6, 30, 13, 0xd9a760);
    d.line(11, 3, 14, -11, 5, 0xd9a760);
    d.oval(16.5, -12.5, 11, 7, 0xd9a760);
    d.dot(18, -13.5, 1.1, 0x4a2f27);
  },
  hedgehog(d) {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.02 + i * 0.145);
      const cx = -3 + Math.cos(a) * 12;
      const cy = 8 + Math.sin(a) * 12;
      d.tri(cx - 4, cy + 2, cx + 4, cy + 2, -3 + Math.cos(a) * 21, 8 + Math.sin(a) * 21, 0x6e4530);
    }
    d.half(-3, 9, 15, 0x8a5a3c);
    d.oval(10, 5, 15, 10, 0xf0cfa0);
    d.dot(17.5, 5, 2, 0x4a2f27);
    d.dot(11, 3, 1.4, 0x4a2f27);
    d.box(-10, 8, 5, 4, 0xf0cfa0);
    d.box(1, 8, 5, 4, 0xf0cfa0);
  },
  owl(d) {
    d.tri(-11, -9, -7, -19, -3, -11, 0x7d543a);
    d.tri(11, -9, 7, -19, 3, -11, 0x7d543a);
    d.oval(0, 3, 26, 32, 0x9a6b4a);
    d.oval(0, 9, 16, 18, 0xe8cfa8);
    d.dot(-6, -5, 6.5, 0xffffff);
    d.dot(6, -5, 6.5, 0xffffff);
    d.dot(-5.5, -5, 2.6, 0x4a2f27);
    d.dot(5.5, -5, 2.6, 0x4a2f27);
    d.tri(-2.6, -1, 2.6, -1, 0, 4, 0xf2a43a);
  },
  turtle(d) {
    d.box(-11, 5, 6, 7, 0x9fd08a);
    d.box(5, 5, 6, 7, 0x9fd08a);
    d.dot(16, 2, 5.2, 0x9fd08a);
    d.dot(17.5, 1, 1.1, 0x4a2f27);
    d.half(0, 6, 15, 0x5fae62);
    d.dot(-6, -1, 3, 0x4a9050);
    d.dot(2, -4, 3.2, 0x4a9050);
    d.dot(7, 1, 2.6, 0x4a9050);
  },
  flower(d) {
    d.box(-1.5, 2, 3, 19, 0x5fae62);
    d.oval(6.5, 13, 11, 5, 0x5fae62);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      d.dot(Math.cos(a) * 8, -5 + Math.sin(a) * 8, 6, 0xff7fa8);
    }
    d.dot(0, -5, 5, 0xffd447);
  },
};

function pen(g, x, y, s) {
  return {
    dot: (cx, cy, r, c) => g.fillStyle(c).fillCircle(x + cx * s, y + cy * s, r * s),
    oval: (cx, cy, w, h, c) => g.fillStyle(c).fillEllipse(x + cx * s, y + cy * s, w * s, h * s),
    box: (bx, by, w, h, c) => g.fillStyle(c).fillRoundedRect(x + bx * s, y + by * s, w * s, h * s, Math.min(w, h) * s * 0.4),
    tri: (x1, y1, x2, y2, x3, y3, c) =>
      g.fillStyle(c).fillTriangle(x + x1 * s, y + y1 * s, x + x2 * s, y + y2 * s, x + x3 * s, y + y3 * s),
    half: (cx, cy, r, c) => {
      g.fillStyle(c);
      g.slice(x + cx * s, y + cy * s, r * s, Math.PI, Math.PI * 2, false);
      g.fillPath();
    },
    line: (x1, y1, x2, y2, w, c) => {
      g.lineStyle(w * s, c, 1);
      g.lineBetween(x + x1 * s, y + y1 * s, x + x2 * s, y + y2 * s);
      g.fillStyle(c).fillCircle(x + x1 * s, y + y1 * s, (w * s) / 2);
      g.fillCircle(x + x2 * s, y + y2 * s, (w * s) / 2);
    },
  };
}

// מדבקה שלמה: שוליים לבנים, רקע צבעוני וציור. ghost: צללית של מדבקה שעוד לא נמצאה.
export function paintSticker(g, id, x, y, s = 1, ghost = false) {
  if (ghost) {
    g.fillStyle(0x4a2f27, 0.1);
    g.fillCircle(x, y, 30 * s);
    g.fillStyle(0x4a2f27, 0.1);
    g.fillCircle(x, y, 22 * s);
    return;
  }
  g.fillStyle(0x4a2f27, 0.18);
  g.fillCircle(x + 1.5 * s, y + 2.5 * s, 30 * s);
  g.fillStyle(0xffffff);
  g.fillCircle(x, y, 30 * s);
  g.fillStyle(STICKERS[id].bg);
  g.fillCircle(x, y, 26 * s);
  ART[id](pen(g, x, y, s));
}
