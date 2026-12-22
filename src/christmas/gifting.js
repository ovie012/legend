// 25 December: he gives presents. Three moves, and a present made in code that he holds out, tosses or puts down, with both
// hands on it. Clips: designs/avatar-work/scripts/gift_moves.py and gift_pack.sh, on his own skeleton. Fetched on that day only (moves.js).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import url from '../assets/3d/legend_anims_gifts.glb?url';
import { ACTIONS, GROUPS } from '../components/avatarActions';
import { clipStore } from '../components/avatarClipStore';
import { breathe, faceFor, loadClips, shuffler, stitch } from './stitch';
import { gust } from './season';

const { clamp, lerp } = THREE.MathUtils;
const MOVES = {
  giftOffer: { pieces: [{ clip: 'giftOffer' }] },
  giftToss: { pieces: [{ clip: 'giftToss' }] },
  // on Home the snow is the ground, so he bends less there than on the 404's floor
  giftDown: { pieces: [{ clip: 'giftDown' }], floor: [{ clip: 'giftDownFloor' }], full: true },
};
const warm = { grin: 0.8, squint: 0.3 }; const joy = { grin: 1, jaw: 0.25, squint: 0.35 };
const PUT = [[0.4, { grin: 0.4, gazeY: 0.5 }], [1.6, { grin: 0.3, gazeY: 0.3 }], [2.3, warm], [2.7, joy], [3.4, warm]];
const FACES = {
  giftOffer: [[0.3, { grin: 0.4, gazeY: 0.5 }], [0.8, { grin: 0.5, gazeY: 0.5 }], [1.3, warm], [2.2, joy], [2.8, joy], [3.4, warm]],
  giftToss: [[0.3, { grin: 0.4, gazeY: 0.5 }], [0.85, { grin: 0.4, squint: 0.3 }], [1.15, { jaw: 0.4, grin: 0.7, eyeOpen: 0.2 }], [1.6, joy], [2.2, warm]],
  giftDown: PUT, giftDownFloor: PUT,
};

/* ---------- the hold ----------
   How his hand lies on the side of the box, measured on his real skin (designs/christmas-site/checks/real/moves/fit.mjs) in
   the hand's own frame: x to the thumb, y from the wrist to the knuckles, p out of the palm. The heel of the hand, the thumb
   and the fingertips touch, nothing goes in. The clips are made with the same numbers (designs/avatar-work/scripts/
   gift_moves.py): change both or neither. */
const SIZE = 0.26;
const HOLD = (() => {
  const n = new THREE.Vector3(-0.1564, -0.1564, 0.9752).normalize();
  const f = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
  const u = new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x); u.addScaledVector(f, -u.dot(f)).normalize();
  const tilt = THREE.MathUtils.degToRad(9);           // his fingers point up a little along the side
  return { middle: n.clone().multiplyScalar(0.0461 + SIZE * 0.51 + 0.001).addScaledVector(f, 0.142).addScaledVector(u, 0.004),
    side: n, ahead: f.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(u, -Math.sin(tilt)), up: f.clone().multiplyScalar(Math.sin(tilt)).addScaledVector(u, Math.cos(tilt)) };
})();
const CURL = { hold: [-0.1, -0.209, -0.246, -0.239, -0.154], open: [-0.1, -0.15, -0.15, -0.12, -0.1] };
const LET_GO = { giftOffer: 2.15, giftToss: 1.14, giftDown: 1.72 };          // seconds: his hands leave the sides
// his fingers while he gives (thumb to little finger), or nothing: the page's own hand pose
const fingers = (name, t) => (LET_GO[name] === undefined ? null : t < LET_GO[name] + 0.12 ? CURL.hold : CURL.open);

