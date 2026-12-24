// Состояние журнала и действия. Компоненты читают его через useStore().
import { useSyncExternalStore } from 'react';
import * as local from './lib/local.js';
import { P, best, clone, day, dm, good, isWorkout, kg, now, pad, pick, plural, reps, sets, today, ton, val } from './lib/format.js';

const LS = 'fit1';
const saved = (() => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } })();
let out = saved.out || {}; // очередь на запись: путь -> документ | null (удалить)
let base = {};

const ios = /iPhone|iPad/.test(navigator.userAgent);
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

let S = {
  tab: saved.tab || 'go', W: [], D: null, rest: 180,
  phase: 'loading', // loading | slow | broken | ready
  err: '', stale: '', offline: false, needInstall: ios && !installed,
  open: null, menu: null, detail: null, exo: null, hp: 0, pp: 1, bad: null,
  restOff: false, dialog: null, toast: null, scroll: null,
};
const subs = new Set();
export const getState = () => S;
export const set = patch => { S = { ...S, ...patch }; subs.forEach(f => f()); };
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, getState);

const keep = () => { try { localStorage.setItem(LS, JSON.stringify({ out, tab: S.tab })); } catch { } };
const merged = () => {
  const m = { ...base };
  for (const k in out) if (k.startsWith('workouts/')) { const i = k.slice(9); if (out[k]) m[i] = out[k]; else delete m[i]; }
  return Object.entries(m).filter(([, w]) => w && Array.isArray(w.ex) && P[w.p]).map(([id, w]) => ({ ...w, id }))
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.n - b.n);
};

// ---------- запись на устройство ----------
let ft, busy = false;
const put = (path, data) => {
  out[path] = data && clone(data); keep();
  if (path.startsWith('workouts/')) set({ W: merged() });
  clearTimeout(ft); ft = setTimeout(flush, 500);
};
async function flush() {
  if (busy || S.phase !== 'ready') return; busy = true;
  let again = 0, err = '';
  for (const k of Object.keys(out)) {
    const v = out[k];
    try { await local.write([[k, v]]); if (out[k] === v) delete out[k]; else again = 300; }
    catch (e) {
      err = e?.code === 'quota_exceeded' ? 'На телефоне закончилось место. Освободите память, запись повторится сама.'
        : 'Память телефона пока не отвечает. Не закрывайте журнал, запись повторится сама.';
      again = 3000; break;
    }
  }
  busy = false; keep(); if (S.err !== err) set({ err });
  if (again) { clearTimeout(ft); ft = setTimeout(flush, again); }
}
const setD = (D, patch) => { set({ D, ...patch }); put('state/draft', { d: D }); };

// ---------- история ----------
export const past = (name, date, id) => S.W.filter(w => w.id !== id && (!date || w.date <= date) && w.ex.some(e => e.e === name));
export const names = () => { const m = new Map(); for (const w of S.W) for (const e of w.ex) m.set(e.e, { e: e.e, m: e.m, p: w.p, last: w.date }); return [...m.values()].sort((a, b) => a.last < b.last ? 1 : -1); };
export const nextN = p => Math.max(0, ...S.W.filter(w => w.p == p).map(w => w.n || 0)) + 1;
export const stat = D => { const s = D.ex.flatMap(e => e.s), d = s.filter(x => x.ok); return [d.length, s.length, d.reduce((a, x) => a + kg(x) * reps(x), 0)]; };
const fresh = s => ({ a: s.a, d: s.d ? 1 : 0, r: s.r, q: s.q ?? null, t: null, c: s.c || '2-1-2', k: s.k ? 1 : 0, ok: 0 });

const meta = () => local.get('local/copy') || { ids: [] };
export const uncopied = () => { const s = new Set(meta().ids); return S.W.filter(w => !s.has(w.id)).length; };
export const copied = () => { const m = meta(), n = uncopied(); return !m.at ? 'Копию вы ещё не сохраняли.' : `Последняя копия: ${dm(m.at)}${n ? `, новых тренировок с тех пор: ${n}` : ''}.`; };

// ---------- действия ----------
let tt;
export const toast = (text, undo) => { clearTimeout(tt); set({ toast: { text, undo } }); tt = setTimeout(() => set({ toast: null }), undo ? 8000 : 4000); };
export const hideToast = () => set({ toast: null });
const top = (y = 0) => ({ y }); // новый объект: App прокрутит страницу после отрисовки
let hy = 0;

const change = (fn, patch) => { const b = S.D, D = clone(b); fn(D); setD(D, { bad: null, ...patch }); return b; };
const undoable = (text, fn, patch) => { const id = S.D.at, b = change(fn, patch); toast(text, () => { if (S.D?.at === id) setD(b); }); };

