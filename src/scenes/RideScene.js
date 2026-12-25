import * as Phaser from 'phaser';
import { PAL } from '../data/palette.js';
import { RIDE } from '../data/ride.js';
import { TRACKS, TRACK_ORDER } from '../data/tracks/index.js';
import { Terrain } from '../systems/Terrain.js';
import { Bike } from '../entities/Bike.js';
import { Cactus, Tumbleweed } from '../entities/Obstacle.js';
import { Particles } from '../entities/Particles.js';
import { Pickup } from '../entities/Pickup.js';
import { Sound } from '../systems/Sound.js';
import { Save } from '../systems/SaveManager.js';
import { Progress } from '../systems/Progress.js';
import { STICKERS } from '../data/stickers.js';
import { VIEW } from '../view.js';

const STEP = 1 / 120;
const SAMPLE = 6;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = Phaser.Math.Clamp;

export class RideScene extends Phaser.Scene {
  constructor() {
    super('Ride');
  }

  init(data) {
    this.trackId = data?.trackId ?? this.trackId ?? Save.get('track', TRACK_ORDER[0]);
    if (!TRACKS[this.trackId]) this.trackId = TRACK_ORDER[0];
  }

  create() {
    const track = TRACKS[this.trackId];
    this.terrain = new Terrain(track);
    this.acc = 0;
    this.clock = 0;
    this.firstJump = false;
    this.falls = new Map();
    this.track = track;
    this.photoSpots = [];
    this.gotSticker = false;
    this.gotPhoto = false;
    this.flipHinted = false;
    Save.set('track', this.trackId);
    this.finishSent = false;

    this.groundParts = this.terrain.pieces.map((p) => this.paintPiece(p));
    this.paintDecor();

    this.obstacles = [];
    this.winds = [];
    this.pickups = [];
    this.coins = 0;
    this.stars = 0;
    this.streak = 0;
    this.streakT = 0;
    for (const item of this.terrain.items) {
      if (item.type === 'cactus') this.obstacles.push(new Cactus(this, this.terrain, item));
      else if (item.type === 'tumbleweed') this.obstacles.push(new Tumbleweed(this, this.terrain, item));
      else if (item.type === 'wind') this.winds.push(this.makeWind(item.x));
      else if (item.type === 'finish') this.paintFinish(item.x);
      else if (item.type === 'coins') this.addCoins(item);
      else if (item.type === 'sticker') this.addSticker(item);
      else if (item.type === 'photo') this.photoSpots.push(this.makePhotoSpot(item.x));
      else if (item.type === 'star') this.pickups.push(new Pickup(this, 'star', item.x, this.terrain.heightAt(item.x) - item.lift));
    }

    this.dust = new Particles(this, 28);
    this.bike = new Bike(this, this.terrain, RIDE, 130);
    this.sparks = new Particles(this, 35);

    // מצלמה
    const c = RIDE.cam;
    this.zoom = c.zoomSlow;
    this.bikeFrac = c.bikeXSlow;
    this.camGround = this.terrain.heightAt(this.bike.x);
    this.camLift = 0;
    this.startGround = this.camGround;
    this.camX = this.bike.x;
    this.camDrop = 0;
    this.updateCamera(0);

    this.input.on('pointerdown', (pointer) => {
      Sound.unlock();
      // הפינה של כפתור ההשתקה לא מקפיצה
      if (pointer.y / VIEW.zoom < 74 && pointer.x / VIEW.zoom < 104) return;
      this.bike.press();
    });
    this.input.on('pointerup', () => this.bike.release());
    this.input.on('pointerupoutside', () => this.bike.release());
    this.input.keyboard?.on('keydown-SPACE', (e) => {
      Sound.unlock();
      if (!e.repeat) this.bike.press();
    });
    this.input.keyboard?.on('keyup-SPACE', () => this.bike.release());

    this.game.events.emit('ride-progress', 0);
    this.game.events.emit('ride-toast', track.name);
    if (import.meta.env.DEV) window.__ride = this;
  }

  update(_time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    this.acc += dt;
    while (this.acc >= STEP) {
      this.acc -= STEP;
      this.tick(STEP);
    }
    this.clock += dt;
    this.bike.draw();
    this.ambient(dt);
    this.dust.update(dt);
    this.sparks.update(dt);
    this.updateCamera(dt);
    for (const w of this.winds) w.g.setAlpha(0.65 + Math.sin(this.clock * 8 + w.x) * 0.25);
    this.game.events.emit('ride-progress', (this.bike.x - 130) / (this.terrain.finishX - 130));
  }

