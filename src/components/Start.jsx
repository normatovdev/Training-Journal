import { act, nextN, uncopied, useStore } from '../store.js';
import { DS, P, day, dm, dur, fmt, plural, today, ton } from '../lib/format.js';
import { sb, syncState } from '../lib/sync.js';
import { Btn, Page, Row, Sum, Title } from './ui.jsx';

const Plate = ({ n }) => <svg viewBox="0 0 200 200" aria-hidden="true" className="w-[190px] h-[190px] flex-none -mr-[52px] min-[620px]:mr-0 min-[620px]:w-[204px] min-[620px]:h-[204px]">
  <circle cx="100" cy="100" r="98" fill="#fff" opacity=".16" /><circle cx="100" cy="100" r="86" fill="none" stroke="#fff" strokeWidth="3" opacity=".55" /><circle cx="100" cy="100" r="58" fill="#fff" />
  {[0, 120, 240].map(a => <rect key={a} x="86" y="21" width="28" height="13" rx="6.5" fill="#fff" opacity=".6" transform={`rotate(${a} 100 100)`} />)}
  <text x="100" y="121" textAnchor="middle" fontSize="62" fontWeight="800" fill="#17181a" className="font-head">{n}</text>
</svg>;

export function Install() {
  const { offline } = useStore();
  return <Page><Title>Установите журнал на телефон</Title><p>После установки он открывается со значка и работает без интернета.</p>
    <ol className="pl-[22px] *:my-2.5"><li>Откройте эту страницу в Safari.</li><li>Нажмите «•••» справа от адреса, затем «Поделиться».</li><li>Выберите «На экран “Домой”».</li><li>Оставьте включённым «Открывать как веб-приложение» и нажмите «Добавить».</li><li>Откройте «Тренировки» со значка, пока есть интернет. Дальше он не нужен.</li></ol>
    <p><b>{offline ? 'Страница готова, можно устанавливать.' : 'Загружаю файлы…'}</b></p></Page>;
}

export default function Start({ pickFile }) {
  const { W, offline } = useStore();
  if (!W.length) return <Page><Title>Журнал тренировок</Title><p>{offline ? 'Журнал готов к работе без интернета.' : 'Загружаю файлы для работы без интернета…'}</p>
    <p>Загрузите файл со своими тренировками или начните с чистого журнала.</p><Btn kind="y" big onClick={pickFile}>Загрузить мои тренировки</Btn>
    <Row>{[1, 2].map(p => <Btn key={p} onClick={() => act.start(p)}>{P[p]}</Btn>)}{sb && !syncState().user && <Btn onClick={() => act.dialog('login')}>Войти в аккаунт</Btn>}</Row></Page>;
  const last = p => W.filter(w => w.p == p).at(-1);
  const order = [1, 2].sort((a, b) => (last(a)?.date || '') < (last(b)?.date || '') ? -1 : 1);
  const from = day(today()); from.setDate(from.getDate() - 29);
  const m = W.filter(w => day(w.date) >= from), bw = W.filter(w => w.bw).at(-1), n = uncopied();
  return <><h1 hidden>Журнал тренировок</h1>
    {n >= 3 && !syncState().user && <Page><div className="bg-soft rounded-[10px] px-4 py-3.5 my-4"><p className="mt-0 mb-2.5">Тренировок без копии: {n}. Сохраните копию в «Файлы» или iCloud, чтобы не потерять записи.</p><Btn kind="ink" onClick={act.copy}>Сохранить копию</Btn></div></Page>}
    {order.map((p, i) => {
      const w = last(p), ago = w ? Math.round((day(today()) - day(w.date)) / 864e5) : 0;
      return <button key={p} onClick={() => act.start(p)} className={`p${p} block w-full text-start bg-p text-white p-0 overflow-hidden`}><span className="wrap flex items-center gap-4 min-h-[220px] relative">
        <span className="flex-1 py-6">{!i && w && <span className="bg-y text-coal px-[9px] py-[3px] rounded-[5px] text-[14px] font-semibold inline-block mb-2.5">Следующая по очереди</span>}<h2 className="text-[40px]">{P[p]}</h2>
          <p className="mt-2 mb-0">{w ? <>Прошлая: {dm(w.date)}{ago > 0 ? `, ${ago} ${plural(ago, 'день', 'дня', 'дней')} назад` : ago ? '' : ', сегодня'}.<br />{fmt(ton(w))} кг за {dur(w.dur)}</> : 'Записей пока нет'}</p>
          <span className="inline-block mt-4 bg-white text-coal rounded-lg px-[18px] py-[11px] font-semibold">Начать</span></span><Plate n={nextN(p)} /></span></button>;
    })}
    <Page><Sum items={[[m.length, `${plural(m.length, 'тренировка', 'тренировки', 'тренировок')} за 30 дней`], [`${fmt(m.reduce((a, w) => a + ton(w), 0) / 1000, 1)} т`, 'поднято за 30 дней'], [bw ? fmt(bw.bw, 2) + ' кг' : '—', `вес тела${bw ? ', ' + dm(bw.date, DS) : ''}`]]} /></Page></>;
}
