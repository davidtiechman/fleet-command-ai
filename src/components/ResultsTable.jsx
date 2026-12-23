import React, { useMemo, useState } from 'react';

export default function ResultsTable({ table, onRowClick, selectedUnitId }) {
  const [sort, setSort] = useState(null); // { key, dir }
  const rows = useMemo(() => {
    if (!sort) return table.rows;
    const num = v => parseFloat(String(v).replace(/[^\d.]/g, ''));
    return [...table.rows].sort((a, b) => {
      const x = a[sort.key], y = b[sort.key];
      const r = !isNaN(num(x)) && !isNaN(num(y)) ? num(x) - num(y) : String(x).localeCompare(String(y), 'he');
      return sort.dir === 'asc' ? r : -r;
    });
  }, [table.rows, sort]);

  const toggle = key => setSort(s => (s?.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));

  const exportCsv = () => {
    const head = table.columns.map(c => c.label).join(',');
    const body = rows.map(r => table.columns.map(c => `"${String(r[c.key] ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + head + '\n' + body], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'results.csv'; a.click();
  };

  return (
    <div className="table-wrap">
      {table.caption && <div className="table-caption">{table.caption}</div>}
      <div className="table-scroll">
        <table className="results">
          <thead>
            <tr>
              {table.columns.map(c => (
                <th key={c.key} scope="col">
                  <button type="button" onClick={() => toggle(c.key)}>
                    {c.label}{sort?.key === c.key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id} onClick={() => onRowClick(r)} className={(r.unitId || r.id) === selectedUnitId ? 'is-selected' : ''}>
                {table.columns.map((c, i) => (
                  <td key={c.key} className={i === 0 ? 'strong' : ''}>
                    {c.key === 'status' ? <span className={`pill pill--${r.statusKey}`}>{r.status}</span> : r[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-foot">
        <span>{rows.length} שורות · לחיצה על שורה מסמנת את הכלי במפה</span>
        <button type="button" className="link" onClick={exportCsv}>ייצוא ל-CSV</button>
      </div>
    </div>
  );
}
