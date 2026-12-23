// שרת דמה: מחקה את השרת האמיתי (שמעביר שאלות למודל AI ושולף נתונים).
// הממשק לא יודע שזה דמו: כשהשרת האמיתי יהיה מוכן, מספיק להפנות אליו את /api.
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { units, SECTORS, REGION_NAME, TYPE_LABEL, tick, sectorOf, events } from './data.js';
import { answer, coveragePercent } from './answers.js';

const app = express();
app.use(express.json());
const PORT = process.env.PORT || 3001;
const responseDelay = () => 900 + Math.round(Math.random() * 1300); // מדמה זמן תגובה משתנה של שרת + מודל

// היסטוריית שיחות בזיכרון (מתאפסת בהפעלה מחדש של השרת)
const conversations = new Map();
let seq = 1;

setInterval(tick, 4000);

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.get('/api/sectors', (req, res) => res.json({ region: REGION_NAME, sectors: SECTORS }));

app.get('/api/units', (req, res) => {
  res.json({ updatedAt: new Date().toISOString(), units: units.map(({ trail, ...u }) => ({ ...u, sectorId: sectorOf(u.x, u.y)?.id || null, trail })) });
});

app.get('/api/events', (req, res) => {
  const since = Number(req.query.since || 0);
  res.json({ lastId: events.length ? events[events.length - 1].id : since, events: events.filter(e => e.id > since) });
});

app.get('/api/stats', (req, res) => {
  const by = type => ({
    label: TYPE_LABEL[type],
    available: units.filter(u => u.type === type && u.status === 'available').length,
    busy: units.filter(u => u.type === type && u.status === 'busy').length,
    total: units.filter(u => u.type === type).length
  });
  res.json({ ambulance: by('ambulance'), motorcycle: by('motorcycle'), bicycle: by('bicycle'), coverage: coveragePercent(), coverageTarget: 95 });
});

app.post('/api/chat', (req, res) => {
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'empty_question' });
  let conv = req.body.conversationId && conversations.get(req.body.conversationId);
  if (!conv) {
    conv = { id: `c${seq++}`, title: text.length > 34 ? text.slice(0, 34) + '…' : text, createdAt: new Date().toISOString(), messages: [] };
    conversations.set(conv.id, conv);
  }
  const payload = answer(text);
  const userMsg = { id: `m${seq++}`, role: 'user', text, createdAt: new Date().toISOString() };
  const aiMsg = { id: `m${seq++}`, role: 'assistant', text: payload.shortText, payload, createdAt: new Date().toISOString() };
  conv.messages.push(userMsg, aiMsg);
  conv.updatedAt = aiMsg.createdAt;
  setTimeout(() => res.json({ conversationId: conv.id, messageId: aiMsg.id, ...payload }), responseDelay());
});

app.get('/api/conversations', (req, res) => {
  res.json([...conversations.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map(c => ({ id: c.id, title: c.title, updatedAt: c.updatedAt, count: c.messages.length })));
});

app.get('/api/conversations/:id', (req, res) => {
  const c = conversations.get(req.params.id);
  if (!c) return res.status(404).json({ error: 'not_found' });
  res.json(c);
});

app.delete('/api/conversations/:id', (req, res) => {
  conversations.delete(req.params.id);
  res.json({ ok: true });
});

// במצב "npm start" השרת מגיש גם את הממשק הבנוי (תיקיית dist) – שימושי להעלאה לענן
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, '..', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.listen(PORT, () => console.log(`שרת הדמה פועל: http://localhost:${PORT}`));
