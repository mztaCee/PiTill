import { useEffect, useState, type FormEvent } from 'react'
import { SoftCard, PageShell, GlowButton } from './panels'

const KEY = 'tillora.escrow.local'

type Escrow = {
  id: string
  seller: string
  amount: number
  note: string
  status: 'held' | 'released' | 'refunded'
  at: string
}

function load(): Escrow[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]') as Escrow[]
  } catch {
    return []
  }
}

function save(v: Escrow[]) {
  localStorage.setItem(KEY, JSON.stringify(v))
}

export default function EscrowPage({
  signedIn,
  busy,
  status,
  onSignIn,
  onPay,
}: {
  signedIn: boolean
  busy?: boolean
  status?: string
  onSignIn: () => void
  onPay?: (amount: number, sellerUsername: string) => Promise<void>
}) {
  const [escrows, setEscrows] = useState<Escrow[]>([])
  const [seller, setSeller] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => setEscrows(load()), [])

  const held = escrows.filter((e) => e.status === 'held').reduce((n, e) => n + e.amount, 0)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const value = Math.round(Number(amount) * 100) / 100
    const name = seller.replace(/^@/, '').trim()
    if (!name || !Number.isFinite(value) || value < 0.01) return
    if (!signedIn) return onSignIn()
    if (onPay) {
      await onPay(value, name)
    }
    const next: Escrow[] = [
      {
        id: `e_${Date.now()}`,
        seller: name,
        amount: value,
        note: note.trim(),
        status: 'held',
        at: new Date().toISOString(),
      },
      ...escrows,
    ]
    setEscrows(next)
    save(next)
    setAmount('')
    setNote('')
  }

  function patch(id: string, status: Escrow['status']) {
    const next = escrows.map((e) => (e.id === id ? { ...e, status } : e))
    setEscrows(next)
    save(next)
  }

  return (
    <PageShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <SoftCard>
          <form onSubmit={submit} className="space-y-3">
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
                Who are you paying?
              </span>
              <input
                value={seller}
                onChange={(e) => setSeller(e.target.value)}
                placeholder="@pi_username"
                className="w-full rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-fg outline-none focus:ring-2 focus:ring-lime"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
                Amount to lock
              </span>
              <input
                value={amount}
                inputMode="decimal"
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-fg outline-none focus:ring-2 focus:ring-lime"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
                What is it for? <span className="font-medium normal-case tracking-normal">Optional</span>
              </span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Logo design, second-hand phone…"
                className="w-full rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-fg outline-none focus:ring-2 focus:ring-lime"
              />
            </label>
            <GlowButton type="submit" busy={busy}>
              {!signedIn ? 'Sign in with Pi to lock' : 'Lock Pi'}
            </GlowButton>
            {status ? <p className="text-xs text-muted">{status}</p> : null}
          </form>
        </SoftCard>
        <SoftCard className="bg-raised">
          <p className="text-sm font-semibold text-fg">Held by Tillora</p>
          <p className="mt-3 text-4xl font-bold tabular-nums text-fg">π{held.toFixed(2)}</p>
          <ol className="mt-4 space-y-2 text-sm text-muted">
            <li>1. You lock the Pi. The seller sees it is there.</li>
            <li>2. The seller does the work or delivers.</li>
            <li>3. You release it to them, or refund yourself.</li>
          </ol>
        </SoftCard>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {escrows.length === 0 && (
          <SoftCard>
            <p className="text-sm text-muted">No escrow deals yet.</p>
          </SoftCard>
        )}
        {escrows.map((e) => (
          <SoftCard key={e.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-fg">@{e.seller}</p>
                <p className="text-xs text-muted">{e.note || 'No description'}</p>
              </div>
              <span className="rounded-full bg-lime-soft px-2 py-0.5 text-[10px] font-bold uppercase text-fg">
                {e.status}
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-fg">π{e.amount.toFixed(2)}</p>
            {e.status === 'held' && (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => patch(e.id, 'refunded')}
                  className="flex-1 rounded-full border border-line bg-surface py-2 text-sm font-semibold text-fg"
                >
                  Refund me
                </button>
                <button
                  type="button"
                  onClick={() => patch(e.id, 'released')}
                  className="flex-1 rounded-full bg-lime py-2 text-sm font-bold text-ink"
                >
                  Release
                </button>
              </div>
            )}
          </SoftCard>
        ))}
      </div>
    </PageShell>
  )
}
