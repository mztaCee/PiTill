import { useCallback, useEffect, useState } from 'react'
import { claimTillSale, type TillPaymentRequest } from '../pi-api'
import { BackButton, Button, Card, Screen, ScreenTitle } from './ui'

export default function PiCustomerPaymentScreen({
  token,
  saleId,
  busy,
  status,
  onPay,
  onBack,
}: {
  token: string
  saleId: string
  busy: boolean
  status: string
  onPay: (sale: TillPaymentRequest) => Promise<void>
  onBack: () => void
}) {
  const [sale, setSale] = useState<TillPaymentRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadSale = useCallback(async () => {
  try {
    setError('')

    const result = await claimTillSale(token, saleId)

    setSale(result.sale)
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Could not load this payment request.',
    )
  } finally {
    setLoading(false)
  }
}, [token, saleId])

  useEffect(() => {
    void loadSale()
  }, [loadSale])

  return (
    <Screen>
      <Card>
        <ScreenTitle>Pay with Pi</ScreenTitle>

        {loading && <p className="mt-4">Loading payment request…</p>}

        {!loading && error && (
          <p className="mt-4 text-red-500">{error}</p>
        )}

        {!loading && sale && (
          <div className="mt-4 space-y-4">
            <div>
              <p className="text-sm text-slate-500">Merchant</p>
              <p className="font-semibold">@{sale.merchantUsername}</p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Amount to pay</p>
              <p className="text-3xl font-bold">{sale.amount} Pi</p>
            </div>

            <p className="text-sm text-slate-500">
              Payment request status: {sale.status}
            </p>

            {sale.status === 'pending' ? (
              <Button
                type="button"
                disabled={busy}
                onClick={() => void onPay(sale)}
              >
                {busy ? 'Waiting for Pi…' : 'Pay with Pi'}
              </Button>
            ) : (
              <p>This payment request is no longer available.</p>
            )}
          </div>
        )}

        {status && <p className="mt-4">{status}</p>}

        <BackButton onClick={onBack} />
      </Card>
    </Screen>
  )
}