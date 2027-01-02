import { useEffect, useState } from 'react'
import { getHistory, type HistorySale, type LoyaltyProgress } from '../pi-api'

export default function PiProfileScreen({
  token,
  username,
  onSignOut,
  onBack,
}: {
  token: string
  username: string
  onSignOut: () => void
  onBack?: () => void
}) {
  const [sales, setSales] = useState<HistorySale[]>([])
  const [loyalty, setLoyalty] = useState<LoyaltyProgress | null>(null)
  const [status, setStatus] = useState('')

  useEffect(() => {
    void getHistory(token)
      .then((data) => {
        setSales(data.sales)
        setLoyalty(data.loyalty ?? null)
      })
      .catch((err: unknown) => {
        setStatus(err instanceof Error ? err.message : 'Could not load history')
      })
  }, [token])

  return (
    <div className="mx-auto max-w-md space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">@{username}</h1>
        {onBack && (
          <button type="button" onClick={onBack} className="text-sm font-semibold">
            Back
          </button>
        )}
      </div>
      <button type="button" onClick={onSignOut} className="rounded-full bg-rose-600 px-4 py-2 text-sm text-white">
        Sign out
      </button>
      {status && <p className="text-sm text-rose-600">{status}</p>}
      {loyalty && (
        <p className="text-sm">
          Loyalty at @{loyalty.merchantUsername}: {loyalty.stamps}/{loyalty.stampsRequired}
        </p>
      )}
      <ul className="space-y-2 text-sm">
        {sales.map((s) => (
          <li key={s.id}>
            π{s.amount.toFixed(2)} · {s.status}
          </li>
        ))}
      </ul>
    </div>
  )
}