  tick(dt) {
    const bike = this.bike;
    bike.step(dt);

    for (const e of bike.events) {
      if (e.type === 'jump') {
        this.dust.dust(bike.x - 14, bike.y, 5, 0.8);
        Sound.jump();
        if (!this.firstJump) {
          this.firstJump = true;
          this.game.events.emit('ride-jump');
        }
      } else if (e.type === 'land') {
        const power = clamp(e.impact / 420, 0.5, 1.6);
        this.dust.dust(bike.x, bike.y, Math.round(6 * power) + 2, power);
        if (e.impact > 520) this.cameras.main.shake(90, 0.0025);
        Sound.land(clamp(power - 0.5, 0, 1));
        if (e.air >= RIDE.bigAirTime && !bike.finished) this.bigAir();
      } else if (e.type === 'takeoff') {
        this.hintFlip();
      } else if (e.type === 'flipstart') {
        Sound.flip();
      } else if (e.type === 'flip') {
        this.flipDone(e.count);
      } else if (e.type === 'flipfail') {
        if (bike.hit()) {
          this.streak = 0;
          Sound.hit();
          this.dust.dust(bike.x, bike.y, 12, 1.4);
          this.game.events.emit('ride-toast', 'כמעט!');
        }
      } else if (e.type === 'fell') {
        this.fell();
      }
    }
    bike.events.length = 0;

    for (const o of this.obstacles) {
      o.update(dt, bike);
      if (Math.abs(o.x - bike.x) < 80 && o.hits(bike) && bike.hit()) {
        o.onHit();
        this.dust.dust(bike.x + 12, bike.y - 10, 12, 1.4);
        this.cameras.main.shake(140, 0.004);
        this.streak = 0;
        Sound.hit();
      }
    }

    for (const w of this.winds) {
      const near = Math.abs(bike.x - w.x) < 46 && bike.y > this.terrain.heightAt(bike.x) - 40;
      if (near && !w.used) {
        w.used = true;
        bike.boost();
        Sound.boost();
      } else if (!near && bike.x < w.x - 200) {
        w.used = false;
      }
    }

    this.streakT -= dt;
    if (this.streakT <= 0) this.streak = 0;
    for (const p of this.pickups) {
      if (p.touches(bike)) this.collect(p);
    }

    for (const spot of this.photoSpots) {
      if (!spot.done && bike.x >= spot.x) this.takePhoto(spot);
    }

    if (!bike.finished && bike.x >= this.terrain.finishX) {
      bike.finished = true;
      Sound.finish();
      this.sparks.confetti(bike.x + 10, bike.y - 120, 70);
      this.time.delayedCall(250, () => this.sparks.confetti(this.bike.x + 60, this.bike.y - 150, 50));
    }
    if (bike.finished && !this.finishSent && bike.speed < 60) {
      this.finishSent = true;
      const result = Progress.record(this.trackId, { coins: this.coins, stars: this.stars });
      const state = Progress.track(this.trackId);
      const index = TRACK_ORDER.indexOf(this.trackId);
      this.game.events.emit('ride-finished', {
        coins: this.coins,
        stars: this.stars,
        best: result.best,
        record: result.record,
        stickerId: this.track.sticker,
        hasSticker: state.sticker,
        newSticker: this.gotSticker,
        photo: this.track.photo,
        hasPhoto: state.photo,
        nextId: TRACK_ORDER[index + 1] ?? null,
      });
    }
  }

  addCoins(item) {
    const n = item.n ?? 5;
    const gap = item.gap ?? 36;
    for (let i = 0; i < n; i++) {
      const x = item.x + i * gap;
      const arc = n > 1 ? Math.sin((Math.PI * i) / (n - 1)) * (item.arc ?? 0) : 0;
      this.pickups.push(new Pickup(this, 'coin', x, this.terrain.heightAt(x) - (item.lift ?? 30) - arc));
    }
  }

  collect(p) {
    p.take();
    if (p.kind === 'sticker') {
      this.gotSticker = true;
      Progress.grant(this.trackId, 'sticker');
      Sound.sticker();
      this.sparks.confetti(p.x, p.y, 40);
      this.game.events.emit('ride-toast', `מדבקה חדשה: ${STICKERS[this.track.sticker].name}!`);
    } else if (p.kind === 'star') {
      this.stars += 1;
      Sound.star();
      this.sparks.confetti(p.x, p.y, 18);
      this.game.events.emit('ride-star', this.stars);
    } else {
      this.coins += 1;
      Sound.coin(this.streak);
      this.streak += 1;
      this.streakT = 0.5;
      this.game.events.emit('ride-coins', this.coins);
    }
  }

