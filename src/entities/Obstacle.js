import { PAL } from '../data/palette.js';

const CACTUS = { s: { w: 20, h: 38 }, l: { w: 24, h: 66 } };

export class Cactus {
  constructor(scene, terrain, item) {
    const size = CACTUS[item.size] ?? CACTUS.s;
    this.x = item.x;
    this.w = size.w;
    this.h = size.h;
    this.groundY = terrain.heightAt(item.x);
    const g = scene.add.graphics().setDepth(20);
    g.setPosition(this.x, this.groundY);
    const { w, h } = size;
    const arm = h * 0.3;
    g.fillStyle(PAL.cactusDark);
    g.fillRoundedRect(-w / 2 - 9, -h * 0.62, 7, arm, 3.5);
    g.fillRoundedRect(-w / 2 - 9, -h * 0.62 + arm - 7, 12, 7, 3.5);
    g.fillRoundedRect(w / 2 + 2, -h * 0.8, 7, arm, 3.5);
    g.fillRoundedRect(w / 2 - 3, -h * 0.8 + arm - 7, 12, 7, 3.5);
    g.fillStyle(PAL.cactus);
    g.fillRoundedRect(-w / 2 + 2, -h, w - 4, h + 3, (w - 4) / 2);
    g.fillStyle(PAL.cactusDark, 0.55);
    g.fillRoundedRect(1, -h + 5, 3, h - 8, 1.5);
    g.fillStyle(0xffffff, 0.35);
    g.fillRoundedRect(-w / 2 + 5, -h + 6, 2.5, h * 0.5, 1.2);
    g.fillStyle(PAL.flower);
    g.fillCircle(0, -h - 2, 4.2);
    g.fillStyle(0xffe08a);
    g.fillCircle(0, -h - 2, 1.8);
    this.g = g;
    this.scene = scene;
  }

  update() {}

  hits(bike) {
    return Math.abs(bike.x - this.x) < this.w / 2 + 12 && bike.y > this.groundY - this.h + 8;
  }

  onHit() {
    this.scene.tweens.add({ targets: this.g, angle: { from: -14, to: 0 }, duration: 600, ease: 'Elastic.Out' });
  }
}

export class Tumbleweed {
  constructor(scene, terrain, item) {
    this.terrain = terrain;
    this.x = item.x;
    this.r = 15;
    this.t = 0;
    this.active = false;
    this.w = this.r * 2;
    const g = scene.add.graphics().setDepth(20);
    g.fillStyle(PAL.weed, 0.45);
    g.fillCircle(0, 0, this.r);
    g.lineStyle(1.8, PAL.weedDark, 1);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      g.strokeCircle(Math.cos(a) * 4, Math.sin(a) * 4, this.r - 3 - (i % 3) * 2.5);
    }
    g.lineStyle(1.6, PAL.weed, 1);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.4;
      g.lineBetween(Math.cos(a) * this.r, Math.sin(a) * this.r, -Math.cos(a + 0.8) * this.r, -Math.sin(a + 0.8) * this.r);
    }
    this.g = g;
    this.y = terrain.heightAt(this.x) - this.r;
    g.setPosition(this.x, this.y);
  }

  update(dt, bike) {
    if (!this.active && bike.x > this.x - 640) this.active = true;
    if (!this.active) return;
    this.t += dt;
    this.x -= 85 * dt;
    this.y = this.terrain.heightAt(this.x) - this.r - Math.abs(Math.sin(this.t * 5)) * 12;
    this.g.setPosition(this.x, this.y);
    this.g.rotation -= dt * 6;
  }

  hits(bike) {
    return Math.abs(bike.x - this.x) < this.r + 12 && bike.y > this.y - this.r + 8;
  }

  onHit() {}
}
