import * as Phaser from 'phaser';
import { VIEW, fitCamera } from '../view.js';
import { paintStar } from '../entities/Pickup.js';
import { paintSticker } from '../ui/StickerArt.js';
import { paintPhoto } from '../ui/PhotoArt.js';
import { addText, addButton, heb, Flow } from '../ui/kit.js';
import { Sound } from '../systems/Sound.js';

const BROWN = 0x4a2f27;

// שכבה עליונה: התקדמות, מטבעות, כוכבים, בית, השתקה, רמז ראשון ומסך סיום.
export class RideHudScene extends Phaser.Scene {
  constructor() {
    super('RideHud');
  }

  create() {
    fitCamera(this.cameras.main);
    this.hintLeaving = false;
    const W = VIEW.width;
    const H = VIEW.height;

    this.barX = 116;
    this.barW = W - 160;
    this.barY = 46;
    this.bar = this.add.graphics();
    this.drawBar(0);

    // כפתור חזרה למפה
    const home = this.add.graphics();
    home.fillStyle(0xffffff, 0.88);
    home.fillCircle(34, 46, 19);
    home.fillStyle(BROWN);
    home.fillTriangle(22, 46, 34, 34, 46, 46);
    home.fillRect(26, 45, 16, 11);
    home.fillStyle(0xffffff);
    home.fillRect(31.5, 49, 5, 7);
    this.add
      .zone(34, 46, 44, 52)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => {
        Sound.tap();
        Flow.toMap(this);
      });

    // כפתור השתקה
    this.muteIcon = this.add.graphics();
    this.drawMute();
    this.add
      .zone(80, 46, 44, 52)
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
    this.coinText = addText(this, -56, 0, '0', 22, '800');
    this.coinBox.add([pill, this.coinText]);

    this.starIcons = this.add.graphics();
    this.drawStars(this.starIcons, 30, 88, 13, 0, BROWN, 0.25);

    this.toast = addText(this, W / 2, H * 0.3, '', 28, '800', '#ffffff').setAlpha(0);
    this.toast.setStroke('#ff6f61', 8);

    this.hint = this.add.container(W / 2, H - 120);
    const plate = this.add.graphics();
    plate.fillStyle(0xffffff, 0.9);
    plate.fillRoundedRect(-150, -34, 300, 68, 22);
    this.hint.add([
      plate,
      addText(this, 0, -12, 'נוגעים במסך כדי לקפוץ', 22, '800'),
      addText(this, 0, 14, 'נגיעה ארוכה: קפיצה גבוהה', 17, '700', '#8a5a44'),
    ]);
    this.tweens.add({ targets: this.hint, y: H - 128, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    this.panel = this.add.container(W / 2, H * 0.36).setVisible(false);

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
    const x = 80;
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
    this.coinText.setText(heb(String(n)));
    this.coinBox.setScale(1.18);
    this.tweens.add({ targets: this.coinBox, scale: 1, duration: 160, ease: 'Quad.Out' });
  }

  setStars(n) {
    this.drawStars(this.starIcons, 30, 88, 13, n, BROWN, 0.25);
    this.showToast('כוכב!');
  }

  showToast(msg) {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(heb(msg)).setAlpha(1).setScale(0.5).setY(VIEW.height * 0.3);
    this.tweens.add({ targets: this.toast, scale: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: this.toast, alpha: 0, y: VIEW.height * 0.26, duration: 400, delay: 1100 });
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
    const tall = result.nextId ? 452 : 388;
    const card = this.add.graphics();
    card.fillStyle(BROWN, 0.18);
    card.fillRoundedRect(-146, -142, 300, tall, 30);
    card.fillStyle(0xffffff, 0.97);
    card.fillRoundedRect(-150, -150, 300, tall, 30);
    const stars = this.add.graphics();
    this.drawStars(stars, -52, -58, 22, result.stars, BROWN, 0.15);
    const bestLine = result.record ? 'שיא חדש!' : `השיא שלך: ${result.best}`;

    // מה נכנס ליומן במסלול הזה
    const finds = this.add.graphics();
    finds.fillStyle(0xfff6e3);
    finds.fillRoundedRect(-126, 46, 252, 84, 18);
    paintSticker(finds, result.stickerId, -62, 88, 0.95, !result.hasSticker);
    paintPhoto(finds, 20, 56, 86, 64, result.photo, !result.hasPhoto);
    const items = [
      card,
      addText(this, 0, -112, 'כל הכבוד!', 36, '800', '#ff6f61'),
      stars,
      addText(this, 0, -8, `אספת ${result.coins} מטבעות`, 22, '800'),
      addText(this, 0, 20, bestLine, 16, '700', result.record ? '#178f86' : '#8a5a44'),
      finds,
    ];
    if (!result.hasSticker) items.push(addText(this, -62, 88, '?', 26, '800', '#b9a48f'));

    let y = 170;
    if (result.nextId) {
      items.push(addButton(this, 0, y, 232, 54, 'למסלול הבא', 0xff6f61, 0xe2574c, () => this.go(() => Flow.toRide(this, result.nextId))));
      y += 66;
    }
    items.push(addButton(this, -62, y, 112, 50, 'שוב', 0x25b8ac, 0x178f86, () => this.go(() => Flow.toRide(this)), 21));
    items.push(addButton(this, 62, y, 112, 50, 'למפה', 0x25b8ac, 0x178f86, () => this.go(() => Flow.toMap(this)), 21));
    p.add(items);
    p.setVisible(true).setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: p, scale: 1, alpha: 1, duration: 420, delay: 700, ease: 'Back.Out' });
  }

  go(action) {
    if (!this.panel.visible || this.panel.alpha < 1) return;
    Sound.tap();
    action();
  }
}