  addSticker(item) {
    // מדבקה שכבר נמצאה לא מופיעה שוב
    if (!this.track.sticker || Progress.track(this.trackId).sticker) return;
    const y = this.terrain.heightAt(item.x) - item.lift;
    this.pickups.push(new Pickup(this, 'sticker', item.x, y, this.track.sticker));
  }

  makePhotoSpot(x) {
    const y = this.terrain.heightAt(x);
    const g = this.add.graphics().setDepth(12);
    g.fillStyle(PAL.wood);
    g.fillRoundedRect(x - 2.5, y - 70, 5, 74, 2);
    g.fillStyle(0xffffff);
    g.fillRoundedRect(x - 22, y - 96, 44, 34, 8);
    g.fillStyle(PAL.outline);
    g.fillRoundedRect(x - 14, y - 86, 28, 18, 4);
    g.fillRoundedRect(x - 6, y - 90, 12, 6, 2);
    g.fillStyle(0x6ec3e6);
    g.fillCircle(x, y - 77, 5.5);
    g.fillStyle(0xffffff);
    g.fillCircle(x - 1.5, y - 78.5, 1.6);
    return { x, done: false };
  }

  takePhoto(spot) {
    spot.done = true;
    this.gotPhoto = true;
    const fresh = Progress.grant(this.trackId, 'photo');
    this.cameras.main.flash(220, 255, 255, 255);
    Sound.camera();
    if (fresh) this.game.events.emit('ride-toast', 'צילום נוף ליומן!');
  }

  // רמז חד-פעמי: אחרי המראה מרמפה מציעים לנסות סלטה
  hintFlip() {
    if (this.flipHinted || Save.get('flipDone', false)) return;
    const before = this.terrain.pieceAt(this.bike.x - 30).kind;
    if (before !== 'ramp') return;
    this.flipHinted = true;
    this.game.events.emit('ride-toast', 'נגיעה באוויר: סלטה!');
  }

  flipDone(count) {
    const coins = RIDE.flipCoins[Math.min(count, RIDE.flipCoins.length) - 1];
    this.coins += coins;
    Save.set('flipDone', true);
    Sound.flipDone(count);
    this.sparks.confetti(this.bike.x, this.bike.y - 30, 10 * count);
    this.game.events.emit('ride-coins', this.coins);
    this.game.events.emit('ride-toast', count > 1 ? `סלטה כפולה! ${coins} מטבעות` : `סלטה! ${coins} מטבעות`);
  }

  // נפילה לבור: מאבדים כמה מטבעות וחוזרים לשביל. אחרי שתי נפילות באותו בור מדלגים עליו.
  fell() {
    const bike = this.bike;
    const gap = this.terrain.pieceAt(bike.x).kind === 'gap' ? this.terrain.pieceAt(bike.x) : this.terrain.pieceAt(bike.x - 30);
    const count = (this.falls.get(gap.x0) ?? 0) + 1;
    this.falls.set(gap.x0, count);
    const lost = Math.min(RIDE.pitCoins, this.coins);
    this.coins -= lost;
    this.streak = 0;
    Sound.fall();
    this.game.events.emit('ride-coins', this.coins);
    this.game.events.emit('ride-toast', 'אופס!');
    let x = gap.x0 - 130;
    if (count >= 2) {
      x = gap.x0 + gap.len + 50;
    } else {
      let p = this.terrain.pieceAt(x);
      while (p.kind === 'ramp' || p.kind === 'gap') {
        x = p.x0 - 70;
        p = this.terrain.pieceAt(x);
      }
    }
    this.time.delayedCall(480, () => {
      this.bike.respawn(Math.max(130, x));
      this.cameras.main.flash(180, 255, 255, 255);
    });
  }

  // קפיצה ארוכה במיוחד מזכה במטבעות
  bigAir() {
    this.coins += RIDE.bigAirCoins;
    Sound.bonus();
    this.sparks.confetti(this.bike.x, this.bike.y - 40, 14);
    this.game.events.emit('ride-coins', this.coins);
    this.game.events.emit('ride-toast', `קפיצה ענקית! ${RIDE.bigAirCoins} מטבעות`);
  }

