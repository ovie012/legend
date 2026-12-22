/* eslint-disable react/prop-types */
// Him on the Christmas card: the same small model, moves and director as the companion on the other pages.
import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { MiniScene, useMiniDirector } from '../components/MiniCompanion';
import { AVATAR_RIG as RIG } from '../components/avatarRig';
import { today } from './moves';

export default function CardAvatar({ lightMode, api }) {
  const director = useMiniDirector();
  const frame = useRef(null);
  const pointer = useRef({ x: 0, y: 0, time: -10 });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // he always waves; on Christmas Day a present follows, on Boxing Day a few punches
    let then = 0;
    const greet = () => {
      clearTimeout(then);
      const wave = director.play('tiltWave', true);
      then = setTimeout(() => { if (today()) director.play('greet'); }, wave * 1000);
    };
    api.current = { greet };
    if (!ready) return undefined;
    const id = setTimeout(greet, 500);
    return () => { clearTimeout(id); clearTimeout(then); };
  }, [ready, api, director]);
  useEffect(() => {
    const move = (e) => {
      const r = frame.current?.getBoundingClientRect(); if (!r) return;
      pointer.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2, time: performance.now() / 1000 };
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);
  return (
    <div className={`xm-card-man ${ready ? 'is-ready' : ''}`} ref={frame} aria-hidden="true">
      <Canvas camera={{ fov: 30, position: [RIG.neck.pivot[0], 0.36, 5.3] }} dpr={[1, 1.75]} gl={{ alpha: true, antialias: true }} onCreated={({ camera }) => camera.lookAt(camera.position.x, camera.position.y, 0)}>
        <MiniScene director={director} lightMode={lightMode} pointer={pointer} frame={frame} onReady={() => setReady(true)} onFace={() => {}} />
      </Canvas>
    </div>
  );
}
