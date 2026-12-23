// "המודל" של הדמו: זיהוי כוונה פשוט לפי מילות מפתח.
// במערכת האמיתית כאן יופעל מודל AI עם Tool Calling, אבל פורמט התשובה יישאר זהה.
import { units, SECTORS, PLACES, REGION_NAME, TYPE_LABEL, TYPE_SHORT, STATUS_LABEL, sectorOf, nearestPlace } from './data.js';

const ETA_FACTOR = 0.3; // דקות לכל יחידת מרחק על המפה הסכמטית

const fmtTime = iso => new Date(iso).toLocaleTimeString('he-IL', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const eta = (a, b) => Math.round(1 + Math.hypot(a.x - b.x, a.y - b.y) * ETA_FACTOR);
const callSign = u => `${TYPE_SHORT[u.type]} ${u.id}`;
const now = () => new Date().toISOString();

function findSector(text) {
  return SECTORS.find(s => text.includes(s.name)) || null;
}
function findPlace(text) {
  return PLACES.find(p => text.includes(p.name.replace('רח׳ ', ''))) || null;
}
function findTypes(text) {
  const t = [];
  if (/אמבולנס/.test(text)) t.push('ambulance');
  if (/אופנוע/.test(text)) t.push('motorcycle');
  if (/אופניים/.test(text)) t.push('bicycle');
  return t;
}

function unitRow(u, from) {
  const s = sectorOf(u.x, u.y);
  return {
    id: u.id, callSign: callSign(u), type: TYPE_LABEL[u.type], status: STATUS_LABEL[u.status], statusKey: u.status,
    address: nearestPlace(u.x, u.y), sector: s ? s.name : '—',
    eta: from ? `${eta(u, from)} דק׳` : '—', updated: fmtTime(u.updatedAt)
  };
}
const UNIT_COLUMNS = [
  { key: 'callSign', label: 'יחידה' }, { key: 'type', label: 'סוג' }, { key: 'status', label: 'סטטוס' },
  { key: 'address', label: 'מיקום' }, { key: 'sector', label: 'מגזר' }, { key: 'eta', label: 'הגעה' }, { key: 'updated', label: 'עודכן' }
];

function base(view, extra) {
  return { view, dataTimestamp: now(), dataTime: fmtTime(now()), ...extra };
}

// ---- סוגי תשובות ----

function unitAnswer(u) {
  const s = sectorOf(u.x, u.y);
  const place = nearestPlace(u.x, u.y);
  const statusText = STATUS_LABEL[u.status];
  return base('unit', {
    title: `${TYPE_LABEL[u.type]} ${u.id}`,
    answerText: `${TYPE_LABEL[u.type]} ${u.id} נמצא באזור ${place}${s ? ` (מגזר ${s.name})` : ''}, במצב ${statusText}${u.crew ? `, עם צוות של ${u.crew}` : ''}.`,
    shortText: `${callSign(u)} נמצא באזור ${place}, ${statusText}.`,
    kpis: [
      { label: 'סטטוס', value: statusText, tone: u.status === 'available' ? 'success' : u.status === 'busy' ? 'warning' : 'neutral' },
      { label: 'צוות', value: String(u.crew), tone: 'neutral' },
      { label: 'דפיברילטור', value: u.equipment.includes('defibrillator') ? 'יש' : 'אין', tone: 'neutral' }
    ],
    table: {
      caption: 'מיקומים אחרונים',
      columns: [{ key: 'time', label: 'שעה' }, { key: 'address', label: 'מיקום' }, { key: 'status', label: 'סטטוס' }],
      rows: [...u.trail].reverse().map((p, i) => ({ id: `${u.id}-${i}`, unitId: u.id, time: fmtTime(p.at), address: nearestPlace(p.x, p.y), status: STATUS_LABEL[p.status], statusKey: p.status }))
    },
    map: { highlightUnitIds: [u.id], focus: { x: u.x, y: u.y }, trailUnitId: u.id },
    followUps: ['מה הכלי הזמין הקרוב אליו?', `האם מגזר ${s ? s.name : 'מרכז העיר'} מכוסה?`],
    sources: [{ tool: 'get_unit', params: { unitId: u.id } }]
  });
}

function equipmentAnswer(text) {
  const sector = findSector(text);
  const carriers = units.filter(u => u.equipment.includes('defibrillator') && (!sector || sectorOf(u.x, u.y)?.id === sector.id));
  const avail = carriers.filter(u => u.status === 'available');
  const busy = carriers.filter(u => u.status === 'busy');
  const off = carriers.filter(u => u.status === 'offline');
  const where = sector ? `במגזר ${sector.name}` : `במרחב ${REGION_NAME}`;
  const onlyAvail = /זמינ/.test(text);
  const rows = (onlyAvail ? avail : carriers).sort((a, b) => ['available', 'busy', 'offline'].indexOf(a.status) - ['available', 'busy', 'offline'].indexOf(b.status)).map(u => unitRow(u));
  return base('list', {
    title: `דפיברילטורים ${where}`,
    answerText: `${where} יש ${carriers.length} דפיברילטורים על כלים; ${avail.length} מהם זמינים כרגע.`,
    shortText: `${where}: ${avail.length} דפיברילטורים זמינים מתוך ${carriers.length}.`,
    kpis: [
      { label: 'זמינים', value: String(avail.length), tone: 'success' },
      { label: 'בקריאה', value: String(busy.length), tone: 'warning' },
      { label: 'לא פעיל', value: String(off.length), tone: 'neutral' }
    ],
    table: { columns: UNIT_COLUMNS.filter(c => c.key !== 'eta'), rows },
    map: { highlightUnitIds: rows.map(r => r.id), focusSectorId: sector?.id || null },
    followUps: [onlyAvail ? 'כמה דפיברילטורים יש בסך הכול?' : 'הצג רק דפיברילטורים זמינים', 'מה הכלי הזמין הקרוב לכיכר ציון?'],
    sources: [{ tool: 'count_equipment', params: { equipment: 'defibrillator', sector: sector?.id || 'all' } }]
  });
}

function listAnswer(text) {
  const sector = findSector(text);
  const types = findTypes(text);
  const onlyAvail = /זמינ/.test(text);
  const busyOnly = /בקריאה/.test(text);
  let list = units.filter(u => (!types.length || types.includes(u.type)) && (!sector || sectorOf(u.x, u.y)?.id === sector.id));
  if (onlyAvail) list = list.filter(u => u.status === 'available');
  if (busyOnly) list = list.filter(u => u.status === 'busy');
  const all = units.filter(u => (!types.length || types.includes(u.type)) && (!sector || sectorOf(u.x, u.y)?.id === sector.id));
  const typeText = types.length ? types.map(t => TYPE_LABEL[t] === 'אופניים' ? 'אופניים' : TYPE_LABEL[t] + 'ים').join(' ו') : 'כלים';
  const where = sector ? `במגזר ${sector.name}` : `במרחב ${REGION_NAME}`;
  const c = s => all.filter(u => u.status === s).length;
  return base('list', {
    title: `${typeText} ${where}`,
    answerText: `${where} יש ${all.length} ${typeText}: ${c('available')} זמינים, ${c('busy')} בקריאה ו-${c('offline')} לא פעילים.${onlyAvail ? ' בטבלה מוצגים הזמינים בלבד.' : ''}`,
    shortText: `${where}: ${c('available')} ${typeText} זמינים מתוך ${all.length}.`,
    kpis: [
      { label: 'זמינים', value: String(c('available')), tone: 'success' },
      { label: 'בקריאה', value: String(c('busy')), tone: 'warning' },
      { label: 'לא פעיל', value: String(c('offline')), tone: 'neutral' }
    ],
    table: { columns: UNIT_COLUMNS.filter(c2 => c2.key !== 'eta'), rows: list.map(u => unitRow(u)) },
    map: { highlightUnitIds: list.map(u => u.id), focusSectorId: sector?.id || null },
    followUps: ['האם המרחב מכוסה כרגע?', onlyAvail ? 'הצג גם כלים בקריאה' : 'הצג רק זמינים'],
    sources: [{ tool: 'search_units', params: { types, sector: sector?.id || 'all', status: onlyAvail ? 'available' : 'any' } }]
  });
}

function nearestAnswer(text) {
  const place = findPlace(text);
  const sector = findSector(text);
  const point = place || (sector ? { name: sector.name, x: sector.x + sector.w / 2, y: sector.y + sector.h / 2 } : null);
  if (!point) return clarify('לאיזה מקום לחפש את הכלי הקרוב?', PLACES.slice(9, 13).map(p => `מה הכלי הזמין הקרוב ל${p.name}?`));
  const types = findTypes(text);
  const list = units.filter(u => u.status === 'available' && (!types.length || types.includes(u.type)))
    .sort((a, b) => eta(a, point) - eta(b, point)).slice(0, 6);
  const first = list[0];
  return base('list', {
    title: `כלים זמינים קרובים ל${point.name}`,
    answerText: first ? `הכלי הזמין הקרוב ביותר ל${point.name} הוא ${TYPE_LABEL[first.type]} ${first.id}, ${eta(first, point) === 1 ? 'כדקה אחת' : `כ-${eta(first, point)} דקות`} הגעה.` : 'אין כרגע כלים זמינים מהסוג המבוקש.',
    shortText: first ? `הקרוב ביותר: ${callSign(first)}, כ-${eta(first, point)} דק׳.` : 'אין כלים זמינים.',
    kpis: [
      { label: 'הכי קרוב', value: first ? `${eta(first, point)} דק׳` : '—', tone: 'success' },
      { label: 'זמינים עד 5 דק׳', value: String(list.filter(u => eta(u, point) <= 5).length), tone: 'neutral' },
      { label: 'מוצגים', value: String(list.length), tone: 'neutral' }
    ],
    table: { columns: UNIT_COLUMNS, rows: list.map(u => unitRow(u, point)) },
    map: { highlightUnitIds: list.map(u => u.id), point },
    followUps: first ? [`איפה נמצא ${TYPE_LABEL[first.type]} ${first.id}?`, 'האם המרחב מכוסה כרגע?'] : ['האם המרחב מכוסה כרגע?'],
    sources: [{ tool: 'nearest_units', params: { place: point.name, types } }]
  });
}

export function coverageData() {
  const ambAvail = units.filter(u => u.type === 'ambulance' && u.status === 'available');
  return SECTORS.map(s => {
    const c = { x: s.x + s.w / 2, y: s.y + s.h / 2 };
    const inSector = units.filter(u => u.status === 'available' && sectorOf(u.x, u.y)?.id === s.id);
    const best = Math.min(...ambAvail.map(u => eta(u, c)));
    const state = best <= s.targetMinutes && inSector.length >= 2 ? 'covered' : best <= s.targetMinutes + 1 ? 'borderline' : 'missing';
    return { sector: s, available: inSector.length, eta: best, state };
  });
}
const COVER_LABEL = { covered: 'מכוסה', borderline: 'גבולי', missing: 'חסר' };

export function coveragePercent(cov = coverageData()) {
  const total = cov.reduce((a, c) => a + c.sector.w * c.sector.h, 0);
  const ok = cov.filter(c => c.state !== 'missing').reduce((a, c) => a + c.sector.w * c.sector.h, 0);
  return Math.round((ok / total) * 100);
}

function coverageAnswer(text) {
  const cov = coverageData();
  const sector = findSector(text);
  const pct = coveragePercent(cov);
  const missing = cov.filter(c => c.state === 'missing');
  const avgEta = (cov.reduce((a, c) => a + c.eta, 0) / cov.length).toFixed(1);
  let answerText;
  if (sector) {
    const c = cov.find(x => x.sector.id === sector.id);
    answerText = `מגזר ${sector.name} ${c.state === 'covered' ? 'מכוסה' : c.state === 'borderline' ? 'מכוסה באופן גבולי' : 'לא מכוסה מספיק'}: ${c.available} כלים זמינים בתוכו, וזמן הגעה משוער של אמבולנס ${c.eta} דק׳ (יעד: ${sector.targetMinutes}).`;
  } else {
    answerText = `המרחב מכוסה ב-${pct}%.${missing.length ? ` ב${missing.map(m => m.sector.name).join(', ')} זמן ההגעה המשוער (${missing.map(m => m.eta).join(', ')} דק׳) מעל היעד.` : ' כל המגזרים בתוך זמן היעד.'}`;
  }
  return base('coverage', {
    title: sector ? `כיסוי מגזר ${sector.name}` : `כיסוי מרחב ${REGION_NAME}`,
    answerText,
    shortText: sector ? answerText : `כיסוי ${pct}%${missing.length ? `, חסר ב${missing.map(m => m.sector.name).join(', ')}` : ''}.`,
    kpis: [
      { label: 'כיסוי', value: `${pct}%`, tone: pct >= 95 ? 'success' : 'warning' },
      { label: 'זמן הגעה ממוצע', value: `${avgEta} דק׳`, tone: 'neutral' },
      { label: 'אזורים חסרים', value: String(missing.length), tone: missing.length ? 'danger' : 'success' }
    ],
    table: {
      columns: [{ key: 'name', label: 'תת-מגזר' }, { key: 'available', label: 'כלים זמינים' }, { key: 'eta', label: 'הגעת אמבולנס' }, { key: 'status', label: 'מצב' }],
      rows: cov.map(c => ({ id: c.sector.id, sectorId: c.sector.id, name: c.sector.name, available: String(c.available), eta: `${c.eta} דק׳`, status: COVER_LABEL[c.state], statusKey: c.state }))
    },
    caption: 'יעד זמן הגעה: 8 דק׳',
    map: { coverage: Object.fromEntries(cov.map(c => [c.sector.id, c.state])), focusSectorId: sector?.id || null, highlightUnitIds: [] },
    followUps: missing.length ? [`מה הכלי הזמין הקרוב ל${missing[0].sector.name === 'תלפיות מזרח' ? 'תלפיות' : missing[0].sector.name}?`, 'כמה אמבולנסים זמינים יש?'] : ['כמה אמבולנסים זמינים יש?'],
    sources: [{ tool: 'sector_coverage', params: { sector: sector?.id || 'all' } }]
  });
}

function clarify(question, options) {
  return base('clarify', {
    title: 'צריך עוד פרט אחד',
    answerText: question,
    shortText: question,
    kpis: [], table: null, map: { highlightUnitIds: [] },
    followUps: options, sources: []
  });
}

export function answer(text) {
  const t = text.trim();
  const idMatch = t.match(/\b(\d{3,4})\b/);
  if (idMatch && !/קרוב/.test(t)) {
    const u = units.find(x => x.id === idMatch[1]);
    if (u) return unitAnswer(u);
    return clarify(`לא מצאתי כלי עם המזהה ${idMatch[1]}. על איזה כלי מדובר?`, ['איפה נמצא אמבולנס 2417?', 'איפה נמצא אופנוע 718?']);
  }
  if (/קרוב/.test(t)) return nearestAnswer(t);
  if (/דפיברילטור|דפי"ב|דפיב/.test(t)) return equipmentAnswer(t);
  if (/כיסוי|מכוס/.test(t)) return coverageAnswer(t);
  if (findTypes(t).length || /כלים|זמינ|פריס|כמה/.test(t)) return listAnswer(t);
  return clarify('לא בטוח שהבנתי. אפשר לשאול למשל על מיקום כלי, על ציוד במגזר או על כיסוי:', [
    'איפה נמצא אמבולנס 2417?', 'כמה דפיברילטורים יש במגזר מרכז העיר?', 'האם המרחב מכוסה כרגע?', 'מה הכלי הזמין הקרוב לכיכר ציון?'
  ]);
}
