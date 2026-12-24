import { useLayoutEffect, useRef, useState } from 'react';
import { DS, day, dm, fmt } from '../lib/format.js';

const H = 220, L = 50;
export default function Chart({ pts, unit, p, name }) {
  const svg = useRef(), tip = useRef(), [w, setW] = useState(0), [on, setOn] = useState(false), n = pts.length, [sel, setCur] = useState(n - 1), cur = Math.min(sel, n - 1);
  useLayoutEffect(() => { const m = () => setW(svg.current.clientWidth); m(); const o = new ResizeObserver(m); o.observe(svg.current); return () => o.disconnect(); }, []);
  const vs = pts.map(q => q.v), t = pts.map(q => +day(q.d)); let lo = Math.min(...vs), hi = Math.max(...vs);
  const raw = (hi - lo || hi * .1 || 1) / 3, mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map(k => k * mag).find(k => k >= raw);
  lo = Math.max(0, Math.floor(lo / st) * st); hi = Math.ceil(hi / st) * st; if (hi === lo) hi = lo + st;
  const x = i => t.at(-1) === t[0] ? (L + w) / 2 : L + 6 + (t[i] - t[0]) / (t.at(-1) - t[0]) * (w - L - 16), y = v => 12 + (hi - v) / (hi - lo) * (H - 44);
  const grid = []; for (let v = lo; v <= hi + st / 9; v += st) grid.push(v);
  const date = (i, a) => <text x={a === 'start' ? L : a === 'end' ? w - 2 : x(i)} y={H - 6} textAnchor={a} fontSize="13" fill="var(--mut)">{dm(pts[i].d, DS)}</text>;
  useLayoutEffect(() => { const el = tip.current; if (on) el.style.left = Math.max(0, Math.min(w - el.offsetWidth, x(cur) - el.offsetWidth / 2)) + 'px'; });
  const near = e => { const px = e.clientX - svg.current.getBoundingClientRect().left; let b = 0; t.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(b) - px)) b = i; }); setCur(b); setOn(true); };
  const key = e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); setCur(Math.max(0, Math.min(n - 1, cur + k))); setOn(true); } };
  const off = () => setOn(false);
  return <div className={`p${p} relative mt-2 mb-[22px]`}>
    <svg ref={svg} role="img" aria-label={name} tabIndex="0" className="block w-full h-[220px] touch-pan-y" onPointerMove={near} onPointerDown={near} onPointerLeave={off} onBlur={off} onFocus={() => setOn(true)} onKeyDown={key}>{w > 0 && <>
      {grid.map(v => <g key={v}><line x1={L} x2={w} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 7} y={y(v) + 5} textAnchor="end" fontSize="13" fill="var(--mut)">{fmt(v, 1)}</text></g>)}
      {n > 1 ? <>{date(0, 'start')}{date(n - 1, 'end')}</> : date(0, 'middle')}
      <path d={'M' + pts.map((q, i) => x(i).toFixed(1) + ' ' + y(q.v).toFixed(1)).join('L')} fill="none" stroke="var(--t)" strokeWidth="2" strokeLinejoin="round" />
      <circle cx={x(n - 1)} cy={y(vs[n - 1])} r="4.5" fill="var(--t)" stroke="var(--bg)" strokeWidth="2" />
      {on && <g><line x1={x(cur)} x2={x(cur)} y1="8" y2={H - 30} stroke="var(--mut)" /><circle cx={x(cur)} cy={y(vs[cur])} r="5" fill="var(--t)" stroke="var(--bg)" strokeWidth="2" /></g>}</>}</svg>
    <div ref={tip} hidden={!on} className="absolute top-0 bg-ink text-bg rounded-md px-[9px] py-[5px] text-[14px] pointer-events-none whitespace-nowrap">{dm(pts[cur].d, DS)}: {fmt(vs[cur], 1)} {unit}</div></div>;
}
