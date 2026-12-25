import * as Phaser from 'phaser';
import { PAL } from '../data/palette.js';
import { VIEW, fitCamera } from '../view.js';

const mix = (a, b, t) => {
  const ca = Phaser.Display.Color.IntegerToRGB(a);
  const cb = Phaser.Display.Color.IntegerToRGB(b);
  return Phaser.Display.Color.GetColor(
    Math.round(ca.r + (cb.r - ca.r) * t),
    Math.round(ca.g + (cb.g - ca.g) * t),
    Math.round(ca.b + (cb.b - ca.b) * t),
  );
};

// רקע מדבר בשלוש שכבות עומק: שמיים, הרי שולחן רחוקים ודיונות.
export class RideBackgroundScene extends Phaser.Scene {
  constructor() {
    super('RideBackground');
  }

  create() {
    fitCamera(this.cameras.main);
    const W = VIEW.width;
    const H = VIEW.height;
    this.horizon = H * 0.6;

    const sky = this.add.graphics();
    const bands = 36;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const color = t < 0.6 ? mix(PAL.skyTop, PAL.skyMid, t / 0.6) : mix(PAL.skyMid, PAL.skyLow, (t - 0.6) / 0.4);
      sky.fillStyle(color);
      sky.fillRect(0, (i * this.horizon) / bands - 1, W, this.horizon / bands + 2);
    }
    sky.fillStyle(PAL.skyLow);
    sky.fillRect(0, this.horizon, W, H - this.horizon);
    // שמש
    const sx = W * 0.72;
    const sy = this.horizon - 150;
    sky.fillStyle(PAL.sun, 0.18);
    sky.fillCircle(sx, sy, 78);
    sky.fillStyle(PAL.sun, 0.3);
    sky.fillCircle(sx, sy, 56);
    sky.fillStyle(PAL.sun);
    sky.fillCircle(sx, sy, 38);

    this.clouds = [];
    for (const c of [
      { x: 60, y: 110, s: 1 },
      { x: 250, y: 190, s: 0.7 },
      { x: 420, y: 70, s: 0.85 },
    ]) {
      const g = this.add.graphics();
      g.fillStyle(0xffffff, 0.85);
      g.fillEllipse(0, 0, 90 * c.s, 26 * c.s);
      g.fillEllipse(-22 * c.s, -10 * c.s, 46 * c.s, 26 * c.s);
      g.fillEllipse(16 * c.s, -14 * c.s, 54 * c.s, 32 * c.s);
      g.setPosition(c.x, c.y);
      this.clouds.push({ g, speed: 5 * c.s });
    }

    this.far = this.layer(900, (g, ox) => {
      const mesas = [
        [40, 150, 110],
        [230, 220, 70],
        [520, 120, 150],
        [700, 170, 90],
      ];
      for (const [x, w, h] of mesas) {
        g.fillStyle(PAL.mesaFar);
        g.fillRoundedRect(ox + x, -h, w, h + 40, 14);
        g.fillStyle(PAL.mesaFarDark, 0.55);
        g.fillRoundedRect(ox + x + w * 0.62, -h + 6, w * 0.38 - 4, h + 30, 10);
        g.fillStyle(0xffffff, 0.16);
        g.fillRoundedRect(ox + x + 8, -h + 14, w * 0.45, 5, 2.5);
        g.fillRoundedRect(ox + x + 14, -h + 32, w * 0.3, 4, 2);
      }
      g.fillStyle(PAL.mesaFar);
      g.fillRect(ox, -8, 900, 60);
    });

    this.mid = this.layer(760, (g, ox) => {
      g.fillStyle(PAL.duneMidDark);
      g.fillEllipse(ox + 560, 30, 520, 130);
      g.fillStyle(PAL.duneMid);
      g.fillEllipse(ox + 150, 34, 480, 150);
      g.fillEllipse(ox + 700, 44, 420, 110);
      g.fillRect(ox, 34, 760, H);
      // קקטוסים קטנים באופק
      g.fillStyle(PAL.cactusDark, 0.75);
      for (const [x, h] of [
        [120, 26],
        [430, 18],
        [640, 22],
      ]) {
        g.fillRoundedRect(ox + x, -h - 16, 7, h, 3.5);
        g.fillRoundedRect(ox + x - 7, -h - 6, 5, 10, 2.5);
        g.fillRoundedRect(ox + x + 8, -h - 10, 5, 12, 2.5);
      }
    });
  }

  layer(period, paint) {
    const g = this.add.graphics();
    for (let i = 0; i < 3; i++) paint(g, i * period);
    return { g, period };
  }

  update(_time, delta) {
    const ride = this.scene.get('Ride');
    const riding = ride.sys.isActive();
    // כשלא רוכבים (מפה, יומן) הרקע זז לאט מעצמו
    this.idleX = (this.idleX ?? 0) + delta * 0.03;
    const camX = riding ? (ride.camX ?? 0) : this.idleX * 10;
    const dy = riding ? Phaser.Math.Clamp(ride.camDrop ?? 0, -400, 900) : 0;
    this.far.g.setPosition(-((camX * 0.05) % this.far.period), this.horizon + 4 - dy * 0.015);
    this.mid.g.setPosition(-((camX * 0.18) % this.mid.period), this.horizon + 30 - dy * 0.04);
    for (const c of this.clouds) {
      c.g.x -= (c.speed * delta) / 1000;
      if (c.g.x < -80) c.g.x = VIEW.width + 80;
    }
  }
}
