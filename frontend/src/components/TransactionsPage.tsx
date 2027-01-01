import { useEffect, useState } from 'react'
import { getHistory, listEscrows, listTillSales, type EscrowDeal, type HistorySale } from '../pi-api'
import { PageShell, SoftCard } from './panels'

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
    <PageShell className="max-w-3xl">
      <SoftCard className="!p-0 overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-muted">Loading activity…</div>
        ) : rows.length === 0 ? (
          <div className="p-6">
            <p className="text-sm font-semibold text-fg">No movement yet</p>
            <p className="mt-1 text-sm text-muted">
              This page is open without Pi. Sign in to sync till sales and escrow, or charge the till and it
              will show up here.
            </p>
            {!signedIn && (
              <button
                type="button"
                onClick={onSignIn}
                className="mt-4 rounded-full bg-lime px-4 py-2 text-sm font-bold text-ink"
              >
                Sign in with Pi
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((t) => (
              <li key={t.id} className="flex items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-fg">{t.title}</p>
                  <p className="truncate text-xs text-muted">
                    {t.subtitle}
                    {t.at ? ` · ${new Date(t.at).toLocaleString()}` : ''}
                  </p>
                </div>
                <span
                  className={`text-sm font-bold tabular-nums ${
                    t.tone === 'in' ? 'text-lime' : 'text-fg'
                  }`}
                >
                  {t.tone === 'in' ? '+' : t.tone === 'out' ? '−' : ''}
                  π{t.amount.toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </SoftCard>
    </PageShell>
  )
}
