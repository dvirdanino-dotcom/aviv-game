import { PAL } from '../data/palette.js';

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const WHEEL_R = 13;
const REAR = { x: -22, y: -WHEEL_R };
const FRONT = { x: 22, y: -WHEEL_R };
const BB = { x: -1, y: -15 }; // ציר הדוושות
const SEAT = { x: -11, y: -37 };
const HEAD_TUBE = { x: 15, y: -36 };
const BAR = { x: 13, y: -46 };
const HIP = { x: -10, y: -40 };
const SHOULDER = { x: 0, y: -58 };

function kneeOf(hx, hy, fx, fy, l1, l2) {
  const dx = fx - hx;
  const dy = fy - hy;
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const a = Math.atan2(dy, dx);
  const c = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [hx + Math.cos(a - c) * l1, hy + Math.sin(a - c) * l1];
}

export class Bike {
  constructor(scene, terrain, cfg, startX) {
    this.scene = scene;
    this.terrain = terrain;
    this.cfg = cfg;
    this.x = startX;
    this.y = terrain.heightAt(startX);
    this.speed = cfg.baseSpeed;
    this.vy = 0;
    this.groundVy = 0;
    this.grounded = true;
    this.holding = false;
    this.holdT = 0;
    this.coyoteT = 0;
    this.bufferT = 0;
    this.boostT = 0;
    this.hitT = 0;
    this.safeT = 0;
    this.airTime = 0;
    this.finished = false;
    this.fallen = false;
    this.flipQueue = 0;
    this.flipLeft = 0;
    this.flipAngle = 0;
    this.flipsDone = 0;
    this.events = []; // אירועים לסצנה: jump, land, takeoff

    // מצב חזותי
    this.angle = 0;
    this.squash = 0;
    this.squashV = 0;
    this.wheelRot = 0;
    this.pedal = 0;
    this.wobbleT = 0;
    this.cheer = 0;
    this.clock = 0;

    this.shadow = scene.add.graphics().setDepth(25);
    this.root = scene.add.container(this.x, this.y).setDepth(30);
    this.g = scene.add.graphics();
    this.root.add(this.g);
  }

  press() {
    this.holding = true;
    const high = this.terrain.heightAt(this.x) - this.y > this.cfg.flipMinHeight || this.terrain.isGap(this.x);
    if (!this.grounded && this.coyoteT <= 0 && this.airTime > 0.1 && high && !this.finished) {
      // נגיעה באוויר: סלטה
      this.flipQueue = Math.min(this.flipQueue + 1, 2);
    } else {
      this.bufferT = this.cfg.jumpBuffer;
    }
  }

  respawn(x) {
    this.x = x;
    this.y = this.terrain.heightAt(x);
    this.vy = 0;
    this.groundVy = 0;
    this.grounded = true;
    this.fallen = false;
    this.speed = this.cfg.baseSpeed;
    this.safeT = this.cfg.safeTime;
    this.hitT = 0;
    this.boostT = 0;
    this.bufferT = 0;
    this.angle = 0;
    this.resetFlip();
  }

  resetFlip() {
    this.flipQueue = 0;
    this.flipLeft = 0;
    this.flipAngle = 0;
    this.flipsDone = 0;
  }

  release() {
    this.holding = false;
  }

  boost() {
    this.boostT = this.cfg.boostTime;
  }

  hit() {
    if (this.safeT > 0 || this.finished) return false;
    this.hitT = this.cfg.hitTime;
    this.safeT = this.cfg.safeTime;
    this.wobbleT = this.cfg.hitTime;
    this.boostT = 0;
    this.speed = this.cfg.hitSpeed;
    return true;
  }

