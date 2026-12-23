// כל התקשורת עם השרת במקום אחד. כדי לעבור לשרת האמיתי, משנים רק את BASE (או את ה-proxy ב-vite.config.js).
const BASE = import.meta.env.VITE_API_BASE || '/api';

async function request(path, options = {}) {
  const res = await fetch(BASE + path, { headers: { 'Content-Type': 'application/json' }, ...options });
  if (!res.ok) throw new Error(`שגיאת שרת (${res.status})`);
  return res.json();
}

export const api = {
  sectors: () => request('/sectors'),
  units: () => request('/units'),
  stats: () => request('/stats'),
  events: since => request(`/events?since=${since}`),
  chat: (text, conversationId) => request('/chat', { method: 'POST', body: JSON.stringify({ text, conversationId }) }),
  conversations: () => request('/conversations'),
  conversation: id => request(`/conversations/${id}`),
  deleteConversation: id => request(`/conversations/${id}`, { method: 'DELETE' })
};