/* ---------- the present ---------- */
const PAPER = '#14513f'; const RIBBON = '#f5b544';
// a flat ribbon along a curve: width across z, a little thickness
function ribbon(points, width, thick = 0.022, end = 1) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))); const N = 36; const pos = []; const idx = []; const p = new THREE.Vector3(); const t = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    curve.getPoint(i / N, p); curve.getTangent(i / N, t); const nx = -t.y; const ny = t.x; const l = Math.hypot(nx, ny) || 1; const w = width / 2 * lerp(1, end, i / N);
    for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) pos.push(p.x + nx / l * thick / 2 * a, p.y + ny / l * thick / 2 * a, p.z + w * b);
    if (i < N) for (let k = 0; k < 4; k++) { const a = i * 4 + k; const b = i * 4 + (k + 1) % 4; idx.push(a, b, a + 4, b, b + 4, a + 4); }
  }
  idx.push(0, 2, 1, 0, 3, 2); const e = N * 4; idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g = g.toNonIndexed(); g = toCreasedNormals(g, 0.7); return g;
}
// 1 = the width of the box; its middle is at 0
function makePresent(paint) {
  const g = new THREE.Group();
  const paper = new THREE.MeshPhysicalMaterial({ name: 'giftPaper', color: PAPER, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.4, emissive: PAPER, emissiveIntensity: 0.25 });
  const satin = new THREE.MeshPhysicalMaterial({ name: 'giftRibbon', color: RIBBON, roughness: 0.35, sheen: 0.6, sheenColor: new THREE.Color('#fff2c8'), emissive: RIBBON, emissiveIntensity: 0.22, side: THREE.DoubleSide });
  const add = (geo, mat, x = 0, y = 0, z = 0, turn = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = turn; m.frustumCulled = false; g.add(m); return m; };
  const box = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
  add(box(1, 0.8, 1, 0.03), paper, 0, -0.07);
  add(box(1.07, 0.2, 1.07, 0.03), paper, 0, 0.38);
  for (const turn of [0, Math.PI / 2]) { add(box(1.016, 0.816, 0.18, 0.008), satin, 0, -0.07, 0, turn); add(box(1.086, 0.216, 0.18, 0.008), satin, 0, 0.38, 0, turn); }
  // the bow: two loops, two smaller ones across them, two tails lying on the lid, and the knot
  const loop = (k) => [[0, 0, 0], [0.16 * k, 0.17 * k, 0], [0.36 * k, 0.25 * k, 0], [0.44 * k, 0.14 * k, 0], [0.3 * k, 0.03, 0], [0, 0.01, 0]];
  for (const turn of [0, Math.PI]) { add(ribbon(loop(1), 0.17), satin, 0, 0.5, 0, turn - 0.35); add(ribbon(loop(0.8), 0.15), satin, 0, 0.505, 0, turn + 0.95); }
  for (const turn of [-0.95, -2.2]) add(ribbon([[0, 0.02, 0], [0.18, 0.05, 0], [0.36, 0.015, 0], [0.5, 0.01, 0]], 0.13, 0.018, 1.15), satin, 0, 0.5, 0, turn);
  add(new THREE.SphereGeometry(0.085, 20, 14).scale(1.15, 0.8, 1.15), satin, 0, 0.545);
  paint?.(paper); paint?.(satin);
  g.visible = false;
  return g;
}

const grow = (u) => { const x = clamp(u, 0, 1); return x * (2 - x); };          // no bounce: it would push into his hands
const at = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

