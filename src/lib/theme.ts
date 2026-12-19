const KEY = 'tracy_theme';

export type ThemeMode = 'night' | 'day';

export function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'day' || saved === 'night') return saved;
  } catch {}
  return 'night';
}

export function applyTheme(mode: ThemeMode) {
  const html = document.documentElement;
  if (mode === 'day') {
    html.classList.add('light');
  } else {
    html.classList.remove('light');
  }
  try {
    localStorage.setItem(KEY, mode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'day' ? '#FBF6EF' : '#0B070D');
  } catch {}
}
