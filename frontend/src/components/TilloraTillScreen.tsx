import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { listTillSales, type TillSale } from '../pi-api'
import { BackButton, Button, Card, Input, Screen, ScreenTitle } from './ui'

export default function TilloraTillScreen({
  token,
  busy,
  status,
  onPay,
  onBack,
}: {
  token: string
  busy: boolean
  status: string
  onPay: (amount: number) => Promise<void>
  onBack: () => void
}) {
  const [amount, setAmount] = useState('1')
  const [sales, setSales] = useState<TillSale[]>([])

  const refresh = useCallback(async () => {
    const data = await listTillSales(token)
    setSales(data.sales)
  }, [token])

  useEffect(() => {
    void refresh().catch(() => undefined)
  }, [token, refresh])

  async function submit(e: FormEvent) {
    e.preventDefault()
    const value = Math.round(Number(amount) * 100) / 100
    await onPay(value)
    await refresh().catch(() => undefined)
  }

  return (
    <Screen>
      <Card>
        <ScreenTitle>Till</ScreenTitle>
        <p className="mt-2 text-base leading-6 text-slate-500 dark:text-slate-400">
          Customer pays the sale total in Test Pi.
        </p>
        <form onSubmit={(e) => void submit(e)}>
          <Input
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount"
          />
          <Button type="submit" disabled={busy}>
            {busy ? 'Waiting for Pi…' : 'Charge customer'}
          </Button>
        </form>
        {status && <p className="mt-4 text-sm leading-6 text-slate-700 dark:text-slate-200">{status}</p>}
        <ul className="mt-5 space-y-2">
          {sales.map((sale) => (
            <li
              key={sale.id}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <span className="font-medium text-slate-900 dark:text-slate-50">{sale.amount} Test Pi</span>
              <span className="capitalize text-slate-500 dark:text-slate-400">{sale.status}</span>
            </li>
          ))}
        </ul>
        <BackButton onClick={onBack} />
      </Card>
    </Screen>
  )
}
