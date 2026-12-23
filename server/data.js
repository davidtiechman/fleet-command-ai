// נתוני דמה בלבד. במערכת האמיתית הנתונים יגיעו ממסד הנתונים ומהזנת המיקומים (GPS/AVL).
// הקואורדינטות כאן הן במערכת יחסית 0–100 על המפה הסכמטית, ולא קווי רוחב/אורך.

export const SECTORS = [
  { id: 'north', name: 'צפון', x: 4, y: 4, w: 48, h: 36, targetMinutes: 8 },
  { id: 'east', name: 'מזרח', x: 56, y: 4, w: 40, h: 44, targetMinutes: 8 },
  { id: 'west', name: 'מערב העיר', x: 4, y: 44, w: 30, h: 52, targetMinutes: 8 },
  { id: 'center', name: 'מרכז העיר', x: 36, y: 50, w: 32, h: 26, targetMinutes: 8 },
  { id: 'talpiot', name: 'תלפיות מזרח', x: 70, y: 56, w: 26, h: 40, targetMinutes: 8 }
];

export const REGION_NAME = 'ירושלים';

export const PLACES = [
  { name: 'גבעת שאול', x: 12, y: 28 }, { name: 'רוממה', x: 28, y: 26 }, { name: 'רמות', x: 40, y: 10 },
  { name: 'הר הצופים', x: 68, y: 18 }, { name: 'פסגת זאב', x: 86, y: 14 }, { name: 'שייח ג׳ראח', x: 70, y: 40 },
  { name: 'רח׳ יפו', x: 38, y: 38 }, { name: 'קריית יובל', x: 12, y: 70 }, { name: 'עין כרם', x: 10, y: 88 },
  { name: 'בית הכרם', x: 24, y: 54 }, { name: 'כיכר ציון', x: 46, y: 56 }, { name: 'רחביה', x: 52, y: 62 },
  { name: 'עמק רפאים', x: 58, y: 72 }, { name: 'תלפיות', x: 80, y: 74 }, { name: 'ארמון הנציב', x: 88, y: 90 }
];

export const TYPE_LABEL = { ambulance: 'אמבולנס', motorcycle: 'אופנוע', bicycle: 'אופניים' };
export const TYPE_SHORT = { ambulance: 'אמב׳', motorcycle: 'אופנוע', bicycle: 'אופניים' };
export const STATUS_LABEL = { available: 'זמין', busy: 'בקריאה', offline: 'לא פעיל' };

// id, type, status, x, y, has defibrillator, crew size
const SEED = [
  ['2409', 'ambulance', 'available', 14, 26, true, 3], ['2417', 'ambulance', 'available', 30, 30, true, 3],
  ['2422', 'ambulance', 'busy', 44, 14, true, 2], ['718', 'motorcycle', 'available', 40, 22, true, 1],
  ['731', 'motorcycle', 'busy', 22, 12, false, 1], ['302', 'bicycle', 'available', 36, 34, false, 1],
  ['2431', 'ambulance', 'busy', 66, 20, true, 3], ['2440', 'ambulance', 'available', 84, 30, true, 3],
  ['744', 'motorcycle', 'available', 72, 42, true, 1], ['2446', 'ambulance', 'offline', 90, 12, true, 0],
  ['305', 'bicycle', 'available', 62, 42, false, 1], ['2452', 'ambulance', 'available', 14, 60, true, 3],
  ['2455', 'ambulance', 'busy', 24, 82, true, 2], ['725', 'motorcycle', 'available', 18, 72, true, 1],
  ['309', 'bicycle', 'busy', 28, 52, false, 1], ['2458', 'ambulance', 'available', 10, 90, true, 2],
  ['2460', 'ambulance', 'available', 46, 56, true, 3], ['752', 'motorcycle', 'available', 56, 58, true, 1],
  ['758', 'motorcycle', 'busy', 42, 66, false, 1], ['311', 'bicycle', 'available', 62, 60, false, 1],
  ['2463', 'ambulance', 'available', 52, 70, true, 3], ['2470', 'ambulance', 'busy', 80, 70, true, 3],
  ['766', 'motorcycle', 'available', 88, 88, false, 1], ['2474', 'ambulance', 'offline', 76, 86, true, 0]
];

export const units = SEED.map(([id, type, status, x, y, defib, crew]) => ({
  id, type, status, x, y, crew,
  equipment: defib ? ['defibrillator'] : [],
  updatedAt: new Date().toISOString(),
  trail: [{ x, y, status, at: new Date().toISOString() }]
}));

export function sectorOf(x, y) {
  return SECTORS.find(s => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) || null;
}

export function nearestPlace(x, y) {
  let best = PLACES[0], bd = Infinity;
  for (const p of PLACES) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }
  return best.name;
}

// יומן אירועים חי (כלי יצא לקריאה / חזר לזמינות) – מוצג בממשק כהתראות
export const events = [];
let eventSeq = 1;
// כלים שלא משנים סטטוס, כדי שתרחישי ההדגמה יישארו יציבים
const STABLE = new Set(['2417', '718', '2460', '766', '2470', '2474', '2446']);
const NAMES = { ambulance: 'אמבולנס', motorcycle: 'אופנוע', bicycle: 'אופניים' };

// סימולציה של תזוזה: כלים בקריאה זזים מעט בכל כמה שניות, בתוך המגזר שלהם
export function tick() {
  const now = new Date().toISOString();
  // מדי פעם כלי משנה סטטוס
  if (Math.random() < 0.45) {
    const pool = units.filter(u => u.status !== 'offline' && !STABLE.has(u.id));
    const u = pool[Math.floor(Math.random() * pool.length)];
    if (u) {
      u.status = u.status === 'busy' ? 'available' : 'busy';
      const s = sectorOf(u.x, u.y);
      events.push({
        id: eventSeq++, at: now, unitId: u.id, status: u.status,
        text: u.status === 'busy'
          ? `${NAMES[u.type]} ${u.id} יצא לקריאה – ${nearestPlace(u.x, u.y)}`
          : `${NAMES[u.type]} ${u.id} סיים קריאה וזמין${s ? ` (${s.name})` : ''}`
      });
      if (events.length > 30) events.shift();
    }
  }
  for (const u of units) {
    if (u.status === 'offline') continue;
    const s = sectorOf(u.x, u.y);
    const step = u.status === 'busy' ? 1.6 : 0.4;
    let nx = u.x + (Math.random() - 0.5) * step * 2;
    let ny = u.y + (Math.random() - 0.5) * step * 2;
    if (s) { nx = Math.min(s.x + s.w - 2, Math.max(s.x + 2, nx)); ny = Math.min(s.y + s.h - 2, Math.max(s.y + 2, ny)); }
    u.x = +nx.toFixed(2); u.y = +ny.toFixed(2); u.updatedAt = now;
    const last = u.trail[u.trail.length - 1];
    if (Math.hypot(last.x - u.x, last.y - u.y) > 2.5) { u.trail.push({ x: u.x, y: u.y, status: u.status, at: now }); if (u.trail.length > 12) u.trail.shift(); }
  }
}
