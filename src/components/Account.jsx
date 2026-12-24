import { useState } from 'react';
import { act } from '../store.js';
import { auth, pending, replaceAccount, signOut, sync, syncState } from '../lib/sync.js';
import { Btn, Dialog, Month, Row, field, label } from './ui.jsx';

export default function Account() {
  const { user, phase } = syncState(), n = pending(), text = 'text-mut text-[14px] m-0';
  if (!user) return <><Month>Синхронизация</Month><p className={text}>Войдите, чтобы записи были на всех ваших устройствах и не пропали вместе с телефоном.</p><Row><Btn onClick={() => act.dialog('login')}>Войти или создать аккаунт</Btn></Row></>;
  if (phase === 'other') return <><Month>Синхронизация</Month><p className={text}>На этом устройстве записи другого аккаунта. Чтобы открыть записи {user.email}, их нужно стереть отсюда.{n ? ` Не отправлено в облако: ${n}. Они пропадут, сначала сохраните копию.` : ' В облаке они останутся.'}</p><Row><Btn onClick={replaceAccount}>Стереть и загрузить мои</Btn><Btn onClick={signOut}>Выйти</Btn></Row></>;
  const state = phase === 'busy' ? 'Синхронизирую…' : phase === 'offline' ? 'Нет интернета. Записи отправятся сами, когда он появится.' : phase === 'error' ? 'Облако не отвечает. Записи целы на устройстве, отправка повторится сама.' : n ? 'Отправляю изменения…' : 'Все записи сохранены в облаке.';
  return <><Month>Синхронизация</Month><p className={text} role="status">{user.email}. {state}{n && phase !== 'busy' ? ` Ждут отправки: ${n}.` : ''}</p><Row><Btn onClick={sync}>Синхронизировать</Btn><Btn onClick={signOut}>Выйти</Btn></Row></>;
}

export function Login() {
  const [email, setEmail] = useState(''), [pass, setPass] = useState(''), [wait, setWait] = useState(false), [msg, setMsg] = useState(null);
  const go = async kind => {
    if (!email.trim() || !pass) return setMsg({ error: 'Введите почту и пароль.' });
    setWait(true); setMsg(null); const r = await auth(kind, email.trim(), pass); setWait(false);
    if (r.error || r.info) setMsg(r); else act.dialog(null);
  };
  return <Dialog title="Аккаунт" onClose={() => act.dialog(null)}><form onSubmit={e => { e.preventDefault(); go('in'); }}>
    <div className="grid gap-3"><label className={label}>Почта<input className={field} type="email" autoComplete="username" autoCapitalize="none" value={email} onChange={e => setEmail(e.target.value)} /></label><label className={label}>Пароль<input className={field} type="password" autoComplete="current-password" value={pass} onChange={e => setPass(e.target.value)} /></label></div>
    {msg && <p role="alert" className={msg.error ? 'text-bad mb-0' : 'text-good mb-0'}>{msg.error || msg.info}</p>}
    <Btn kind="y" big type="submit" className="mt-4" disabled={wait}>{wait ? 'Подождите…' : 'Войти'}</Btn>
    <Row><Btn type="button" disabled={wait} onClick={() => go('up')}>Создать аккаунт</Btn><Btn type="button" onClick={() => act.dialog(null)}>Закрыть</Btn></Row></form></Dialog>;
}
