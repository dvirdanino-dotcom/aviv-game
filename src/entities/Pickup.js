// מטבע וכוכב לאיסוף.
export function paintStar(g, x, y, outer, inner, color, alpha = 1) {
  g.fillStyle(color, alpha);
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  for (let i = 0; i < 10; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % 10];
    g.fillTriangle(x, y, p[0], p[1], q[0], q[1]);
  }
}

export class Pickup {
  constructor(scene, kind, x, y) {
    this.scene = scene;
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.taken = false;
    this.r = kind === 'star' ? 30 : 24;
    const g = scene.add.graphics().setDepth(22).setPosition(x, y);
    if (kind === 'star') {
      g.fillStyle(0xffffff, 0.35);
      g.fillCircle(0, 0, 24);
      paintStar(g, 0, 1.5, 19, 9, 0xe59a1f);
      paintStar(g, 0, 0, 18, 8.5, 0xffd447);
      paintStar(g, -2, -2, 8, 3.8, 0xfff3b8);
    } else {
      g.fillStyle(0xd98e1a);
      g.fillCircle(0, 1.2, 8.5);
      g.fillStyle(0xffc933);
      g.fillCircle(0, 0, 8.5);
      g.fillStyle(0xffe58a);
      g.fillCircle(0, 0, 5.6);
      g.fillStyle(0xffffff, 0.85);
      g.fillCircle(-2.4, -2.6, 1.8);
    }
    this.g = g;
  }

  touches(bike) {
    if (this.taken) return false;
    const dx = bike.x - this.x;
    if (dx < -40 || dx > 40) return false;
    const dy = bike.y - 32 - this.y;
    return dx * dx + dy * dy < (this.r + 14) ** 2;
  }

  take() {
    this.taken = true;
    this.scene.tweens.add({
      targets: this.g,
      y: this.y - 34,
      scale: this.kind === 'star' ? 2 : 1.6,
      alpha: 0,
      duration: this.kind === 'star' ? 420 : 260,
      ease: 'Quad.Out',
      onComplete: () => this.g.setVisible(false),
    });
  }
}
