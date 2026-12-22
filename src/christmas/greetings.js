// What the loading screen and the bubble by his head say in the season (the plan, section 8). `day` and `year` come
// from season.js: season | christmas | boxing | newyear, and the calendar year. The first of each list is the day's main one.
const WORDS = {
  season: ["Season's greetings!", 'Happy holidays!', "'Tis the season!", 'Merry and bright!', 'Let it snow!', 'Peace and joy to you',
    'Warm winter wishes', 'Good tidings to you', 'Eat, drink and be merry!', 'Stay warm and cosy'],
  christmas: ['Merry Christmas!', 'Have a jolly Christmas!', 'Ho ho ho, Merry Christmas!', 'Wishing you a very Merry Christmas', 'Christmas is here!'],
  boxing: ["It's Boxing Day!", 'Happy Boxing Day!', "Gloves on, it's Boxing Day!", 'Boxing Day: I came dressed for it', 'Round two of the leftovers?'],
  newyear: ['Happy New Year!', 'Have a great New Year!', 'Cheers to {year}!', 'New year, new builds!', 'Wishing you a brilliant New Year'],
};
const curly = (s) => s.replace(/'/g, '’');
export const greeting = (day, i, year) => { const list = WORDS[day] ?? WORDS.season; return curly(list[i % list.length].replace('{year}', year)); };

// The loading screen has time for one: the main greeting first, the next one the next time it shows (this visit only).
const KEY = 'xmas-loader';
let shown = null;
export function loaderGreeting(day, year) {
  if (shown?.day !== day) {
    let i = 0;
    try { const last = JSON.parse(sessionStorage.getItem(KEY)); if (last?.day === day) i = last.i + 1; } catch { /* storage blocked */ }
    shown = { day, i };
    try { sessionStorage.setItem(KEY, JSON.stringify(shown)); } catch { /* storage blocked */ }
  }
  return greeting(day, shown.i, year);
}

// The bubble carries on from the loading screen's greeting. `psst` = the turn for "click me 3 times": the 2nd bubble,
// then every 5th, while the visitor has found no Easter egg.
export function bubbles(day) {
  let i = shown?.day === day ? shown.i + 1 : 0; let turn = 0;
  return (year, eggs) => { turn += 1; return !eggs && turn % 5 === 2 ? { psst: true } : { text: greeting(day, i++, year) }; };
}
