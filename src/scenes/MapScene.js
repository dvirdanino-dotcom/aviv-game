import * as Phaser from 'phaser';
import { VIEW, fitCamera } from '../view.js';
import { TRACKS, TRACK_ORDER } from '../data/tracks/index.js';
import { Progress } from '../systems/Progress.js';
import { Sound } from '../systems/Sound.js';
import { paintStar } from '../entities/Pickup.js';
import { paintSticker } from '../ui/StickerArt.js';
import { addText, Flow } from '../ui/kit.js';

const BROWN = 0x4a2f27;

// מפת המסלולים: שביל מתפתל עם תחנה לכל מסלול.
export class MapScene extends Phaser.Scene {
  constructor() {
    super('Map');
  }

  create() {
    fitCamera(this.cameras.main);
    const W = VIEW.width;
    const H = VIEW.height;

    // חול מעל הרקע הנע, כדי שהשביל ייקרא היטב
    const back = this.add.graphics();
    back.fillStyle(0xfbe0a0, 0.94);
    back.fillRect(0, 120, W, H);
    back.fillStyle(0xf5d28a, 0.9);
    back.fillEllipse(W * 0.2, H * 0.42, W * 1.1, 150);
    back.fillEllipse(W * 0.85, H * 0.72, W * 1.2, 170);
    back.fillStyle(0xfbe0a0);
    back.fillEllipse(W * 0.5, 122, W * 1.5, 60);

    // כותרת, מטבעות, יומן והשתקה
    addText(this, W / 2, 50, 'המדבר', 32, '800').setStroke('#ffffff', 6);
    const pill = this.add.graphics();
    pill.fillStyle(0xffffff, 0.92);
    pill.fillRoundedRect(W - 112, 33, 92, 34, 17);
    pill.fillStyle(0xd98e1a);
    pill.fillCircle(W - 37, 51, 10);
    pill.fillStyle(0xffc933);
    pill.fillCircle(W - 37, 50, 10);
    pill.fillStyle(0xffe58a);
    pill.fillCircle(W - 37, 50, 6.5);
    addText(this, W - 76, 50, String(Progress.wallet()), 20, '800');

    const book = this.add.graphics();
    book.fillStyle(0xffffff, 0.92);
    book.fillCircle(40, 50, 24);
    book.fillStyle(0xff6f61);
    book.fillRoundedRect(26, 38, 28, 25, 4);
    book.fillStyle(0xffffff);
    book.fillRoundedRect(29, 40, 10.5, 20, 2);
    book.fillRoundedRect(40.5, 40, 10.5, 20, 2);
    book.fillStyle(0xffd447);
    book.fillCircle(46, 48, 3);
    this.add
      .zone(40, 50, 56, 56)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => {
        Sound.unlock();
        Sound.page();
        Flow.toJournal(this);
      });
    addText(this, 40, 86, 'היומן', 15, '800').setStroke('#ffffff', 4);

    // תחנות
    const n = TRACK_ORDER.length;
    const top = 190;
    const bottom = H - 110;
    const nodes = TRACK_ORDER.map((id, i) => ({
      id,
      x: W / 2 + Math.sin(i * 1.35 + 0.4) * 108,
      y: bottom - ((bottom - top) * i) / Math.max(1, n - 1),
    }));

    const path = this.add.graphics();
    for (let i = 0; i < n - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const open = Progress.isUnlocked(b.id);
      for (let k = 1; k < 9; k++) {
        const t = k / 9;
        const bend = Math.sin(t * Math.PI) * (i % 2 === 0 ? 14 : -14);
        path.fillStyle(open ? 0xffffff : BROWN, open ? 0.95 : 0.18);
        path.fillCircle(a.x + (b.x - a.x) * t + bend, a.y + (b.y - a.y) * t, 4.5);
      }
    }

    let current = null;
    nodes.forEach((node, i) => {
      const track = TRACKS[node.id];
      const state = Progress.track(node.id);
      const open = Progress.isUnlocked(node.id);
      if (open && !state.done && !current) current = node;
      const r = track.challenge ? 36 : 31;
      const box = this.add.container(node.x, node.y);
      const g = this.add.graphics();
      const color = !open ? 0xcbb89a : track.challenge ? 0xff6f61 : 0x25b8ac;
      const dark = !open ? 0xb09c7e : track.challenge ? 0xe2574c : 0x178f86;
      g.fillStyle(BROWN, 0.16);
      g.fillEllipse(0, r + 4, r * 1.9, 12);
      g.fillStyle(dark);
      g.fillCircle(0, 4, r);
      g.fillStyle(color);
      g.fillCircle(0, 0, r);
      g.fillStyle(0xffffff, 0.22);
      g.fillEllipse(-r * 0.25, -r * 0.45, r * 0.9, r * 0.45);
      box.add(g);
      if (!open) {
        g.fillStyle(0xffffff, 0.9);
        g.fillRoundedRect(-10, -3, 20, 16, 4);
        g.lineStyle(4, 0xffffff, 0.9);
        g.beginPath();
        g.arc(0, -4, 7, Math.PI, Math.PI * 2, false);
        g.strokePath();
      } else if (track.challenge) {
        paintStar(g, 0, 0, 19, 9, 0xffffff);
      } else {
        box.add(addText(this, 0, -1, String(i + 1), 30, '800', '#ffffff'));
      }
      // כוכבים שהושגו
      if (open) {
        const sg = this.add.graphics();
        for (let k = 0; k < 3; k++) {
          const sx = (k - 1) * 19;
          if (k < state.stars) {
            paintStar(sg, sx, r + 20, 9, 4.2, 0xe59a1f);
            paintStar(sg, sx, r + 19, 9, 4.2, 0xffd447);
          } else {
            paintStar(sg, sx, r + 19, 9, 4.2, BROWN, 0.2);
          }
        }
        box.add(sg);
        if (state.sticker) {
          const st = this.add.graphics();
          paintSticker(st, track.sticker, r - 2, -r + 4, 0.42);
          box.add(st);
        }
      }
      const side = node.x > W / 2 ? -1 : 1;
      const name = addText(this, side * (r + 14), -4, track.name, 17, '800', open ? '#4a2f27' : '#a8947a');
      name.setOrigin(side > 0 ? 0 : 1, 0.5);
      box.add(name);

      const zone = this.add.zone(0, 6, r * 2 + 16, r * 2 + 34).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => {
        Sound.unlock();
        if (!open) {
          Sound.hit();
          this.tweens.add({ targets: box, x: node.x + 6, duration: 50, yoyo: true, repeat: 3 });
          this.say('קודם מסיימים את המסלול הקודם');
          return;
        }
        Sound.tap();
        Flow.toRide(this, node.id);
      });
      box.add(zone);
      node.box = box;
    });

    if (current) {
      this.tweens.add({ targets: current.box, scale: 1.1, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }

    this.note = addText(this, W / 2, H - 40, '', 18, '800', '#ffffff').setAlpha(0);
    this.note.setStroke('#ff6f61', 6);
  }

  say(msg) {
    this.tweens.killTweensOf(this.note);
    this.note.setText(`\u200f${msg}\u200f`).setAlpha(1);
    this.tweens.add({ targets: this.note, alpha: 0, duration: 400, delay: 1400 });
  }
}
