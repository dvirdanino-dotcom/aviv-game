import * as Phaser from 'phaser';
import { VIEW, fitCamera } from '../view.js';
import { TRACKS, TRACK_ORDER } from '../data/tracks/index.js';
import { STICKERS } from '../data/stickers.js';
import { Progress } from '../systems/Progress.js';
import { Sound } from '../systems/Sound.js';
import { paintSticker } from '../ui/StickerArt.js';
import { paintPhoto } from '../ui/PhotoArt.js';
import { addText, heb, Flow } from '../ui/kit.js';

const BROWN = 0x4a2f27;

// יומן המסע: עמוד מדבקות ועמוד תמונות. מדפדפים בהחלקה או בחיצים.
export class JournalScene extends Phaser.Scene {
  constructor() {
    super('Journal');
  }

  create() {
    fitCamera(this.cameras.main);
    const W = VIEW.width;
    const H = VIEW.height;
    this.page = 0;
    this.pageCount = 2;
    this.zoomed = null;

    const paper = this.add.graphics();
    paper.fillStyle(0xfff6e3);
    paper.fillRect(0, 0, W, H);
    paper.fillStyle(0xff6f61);
    paper.fillRect(0, 0, W, 104);
    paper.fillStyle(0xe2574c);
    paper.fillRect(0, 100, W, 6);
    // קווי מחברת
    paper.lineStyle(1, 0xe9dcc2, 1);
    for (let y = 150; y < H - 60; y += 34) paper.lineBetween(24, y, W - 24, y);

    addText(this, W / 2, 56, 'יומן המסע', 32, '800', '#ffffff');

    // חזרה למפה
    const back = this.add.graphics();
    back.fillStyle(0xffffff, 0.95);
    back.fillCircle(40, 56, 22);
    back.fillStyle(BROWN);
    back.fillTriangle(30, 56, 43, 46, 43, 66);
    back.fillRect(42, 52.5, 9, 7);
    this.add
      .zone(40, 56, 60, 60)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => {
        Sound.tap();
        Flow.toMap(this);
      });

    // העמודים: בספר עברי העמוד הבא נמצא משמאל
    this.pages = this.add.container(0, 0);
    this.pages.add(this.stickerPage(0));
    this.pages.add(this.photoPage(-W));

