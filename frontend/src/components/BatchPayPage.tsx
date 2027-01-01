import { useState, type FormEvent } from 'react'
import { GlowButton, SoftCard, PageShell } from './panels'

type Row = { id: string; username: string; amount: string }

export default function BatchPayPage({
  signedIn,
  busy,
  onSignIn,
  onSubmit,
}: {
  signedIn: boolean
  busy: boolean
  onSignIn: () => void
  onSubmit: (rows: { username: string; amount: number }[]) => Promise<void>
}) {
  const [rows, setRows] = useState<Row[]>([
    { id: 'a', username: '', amount: '' },
    { id: 'b', username: '', amount: '' },
  ])

  const parsed = rows
    .map((r) => ({
      username: r.username.replace(/^@/, '').trim(),
      amount: Math.round(Number(r.amount) * 100) / 100,
    }))
    .filter((r) => r.username && Number.isFinite(r.amount) && r.amount > 0)
  const total = parsed.reduce((n, r) => n + r.amount, 0)

  function setRow(id: string, patch: Partial<Row>) {
    setRows((rs) => rs.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!parsed.length) return
    if (!signedIn) return onSignIn()
    await onSubmit(parsed)
  }

  return (
    <PageShell>
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <SoftCard>
          <form onSubmit={submit} className="space-y-3">
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">Who are you paying?</p>
            {rows.map((r) => (
              <div key={r.id} className="flex gap-2">
                <input
                  value={r.username}
                  onChange={(e) => setRow(r.id, { username: e.target.value })}
                  placeholder="@pi_username"
                  className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-sm text-fg outline-none focus:ring-2 focus:ring-lime"
                />
                <div className="flex w-28 items-center gap-1 rounded-xl border border-line bg-bg px-2 py-2">
                  <span className="text-xs text-muted">π</span>
                  <input
                    value={r.amount}
                    onChange={(e) => setRow(r.id, { amount: e.target.value })}
                    inputMode="decimal"
                    placeholder="0.00"
                    className="w-full bg-transparent text-sm text-fg outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setRows((rs) => (rs.length <= 1 ? rs : rs.filter((x) => x.id !== r.id)))}
                  className="text-muted hover:text-fg"
                  aria-label="Remove"
                >
                  ×
                </button>
              </div>
            ))}
            {rows.length < 20 && (
              <button
                type="button"
                onClick={() => setRows((rs) => [...rs, { id: crypto.randomUUID(), username: '', amount: '' }])}
                className="w-full rounded-full border border-line bg-surface py-2.5 text-sm font-semibold text-fg"
              >
                + Add person
              </button>
            )}
            <GlowButton type="submit" busy={busy} disabled={!parsed.length || busy}>
              {!signedIn ? 'Sign in with Pi to send' : total ? `Send π${total.toFixed(2)}` : 'Send payments'}
            </GlowButton>
          </form>
        </SoftCard>
        <SoftCard className="bg-raised">
          <p className="text-xs font-semibold tracking-wider text-muted uppercase">Total to send</p>
          <p className="mt-2 text-4xl font-bold tabular-nums text-fg">π{total.toFixed(2)}</p>
          <p className="mt-2 text-sm text-muted">
            {parsed.length ? `${parsed.length} ready` : 'Add a person and an amount.'}
          </p>
        </SoftCard>
      </div>
    </PageShell>
  )
}
