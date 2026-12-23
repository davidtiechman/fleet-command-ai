import React, { useEffect, useState } from 'react';

export default function TopBar({ region, stats, lastUpdate, serverDown }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const age = lastUpdate ? Math.max(0, Math.round((now - lastUpdate) / 1000)) : null;
  const stale = age != null && age > 15;
  const lowCoverage = stats && stats.coverage < stats.coverageTarget;

  return (
    <header className="topbar">
      <div className="topbar__title">
        <span className="logo" aria-hidden="true">✚</span>
        <strong>מוקד שליטה · עוזר AI</strong>
        <span className="chip chip--dark">מרחב: {region || '…'}</span>
      </div>
      <div className="topbar__status">
        {serverDown && <span className="badge badge--danger">אין חיבור לשרת</span>}
        {lowCoverage && <span className="badge badge--danger">כיסוי {stats.coverage}% – מתחת ליעד ({stats.coverageTarget}%)</span>}
        {age != null && !serverDown && (
          <span className={`badge ${stale ? 'badge--warning' : 'badge--ok'}`}>
            <span className="dot" /> {stale ? `נתונים לא עדכניים (${age} שנ׳)` : `עודכן לפני ${age} שנ׳`}
          </span>
        )}
        <span className="clock">{now.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
    </header>
  );
}
