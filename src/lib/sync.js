// Синхронизация с Supabase: отправить свои правки, забрать чужие. Побеждает более поздняя правка документа.
import { createClient } from '@supabase/supabase-js';
import { ready, get, under, synced, subscribe, writeRaw } from './local.js';

const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_KEY;
export const sb = url && key ? createClient(url, key, { auth: { storageKey: 'fit-auth' } }) : null;

const TABLE = 'fit_docs', PAGE = 500, CHUNK = 200;
let S = { user: null, phase: 'idle' }; // phase: idle | busy | ok | offline | error | other
const subs = new Set();
const set = p => { S = { ...S, ...p }; subs.forEach(f => f()); };
export const onSync = f => { subs.add(f); return () => subs.delete(f); };
export const syncState = () => S;
export const pending = () => under('sync/q/').length;

const alive = id => { if (S.user?.id !== id || S.phase === 'other') throw Error('account changed'); };

async function push(id) {
  const q = under('sync/q/');
  for (let i = 0; i < q.length; i += CHUNK) {
    alive(id);
    const part = q.slice(i, i + CHUNK);
    const { error } = await sb.from(TABLE).upsert(part.map(([path, m]) => ({ user_id: id, path, data: get(path) ?? null, updated_at: new Date(m.at).toISOString() })), { onConflict: 'user_id,path' });
    if (error) throw error;
    // Если за время отправки документ снова изменили, отметка остаётся до следующего раза.
    await writeRaw(() => part.filter(([p, m]) => get('sync/q/' + p)?.at === m.at).flatMap(([p, m]) => [['sync/q/' + p, null], ['sync/v/' + p, m.at]]));
  }
}
async function pull(id) {
  const start = get('sync/state')?.cursor;
  // Небольшой запас назад: строка с более ранним временем могла появиться в базе чуть позже.
  let from = start ? new Date(Date.parse(start) - 120000).toISOString() : null;
  for (; ;) {
    let q = sb.from(TABLE).select('path,data,updated_at,synced_at').eq('user_id', id).order('synced_at').order('path').limit(PAGE);
    if (from) q = q.gte('synced_at', from);
    const { data, error } = await q; if (error) throw error;
    alive(id);
    if (!data.length) return;
    const last = data.at(-1).synced_at;
    await writeRaw(() => {
      const l = [];
      for (const r of data) {
        const at = Date.parse(r.updated_at), mine = get('sync/q/' + r.path);
        if (!synced(r.path) || (mine && mine.at > at) || (!mine && get('sync/v/' + r.path) === at)) continue;
        l.push([r.path, r.data], ['sync/v/' + r.path, at], ['sync/q/' + r.path, null]);
      }
      const st = get('sync/state'); if (st?.cursor !== last) l.push(['sync/state', { ...st, cursor: last }]);
      return l;
    });
    if (data.length < PAGE || last === from) return;
    from = last;
  }
}

let running = false, again = false;
export async function sync() {
  const id = S.user?.id; if (!sb || !id || S.phase === 'other' || !get('sync/state')) return;
  if (running) { again = true; return; }
  if (navigator.onLine === false) return set({ phase: 'offline' });
  running = true; if (S.phase !== 'ok') set({ phase: 'busy' });
  try { do { again = false; await push(id); await pull(id); } while (again); set({ phase: 'ok' }); }
  catch (e) { if (S.user?.id === id && S.phase !== 'other') set({ phase: navigator.onLine === false || /fetch|network|load failed/i.test(e?.message || '') ? 'offline' : 'error' }); console.warn('sync', e?.message || e); }
  running = false; if (again) { again = false; sync(); }
}

// Первый вход на устройстве: уже имеющиеся записи отправляются, но не затирают более новые из облака.
const link = id => writeRaw(() => {
  if (get('sync/state')) return [];
  const docs = [...under('workouts/').map(([k]) => 'workouts/' + k), ...(get('state/settings') ? ['state/settings'] : [])];
  return [...docs.filter(p => !get('sync/q/' + p)).map(p => ['sync/q/' + p, { at: 0 }]), ['sync/state', { uid: id, cursor: null }]];
});
async function enter(user) {
  if (user?.id === S.user?.id) return;
  if (!user) return set({ user: null, phase: 'idle' });
  set({ user: { id: user.id, email: user.email }, phase: 'busy' });
  try { await ready; } catch { return set({ phase: 'error' }); }
  const st = get('sync/state');
  if (st && st.uid !== user.id) return set({ phase: 'other' });
  await link(user.id); sync();
}
// На устройстве записи другого аккаунта: стереть их здесь и загрузить записи вошедшего.
export async function replaceAccount() {
  const id = S.user.id;
  await writeRaw(() => [...under('workouts/').map(([k]) => ['workouts/' + k, null]), ...under('sync/').map(([k]) => ['sync/' + k, null]), ['state/settings', null], ['local/copy', null], ['sync/state', { uid: id, cursor: null }]]);
  set({ phase: 'busy' }); sync();
}

const TEXT = {
  invalid_credentials: 'Неверная почта или пароль.', email_not_confirmed: 'Почта не подтверждена. Откройте письмо и нажмите ссылку.',
  user_already_exists: 'Такой аккаунт уже есть. Нажмите «Войти».', email_exists: 'Такой аккаунт уже есть. Нажмите «Войти».',
  weak_password: 'Пароль слишком простой. Нужно не меньше 6 символов.', signup_disabled: 'Создание аккаунтов отключено.',
  email_address_invalid: 'Проверьте адрес почты.', validation_failed: 'Проверьте адрес почты.',
  over_email_send_rate_limit: 'Слишком много писем. Попробуйте через час.', over_request_rate_limit: 'Слишком много попыток. Попробуйте позже.',
};
const explain = e => TEXT[e.code] || (/fetch|network|load failed/i.test(e.message) ? 'Нет связи с сервером. Проверьте интернет.' : 'Не получилось: ' + e.message);
export async function auth(kind, email, password) { // null: вошли, иначе текст для человека
  const { data, error } = kind === 'up'
    ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.href.split(/[?#]/)[0] } })
    : await sb.auth.signInWithPassword({ email, password });
  if (error) return { error: explain(error) };
  return data.session ? {} : { info: 'Мы отправили письмо. Нажмите ссылку в нём, вернитесь сюда и войдите.' };
}
export const signOut = () => sb.auth.signOut({ scope: 'local' });

if (sb) {
  sb.auth.onAuthStateChange((_, session) => setTimeout(() => enter(session?.user)));
  let t; subscribe(list => { if (list.some(([p, d]) => p.startsWith('sync/q/') && d)) { clearTimeout(t); t = setTimeout(sync, 1000); } });
  addEventListener('online', sync);
  addEventListener('offline', () => S.user && S.phase !== 'other' && set({ phase: 'offline' }));
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && sync());
  setInterval(() => document.visibilityState === 'visible' && sync(), 60000);
}
