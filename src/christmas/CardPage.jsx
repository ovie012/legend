/* eslint-disable react/prop-types */
// "Send a card from the 3D me": type a name, copy the link; whoever opens it gets him waving at them by name. The names
// live after the # of the link, so they are never sent to the server and nothing is stored.
import { Suspense, lazy, useContext, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { FiArrowUpRight, FiCheck, FiCopy, FiEye } from 'react-icons/fi';
import { AppContext } from '../AppProvider';
import Safe from './Safe';
import { Drift, Hills } from './Scenery';
import { gust, useSeason } from './season';
import stillLight from './still-light.webp';
import stillDark from './still-dark.webp';

const CardAvatar = lazy(() => import('./CardAvatar'));
const can3D = typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !!document.createElement('canvas').getContext('webgl2');
const MAX = 24;
const clean = (s) => (s ?? '').replace(/[^\p{L}\p{M}\p{N}'\u2019 .-]/gu, '').slice(0, MAX);     // \u2019 = the apostrophe phones type
// `to` is always in the link, even empty: that is what makes it open as a card and not as this form
const linkFor = (to, from) => { const q = new URLSearchParams({ to: to.trim() }); if (from.trim()) q.set('from', from.trim()); return `/Card#${q}`; };

function Card({ to, from, lightMode, avatar, sealed, onOpen }) {
  const still = <img className="xm-card-still" src={lightMode ? stillLight : stillDark} alt="" />;
  return (
    <div className={`xm-card ${sealed ? 'is-sealed' : ''}`}>
      <div className="xm-card-scene">
        <Hills gap={[380, 1220]} />
        {can3D ? <Safe fallback={still}><Suspense fallback={null}><CardAvatar lightMode={lightMode} api={avatar} /></Suspense></Safe> : still}
        <Drift />
      </div>
      <div className="xm-card-words">
        <h2>Merry Christmas{to.trim() ? `, ${to.trim()}` : ''}!</h2>
        <p>{from.trim() ? `${from.trim()} is thinking of you, and so am I.` : 'Wishing you a warm one.'}</p>
        <small>From Ovie at Legend.dev</small>
      </div>
      {sealed && (
        <button type="button" className="xm-envelope" onClick={onOpen}>
          <span className="xm-flap" aria-hidden="true" /><span className="xm-seal" aria-hidden="true" />
          <strong>{to.trim() ? `For ${to.trim()}` : 'For you'}</strong><span>Open your card</span>
        </button>
      )}
    </div>
  );
}

export default function CardPage() {
  const { lightMode } = useContext(AppContext);
  const { on } = useSeason();
  const { hash } = useLocation();
  const q = new URLSearchParams(hash.slice(1));
  const received = q.has('to') || q.has('from');
  const [to, setTo] = useState(''); const [from, setFrom] = useState('');
  const [sealed, setSealed] = useState(received);
  const [copied, setCopied] = useState('');
  const avatar = useRef({ greet: () => {} });
  useEffect(() => { setSealed(received); window.scrollTo({ top: 0, behavior: 'instant' }); }, [hash]);   // eslint-disable-line react-hooks/exhaustive-deps -- received comes from the hash

  if (!on) return <Navigate to="/" replace />;

  if (received) {
    const [rTo, rFrom] = [clean(q.get('to')), clean(q.get('from'))];
    return (
      <div className="xm-card-page is-received">
        <h1 className="xm-sr">A Christmas card{rTo ? ` for ${rTo}` : ''}</h1>
        <Card to={rTo} from={rFrom} lightMode={lightMode} avatar={avatar} sealed={sealed}
          onOpen={() => { setSealed(false); gust(1); setTimeout(() => avatar.current.greet(), 700); }} />
        {!sealed && (
          <div className="xm-actions">
            <Link to="/Card" className="xm-btn xm-btn-go">Send one of your own</Link>
            <Link to="/" className="xm-btn">See what I build <FiArrowUpRight /></Link>
          </div>
        )}
      </div>
    );
  }

  const path = linkFor(to, from);
  const submit = async (e) => {
    e.preventDefault();
    avatar.current.greet(); gust(1);
    const url = `${window.location.origin}${path}`;
    try { await navigator.clipboard.writeText(url); setCopied('Copied. Paste it to them anywhere.'); } catch { setCopied(url); }
  };
  return (
    <div className="xm-card-page">
      <div className="xm-card-form">
        <h1>Send a card from the <span className="xm-accent">3D me</span></h1>
        <p>Type their first name. When they open the link, I wave and wish them a merry Christmas by name.</p>
        <form onSubmit={submit}>
          <label htmlFor="xm-to">Who is it for?</label>
          <input id="xm-to" value={to} maxLength={MAX} autoComplete="off" placeholder="Bhi" onChange={(e) => { setTo(clean(e.target.value)); setCopied(''); }} />
          <label htmlFor="xm-from">Who is it from? <span>(optional)</span></label>
          <input id="xm-from" value={from} maxLength={MAX} autoComplete="off" placeholder="Legend" onChange={(e) => { setFrom(clean(e.target.value)); setCopied(''); }} />
          <div className="xm-actions">
            <button type="submit" className="xm-btn xm-btn-go">{copied ? <FiCheck /> : <FiCopy />} Copy the card link</button>
            <Link to={linkFor(to || 'Bhi', from || (to ? '' : 'Legend'))} className="xm-btn"><FiEye /> See what they&apos;ll see</Link>
          </div>
          <p className="xm-form-note" role="status">{copied || 'The names stay in the link. Nothing is saved.'}</p>
        </form>
      </div>
      <Card to={to || 'Bhi'} from={from || (to ? '' : 'Legend')} lightMode={lightMode} avatar={avatar} />
    </div>
  );
}
