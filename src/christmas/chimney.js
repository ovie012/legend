// The 404 at Christmas: bricks for the 0 (he sits on it like a chimney) and the snow that settled on the digits.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export function makeBricks() {
  const draw = (paint) => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; paint(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.25, 1.25); t.anisotropy = 8; return t; };
  const each = (fn) => { let k = 11; const r = () => (k = (k * 16807) % 2147483647) / 2147483647; for (let row = 0; row < 10; row++) for (let i = -1; i < 4; i++) { const x = i * 128 + (row % 2) * 64; const v = r(); [x, x + 512].forEach((px) => fn(px + 4, row * 51.2 + 4, 120, 43, v)); } };
  const map = draw((g) => { g.fillStyle = '#6a4a42'; g.fillRect(0, 0, 512, 512); each((x, y, w, h, v) => { g.fillStyle = ['#a23c2b', '#b3472f', '#8f3223', '#ba5538'][Math.floor(v * 4)]; g.beginPath(); g.roundRect(x, y, w, h, 5); g.fill(); }); });
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = draw((g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); each((x, y, w, h, v) => { const s = 190 + v * 60 | 0; g.fillStyle = `rgb(${s},${s},${s})`; g.beginPath(); g.roundRect(x, y, w, h, 7); g.fill(); }); });
  const mat = () => new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2, roughness: 0.92, metalness: 0 });
  return [mat(), mat()];
}

// the snowy ground: the same soft round fade as the everyday one, but worked out number by number. Safari adds noise to
// drawn gradients, and on ground this bright it showed as coloured specks.
export function makeSnowField() {
  const n = 256; const px = new Uint8Array(n * n * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
    px[(y * n + x) * 4 + 3] = Math.round(255 * (d < 0.45 ? 1 - d / 0.45 * 0.25 : 0.75 * Math.max(0, 1 - (d - 0.45) / 0.55)));
  }
  const t = new THREE.DataTexture(px, n, n); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// soft pads on every flat top; thin, so he still sits, stands and climbs on the real edge
export function makeDigitSnow(B) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#f4f8fd', roughness: 0.95, emissive: '#b9cbe2', emissiveIntensity: 0.12 });
  const pad = (x, y, w, seed) => {
    const D = B.depth + 0.05; const T = 0.1;
    const geo = new RoundedBoxGeometry(w, T, D, 6, T / 2 - 0.001);
    const fine = new THREE.BufferGeometry().copy(geo); const p = fine.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) * (0.8 + 0.2 * Math.sin(p.getX(i) * 9 + seed) * Math.cos(p.getZ(i) * 7 + seed)));
    fine.computeVertexNormals();
    const m = new THREE.Mesh(fine, mat); m.position.set(x, y + 0.004, B.front - B.depth / 2); g.add(m);
    // icicle-soft drips over the front edge
    for (let k = 0; k < Math.round(w / 0.1); k++) {
      const r = 0.032 + 0.018 * Math.abs(Math.sin(seed * 3 + k * 1.7)); const len = 0.03 + 0.09 * Math.abs(Math.sin(seed + k * 2.3));
      const d = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 12), mat); d.scale.z = 0.55;
      d.position.set(x - w / 2 + r + (k + 0.5) / Math.round(w / 0.1) * (w - 2 * r), y - len / 2 + 0.012, B.front + 0.012); g.add(d);
    }
  };
  const step = B.width + B.gap; const s = B.stroke; const H = B.height;
  pad(0, H, B.width + 0.04, 1);
  pad(0, s, B.width - 2 * s - 0.02, 5);
  [-1, 1].forEach((side, i) => { pad(side * step - B.width / 2 + s / 2, H, s + 0.03, 2 + i); pad(side * step + B.width / 2 - s / 2, H, s + 0.03, 7 + i); pad(side * step, B.four.bar + s, B.width - 2 * s - 0.02, 4 + i); });
  return g;
}