  step(dt) {
    const c = this.cfg;
    const t = this.terrain;
    if (this.fallen) return;
    this.bufferT -= dt;
    this.coyoteT -= dt;
    this.boostT -= dt;
    this.hitT -= dt;
    this.safeT -= dt;

    if (this.finished) {
      this.speed = Math.max(0, this.speed - 420 * dt);
      this.bufferT = 0;
    }

    if (this.bufferT > 0 && (this.grounded || this.coyoteT > 0) && !this.finished) {
      const lift = this.grounded ? Math.min(0, this.groundVy) * c.slopeJumpBonus : 0;
      this.vy = -c.jumpSpeed + lift;
      this.grounded = false;
      this.holdT = c.jumpHoldMax;
      this.bufferT = 0;
      this.coyoteT = 0;
      this.airTime = 0;
      this.squashV = -7;
      this.events.push({ type: 'jump' });
    }

    if (this.grounded) {
      const s = clamp(t.slopeAt(this.x), -1, 1);
      const sin = s / Math.sqrt(1 + s * s);
      if (!this.finished) {
        let a = c.drive * (c.baseSpeed - this.speed) + c.slopeAccel * sin;
        if (this.boostT > 0) a += c.boostAccel;
        this.speed += a * dt;
        const max = this.boostT > 0 ? c.boostMax : c.maxSpeed;
        const min = this.hitT > 0 ? c.hitSpeed : c.minSpeed;
        if (this.speed > max) this.speed = Math.max(max, this.speed - (c.overDecel + a) * dt);
        if (this.speed < min) this.speed = Math.min(min, this.speed + 400 * dt);
      }
      const nx = this.x + this.speed * dt;
      const gy = t.groundAt(nx);
      const free = this.y + this.groundVy * dt + 0.5 * c.gravity * dt * dt;
      if (gy > free + 0.6) {
        // הקרקע נופלת מהר יותר מהאופניים: ממריאים
        this.grounded = false;
        this.vy = this.groundVy + c.gravity * dt;
        this.x = nx;
        this.y = free;
        this.coyoteT = c.coyote;
        this.holdT = 0;
        this.airTime = 0;
        this.events.push({ type: 'takeoff' });
      } else {
        this.groundVy = (gy - this.y) / dt;
        this.x = nx;
        this.y = gy;
      }
    } else {
      this.airTime += dt;
      if (!this.holding) this.holdT = 0;
      let g = c.gravity;
      if (this.vy < 0 && this.holding && this.holdT > 0) g *= c.holdGravityScale;
      else if (this.vy > 0) g *= c.fallGravityScale;
      this.holdT -= dt;
      this.vy += g * dt;
      const overGap = t.isGap(this.x);
      this.x += this.speed * dt;
      this.y += this.vy * dt;
      // סלטה
      if (this.flipLeft <= 0 && this.flipQueue > 0) {
        this.flipQueue -= 1;
        this.flipLeft = Math.PI * 2;
        this.events.push({ type: 'flipstart' });
      }
      if (this.flipLeft > 0) {
        const d = ((Math.PI * 2) / c.flipTime) * dt;
        this.flipAngle += d;
        this.flipLeft -= d;
        if (this.flipLeft <= 0) {
          this.flipAngle = 0;
          this.flipsDone += 1;
          this.events.push({ type: 'flip', count: this.flipsDone });
        }
      }
      const gy = t.groundAt(this.x);
      const pit = t.isGap(this.x) && this.y > t.heightAt(this.x) + c.pitDepth;
      const wall = this.y >= gy && overGap && this.y - gy > c.ledgeHelp;
      if (pit || wall) {
        this.fallen = true;
        this.resetFlip();
        this.events.push({ type: 'fell' });
        return;
      }
      if (this.y >= gy) {
        if (this.flipLeft > 0) {
          if (this.flipLeft < Math.PI * 2 * c.flipForgive) {
            this.flipsDone += 1;
            this.events.push({ type: 'flip', count: this.flipsDone });
          } else {
            this.events.push({ type: 'flipfail' });
          }
        }
        this.resetFlip();
        const slope = t.slopeAt(this.x);
        const impact = this.vy - slope * this.speed;
        this.y = gy;
        this.grounded = true;
        this.groundVy = slope * this.speed;
        if (this.airTime > 0.08) {
          this.squashV = clamp(impact / 90, 2, 9);
          if (slope > 0.08 && !this.finished) this.speed += c.landBonus;
          this.events.push({ type: 'land', impact, air: this.airTime });
        }
        this.vy = 0;
      }
    }

    // מצב חזותי
    this.clock += dt;
    this.wobbleT -= dt;
    const targetAngle = this.grounded
      ? Math.atan(clamp(t.slopeAt(this.x), -1.2, 1.2))
      : clamp(Math.atan2(this.vy, this.speed + 1) * 0.55, -0.5, 0.6);
    this.angle += (targetAngle - this.angle) * Math.min(1, dt * (this.grounded ? 16 : 7));
    this.squashV += (-this.squash * 260 - this.squashV * 18) * dt;
    this.squash += this.squashV * dt;
    this.wheelRot += (this.speed * dt) / WHEEL_R;
    if (this.grounded && !this.finished) this.pedal += dt * (4 + this.speed / 45);
    this.cheer += ((this.finished ? 1 : 0) - this.cheer) * Math.min(1, dt * 6);
  }

