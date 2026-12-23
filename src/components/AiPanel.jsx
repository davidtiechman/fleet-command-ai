import React, { useEffect, useRef, useState } from 'react';
import Typewriter from './Typewriter.jsx';

const QUICK = ['איפה נמצא אמבולנס 2417?', 'כמה דפיברילטורים יש במגזר מרכז העיר?', 'האם המרחב מכוסה כרגע?'];

export default function AiPanel({ messages, loading, onAsk, onNewChat, conversations, conversationId, onOpenConversation, onDeleteConversation }) {
  const [tab, setTab] = useState('chat');
  const [text, setText] = useState('');
  const listRef = useRef(null);

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }); }, [messages]);

  const submit = (e) => { e.preventDefault(); if (!text.trim() || loading) return; onAsk(text); setText(''); setTab('chat'); };

  return (
    <aside className="ai">
      <div className="ai__head">
        <strong><span className="spark" aria-hidden="true">✦</span> עוזר AI</strong>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => { onNewChat(); setTab('chat'); }}>+ שיחה חדשה</button>
      </div>
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'chat'} onClick={() => setTab('chat')}>שיחה</button>
        <button type="button" role="tab" aria-selected={tab === 'history'} onClick={() => setTab('history')}>היסטוריה ({conversations.length})</button>
      </div>

      {tab === 'chat' ? (
        <div className="ai__messages" ref={listRef}>
          {messages.length === 0 && <p className="muted center">כתבו שאלה למטה או בחרו שאלה מהירה.</p>}
          {messages.map(m => (
            <div key={m.id} className={`bubble bubble--${m.role} ${m.pending ? 'bubble--pending' : ''} ${m.error ? 'bubble--error' : ''}`}>
              {m.pending && <span className="typing" aria-hidden="true"><i /><i /><i /></span>}
              {m.role === 'assistant' && !m.pending ? <Typewriter text={m.text} animate={!!m.animate} /> : m.text}
            </div>
          ))}
        </div>
      ) : (
        <div className="ai__history">
          {conversations.length === 0 && <p className="muted center">עדיין אין שיחות שמורות.</p>}
          {conversations.map(c => (
            <div key={c.id} className={`conv ${c.id === conversationId ? 'conv--active' : ''}`}>
              <button type="button" className="conv__open" onClick={() => { onOpenConversation(c.id); setTab('chat'); }}>
                <strong>{c.title}</strong>
                <small>{new Date(c.updatedAt).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })} · {c.count} הודעות</small>
              </button>
              <button type="button" className="conv__del" aria-label={`מחיקת השיחה ${c.title}`} onClick={() => onDeleteConversation(c.id)}>✕</button>
            </div>
          ))}
        </div>
      )}

      <div className="ai__quick">
        <small className="muted">שאלות מהירות</small>
        {QUICK.map(q => <button key={q} type="button" className="chip" onClick={() => { onAsk(q); setTab('chat'); }} disabled={loading}>{q}</button>)}
      </div>

      <form className="composer" onSubmit={submit}>
        <label htmlFor="ai-input" className="sr-only">שאלה לעוזר</label>
        <input id="ai-input" value={text} onChange={e => setText(e.target.value)} placeholder="שאלו על כלים, ציוד או כיסוי…" autoComplete="off" />
        <button type="submit" className="btn btn--primary btn--round" disabled={!text.trim() || loading} aria-label="שליחה">➤</button>
      </form>
    </aside>
  );
}
