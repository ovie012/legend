// 26 December: he boxes. Single moves take the place of his everyday ones, and where he used to dance (3 quick clicks, the
// idle dance, the 404) he plays a sequence of several, with his whole body in view. Clips: Mixamo, on his own skeleton
// (designs/avatar-work/scripts/boxing_pack.sh). Fetched on that day only (moves.js).
import url from '../assets/3d/legend_anims_boxing.glb?url';
import { ACTIONS, GROUPS } from '../components/avatarActions';
import { clipStore } from '../components/avatarClipStore';
import { breathe, faceFor, loadClips, shuffler, stitch } from './stitch';

// one clip each, without the pauses at its ends (seconds inside the clip)
const P = {
  bounce: { clip: 'idle' }, bob: { clip: 'idle', from: 0.2, to: 1.3 },
  jab: { clip: 'leadJab', from: 0.05, to: 1.15 }, jabCross: { clip: 'jabCross', from: 0.05, to: 1.4 },
  hook: { clip: 'hook', from: 0.05, to: 1 }, body: { clip: 'bodyJabCross', from: 0.05, to: 1.35 },
  uppercut: { clip: 'boxing', from: 0.12, to: 1.3 },
  block: { clip: 'centerBlock', from: 0.08, to: 1.35 }, dodge: { clip: 'dodgingRight', from: 0.12, to: 1.12, blend: 0.3 },
  taunt: { clip: 'taunt', from: 0.08, to: 1.42 }, flex: { clip: 'taunt2', from: 0.55, to: 3 }, flexAlone: { clip: 'taunt2', from: 0.55, to: 3, back: 1 },
  flurry: { clip: 'comboPunch', from: 0.12, to: 2.8 }, head: { clip: 'punchCombo', from: 0.32, to: 1.75 },
  elbow: { clip: 'punchToElbowCombo', to: 4.5, held: true, blend: 0.32 }, knee: { clip: 'flyingKneePunchCombo', from: 0.12, to: 2.62, held: true, blend: 0.35 },
  rope: { clip: 'jumpingRope', blend: 0.3 }, speedbag: { clip: 'speedbag', to: 3.3, blend: 0.35 },
  warm: { clip: 'warmingUp', to: 2 }, weave: { clip: 'warmingUp', from: 2.35, to: 5.9, speed: 1.15, blend: 0.35 },
  win: { clip: 'victory', from: 0.12, to: 3.75, speed: 1.25, blend: 0.45 },
};

const MOVES = {
  // punches
  boxJab: ['jab', 'bob'], boxJabCross: ['jabCross', 'bob'], boxHook: ['hook', 'bob'], boxBody: ['body', 'bob'], boxUppercut: ['uppercut', 'bob'],
  // on his feet
  boxBounce: ['bounce'], boxBlock: ['block'], boxDodge: ['bob', 'dodge'], boxTaunt: ['taunt'], boxFlex: ['flexAlone'],
  boxWarmUp: ['warm', 'weave'], boxSpeedbag: ['speedbag'], boxRope: ['rope'], boxWin: ['win'],
  // short strings that stay close enough for the small views
  boxHello: ['bob', 'jabCross', 'taunt'], boxFlurry: ['flurry'], boxHead: ['head'],
};
// in place of the dances. The knockout is the rare one: its leap needs room above him
const SEQUENCES = {
  seqFlurry: ['bob', 'jab', 'flurry', 'taunt', 'bob'],
  seqCounter: ['block', 'dodge', 'body', 'uppercut', 'flex'],
  seqElbow: ['jabCross', 'elbow', 'bob', 'taunt'],
  seqWeave: ['weave', 'hook', 'uppercut', 'flurry', 'win'],
  seqTraining: ['rope', 'rope', 'speedbag', 'head', 'bob'],
  seqKnockout: ['taunt', 'head', 'hook', 'knee', 'win'],
};
const OFTEN = ['seqFlurry', 'seqCounter', 'seqElbow', 'seqWeave', 'seqTraining'];
const LEAP = [0.5, 1.6, 0.95];       // seconds inside the knee clip when he is in the air, and the room he needs, metres

