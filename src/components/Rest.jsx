import { useEffect, useRef, useState } from 'react';
import { act, rest as sound, useStore } from '../store.js';
import { pad } from '../lib/format.js';

const mmss = s => Math.floor(s / 60) + ':' + pad(s % 60);
export default function Rest() {
  const { D, rest, restOff, tab } = useStore(), [, tick] = useState(0), rang = useRef(''), lock = useRef(null), asking = useRef(false);
  const on = !!(D && !D.edit && D.ts && !restOff && tab === 'go'), s = on ? Math.max(0, Math.floor((Date.now() - D.ts) / 1000)) : 0, shown = on && s <= 3600, over = on && s >= rest;
  useEffect(() => { if (!on) return; const t = setInterval(() => tick(n => n + 1), 500); return () => clearInterval(t); }, [on]);
  useEffect(() => { // сигнал один раз за отдых
    const id = D?.ts + '/' + rest; if (!over || rang.current === id) return; rang.current = id;
    if (s < rest + 5) { try { navigator.vibrate?.(300); const ac = sound.audio; if (ac) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = .15; o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .35); } } catch { } }
  });
  useEffect(() => { // экран не гаснет, пока идёт отдых
    if (!navigator.wakeLock) return;
    const run = async () => {
      const want = shown && document.visibilityState === 'visible'; if (asking.current || want === !!lock.current) return; asking.current = true;
      try { if (want) { const l = await navigator.wakeLock.request('screen'); lock.current = l; l.addEventListener('release', () => { lock.current = null; }); } else { await lock.current.release(); lock.current = null; } } catch { }
      asking.current = false;
    };
    run();
  });
  if (!shown) return null;
  return <div className={`fixed inset-x-0 bottom-[calc(59px+env(safe-area-inset-bottom))] z-5 ${over ? 'bg-y text-coal' : 'bg-ink text-bg'}`}><i className="absolute top-0 left-0 h-1 bg-y" style={{ width: Math.min(100, s / rest * 100) + '%' }} />
    <div className="wrap flex items-center gap-3 py-1.5"><b className="num text-[32px] min-w-[76px]">{mmss(s)}</b><span className="flex-1">{over ? 'Пора начинать' : 'Отдых'}</span>
      <select aria-label="Цель отдыха" value={rest} onChange={e => act.rest(+e.target.value)} className="w-[88px] bg-transparent border-current [&>option]:text-coal [&>option]:bg-white">{[60, 90, 120, 150, 180, 240, 300].map(v => <option key={v} value={v}>{mmss(v)}</option>)}</select>
      <button className="w-11 rounded-lg flex-none hover:bg-soft" aria-label="Скрыть таймер" onClick={act.hideRest}>✕</button></div></div>;
}
