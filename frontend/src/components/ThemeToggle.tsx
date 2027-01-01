import { useEffect, useState } from 'react'
import { applyTheme, readTheme, resolvedDark, setTheme, type ThemeMode } from '../theme'
import { MoonIcon, SunIcon } from './icons'

export default function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>(() => readTheme())
  const dark = resolvedDark(mode)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      if (readTheme() === 'system') {
        applyTheme('system')
        setMode('system')
      }
    }
    mq.addEventListener('change', onChange)
    const onTheme = () => setMode(readTheme())
    window.addEventListener('tillora-theme', onTheme)
    return () => {
      mq.removeEventListener('change', onChange)
      window.removeEventListener('tillora-theme', onTheme)
    }
  }, [])

  function toggle() {
    const next: ThemeMode = dark ? 'light' : 'dark'
    setTheme(next)
    setMode(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-fg transition hover:bg-raised"
    >
      {dark ? <SunIcon width={18} height={18} /> : <MoonIcon width={18} height={18} />}
    </button>
  )
}
