import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { getLoyalty, saveLoyaltyProgram, type LoyaltyProgress, type LoyaltyState } from '../pi-api'
import { BackButton, Button, Card, Input, Screen, ScreenTitle } from './ui'

function ProgressCard({ progress }: { progress: LoyaltyProgress }) {
  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
      <p className="font-medium text-slate-900 dark:text-slate-50">@{progress.merchantUsername}</p>
      <p className="mt-1 text-base">
        {progress.stamps} of {progress.stampsRequired} payments
      </p>
      <p className="mt-1 text-slate-500 dark:text-slate-400">Reward: {progress.rewardText}</p>
      {progress.rewardAvailable ? (
        <p className="mt-2 font-medium text-emerald-700 dark:text-emerald-400">Reward available</p>
      ) : (
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          {progress.remaining} more payment{progress.remaining === 1 ? '' : 's'} until the reward
        </p>
      )}
    </div>
  )
}

export default function PiLoyaltyScreen({
  token,
  onBack,
}: {
  token: string
  onBack: () => void
}) {
  const [state, setState] = useState<LoyaltyState | null>(null)
  const [stampsRequired, setStampsRequired] = useState('5')
  const [rewardText, setRewardText] = useState('Free item')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')

  const refresh = useCallback(async () => {
    const data = await getLoyalty(token)
    setState(data)
    if (data.program) {
      setStampsRequired(String(data.program.stampsRequired))
      setRewardText(data.program.rewardText)
    }
  }, [token])

  useEffect(() => {
    void refresh().catch((err: unknown) => {
      setStatus(err instanceof Error ? err.message : 'Could not load loyalty')
    })
  }, [refresh])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setStatus('')
    try {
      const data = await saveLoyaltyProgram(token, Number(stampsRequired), rewardText)
      setState(data)
      setStatus(`Saved: ${data.program?.stampsRequired} payments → ${data.program?.rewardText}`)
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Could not save loyalty')
    } finally {
      setBusy(false)
    }
  }

  const cards = state?.cards ?? []

  return (
    <Screen>
      <Card>
        <ScreenTitle>Loyalty</ScreenTitle>
        <p className="mt-2 text-base leading-6 text-slate-500 dark:text-slate-400">
          Each successful till payment adds 1 stamp for that merchant.
        </p>

        <form onSubmit={(e) => void submit(e)}>
          <p className="mt-6 text-sm font-medium text-slate-800 dark:text-slate-100">Merchant reward</p>
          <Input
            inputMode="numeric"
            value={stampsRequired}
            onChange={(e) => setStampsRequired(e.target.value)}
            placeholder="Payments needed"
          />
          <Input
            value={rewardText}
            onChange={(e) => setRewardText(e.target.value)}
            placeholder="Reward text"
          />
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save reward'}
          </Button>
        </form>

        <p className="mt-7 text-sm font-medium text-slate-800 dark:text-slate-100">Your progress</p>
        {cards.length === 0 ? (
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            {state?.program
              ? `No stamps yet. Pay at this till to start: ${state.program.stampsRequired} payments → ${state.program.rewardText}.`
              : 'No stamps yet. A merchant reward must be saved before till payments add stamps.'}
          </p>
        ) : (
          cards.map((card) => <ProgressCard key={card.merchantUid} progress={card} />)
        )}

        {status && <p className="mt-4 text-sm leading-6 text-slate-700 dark:text-slate-200">{status}</p>}
        <BackButton onClick={onBack} />
      </Card>
    </Screen>
  )
}
