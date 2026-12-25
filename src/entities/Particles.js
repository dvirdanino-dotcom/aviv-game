// חלקיקים פשוטים: אבק, קונפטי וקווי מהירות. מצוירים מחדש בכל תמונה.
export class Particles {
  constructor(scene, depth) {
    this.g = scene.add.graphics().setDepth(depth);
    this.list = [];
  }

  dust(x, y, count, power = 1) {
    for (let i = 0; i < count; i++) {
      this.list.push({
        kind: 'dust',
        x: x + (Math.random() - 0.5) * 16,
        y: y - Math.random() * 3,
        vx: (Math.random() - 0.75) * 90 * power,
        vy: -Math.random() * 55 * power,
        r: 3 + Math.random() * 4 * power,
        life: 0,
        max: 0.35 + Math.random() * 0.3,
      });
    }
  }

  confetti(x, y, count) {
    const colors = [0xff6f91, 0xffd447, 0x25b8ac, 0x6ec3e6, 0xffffff, 0xff9a4d];
    for (let i = 0; i < count; i++) {
      this.list.push({
        kind: 'confetti',
        x,
        y,
        vx: (Math.random() - 0.5) * 420,
        vy: -180 - Math.random() * 380,
        r: 3 + Math.random() * 3,
        color: colors[i % colors.length],
        life: 0,
        max: 1.4 + Math.random() * 0.8,
      });
    }
  }

  streak(x, y, len) {
    this.list.push({ kind: 'streak', x, y, vx: -260, vy: 0, r: len, life: 0, max: 0.28 });
  }

  update(dt) {
    const g = this.g;
    g.clear();
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life += dt;
      if (p.life >= p.max) {
        this.list.splice(i, 1);
        continue;
      }
      const k = p.life / p.max;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'dust') {
        p.vx *= 1 - 2.5 * dt;
        p.vy *= 1 - 2.5 * dt;
        g.fillStyle(0xf7e2b5, 0.75 * (1 - k));
        g.fillCircle(p.x, p.y, p.r * (0.6 + k));
      } else if (p.kind === 'confetti') {
        p.vy += 620 * dt;
        p.vx *= 1 - 1.2 * dt;
        g.fillStyle(p.color, k > 0.75 ? (1 - k) * 4 : 1);
        g.fillRect(p.x, p.y, p.r * 1.6, p.r * Math.abs(Math.cos(p.life * 9 + p.r)) + 1);
      } else {
        g.lineStyle(2.2, 0xffffff, 0.7 * (1 - k));
        g.lineBetween(p.x, p.y, p.x + p.r, p.y);
      }
    }
  }
}
