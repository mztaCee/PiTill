import { useMemo, useState, type FormEvent } from 'react'
import { FieldLabel, GlowButton, GlowPanel, PageShell, SoftCard } from './panels'

type Row = { id: string; username: string; amount: string }

function emptyRow(): Row {
  return { id: Math.random().toString(36).slice(2), username: '', amount: '' }
}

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
  const [rows, setRows] = useState<Row[]>([emptyRow(), emptyRow()])

  const parsed = useMemo(
    () =>
      rows
        .map((r) => ({
          username: r.username.replace(/^@/, '').trim(),
          amount: Math.round(Number(r.amount) * 100) / 100,
        }))
        .filter((r) => r.username && Number.isFinite(r.amount) && r.amount > 0),
    [rows],
  )
  const total = parsed.reduce((n, r) => n + r.amount, 0)

  function setRow(id: string, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  async function run(e: FormEvent) {
    e.preventDefault()
    if (!signedIn) return onSignIn()
    if (!parsed.length) return
    await onSubmit(parsed)
  }

  return (
    <PageShell>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <SoftCard>
          <form onSubmit={(e) => void run(e)} className="space-y-4">
            <div className="flex items-center justify-between">
              <FieldLabel>Who are you paying?</FieldLabel>
              <span className="text-xs text-slate-500">{rows.length} of 20 rows</span>
            </div>
            <div className="space-y-2">
              {rows.map((r) => (
                <div key={r.id} className="flex items-center gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-500 dark:bg-slate-800">
                    ?
                  </span>
                  <input
                    value={r.username}
                    onChange={(e) => setRow(r.id, { username: e.target.value })}
                    placeholder="@pi_username"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                  <div className="flex w-28 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 dark:border-slate-700 dark:bg-slate-950">
                    <span className="text-xs text-slate-400">π</span>
                    <input
                      value={r.amount}
                      onChange={(e) => setRow(r.id, { amount: e.target.value })}
                      inputMode="decimal"
                      placeholder="0.00"
                      className="w-full bg-transparent text-sm outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setRows((rs) => (rs.length <= 1 ? rs : rs.filter((x) => x.id !== r.id)))}
                    className="text-slate-400 hover:text-slate-600"
                    aria-label="Remove"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            {rows.length < 20 && (
              <button
                type="button"
                onClick={() => setRows((rs) => [...rs, emptyRow()])}
                className="w-full rounded-2xl border border-dashed border-slate-300 py-3 text-sm font-semibold text-slate-600 dark:border-slate-600 dark:text-slate-300"
              >
                + Add person
              </button>
            )}
            <GlowButton type="submit" busy={busy} disabled={busy || (signedIn && !parsed.length)}>
              {!signedIn ? 'Sign in with Pi to send' : 'Send payments'}
            </GlowButton>
          </form>
        </SoftCard>

        <GlowPanel>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total to send</p>
          <p className="mt-2 text-4xl font-bold tabular-nums">π{total.toFixed(2)}</p>
          <p className="mt-2 text-sm text-slate-400">{parsed.length ? `${parsed.length} ready` : 'Add a person and an amount to start.'}</p>
          <div className="mt-6 space-y-2 border-t border-white/10 pt-4 text-sm text-slate-300">
            <div className="flex justify-between">
              <span>Ready to send</span>
              <span>{parsed.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Network</span>
              <span className="text-teal-300">Pi A2U (next)</span>
            </div>
          </div>
        </GlowPanel>
      </div>
    </PageShell>
  )
}
