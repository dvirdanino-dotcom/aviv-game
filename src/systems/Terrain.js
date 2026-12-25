// הופך קובץ מסלול לקרקע: גובה ושיפוע בכל נקודה, ורשימת פריטים במיקום מוחלט.
const smooth = (t) => t * t * (3 - 2 * t);
const bump = (t) => Math.sin(Math.PI * t) ** 2;

const SHAPES = {
  flat: () => ({ fn: () => 0, end: 0 }),
  gap: () => ({ fn: () => 0, end: 0 }),
  dune: (s) => ({ fn: (t) => -s.h * bump(t), end: 0 }),
  dip: (s) => ({ fn: (t) => s.d * bump(t), end: 0 }),
  down: (s) => ({ fn: (t) => s.drop * smooth(t), end: s.drop }),
  up: (s) => ({ fn: (t) => -s.rise * smooth(t), end: -s.rise }),
  ramp: (s) => ({ fn: (t) => -s.h * t ** 1.6, end: 0 }),
};

export class Terrain {
  constructor(track) {
    this.pieces = [];
    this.items = [];
    let x = 0;
    let y = 0;
    for (const seg of track.segments) {
      const kind = Object.keys(SHAPES).find((k) => k in seg);
      if (!kind) throw new Error(`מקטע לא מוכר במסלול ${track.id}`);
      const len = seg[kind];
      const shape = SHAPES[kind](seg);
      this.pieces.push({ kind, x0: x, len, y0: y, fn: shape.fn });
      for (const item of seg.items ?? []) this.items.push({ ...item, x: x + item.at });
      x += len;
      y += shape.end;
    }
    // מישור ארוך אחרי הסוף, כדי שתמיד תהיה קרקע
    this.pieces.push({ kind: 'flat', x0: x, len: 1200, y0: y, fn: () => 0 });
    this.length = x;
    this.finishX = this.items.find((i) => i.type === 'finish')?.x ?? x - 300;
    this.cursor = 0;
  }

  pieceAt(x) {
    const p = this.pieces;
    let i = this.cursor;
    if (x < p[i].x0) i = 0;
    while (i < p.length - 1 && x >= p[i].x0 + p[i].len) i++;
    this.cursor = i;
    return p[i];
  }

  heightAt(x) {
    const p = this.pieceAt(Math.max(0, x));
    const t = Math.min(Math.max((x - p.x0) / p.len, 0), 1);
    return p.y0 + p.fn(t);
  }

  isGap(x) {
    return this.pieceAt(Math.max(0, x)).kind === 'gap';
  }

  // גובה לפיזיקה: בתוך בור אין קרקע
  groundAt(x) {
    return this.isGap(x) ? this.heightAt(x) + 2000 : this.heightAt(x);
  }

  slopeAt(x) {
    const p = this.pieceAt(Math.max(0, x));
    const a = Math.max(p.x0, x - 3);
    const b = Math.min(p.x0 + p.len - 0.01, x + 3);
    if (b <= a) return 0;
    return (this.heightAt(b) - this.heightAt(a)) / (b - a);
  }
}