export const rest = { start: 0, audio: null };
export const act = {
  tab(tab) { set({ tab, ...(S.tab === tab ? { detail: null, exo: null } : {}), scroll: top() }); keep(); },
  start(p) {
    const w = S.W.filter(x => x.p === p).at(-1);
    setD({ p, n: nextN(p), date: today(), at: Date.now(), bw: w?.bw ?? null, brk: 0, note: '', ts: 0, ex: w ? w.ex.map(e => ({ e: e.e, m: e.m, s: e.s.map(fresh) })) : [] }, { open: null, menu: null, scroll: top() });
  },
  menu(i) { set({ menu: S.menu === i ? null : i, bad: null }); },
  open(k) { set({ open: S.open === k ? null : k, bad: null }); },
  move(i, by) { const j = i + by; change(D => { [D.ex[i], D.ex[j]] = [D.ex[j], D.ex[i]]; }, { menu: j, open: null }); },
  removeExercise(i) { undoable('Упражнение убрано', D => { D.ex.splice(i, 1); }, { menu: null, open: null }); },
  removeSet(i, j) { undoable('Подход удалён', D => { const e = D.ex[i]; e.s.splice(j, 1); if (!e.s.length) D.ex.splice(i, 1); }, { open: null }); },
  addSet(i) { change(D => { const s = D.ex[i].s; s.push({ ...fresh(s.at(-1)), k: 0 }); }); },
  double(i, j) { change(D => { const s = D.ex[i].s[j]; s.d = s.d ? 0 : 1; }); },
  field(i, j, f, v) {
    const bad = S.bad?.k === i + '-' + j ? { ...S.bad, [f]: false } : S.bad;
    change(D => { D.ex[i].s[j][f] = f === 'q' ? (v ? +v : null) : f === 'k' ? +v : f === 't' ? v || null : v; }, { bad });
  },
  done(i, j) {
    const s = S.D.ex[i].s[j], edit = S.D.edit;
    if (!s.ok && !good(s)) { set({ bad: { k: i + '-' + j, a: !(val(s.a) > 0), r: !(val(s.r) > 0) } }); return toast('Укажите вес и повторы'); }
    if (!edit && !s.ok) { try { rest.audio ||= new (window.AudioContext || window.webkitAudioContext)(); rest.audio.resume(); } catch { } }
    const on = !s.ok && !edit;
    change(D => { const x = D.ex[i].s[j]; x.ok = x.ok ? 0 : 1; if (on) { x.t = now(); D.ts = Date.now(); } }, on ? { restOff: false } : {});
  },
  addExercise(e, m) { const h = past(e).at(-1); change(D => { D.ex.push({ e, m, s: h ? pick(h, e).map(fresh) : [fresh({ a: '', r: '' })] }); }, { dialog: null }); },
  dialog(dialog) { set({ dialog }); },
  finish() {
    const { D } = S, [a] = stat(D);
    if (D.ex.flatMap(e => e.s).some(s => s.ok && !good(s))) return toast('В отмеченном подходе нет веса или повторов');
    if (!a) return toast('Отметьте хотя бы один подход');
    set({ dialog: 'finish' });
  },
  patch(p) { change(D => { Object.assign(D, p); }); },
  save(minutes) {
    const { D } = S, w = { p: D.p, n: D.n, date: D.date, bw: D.bw, brk: D.brk, dur: val(minutes), note: D.note.trim(), ex: [] };
    for (const e of D.ex) { const s = e.s.filter(x => x.ok).map(x => ({ a: val(x.a), d: x.d, r: val(x.r), q: x.q, t: x.t, c: x.c, k: x.k })); if (s.length) w.ex.push({ e: e.e, m: e.m, s }); }
    const id = D.edit || `${D.p}-${D.n}-${D.at.toString(36)}`;
    put('workouts/' + id, w); setD(null, { dialog: null, tab: 'his', detail: id, scroll: top() }); toast('Тренировка сохранена');
  },
  cancel() {
    const b = S.D; setD(null, { tab: b.edit ? 'his' : 'go', scroll: top() });
    toast(b.edit ? 'Правки отменены' : 'Тренировка отменена', () => { if (S.D) return toast('Уже начата другая тренировка'); setD(b, { tab: 'go', scroll: top() }); });
  },
  filter(hp) { set({ hp }); }, program(pp) { set({ pp }); },
  detail(detail) { hy = scrollY; set({ detail, scroll: top() }); },
  exercise(exo) { hy = scrollY; set({ exo, scroll: top() }); },
  back() { set({ detail: null, exo: null, scroll: top(hy) }); },
  edit() {
    if (S.D) return toast('Сначала завершите текущую тренировку');
    const { id, ...w } = clone(S.W.find(x => x.id === S.detail));
    setD({ ...w, edit: id, at: Date.now(), ts: 0, note: w.note || '', ex: w.ex.map(e => ({ ...e, s: e.s.map(s => ({ ...s, ok: 1 })) })) }, { open: null, menu: null, tab: 'go', scroll: top() });
  },
  remove() {
    const { id, ...w } = clone(S.W.find(x => x.id === S.detail)); set({ detail: null, scroll: top() }); put('workouts/' + id, null);
    toast('Тренировка удалена', () => put('workouts/' + id, w));
  },
  rest(v) { set({ rest: v }); put('state/settings', { ...(local.get('state/settings') || {}), rest: v }); },
  hideRest() { set({ restOff: true }); },
  async copy() {
    const docs = Object.fromEntries(S.W.map(({ id, ...w }) => [id, w]));
    try {
      await local.saveFile(`Тренировки копия ${today()}.json`, JSON.stringify({ app: 'fit', v: 1, date: today(), settings: local.get('state/settings') || null, workouts: docs }));
      await local.write([['local/copy', { at: today(), ids: Object.keys(docs) }]]); toast('Копия готова');
    } catch (e) { if (e?.code !== 'declined') toast('Сохранить копию не получилось, попробуйте ещё раз'); }
  },
  async load(file) {
    try {
      const j = JSON.parse(await file.text()); if (j?.app !== 'fit' || !j.workouts) throw 0;
      const have = new Set(S.W.map(w => w.id)), L = Object.entries(j.workouts).filter(([id, w]) => /^[\w-]+$/.test(id) && isWorkout(w)), add = L.filter(([id]) => !have.has(id)), bad = Object.keys(j.workouts).length - L.length;
      const ids = [...new Set([...meta().ids, ...add.map(x => x[0])])];
      await local.write([...add.map(([id, w]) => ['workouts/' + id, w]), ['local/copy', { at: meta().at || j.date, ids }], ...(j.settings && !local.get('state/settings') ? [['state/settings', j.settings]] : [])]);
      set({ scroll: top() }); toast(`Загружено тренировок: ${add.length}${L.length - add.length ? `, уже были: ${L.length - add.length}` : ''}${bad ? `, не прочитано: ${bad}` : ''}`);
    } catch { toast('Этот файл не подходит. Нужен файл «Мои тренировки» или копия из журнала.'); }
  },
  async excel() {
    try {
      if (!window.XLSX) await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'xlsx.full.min.js'; s.onload = r; s.onerror = j; document.head.append(s); });
      const { W } = S, { XLSX } = window, ru = s => s.split('-').reverse().join('.'), wb = XLSX.utils.book_new(), R = v => Math.round(v * 100) / 100;
      const a = [['Дата', 'Программа', '№', 'Тоннаж, кг', 'Подходы', 'Повторы', 'Длительность, мин', 'Перерыв, мин', 'Вес тела, кг', 'Примечание'], ...W.map(w => [ru(w.date), P[w.p], w.n, R(ton(w)), sets(w).length, R(sets(w).reduce((x, s) => x + reps(s), 0)), w.dur, w.brk, w.bw, w.note])];
      const c = [['Дата', 'Программа', '№', 'Упражнение', 'Мышца', 'Подход', 'Вес, кг', 'Повторы', 'RPE', 'Время', 'Темп', 'Тип', 'Тоннаж, кг'], ...W.flatMap(w => w.ex.flatMap(e => e.s.map((s, i) => [ru(w.date), P[w.p], w.n, e.e, e.m, i + 1, R(kg(s)), s.r, s.q, s.t, s.c, s.k ? 'разминка' : 'рабочий', R(kg(s) * reps(s))])))];
      for (const [n, d, wd] of [['Тренировки', a, [11, 24, 5, 12, 9, 9, 18, 13, 13, 40]], ['Подходы', c, [11, 24, 5, 46, 18, 8, 9, 9, 6, 8, 8, 10, 12]]]) { const s = XLSX.utils.aoa_to_sheet(d); s['!cols'] = wd.map(wch => ({ wch })); XLSX.utils.book_append_sheet(wb, s, n); }
      await local.saveFile(`Тренировки ${today()}.xlsx`, XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
    } catch (e) { if (e?.code !== 'declined') toast(e?.code === 'again' ? 'Файл готов, нажмите ещё раз' : 'Сохранить файл не получилось'); }
  },
};

