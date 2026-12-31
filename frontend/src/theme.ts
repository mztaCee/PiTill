/** Appearance preference for the app shell. */
export type ThemeMode = 'light' | 'dark' | 'system'

export const THEME_KEY = 'tillora.theme'

export function readTheme(): ThemeMode {
  const v = localStorage.getItem(THEME_KEY)
  // Migrate old Zitere key once
  if (!v) {
    const legacy = localStorage.getItem('zitere.theme')
    if (legacy === 'light' || legacy === 'dark' || legacy === 'system') {
      localStorage.setItem(THEME_KEY, legacy)
      return legacy
    }
  }
  return v === 'light' || v === 'dark' || v === 'system' ? v : 'system'
}

export function systemPrefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function resolvedDark(mode: ThemeMode = readTheme()): boolean {
  return mode === 'dark' || (mode === 'system' && systemPrefersDark())
}

export function applyTheme(mode?: ThemeMode): void {
  const dark = resolvedDark(mode ?? readTheme())
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
}

export function setTheme(mode: ThemeMode): void {
  localStorage.setItem(THEME_KEY, mode)
  applyTheme(mode)
  window.dispatchEvent(new Event('tillora-theme'))
}
