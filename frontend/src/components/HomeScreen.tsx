import { useEffect, useState } from 'react'
import { getLoyalty, type LoyaltyProgress } from '../pi-api'
import { Button, Card, Screen, ScreenTitle } from './ui'
import { Link } from 'react-router-dom';

export default function HomeScreen({
  username,
  token,
  onTill,
  onEscrow,
  onLoyalty,
  onProfile,
  onSignOut,
}: {
  username: string
  token: string
  onTill: () => void
  onEscrow: () => void
  onLoyalty: () => void
  onProfile: () => void
  onSignOut: () => void
}) {
  const [progress, setProgress] = useState<LoyaltyProgress | null>(null)

  useEffect(() => {
    void getLoyalty(token)
      .then((data) => setProgress(data.tillProgress ?? data.cards[0] ?? null))
      .catch(() => setProgress(null))
  }, [token])

  const featured = progress

  return (
    <Screen>
      <Card>
        <div className="mb-3 flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="h-9 w-9" />
          <ScreenTitle>Home</ScreenTitle>
        </div>
        <p className="text-base text-slate-600 dark:text-slate-300">Signed in as @{username}</p>
        {featured && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-50">Loyalty progress</p>
            <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
              {featured.stamps} of {featured.stampsRequired} stamps at @{featured.merchantUsername}
              {featured.rewardAvailable ? ' · Reward available' : ` · ${featured.rewardText}`}
            </p>
          </div>
        )}
        <div className="mt-3">
          <Button type="button" onClick={onTill}>
            Till
          </Button>
          <Button type="button" variant="secondary" onClick={onLoyalty}>
            Loyalty
          </Button>
          <Button type="button" variant="secondary" onClick={onEscrow}>
            Escrow
          </Button>
          <Button type="button" variant="secondary" onClick={onProfile}>
            Profile / History
          </Button>
        </div>
        <Link to="/privacy" className="text-xs text-gray-400 underline block mt-4">
  Privacy Policy
</Link>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-6 min-h-11 text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
        >
          Sign out
        </button>
      </Card>
    </Screen>
  )
}
