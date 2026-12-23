import React, { useEffect, useState } from 'react';

// מציג טקסט מילה אחרי מילה, כמו תשובה שמוזרמת ממודל AI
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Typewriter({ text, speed = 38, animate = true }) {
  const words = String(text || '').split(/(\s+)/);
  const [count, setCount] = useState(animate && !reduceMotion() ? 0 : words.length);

  useEffect(() => {
    if (!animate || reduceMotion()) { setCount(words.length); return; }
    setCount(0);
    const t = setInterval(() => setCount(c => { if (c >= words.length) { clearInterval(t); return c; } return c + 2; }), speed);
    return () => clearInterval(t);
  }, [text, animate]);

  const done = count >= words.length;
  return (
    <>
      {words.slice(0, count).join('')}
      {!done && <span className="caret" aria-hidden="true" />}
    </>
  );
}