  draw() {
    const g = this.g;
    const wob = this.wobbleT > 0 ? Math.sin(this.clock * 34) * 0.16 * (this.wobbleT / this.cfg.hitTime) : 0;
    const flip = -this.flipAngle;
    this.root.setPosition(this.x - 30 * Math.sin(flip), this.y - 30 + 30 * Math.cos(flip));
    this.root.setRotation(this.angle + wob + flip);
    const sq = clamp(this.squash, -0.16, 0.28);
    g.setScale(1 + sq * 0.5, 1 - sq);
    g.setAlpha(this.safeT > 0 && this.hitT <= 0 && Math.sin(this.clock * 30) > 0 ? 0.55 : 1);
    g.clear();

    const footA = this.pedal;
    const f1 = [BB.x + Math.cos(footA) * 6.5, BB.y + Math.sin(footA) * 6.5];
    const f2 = [BB.x - Math.cos(footA) * 6.5, BB.y - Math.sin(footA) * 6.5];

    this.leg(g, f2, PAL.pantsDark);
    this.wheel(g, REAR);
    this.wheel(g, FRONT);

    // שלדה
    this.line(g, REAR.x, REAR.y, BB.x, BB.y, 3.4, PAL.bikeDark);
    this.line(g, REAR.x, REAR.y, SEAT.x + 1, SEAT.y + 6, 3, PAL.bikeDark);
    this.line(g, BB.x, BB.y, SEAT.x, SEAT.y, 3.8, PAL.bike);
    this.line(g, BB.x, BB.y, HEAD_TUBE.x, HEAD_TUBE.y + 5, 3.8, PAL.bike);
    this.line(g, SEAT.x + 1, SEAT.y + 6, HEAD_TUBE.x, HEAD_TUBE.y + 1, 3.8, PAL.bike);
    this.line(g, FRONT.x, FRONT.y, BAR.x, BAR.y, 3.2, PAL.bikeDark);
    this.line(g, BAR.x - 3, BAR.y, BAR.x + 4, BAR.y - 1, 3.4, PAL.wheel);
    g.fillStyle(PAL.wheel);
    g.fillRoundedRect(SEAT.x - 7, SEAT.y - 3, 13, 4.5, 2);
    // דוושות
    this.line(g, f1[0], f1[1], f2[0], f2[1], 2.2, PAL.wheel);
    g.fillStyle(PAL.rim);
    g.fillCircle(BB.x, BB.y, 2.6);

    this.leg(g, f1, PAL.pants);

    // גוף
    const lean = this.grounded ? 0 : clamp(this.vy / 900, -0.5, 0.5) * 3;
    const sh = { x: SHOULDER.x + lean, y: SHOULDER.y - this.cheer * 2 };
    this.line(g, HIP.x, HIP.y, sh.x, sh.y, 10.5, PAL.shirt);
    // יד
    const handX = BAR.x + this.cheer * -4;
    const handY = BAR.y - this.cheer * 30;
    const elbow = kneeOf(sh.x, sh.y + 1, handX, handY, 9.5, 9.5);
    this.line(g, sh.x, sh.y + 1, elbow[0], elbow[1], 4, PAL.shirt);
    this.line(g, elbow[0], elbow[1], handX, handY, 3.4, PAL.skin);

    // ראש, קוקו וקסדה
    const hx = sh.x + 4;
    const hy = sh.y - 12;
    const sway = Math.sin(this.clock * 9) * 2.2;
    const tailX = hx - 13 - this.speed * 0.022;
    const tailY = hy + 4 + clamp(-this.vy * 0.012, -9, 9) + sway;
    this.line(g, hx - 7, hy - 1, (hx - 7 + tailX) / 2, hy - 2 + sway * 0.4, 5.5, PAL.hair);
    this.line(g, (hx - 7 + tailX) / 2, hy - 2 + sway * 0.4, tailX, tailY, 4.2, PAL.hair);
    g.fillStyle(PAL.hair);
    g.fillCircle(hx - 1.5, hy + 0.5, 9.2);
    g.fillStyle(PAL.skin);
    g.fillCircle(hx + 0.8, hy + 1.2, 8.2);
    // עין וחיוך
    g.fillStyle(PAL.outline);
    g.fillCircle(hx + 4.6, hy + 0.6, 1.25);
    g.lineStyle(1.3, PAL.outline, 1);
    g.beginPath();
    g.arc(hx + 3.6, hy + 3.4, 2.6, 0.15, 1.9, false);
    g.strokePath();
    g.fillStyle(0xff9a8b, 0.7);
    g.fillCircle(hx + 1.2, hy + 4, 1.7);
    // קסדה
    g.fillStyle(PAL.helmet);
    g.slice(hx, hy - 0.8, 9.9, Math.PI * 1.02, Math.PI * 2.04, false);
    g.fillPath();
    g.fillStyle(PAL.helmetStripe);
    g.fillRoundedRect(hx - 5.5, hy - 8.6, 9, 2.4, 1.2);
    g.fillStyle(PAL.helmet);
    g.fillRoundedRect(hx + 5, hy - 2.6, 6.5, 2.6, 1.3);

    // צל
    const gy = this.terrain.heightAt(this.x);
    const high = clamp((gy - this.y) / 160, 0, 1);
    this.shadow.clear();
    this.shadow.fillStyle(0x7a4a1e, this.terrain.isGap(this.x) ? 0 : 0.22 * (1 - high * 0.7));
    this.shadow.fillEllipse(this.x, gy + 2, 58 * (1 - high * 0.45), 8 * (1 - high * 0.4));
  }

