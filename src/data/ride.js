// כל מספרי הרכיבה במקום אחד. משנים כאן כדי לכוונן את התחושה.
export const RIDE = {
  // מהירות (יחידות לשנייה)
  baseSpeed: 290,
  minSpeed: 215,
  maxSpeed: 450,
  drive: 0.9, // כמה מהר חוזרים למהירות הבסיס
  slopeAccel: 620, // השפעת השיפוע על המהירות
  // דחיפת רוח
  boostTime: 1.3,
  boostAccel: 520,
  boostMax: 540,
  overDecel: 110,
  // קפיצה
  gravity: 1500,
  jumpSpeed: 470,
  jumpHoldMax: 0.35,
  holdGravityScale: 0.42,
  fallGravityScale: 1.15,
  slopeJumpBonus: 0.6,
  coyote: 0.1,
  jumpBuffer: 0.12,
  landBonus: 26,
  // סלטה: נגיעה נוספת באוויר
  flipTime: 0.46,
  flipMinHeight: 34,
  flipForgive: 0.25,
  flipCoins: [3, 6],
  // בור
  pitDepth: 90,
  ledgeHelp: 20,
  pitCoins: 5,
  // בונוס על קפיצה ארוכה
  bigAirTime: 0.95,
  bigAirCoins: 5,
  // פגיעה במכשול
  hitSpeed: 120,
  hitTime: 1.0,
  safeTime: 1.5,
  // מצלמה
  cam: {
    zoomSlow: 1.05,
    zoomFast: 0.8,
    zoomRate: 1.6,
    bikeXSlow: 0.26,
    bikeXFast: 0.2,
    groundY: 0.7,
    followRate: 3.2,
    airFollow: 0.55,
    airMargin: 110,
  },
};
