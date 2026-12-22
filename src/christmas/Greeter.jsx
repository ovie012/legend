import { useEffect, useRef, useState } from 'react';
import { avatarStage, foundEggs } from '../components/avatarStage';
import { useSeason } from './season';
import { bubbles } from './greetings';

// The season's version of the bubble by his head (AvatarEggs.jsx Hint): a new greeting about every 20 seconds while the
// top of the page is in view. It waits while he dances or reacts, on a hidden tab and once the page is scrolled down.
const FIRST = 3.5;     // seconds after he appears, as the everyday hint
const EVERY = 20;      // from one bubble to the next
const STAY = 6;

export default function Greeter() {
  const { day, now: year } = useSeason();
  const ref = useRef(null);
  const [say, setSay] = useState(null);      // { id, psst } or { id, text }
  const touch = window.matchMedia('(hover: none)').matches;

  useEffect(() => {
    const next = bubbles(day);
    let raf = 0; let due = 0; let until = 0; let n = 0;
    const hide = () => { until = 0; setSay(null); };
    const tick = (time) => {
      raf = requestAnimationFrame(tick);
      const h = avatarStage.head;
      const here = avatarStage.present && h.on && window.scrollY < window.innerHeight * 0.35;
      if (!here) { if (until) hide(); if (!n) due = 0; return; }
      if (!due) due = time + FIRST * 1000;
      if (until) {
        // a move he starts now has the stage to itself (his hello comes with the first bubble, as it always did)
        if (time > until || (avatarStage.doing && avatarStage.doing !== 'greet')) return hide();
        const el = ref.current; if (!el) return;
        // beside his head, kept inside the window (the same place as the everyday hint)
        const w = el.offsetWidth; const vw = document.documentElement.clientWidth;
        const x = Math.min(Math.max(h.x + 40, 12), vw - w - 12);
        el.style.transform = `translate(${x}px, ${Math.max(h.y - el.offsetHeight - 70, 84)}px)`;
        el.style.setProperty('--tail', `${Math.min(Math.max(h.x - x, 18), w - 18)}px`);
      } else if (time >= due && (!avatarStage.doing || (!n && avatarStage.doing === 'greet'))) {
        n += 1; until = time + STAY * 1000; due = time + EVERY * 1000;
        setSay({ id: n, ...next(year, foundEggs().length) });
      }
    };
    raf = requestAnimationFrame(tick);
    // back on the tab: a short breath before he speaks again
    const back = () => { if (!document.hidden && n) due = Math.max(due, performance.now() + 2000); };
    document.addEventListener('visibilitychange', back);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', back); setSay(null); };
  }, [day, year]);

  if (!say) return null;
  // screen readers hear the first one only
  return (
    <div key={say.id} ref={ref} className="av-hint" {...(say.id === 1 ? { role: 'status' } : { 'aria-hidden': true })}>
      <span>{say.psst ? `Psst… ${touch ? 'tap' : 'click'} me 3 times` : say.text}</span>
    </div>
  );
}
