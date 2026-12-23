import React, { useEffect, useRef } from 'react';

const FEATURES = [
  ['התראות יזומות', 'הודעה אוטומטית כשהכיסוי במגזר יורד מתחת ליעד, או כשאזור נשאר בלי כוחות זמינים.'],
  ['המלצות הקצאה', 'הצעה איזה כלי זמין הכי מתאים לאירוע, לפי מרחק, סוג וציוד. ההחלטה נשארת אצל המוקדן.'],
  ['ניהול ציוד', 'מעקב אחר תקינות ובדיקות של דפיברילטורים וציוד מבצעי נוסף, כולל תזכורות.'],
  ['שחזור אירועים', 'צפייה בתנועת הכוחות על ציר זמן, לצורך תחקיר ולמידה.'],
  ['דוחות אוטומטיים', 'סיכומי משמרת וזמני הגעה לפי מגזר, עם ייצוא ל-PDF ול-Excel.'],
  ['הרשאות לפי תפקיד', 'כל משתמש רואה רק את המגזרים והמידע הרלוונטיים לו.'],
  ['שאלות בקול', 'שאילת שאלות לעוזר בדיבור, בלי להקליד.'],
  ['גרסה לכוחות בשטח', 'אפליקציה למובייל לצוותים ולמפקדים בשטח.']
];

export default function WelcomeModal({ onClose }) {
  const ref = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    const prev = document.activeElement;
    closeRef.current?.focus();
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('modal-open'); prev?.focus?.(); };
  }, [onClose]);

  const print = () => window.print();

  const download = () => {
    const css = `body{font-family:Heebo,Arial,sans-serif;max-width:760px;margin:40px auto;padding:0 24px;color:#111827;line-height:1.7}
      h1{margin:0}h2{font-size:18px;margin:28px 0 8px;color:#1d4ed8}.sub{color:#4b5563;margin-top:4px}
      .modal__actions,.modal__close{display:none}ul{padding-inline-start:20px}.note{background:#fef9c3;padding:10px 14px;border-radius:8px}
      .feature-grid{display:block}.feature strong{display:block}.feature{margin-bottom:10px}.steps li{margin-bottom:6px}`;
    const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>Fleet Command AI – אודות המערכת</title>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;700&display=swap"><style>${css}</style></head>
      <body>${ref.current.innerHTML}</body></html>`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    a.download = 'fleet-command-ai-about.html';
    a.click();
  };

  return (
    <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
        <div className="modal__toolbar">
          <div className="modal__actions">
            <button type="button" className="icon-btn" onClick={print} title="הדפסה או שמירה כ-PDF" aria-label="הדפסה או שמירה כ-PDF">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9V2h12v7" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg>
            </button>
            <button type="button" className="icon-btn" onClick={download} title="שמירה כקובץ" aria-label="שמירה כקובץ">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M7 10l5 5 5-5" /><path d="M12 15V3" /></svg>
            </button>
          </div>
          <button type="button" ref={closeRef} className="icon-btn modal__close" onClick={onClose} aria-label="סגירת החלון">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="modal__body" ref={ref}>
          <div className="modal__hero">
            <span className="modal__logo" aria-hidden="true">✚</span>
            <div>
              <h1 id="welcome-title">Fleet Command AI</h1>
              <p className="sub">מערכת לניטור כוחות הצלה בזמן אמת, עם עוזר AI</p>
            </div>
          </div>

          <p className="lead">
            המערכת מציגה בזמן אמת את פריסת האמבולנסים, האופנועים והאופניים בשטח, ואת מיקום הציוד המבצעי, כמו דפיברילטורים.
            הנתונים מוצגים על מפה, בטבלאות ובמדדי כיסוי לכל מגזר, כך שאפשר לראות בכל רגע איפה כל כלי נמצא והאם כל אזור מכוסה.
          </p>

          <h2>נתונים חיים, בלי רענון</h2>
          <p>
            הנתונים מגיעים משרת backend שאוסף מידע מהשטח בזמן אמת. התקשורת מבוססת WebSocket:
            כל שינוי במיקום או בסטטוס של כלי נשלח מיד ומתעדכן במסך, בלי שצריך לרענן את הדף.
          </p>

          <h2>עוזר AI שמכיר את המערכת</h2>
          <p>
            לשרת מחובר סוכן AI שמכיר את מבנה המערכת ויש לו גישה לנתונים שלה. שואלים אותו בשפה חופשית,
            למשל "איפה נמצא אמבולנס 2417?" או "כמה דפיברילטורים זמינים במגזר מרכז העיר?", ומקבלים תשובה מהירה ומסודרת.
            כל מספר ומיקום בתשובה נשלף ישירות מהנתונים, ולא מנוסח מהזיכרון של המודל.
          </p>

          <h2>תשובות שמסודרות לתצוגה</h2>
          <p>
            המערכת יודעת לפרק כל תשובה של הסוכן לחלקים: משפט תשובה קצר, מספרי מפתח, טבלה שאפשר למיין ולייצא, וסימון של הכלים הרלוונטיים על המפה.
            כך המידע ברור מיד, ואפשר לפעול לפיו מהר.
          </p>

          <h2>איך מתחילים</h2>
          <ol className="steps">
            <li>כתבו שאלה בפאנל "עוזר AI", או בחרו שאלה מהירה.</li>
            <li>לחצו על כלי במפה כדי לקבל את כל הפרטים עליו, או על שורה בטבלה כדי לסמן אותו במפה.</li>
            <li>הכפתור "מפה אמיתית" בפינת המפה מחליף לתצוגה על מפת העיר.</li>
          </ol>

          <h2>פיצ׳רים להרחבה</h2>
          <div className="feature-grid">
            {FEATURES.map(([t, d]) => (
              <div key={t} className="feature"><strong>{t}</strong><span>{d}</span></div>
            ))}
          </div>

          <p className="note">גרסת הדגמה: כל הנתונים במערכת פיקטיביים, והתשובות מגיעות משרת דמה.</p>
        </div>

        <div className="modal__foot">
          <button type="button" className="btn btn--primary" onClick={onClose}>התחלת עבודה</button>
        </div>
      </div>
    </div>
  );
}
