import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import TopBar from './components/TopBar.jsx';
import MapView from './components/MapView.jsx';
import AnswerPanel from './components/AnswerPanel.jsx';
import KpiBar from './components/KpiBar.jsx';
import AiPanel from './components/AiPanel.jsx';

const TYPE_LABEL = { ambulance: 'אמבולנס', motorcycle: 'אופנוע', bicycle: 'אופניים' };
const POLL_MS = 4000;
const STEPS = ['מנתח את השאלה…', 'שולח לשרת…', 'שולף מיקומים וסטטוסים…', 'מחשב זמני הגעה…', 'מנסח תשובה…'];

export default function App() {
  const [region, setRegion] = useState('');
  const [sectors, setSectors] = useState([]);
  const [units, setUnits] = useState([]);
  const [stats, setStats] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [serverDown, setServerDown] = useState(false);

  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [current, setCurrent] = useState(null);       // התשובה המוצגת במרכז המסך
  const [historical, setHistorical] = useState(false); // תשובה משיחה ישנה
  const [loading, setLoading] = useState(false);
  const [selectedUnitId, setSelectedUnitId] = useState(null);
  const [toasts, setToasts] = useState([]);
  const lastEventId = useRef(null);

  // נתונים חיים: מיקומים ומדדים (בשרת האמיתי מומלץ WebSocket)
  useEffect(() => {
    api.sectors().then(d => { setRegion(d.region); setSectors(d.sectors); }).catch(() => setServerDown(true));
    const load = () => Promise.all([api.units(), api.stats(), api.events(lastEventId.current ?? 0)])
      .then(([u, s, ev]) => {
        setUnits(u.units); setStats(s); setLastUpdate(new Date(u.updatedAt)); setServerDown(false);
        // בטעינה הראשונה לא מציגים אירועים ישנים, רק מכאן והלאה
        if (lastEventId.current !== null && ev.events.length) {
          const fresh = ev.events.slice(-3).map(e => ({ ...e, key: `${e.id}-${Date.now()}` }));
          setToasts(t => [...t, ...fresh].slice(-4));
          fresh.forEach(f => setTimeout(() => setToasts(t => t.filter(x => x.key !== f.key)), 7000));
        }
        lastEventId.current = ev.lastId;
      })
      .catch(() => setServerDown(true));
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, []);

  const refreshConversations = useCallback(() => api.conversations().then(setConversations).catch(() => {}), []);
  useEffect(() => { refreshConversations(); }, [refreshConversations]);

  const ask = useCallback(async (text) => {
    const q = text.trim();
    if (!q || loading) return;
    setMessages(m => [...m, { id: `u${Date.now()}`, role: 'user', text: q }, { id: 'pending', role: 'assistant', pending: true, text: STEPS[0] }]);
    setLoading(true); setHistorical(false); setSelectedUnitId(null);
    let step = 0;
    const stepTimer = setInterval(() => {
      step = Math.min(step + 1, STEPS.length - 1);
      setMessages(m => m.map(x => x.id === 'pending' ? { ...x, text: STEPS[step] } : x));
    }, 420);
    try {
      const res = await api.chat(q, conversationId);
      setConversationId(res.conversationId);
      setCurrent({ ...res, question: q, animate: true });
      setMessages(m => m.map(x => x.id === 'pending' ? { id: res.messageId, role: 'assistant', text: res.shortText, animate: true } : x));
      refreshConversations();
    } catch (e) {
      setMessages(m => m.map(x => x.id === 'pending' ? { id: `e${Date.now()}`, role: 'assistant', error: true, text: 'לא הצלחתי להתחבר לשרת. ודאו ששרת הדמה רץ (npm run dev).' } : x));
    } finally { clearInterval(stepTimer); setLoading(false); }
  }, [conversationId, loading, refreshConversations]);

  const newChat = () => { setMessages([]); setConversationId(null); setCurrent(null); setHistorical(false); setSelectedUnitId(null); };

  const openConversation = async (id) => {
    const c = await api.conversation(id);
    setConversationId(c.id);
    setMessages(c.messages.map(m => ({ id: m.id, role: m.role, text: m.text })));
    const lastAi = [...c.messages].reverse().find(m => m.role === 'assistant');
    const lastUser = [...c.messages].reverse().find(m => m.role === 'user');
    setCurrent(lastAi ? { ...lastAi.payload, question: lastUser?.text } : null);
    setHistorical(true); setSelectedUnitId(null);
  };

  const deleteConversation = async (id) => {
    await api.deleteConversation(id);
    if (id === conversationId) newChat();
    refreshConversations();
  };

  const onUnitClick = (u) => { setSelectedUnitId(u.id); ask(`איפה נמצא ${TYPE_LABEL[u.type]} ${u.id}?`); };
  const onRowClick = (row) => { const id = row.unitId || row.id; if (units.some(u => u.id === id)) setSelectedUnitId(id); };

  return (
    <div className="app">
      <TopBar region={region} stats={stats} lastUpdate={lastUpdate} serverDown={serverDown} />
      <main className="workspace">
        <AnswerPanel current={current} loading={loading} historical={historical} onAsk={ask} onRowClick={onRowClick} selectedUnitId={selectedUnitId} />
        <MapView sectors={sectors} units={units} current={current} selectedUnitId={selectedUnitId} onUnitClick={onUnitClick} />
      </main>
      <KpiBar stats={stats} />
      <div className="toasts" aria-live="polite">
        {toasts.map(t => (
          <div key={t.key} className={`toast toast--${t.status}`}>
            <span className="toast__dot" /> {t.text}
            <small>{new Date(t.at).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</small>
          </div>
        ))}
      </div>
      <AiPanel
        messages={messages} loading={loading} onAsk={ask} onNewChat={newChat}
        conversations={conversations} conversationId={conversationId}
        onOpenConversation={openConversation} onDeleteConversation={deleteConversation}
      />
    </div>
  );
}
