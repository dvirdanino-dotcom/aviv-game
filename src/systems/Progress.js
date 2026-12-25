import { Save } from './SaveManager.js';
import { TRACK_ORDER } from '../data/tracks/index.js';

const EMPTY = { coins: 0, stars: 0, sticker: false, photo: false, done: false };

// התקדמות השחקנית: מה הושג בכל מסלול, מה פתוח וכמה מטבעות נצברו.
export const Progress = {
  track(id) {
    return { ...EMPTY, ...(Save.get('tracks', {})[id] ?? {}) };
  },

  isUnlocked(id) {
    const i = TRACK_ORDER.indexOf(id);
    return i <= 0 || this.track(TRACK_ORDER[i - 1]).done;
  },

  wallet() {
    return Save.get('wallet', 0);
  },

  // מדבקה ותמונה נשמרות מייד, גם אם לא מסיימים את המסלול
  grant(id, what) {
    const all = { ...Save.get('tracks', {}) };
    const prev = this.track(id);
    if (prev[what]) return false;
    all[id] = { ...prev, [what]: true };
    Save.set('tracks', all);
    return true;
  },

  record(id, run) {
    const all = { ...Save.get('tracks', {}) };
    const prev = this.track(id);
    const next = {
      coins: Math.max(prev.coins, run.coins),
      stars: Math.max(prev.stars, run.stars),
      sticker: prev.sticker,
      photo: prev.photo,
      done: true,
    };
    all[id] = next;
    Save.set('tracks', all);
    Save.set('wallet', this.wallet() + run.coins);
    return { best: next.coins, record: prev.done && run.coins > prev.coins, firstTime: !prev.done };
  },
};
