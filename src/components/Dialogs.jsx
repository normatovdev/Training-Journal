import { useState } from 'react';
import { act, names, stat, useStore } from '../store.js';
import { comma, val } from '../lib/format.js';
import { Login } from './Account.jsx';
import { Btn, Dialog, Mut, Row, field, item, label } from './ui.jsx';

const close = () => act.dialog(null);

function AddExercise() {
  const { D } = useStore(), [q, setQ] = useState(''), [muscle, setMuscle] = useState(''), s = q.trim(), low = s.toLowerCase();
  const all = names().sort((a, b) => (b.p === D.p) - (a.p === D.p)), ms = [...new Set(all.map(x => x.m))].sort();
  const add = (e, m) => { act.addExercise(e, m); requestAnimationFrame(() => document.getElementById('aex')?.scrollIntoView({ block: 'end' })); };
  return <Dialog title="Добавить упражнение" onClose={close}><input placeholder="Название" aria-label="Название упражнения" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} />
    <div className="max-h-[42vh] overflow-auto mt-2">{all.filter(x => (x.e + ' ' + x.m).toLowerCase().includes(low)).map(x => <button key={x.e} className={item} onClick={() => add(x.e, x.m)}><span className="flex-1"><b className="font-semibold">{x.e}</b><br /><Mut>{x.m}</Mut></span></button>)}
      {s && !all.some(x => x.e.toLowerCase() === low) && <><label className={`${label} mt-3`}>Мышца<input className={field} list="ml" autoComplete="off" value={muscle} onChange={e => setMuscle(e.target.value)} /></label><datalist id="ml">{ms.map(m => <option key={m} value={m} />)}</datalist><Btn kind="y" big className="mt-2.5" onClick={() => add(s, muscle.trim() || '—')}>Создать «{s}»</Btn></>}</div>
    <Row><Btn onClick={close}>Закрыть</Btn></Row></Dialog>;
}

const auto = (D, brk) => { // от первого отмеченного подхода до последнего
  const t = D.ex.flatMap(e => e.s).filter(s => s.ok && s.t).map(s => { const [h, m] = s.t.split(':'); return h * 60 + +m; }); if (!t.length) return '';
  let d = Math.max(...t) - Math.min(...t); if (d > 720) { const u = t.map(x => x < 720 ? x + 1440 : x); d = Math.max(...u) - Math.min(...u); }
  return Math.max(0, d - (val(brk) || 0));
};
function Finish() {
  const { D } = useStore(), [a, b] = stat(D);
  const [f, setF] = useState(() => ({ date: D.date, bw: comma(D.bw), brk: D.brk || '', note: D.note, dur: D.edit && D.dur != null ? D.dur : null })); // dur null: считаем сами
  const on = k => e => { const n = { ...f, [k]: e.target.value }; setF(n); act.patch({ date: n.date || D.date, bw: val(n.bw), brk: val(n.brk) || 0, note: n.note }); };
  const minutes = f.dur ?? auto(D, f.brk), num = { inputMode: 'decimal' };
  const input = (k, text, value, p, c = '') => <label className={`${label} ${c}`}>{text}<input className={field} autoComplete="off" value={value} onChange={on(k)} {...p} /></label>;
  return <Dialog title={D.edit ? 'Сохранить правки' : 'Завершить тренировку'} onClose={close}>{b > a && <p>Не отмечено подходов: {b - a}. Они не сохранятся.</p>}
    <div className="grid grid-cols-2 gap-3">{input('date', 'Дата', f.date, { type: 'date' })}{input('bw', 'Вес тела, кг', f.bw, num)}{input('brk', 'Перерыв, мин', f.brk, num)}{input('dur', 'Длительность, мин', minutes, num)}{input('note', 'Примечание', f.note, {}, 'col-span-full')}</div>
    <Btn kind="y" big className="mt-4" onClick={() => act.save(minutes)}>Сохранить</Btn><Row><Btn onClick={close}>Вернуться</Btn></Row></Dialog>;
}

export default function Dialogs() {
  const { dialog, D } = useStore();
  return dialog === 'login' ? <Login /> : D && dialog === 'exercise' ? <AddExercise /> : D && dialog === 'finish' ? <Finish /> : null;
}
