import React from 'react';

// מפה סכמטית לדמו. במערכת האמיתית מחליפים ברכיב מפה (למשל Leaflet / Mapbox) עם אותם נתונים.
const LETTER = { ambulance: 'א', motorcycle: 'ו', bicycle: 'פ' };
const TYPE_LABEL = { ambulance: 'אמבולנס', motorcycle: 'אופנוע', bicycle: 'אופניים' };
const STATUS_LABEL = { available: 'זמין', busy: 'בקריאה', offline: 'לא פעיל' };

export default function MapView({ sectors, units, current, selectedUnitId, onUnitClick }) {
  const map = current?.map || {};
  const highlight = new Set(map.highlightUnitIds || []);
  if (selectedUnitId) highlight.add(selectedUnitId);
  const dimOthers = highlight.size > 0;
  const trailUnit = map.trailUnitId ? units.find(u => u.id === map.trailUnitId) : null;

  return (
    <section className="map" aria-label="מפת כוחות">
      {sectors.map(s => {
        const state = map.coverage?.[s.id];
        const focused = map.focusSectorId === s.id;
        return (
          <div key={s.id} className={`sector ${state ? `sector--${state}` : ''} ${focused ? 'sector--focus' : ''}`}
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%` }}>
            <span className="sector__name">{s.name}</span>
          </div>
        );
      })}

      {trailUnit && trailUnit.trail?.length > 1 && (
        <svg className="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={[...trailUnit.trail.map(p => `${p.x},${p.y}`), `${trailUnit.x},${trailUnit.y}`].join(' ')} />
        </svg>
      )}

      {map.point && (
        <div className="point" style={{ left: `${map.point.x}%`, top: `${map.point.y}%` }}>
          <span>{map.point.name}</span>
        </div>
      )}

      {units.map(u => {
        const on = highlight.has(u.id);
        return (
          <button key={u.id} type="button"
            className={`pin pin--${u.status} ${on ? 'pin--on' : ''} ${dimOthers && !on ? 'pin--dim' : ''} ${selectedUnitId === u.id ? 'pin--selected' : ''}`}
            style={{ left: `${u.x}%`, top: `${u.y}%` }}
            onClick={() => onUnitClick(u)}
            aria-label={`${TYPE_LABEL[u.type]} ${u.id}, ${STATUS_LABEL[u.status]}`}
            title={`${TYPE_LABEL[u.type]} ${u.id} · ${STATUS_LABEL[u.status]}`}>
            {LETTER[u.type]}
            {on && <span className="pin__label">{u.id}</span>}
          </button>
        );
      })}

      <div className="legend">
        <div><span className="legend__dot pin--available" /> זמין</div>
        <div><span className="legend__dot pin--busy" /> בקריאה</div>
        <div><span className="legend__dot pin--offline" /> לא פעיל</div>
        <small>א אמבולנס · ו אופנוע · פ אופניים</small>
      </div>
    </section>
  );
}
