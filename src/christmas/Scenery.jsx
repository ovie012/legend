/* eslint-disable react/prop-types */
// Drawn winter scenery (SVG): hills with snowy pines, the snowdrift he stands behind, the ridge above the footer,
// the tree lights round his corner badge and the string of lights that replaces the reading bar in the header.
import { useMemo } from 'react';
import { motion, useTransform } from 'framer-motion';
import { useSeason } from './season';

const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function pine(x, y, h, dusted) {
  const tiers = [];
  for (let i = 0; i < 4; i++) {
    const b = y - h * (0.07 + i * 0.21); const w = h * (0.31 - i * 0.062); const t = b - h * 0.34;
    tiers.push(<path key={i} d={`M${x} ${t}C${x + w * 0.3} ${b - h * 0.16} ${x + w * 0.62} ${b - h * 0.06} ${x + w} ${b}Q${x + w * 0.5} ${b + h * 0.045} ${x} ${b + h * 0.02}Q${x - w * 0.5} ${b + h * 0.045} ${x - w} ${b}C${x - w * 0.62} ${b - h * 0.06} ${x - w * 0.3} ${b - h * 0.16} ${x} ${t}Z`} />);
    if (dusted) tiers.push(<path key={`s${i}`} className="xm-dust" d={`M${x} ${t}C${x - w * 0.3} ${b - h * 0.16} ${x - w * 0.62} ${b - h * 0.06} ${x - w} ${b}Q${x - w * 0.6} ${b - h * 0.015} ${x - w * 0.42} ${b - h * 0.05}Q${x - w * 0.2} ${b - h * 0.02} ${x - w * 0.08} ${b - h * 0.12}Z`} />);
  }
  return <g key={x}>{tiers}</g>;
}
const row = (rnd, n, y, h, dusted, gap = [0, 0]) => Array.from({ length: n }, (_, i) => {
  const x = Math.round((i + rnd() * 0.7) / n * 1600);
  return x > gap[0] && x < gap[1] ? null : pine(x, y + Math.sin(x / 190) * 16, h * (0.7 + rnd() * 0.6), dusted);
});

export function Hills({ gap }) {
  const [far, near] = useMemo(() => { const r = random(7); return [row(r, 24, 640, 90), row(r, 11, 775, 165, true, gap)]; }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- each place keeps its gap
  return (
    <svg className="xm-hills" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path className="xm-far" d="M0 640C180 520 330 560 520 610S900 500 1130 560 1430 510 1600 570V900H0Z" />
      <g className="xm-pines-far">{far}</g>
      <path className="xm-mid" d="M0 720C260 630 520 700 800 690S1300 620 1600 690V900H0Z" />
      <g className="xm-pines">{near}</g>
    </svg>
  );
}

export const Drift = ({ className = '' }) => (
  <svg className={`xm-drift ${className}`} viewBox="0 0 1440 190" preserveAspectRatio="none" aria-hidden="true">
    <path className="xm-snow-2" d="M0 92C190 30 380 50 600 92S1060 20 1440 74V190H0Z" />
    <path className="xm-snow" d="M0 128C230 78 420 132 700 112S1180 52 1440 104V190H0Z" />
  </svg>
);

// the last hill before the footer: snow on top, the footer's own colour below
export function Ridge() {
  const pines = useMemo(() => row(random(23), 13, 150, 120, true), []);
  return (
    <svg className="xm-ridge" viewBox="0 0 1600 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g className="xm-pines">{pines}</g>
      <path className="xm-snow-2" d="M0 150C260 90 520 170 820 138S1340 100 1600 150V240H0Z" />
      <path className="xm-snow" d="M0 168C260 112 520 186 820 156S1340 122 1600 168V240H0Z" />
      <path className="xm-foot" d="M0 206C240 176 540 226 840 198S1360 178 1600 208V241H0Z" />
    </svg>
  );
}

const COLOURS = ['#ffcf6b', '#ff6a55', '#fff2d6', '#6fd0a0'];
// round his badge: a loop of tree lights; the top is left open for his hat
export function BadgeLights() {
  const n = 11;
  return (
    <svg className="xm-ring" viewBox="-50 -50 100 100" aria-hidden="true">
      <path d="M26 -37A45 45 0 1 1 -26 -37" />
      {Array.from({ length: n }, (_, i) => {
        const a = (-55 + (290 * i) / (n - 1)) * Math.PI / 180;
        return <circle key={i} cx={Math.cos(a) * 45} cy={Math.sin(a) * 45} r="4.6" fill={COLOURS[i % 4]} style={{ color: COLOURS[i % 4], animationDelay: `${(i % 4) * -0.6}s` }} />;
      })}
    </svg>
  );
}

// the header's reading bar as a string of lights: one more comes on as you scroll
const LAMPS = 26;
function Lamp({ i, progress }) {
  const opacity = useTransform(progress, (v) => (v * LAMPS > i + 0.15 ? 1 : 0.16));
  return <motion.i style={{ opacity, color: COLOURS[i % 4] }} />;
}
export const LightString = ({ progress }) => (
  <span className="xm-string" aria-hidden="true">{Array.from({ length: LAMPS }, (_, i) => <Lamp key={i} i={i} progress={progress} />)}</span>
);

const Flake = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9.500 3.800L12 6l2.500-2.200M9.500 20.200L12 18l2.500 2.200M4 10.400l3-1-.7-3.100M20 13.600l-3 1 .7 3.100M20 10.400l-3-1 .7-3.100M4 13.600l3 1-.7 3.100" /></svg>
);
export function SnowButton({ onToggle, label = false, className = '' }) {
  const { snow } = useSeason();
  return (
    <button type="button" className={`xm-snow-btn ${className}`} aria-pressed={snow} aria-label="Falling snow" title={snow ? 'Stop the snow' : 'Let it snow'} onClick={() => onToggle(!snow)}>
      <Flake />{label && <span>{snow ? 'Stop the snow' : 'Let it snow'}</span>}
    </button>
  );
}
