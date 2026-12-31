import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import HomeScreen from './components/HomeScreen'
import PiEscrowScreen from './components/PiEscrowScreen'
import PiLoginScreen from './components/PiLoginScreen'
import PiLoyaltyScreen from './components/PiLoyaltyScreen'
import PiProfileScreen from './components/PiProfileScreen'
import TilloraTillScreen from './components/TilloraTillScreen'
import PrivacyScreen from './components/PrivacyScreen'
import {
  approvePayment,
  completePayment,
  recoverIncompletePayment,
  startEscrowPayment,
  createTillSale,
  verifyPiSession,
  type LoyaltyProgress,
  type PiUser,
} from './pi-api'
import { authenticateWithPi, createPiPayment, initPi, setIncompletePaymentHandler } from './pi'
import PiCustomerPaymentScreen from './components/PiCustomerPaymentScreen'

type Screen = 'home' | 'till' | 'escrow' | 'loyalty' | 'profile' | 'privacy'

export default function App() {
 const { saleId: routeSaleId } = useParams<{ saleId: string }>()
const querySaleId = new URLSearchParams(window.location.search).get('sale')

const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null)

const saleId = routeSaleId || querySaleId || selectedSaleId || undefined
  const [user, setUser] = useState<PiUser | null>(null)
  const [token, setToken] = useState('')
  const [screen, setScreen] = useState<Screen>('home')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    void initPi()
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Could not load the Pi SDK')
      })
      .finally(() => setReady(true))
  }, [])

  useEffect(() => {
  setIncompletePaymentHandler((payment) => {
    void recoverIncompletePayment(
      payment.identifier,
      payment.transaction?.txid,
    ).catch((err: unknown) => {
      console.warn('Could not recover incomplete Pi payment', err)
    })
  })

  return () => setIncompletePaymentHandler(null)
}, [])

  async function signIn() {
    setBusy(true)
    setError('')
    try {
      const auth = await authenticateWithPi()
      const verified = await verifyPiSession(auth.accessToken)
      setToken(auth.accessToken)
      setUser(verified)
      setScreen('home')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in with Pi')
    } finally {
      setBusy(false)
    }
  }

  function payWithPi(payment: { amount: number; memo: string; metadata: Record<string, unknown> }) {
    return new Promise<{ loyalty?: LoyaltyProgress | null }>((resolve, reject) => {
      void createPiPayment(payment, {
        onReadyForServerApproval: (paymentId) => {
          void approvePayment(token, paymentId).catch(reject)
        },
        onReadyForServerCompletion: (paymentId, txid) => {
          void completePayment(token, paymentId, txid)
            .then(resolve)
            .catch(reject)
        },
        onCancel: () => reject(new Error('Payment cancelled')),
        onError: (err) => reject(err),
      })
    })
  }

 async function createTillRequest(amount: number): Promise<string | null> {
  setBusy(true)
  setStatus('')

  try {
    const created = await createTillSale(token, amount)

    setStatus(
      `Payment request created! Amount: ${created.sale.amount} Test Pi.`,
    )

    return created.sale.id
  } catch (err) {
    setStatus(
      err instanceof Error
        ? err.message
        : 'Could not create payment request',
    )

    return null
  } finally {
    setBusy(false)
  }
}

  async function payCustomerTill(sale: {
  id: string
  amount: number
  status: 'pending' | 'paid' | 'cancelled'
  createdAt: string
  merchantUsername: string
}) {
  setBusy(true)
  setStatus('')

  try {
    const completed = await payWithPi({
      amount: sale.amount,
      memo: `PiTill payment to @${sale.merchantUsername}`,
      metadata: {
        kind: 'till',
        saleId: sale.id,
      },
    })

    const loyalty = completed.loyalty
    const stampNote = loyalty
      ? loyalty.rewardAvailable
        ? ` Stamp ${loyalty.stamps} of ${loyalty.stampsRequired}. Reward available: ${loyalty.rewardText}.`
        : ` Stamp ${loyalty.stamps} of ${loyalty.stampsRequired}.`
      : ''

    setStatus(`Payment completed: ${sale.amount} Test Pi.${stampNote}`)
  } catch (err) {
    setStatus(err instanceof Error ? err.message : 'Customer payment failed')
  } finally {
    setBusy(false)
  }
}

  async function payEscrow(amount: number, sellerUsername: string) {
    setBusy(true)
    setStatus('')
    try {
      const created = await startEscrowPayment(token, amount, sellerUsername)
      await payWithPi(created.payment)
      setStatus(`Escrow held: ${created.escrow.amount} Test Pi`)
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Escrow payment failed')
    } finally {
      setBusy(false)
    }
  }

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 font-sans text-base text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Loading…
      </div>
    )
  }

  if (!user) {
    return <PiLoginScreen busy={busy} error={error} onSignIn={() => void signIn()} />
  }

if (saleId) {
  return (
    <PiCustomerPaymentScreen
      token={token}
      saleId={saleId}
      busy={busy}
      status={status}
      onPay={payCustomerTill}
      onBack={() => {
  setStatus('')
  setSelectedSaleId(null)
  setScreen('till')
}}
    />
  )
}

  if (screen === 'till') {
    return (
      <TilloraTillScreen
        token={token}
        busy={busy}
        status={status}
       onCreateSale={createTillRequest}
       onOpenSale={(id) => {
  setSelectedSaleId(id)
  setStatus('')
}}
        onBack={() => {
          setStatus('')
          setScreen('home')
        }}
      />
    )
  }

  if (screen === 'escrow') {
    return (
      <PiEscrowScreen
        token={token}
        busy={busy}
        status={status}
        onPay={payEscrow}
        onChanged={() => undefined}
        onBack={() => {
          setStatus('')
          setScreen('home')
        }}
      />
    )
  }

  if (screen === 'loyalty') {
    return (
      <PiLoyaltyScreen
        token={token}
        onBack={() => {
          setStatus('')
          setScreen('home')
        }}
      />
    )
  }

  if (screen === 'profile') {
    return (
      <PiProfileScreen
        token={token}
        username={user.username}
        onBack={() => {
          setStatus('')
          setScreen('home')
        }}
      />
    )
  }

  if (screen === 'privacy') {
    return (
      <PrivacyScreen
        onBack={() => {
          setStatus('')
          setScreen('home')
        }}
      />
    )
  }

  return (
    <HomeScreen
      username={user.username}
      token={token}
      onTill={() => setScreen('till')}
      onLoyalty={() => setScreen('loyalty')}
      onEscrow={() => setScreen('escrow')}
      onProfile={() => setScreen('profile')}
      onPrivacy={() => setScreen('privacy')}
      onSignOut={() => {
        setUser(null)
        setToken('')
        setScreen('home')
      }}
    />
  )
}