// ---------- запуск ----------
export async function boot() {
  navigator.storage?.persist?.().catch(() => { });
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    // Новая версия включается сразу: страница один раз перезагружается, черновик тренировки при этом сохраняется.
    if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => {
      const go = () => { if (S.dialog || /INPUT|SELECT/.test(document.activeElement?.tagName)) setTimeout(go, 3000); else location.reload(); }; go();
    }, { once: true });
    navigator.serviceWorker.register('sw.js').catch(() => { });
    navigator.serviceWorker.ready.then(() => set({ offline: true }));
  }
  if (S.needInstall) return;
  const valid = d => d && Array.isArray(d.ex) && P[d.p] ? d : null;
  if ('state/draft' in out) set({ D: valid(out['state/draft']?.d) });
  const slow = setTimeout(() => set({ phase: 'slow', stale: 'Память телефона пока не отвечает' }), 10000);
  try { await local.ready; }
  catch { clearTimeout(slow); return set({ phase: 'broken', stale: 'Нет доступа к памяти телефона.' }); }
  clearTimeout(slow);
  const read = () => { base = Object.fromEntries(local.under('workouts/')); const r = (out['state/settings'] || local.get('state/settings'))?.rest; return { W: merged(), rest: r || 180 }; };
  local.subscribe(list => { if (list.some(([p]) => p.startsWith('workouts/') || p === 'state/settings' || p === 'local/copy')) set(read()); });
  set({ ...read(), phase: 'ready', stale: '', ...('state/draft' in out ? {} : { D: valid(local.get('state/draft')?.d) }) });
  flush();
}
