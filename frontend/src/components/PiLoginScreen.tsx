import { Button, Card, Screen, ScreenTitle } from './ui'

export default function PiLoginScreen({
  busy,
  error,
  onSignIn,
}: {
  busy: boolean
  error: string
  onSignIn: () => void
}) {
  return (
    <Screen>
      <Card>
        <div className="mb-3 flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="h-9 w-9" />
          <ScreenTitle>Tillora</ScreenTitle>
        </div>
        <p className="text-base text-slate-600 dark:text-slate-300">Sign in with Pi to open the till.</p>
        <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
          Complete sign-in in the Pi Sandbox. After this update, sign in again so Pi can grant payment permissions.
        </p>
        <Button type="button" disabled={busy} onClick={onSignIn}>
          {busy ? 'Signing in…' : 'Sign in with Pi'}
        </Button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </Card>
    </Screen>
  )
}
