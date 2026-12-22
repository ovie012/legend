/* eslint-disable react/prop-types */
// Behind every page during Christmas: the winter sky, the falling snow and, on the homepage, the tree of light. The
// tree stands wherever the page keeps a [data-tree] box free for it, so it never sits on text. Reduced motion: still.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { makeSnow, makeTree } from './festive3d';
import { season, useSeason } from './season';

const { damp, clamp } = THREE.MathUtils;

export default function FestiveLayer({ lightMode }) {
  const holder = useRef(null);
  const light = useRef(lightMode);
  light.current = lightMode;
  const { snow: snowing } = useSeason();

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const phone = window.innerWidth < 700;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); } catch { return undefined; }   // no 3D: the sky and hills stay
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    holder.current.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
    camera.position.z = 1 / Math.tan(THREE.MathUtils.degToRad(12));     // the z = 0 plane is 2 units tall
    const hemi = new THREE.HemisphereLight('#ffffff', '#141a26', 1.15);
    const key = new THREE.DirectionalLight('#fff6ec', 1.7); key.position.set(-2, 3, 5);
    const rim = new THREE.DirectionalLight('#FFC27A', 2.2); rim.position.set(3.5, 1.8, -3);
    scene.add(hemi, key, rim);
    const snow = makeSnow(phone ? 220 : 800); scene.add(snow);
    const u = snow.userData.u;
    const tree = makeTree(renderer, phone); tree.visible = false; scene.add(tree);
    let vw = 1; let vh = 1; let dpr = 1;
    const resize = () => {
      vw = window.innerWidth; vh = holder.current?.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio, phone ? 1.75 : 1.5);
      renderer.setPixelRatio(dpr); renderer.setSize(vw, vh);
      camera.aspect = vw / vh; camera.updateProjectionMatrix();
    };
    resize(); window.addEventListener('resize', resize);
    let wind = 0; let lit = 0; let raf = 0; let last = performance.now(); let y0 = window.scrollY; let full = false; let spotWas = null;
    const onGust = (e) => { if (!calm) wind = Math.max(wind, 2.6 * (e.detail ?? 1)); };
    window.addEventListener('legend:gust', onGust);

    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((t - last) / 1000, 0.05); last = t;
      const y = window.scrollY; const dy = clamp(y - y0, -120, 120); y0 = y;
      const move = calm ? 0 : dt;
      // the page scrolls past the snow a little (depth), and the snow drifts on its own
      u.uT.value += move; u.uOff.value.x += move * 0.012; u.uOff.value.y += move * 0.055 + (calm ? 0 : dy / vh * 0.12);
      wind *= Math.exp(-1.7 * dt); u.uSwirl.value = wind > 0.01 ? u.uSwirl.value + wind * dt : damp(u.uSwirl.value, 0, 1.2, dt);
      u.uAspect.value = vw / vh; u.uPx.value = vh * dpr / 2;
      const night = !light.current;
      u.uAlpha.value = damp(u.uAlpha.value, season.snow ? 1 : 0, 4, dt); snow.visible = u.uAlpha.value > 0.01;
      u.uTint.value.set(night ? '#dfeaff' : '#ffffff');
      hemi.groundColor.set(night ? '#141a26' : '#dce8f4'); hemi.intensity = night ? 1.15 : 1.9;

      // the tree: whichever [data-tree] box is on screen
      let spot = null;
      for (const el of document.querySelectorAll('[data-tree]')) {
        const r = el.getBoundingClientRect();
        if (r.height && r.bottom > -40 && r.top < vh + 40) { spot = { el, r }; break; }
      }
      tree.visible = !!spot;
      if (spot) {
        const { r, el } = spot;
        const unit = 2 / vh;
        const s = Math.min(r.height * unit / 2.42, r.width * unit / 1.6);
        tree.scale.setScalar(s);
        tree.position.set(((r.left + r.right) / 2 - vw / 2) * unit, (vh / 2 - r.bottom) * unit + 0.2 * s, -0.6 * s);
        tree.rotation.y += move * 0.12;
        const goal = calm ? 1 : Number(el.dataset.lit ?? 0);
        if (el !== spotWas) { spotWas = el; lit = goal * 0.6; }
        lit = damp(lit, goal, 3.2, dt);
        if (lit > 0.985 && !full && el.dataset.tree === 'finale') { full = true; onGust({ detail: 1 }); window.dispatchEvent(new Event('legend:tree-lit')); }
        if (lit < 0.8) full = false;
        tree.userData.update(lit > 0.985 ? 1 : lit, move, vh * dpr, s, night);
      }
      renderer.render(scene, camera);
      if (import.meta.env.DEV) window.__tree = { lit, on: tree.visible };
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('legend:gust', onGust);
      tree.userData.dispose(); snow.geometry.dispose(); snow.material.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="xm-back" aria-hidden="true" data-snowing={snowing}>
      <div className="xm-sky" />
      <div className="xm-canvas" ref={holder} />
    </div>
  );
}
