// The one switch for Christmas. The site is festive from 15 December to 10 January (the visitor's own date) and is its
// normal self on every other day, with nothing to change or deploy on 11 January. The year is worked out from the date,
// so it comes back by itself next December.
import { useSyncExternalStore } from 'react';

const DAY = 86400000;
const listeners = new Set();

const read = () => {
  const d = new Date();
  const m = d.getMonth(); const day = d.getDate();
  const on = (m === 11 && day >= 15) || (m === 0 && day <= 10);
  const year = m === 0 ? d.getFullYear() - 1 : d.getFullYear();
  // the 12 days: gift 1 opens on 25 December, gift 12 on 5 January (all stay open to the end)
  const gifts = on ? Math.max(0, Math.min(12, Math.floor((new Date(d.getFullYear(), m, day) - new Date(year, 11, 25)) / DAY + 0.5) + 1)) : 0;
  // which words he and the loading screen say (greetings.js); 'boxing' also puts his gloves on (gloves.js)
  const words = !on ? '' : m === 11 && day === 25 ? 'christmas' : m === 11 && day === 26 ? 'boxing' : m === 0 && day === 1 ? 'newyear' : 'season';
  let snow = true;
  try { snow = localStorage.getItem('xmas-snow') !== 'off'; } catch { /* storage blocked */ }
  return { on, year, gifts, day: words, now: d.getFullYear(), snow };
};

export let season = typeof window === 'undefined' ? { on: false, year: 0, gifts: 0, day: '', now: 0, snow: false } : read();
const paint = () => { if (typeof document !== 'undefined') document.documentElement.classList.toggle('xmas', season.on); };
paint();

function refresh() {
  const next = read();
  if (Object.keys(next).every((k) => next[k] === season[k])) return;
  season = next; paint();
  listeners.forEach((fn) => fn());
}
// a tab left open past midnight changes too
if (typeof window !== 'undefined') { setInterval(refresh, 60000); document.addEventListener('visibilitychange', refresh); }

export const setSnow = (on) => { try { localStorage.setItem('xmas-snow', on ? 'on' : 'off'); } catch { /* storage blocked */ } season = { ...season, snow: on }; listeners.forEach((fn) => fn()); };
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const SERVER = { on: false, year: 0, gifts: 0, day: '', now: 0, snow: false };
export const useSeason = () => useSyncExternalStore(subscribe, () => season, () => SERVER);
export const giftDay = (n, year = season.year) => new Date(year, 11, 25 + n).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

// a gust of snow (opening a gift, sending a card, the last light on the tree)
export const gust = (power = 1) => window.dispatchEvent(new CustomEvent('legend:gust', { detail: power }));
