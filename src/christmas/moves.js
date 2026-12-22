// The festive days' own moves: boxing on 26 December (boxing.js), giving presents on 25 December (gifting.js). Their code
// and their clips are fetched on that day only. On every other day today() is null and everything here does nothing.
import { season } from './season';

const DAYS = { christmas: () => import('./gifting'), boxing: () => import('./boxing') };
const WAIT = 6000;          // the first hello waits this long for the day's moves, then he says it his everyday way
const sets = {}; const loading = {};
let asked = 0;

export function loadDayMoves() {
  const day = season.day;
  if (!DAYS[day]) return Promise.resolve();
  if (!loading[day]) {
    asked = performance.now();
    loading[day] = DAYS[day]().then((m) => m.load()).then((set) => { sets[day] = set; })
      .catch(() => { setTimeout(() => { delete loading[day]; }, 5000); });     // offline: his everyday moves, try again later
  }
  return loading[day];
}
export const today = () => sets[season.day] ?? null;
export const dayPending = () => !!DAYS[season.day] && !sets[season.day] && performance.now() - asked < WAIT;

// a move of the festive days by name ({ clip, duration, full, room }), also just after midnight while it still plays
export const dayMove = (name) => sets.boxing?.moves[name] ?? sets.christmas?.moves[name];
// what he does today instead of `name`: `name` itself on every other day, and for what has to stay (glasses, outfit twirl)
// small = in the corner badge, the companion's window or on the card: only moves that fit there
export const swapMove = (name, small = false) => today()?.swap(name, small) ?? name;
