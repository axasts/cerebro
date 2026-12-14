export type Theme = 'light' | 'dark' | 'system'

export function applyTheme(t: Theme) {
  localStorage.setItem('cerebro:theme', t)
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}

export function toggleTheme() {
  applyTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark')
}
