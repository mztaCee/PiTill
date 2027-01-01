import { useEffect, useState, type FormEvent } from 'react'
import { SoftCard, PageShell, GlowButton } from './panels'

const KEY = 'tillora.vaults.local'

type Vault = { id: string; name: string; amount: number; lockDays: number; createdAt: string }

function load(): Vault[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]') as Vault[]
  } catch {
    return []
  }
}

function save(v: Vault[]) {
  localStorage.setItem(KEY, JSON.stringify(v))
}

export default function VaultsPage({
  signedIn,
  onSignIn,
}: {
  signedIn: boolean
  onSignIn: () => void
}) {
  const [vaults, setVaults] = useState<Vault[]>([])
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [lock, setLock] = useState(0)

  useEffect(() => setVaults(load()), [])

  const total = vaults.reduce((n, v) => n + v.amount, 0)

  function submit(e: FormEvent) {
    e.preventDefault()
    const value = Math.round(Number(amount) * 100) / 100
    if (!name.trim() || !Number.isFinite(value) || value <= 0) return
    const next = [
      { id: `v_${Date.now()}`, name: name.trim(), amount: value, lockDays: lock, createdAt: new Date().toISOString() },
      ...vaults,
    ]
    setVaults(next)
    save(next)
    setName('')
    setAmount('')
  }

  function withdraw(id: string) {
    const next = vaults.filter((v) => v.id !== id)
    setVaults(next)
    save(next)
  }

  return (
    <PageShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <SoftCard className="bg-raised">
          <p className="text-xs font-semibold tracking-wider text-muted uppercase">Total saved</p>
          <p className="mt-2 text-4xl font-bold tabular-nums text-fg">π{total.toFixed(2)}</p>
          {!signedIn && (
            <p className="mt-2 text-xs text-muted">
              Browse freely. Sign in later to move Pi on-chain.{' '}
              <button type="button" onClick={onSignIn} className="font-semibold text-lime">
                Sign in with Pi
              </button>
            </p>
          )}
        </SoftCard>
        <SoftCard>
          <form onSubmit={submit} className="space-y-3">
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
                What are you saving for?
              </span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Vault name"
                className="w-full rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-fg outline-none focus:ring-2 focus:ring-lime"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {['Rent', 'School fees', 'Travel', 'Emergency'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setName(p)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    name === p ? 'bg-lime text-ink' : 'bg-raised text-fg'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
                Amount (Pi)
              </span>
              <input
                value={amount}
                inputMode="decimal"
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-fg outline-none focus:ring-2 focus:ring-lime"
              />
            </label>
            <div>
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
                Lock it until
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  [0, 'No lock'],
                  [7, '1 week'],
                  [30, '30 days'],
                  [90, '90 days'],
                ].map(([d, label]) => (
                  <button
                    key={String(label)}
                    type="button"
                    onClick={() => setLock(Number(d))}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      lock === d ? 'bg-lime text-ink' : 'bg-raised text-fg'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <GlowButton type="submit">Create vault</GlowButton>
          </form>
        </SoftCard>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {vaults.length === 0 && (
          <SoftCard>
            <p className="text-sm text-muted">No vaults yet.</p>
          </SoftCard>
        )}
        {vaults.map((v) => (
          <SoftCard key={v.id}>
            <div className="flex items-center justify-between">
              <p className="font-semibold text-fg">{v.name}</p>
              <span className="rounded-full bg-lime-soft px-2 py-0.5 text-[10px] font-bold uppercase text-fg">
                {v.lockDays ? 'Locked' : 'Unlocked'}
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-fg">π{v.amount.toFixed(2)}</p>
            <button
              type="button"
              disabled={v.lockDays > 0}
              onClick={() => withdraw(v.id)}
              className="mt-3 w-full rounded-full border border-line bg-surface py-2.5 text-sm font-semibold text-fg disabled:opacity-40"
            >
              Withdraw
            </button>
          </SoftCard>
        ))}
      </div>
    </PageShell>
  )
}
