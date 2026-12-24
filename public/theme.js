// Выполняется до отрисовки страницы, чтобы при выбранной теме экран не мигал.
try { const t = localStorage.getItem('fit-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch { }
