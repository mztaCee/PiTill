import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { listTillSales, type TillSale } from '../pi-api'
import { GlowButton, GlowPanel, SoftCard, PageShell } from './panels'
import { StoreIcon } from './icons'

const QUICK = [1, 5, 10, 25]
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'] as const

function parsePi(raw: string) {
  const value = Number(raw)
  if (!Number.isFinite(value) || value <= 0) return 0
  return Math.round(value * 100) / 100
}

export default function MerchantTillPage({
  signedIn,
  token,
  busy,
  status,
  onSignIn,
  onCreateSale,
  onOpenSale,
}: {
  signedIn: boolean
  token: string
  busy: boolean
  status: string
  onSignIn: () => void
  onCreateSale: (amount: number) => Promise<string | null>
  onOpenSale: (saleId: string) => void
}) {
  const [amount, setAmount] = useState('')
  const [sales, setSales] = useState<TillSale[]>([])
  const pi = parsePi(amount)

  const refresh = useCallback(async () => {
    if (!token) return
    try {
      const data = await listTillSales(token)
      setSales(data.sales)
    } catch {
      /* guest */
    }
  }, [token])

  useEffect(() => {
    void refresh()
  }, [refresh])

  function put(next: string) {
    if (/^\d{0,6}(\.\d{0,2})?$/.test(next)) setAmount(next.replace(/^0(?=\d)/, ''))
  }

  function press(key: (typeof KEYS)[number]) {
    if (key === 'del') return setAmount((a) => a.slice(0, -1))
    if (key === '.' && amount.includes('.')) return
    put((amount === '' && key === '.' ? '0' : amount) + key)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!pi) return
    if (!signedIn) return onSignIn()
    const id = await onCreateSale(pi)
    if (id) {
      setAmount('')
      void refresh()
      onOpenSale(id)
    }
  }

  const sessionPaid = sales.filter((s) => s.status === 'paid')
  const taken = sessionPaid.reduce((n, s) => n + s.amount, 0)

  return (
    <PageShell>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <GlowPanel className="min-h-[28rem]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime text-ink shadow-sm">
                <StoreIcon width={20} height={20} />
              </span>
              <div>
                <p className="font-bold text-fg">Merchant till</p>
                <p className="text-xs text-muted">Charge customers in Pi</p>
              </div>
            </div>
            <span className="rounded-full bg-lime-soft px-2.5 py-1 text-[11px] font-semibold text-fg">Open</span>
          </div>
          <p className="text-center text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">Charge customer</p>
          <p className="mt-1 text-center text-5xl font-bold tabular-nums text-fg">
            <span className="text-2xl text-muted">π</span> {amount || '0.00'}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            {QUICK.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setAmount(String(q))}
                className="rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-fg ring-1 ring-line"
              >
                π{q}
              </button>
            ))}
          </div>
          <div className="mx-auto mt-4 grid max-w-xs grid-cols-3 gap-2">
            {KEYS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => press(k)}
                className="min-h-12 rounded-2xl bg-surface text-lg font-semibold text-fg ring-1 ring-line"
              >
                {k === 'del' ? '⌫' : k}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="mt-5">
            <GlowButton type="submit" busy={busy} disabled={!pi || busy}>
              {!signedIn ? 'Sign in with Pi to charge' : pi ? `Charge π${pi.toFixed(2)}` : 'Enter an amount'}
            </GlowButton>
          </form>
          {status ? <p className="mt-3 text-center text-xs text-muted">{status}</p> : null}
        </GlowPanel>

        <div className="space-y-4">
          <SoftCard>
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">This session</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-raised p-4">
                <p className="text-xs text-muted">Sales</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-fg">{sessionPaid.length}</p>
              </div>
              <div className="rounded-2xl bg-lime-soft p-4">
                <p className="text-xs text-muted">Taken</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-fg">π{taken.toFixed(2)}</p>
              </div>
            </div>
          </SoftCard>
          <SoftCard>
            <p className="text-sm font-semibold text-fg">How the till works</p>
            <ol className="mt-3 space-y-2 text-sm leading-6 text-muted">
              <li>1. Key in the amount the customer owes, in Pi.</li>
              <li>2. Customer pays with Pi (U2A) in the Pi Browser.</li>
              <li>3. Sale lands as paid; loyalty stamps when configured.</li>
            </ol>
          </SoftCard>
        </div>
      </div>
    </PageShell>
  )
}
