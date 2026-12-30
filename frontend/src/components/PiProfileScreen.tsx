import { useEffect, useState } from 'react'
import { getHistory, type HistorySale, type LoyaltyProgress } from '../pi-api'
import { BackButton, Card, Screen, ScreenTitle } from './ui'

function formatWhen(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function PiProfileScreen({
  token,
  username,
  onBack,
}: {
  token: string
  username: string
  onBack: () => void
}) {
  const [sales, setSales] = useState<HistorySale[]>([])
  const [loyalty, setLoyalty] = useState<LoyaltyProgress | null>(null)
  const [status, setStatus] = useState('')

  useEffect(() => {
    void getHistory(token)
      .then((data) => {
        setSales(data.sales)
        setLoyalty(data.loyalty)
      })
      .catch((err: unknown) => {
        setStatus(err instanceof Error ? err.message : 'Could not load history')
      })
  }, [token])

  return (
    <Screen>
      <Card>
        <ScreenTitle>Profile</ScreenTitle>
        <p className="mt-2 text-base text-slate-600 dark:text-slate-300">@{username}</p>

        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-50">Loyalty</p>
          {loyalty ? (
            <>
              <p className="mt-1 text-base text-slate-600 dark:text-slate-300">
                {loyalty.stamps} of {loyalty.stampsRequired} stamps at @{loyalty.merchantUsername}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Reward: {loyalty.rewardText}</p>
              {loyalty.rewardAvailable ? (
                <p className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">Reward available</p>
              ) : (
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {loyalty.remaining} more payment{loyalty.remaining === 1 ? '' : 's'} until the reward
                </p>
              )}
            </>
          ) : (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">No merchant reward is set yet.</p>
          )}
        </div>

        <p className="mt-6 text-sm font-medium text-slate-800 dark:text-slate-100">Recent till payments</p>
        {sales.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">No till payments yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {sales.map((sale) => (
              <li
                key={sale.id}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-medium text-slate-900 dark:text-slate-50">{sale.amount} Test Pi</span>
                  <span className="capitalize text-slate-500 dark:text-slate-400">{sale.status}</span>
                </div>
                <p className="mt-1 text-slate-500 dark:text-slate-400">{formatWhen(sale.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}

        {status && <p className="mt-4 text-sm leading-6 text-slate-700 dark:text-slate-200">{status}</p>}
        <BackButton onClick={onBack} />
      </Card>
    </Screen>
  )
}
