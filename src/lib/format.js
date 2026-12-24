export const P = { 1: 'Спина, плечи, бицепс', 2: 'Грудь, трицепс, ноги' };
export const RPE = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];
export const TEMPO = ['2-1-2', '1-1-1', '3-1-2', '1-2-1', '2-2-2'];
export const DM = { day: 'numeric', month: 'long' }, DS = { day: 'numeric', month: 'short' };

export const fmt = (v, d = 0) => Number(v || 0).toLocaleString('ru-RU', { maximumFractionDigits: d });
export const pct = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v * 100), 1) + '\u00a0%';
export const hue = v => v > .0005 ? 'text-good' : v < -.0005 ? 'text-bad' : 'text-mut';
export const tone = v => hue(v) + (Math.abs(v) > .0005 ? '' : ' text-[14px]');
export const pad = n => String(n).padStart(2, '0');
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const now = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
export const day = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
export const dm = (s, o = DM) => day(s).toLocaleDateString('ru-RU', o);
export const dur = m => m == null ? '—' : m >= 60 ? `${Math.floor(m / 60)} ч ${pad(m % 60)} мин` : m + ' мин';
export const plural = (n, a, b, c) => n % 10 == 1 && n % 100 != 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c;
export const comma = v => String(v ?? '').replace('.', ',');

export const val = v => { // «72,5» или «72+5»
  const p = String(v ?? '').replace(/,/g, '.').replace(/\s/g, '').split('+');
  return p.every(x => /^\d*\.?\d+$|^\d+\.$/.test(x)) ? Math.round(p.reduce((a, x) => a + +x, 0) * 100) / 100 : null;
};
export const kg = s => (val(s.a) || 0) * (s.d ? 2 : 1);
export const reps = s => val(s.r) || 0;
export const idx = s => kg(s) * (1 + reps(s) / 30); // индекс силы: формула из таблицы
export const show = s => comma(s.a) + (s.d ? '×2' : '');
export const sets = w => w.ex.flatMap(e => e.s);
export const ton = w => sets(w).reduce((a, s) => a + kg(s) * reps(s), 0);
export const best = ss => Math.max(0, ...ss.map(idx));
export const good = s => val(s.a) > 0 && val(s.r) > 0;
export const pick = (w, name) => w.ex.filter(e => e.e === name).flatMap(e => e.s);
export const line = ss => ss.map(s => `${show(s)}\u00a0×\u00a0${fmt(s.r, 1)}`).join(' · ');
export const clone = o => JSON.parse(JSON.stringify(o));
export const isWorkout = w => !!(w && P[w.p] && /^\d{4}-\d\d-\d\d$/.test(w.date) && Array.isArray(w.ex) && w.ex.length && w.ex.every(x => typeof x.e === 'string' && Array.isArray(x.s) && x.s.length && x.s.every(good)));
