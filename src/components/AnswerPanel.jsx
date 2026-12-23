import React from 'react';
import ResultsTable from './ResultsTable.jsx';
import Typewriter from './Typewriter.jsx';

const EXAMPLES = [
  'איפה נמצא אמבולנס 2417?',
  'כמה דפיברילטורים יש במגזר מרכז העיר?',
  'האם המרחב מכוסה כרגע?',
  'מה הכלי הזמין הקרוב לכיכר ציון?',
  'כמה אופנועים זמינים יש?'
];

export default function AnswerPanel({ current, loading, historical, onAsk, onRowClick, selectedUnitId }) {
  if (loading) {
    return (
      <section className="answer" aria-busy="true">
        <div className="skeleton skeleton--title" />
        <div className="skeleton" />
        <div className="kpis">{[0, 1, 2].map(i => <div key={i} className="skeleton skeleton--kpi" />)}</div>
        <div className="skeleton skeleton--table" />
        <p className="muted">השרת מעביר את השאלה למודל ושולף נתונים…</p>
      </section>
    );
  }

  if (!current) {
    return (
      <section className="answer answer--empty">
        <div className="empty-icon" aria-hidden="true">✦</div>
        <h1>במה אפשר לעזור?</h1>
        <p className="muted">שאלו על מיקום כלי, על ציוד במגזר או על כיסוי כוחות. התשובה תופיע כאן, יחד עם טבלה וסימון על המפה.</p>
        <div className="chips chips--center">
          {EXAMPLES.map(q => <button key={q} type="button" className="chip" onClick={() => onAsk(q)}>{q}</button>)}
        </div>
      </section>
    );
  }

  return (
    <section className={`answer ${current.animate ? 'answer--enter' : ''}`} key={current.messageId} aria-live="polite">
      <div className="answer__head">
        <h1>{current.title}</h1>
        {historical
          ? <span className="badge badge--warning">נתונים היסטוריים · {current.dataTime}
              {current.question && <button type="button" className="link" onClick={() => onAsk(current.question)}>רענן</button>}
            </span>
          : <span className="badge badge--ok"><span className="dot" /> נכון לשעה {current.dataTime}</span>}
      </div>
      {current.question && <p className="question">שאלה: {current.question}</p>}
      <p className="answer__text"><Typewriter text={current.answerText} animate={!!current.animate} speed={30} /></p>

      {current.kpis?.length > 0 && (
        <div className="kpis">
          {current.kpis.map(k => (
            <div key={k.label} className={`kpi kpi--${k.tone}`}>
              <strong>{k.value}</strong><span>{k.label}</span>
            </div>
          ))}
        </div>
      )}

      {current.table && <ResultsTable key={current.messageId} table={{ ...current.table, caption: current.table.caption || current.caption }} onRowClick={onRowClick} selectedUnitId={selectedUnitId} />}

      {current.followUps?.length > 0 && (
        <div className="chips">
          {current.followUps.map(q => <button key={q} type="button" className="chip chip--accent" onClick={() => onAsk(q)}>{q}</button>)}
        </div>
      )}

      {current.sources?.length > 0 && (
        <details className="sources">
          <summary>מקור הנתונים</summary>
          {current.sources.map((s, i) => <code key={i}>{s.tool}({JSON.stringify(s.params)})</code>)}
        </details>
      )}
    </section>
  );
}