  // אבק מהגלגל האחורי וקווי מהירות בזמן דחיפה
  ambient(dt) {
    const bike = this.bike;
    if (bike.grounded && bike.speed > 300 && Math.random() < dt * (bike.speed / 22)) {
      this.dust.dust(bike.x - 24, bike.y, 1, 0.6);
    }
    if (bike.boostT > 0 || bike.speed > RIDE.maxSpeed - 20) {
      if (Math.random() < dt * 26) {
        this.sparks.streak(bike.x - 30 + Math.random() * 120, bike.y - 12 - Math.random() * 90, 26 + Math.random() * 34);
      }
    }
  }

  updateCamera(dt) {
    const c = RIDE.cam;
    const bike = this.bike;
    const t = this.terrain;
    const k = clamp((bike.speed - RIDE.minSpeed) / (RIDE.boostMax - RIDE.minSpeed), 0, 1);
    const rate = dt > 0 ? 1 - Math.exp(-c.zoomRate * dt) : 1;
    this.zoom = lerp(this.zoom, lerp(c.zoomSlow, c.zoomFast, k), rate);
    this.bikeFrac = lerp(this.bikeFrac, lerp(c.bikeXSlow, c.bikeXFast, k), rate);

    const viewW = VIEW.width / this.zoom;
    const viewH = VIEW.height / this.zoom;
    const ahead = (t.heightAt(bike.x) + t.heightAt(bike.x + viewW * 0.25) + t.heightAt(bike.x + viewW * 0.5)) / 3;
    const follow = dt > 0 ? 1 - Math.exp(-c.followRate * dt) : 1;
    this.camGround = lerp(this.camGround, ahead, follow);
    const over = Math.max(0, this.camGround - c.airMargin - bike.y);
    this.camLift = lerp(this.camLift, over * c.airFollow, dt > 0 ? 1 - Math.exp(-6 * dt) : 1);

    const cx = bike.x + viewW * (0.5 - this.bikeFrac);
    const cy = this.camGround - this.camLift - viewH * (c.groundY - 0.5);
    const cam = this.cameras.main;
    cam.setZoom(VIEW.zoom * this.zoom);
    cam.centerOn(cx, cy);
    this.camX = cx;
    this.camDrop = this.camGround - this.startGround;

    const left = cx - viewW;
    const right = cx + viewW;
    for (const part of this.groundParts) part.g.setVisible(part.x1 > left && part.x0 < right);
    for (const p of this.pickups) if (!p.taken) p.g.setVisible(p.x > left && p.x < right);
  }

  paintPiece(p) {
    const g = this.add.graphics().setDepth(10);
    const bottom = 1100;
    const n = Math.ceil(p.len / SAMPLE);
    const quad = (x0, ya0, yb0, x1, ya1, yb1, color) => {
      g.fillStyle(color);
      g.fillTriangle(x0, ya0, x1, ya1, x1, yb1);
      g.fillTriangle(x0, ya0, x1, yb1, x0, yb0);
    };
    const yAt = (i) => p.y0 + p.fn(Math.min(1, (i * SAMPLE) / p.len));
    const xAt = (i) => p.x0 + Math.min(p.len, i * SAMPLE);
    if (p.kind === 'gap') {
      // בור: קירות כהים ותחתית עמוקה
      g.fillStyle(0x9a6534);
      g.fillRect(p.x0, p.y0, p.len + 0.5, bottom);
      g.fillStyle(0x7a4d27);
      g.fillRect(p.x0, p.y0 + 70, p.len + 0.5, bottom);
      g.fillStyle(0x5e3a1e);
      g.fillRect(p.x0, p.y0 + 170, p.len + 0.5, bottom);
      g.fillStyle(PAL.sandDeeper);
      g.fillRect(p.x0, p.y0, 5, bottom);
      g.fillRect(p.x0 + p.len - 5, p.y0, 5.5, bottom);
      return { g, x0: p.x0, x1: p.x0 + p.len };
    }
    const ramp = p.kind === 'ramp';
    const baseAt = (i) => (ramp ? p.y0 : yAt(i));
    for (let i = 0; i < n; i++) {
      const x0 = xAt(i);
      const x1 = xAt(i + 1) + 0.5;
      const y0 = baseAt(i);
      const y1 = baseAt(i + 1);
      quad(x0, y0, bottom + p.y0, x1, y1, bottom + p.y0, PAL.sand);
      const w0 = Math.sin(x0 * 0.012) * 14;
      const w1 = Math.sin(x1 * 0.012) * 14;
      quad(x0, y0 + 62 + w0, bottom + p.y0, x1, y1 + 62 + w1, bottom + p.y0, PAL.sandDeep);
      quad(x0, y0 + 150 - w0, bottom + p.y0, x1, y1 + 150 - w1, bottom + p.y0, PAL.sandDeeper);
      quad(x0, y0, y0 + 7, x1, y1, y1 + 7, PAL.sandTop);
    }
    if (ramp) {
      // הרמפה עצמה מעץ, מעל הקרקע הישרה
      for (let i = 0; i < n; i++) {
        quad(xAt(i), yAt(i), p.y0 + 2, xAt(i + 1), yAt(i + 1), p.y0 + 2, PAL.wood);
        quad(xAt(i), yAt(i), yAt(i) + 5, xAt(i + 1), yAt(i + 1), yAt(i + 1) + 5, PAL.woodLight);
      }
      g.fillStyle(PAL.woodLight);
      g.fillRect(p.x0 + p.len - 5, yAt(n), 5, p.y0 - yAt(n) + 2);
      g.fillStyle(0xffffff, 0.8);
      for (const t of [0.45, 0.7]) {
        const x = p.x0 + p.len * t;
        const y = p.y0 + p.fn(t) + 12;
        g.fillTriangle(x, y - 5, x + 9, y, x, y + 5);
      }
    }
    return { g, x0: p.x0, x1: p.x0 + p.len };
  }

