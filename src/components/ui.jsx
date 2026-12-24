import { useEffect, useRef } from 'react';

const btn = 'rounded-lg px-4 py-0 font-semibold';
export const Btn = ({ kind = 'soft', big, className = '', ...p }) =>
  <button className={`${btn} ${{ soft: 'bg-soft', y: 'bg-y text-coal', plain: 'bg-bg', ink: 'bg-ink text-bg' }[kind]} ${big ? 'w-full min-h-[54px] text-[18px]' : ''} ${className}`} {...p} />;
export const Row = p => <div className="flex flex-wrap gap-2 mt-2.5">{p.children}</div>;
export const Page = ({ className = '', ...p }) => <div className={`wrap ${className}`} {...p} />;
export const Title = ({ pad = 'pb-3', children }) => <h1 className={`text-[40px] pt-6 ${pad}`}>{children}</h1>;
export const Month = p => <h2 className="text-[24px] pt-6 pb-1.5">{p.children}</h2>;
export const Mut = ({ className = '', ...p }) => <span className={`text-mut text-[14px] ${className}`} {...p} />;
export const Sum = ({ items }) => <div className="grid grid-cols-3 gap-3 py-[22px]">{items.map(([v, label, color = ''], i) => <div key={i}><b className={`block font-head font-extrabold text-[32px] leading-none ${color}`}>{v}</b><Mut>{label}</Mut></div>)}</div>;
export const Seg = ({ value, onPick, list, label }) => <div className="flex flex-wrap gap-1.5 pb-3" role="group" aria-label={label}>{list.map(([k, t]) =>
  <button key={k} aria-pressed={k === value} onClick={() => onPick(k)} className="border border-solid border-line rounded-lg px-[13px] py-0 text-[15px] aria-pressed:bg-ink aria-pressed:text-bg aria-pressed:border-ink">{t}</button>)}</div>;
export const item = 'flex w-full items-center gap-3 text-start px-0 py-[11px] border-0 border-b border-solid border-line hover:bg-soft';
export const Small = ({ children }) => <span className="text-mut text-[14px] font-normal font-body leading-[normal] normal-nums">{children}</span>;
export const label = 'block text-[14px] text-mut', field = 'text-ink text-[16px] mt-[3px]';
export const th = 'text-start py-[9px] pl-0 pr-1.5 border-0 border-b border-solid border-line align-top font-medium text-mut text-[14px] last:text-end last:pr-0';
export const td = 'text-start py-[9px] pl-0 pr-1.5 border-0 border-b border-solid border-line align-top last:text-end last:pr-0';
export const table = 'w-full border-collapse text-[15px]';

export function Dialog({ title, onClose, children }) {
  const ref = useRef();
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} onClose={onClose} className="border-0 rounded-[14px] bg-bg text-ink w-[min(460px,calc(100vw-24px))] p-5 max-h-[88vh] overflow-auto"><h2 className="text-[30px] mb-3">{title}</h2>{children}</dialog>;
}
