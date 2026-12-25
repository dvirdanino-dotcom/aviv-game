import * as Phaser from 'phaser';
import { VIEW, fitCamera } from '../view.js';
import { paintStar } from '../entities/Pickup.js';
import { Sound } from '../systems/Sound.js';

const FONT = 'Assistant, sans-serif';
const BROWN = 0x4a2f27;

// שכבה עליונה: התקדמות, מטבעות, כוכבים, השתקה, רמז ראשון ומסך סיום.
export class RideHudScene extends Phaser.Scene {
  constructor() {
    super('RideHud');
  }

  create() {
    fitCamera(this.cameras.main);
    this.hintLeaving = false;
    this.starCount = 0;
    const W = VIEW.width;
    const H = VIEW.height;

    this.barX = 74;
    this.barW = W - 118;
    this.barY = 46;
    this.bar = this.add.graphics();
    this.drawBar(0);

    // כפתור השתקה
    this.muteIcon = this.add.graphics();
    this.drawMute();
    this.add
      .zone(34, 46, 60, 60)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        Sound.unlock();
        Sound.toggle();
        this.drawMute();
      });

    // מטבעות וכוכבים
    this.coinBox = this.add.container(W - 22, 88);
    const pill = this.add.graphics();
    pill.fillStyle(0xffffff, 0.88);
    pill.fillRoundedRect(-92, -17, 92, 34, 17);
    pill.fillStyle(0xd98e1a);
    pill.fillCircle(-17, 1, 10);
    pill.fillStyle(0xffc933);
    pill.fillCircle(-17, 0, 10);
    pill.fillStyle(0xffe58a);
    pill.fillCircle(-17, 0, 6.5);
    this.coinText = this.text(-56, 0, '0', 22, '800', '#4a2f27');
    this.coinBox.add([pill, this.coinText]);

    this.starIcons = this.add.graphics();
    this.drawStars(this.starIcons, 30, 88, 13, 0, 0x4a2f27, 0.25);

    this.toast = this.text(W / 2, H * 0.3, '', 30, '800', '#ffffff').setAlpha(0);
    this.toast.setStroke('#ff6f61', 8);

    this.hint = this.add.container(W / 2, H - 120);
    const plate = this.add.graphics();
    plate.fillStyle(0xffffff, 0.9);
    plate.fillRoundedRect(-150, -34, 300, 68, 22);
    const line1 = this.text(0, -12, 'נוגעים במסך כדי לקפוץ', 22, '800', '#4a2f27');
    const line2 = this.text(0, 14, 'נגיעה ארוכה: קפיצה גבוהה', 17, '700', '#8a5a44');
    this.hint.add([plate, line1, line2]);
    this.tweens.add({ targets: this.hint, y: H - 128, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    this.panel = this.add.container(W / 2, H * 0.34).setVisible(false);

    const ev = this.game.events;
    const handlers = {
      'ride-progress': (p) => this.drawBar(p),
      'ride-jump': () => this.hideHint(),
      'ride-coins': (n) => this.setCoins(n),
      'ride-star': (n) => this.setStars(n),
      'ride-toast': (msg) => this.showToast(msg),
      'ride-finished': (result) => this.showPanel(result),
    };
    for (const [name, fn] of Object.entries(handlers)) ev.on(name, fn);
    this.events.once('shutdown', () => {
      for (const [name, fn] of Object.entries(handlers)) ev.off(name, fn);
    });
  }

  text(x, y, str, size, weight, color) {
    return this.add
      .text(x, y, `\u200f${str}\u200f`, {
        fontFamily: FONT,
        fontSize: `${size}px`,
        fontStyle: weight,
        color,
        resolution: VIEW.zoom,
        padding: { x: 6, y: 6 },
      })
      .setOrigin(0.5);
  }

  drawStars(g, x, y, size, filled, emptyColor, emptyAlpha) {
    g.clear();
    for (let i = 0; i < 3; i++) {
      const sx = x + i * size * 2.3;
      if (i < filled) {
        paintStar(g, sx, y + 1.5, size, size * 0.47, 0xe59a1f);
        paintStar(g, sx, y, size, size * 0.47, 0xffd447);
      } else {
        paintStar(g, sx, y, size, size * 0.47, emptyColor, emptyAlpha);
      }
    }
  }

  drawMute() {
    const g = this.muteIcon;
    const x = 34;
    const y = 46;
    g.clear();
    g.fillStyle(0xffffff, 0.88);
    g.fillCircle(x, y, 19);
    g.fillStyle(BROWN);
    g.fillRect(x - 9, y - 4, 6, 8);
    g.fillTriangle(x - 4, y - 4, x + 3, y - 10, x + 3, y + 10);
    g.fillTriangle(x - 4, y - 4, x + 3, y + 10, x - 4, y + 4);
    if (Sound.muted) {
      g.lineStyle(3, 0xff6f61, 1);
      g.lineBetween(x - 11, y - 11, x + 11, y + 11);
    } else {
      g.lineStyle(2.4, BROWN, 1);
      g.beginPath();
      g.arc(x + 3, y, 7, -0.8, 0.8, false);
      g.strokePath();
    }
  }

  drawBar(p) {
    const g = this.bar;
    const t = Phaser.Math.Clamp(p, 0, 1);
    g.clear();
    g.fillStyle(BROWN, 0.22);
    g.fillRoundedRect(this.barX, this.barY - 4, this.barW, 8, 4);
    g.fillStyle(0xffffff, 0.95);
    g.fillRoundedRect(this.barX, this.barY - 4, Math.max(8, this.barW * t), 8, 4);
    const fx = this.barX + this.barW;
    g.fillStyle(BROWN);
    g.fillRect(fx, this.barY - 18, 2.5, 22);
    g.fillStyle(0xff6f61);
    g.fillTriangle(fx + 2.5, this.barY - 18, fx + 16, this.barY - 13, fx + 2.5, this.barY - 8);
    const mx = this.barX + this.barW * t;
    g.fillStyle(0x178f86);
    g.fillCircle(mx, this.barY, 9);
    g.fillStyle(0xffffff);
    g.fillCircle(mx, this.barY, 4);
  }

  setCoins(n) {
    this.coinText.setText(`\u200f${n}\u200f`);
    this.coinBox.setScale(1.18);
    this.tweens.add({ targets: this.coinBox, scale: 1, duration: 160, ease: 'Quad.Out' });
  }

  setStars(n) {
    this.starCount = n;
    this.drawStars(this.starIcons, 30, 88, 13, n, 0x4a2f27, 0.25);
    this.showToast('כוכב!');
  }

  showToast(msg) {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(`\u200f${msg}\u200f`).setAlpha(1).setScale(0.5).setY(VIEW.height * 0.3);
    this.tweens.add({ targets: this.toast, scale: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: this.toast, alpha: 0, y: VIEW.height * 0.26, duration: 400, delay: 900 });
  }

  hideHint() {
    if (!this.hint.visible || this.hintLeaving) return;
    this.hintLeaving = true;
    this.tweens.add({ targets: this.hint, alpha: 0, duration: 400, delay: 500, onComplete: () => this.hint.setVisible(false) });
  }

  showPanel(result) {
    this.hint.setVisible(false);
    const p = this.panel;
    p.removeAll(true);
    const card = this.add.graphics();
    card.fillStyle(BROWN, 0.18);
    const tall = result.nextId ? 364 : 300;
    card.fillRoundedRect(-146, -142, 300, tall, 30);
    card.fillStyle(0xffffff, 0.97);
    card.fillRoundedRect(-150, -150, 300, tall, 30);
    const title = this.text(0, -108, 'כל הכבוד!', 38, '800', '#ff6f61');
    const stars = this.add.graphics();
    this.drawStars(stars, -52, -52, 22, result.stars, 0x4a2f27, 0.15);
    const coins = this.text(0, 2, `אספת ${result.coins} מטבעות`, 22, '800', '#4a2f27');
    const bestLine = result.record ? 'שיא חדש!' : `השיא שלך: ${result.best}`;
    const best = this.text(0, 32, bestLine, 17, '700', result.record ? '#178f86' : '#8a5a44');
    const btn = this.add.graphics();
    btn.fillStyle(0x178f86);
    btn.fillRoundedRect(-110, 70, 220, 56, 28);
    btn.fillStyle(0x25b8ac);
    btn.fillRoundedRect(-110, 66, 220, 56, 28);
    const btnText = this.text(0, 94, 'לרכוב שוב', 24, '800', '#ffffff');
    const zone = this.add.zone(0, 96, 240, 60).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.restart());
    p.add([card, title, stars, coins, best, btn, btnText, zone]);
    if (result.nextId) {
      const btn2 = this.add.graphics();
      btn2.fillStyle(0xe2574c);
      btn2.fillRoundedRect(-110, 138, 220, 56, 28);
      btn2.fillStyle(0xff6f61);
      btn2.fillRoundedRect(-110, 134, 220, 56, 28);
      const label = result.isLast ? 'למסלול הראשון' : 'למסלול הבא';
      const btn2Text = this.text(0, 162, label, 24, '800', '#ffffff');
      const zone2 = this.add.zone(0, 164, 240, 60).setInteractive({ useHandCursor: true });
      zone2.on('pointerup', () => this.restart(result.nextId));
      p.add([btn2, btn2Text, zone2]);
    }
    p.setVisible(true).setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: p, scale: 1, alpha: 1, duration: 420, delay: 700, ease: 'Back.Out' });
  }

  restart(trackId) {
    if (!this.panel.visible || this.panel.alpha < 1) return;
    this.scene.get('Ride').scene.restart(trackId ? { trackId } : undefined);
    this.scene.restart();
  }
}
