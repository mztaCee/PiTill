import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import TilloraLayout from './components/TilloraLayout'
import LandingPage from './components/LandingPage'
import DashboardHome from './components/DashboardHome'
import MerchantTillPage from './components/MerchantTillPage'
import BatchPayPage from './components/BatchPayPage'
import TransactionsPage from './components/TransactionsPage'
import SettingsPage from './components/SettingsPage'
import PlaceholderPage from './components/PlaceholderPage'
import PiEscrowScreen from './components/PiEscrowScreen'
import PiLoyaltyScreen from './components/PiLoyaltyScreen'
import PrivacyScreen from './components/PrivacyScreen'
import PiCustomerPaymentScreen from './components/PiCustomerPaymentScreen'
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
import { routeFromUrl, setUrl, type TilloraRoute } from './routes'

export default function App() {
  const { saleId: routeSaleId } = useParams<{ saleId: string }>()
  const querySaleId = new URLSearchParams(window.location.search).get('sale')
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null)
  const saleId = routeSaleId || querySaleId || selectedSaleId || undefined

  const [user, setUser] = useState<PiUser | null>(null)
  const [token, setToken] = useState('')
  const [screen, setScreen] = useState<TilloraRoute>(() => routeFromUrl())
  const [busy, setBusy] = useState(false)
  const [signInBusy, setSignInBusy] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [ready, setReady] = useState(false)
  const [enteredApp, setEnteredApp] = useState(() => sessionStorage.getItem('tillora.entered') === '1')

  useEffect(() => {
    void initPi()
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Could not load the Pi SDK')
      })
      .finally(() => setReady(true))
  }, [])

  useEffect(() => {
    setIncompletePaymentHandler((payment) => {
      void recoverIncompletePayment(payment.identifier, payment.transaction?.txid).catch((err: unknown) => {
        console.warn('Could not recover incomplete Pi payment', err)
      })
    })
    return () => setIncompletePaymentHandler(null)
  }, [])

  useEffect(() => {
    const onPop = () => setScreen(routeFromUrl())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = useCallback((route: TilloraRoute) => {
    setStatus('')
    setError('')
    setScreen(route)
    setUrl(route)
  }, [])

  function enterApp() {
    sessionStorage.setItem('tillora.entered', '1')
    setEnteredApp(true)
    navigate('dashboard')
  }

  async function signIn() {
    setSignInBusy(true)
    setError('')
    try {
      const auth = await authenticateWithPi()
      const verified = await verifyPiSession(auth.accessToken)
      setToken(auth.accessToken)
      setUser(verified)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in with Pi')
    } finally {
      setSignInBusy(false)
    }
  }

  function signOut() {
    setUser(null)
    setToken('')
    setStatus('')
  }

  function payWithPi(payment: { amount: number; memo: string; metadata: Record<string, unknown> }) {
    return new Promise<{ loyalty?: LoyaltyProgress | null }>((resolve, reject) => {
      void createPiPayment(payment, {
        onReadyForServerApproval: (paymentId) => {
          void approvePayment(token, paymentId).catch(reject)
        },
        onReadyForServerCompletion: (paymentId, txid) => {
          void completePayment(token, paymentId, txid).then(resolve).catch(reject)
        },
        onCancel: () => reject(new Error('Payment cancelled')),
        onError: (err) => reject(err),
      })
    })
  }

  async function createTillRequest(amount: number): Promise<string | null> {
    if (!token) {
      await signIn()
      return null
    }
    setBusy(true)
    setStatus('')
    try {
      const created = await createTillSale(token, amount)
      setStatus(`Payment request created · π${created.sale.amount}`)
      return created.sale.id
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Could not create sale')
      return null
    } finally {
      setBusy(false)
    }
  }

  async function payEscrow(amount: number, sellerUsername: string) {
    if (!token) {
      await signIn()
      return
    }
    setBusy(true)
    setStatus('')
    try {
      const created = await startEscrowPayment(token, amount, sellerUsername)
      await payWithPi(created.payment)
      setStatus(`Escrow held · π${created.escrow.amount}`)
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Escrow failed')
    } finally {
      setBusy(false)
    }
  }

  if (saleId && ready && user && token) {
    return (
      <PiCustomerPaymentScreen
        token={token}
        saleId={saleId}
        busy={busy}
        status={status}
        onPay={async (sale) => {
          setBusy(true)
          try {
            await payWithPi({
              amount: sale.amount,
              memo: 'Tillora sale',
              metadata: { kind: 'till', saleId: sale.id },
            })
            setStatus('Payment complete')
          } catch (err) {
            setStatus(err instanceof Error ? err.message : 'Payment failed')
          } finally {
            setBusy(false)
          }
        }}
        onBack={() => {
          setSelectedSaleId(null)
          navigate('till')
        }}
      />
    )
  }

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0a0e0a] text-[#8a9a80]">Loading Tillora…</div>
    )
  }

  if (!enteredApp) {
    return (
      <LandingPage
        onEnter={enterApp}
        onSignIn={() => {
          enterApp()
          void signIn()
        }}
      />
    )
  }

  const session = user ? { uid: user.uid, username: user.username } : null
  const signedIn = Boolean(user && token)

  let body: React.ReactNode
  switch (screen) {
    case 'dashboard':
      body = <DashboardHome session={session} onNavigate={navigate} onSignIn={() => void signIn()} />
      break
    case 'till':
      body = (
        <MerchantTillPage
          signedIn={signedIn}
          token={token}
          busy={busy}
          status={status}
          onSignIn={() => void signIn()}
          onCreateSale={createTillRequest}
          onOpenSale={(id) => setSelectedSaleId(id)}
        />
      )
      break
    case 'escrow':
      body = signedIn ? (
        <div className="mx-auto max-w-md">
          <PiEscrowScreen token={token} busy={busy} status={status} onPay={payEscrow} onChanged={() => undefined} onBack={() => navigate('dashboard')} />
        </div>
      ) : (
        <PlaceholderPage title="Escrow" body="Sign in with Pi to lock, release, or refund." needsPi signedIn={false} onSignIn={() => void signIn()} />
      )
      break
    case 'loyalty':
      body = signedIn ? (
        <div className="mx-auto max-w-md">
          <PiLoyaltyScreen token={token} onBack={() => navigate('dashboard')} />
        </div>
      ) : (
        <PlaceholderPage title="Loyalty" body="Sign in with Pi to configure stamp rewards." needsPi signedIn={false} onSignIn={() => void signIn()} />
      )
      break
    case 'vaults':
      body = <PlaceholderPage title="Vaults" body="Vault UI lands next." needsPi signedIn={signedIn} onSignIn={() => void signIn()} />
      break
    case 'batch-pay':
      body = (
        <BatchPayPage signedIn={signedIn} busy={busy} onSignIn={() => void signIn()} onSubmit={async () => setStatus('Batch A2U next')} />
      )
      break
    case 'transactions':
      body = <TransactionsPage signedIn={signedIn} token={token} username={user?.username} onSignIn={() => void signIn()} />
      break
    case 'settings':
      body = (
        <SettingsPage
          signedIn={signedIn}
          username={user?.username}
          onSignIn={() => void signIn()}
          onSignOut={signOut}
          onPrivacy={() => navigate('privacy')}
          signInBusy={signInBusy}
        />
      )
      break
    case 'privacy':
      body = <PrivacyScreen onBack={() => navigate('settings')} />
      break
    default:
      body = <DashboardHome session={session} onNavigate={navigate} onSignIn={() => void signIn()} />
  }

  return (
    <TilloraLayout
      screen={screen === 'privacy' ? 'settings' : screen}
      session={session}
      onNavigate={navigate}
      onSignIn={() => void signIn()}
      onSignOut={signOut}
      signInBusy={signInBusy}
    >
      {error && (
        <p className="mb-4 rounded-xl border border-red-900/50 bg-red-950/40 px-4 py-2 text-sm text-red-300">{error}</p>
      )}
      {body}
    </TilloraLayout>
  )
}
