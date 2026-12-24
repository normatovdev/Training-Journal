// Хранилище на устройстве: IndexedDB. Журнал всегда читает и пишет сюда, Supabase только синхронизирует.
const mem = new Map(), subs = new Set();
let idb;

const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('fit', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('docs');
  r.onsuccess = () => { idb = r.result; idb.onclose = idb.onversionchange = () => { try { idb?.close(); } catch { } idb = null; }; ok(); };
  r.onerror = () => no(r.error);
});
const load = async () => {
  await open();
  await new Promise((ok, no) => {
    const s = idb.transaction('docs').objectStore('docs'), k = s.getAllKeys(), v = s.getAll();
    s.transaction.oncomplete = () => { mem.clear(); k.result.forEach((p, i) => mem.set(p, v.result[i])); ok(); };
    s.transaction.onerror = s.transaction.onabort = () => no(s.transaction.error);
  });
};
export const ready = load();
ready.catch(() => { });

export const get = p => mem.get(p);
export const under = prefix => [...mem].filter(([p]) => p.startsWith(prefix)).map(([p, d]) => [p.slice(prefix.length), d]);
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };

// Эти документы уходят в облако. Черновик тренировки и служебные записи остаются на устройстве.
export const synced = p => p.startsWith('workouts/') || p === 'state/settings';
// Отметка «изменено здесь»: всегда новее последней известной версии, даже если часы телефона отстают.
const mark = p => ['sync/q/' + p, { at: Math.max(Date.now(), (mem.get('sync/v/' + p) || 0) + 1) }];

const commit = async list => {
  await ready; if (!idb) await open();
  await new Promise((ok, no) => {
    let t; try { t = idb.transaction('docs', 'readwrite', { durability: 'strict' }); } catch (e) { idb = null; return no(e); }
    const s = t.objectStore('docs'); for (const [p, d] of list) d == null ? s.delete(p) : s.put(d, p);
    t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error?.name === 'QuotaExceededError' ? { code: 'quota_exceeded' } : { code: 'unavailable' });
  });
  for (const [p, d] of list) d == null ? mem.delete(p) : mem.set(p, d);
  subs.forEach(f => f(list));
};
// Записи идут строго по очереди. build вызывается, когда предыдущие уже применены.
let chain = Promise.resolve();
const queue = build => { const r = chain.then(async () => { const l = build(); if (l.length) await commit(l); }); chain = r.catch(() => { }); return r; };

// Правка пользователя: [[путь, документ|null]] одной транзакцией вместе с отметкой для отправки.
export const write = list => queue(() => list.flatMap(([p, d]) => [[p, d && structuredClone(d)], ...(synced(p) ? [mark(p)] : [])]));
// Служебная запись синхронизации, без отметок.
export const writeRaw = build => queue(build);

const TYPES = { json: 'application/json', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
export const saveFile = async (filename, data) => {
  const file = new File([data], filename, { type: TYPES[filename.split('.').pop()] });
  if (/iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (e) { throw { code: e.name === 'AbortError' ? 'declined' : e.name === 'NotAllowedError' ? 'again' : 'unavailable' }; }
  } else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
};
