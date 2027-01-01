import { useEffect, useState } from 'react'
import { setTheme, readTheme, type ThemeMode } from '../theme'
import { PageShell, SoftCard } from './panels'

export default function SettingsPage({
  signedIn,
  username,
  onSignIn,
  onSignOut,
  onPrivacy,
  signInBusy,
}: {
  signedIn: boolean
  username?: string
  onSignIn: () => void
  onSignOut: () => void
  onPrivacy: () => void
  signInBusy?: boolean
}) {
  const [mode, setMode] = useState<ThemeMode>(() => readTheme())

  useEffect(() => {
    const onTheme = () => setMode(readTheme())
    window.addEventListener('tillora-theme', onTheme)
    return () => window.removeEventListener('tillora-theme', onTheme)
  }, [])

  function pick(next: ThemeMode) {
    setTheme(next)
    setMode(next)
  }

  return (
    <PageShell className="max-w-3xl">
      <SoftCard>
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lime text-lg font-black text-ink">
            {username ? username.slice(0, 2).toUpperCase() : 'T'}
          </span>
          <div>
            <p className="text-xl font-bold text-fg">{signedIn ? `@${username}` : 'Guest'}</p>
            <p className="text-sm text-muted">
              {signedIn ? 'Signed in with Pi' : 'Browsing Tillora — sign in when you need to pay or charge'}
            </p>
          </div>
        </div>
      </SoftCard>

      <div className="grid gap-4 sm:grid-cols-2">
        <SoftCard>
          <p className="text-sm font-semibold text-fg">Appearance</p>
          <p className="mt-1 text-xs text-muted">How Tillora looks on this device</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(['light', 'dark', 'system'] as ThemeMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => pick(m)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
                  mode === m ? 'bg-lime text-ink' : 'bg-raised text-fg'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs leading-5 text-muted">
            Light is white with green surfaces. Dark is olive with lime actions.
          </p>
        </SoftCard>

        <SoftCard>
          <p className="text-sm font-semibold text-fg">Network</p>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Payments</dt>
              <dd className="font-medium text-fg">Pi · Staging</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Product</dt>
              <dd className="font-medium text-fg">Tillora</dd>
            </div>
          </dl>
        </SoftCard>

        <SoftCard>
          <p className="text-sm font-semibold text-fg">Account</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {!signedIn ? (
              <button
                type="button"
                disabled={signInBusy}
                onClick={onSignIn}
                className="rounded-full bg-lime px-4 py-2 text-sm font-bold text-ink disabled:opacity-60"
              >
                {signInBusy ? 'Signing in…' : 'Sign in with Pi'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-fg"
              >
                Sign out
              </button>
            )}
            <button
              type="button"
              onClick={onPrivacy}
              className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-fg"
            >
              Privacy policy
            </button>
          </div>
        </SoftCard>
      </div>
    </PageShell>
  )
}