  // קישוטים קטנים שלא משפיעים על הרכיבה
  paintDecor() {
    const rnd = new Phaser.Math.RandomDataGenerator([this.trackId]);
    const g = this.add.graphics().setDepth(11);
    const busy = this.terrain.items.map((i) => i.x);
    for (let x = 60; x < this.terrain.length + 900; x += rnd.between(70, 190)) {
      if (busy.some((b) => Math.abs(b - x) < 90)) continue;
      if (['ramp', 'gap'].includes(this.terrain.pieceAt(x).kind)) continue;
      const y = this.terrain.heightAt(x);
      const kind = rnd.between(0, 2);
      if (kind === 0) {
        g.fillStyle(0xc9a27a);
        g.fillEllipse(x, y + 1, rnd.between(9, 15), 7);
        g.fillStyle(0xe0bd95);
        g.fillEllipse(x - 1, y - 0.5, 6, 3);
      } else if (kind === 1) {
        g.lineStyle(1.6, 0xb9a04e, 1);
        for (let i = -2; i <= 2; i++) g.lineBetween(x, y + 1, x + i * 3, y - 7 - rnd.between(0, 4));
      } else {
        g.fillStyle(PAL.sandDeep, 0.8);
        g.fillEllipse(x, y + 20 + rnd.between(0, 20), rnd.between(14, 30), 4);
      }
    }
  }

  makeWind(x) {
    const y = this.terrain.heightAt(x);
    const g = this.add.graphics().setDepth(12);
    g.fillStyle(0x6ec3e6, 0.5);
    g.fillRoundedRect(x - 46, y - 3, 92, 8, 4);
    g.fillStyle(PAL.wind, 0.95);
    for (let i = -1; i <= 1; i++) {
      const ax = x + i * 26;
      g.fillTriangle(ax - 8, y - 26, ax + 6, y - 15, ax - 8, y - 4);
      g.fillStyle(0x6ec3e6, 0.9);
      g.fillTriangle(ax - 8, y - 20, ax - 1, y - 15, ax - 8, y - 10);
      g.fillStyle(PAL.wind, 0.95);
    }
    return { x, g, used: false };
  }

  paintFinish(x) {
    const y = this.terrain.heightAt(x);
    const back = this.add.graphics().setDepth(12);
    const front = this.add.graphics().setDepth(12);
    const h = 150;
    const postW = 7;
    back.fillStyle(PAL.wood);
    back.fillRoundedRect(x - 4, y - h, postW, h + 4, 3);
    front.fillStyle(PAL.woodLight);
    front.fillRoundedRect(x + 66, y - h, postW, h + 4, 3);
    // שלט משובץ
    const cell = 11;
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < 7; col++) {
        back.fillStyle((r + col) % 2 === 0 ? 0xffffff : 0x4a2f27);
        back.fillRect(x - 2 + col * cell, y - h - 4 + r * cell, cell, cell);
      }
    }
    back.fillStyle(PAL.flower);
    back.fillTriangle(x, y - h - 4, x + 14, y - h - 14, x, y - h - 24);
  }
}
