import { SoftCard, PageShell } from './panels'
import { setTheme, readTheme, type ThemeMode } from '../theme'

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
  const mode = readTheme()

  function pick(next: ThemeMode) {
    setTheme(next)
  }

  return (
    <PageShell className="max-w-3xl">
      <SoftCard>
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-indigo-600 text-lg font-black text-white">
            {username ? username.slice(0, 2).toUpperCase() : 'T'}
          </span>
          <div>
            <p className="text-xl font-bold">{signedIn ? `@${username}` : 'Guest'}</p>
            <p className="text-sm text-slate-500">
              {signedIn ? 'Signed in with Pi' : 'Browsing Tillora — sign in when you need to pay or charge'}
            </p>
          </div>
        </div>
      </SoftCard>

      <div className="grid gap-4 sm:grid-cols-2">
        <SoftCard>
          <p className="text-sm font-semibold">Appearance</p>
          <p className="mt-1 text-xs text-slate-500">How Tillora looks on this device</p>
          <div className="mt-3 flex gap-2">
            {(['light', 'dark', 'system'] as ThemeMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => pick(m)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
                  mode === m ? 'bg-teal-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </SoftCard>

        <SoftCard>
          <p className="text-sm font-semibold">Network</p>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Payments</dt>
              <dd className="font-medium">Pi · Staging</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Product</dt>
              <dd className="font-medium">Tillora</dd>
            </div>
          </dl>
        </SoftCard>

        <SoftCard>
          <p className="text-sm font-semibold">Account</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {!signedIn ? (
              <button
                type="button"
                disabled={signInBusy}
                onClick={onSignIn}
                className="rounded-2xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                {signInBusy ? 'Signing in…' : 'Sign in with Pi'}
              </button>
            ) : (
              <button type="button" onClick={onSignOut} className="rounded-2xl bg-red-600/90 px-4 py-2.5 text-sm font-semibold text-white">
                Sign out
              </button>
            )}
            <button type="button" onClick={onPrivacy} className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold dark:border-slate-600">
              Privacy policy
            </button>
          </div>
        </SoftCard>
      </div>
    </PageShell>
  )
}
