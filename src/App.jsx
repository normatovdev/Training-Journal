import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { act, hideToast, useStore } from './store.js';
import { onSync, syncState } from './lib/sync.js';
import Dialogs from './components/Dialogs.jsx';
import History from './components/History.jsx';
import Progress from './components/Progress.jsx';
import Rest from './components/Rest.jsx';
import Start, { Install } from './components/Start.jsx';
import Work from './components/Work.jsx';
import { Page, Title } from './components/ui.jsx';

function Screen({ pickFile }) {
  const { phase, D, tab, needInstall } = useStore();
  if (needInstall) return <Install />;
  if (phase !== 'ready' && !D) return <Page><Title>Журнал тренировок</Title>{phase === 'loading' ? <p className="text-mut text-[14px]">Открываю журнал…</p>
    : <p>{phase === 'slow' ? 'Журнал открывается дольше обычного. Закройте его и откройте снова.' : 'Закройте журнал и откройте снова. Если не помогло, перезагрузите телефон. Не удаляйте значок: вместе с ним удалятся записи.'}</p>}</Page>;
  return tab === 'his' ? <History pickFile={pickFile} /> : tab === 'pro' ? <Progress /> : D ? <Work /> : <Start pickFile={pickFile} />;
}

export default function App() {
  const { tab, scroll, err, stale, toast, needInstall } = useStore(), file = useRef(), notice = err || stale;
  useSyncExternalStore(onSync, syncState);
  useLayoutEffect(() => { if (scroll) window.scrollTo(0, scroll.y); }, [scroll]);
  const pickFile = () => { file.current.value = ''; file.current.click(); };
  return <>
    <div role="status" hidden={!notice} className="bg-y text-coal text-[14px] text-center px-3.5 py-[7px]">{notice}</div>
    <main><Screen pickFile={pickFile} /></main>
    <Rest />
    {!needInstall && <nav aria-label="Разделы" className="fixed inset-x-0 bottom-0 bg-bg border-0 border-t border-solid border-line z-5 pb-[env(safe-area-inset-bottom)]"><div className="wrap flex">{[['go', 'Тренировка'], ['his', 'История'], ['pro', 'Прогресс']].map(([v, t]) =>
      <button key={v} onClick={() => act.tab(v)} aria-current={tab === v ? 'page' : undefined} className="flex-1 min-h-[58px] font-semibold text-mut border-0 border-t-[3px] border-solid border-transparent aria-[current=page]:text-ink aria-[current=page]:border-ink">{t}</button>)}</div></nav>}
    <Dialogs />
    <div role="status" hidden={!toast} className="fixed inset-x-3 bottom-[calc(130px+env(safe-area-inset-bottom))] z-9 max-w-[460px] m-auto bg-ink text-bg rounded-[10px] py-1.5 pr-2 pl-4 flex items-center gap-2.5">{toast && <><span className="flex-1 py-2">{toast.text}</span>{toast.undo && <button className="font-semibold underline px-2.5" onClick={() => { const { undo } = toast; hideToast(); undo(); }}>Вернуть</button>}</>}</div>
    <input type="file" ref={file} hidden onChange={e => { const f = e.target.files[0]; if (f) act.load(f); }} />
  </>;
}
