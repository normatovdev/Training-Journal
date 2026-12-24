import { Fragment, useState } from 'react';
import { act, copied, useStore } from '../store.js';
import { P, dm, dur, fmt, hue, pct, plural, sets, show, ton } from '../lib/format.js';
import { sb, syncState } from '../lib/sync.js';
import { useTheme } from '../theme.js';
import Account from './Account.jsx';
import { Btn, Month, Mut, Page, Row, Seg, Small, Sum, Title, item, table, td, th } from './ui.jsx';

function Detail({ w }) {
  const { W } = useStore(), pr = W.filter(x => x.p === w.p && x.date < w.date).at(-1), t = ton(w), c = pr ? t / ton(pr) - 1 : null, n = sets(w).length;
  return <Page className={`p${w.p}`}><Row><Btn onClick={act.back}>Назад</Btn></Row><Title pad="pb-1">{dm(w.date, { day: 'numeric', month: 'long', year: 'numeric' })}</Title><p className="text-mut text-[14px] m-0">{P[w.p]}, № {w.n}</p>
    <Sum items={[[`${fmt(t)} кг`, <>тоннаж{c != null && <>, <span className={hue(c)}>{pct(c)}</span></>}</>], [n, plural(n, 'подход', 'подхода', 'подходов')], [dur(w.dur), w.brk ? 'без перерыва ' + dur(w.brk) : 'длительность']]} />
    {!!w.bw && <p>Вес тела: {fmt(w.bw, 2)} кг</p>}{w.note && <p>{w.note}</p>}
    {w.ex.map((e, i) => <section key={i} className="py-3"><h3 className="text-[24px]">{e.e}</h3><table className={table}><thead><tr>{['Вес, кг', 'Повт.', 'RPE', 'Темп', 'Время'].map(x => <th key={x} className={th}>{x}</th>)}</tr></thead>
      <tbody>{e.s.map((s, j) => <tr key={j}><td className={td}>{show(s)}{!!s.k && <> <Mut>разм.</Mut></>}</td><td className={td}>{fmt(s.r, 1)}</td><td className={td}>{s.q ? fmt(s.q, 1) : '—'}</td><td className={td}>{s.c || '—'}</td><td className={td}>{s.t || '—'}</td></tr>)}</tbody></table></section>)}
    <Row><Btn onClick={act.edit}>Исправить</Btn><Btn onClick={act.remove}>Удалить тренировку</Btn></Row></Page>;
}

export default function History({ pickFile }) {
  const { W, hp, detail } = useStore(), [theme, setTheme] = useTheme(), [wait, setWait] = useState(false);
  const w = detail && W.find(x => x.id === detail); if (w) return <Detail w={w} />;
  const L = W.filter(x => !hp || x.p == hp).reverse(), month = x => dm(x.date, { month: 'long', year: 'numeric' }), user = syncState().user;
  return <Page><Title>История</Title><Seg label="Программа" value={hp} onPick={act.filter} list={[[0, 'Все'], [1, 'Спина, плечи'], [2, 'Грудь, ноги']]} />{!L.length && <p>Записей нет.</p>}
    {L.map((w, i) => { const m = month(w); return <Fragment key={w.id}>{(!i || month(L[i - 1]) !== m) && <Month>{m[0].toUpperCase() + m.slice(1)}</Month>}
      <button className={`p${w.p} ${item}`} onClick={() => act.detail(w.id)}><span className="w-10 h-10 rounded-full bg-p text-white grid place-items-center font-head font-extrabold text-[20px] leading-none flex-none">{w.n}</span><span className="flex-1"><b className="font-semibold">{dm(w.date, { weekday: 'short', day: 'numeric', month: 'long' })}</b><br /><Mut>{P[w.p]}</Mut></span><span className="num text-[24px] text-end">{fmt(ton(w))} кг<br /><Small>{dur(w.dur)}</Small></span></button></Fragment>; })}
    <Month>Данные</Month><p className="text-mut text-[14px] m-0">{user ? `Записи хранятся на этом телефоне и в вашем аккаунте. ${copied()}` : `Записи хранятся только на этом телефоне. ${copied()} Если удалить значок журнала, записи удалятся вместе с ним.`}</p>
    <Row><Btn onClick={act.copy}>Сохранить копию</Btn><Btn onClick={pickFile}>Загрузить из файла</Btn><Btn disabled={wait} onClick={async () => { setWait(true); await act.excel(); setWait(false); }}>{wait ? 'Готовлю файл…' : 'Выгрузить всё в Excel'}</Btn></Row>
    {sb && <Account />}
    <Month>Оформление</Month><Seg label="Тема" value={theme} onPick={setTheme} list={[['auto', 'Как в системе'], ['light', 'Светлая'], ['dark', 'Тёмная']]} /></Page>;
}
