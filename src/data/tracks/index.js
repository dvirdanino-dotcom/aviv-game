// מסלול חדש: מוסיפים קובץ בתיקייה הזאת, והוא נטען לבד. הסדר לפי שם הקובץ.
const modules = import.meta.glob('./*.js', { eager: true });

export const TRACKS = {};
for (const [path, mod] of Object.entries(modules)) {
  if (path === './index.js') continue;
  TRACKS[mod.default.id] = mod.default;
}
export const TRACK_ORDER = Object.keys(TRACKS).sort();
