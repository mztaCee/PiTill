import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { listEscrows, refundEscrow, releaseEscrow, type EscrowDeal } from '../pi-api'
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

  return (
    <Screen>
      <Card>
        <ScreenTitle>Escrow</ScreenTitle>
        <p className="mt-2 text-base leading-6 text-slate-500 dark:text-slate-400">
          Buyer pays Test Pi to the app. Release pays the seller. Refund returns the buyer.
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
              className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <p className="font-medium text-slate-900 dark:text-slate-50">
                {escrow.amount} Test Pi · @{escrow.buyerUsername} → @{escrow.sellerUsername}
              </p>
              <p className="mt-1 capitalize text-slate-500 dark:text-slate-400">{escrow.status}</p>
              {escrow.status === 'held' && (
                <div className="mt-2 flex gap-2">
                  <Button type="button" className="mt-2" onClick={() => void payout(escrow.id, 'release')}>
                    Release
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    className="mt-2"
                    onClick={() => void payout(escrow.id, 'refund')}
                  >
                    Refund
                  </Button>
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
