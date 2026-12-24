import { act, past, useStore } from '../store.js';
import { DS, P, best, day, dm, fmt, hue, line, pct, pick, ton } from '../lib/format.js';
import Chart from './Chart.jsx';
import { Btn, Month, Mut, Page, Row, Seg, Small, Sum, Title, item, table, td, th } from './ui.jsx';

const H2 = p => <h2 className="text-[24px]">{p.children}</h2>;

function Exercise({ name, h }) {
  const b = h.map(w => ({ w, v: best(pick(w, name)) })), top = b.reduce((a, x) => x.v > a.v ? x : a, b[0]), l = b.at(-1), g = l.v / b[0].v - 1;
  return <Page className={`p${l.w.p}`}><Row><Btn onClick={act.back}>Назад</Btn></Row><Title pad="pb-0">{name}</Title>
    <Sum items={[[fmt(l.v, 1), `последний индекс, ${dm(l.w.date, DS)}`], [fmt(top.v, 1), `лучший, ${dm(top.w.date, DS)}`], [pct(g), 'с первой записи', hue(g)]]} />
    <H2>Индекс силы по тренировкам</H2><Chart pts={b.map(x => ({ d: x.w.date, v: x.v }))} unit="" p={l.w.p} name={'Индекс силы: ' + name} /><p className="text-mut text-[14px]">Индекс = вес × (1 + повторы / 30), берётся лучший подход. Формула из ваших таблиц.</p>
    <table className={table}><thead><tr>{['Дата', 'Подходы, кг × повторы', 'Индекс'].map(x => <th key={x} className={th}>{x}</th>)}</tr></thead><tbody>{b.slice().reverse().map(x => <tr key={x.w.id}><td className={`${td} whitespace-nowrap`}>{dm(x.w.date, DS)}</td><td className={td}>{line(pick(x.w, name))}</td><td className={td}>{fmt(x.v, 1)}</td></tr>)}</tbody></table></Page>;
}

const Item = ({ o }) => <button className={item} onClick={() => act.exercise(o.e)}><span className="flex-1"><b className="font-semibold">{o.e}</b><br /><Mut>{o.m}, {dm(o.d, DS)}</Mut><span className="block h-1.5 bg-soft rounded-[3px] mt-1.5"><i className="block h-full bg-tint rounded-[3px]" style={{ width: o.v / o.top * 100 + '%' }} /></span></span><span className="num text-[24px] text-end">{fmt(o.v, 1)}<br /><Small>{o.v >= o.top - .01 ? 'рекорд' : 'лучший ' + fmt(o.top, 1)}</Small></span></button>;

export default function Progress() {
  const { W, pp, exo } = useStore(), h = exo ? past(exo) : []; if (h.length) return <Exercise name={exo} h={h} />;
  const L = W.filter(w => w.p == pp), m = new Map();
  for (const w of L) for (const e of new Set(w.ex.map(e => e.e))) { const o = m.get(e) || { e, n: 0, top: 0 }; o.v = best(pick(w, e)); o.d = w.date; o.top = Math.max(o.top, o.v); o.n++; o.m = w.ex.find(x => x.e === e).m; m.set(e, o); }
  const list = [...m.values()].sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : b.n - a.n), lim = L.length ? day(L.at(-1).date) - 45 * 864e5 : 0;
  const cur = list.filter(o => day(o.d) >= lim), old = list.filter(o => day(o.d) < lim), bw = W.filter(w => w.bw).map(w => ({ d: w.date, v: w.bw }));
  return <Page className={`p${pp}`}><Title>Прогресс</Title><Seg label="Программа" value={pp} onPick={act.program} list={[[1, P[1]], [2, P[2]]]} />{!L.length && <p>Записей нет.</p>}
    {L.length > 1 && <><H2>Тоннаж за тренировку, кг</H2><Chart key={pp} pts={L.map(w => ({ d: w.date, v: ton(w) }))} unit="кг" p={pp} name="Тоннаж за тренировку" /></>}
    {cur.length > 0 && <><H2>Упражнения</H2><p className="text-mut text-[14px] my-1">Полоса показывает последний результат относительно лучшего.</p>{cur.map(o => <Item key={o.e} o={o} />)}</>}
    {old.length > 0 && <><Month>Давно не выполнялись</Month>{old.map(o => <Item key={o.e} o={o} />)}</>}
    {bw.length > 1 && <><Month>Вес тела, кг</Month><Chart pts={bw} unit="кг" p={pp} name="Вес тела" /></>}</Page>;
}