// faces: [seconds into the clip, pose] (channels of avatarActions.js)
const calm = { scowl: 0.2, squint: 0.25, grin: 0.25 }; const hit = { scowl: 0.6, squint: 0.35, jaw: 0.3, pucker: 0.25 }; const cheeky = { grin: 0.9, jaw: 0.15, squint: 0.3 };
const punches = (...at) => [[0.1, calm], ...at.flatMap((t) => [[t - 0.14, calm], [t, hit]]), [at.at(-1) + 0.35, calm]];
const FACES = {
  idle: [[0.2, calm], [1.1, { grin: 0.45, squint: 0.25 }], [2, calm]],
  leadJab: punches(0.49), jabCross: punches(0.41, 0.66), hook: punches(0.42), bodyJabCross: punches(0.38, 0.72), boxing: punches(0.72),
  centerBlock: [[0.15, calm], [0.44, { scowl: 0.4, press: 0.6, blinkL: 0.6, blinkR: 0.6 }], [0.75, { scowl: 0.4, press: 0.5, blinkL: 0.3, blinkR: 0.3 }], [1.1, { grin: 0.6, squint: 0.3 }]],
  dodgingRight: [[0.2, { eyeOpen: 0.4, jaw: 0.35, pucker: 0.2 }], [0.6, { eyeOpen: 0.4, jaw: 0.3 }], [1, { grin: 0.8, squint: 0.3 }]],
  taunt: [[0.2, calm], [0.5, cheeky], [1.2, cheeky]],
  taunt2: [[0.6, { grin: 0.4 }], [1.1, { scowl: 0.5, press: 0.6, squint: 0.4 }], [2.1, { scowl: 0.5, press: 0.6, squint: 0.4 }], [2.6, cheeky]],
  comboPunch: punches(0.54, 1.08, 1.62, 1.9, 2.2, 2.45), punchCombo: punches(0.62, 0.84, 1.18, 1.4),
  punchToElbowCombo: punches(0.55, 1, 1.5, 2.7, 3.3, 4),
  flyingKneePunchCombo: [[0.3, calm], [0.6, { eyeOpen: 0.3, jaw: 0.5, scowl: 0.4 }], [1.2, { scowl: 0.7, jaw: 0.7 }], [1.75, { press: 0.7, squint: 0.6, scowl: 0.4 }], [2.4, calm]],
  jumpingRope: [[0.3, { grin: 0.45, pucker: 0.1 }], [1.3, { jaw: 0.15, grin: 0.4 }], [2.3, { grin: 0.45 }]],
  speedbag: [[0.3, calm], [1.6, { grin: 0.5, squint: 0.3 }], [3, calm]],
  warmingUp: [[0.3, { grin: 0.4 }], [1.8, { grin: 0.4 }], [2.8, calm], [3.4, { eyeOpen: 0.25, jaw: 0.2 }], [4.6, { eyeOpen: 0.25, jaw: 0.2 }], [5.6, { grin: 0.7, squint: 0.3 }]],
  victory: [[0.4, { squint: 0.4, press: 0.3 }], [0.85, { jaw: 0.8, grin: 1, squint: 0.4 }], [2.8, { jaw: 0.6, grin: 1, squint: 0.4 }], [3.5, { grin: 0.8, squint: 0.3 }]],
};

// which boxing move stands in for which everyday one
const HITS = ['boxJab', 'boxJabCross', 'boxHook', 'boxBody', 'boxUppercut', 'boxHead', 'boxFlurry', 'boxTaunt'];
const POOLS = {
  greet: ['boxHello'], juggle: ['boxSpeedbag'], surprised: ['boxDodge'], bugEyes: ['boxBlock'], presentText: ['boxBounce', 'boxJabCross', 'boxHook', 'boxBody'],
  lookAround: ['boxBounce'], cheer: ['boxWin'], shy: ['boxBlock', 'boxDodge'],
};
const GROUP_POOLS = {
  avatarBody: HITS, avatarFace: ['boxBlock', 'boxDodge'], emptyClick: [...HITS, 'boxBlock', 'boxDodge', 'boxFlex'],
  goodbye: ['boxWin', 'boxTaunt', 'boxFlex'], welcomeBack: ['boxHello', 'boxFlurry', 'boxTaunt'], idle: ['boxWarmUp', 'boxRope', 'boxSpeedbag', 'boxBounce', 'boxFlex'],
  funnyFace: ['boxTaunt', 'boxFlex', 'boxBounce'],
};

export async function load() {
  const src = await loadClips(url);
  const moves = {}; const floor = {};
  const all = { ...MOVES, ...SEQUENCES };
  const build = (name, reach) => stitch(name, all[name].map((p) => P[p]), src, reach);
  for (const name of Object.keys(all)) {
    const full = name in SEQUENCES;
    const { clip, spans } = build(name, full ? 0.7 : 0.25);
    const move = moves[name] = { clip: name, duration: clip.duration, full };
    const knee = spans.find((s) => s.clip === 'flyingKneePunchCombo');
    if (knee) move.room = [knee.start + LEAP[0] - knee.from, knee.start + LEAP[1] - knee.from, LEAP[2]];
    clipStore[name] = clip; ACTIONS[name] = faceFor(spans, FACES, clip.duration);
    await breathe();
  }
  const pick = { dance: null }; const bag = shuffler(OFTEN); let since = 0;
  // every fifth or sixth sequence is the knockout
  pick.dance = () => { since += 1; if (since > 4 && Math.random() < 0.6) { since = 0; return 'seqKnockout'; } return bag(); };
  for (const [k, list] of Object.entries(POOLS)) pick[k] = shuffler(list);
  for (const [group, list] of Object.entries(GROUP_POOLS)) { const next = shuffler(list); GROUPS[group].forEach((name) => { pick[name] ??= next; }); }
  GROUPS.dance.forEach((name) => { pick[name] = pick.dance; });
  pick.shuffling = pick.waveHipHopDance = pick.dance;       // the 404's two extra dances
  return {
    id: 'boxing', moves, docked: 'boxBounce',
    swap: (name) => pick[name]?.() ?? name,
    // the same move with his full steps, for the 404's floor
    floor: (name) => (floor[name] ??= build(name, 1).clip),
    hits: HITS,
  };
}
