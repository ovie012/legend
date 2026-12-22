// His Boxing Day gloves (26 December only): red leather, white cuffs, made in code like the hat and worn on his two hand
// bones. Sizes are centimetres in the hand's own frame, measured on him: x = towards the thumb, y = wrist to knuckles,
// z = towards the palm. The cuff goes over the end of the sleeve (and his watch).
import * as THREE from 'three';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const SIDES = 48;
// rings of points joined into one skin; ring(t, a) gives the point at t along it and angle a round it
function skin(rings, sides, at) {
  const pos = []; const uv = []; const idx = []; const p = new THREE.Vector3();
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= sides; i++) {
    at(j / rings, (i / sides) * Math.PI * 2, p); pos.push(p.x, p.y, p.z); uv.push((i / sides) * 4, (j / rings) * 4);
    if (j < rings && i < sides) { const a = j * (sides + 1) + i; const b = a + sides + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  // the skin closes on itself: the first and last point of a ring share one normal
  const n = g.attributes.normal; const v = new THREE.Vector3(); const w = new THREE.Vector3();
  for (let j = 0; j <= rings; j++) { const a = j * (sides + 1); const b = a + sides; v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

// the padded fist: two soft blocks (knuckles, back of the hand) melted together, seen from a point inside
const BLOCKS = [[[-0.7, 12, 2.6], [8.4, 7.6, 7.7], 2.5], [[0.3, 7, 0.8], [6.9, 5.6, 6.3], 2.3]];
const MELT = 3.2;
const inside = (x, y, z) => {
  const d = BLOCKS.map(([c, r, n]) => (((Math.abs(x - c[0]) / r[0]) ** n + (Math.abs(y - c[1]) / r[1]) ** n + (Math.abs(z - c[2]) / r[2]) ** n) ** (1 / n) - 1) * 6.5);
  const h = clamp(0.5 + (0.5 * (d[1] - d[0])) / MELT, 0, 1);
  // the crease where the fingers fold back towards the palm
  const fold = 0.55 * Math.exp(-(((y - 6.6) / 1.5) ** 2)) * smoothstep(z, 2.5, 6);
  return lerp(d[1], d[0], h) - MELT * h * (1 - h) + fold;
};
const CORE = [-0.5, 9.2, 1.6];
const fist = () => skin(44, SIDES, (t, a, p) => {
  const f = t * Math.PI; const dx = Math.sin(f) * Math.cos(a); const dy = -Math.cos(f); const dz = -Math.sin(f) * Math.sin(a);
  let lo = 0; let hi = 16;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (inside(CORE[0] + dx * m, CORE[1] + dy * m, CORE[2] + dz * m) < 0) lo = m; else hi = m; }
  p.set(CORE[0] + dx * lo, CORE[1] + dy * lo, CORE[2] + dz * lo);
});

const THUMB = new THREE.CatmullRomCurve3([[5.2, 3.4, 1.4], [7.6, 6.6, 3.4], [8.3, 10, 5.4], [7.1, 13, 7.6]].map((a) => new THREE.Vector3(...a)));
const thumb = () => {
  const c = new THREE.Vector3(); const T = new THREE.Vector3(); const n = new THREE.Vector3(); const b = new THREE.Vector3(); const out = new THREE.Vector3(1, 0, -0.4).normalize();
  return skin(26, 28, (t, a, p) => {
    THUMB.getPoint(t, c); THUMB.getTangent(t, T); n.crossVectors(T, out).normalize(); b.crossVectors(n, T);
    const r = lerp(2.9, 3.25, t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.72) / 0.28) ** 2)) * Math.sqrt(Math.min(1, t / 0.12 + 0.02));
    p.copy(c).addScaledVector(n, Math.cos(a) * r).addScaledVector(b, -Math.sin(a) * r * 0.92);
  });
};

// a turned part (cuff, strap, piping): [radius, height] pairs, a little flatter from palm to back, centred on his sleeve
const turned = (profile) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), SIDES).scale(1, 1, 0.95).translate(0.4, 0, 0.6);
const CUFF = [[6.2, 5.6], [6.75, 5.1], [6.95, 3], [7.2, 0.6], [7.35, -1.5], [7.3, -2.3], [6.95, -2.6], [6.6, -2.3], [6.2, -2], [5, -1.9], [3, -1.9], [0, -1.9]];   // down the outside, then the padded lining round his wrist
const STRAP = [[6.95, 0.1], [7.45, 0.25], [7.5, 0.6], [7.35, 2.9], [7.28, 3.2], [6.8, 3.35]];
const PIPING = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [6.55 + Math.cos(a) * 0.42, 5.5 + Math.sin(a) * 0.42]; });

let shapes = null;     // shared by both hands and both outfits
const build = () => {
  shapes ??= [fist(), thumb(), turned(CUFF), turned(STRAP), turned(PIPING)];
  const red = new THREE.MeshPhysicalMaterial({ name: 'gloveRed', color: '#c4121f', roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35 });
  const white = new THREE.MeshStandardMaterial({ name: 'gloveWhite', color: '#f4f1ea', roughness: 0.62, side: THREE.DoubleSide });
  const trim = new THREE.MeshStandardMaterial({ name: 'gloveTrim', color: '#8d0c16', roughness: 0.5 });
  return [red, red, white, red, trim].map((mat, i) => [shapes[i], mat]);
};

// Fingers drawn in, at the bone itself: some moves (the 404's) set the fingers' size every frame.
const draw = (f, on) => {
  if (on) f.updateMatrix = function small() { this.scale.setScalar(0.3); THREE.Object3D.prototype.updateMatrix.call(this); };
  else { delete f.updateMatrix; f.scale.setScalar(1); }
};

// `paint(material)`: the character's own fade, so the gloves disappear below his bust exactly as his sleeves do.
// `watch`: off his wrist while they are on.
// Returns { show(on) }: he puts them on (fingers drawn in, so none can poke through) or takes them off.
export function makeGloves(bone, watch, paint) {
  const parts = build();
  const at = (n) => bone(n).getWorldPosition(new THREE.Vector3());
  const hands = ['Left', 'Right'].map((side) => {
    const hand = bone(`${side}Hand`); if (!hand || !bone(`${side}HandMiddle1`)) return null;
    const wrist = at(`${side}Hand`);
    const y = at(`${side}HandMiddle1`).sub(wrist).normalize();
    const x = at(`${side}HandIndex1`).sub(at(`${side}HandPinky1`)); x.addScaledVector(y, -x.dot(y)).normalize();
    const z = new THREE.Vector3().crossVectors(x, y);           // the left hand is the right one mirrored
    const g = new THREE.Group(); g.name = `glove${side}`;
    for (const [geo, mat] of parts) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; g.add(m); }
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    g.position.copy(wrist); g.scale.set(0.01, 0.01, side === 'Left' ? -0.01 : 0.01);
    g.updateMatrixWorld(true); hand.attach(g); g.visible = false;
    return { g, fingers: ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].map((f) => bone(`${side}Hand${f}1`)).filter(Boolean) };
  }).filter(Boolean);
  if (paint) new Set(parts.map(([, mat]) => mat)).forEach(paint);
  let worn = false;
  return { show(on) { if (on === worn) return; worn = on; if (watch) watch.visible = !on; for (const h of hands) { h.g.visible = on; h.fingers.forEach((f) => draw(f, on)); } } };
}
