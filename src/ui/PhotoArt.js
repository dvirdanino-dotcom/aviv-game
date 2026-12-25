// תמונת נוף מאוירת ליומן. כל מסלול מגדיר שמיים (sky) ומספר (seed) שקובע את הנוף.
const SKIES = {
  sunset: [0x6ec3e6, 0xffd9a0, 0xffb26b],
  noon: [0x69c0ee, 0xa9defa, 0xdff3ff],
  dusk: [0x5b4b8a, 0xb977a6, 0xff9e7d],
  dawn: [0xffb8a0, 0xffd9b0, 0xfff0c9],
};

function mix(a, b, t) {
  const r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t;
  const g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t;
  const bl = (a & 255) + ((b & 255) - (a & 255)) * t;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
}

function rng(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function paintPhoto(g, x, y, w, h, photo, missing = false) {
  // מסגרת
  g.fillStyle(0x4a2f27, 0.16);
  g.fillRoundedRect(x + 2, y + 3, w, h, 6);
  g.fillStyle(0xffffff);
  g.fillRoundedRect(x, y, w, h, 6);
  const px = x + 6;
  const py = y + 6;
  const pw = w - 12;
  const ph = h - 30;
  if (missing) {
    g.fillStyle(0x4a2f27, 0.1);
    g.fillRect(px, py, pw, ph);
    const cx = px + pw / 2;
    const cy = py + ph / 2;
    g.fillStyle(0x4a2f27, 0.16);
    g.fillRoundedRect(cx - 17, cy - 10, 34, 24, 5);
    g.fillRoundedRect(cx - 7, cy - 15, 14, 7, 2);
    g.fillStyle(0xfff6e3, 0.9);
    g.fillCircle(cx, cy + 2, 7);
    return;
  }
  const sky = SKIES[photo.sky] ?? SKIES.sunset;
  const rand = rng(photo.seed ?? 1);
  const bands = 8;
  const horizon = ph * 0.66;
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    g.fillStyle(t < 0.5 ? mix(sky[0], sky[1], t * 2) : mix(sky[1], sky[2], (t - 0.5) * 2));
    g.fillRect(px, py + (i * horizon) / bands, pw, horizon / bands + 1);
  }
  // שמש או ירח
  const sx = px + pw * (0.2 + rand() * 0.6);
  const sy = py + horizon * (0.3 + rand() * 0.35);
  g.fillStyle(0xfff3c4, 0.35);
  g.fillCircle(sx, sy, 15);
  g.fillStyle(0xfff3c4);
  g.fillCircle(sx, sy, 9);
  // הרי שולחן
  const count = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < count; i++) {
    const mw = pw * (0.18 + rand() * 0.2);
    const mh = horizon * (0.25 + rand() * 0.4);
    const mx = px + rand() * (pw - mw);
    g.fillStyle(photo.sky === 'dusk' ? 0xa0607a : 0xe29a78);
    g.fillRoundedRect(mx, py + horizon - mh, mw, mh, 4);
    g.fillStyle(0x000000, 0.1);
    g.fillRect(mx + mw * 0.65, py + horizon - mh + 3, mw * 0.35, mh - 3);
  }
  // חול ודיונות
  g.fillStyle(0xedb968);
  g.fillRect(px, py + horizon, pw, ph - horizon);
  g.fillStyle(0xfbe0a0);
  const peak = px + pw * (0.25 + rand() * 0.5);
  g.fillTriangle(px, py + horizon + 10, peak, py + horizon - 7, px + pw, py + horizon + 12);
  g.fillRect(px, py + horizon + 10, pw, 5);
  g.fillStyle(0xdd9d4f);
  g.fillRect(px, py + ph - 9, pw, 9);
  // קקטוס
  const cx = px + pw * (0.15 + rand() * 0.7);
  g.fillStyle(0x4fa56a);
  g.fillRoundedRect(cx - 3, py + horizon - 6, 6, 20, 3);
  g.fillRoundedRect(cx - 9, py + horizon, 5, 8, 2);
  g.fillRoundedRect(cx + 4, py + horizon - 2, 5, 9, 2);
}
