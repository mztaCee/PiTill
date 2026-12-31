import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { listTillSales, type TillSale } from '../pi-api'
import { GlowButton, GlowPanel, Chip, SoftCard, PageShell } from './panels'
import { StoreIcon } from './icons'

const QUICK = [1, 5, 10, 25]
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'] as const

function parsePi(raw: string) {
  const value = Number(raw)
  if (!Number.isFinite(value) || value <= 0) return 0
  return Math.round(value * 100) / 100
}

/** Full merchant till — always visible. Creating a charge requires Pi session. */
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
      /* guest or offline */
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
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-indigo-600 shadow-lg">
                <StoreIcon width={20} height={20} />
              </span>
              <div>
                <p className="text-base font-bold">Merchant till</p>
                <p className="text-xs text-slate-400">Charge customers in Pi</p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
              ● Open
            </span>
          </div>

          <form onSubmit={(e) => void submit(e)}>
            <p className="mb-1 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              Charge customer
            </p>
            <p className="mb-4 text-center text-5xl font-bold tabular-nums tracking-tight">
              <span className="text-2xl font-semibold text-slate-400">π</span> {amount || '0.00'}
            </p>

            <div className="mb-4 flex flex-wrap justify-center gap-2">
              {QUICK.map((q) => (
                <Chip key={q} type="button" onClick={() => setAmount(String(q))}>
                  π{q}
                </Chip>
              ))}
            </div>

            <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">
              {KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => press(key)}
                  className="rounded-2xl bg-white/5 py-3.5 text-lg font-semibold text-white backdrop-blur hover:bg-white/10"
                >
                  {key === 'del' ? '⌫' : key}
                </button>
              ))}
            </div>

            <GlowButton type="submit" busy={busy} disabled={busy || !pi} className="mt-5">
              {!signedIn ? 'Sign in with Pi to charge' : pi ? `Charge π${pi.toFixed(2)}` : 'Enter an amount'}
            </GlowButton>
          </form>
          {status && <p className="mt-3 text-center text-sm text-teal-200">{status}</p>}
        </GlowPanel>

        <div className="space-y-4">
          <SoftCard>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">This session</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/80">
                <p className="text-xs text-slate-500">Sales</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">{sessionPaid.length}</p>
              </div>
              <div className="rounded-2xl bg-teal-50 p-4 dark:bg-teal-950/40">
                <p className="text-xs text-teal-700 dark:text-teal-300">Taken</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-teal-700 dark:text-teal-300">
                  π{taken.toFixed(2)}
                </p>
              </div>
            </div>
          </SoftCard>

          <SoftCard>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">How the till works</p>
            <ol className="mt-3 space-y-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
              <li>
                <span className="font-semibold text-teal-600">1.</span> Key in the amount the customer owes, in Pi.
              </li>
              <li>
                <span className="font-semibold text-teal-600">2.</span> Customer pays with Pi (U2A) in the Pi Browser.
              </li>
              <li>
                <span className="font-semibold text-teal-600">3.</span> Sale lands as paid; loyalty stamps when configured.
              </li>
            </ol>
          </SoftCard>

          {sales.length > 0 && (
            <SoftCard>
              <p className="text-sm font-semibold">Recent sales</p>
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {sales.slice(0, 6).map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="font-mono text-xs text-slate-500">{s.id.slice(0, 10)}…</span>
                    <span className="font-semibold tabular-nums">π{s.amount.toFixed(2)}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        s.status === 'paid'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {s.status}
                    </span>
                  </li>
                ))}
              </ul>
            </SoftCard>
          )}
        </div>
      </div>
    </PageShell>
  )
}
