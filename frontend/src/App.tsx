import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import TilloraLayout from './components/TilloraLayout'
import DashboardHome from './components/DashboardHome'
import PlaceholderPage from './components/PlaceholderPage'
import PiEscrowScreen from './components/PiEscrowScreen'
import PiLoyaltyScreen from './components/PiLoyaltyScreen'
import PiProfileScreen from './components/PiProfileScreen'
import TilloraTillScreen from './components/TilloraTillScreen'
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

  async function payTill(amount: number) {
    if (!(user && token)) {
      await signIn()
      return
    }
    setBusy(true)
    setStatus('')
    try {
      const created = await createTillSale(token, amount)
      const completed = await payWithPi(created.payment)
      const loyalty = completed.loyalty
      const stampNote = loyalty
        ? loyalty.rewardAvailable
          ? ` Stamp ${loyalty.stamps} of ${loyalty.stampsRequired}. Reward available: ${loyalty.rewardText}.`
          : ` Stamp ${loyalty.stamps} of ${loyalty.stampsRequired}.`
        : ''
      setStatus(`Sale paid: ${created.sale.amount} Test Pi.${stampNote}`)
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Till payment failed')
    } finally {
      setBusy(false)
    }
  }

  async function payEscrow(amount: number, sellerUsername: string) {
    if (!(user && token)) {
      await signIn()
      return
    }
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
          navigate('dashboard')
        }}
      />
    )
  }

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Loading Tillora…
      </div>
    )
  }

  const session = user ? { uid: user.uid, username: user.username } : null

  let body: React.ReactNode
  if (screen === 'dashboard') {
    body = <DashboardHome session={session} onNavigate={navigate} onSignIn={() => void signIn()} />
  } else if (screen === 'till') {
    body =
      user && token ? (
        <TilloraTillScreen
          token={token}
          busy={busy}
          status={status}
          onCreateSale={async (amount) => {
            try {
              await payTill(amount)
              return null
            } catch {
              return null
            }
          }}
          onOpenSale={(id) => {
            setSelectedSaleId(id)
          }}
          onBack={() => navigate('dashboard')}
        />
      ) : (
        <PlaceholderPage
          title="Merchant till"
          body="Charge customers in Pi from the till. Sign in with Pi to create a sale and complete payment."
          needsPi
          signedIn={false}
          onSignIn={() => void signIn()}
        />
      )
  } else if (screen === 'escrow') {
    body =
      user && token ? (
        <div className="mx-auto max-w-md">
          <PiEscrowScreen
            token={token}
            busy={busy}
            status={status}
            onPay={payEscrow}
            onChanged={() => undefined}
            onBack={() => navigate('dashboard')}
          />
        </div>
      ) : (
        <PlaceholderPage
          title="Escrow"
          body="Hold Pi between buyer and seller. Sign in with Pi to open, release, refund, or dispute."
          needsPi
          signedIn={false}
          onSignIn={() => void signIn()}
        />
      )
  } else if (screen === 'loyalty') {
    body =
      user && token ? (
        <div className="mx-auto max-w-md">
          <PiLoyaltyScreen token={token} onBack={() => navigate('dashboard')} />
        </div>
      ) : (
        <PlaceholderPage
          title="Loyalty"
          body="Configure stamp rewards for your till. Sign in with Pi to save a program and view progress."
          needsPi
          signedIn={false}
          onSignIn={() => void signIn()}
        />
      )
  } else if (screen === 'transactions') {
    body =
      user && token ? (
        <div className="mx-auto max-w-md">
          <PiProfileScreen token={token} username={user.username} onBack={() => navigate('dashboard')} />
        </div>
      ) : (
        <PlaceholderPage
          title="Transactions"
          body="Your till and escrow history appears here after you sign in with Pi."
          needsPi
          signedIn={false}
          onSignIn={() => void signIn()}
        />
      )
  } else if (screen === 'vaults') {
    body = (
      <PlaceholderPage
        title="Vaults"
        body="Lock Pi away from everyday till activity. Full vault create/release is next — same pattern as the Zitere vaults page, denominated in Pi."
        needsPi
        signedIn={Boolean(session)}
        onSignIn={() => void signIn()}
      />
    )
  } else if (screen === 'batch-pay') {
    body = (
      <PlaceholderPage
        title="Batch pay"
        body="Pay several Pi usernames in one run. UI shell is live; payment batching wires into Pi A2U next."
        needsPi
        signedIn={Boolean(session)}
        onSignIn={() => void signIn()}
      />
    )
  } else if (screen === 'settings') {
    body = (
      <div className="mx-auto max-w-lg space-y-4 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
        <h1 className="text-2xl font-bold">Settings</h1>
        {session ? (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Signed in as <span className="font-semibold">@{session.username}</span>
          </p>
        ) : (
          <p className="text-sm text-slate-600 dark:text-slate-300">Not signed in. Pi Sign-in is optional until you pay or charge.</p>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-wrap gap-2">
          {!session ? (
            <button
              type="button"
              disabled={signInBusy}
              onClick={() => void signIn()}
              className="rounded-2xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              {signInBusy ? 'Signing in…' : 'Sign in with Pi'}
            </button>
          ) : (
            <button type="button" onClick={signOut} className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold dark:border-slate-600">
              Sign out
            </button>
          )}
          <button type="button" onClick={() => navigate('privacy')} className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold dark:border-slate-600">
            Privacy policy
          </button>
        </div>
      </div>
    )
  } else if (screen === 'privacy') {
    body = <PrivacyScreen onBack={() => navigate('settings')} />
  } else {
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
      {error && screen === 'dashboard' && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      )}
      {body}
    </TilloraLayout>
  )
}
