import * as Phaser from 'phaser';
import '@fontsource/assistant/hebrew-400.css';
import '@fontsource/assistant/hebrew-700.css';
import '@fontsource/assistant/hebrew-800.css';
import '@fontsource/assistant/latin-700.css';
import '@fontsource/assistant/latin-800.css';
import './styles.css';
import { setupView } from './view.js';
import { BootScene } from './scenes/BootScene.js';
import { RideBackgroundScene } from './scenes/RideBackgroundScene.js';
import { RideScene } from './scenes/RideScene.js';
import { RideHudScene } from './scenes/RideHudScene.js';
import { MapScene } from './scenes/MapScene.js';
import { JournalScene } from './scenes/JournalScene.js';

async function start() {
  try {
    await Promise.all([
      document.fonts.load('700 20px Assistant', 'אביב'),
      document.fonts.load('800 20px Assistant', 'אביב 1'),
    ]);
  } catch {
    // ממשיכים גם אם הגופן לא נטען
  }
  const size = setupView();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#ffd9a0',
    width: size.width,
    height: size.height,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 1 },
    render: { antialias: true },
    scene: [BootScene, RideBackgroundScene, RideScene, RideHudScene, MapScene, JournalScene],
  });
  if (import.meta.env.DEV) window.__game = game;
}

start();
