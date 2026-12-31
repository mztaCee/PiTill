import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { disputeEscrow, listEscrows, refundEscrow, releaseEscrow, type EscrowDeal } from '../pi-api'
import { BackButton, Button, Card, Input, Screen, ScreenTitle } from './ui'

export default function PiEscrowScreen({
  token,
  busy,
  status,
  onPay,
  onChanged,
  onBack,
}: {
  token: string
  busy: boolean
  status: string
  onPay: (amount: number, sellerUsername: string) => Promise<void>
  onChanged: () => void
  onBack: () => void
}) {
  const [amount, setAmount] = useState('1')
  const [sellerUsername, setSellerUsername] = useState('')
  const [escrows, setEscrows] = useState<EscrowDeal[]>([])
  const [localStatus, setLocalStatus] = useState('')

  const refresh = useCallback(async () => {
    const data = await listEscrows(token)
    setEscrows(data.escrows)
  }, [token])

  useEffect(() => {
    void refresh().catch(() => undefined)
  }, [token, refresh])

  async function submit(e: FormEvent) {
    e.preventDefault()
    const value = Math.round(Number(amount) * 100) / 100
    await onPay(value, sellerUsername)
    await refresh().catch(() => undefined)
  }

  async function payout(id: string, kind: 'release' | 'refund') {
    setLocalStatus('')
    try {
      if (kind === 'release') await releaseEscrow(token, id)
      else await refundEscrow(token, id)
      await refresh()
      onChanged()
    } catch (err) {
      setLocalStatus(err instanceof Error ? err.message : 'Payout failed')
    }
  }

  async function flagDispute(id: string) {
    setLocalStatus('')
    try {
      await disputeEscrow(token, id, 'Flagged from Tillora demo')
      await refresh()
      onChanged()
      setLocalStatus('Dispute flagged. Release or refund still available.')
    } catch (err) {
      setLocalStatus(err instanceof Error ? err.message : 'Could not flag dispute')
    }
  }

  return (
    <Screen>
      <Card>
        <ScreenTitle>Escrow</ScreenTitle>
        <p className="mt-2 text-base leading-6 text-slate-500 dark:text-slate-400">
          Buyer pays Test Pi to the app. Release pays the seller. Refund returns the buyer. Either party can flag a
          dispute while funds are held.
        </p>
        <form onSubmit={(e) => void submit(e)}>
          <Input
            value={sellerUsername}
            onChange={(e) => setSellerUsername(e.target.value)}
            placeholder="Seller Pi username"
          />
          <Input
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount"
          />
          <Button type="submit" disabled={busy}>
            {busy ? 'Waiting for Pi…' : 'Pay into escrow'}
          </Button>
        </form>
        {(status || localStatus) && (
          <p className="mt-4 text-sm leading-6 text-slate-700 dark:text-slate-200">{status || localStatus}</p>
        )}
        <ul className="mt-5 space-y-3">
          {escrows.map((escrow) => (
            <li
              key={escrow.id}
              className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="font-medium text-slate-900 dark:text-slate-50">{escrow.amount} Test Pi</span>
                <span className="capitalize text-slate-500 dark:text-slate-400">
                  {escrow.status}
                  {escrow.disputed ? ' · disputed' : ''}
                </span>
              </div>
              <p className="mt-1 text-slate-500 dark:text-slate-400">
                @{escrow.buyerUsername} → @{escrow.sellerUsername}
              </p>
              {escrow.disputeNote && (
                <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">Note: {escrow.disputeNote}</p>
              )}
              {escrow.status === 'held' && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" onClick={() => void payout(escrow.id, 'release')}>
                    Release
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => void payout(escrow.id, 'refund')}>
                    Refund
                  </Button>
                  {!escrow.disputed && (
                    <Button type="button" variant="secondary" onClick={() => void flagDispute(escrow.id)}>
                      Flag dispute
                    </Button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
        <BackButton onClick={onBack} />
      </Card>
    </Screen>
  )
}
