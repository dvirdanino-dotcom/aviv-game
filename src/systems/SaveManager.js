// המקום היחיד שנוגע ב-localStorage.
const KEY = 'aviv-game-save';
const VERSION = 1;

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data && data.version === VERSION) return data;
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
