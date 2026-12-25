import { VIEW } from '../view.js';

const FONT = 'Assistant, sans-serif';

// עברית בקנבס: עוטפים בסימני כיוון כדי שסימני פיסוק יישבו בצד הנכון
export const heb = (str) => `\u200f${str}\u200f`;

export function addText(scene, x, y, str, size, weight = '700', color = '#4a2f27') {
  return scene.add
    .text(x, y, heb(str), {
      fontFamily: FONT,
      fontSize: `${size}px`,
      fontStyle: weight,
      color,
      resolution: VIEW.zoom,
      padding: { x: 6, y: 6 },
      align: 'center',
    })
    .setOrigin(0.5);
}

// כפתור מעוגל עם "עובי" תחתון. מחזיר מכל (container) שאפשר להוסיף ללוחות.
export function addButton(scene, x, y, w, h, label, color, dark, onTap, size = 24) {
  const box = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(dark);
  g.fillRoundedRect(-w / 2, -h / 2 + 4, w, h, h / 2);
  g.fillStyle(color);
  g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
  const text = addText(scene, 0, 0, label, size, '800', '#ffffff');
  const zone = scene.add.zone(0, 2, w + 8, h + 10).setInteractive({ useHandCursor: true });
  zone.on('pointerdown', () => box.setScale(0.95));
  zone.on('pointerout', () => box.setScale(1));
  zone.on('pointerup', () => {
    box.setScale(1);
    onTap();
  });
  box.add([g, text, zone]);
  return box;
}

// מעבר בין מסכים. הרקע (RideBackground) נשאר פעיל תמיד.
export const Flow = {
  toMap(scene) {
    const m = scene.game.scene;
    for (const key of ['Ride', 'RideHud', 'Journal']) m.stop(key);
    m.start('Map');
  },
  toRide(scene, trackId) {
    const m = scene.game.scene;
    for (const key of ['Map', 'Journal']) m.stop(key);
    m.start('Ride', trackId ? { trackId } : undefined);
    m.start('RideHud');
  },
  toJournal(scene) {
    const m = scene.game.scene;
    m.stop('Map');
    m.start('Journal');
  },
};
