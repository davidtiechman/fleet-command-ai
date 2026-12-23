import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// מפה אמיתית (OpenStreetMap + Leaflet) – חינמית, בלי מפתח API.
// בדמו המיקומים שמורים בקואורדינטות יחסיות 0–100, ולכן ממירים אותן לתחום של ירושלים.
// במערכת האמיתית השרת יחזיר lat/lng אמיתיים, ואת ההמרה הזו פשוט מוחקים.
const WEST = 35.17, EAST = 35.25, NORTH = 31.83, SOUTH = 31.735;
const toLatLng = (x, y) => [NORTH - (y / 100) * (NORTH - SOUTH), WEST + (x / 100) * (EAST - WEST)];
const BOUNDS = L.latLngBounds([SOUTH, WEST], [NORTH, EAST]);

const LETTER = { ambulance: 'א', motorcycle: 'ו', bicycle: 'פ' };
const TYPE_LABEL = { ambulance: 'אמבולנס', motorcycle: 'אופנוע', bicycle: 'אופניים' };
const STATUS_LABEL = { available: 'זמין', busy: 'בקריאה', offline: 'לא פעיל' };
const COVER_STYLE = {
  covered: { color: '#16a34a', fillColor: '#22c55e', fillOpacity: 0.15 },
  borderline: { color: '#ca8a04', fillColor: '#facc15', fillOpacity: 0.25 },
  missing: { color: '#dc2626', fillColor: '#ef4444', fillOpacity: 0.25 }
};

function icon(u, on, dim, selected) {
  const size = on ? 32 : 24;
  return L.divIcon({
    className: 'lpin-wrap',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div class="lpin lpin--${u.status}${on ? ' lpin--on' : ''}${dim ? ' lpin--dim' : ''}${selected ? ' lpin--selected' : ''}">${LETTER[u.type]}${on ? `<span class="lpin__label">${u.id}</span>` : ''}</div>`
  });
}

export default function RealMapView({ sectors, units, current, selectedUnitId, onUnitClick }) {
  const el = useRef(null);
  const mapRef = useRef(null);
  const layers = useRef({ sectors: [], markers: {}, trail: null, point: null });
  const clickRef = useRef(onUnitClick);
  clickRef.current = onUnitClick;

  const map = current?.map || {};
  const highlight = new Set(map.highlightUnitIds || []);
  if (selectedUnitId) highlight.add(selectedUnitId);
  const highlightKey = [...highlight].sort().join(',');
  const coverageKey = JSON.stringify(map.coverage || {});

  // יצירת המפה פעם אחת
  useEffect(() => {
    const m = L.map(el.current, { zoomControl: true, attributionControl: true, preferCanvas: false });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(m);
    m.fitBounds(BOUNDS);
    mapRef.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current);
    return () => { ro.disconnect(); m.remove(); mapRef.current = null; layers.current = { sectors: [], markers: {}, trail: null, point: null }; };
  }, []);

  // מגזרים + צביעת כיסוי
  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    layers.current.sectors.forEach(l => l.remove());
    layers.current.sectors = sectors.map(s => {
      const state = map.coverage?.[s.id];
      const focused = map.focusSectorId === s.id;
      const style = state ? COVER_STYLE[state] : { color: '#475569', fillColor: '#ffffff', fillOpacity: 0.05 };
      const r = L.rectangle([toLatLng(s.x, s.y + s.h), toLatLng(s.x + s.w, s.y)], {
        ...style, weight: focused ? 3 : 1.5, dashArray: focused ? null : '6 5', color: focused ? '#2563eb' : style.color, interactive: false
      }).addTo(m);
      r.bindTooltip(s.name, { permanent: true, direction: 'center', className: 'sector-tip', opacity: 1 });
      return r;
    });
  }, [sectors, coverageKey, map.focusSectorId]);

  // כלים (מתעדכנים בכל רענון נתונים)
  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    const markers = layers.current.markers;
    const dimOthers = highlight.size > 0;
    const seen = new Set();
    for (const u of units) {
      seen.add(u.id);
      const ic = icon(u, highlight.has(u.id), dimOthers && !highlight.has(u.id), selectedUnitId === u.id);
      const ll = toLatLng(u.x, u.y);
      let mk = markers[u.id];
      if (!mk) {
        mk = L.marker(ll, { icon: ic, title: `${TYPE_LABEL[u.type]} ${u.id}`, keyboard: true });
        mk.on('click', () => clickRef.current(mk.unit));
        mk.addTo(m); markers[u.id] = mk;
      } else { mk.setLatLng(ll); mk.setIcon(ic); }
      mk.unit = u;
      mk.setZIndexOffset(highlight.has(u.id) ? 1000 : 0);
      mk.bindTooltip(`${TYPE_LABEL[u.type]} ${u.id} · ${STATUS_LABEL[u.status]}`, { direction: 'top', offset: [0, -14] });
    }
    for (const id of Object.keys(markers)) if (!seen.has(id)) { markers[id].remove(); delete markers[id]; }
  }, [units, highlightKey, selectedUnitId]);

  // מסלול של כלי בודד + נקודת חיפוש ("הקרוב ל...")
  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    layers.current.trail?.remove(); layers.current.trail = null;
    layers.current.point?.remove(); layers.current.point = null;
    const tu = map.trailUnitId && units.find(u => u.id === map.trailUnitId);
    if (tu && tu.trail?.length) {
      layers.current.trail = L.polyline([...tu.trail.map(p => toLatLng(p.x, p.y)), toLatLng(tu.x, tu.y)], { color: '#2563eb', weight: 4, dashArray: '8 6', opacity: 0.75 }).addTo(m);
    }
    if (map.point) {
      layers.current.point = L.circleMarker(toLatLng(map.point.x, map.point.y), { radius: 9, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 })
        .bindTooltip(map.point.name, { permanent: true, direction: 'bottom', offset: [0, 10], className: 'point-tip' }).addTo(m);
    }
  }, [units, map.trailUnitId, map.point?.name]);

  // מיקוד המפה לפי התשובה
  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    if (map.focus) { m.flyTo(toLatLng(map.focus.x, map.focus.y), 15, { duration: 0.8 }); return; }
    if (map.focusSectorId) {
      const s = sectors.find(x => x.id === map.focusSectorId);
      if (s) { m.flyToBounds([toLatLng(s.x, s.y + s.h), toLatLng(s.x + s.w, s.y)], { padding: [30, 30], duration: 0.8 }); return; }
    }
    const pts = units.filter(u => highlight.has(u.id)).map(u => toLatLng(u.x, u.y));
    if (map.point) pts.push(toLatLng(map.point.x, map.point.y));
    if (pts.length > 1) { m.flyToBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: 15, duration: 0.8 }); return; }
    m.flyToBounds(BOUNDS, { duration: 0.8 });
  }, [current?.messageId, sectors.length]);

  return <div className="lmap" ref={el} dir="ltr" aria-label="מפת כוחות (מפה אמיתית)" />;
}
