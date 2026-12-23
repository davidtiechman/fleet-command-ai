import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import TopBar from './components/TopBar.jsx';
import MapView from './components/MapView.jsx';
import AnswerPanel from './components/AnswerPanel.jsx';
import KpiBar from './components/KpiBar.jsx';
import AiPanel from './components/AiPanel.jsx';

const TYPE_LABEL = { ambulance: 'אמבולנס', motorcycle: 'אופנוע', bicycle: 'אופניים' };
const POLL_MS = 4000;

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

  // נתונים חיים: מיקומים ומדדים (בשרת האמיתי מומלץ WebSocket)
  useEffect(() => {
    api.sectors().then(d => { setRegion(d.region); setSectors(d.sectors); }).catch(() => setServerDown(true));
    const load = () => Promise.all([api.units(), api.stats()])
      .then(([u, s]) => { setUnits(u.units); setStats(s); setLastUpdate(new Date(u.updatedAt)); setServerDown(false); })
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
    setMessages(m => [...m, { id: `u${Date.now()}`, role: 'user', text: q }, { id: 'pending', role: 'assistant', pending: true, text: 'שולח לשרת ומחפש נתונים…' }]);
    setLoading(true); setHistorical(false); setSelectedUnitId(null);
    try {
      const res = await api.chat(q, conversationId);
      setConversationId(res.conversationId);
      setCurrent({ ...res, question: q });
      setMessages(m => m.map(x => x.id === 'pending' ? { id: res.messageId, role: 'assistant', text: res.shortText } : x));
      refreshConversations();
    } catch (e) {
      setMessages(m => m.map(x => x.id === 'pending' ? { id: `e${Date.now()}`, role: 'assistant', error: true, text: 'לא הצלחתי להתחבר לשרת. ודאו ששרת הדמה רץ (npm run dev).' } : x));
    } finally { setLoading(false); }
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
      <AiPanel
        messages={messages} loading={loading} onAsk={ask} onNewChat={newChat}
        conversations={conversations} conversationId={conversationId}
        onOpenConversation={openConversation} onDeleteConversation={deleteConversation}
      />
    </div>
  );
}
