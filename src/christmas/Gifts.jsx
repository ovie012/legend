/* eslint-disable react/prop-types */
// The 12 Builds of Christmas: one project unwraps each day, 25 December to 5 January. All of the favourites first, then
// his picks from the Projects page, ending with the three Fun Projects. What a visitor has opened is remembered in their own browser.
import { useContext, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import { FiArrowUpRight, FiGift } from 'react-icons/fi';
import { AppContext } from '../AppProvider';
import { giftDay, gust, useSeason } from './season';

// after the favourites, in this order (titles from projectsData in AppProvider)
const THEN = ['Estate IQ', 'Micro Hub', 'Advice App', 'Tip Calculator', 'Age Calculator', 'Valentine Project'];

function useTwelve() {
  const { projects, projectsData } = useContext(AppContext);
  return useMemo(() => {
    const all = projectsData.flatMap((g) => g.projects);
    const list = [...projects, ...THEN.map((t) => all.find((p) => p.title.toLowerCase() === t.toLowerCase())).filter(Boolean)];
    const seen = new Set();
    return [...list, ...all].filter((p) => { const k = p.title.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 12);
  }, [projects, projectsData]);
}

const PAPER = [['#b3172a', '#8c0f20', '#f5b544'], ['#14513f', '#0d3b2e', '#fff3dc'], ['#f3e3c3', '#d9c298', '#b3172a'], ['#1f4d86', '#163a68', '#f5b544']];
const ORDER = [0, 1, 2, 3, 2, 0, 3, 1, 1, 2, 0, 3];
function Box({ n }) {
  const [a, b, r] = PAPER[ORDER[n]]; const k = n % 4;
  const pattern = k === 0 ? Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${i * 30 - 60} 200L${i * 30 + 40} 60`} stroke={r} strokeWidth="5" opacity=".4" />)
    : k === 1 ? Array.from({ length: 24 }, (_, i) => <circle key={i} cx={22 + (i % 6) * 32 + (Math.floor(i / 6) % 2) * 16} cy={88 + Math.floor(i / 6) * 31} r="4.5" fill={r} opacity=".6" />)
      : k === 2 ? Array.from({ length: 12 }, (_, i) => <path key={i} fill={r} opacity=".5" d={`M${36 + (i % 4) * 43 + (Math.floor(i / 4) % 2) * 20} ${82 + Math.floor(i / 4) * 38}l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z`} />) : null;
  return (
    <svg viewBox="0 0 200 204" aria-hidden="true">
      <defs><clipPath id={`xm-box-${n}`}><rect x="16" y="66" width="168" height="134" rx="5" /></clipPath></defs>
      <ellipse cx="100" cy="201" rx="92" ry="7" fill="#0005" />
      <g clipPath={`url(#xm-box-${n})`}>
        <rect x="16" y="66" width="168" height="134" fill={a} />{pattern}
        <rect x="138" y="66" width="46" height="134" fill={b} opacity=".5" /><rect x="87" y="66" width="26" height="134" fill={r} />
        <rect x="104" y="66" width="9" height="134" fill="#0002" /><rect x="16" y="66" width="168" height="11" fill="#0003" />
      </g>
      <g className="xm-lid">
        <rect x="8" y="44" width="184" height="30" rx="5" fill={a} /><rect x="140" y="44" width="52" height="30" rx="5" fill={b} opacity=".5" /><rect x="87" y="44" width="26" height="30" fill={r} />
        <path fill="#fff" d="M10 46C20 34 60 38 84 37H116C150 34 180 36 190 46 194 58 182 60 176 52 166 50 164 62 154 58 146 50 130 52 116 50H84C70 50 62 64 50 58 42 50 30 52 24 58 14 60 6 56 10 46Z" />
        <path fill={r} d="M100 40C70 44 42 32 48 14 56-2 88 8 100 36 112 8 144-2 152 14 158 32 130 44 100 40Z" />
        <path fill="#0003" d="M98 38C80 34 62 28 62 18 70 10 88 20 98 38ZM102 38C120 34 138 28 138 18 130 10 112 20 102 38Z" /><rect x="88" y="26" width="24" height="19" rx="7" fill={r} />
      </g>
    </svg>
  );
}

const KEY = 'xmas-opened';
const readOpened = (year) => { try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v.year === year ? v.gifts : []; } catch { return []; } };

export default function Gifts() {
  const { year, gifts: due } = useSeason();
  const twelve = useTwelve();
  const [opened, setOpened] = useState(() => readOpened(year));
  const [going, setGoing] = useState(-1);
  const [note, setNote] = useState('');
  const section = useRef(null); const tree = useRef(null); const list = useRef(null);
  // the tree lights as you scroll through the section
  const { scrollYProgress } = useScroll({ target: section, offset: ['start 0.75', 'end 0.85'] });
  const light = (v) => { if (tree.current) tree.current.dataset.lit = Math.min(1, 0.12 + v * 0.95).toFixed(3); };
  useMotionValueEvent(scrollYProgress, 'change', light);

  const open = (n) => {
    if (n >= due) { setNote(`No peeking. That one opens on ${giftDay(n, year)}.`); return; }
    setGoing(n); gust(0.5); setNote('');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => {
      setGoing(-1);
      setOpened((was) => { const next = [...new Set([...was, n])]; try { localStorage.setItem(KEY, JSON.stringify({ year, gifts: next })); } catch { /* storage blocked */ } return next; });
      requestAnimationFrame(() => list.current?.children[n]?.querySelector('a')?.focus({ preventScroll: true }));
    }, calm ? 0 : 420);
  };

  const waiting = Array.from({ length: due }, (_, i) => i).filter((i) => !opened.includes(i)).length;
  const status = due === 0 ? `The first one opens on ${giftDay(0, year)}.`
    : waiting ? `${waiting} ${waiting === 1 ? 'is' : 'are'} ready to open now.` : due < 12 ? `All caught up. The next one opens on ${giftDay(due, year)}.` : 'All twelve are open. Thank you for unwrapping them.';

  return (
    <section className="xm-gifts" ref={section} data-stage="gifts" data-stage-mobile="none">
      <div className="xm-gifts-head" data-stage-mobile="works">
        <h2>12 Builds of <span className="hm-accent">Christmas</span></h2>
        <p>One of my projects gets unwrapped each day, from 25 December to 5 January. <strong role="status">{note || status}</strong></p>
      </div>
      <div className="xm-gifts-stage" data-stage-mobile="gifts" aria-hidden="true">
        <div className="xm-tree-spot" data-tree="finale" data-lit="0.12" ref={tree} />
        <div className="xm-man-spot" />
      </div>
      <div className="xm-gifts-body" data-stage-mobile="works">
        <ul className="xm-shelf" ref={list}>
          {twelve.map((p, n) => {
            const isOpen = n < due && opened.includes(n);
            return (
              <li key={p.link}>
                {isOpen ? (
                  <a className="xm-open" href={p.link} target="_blank" rel="noopener noreferrer">
                    <img src={p.src.desktop} alt="" loading="lazy" />
                    <span>{p.title} <FiArrowUpRight aria-hidden="true" /></span>
                  </a>
                ) : (
                  <button type="button" className={`xm-gift ${n < due ? 'is-ready' : 'is-waiting'} ${going === n ? 'is-going' : ''}`} onClick={() => open(n)}
                    aria-label={n < due ? `Open gift ${n + 1}` : `Gift ${n + 1}, opens on ${giftDay(n, year)}`}>
                    <Box n={n} /><span className="xm-tag">{n < due ? 'Open me' : giftDay(n, year)}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <p className="xm-gifts-card"><FiGift aria-hidden="true" /> Know someone who&apos;d smile at this? <Link to="/Card">Send them a card</Link></p>
      </div>
    </section>
  );
}
