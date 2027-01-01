import { useEffect, useState, type FormEvent } from 'react'
import { SoftCard, PageShell, GlowButton } from './panels'

const LOCAL_KEY = 'tillora.loyalty.local'

type LocalLoyalty = { stamps: number; reward: string }

function loadLocal(): LocalLoyalty {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (raw) return JSON.parse(raw) as LocalLoyalty
  } catch {
    /* ignore */
  }
  return { stamps: 5, reward: 'Free drink' }
}

/** Browseable loyalty config. Pi session required only to sync server-side later. */
export default function LoyaltyPage({
  signedIn,
  onSignIn,
}: {
  signedIn: boolean
  token?: string
  onSignIn: () => void
}) {
  const [stamps, setStamps] = useState('5')
  const [reward, setReward] = useState('Free drink')
  const [saved, setSaved] = useState<LocalLoyalty | null>(null)

  useEffect(() => {
    const l = loadLocal()
    setStamps(String(l.stamps))
    setReward(l.reward)
    setSaved(l)
  }, [])

  function submit(e: FormEvent) {
    e.preventDefault()
    const n = Math.round(Number(stamps))
    if (!Number.isFinite(n) || n < 2 || !reward.trim()) return
    const next = { stamps: n, reward: reward.trim() }
    localStorage.setItem(LOCAL_KEY, JSON.stringify(next))
    setSaved(next)
  }

  return (
    <PageShell className="max-w-xl">
      <SoftCard>
        <form onSubmit={submit} className="space-y-4">
          <h2 className="text-xl font-bold text-fg">Stamp program</h2>
          <p className="text-sm text-muted">
            Visible without Pi. Customers collect a stamp on each paid till sale.
            {signedIn ? ' Signed in — ready to sync when the API is wired.' : ''}
          </p>
          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
              Stamps required
            </span>
            <input
              value={stamps}
              inputMode="numeric"
              onChange={(e) => setStamps(e.target.value)}
              className="w-full rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-fg outline-none focus:ring-2 focus:ring-lime"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">Reward</span>
            <input
              value={reward}
              onChange={(e) => setReward(e.target.value)}
              placeholder="Free drink"
              className="w-full rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-fg outline-none focus:ring-2 focus:ring-lime"
            />
          </label>
          <GlowButton type="submit">Save program</GlowButton>
          {saved && (
            <p className="text-sm text-muted">
              Current: {saved.stamps} stamps → {saved.reward}
            </p>
          )}
          {!signedIn && (
            <button type="button" onClick={onSignIn} className="text-sm font-semibold text-lime">
              Sign in with Pi to attach this to your merchant account →
            </button>
          )}
        </form>
      </SoftCard>
    </PageShell>
  )
}