  leg(g, foot, color) {
    const knee = kneeOf(HIP.x, HIP.y, foot[0], foot[1] - 2, 15.5, 15.5);
    this.line(g, HIP.x, HIP.y, knee[0], knee[1], 6, color);
    this.line(g, knee[0], knee[1], foot[0], foot[1] - 2, 5, color);
    g.fillStyle(PAL.shoe);
    g.fillRoundedRect(foot[0] - 3.5, foot[1] - 3.4, 9, 4.2, 2);
  }

  wheel(g, c) {
    g.fillStyle(PAL.wheel);
    g.fillCircle(c.x, c.y, WHEEL_R);
    g.fillStyle(PAL.rim);
    g.fillCircle(c.x, c.y, WHEEL_R - 3.4);
    g.lineStyle(1.3, 0xb9b0a6, 1);
    for (let i = 0; i < 4; i++) {
      const a = this.wheelRot + (i * Math.PI) / 4;
      const dx = Math.cos(a) * (WHEEL_R - 3.6);
      const dy = Math.sin(a) * (WHEEL_R - 3.6);
      g.lineBetween(c.x - dx, c.y - dy, c.x + dx, c.y + dy);
    }
    g.fillStyle(PAL.bikeDark);
    g.fillCircle(c.x, c.y, 2.4);
  }

  // קו עבה עם קצוות עגולים
  line(g, x1, y1, x2, y2, w, color) {
    g.lineStyle(w, color, 1);
    g.lineBetween(x1, y1, x2, y2);
    g.fillStyle(color);
    g.fillCircle(x1, y1, w / 2);
    g.fillCircle(x2, y2, w / 2);
  }
}
