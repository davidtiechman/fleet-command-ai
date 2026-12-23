import React from 'react';

export default function KpiBar({ stats }) {
  if (!stats) return <footer className="kpibar" />;
  const items = [
    { label: 'אמבולנסים זמינים', s: stats.ambulance },
    { label: 'אופנועים זמינים', s: stats.motorcycle },
    { label: 'אופניים זמינים', s: stats.bicycle }
  ];
  return (
    <footer className="kpibar">
      {items.map(({ label, s }) => (
        <div key={label} className="stat">
          <div><strong>{s.available}</strong> <small>מתוך {s.total} · {s.busy} בקריאה</small></div>
          <span>{label}</span>
        </div>
      ))}
      <div className={`stat ${stats.coverage < stats.coverageTarget ? 'stat--warn' : ''}`}>
        <div><strong>{stats.coverage}%</strong> <small>יעד: {stats.coverageTarget}%</small></div>
        <span>כיסוי המרחב</span>
      </div>
    </footer>
  );
}
