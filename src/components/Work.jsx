import { useState } from 'react';
import { act, past, stat, useStore } from '../store.js';
import { P, RPE, TEMPO, best, comma, dm, fmt, line, pct, pick, tone } from '../lib/format.js';
import { Btn, Row, field, label } from './ui.jsx';

const grid = 'grid grid-cols-[32px_minmax(0,1fr)_42px_52px_60px_46px] gap-[5px] items-center max-[350.1px]:grid-cols-[28px_minmax(0,1fr)_38px_44px_52px_42px] max-[350.1px]:gap-[3px]';
const opts = (list, v) => (v != null && v !== '' && !list.includes(v) ? [v, ...list] : list).map(x => <option key={x} value={x}>{comma(x)}</option>);

function Delta({ e, D }) {
  const all = D.ex.filter(x => x.e === e.e).flatMap(x => x.s).filter(s => s.ok); if (!all.length) return null;
  const h = past(e.e, D.date, D.edit), b = best(all); if (!h.length) return <span className="text-mut text-[14px]">первая запись</span>;
  const l = best(pick(h.at(-1), e.e)), rec = b > Math.max(...h.map(w => best(pick(w, e.e)))) + .01;
  return <><b className={tone(b / l - 1)}>{pct(b / l - 1)} к прошлой</b>{rec && <>{' '}<b className="bg-y text-coal rounded-[5px] px-[7px] py-px">рекорд</b></>}</>;
}
// Пока поле в фокусе, показываем набранное как есть, чтобы не прыгал курсор.
function Num({ value, onValue, bad, done, ...p }) {
  const [raw, setRaw] = useState(null);
  return <input inputMode="decimal" autoComplete="off" value={raw ?? comma(value)} onFocus={e => e.target.select()} onChange={e => { setRaw(e.target.value); onValue(e.target.value); }} onBlur={() => setRaw(null)}
    className={`text-center px-0.5 font-semibold ${done ? '' : 'text-mut'} ${bad ? 'border-bad! shadow-[0_0_0_1px_var(--bad)]' : ''}`} {...p} />;
}
function SetRow({ s, i, j, open, bad }) {
  const k = i + '-' + j, nm = `подход ${j + 1}`, f = name => e => act.field(i, j, name, e.target.value);
  return <><div className={`${grid} mt-1.5`}>
    <button className="p-0 rounded-lg font-semibold text-mut bg-soft" onClick={() => act.open(k)} aria-expanded={open} aria-label={`${nm}: тип, темп, время`}>{s.k ? 'Р' : j + 1}▾</button>
    <Num aria-label={`Вес, ${nm}`} value={s.a} done={s.ok} bad={bad?.a} onValue={v => act.field(i, j, 'a', v)} />
    <button className="border border-solid border-line rounded-lg text-mut p-0 aria-pressed:bg-ink aria-pressed:text-bg aria-pressed:border-ink aria-pressed:font-semibold" onClick={() => act.double(i, j)} aria-pressed={!!s.d} aria-label="Две стороны, вес умножается на 2">×2</button>
    <Num aria-label={`Повторы, ${nm}`} value={s.r} done={s.ok} bad={bad?.r} onValue={v => act.field(i, j, 'r', v)} />
    <select aria-label={`RPE, ${nm}`} value={s.q ?? ''} onChange={f('q')} className={`appearance-none text-center [text-align-last:center] px-0.5 font-semibold ${s.ok ? '' : 'text-mut'}`}><option value="">—</option>{opts(RPE, s.q)}</select>
    <button className={`border-2 border-solid rounded-lg p-0 grid place-items-center ${s.ok ? 'bg-p border-p text-white' : 'border-mut'}`} onClick={() => act.done(i, j)} aria-pressed={!!s.ok} aria-label={`Выполнен ${nm}`}><svg className={`w-[22px] ${s.ok ? '' : 'opacity-25'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7" /></svg></button>
  </div>
    {open && <div className="grid grid-cols-3 gap-2 bg-soft rounded-lg p-2.5 mt-1.5">
      <label className={label}>Тип<select className={field} value={s.k ? 1 : 0} onChange={f('k')}><option value="0">рабочий</option><option value="1">разминка</option></select></label>
      <label className={label}>Темп<select className={field} value={s.c ?? ''} onChange={f('c')}>{s.c ? null : <option value="">—</option>}{opts(TEMPO, s.c)}</select></label>
      <label className={label}>Время<input className={field} type="time" value={s.t || ''} onChange={f('t')} /></label>
      <Btn kind="plain" className="col-span-full" onClick={() => act.removeSet(i, j)}>Удалить подход</Btn></div>}</>;
}

export default function Work() {
  const { D, menu, open, bad } = useStore(), [a, b, t] = stat(D);
  const small = 'block font-normal font-body text-[13px] leading-[1.2] normal-nums';
  return <div className={`p${D.p}`}>
    <header className="bg-p text-white sticky top-[env(safe-area-inset-top)] z-4"><div className="wrap flex items-center gap-3.5 py-2.5">
      <h1 className="text-[25px] flex-1">{P[D.p]}<small className={small}>№ {D.n}, {dm(D.date)}{D.edit ? ', правка' : ''}</small></h1>
      <div className="num text-[25px]"><span>{a} из {b}</span><small className={small}>подходов</small></div><div className="num text-[25px]"><span>{fmt(t)}</span><small className={small}>кг</small></div></div></header>
    <div className="wrap">{D.ex.map((e, i) => {
      const h = past(e.e, D.date, D.edit).at(-1);
      return <section key={i} className="pt-5 pb-3.5 border-0 border-b border-solid border-line">
        <div className="flex gap-2 items-start"><div className="flex-1"><h3 className="text-[26px]">{e.e}</h3><div className="text-mut text-[14px]">{e.m}{h ? `. Прошлый раз: ${line(pick(h, e.e))}` : ''}</div><div><Delta e={e} D={D} /></div></div>
          <button className="w-11 rounded-lg flex-none hover:bg-soft" onClick={() => act.menu(i)} aria-expanded={menu === i} aria-label={`Действия: ${e.e}`}>•••</button></div>
        {menu === i && <Row>{i > 0 && <Btn onClick={() => act.move(i, -1)}>Выше</Btn>}{i < D.ex.length - 1 && <Btn onClick={() => act.move(i, 1)}>Ниже</Btn>}<Btn onClick={() => act.removeExercise(i)}>Убрать упражнение</Btn></Row>}
        <div className={`${grid} text-[13px] text-mut mt-2.5 *:text-center`} aria-hidden="true"><span>№</span><span>Вес, кг</span><span></span><span>Повт.</span><span>RPE</span><span></span></div>
        {e.s.map((s, j) => <SetRow key={j} s={s} i={i} j={j} open={open === i + '-' + j} bad={bad?.k === i + '-' + j ? bad : null} />)}
        <Row><Btn onClick={() => act.addSet(i)}>Добавить подход</Btn></Row></section>;
    })}
      <div className="py-5 grid gap-2.5"><Btn big id="aex" onClick={() => act.dialog('exercise')}>Добавить упражнение</Btn><Btn kind="y" big onClick={act.finish}>{D.edit ? 'Сохранить правки' : 'Завершить тренировку'}</Btn><Btn onClick={act.cancel}>{D.edit ? 'Отменить правки' : 'Отменить тренировку'}</Btn></div></div></div>;
}
