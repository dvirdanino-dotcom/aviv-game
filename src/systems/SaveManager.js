// המקום היחיד שנוגע ב-localStorage.
const KEY = 'aviv-game-save';
const VERSION = 2;

function migrate(data) {
  if (data.version === 1) {
    const tracks = {};
    for (const [id, best] of Object.entries(data.best ?? {})) {
      tracks[id] = { coins: best.coins ?? 0, stars: best.stars ?? 0, sticker: false, photo: false, done: true };
    }
    const { best: _old, ...rest } = data;
    return { ...rest, tracks, wallet: 0, version: 2 };
  }
  return data;
}

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && typeof raw === 'object' && typeof raw.version === 'number' && raw.version <= VERSION) {
      const data = migrate(raw);
      if (data.version === VERSION) return data;
    }
  } catch {
    // שמירה פגומה: מתחילים מחדש
  }
  return { version: VERSION };
}

export const Save = {
  data: load(),
  get(key, fallback) {
    return this.data[key] ?? fallback;
  },
  set(key, value) {
    this.data[key] = value;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // אין מקום או מצב פרטי: ממשיכים בלי שמירה
    }
  },
};