    // נקודות וחיצים
    this.dots = this.add.graphics();
    this.arrows = this.add.graphics();
    this.drawNav();
    this.add
      .zone(44, H - 44, 80, 70)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.turn(1));
    this.add
      .zone(W - 44, H - 44, 80, 70)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.turn(-1));

    // החלקה
    this.input.on('pointerdown', (p) => {
      this.swipeX = p.x;
    });
    this.input.on('pointerup', (p) => {
      if (this.zoomed) return;
      const dx = (p.x - (this.swipeX ?? p.x)) / VIEW.zoom;
      if (dx > 50) this.turn(1);
      else if (dx < -50) this.turn(-1);
    });

    this.overlay = this.add.container(0, 0).setVisible(false).setDepth(10);
  }

  stickerPage(x) {
    const W = VIEW.width;
    const box = this.add.container(x, 0);
    const g = this.add.graphics();
    box.add(g);
    let found = 0;
    TRACK_ORDER.forEach((id, i) => {
      const stickerId = TRACKS[id].sticker;
      if (!stickerId) return;
      const has = Progress.track(id).sticker;
      if (has) found += 1;
      const col = i % 3;
      const row = Math.floor(i / 3);
      // מימין לשמאל
      const cx = W - 76 - col * 119;
      const cy = 232 + row * 150;
      paintSticker(g, stickerId, cx, cy, 1.45, !has);
      if (has) {
        box.add(addText(this, cx, cy + 58, STICKERS[stickerId].name, 16, '800'));
        const zone = this.add.zone(cx, cy, 100, 110).setInteractive({ useHandCursor: true });
        zone.on('pointerup', (p) => {
          if (Math.abs(p.x - (this.swipeX ?? p.x)) / VIEW.zoom < 12) this.showSticker(stickerId);
        });
        box.add(zone);
      } else {
        box.add(addText(this, cx, cy, '?', 36, '800', '#c9b79d'));
      }
    });
    box.add(addText(this, W / 2, 138, `מדבקות המדבר: ${found} מתוך ${TRACK_ORDER.length}`, 20, '800'));
    return box;
  }

  photoPage(x) {
    const W = VIEW.width;
    const box = this.add.container(x, 0);
    const g = this.add.graphics();
    box.add(g);
    let found = 0;
    TRACK_ORDER.forEach((id, i) => {
      const photo = TRACKS[id].photo;
      if (!photo) return;
      const has = Progress.track(id).photo;
      if (has) found += 1;
      const col = i % 2;
      const row = Math.floor(i / 2);
      const pw = 158;
      const ph = 122;
      const px = W - 24 - pw - col * (pw + 26);
      const py = 166 + row * (ph + 18);
      paintPhoto(g, px, py, pw, ph, photo, !has);
      box.add(addText(this, px + pw / 2, py + ph - 13, has ? photo.title : 'עוד לא צולם', 14, '700', has ? '#4a2f27' : '#b9a48f'));
    });
    box.add(addText(this, W / 2, 138, `תמונות מהדרך: ${found} מתוך ${TRACK_ORDER.length}`, 20, '800'));
    return box;
  }

  drawNav() {
    const W = VIEW.width;
    const H = VIEW.height;
    const d = this.dots;
    d.clear();
    for (let i = 0; i < this.pageCount; i++) {
      d.fillStyle(i === this.page ? 0xff6f61 : 0xd9c8ab);
      // העמוד הראשון מימין
      d.fillCircle(W / 2 + (this.pageCount - 1) * 10 - i * 20, H - 44, i === this.page ? 6 : 4.5);
    }
    const a = this.arrows;
    a.clear();
    if (this.page < this.pageCount - 1) {
      a.fillStyle(0x25b8ac);
      a.fillCircle(44, H - 44, 22);
      a.fillStyle(0xffffff);
      a.fillTriangle(35, H - 44, 50, H - 54, 50, H - 34);
    }
    if (this.page > 0) {
      a.fillStyle(0x25b8ac);
      a.fillCircle(W - 44, H - 44, 22);
      a.fillStyle(0xffffff);
      a.fillTriangle(W - 35, H - 44, W - 50, H - 54, W - 50, H - 34);
    }
  }

  turn(step) {
    if (this.zoomed) return;
    const next = Phaser.Math.Clamp(this.page + step, 0, this.pageCount - 1);
    if (next === this.page) return;
    this.page = next;
    Sound.page();
    this.tweens.add({ targets: this.pages, x: this.page * VIEW.width, duration: 280, ease: 'Cubic.Out' });
    this.drawNav();
  }

  showSticker(id) {
    const W = VIEW.width;
    const H = VIEW.height;
    const info = STICKERS[id];
    Sound.tap();
    const o = this.overlay;
    o.removeAll(true);
    const g = this.add.graphics();
    g.fillStyle(BROWN, 0.55);
    g.fillRect(0, 0, W, H);
    g.fillStyle(0xffffff);
    g.fillRoundedRect(W / 2 - 150, H / 2 - 190, 300, 380, 30);
    paintSticker(g, id, W / 2, H / 2 - 70, 3.1);
    const name = addText(this, W / 2, H / 2 + 62, info.name, 30, '800', '#ff6f61');
    const fact = addText(this, W / 2, H / 2 + 118, info.fact, 19, '700');
    fact.setWordWrapWidth(250);
    fact.setText(heb(info.fact));
    const zone = this.add.zone(W / 2, H / 2, W, H).setInteractive();
    zone.on('pointerup', () => {
      o.setVisible(false);
      o.removeAll(true);
      this.time.delayedCall(50, () => {
        this.zoomed = null;
      });
    });
    o.add([g, name, fact, zone]);
    o.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: o, alpha: 1, duration: 180 });
    this.zoomed = id;
  }
}
