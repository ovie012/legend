// Strings pieces of clips together into one new clip: each piece crossfades into the next (both keep moving while they
// mix), so several boxing moves play as one sequence without a download of their own.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const FPS = 30;
const { clamp } = THREE.MathUtils;
const ease = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
export const breathe = () => new Promise((ok) => { setTimeout(ok, 0); });      // lets the page draw between two clips

export async function loadClips(url) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  const hips = gltf.scene.getObjectByName('mixamorigHips');
  gltf.scene.updateMatrixWorld(true);
  const M = hips.parent.matrixWorld.clone();
  return { clips: Object.fromEntries(gltf.animations.map((a) => [a.name, a])), hips: `${hips.name}.position`, M, Minv: M.clone().invert(), nodes: gltf.scene };
}

// where the hips go over the floor in one piece, counted from where the clip starts (one was recorded a step further back
// than the rest). held = he works on the spot: his travel is taken out, his sway stays. back = metres further from the
// visitor, for a move that leans in
function travel(piece, src, times) {
  const track = src.clips[piece.clip].tracks.find((t) => t.name === src.hips).createInterpolant();
  const v = new THREE.Vector3(); const { x: x0, z: z0 } = v.fromArray(track.evaluate(0)).applyMatrix4(src.M);
  const path = times.map((t) => { v.fromArray(track.evaluate(t)).applyMatrix4(src.M); return [v.x - x0, v.y, v.z - z0 - (piece.back ?? 0)]; });
  if (!piece.held) return path;
  const R = Math.round(0.9 * FPS); const w = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-(((i - R) / (0.32 * FPS)) ** 2) / 2));
  const at = (i) => path[clamp(i, 0, path.length - 1)];
  return path.map((p, i) => { let x = 0; let z = 0; let n = 0; w.forEach((k, j) => { const q = at(i + j - R); x += q[0] * k; z += q[2] * k; n += k; }); return [p[0] - x / n, p[1], p[2] - z / n]; });
}

// pieces: { clip, from, to, speed, blend (s, into this piece), held }. reach: how much of his steps towards the visitor
// stays (1 on the 404's floor; less close up, where a step would fill the frame).
// Returns { clip, spans: [[start, end, clip name, from, speed], ...] }
export function stitch(name, pieces, src, reach = 1) {
  let end = 0;
  const spans = pieces.map((p, i) => {
    const speed = p.speed ?? 1; const from = p.from ?? 0; const to = Math.min(p.to ?? Infinity, src.clips[p.clip].duration);
    const start = i ? end - (p.blend ?? 0.22) : 0; end = start + (to - from) / speed;
    return { ...p, speed, from, to, start, end };
  });
  const n = Math.round(end * FPS) + 1; const times = Float32Array.from({ length: n }, (_, i) => i / FPS);
  // how much each piece counts at each moment: it eases in over its own blend and out over the next one's
  const weight = (i, t) => { const s = spans[i]; const next = spans[i + 1];
    return (i ? ease((t - s.start) / Math.max(s.blend ?? 0.22, 1e-3)) : 1) * (next ? 1 - ease((t - next.start) / Math.max(next.blend ?? 0.22, 1e-3)) : 1); };
  const paths = spans.map((s) => travel(s, src, Array.from({ length: Math.round((s.to - s.from) / s.speed * FPS) + 2 }, (_, i) => Math.min(s.from + i / FPS * s.speed, s.to))));
  const names = new Set(spans.flatMap((s) => src.clips[s.clip].tracks.map((t) => t.name)));
  const tracks = []; const q = new THREE.Quaternion(); const q2 = new THREE.Quaternion(); const v = new THREE.Vector3();
  for (const track of names) {
    const [node, prop] = track.split('.'); const turn = prop === 'quaternion';
    const reads = spans.map((s) => src.clips[s.clip].tracks.find((t) => t.name === track)?.createInterpolant());
    const still = src.nodes.getObjectByName(node)[prop].toArray();
    const out = new Float32Array(n * (turn ? 4 : 3));
    for (let i = 0; i < n; i++) {
      const t = times[i]; let sum = 0; v.set(0, 0, 0);
      spans.forEach((s, j) => {
        if (t < s.start - 1e-4 || (t > s.end + 1e-4 && j < spans.length - 1)) return;
        const w = weight(j, t); if (w <= 0) return;
        sum += w;
        if (track === src.hips) { const path = paths[j]; const f = clamp((t - s.start) * FPS, 0, path.length - 1); const a = path[Math.floor(f)]; const b = path[Math.ceil(f)]; const k = f % 1;
          v.x += w * (a[0] + (b[0] - a[0]) * k); v.y += w * (a[1] + (b[1] - a[1]) * k); v.z += w * (a[2] + (b[2] - a[2]) * k) * reach; return; }
        const val = reads[j]?.evaluate(clamp(s.from + (t - s.start) * s.speed, s.from, s.to)) ?? still;
        if (turn) { q2.fromArray(val); if (sum === w) q.copy(q2); else q.slerp(q2, w / sum); } else v.addScaledVector(q2.set(val[0], val[1], val[2], 0), w);
      });
      if (turn) q.normalize().toArray(out, i * 4);
      else { v.divideScalar(sum || 1); if (track === src.hips) v.applyMatrix4(src.Minv); v.toArray(out, i * 3); }
    }
    tracks.push(turn ? new THREE.QuaternionKeyframeTrack(track, times, out) : new THREE.VectorKeyframeTrack(track, times, out));
  }
  return { clip: new THREE.AnimationClip(name, times[n - 1], tracks), spans };
}

// a face for the whole string: each clip brings its own expressions, [seconds into the clip, pose], and he keeps his
// eyes front (follow) from start to end. Same shape as avatarActions.js.
export function faceFor(spans, faces, duration) {
  const keys = [[0, {}]];
  for (const s of spans) for (const [t, pose] of faces[s.clip] ?? []) {
    if (t < s.from || t > s.to) continue;
    const at = (s.start + (t - s.from) / s.speed) / duration;
    if (at > keys.at(-1)[0] + 0.004 && at < 0.985) keys.push([at, { follow: 1, ...pose }]);
  }
  keys.push([1, {}]);
  return { duration, keys, mouth: keys };
}

// picks from a list in a random order, everything once before anything comes round again, never the same one twice in a row
export function shuffler(list) {
  let left = []; let last = null;
  return () => {
    if (!left.length) { left = [...list]; for (let i = left.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [left[i], left[k]] = [left[k], left[i]]; } }
    if (left[0] === last && left.length > 1) left.push(left.shift());
    last = left.shift(); return last;
  };
}
