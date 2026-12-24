import { useState } from 'react';
const KEY = 'fit-theme', read = () => { try { return localStorage.getItem(KEY) || 'auto'; } catch { return 'auto'; } };
export function useTheme() {
  const [theme, setTheme] = useState(read);
  return [theme, t => {
    try { t === 'auto' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, t); } catch { }
    if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
    setTheme(t);
  }];
}
