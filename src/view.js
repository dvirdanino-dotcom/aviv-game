// יחידות לוגיות: רוחב המסך תמיד 390, הגובה לפי יחס המסך.
export const VIEW = { width: 390, height: 844, zoom: 1 };

export function setupView() {
  const cssH = window.innerHeight;
  const cssW = Math.min(window.innerWidth, Math.round(cssH * 0.62));
  const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 3);
  VIEW.height = Math.round(Math.min(Math.max((VIEW.width * cssH) / cssW, 600), 900));
  VIEW.zoom = dpr;
  return { width: Math.round(VIEW.width * dpr), height: Math.round(VIEW.height * dpr) };
}

// מצלמה למסכים קבועים (רקע, תצוגה עליונה)
export function fitCamera(cam) {
  cam.setZoom(VIEW.zoom);
  cam.centerOn(VIEW.width / 2, VIEW.height / 2);
}