// Puts the present where the move has it, `t` seconds in (of `end`), with the ground at `ground` metres. Called after his
// bones are set; hides it when he is not giving.
export function presentFor(c, paint) {
  const present = makePresent(paint); c.root.add(present);
  const hands = ['Right', 'Left'].map((s) => ({ s, wrist: c.bone(`${s}Hand`), middle: c.bone(`${s}HandMiddle1`), index: c.bone(`${s}HandIndex1`), pinky: c.bone(`${s}HandPinky1`) }));
  const [w, x, y, p, q, mid, side, ahead, up] = Array.from({ length: 9 }, () => new THREE.Vector3()); const M = new THREE.Matrix4();
  const from = new THREE.Vector3(); const face = new THREE.Quaternion(); const flat = new THREE.Quaternion(); const spin = new THREE.Quaternion(); const turn = new THREE.Euler();
  let last = 0; let gone = false; let puffed = false; let cut = 0;
  const here = (bone, v) => c.root.worldToLocal(bone.getWorldPosition(v));
  // where his two hands hold it: each hand says where the middle of the box is and how it is turned, and the two agree
  function inHands() {
    mid.set(0, 0, 0); side.set(0, 0, 0); ahead.set(0, 0, 0); up.set(0, 0, 0);
    for (const h of hands) {
      here(h.wrist, w); here(h.middle, y).sub(w).normalize(); here(h.index, x).sub(here(h.pinky, q)); x.addScaledVector(y, -x.dot(y)).normalize();
      p.crossVectors(x, y); if (h.s === 'Left') p.negate();
      const put = (v, out, k = 1) => out.addScaledVector(x, v.x * k).addScaledVector(y, v.y * k).addScaledVector(p, v.z * k);
      mid.add(w); put(HOLD.middle, mid); put(HOLD.side, side, h.s === 'Left' ? -1 : 1); put(HOLD.ahead, ahead); put(HOLD.up, up);
    }
    from.copy(mid).multiplyScalar(0.5);
    up.normalize(); side.addScaledVector(up, -side.dot(up)).normalize(); ahead.crossVectors(side, up);
    face.setFromRotationMatrix(M.makeBasis(side, up, ahead));
  }
  // free: seconds since his hands let go of it
  const MODES = {
    // towards the visitor
    giftOffer(t, free) {
      const u = at(free, 0.05, 0.9); const go = u * u * (3 - 2 * u);
      present.position.set(from.x, from.y + 0.2 * go, from.z + 0.55 * go);
      present.quaternion.copy(face).multiply(spin.setFromEuler(turn.set(0, go * 0.5, 0)));
      present.scale.setScalar(SIZE * grow(at(t, 0.34, 0.6)) * (1 + 0.08 * at(free, 0.25, 0.75)) * (1 - at(free, 0.75, 0.9)));
      return free > 0.75;
    },
    // up and over to the visitor
    giftToss(t, free) {
      present.position.set(from.x - 0.25 * free, from.y + 2.3 * free - 2.3 * free * free, from.z + 1.5 * free);
      const u = Math.max(0, free - 0.08); present.quaternion.copy(face).premultiply(spin.setFromEuler(turn.set(-u * 4, u * 2.5, 0)));
      present.scale.setScalar(SIZE * grow(at(t, 0.32, 0.55)) * (1 - at(free, 0.75, 0.9)));
      return free > 0.75;
    },
    // onto the ground in front of him
    giftDown(t, free, ground, end) {
      const floor = ground + SIZE * 0.47; const fall = Math.max(0, from.y - floor);
      present.position.set(from.x, floor + Math.max(0, fall - 4.9 * free * free), from.z);
      if (!free) present.position.y = Math.max(from.y, floor);
      turn.setFromQuaternion(face, 'YXZ'); turn.x = turn.z = 0; present.quaternion.copy(face).slerp(flat.setFromEuler(turn), at(free, 0, 0.12)); turn.order = 'XYZ';
      present.scale.setScalar(SIZE * grow(at(t, 0.34, 0.6)) * (1 - at(t, end - 0.4, end - 0.25)));
      return t > end - 0.4;
    },
  };
  const give = (name, t, ground, end) => {
    const mode = MODES[name]; const going = !!mode && t < end;
    if (going && t < last) gone = puffed = false;
    last = going ? t : 0;
    if (!going) {
      // cut short by a click: it shrinks away in a puff of snow instead of blinking out
      if (present.visible && !gone && !puffed) { puffed = true; gust(0.6); }
      const now = performance.now(); const dt = Math.min(0.05, (now - (cut || now - 16)) / 1000); cut = now;
      const s = present.visible && !gone ? present.scale.x - SIZE * dt / 0.14 : 0;
      if (s > 0.01) { present.scale.setScalar(s); return; }
      present.visible = false; gone = puffed = false; cut = 0; return;
    }
    cut = 0;
    present.visible = !gone && give.ready;
    if (gone) return;
    c.root.updateWorldMatrix(true, false);
    const free = Math.max(0, t - LET_GO[name]);
    if (!free) inHands();
    const leaving = mode(t, free, ground, end);
    if (leaving && !puffed) { puffed = true; gust(0.6); }
    if (present.scale.x <= 1e-4) { present.scale.setScalar(1e-4); if (puffed) gone = true; }
  };
  return Object.assign(give, { object: present, ready: false });      // ready: the page has prepared its materials
}

export async function load() {
  const src = await loadClips(url);
  const moves = {}; const floor = {};
  for (const [name, m] of Object.entries(MOVES)) {
    const { clip, spans } = stitch(name, m.pieces, src);
    moves[name] = { clip: name, duration: clip.duration, full: !!m.full };
    if (m.floor) { floor[name] = stitch(name, m.floor, src).clip; moves[name].onFloor = floor[name].duration; }
    clipStore[name] = clip; ACTIONS[name] = faceFor(spans, FACES, clip.duration);
    await breathe();
  }
  // presents take the place of his hello and of some of his other moves; the dances and the rest stay
  const close = shuffler(['giftOffer', 'giftToss']); const all = shuffler(['giftOffer', 'giftToss', 'giftDown']); const next = (small) => (small ? close() : all());
  const often = (chance, pick) => { let had = false; return (name, small) => { had = !had || Math.random() < chance - 0.5; return had ? pick(small) : name; }; };
  const pick = { greet: () => 'giftOffer', presentText: close, juggle: () => 'giftToss' };
  const some = { avatarBody: often(0.6, next), emptyClick: often(0.5, close), idle: often(0.6, next), welcomeBack: often(0.6, close) };
  for (const [group, fn] of Object.entries(some)) GROUPS[group].forEach((name) => { pick[name] ??= fn; });
  return {
    id: 'christmas', moves,
    swap: (name, small) => (name in moves ? name : pick[name]?.(name, small) ?? name),
    floor: (name) => floor[name] ?? clipStore[name],
    present: presentFor, fingers,
  };
}
