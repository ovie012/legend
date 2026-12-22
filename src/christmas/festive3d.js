// The Christmas 3D parts, shared by every scene: the snow, the tree of light and his Santa hat.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const { lerp, smoothstep } = THREE.MathUtils;
const Y = new THREE.Vector3(0, 1, 0); const Z = new THREE.Vector3(0, 0, 1);

/* ---------- snow: one draw call, moved on the graphics chip ---------- */
export function makeSnow(count) {
  
  const COUNT = count;
  const seeds = new Float32Array(COUNT * 3), kinds = new Float32Array(COUNT * 2);
  for (let i = 0; i < COUNT; i++) {
    seeds.set([Math.random(), Math.random(), Math.random()], i * 3);
    kinds.set([Math.random(), Math.random()], i * 2);
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  snowGeo.setAttribute('kind', new THREE.BufferAttribute(kinds, 2));
  const snowU = { uOff: { value: new THREE.Vector2() }, uT: { value: 0 }, uSwirl: { value: 0 }, uAspect: { value: 1 }, uPx: { value: 1 },
    uAlpha: { value: 1 }, uTint: { value: new THREE.Color('#dfeaff') } };
  const snow = new THREE.Points(snowGeo, new THREE.ShaderMaterial({
    uniforms: snowU, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec2 kind; uniform vec2 uOff; uniform float uT,uSwirl,uAspect,uPx; varying float vA; varying float vK;
      void main(){
        float z = mix(-3.2, 1.7, position.z);
        float span = 1.0 + max(-z, 0.0) * 0.25;
        vec2 p = fract(position.xy + uOff * (0.6 + kind.x * 0.8));
        p = (p - 0.5) * 2.5 * vec2(uAspect, 1.0) * span;
        p.x += sin(uT * (0.4 + kind.x) + kind.y * 6.28) * 0.05;
        float a = uSwirl * (1.6 + kind.x * 2.0); float r = length(p) + 0.001;
        p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p * (1.0 + 0.12 * sin(uSwirl * 3.0 + r * 5.0) * min(uSwirl, 1.0));
        vec4 mv = modelViewMatrix * vec4(p, z, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uPx * (0.011 + 0.014 * kind.y * kind.y) / -mv.z * 4.7;
        vA = mix(0.5, 0.95, position.z); vK = kind.x;
      }`,
    fragmentShader: `
      uniform vec3 uTint; uniform float uAlpha; varying float vA; varying float vK;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.25, d) * vA * uAlpha; if (a < 0.01) discard;
        gl_FragColor = vec4(mix(vec3(1.0), uTint, step(0.45, vK)), a);
      }`,
  }));
  snow.frustumCulled = false; snow.renderOrder = 10;
  snow.userData.u = snowU;
  return snow;
}

/* ---------- the tree of light: 2 units tall, standing on y = 0; update(p) lights it from the bottom up ---------- */
export function makeTree(renderer, small) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const tree = new THREE.Group();
  const H = 2, R0 = 0.72, TURNS = 8.5;
  const spiral = (t, out = new THREE.Vector3(), grow = 0) => {
    const u = 1 - Math.pow(1 - t, 1.35);                  // wide rings take longer: even spacing of lights
    const r = R0 * Math.pow(1 - u, 0.92) + 0.012 + grow, a = u * TURNS * Math.PI * 2 + 0.6;
    return out.set(Math.cos(a) * r, u * H, Math.sin(a) * r);
  };
  class Spiral extends THREE.Curve { getPoint(t, o) { return spiral(t, o); } }
  const SEG = 900, RAD = 6;
  const wireGeo = new THREE.TubeGeometry(new Spiral(), SEG, 0.0055, RAD, false);
  const wireMat = new THREE.MeshStandardMaterial({ color: '#F5B544', emissive: '#F5A524', emissiveIntensity: 1.1, metalness: 0.6, roughness: 0.3, envMap: env });
  const wire = new THREE.Mesh(wireGeo, wireMat); tree.add(wire);
  const ghost = new THREE.Mesh(wireGeo.clone(), new THREE.MeshBasicMaterial({ color: '#8fb0dd', transparent: true, opacity: 0.16, depthWrite: false }));
  tree.add(ghost);

  // a soft pine body so it reads as a tree in daylight too: short needles following the spiral
  const N = small ? 6000 : 11000, needle = new THREE.InstancedMesh(new THREE.ConeGeometry(0.0065, 0.13, 4).translate(0, 0.055, 0),
    new THREE.MeshStandardMaterial({ roughness: 0.85, color: '#ffffff' }), N);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const t = i / N; spiral(t, p, -0.03);
      const deep = Math.random(); p.x *= 1 - deep * 0.4; p.z *= 1 - deep * 0.4; p.y += (Math.random() - 0.62) * 0.17;
      const a = Math.atan2(p.z, p.x) + (Math.random() - 0.5) * 1.1;
      d.set(Math.cos(a), -0.35 + (Math.random() - 0.5) * 0.7, Math.sin(a)).normalize();
      const k = lerp(1.15, 0.5, t) * (0.7 + Math.random() * 0.6);
      m.compose(p, q.setFromUnitVectors(Y, d), s.set(k, k, k)); needle.setMatrixAt(i, m);
      needle.setColorAt(i, c.set(Math.random() < 0.14 ? '#dbe9f4' : ['#0f4a3c', '#155c46', '#0b3a34', '#1d6b4c'][i % 4]));
    } }
  tree.add(needle);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.24, 14), new THREE.MeshStandardMaterial({ color: '#4a2c1c', roughness: 0.9 }));
  trunk.position.y = -0.08; tree.add(trunk);

  const BULBS = 340, bp = new Float32Array(BULBS * 3), bt = new Float32Array(BULBS), bc = new Float32Array(BULBS * 3);
  { const p = new THREE.Vector3(), c = new THREE.Color(); const tones = ['#ffcf6b', '#ffdf9a', '#ffb83d', '#ff6a55', '#fff2d6'];
    for (let i = 0; i < BULBS; i++) { const t = i / BULBS; spiral(t, p, 0.022); bp.set([p.x, p.y, p.z], i * 3); bt[i] = t; c.set(tones[i % 5]).convertLinearToSRGB(); bc.set([c.r, c.g, c.b], i * 3); } }
  const bulbGeo = new THREE.BufferGeometry();
  bulbGeo.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bulbGeo.setAttribute('at', new THREE.BufferAttribute(bt, 1)); bulbGeo.setAttribute('tone', new THREE.BufferAttribute(bc, 3));
  const bulbU = { uP: { value: 0 }, uT: { value: 0 }, uPx: { value: 1 }, uScale: { value: 1 }, uFull: { value: 0 } };
  const bulbs = new THREE.Points(bulbGeo, new THREE.ShaderMaterial({
    uniforms: bulbU, transparent: true, depthWrite: false,
    vertexShader: `attribute float at; attribute vec3 tone; uniform float uP,uT,uPx,uScale,uFull; varying vec3 vC; varying float vL;
      void main(){ float lit = smoothstep(0.0, 0.012, uP - at); float fresh = lit * exp(-(uP - at) * 26.0);
        vL = lit * (0.78 + 0.22 * sin(uT * 2.4 + at * 190.0)) ; vC = tone;
        vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = uPx * uScale * (0.07 + 0.09 * fresh + 0.02 * uFull) * lit / -mv.z * 4.7; }`,
    fragmentShader: `varying vec3 vC; varying float vL; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0 || vL < 0.01) discard;
        float core = smoothstep(0.3, 0.16, d), glow = pow(1.0 - d, 2.4); gl_FragColor = vec4(mix(vC, vec3(1.0, 0.98, 0.92), core), max(core, glow * 0.62) * vL); }`,
  }));
  bulbs.renderOrder = 5; tree.add(bulbs);

  const BALLS = 34, ballT = [], ballP = [];
  const ballGeo = new THREE.SphereGeometry(0.034, 24, 18);
  const balls = ['#c8202f', '#f0b23c', '#f3f6fb'].map((color) => {
    const m = new THREE.InstancedMesh(ballGeo, new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.22, envMap: env, envMapIntensity: 0.9 }), BALLS); m.frustumCulled = false; tree.add(m); return m; });
  for (let i = 0; i < BALLS; i++) { const t = 0.02 + 0.86 * (i / BALLS); ballT.push(t); ballP.push(spiral(t, undefined, 0.035).add(new THREE.Vector3(0, -0.045, 0))); }

  // the brand's four-point star
  const starShape = new THREE.Shape(); { const c = 0.27; starShape.moveTo(0, 1);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 2 - (i + 0.5) * Math.PI / 2, b = Math.PI / 2 - (i + 1) * Math.PI / 2; starShape.lineTo(Math.cos(a) * c * 1.41, Math.sin(a) * c * 1.41); starShape.lineTo(Math.cos(b), Math.sin(b)); } }
  const star = new THREE.Group(); tree.add(star);
  const starMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.1, bevelSegments: 4 }).translate(0, 0, -0.06),
    new THREE.MeshStandardMaterial({ color: '#ffc84f', emissive: '#f0a020', emissiveIntensity: 0.55, metalness: 0.75, roughness: 0.25, envMap: env }));
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,226,150,.95)'); r.addColorStop(0.25, 'rgba(255,196,84,.42)'); r.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false })); starGlow.scale.setScalar(6);
  star.add(starGlow, starMesh);

  const m4 = new THREE.Matrix4(); const at = new THREE.Vector3();
  let shown = -1; let time = 0;
  // p: 0..1 how much of it is lit · px: height of the canvas in device px · size: the tree's scale on screen
  tree.userData.update = (p, dt, px, size, dark) => {
    time += dt;
    const lit = Math.min(Math.max(p, 0), 1);
    wireGeo.setDrawRange(0, Math.floor(lit * SEG) * RAD * 6);
    bulbU.uP.value = lit * 1.02; bulbU.uT.value = time; bulbU.uScale.value = size; bulbU.uPx.value = px / 2;
    bulbU.uFull.value = smoothstep(lit, 0.97, 1);
    if (Math.abs(lit - shown) > 1e-4) {
      shown = lit;
      balls.forEach((b, n) => { for (let j = 0; j < BALLS; j++) { const s = Math.max(j % 3 === n ? smoothstep(lit - ballT[j], 0, 0.03) : 0, 1e-5); b.setMatrixAt(j, m4.makeScale(s, s, s).setPosition(ballP[j])); } b.instanceMatrix.needsUpdate = true; });
    }
    // the star draws the light up the tree and settles on the top; before the first light it rides its orbit
    const done = smoothstep(lit, 0.95, 1);
    spiral(lit, at, 0.05);
    star.position.copy(at).lerp(at.set(0, H + 0.13, 0), done);
    star.scale.setScalar(lerp(0.07, 0.15, done));
    starMesh.rotation.y = done > 0.9 ? Math.sin(time) * 0.35 - tree.rotation.y : time * 1.6;
    starGlow.material.opacity = dark ? 0.9 : 0.6;
  };
  tree.userData.dispose = () => { pmrem.dispose(); env.dispose(); tree.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); };
  return tree;
}

/* ---------- his hat ---------- */
let noiseMap = null;
const noise = () => { if (noiseMap) return noiseMap;
  noiseMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#777'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) { const v = 60 + Math.random() * 190 | 0; g.strokeStyle = `rgba(${v},${v},${v},.5)`; const x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * 6.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();

  return noiseMap; };
export function makeHat(root, headBone, eyeY, top) {
  // measure the skull where the trim sits, so the hat fits him and not a guess
  const brimY = eyeY + (top - eyeY) * 0.58, box = new THREE.Box3(), v = new THREE.Vector3();
  root.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.position) return; const n = o.geometry.attributes.position.count;
    for (let i = 0; i < n; i++) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); if (Math.abs(v.y - brimY) < 0.012) box.expandByPoint(v); } });
  const mid = box.getCenter(new THREE.Vector3()), half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const rx = half.x * 1.05, rz = half.z * 1.04, R = (rx + rz) / 2;
  const hat = new THREE.Group(); hat.position.set(mid.x, brimY, mid.z); hat.rotation.set(-0.2, 0, -0.05);
  const RINGS = 34, SIDES = 44, pos = new Float32Array((RINGS + 1) * (SIDES + 1) * 3), uv = new Float32Array((RINGS + 1) * (SIDES + 1) * 2), idx = [];
  for (let j = 0; j <= RINGS; j++) for (let i = 0; i <= SIDES; i++) { uv.set([i / SIDES * 5, j / RINGS * 5], (j * (SIDES + 1) + i) * 2);
    if (j < RINGS && i < SIDES) { const a = j * (SIDES + 1) + i, b = a + SIDES + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const red = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#c0182a', roughness: 0.82, sheen: 1, sheenColor: new THREE.Color('#ff7a7a'), sheenRoughness: 0.45, bumpMap: noise(), bumpScale: 0.6, side: THREE.DoubleSide }));
  red.frustumCulled = false;
  const fluffMat = new THREE.MeshPhysicalMaterial({ color: '#f7f4ef', roughness: 1, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.6, bumpMap: noise(), bumpScale: 2.2, emissive: '#c9d4e6', emissiveIntensity: 0.12 });
  const fluff = (g, k) => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / R, y = p.getY(i) / R, z = p.getZ(i) / R;
    const d = k * R * (Math.sin(x * 17 + y * 9) * Math.sin(z * 19 - y * 7) + 0.6 * Math.sin(x * 41 + z * 37) * Math.sin(y * 43 + x * 11));
    p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d); } g.computeVertexNormals(); return g; };
  const ring = fluff(new THREE.TorusGeometry(R, R * 0.2, 26, 150).rotateX(Math.PI / 2), 0.035);
  const trim = new THREE.Mesh(ring, fluffMat); trim.scale.set(rx / R, 1.15, rz / R); trim.position.y = R * 0.04;
  const pom = new THREE.Mesh(fluff(new THREE.SphereGeometry(R * 0.27, 48, 36), 0.04), fluffMat);
  hat.add(red, trim, pom); root.add(hat); root.updateMatrixWorld(true); headBone.attach(hat);
  const base = [[0, 0, 0], [0.02, 0.75, -0.04], [0.2, 1.4, -0.12], [0.8, 1.62, -0.1], [1.32, 1.2, 0.02], [1.5, 0.62, 0.1]].map((a) => new THREE.Vector3(...a).multiplyScalar(R));
  const pts = base.map((p) => p.clone()), curve = new THREE.CatmullRomCurve3(pts);
  const sway = new THREE.Vector3(), vel = new THREE.Vector3(), last = new THREE.Vector3(), now = new THREE.Vector3(), q = new THREE.Quaternion(), acc = new THREE.Vector3();
  const T = new THREE.Vector3(), Nn = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(); let started = false;
  hat.userData.update = (dt, unit) => {
    hat.localToWorld(now.copy(base[3])); hat.getWorldQuaternion(q).invert();
    if (!started) { last.copy(now); started = true; }
    acc.copy(last).sub(now).divideScalar(Math.max(unit, 1e-3)).applyQuaternion(q); last.copy(now);
    if (acc.length() > 0.4) acc.setLength(0.4);                 // a jump between pages is not a gust
    vel.addScaledVector(acc, 26).addScaledVector(sway, -95 * dt).multiplyScalar(Math.exp(-5.5 * dt)); sway.addScaledVector(vel, dt); sway.clampLength(0, R * 0.9);
    for (let i = 0; i < pts.length; i++) { const k = Math.pow(i / 5, 1.7); pts[i].copy(base[i]).addScaledVector(sway, k); }
    curve.updateArcLengths();
    for (let j = 0; j <= RINGS; j++) { const t = j / RINGS; curve.getPoint(t, P); curve.getTangent(t, T); Nn.crossVectors(T, Z).normalize(); B.crossVectors(Nn, T).normalize();
      const r = 1.02 * Math.pow(1 - t, 0.72) + 0.09;
      for (let i = 0; i <= SIDES; i++) { const a = i / SIDES * Math.PI * 2, w = 1 + 0.035 * Math.sin(t * 34 + Math.cos(a) * 2.2) * smoothstep(t, 0.12, 0.4), o = (j * (SIDES + 1) + i) * 3, c = Math.cos(a) * r * w * lerp(rx, R, t), s = -Math.sin(a) * r * w * lerp(rz, R, t);
        pos[o] = P.x + Nn.x * c + B.x * s; pos[o + 1] = P.y + Nn.y * c + B.y * s; pos[o + 2] = P.z + Nn.z * c + B.z * s; } }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); pom.position.copy(pts[5]); pom.position.y -= R * 0.12;
  };
  return hat;
}

