import { useEffect, useState } from 'react'
import { getHistory, listEscrows, listTillSales, type EscrowDeal, type HistorySale } from '../pi-api'
import { IdAvatar, PageShell, SoftCard } from './panels'

type Row = {
  id: string
  title: string
  subtitle: string
  amount: number
  tone: 'in' | 'out' | 'neutral'
  at: string
}

export default function TransactionsPage({
  signedIn,
  token,
  username,
  onSignIn,
}: {
  signedIn: boolean
  token: string
  username?: string
  onSignIn: () => void
}) {
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!token) {
      setRows([])
      return
    }
    setLoading(true)
    void Promise.all([listTillSales(token), listEscrows(token), getHistory(token).catch(() => null)])
      .then(([tills, escrows]) => {
        const out: Row[] = []
        for (const s of tills.sales as HistorySale[]) {
          out.push({
            id: `till-${s.id}`,
            title: s.status === 'paid' ? 'Till sale paid' : `Till sale · ${s.status}`,
            subtitle: 'Merchant till',
            amount: s.amount,
            tone: s.status === 'paid' ? 'in' : 'neutral',
            at: s.createdAt || '',
          })
        }
        for (const e of (escrows.escrows ?? []) as EscrowDeal[]) {
          out.push({
            id: `esc-${e.id}`,
            title:
              e.status === 'held'
                ? `Locked in escrow · @${e.sellerUsername}`
                : e.status === 'released'
                  ? `Escrow released · @${e.sellerUsername}`
                  : `Escrow ${e.status} · @${e.sellerUsername}`,
            subtitle: `Buyer @${e.buyerUsername}`,
            amount: e.amount,
            tone: e.status === 'released' || e.status === 'held' ? 'out' : 'neutral',
            at: '',
          })
        }
        setRows(out)
      })
      .catch(() => setRows([]))
      .finally(() => setLoading(false))
  }, [token])

  return (
    <PageShell>
      <SoftCard className="!p-0 overflow-hidden">
        {!signedIn && (
          <div className="p-6">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Sign in with Pi to load till sales, escrow locks, and related moves for{' '}
              {username ? `@${username}` : 'your account'}.
            </p>
            <button type="button" onClick={onSignIn} className="mt-3 text-sm font-semibold text-teal-600">
              Sign in with Pi →
            </button>
          </div>
        )}
        {signedIn && loading && <p className="p-6 text-sm text-slate-500">Loading activity…</p>}
        {signedIn && !loading && rows.length === 0 && (
          <p className="p-6 text-sm text-slate-500">No transactions yet. Charge a till or lock escrow to see activity here.</p>
        )}
        {signedIn && rows.length > 0 && (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-5 py-4">
                <IdAvatar id={r.id} name={r.title} className="h-10 w-10 rounded-xl text-xs" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-50">{r.title}</p>
                  <p className="truncate text-xs text-slate-500">
                    {r.subtitle}
                    {r.at ? ` · ${new Date(r.at).toLocaleString()}` : ''}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-sm font-bold tabular-nums ${
                    r.tone === 'in' ? 'text-emerald-500' : r.tone === 'out' ? 'text-slate-200' : 'text-slate-400'
                  }`}
                >
                  {r.tone === 'in' ? '+' : r.tone === 'out' ? '−' : ''}π{r.amount.toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </SoftCard>
    </PageShell>
  )
}
