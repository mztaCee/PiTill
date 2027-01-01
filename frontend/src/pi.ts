const PI_SDK_URL = 'https://sdk.minepi.com/pi-sdk.js'

let initPromise: Promise<PiSdk> | null = null
let incompleteHandler: ((payment: PiPaymentDTO) => void) | null = null

function loadSdk(): Promise<PiSdk> {
  if (window.Pi) return Promise.resolve(window.Pi)

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${PI_SDK_URL}"]`)
    const script = existing ?? document.createElement('script')
    const onLoad = () => {
      if (window.Pi) resolve(window.Pi)
      else reject(new Error('Pi SDK loaded but window.Pi is missing'))
    }
    script.addEventListener('load', onLoad, { once: true })
    script.addEventListener('error', () => reject(new Error('Could not load the Pi SDK')), { once: true })
    if (!existing) {
      script.src = PI_SDK_URL
      script.async = true
      document.head.appendChild(script)
    }
  })
}

/** Load and initialize the Pi SDK once. Staging uses sandbox mode. */
export function initPi(): Promise<PiSdk> {
  if (!initPromise) {
    initPromise = loadSdk().then((Pi) => {
      Pi.init({ version: '2.0', sandbox: false })
      return Pi
    })
  }
  return initPromise
}

export function setIncompletePaymentHandler(
  handler: ((payment: PiPaymentDTO) => void) | null,
) {
  incompleteHandler = handler
}

function onIncompletePaymentFound(payment: PiPaymentDTO) {
  incompleteHandler?.(payment)
}

/** Sign in with Pi. Payments need username, payments, and wallet_address. */
export async function authenticateWithPi(): Promise<PiAuthResult> {
  const Pi = await initPi()
  return Pi.authenticate(['username', 'payments', 'wallet_address'], onIncompletePaymentFound)
}

export async function createPiPayment(
  paymentData: { amount: number; memo: string; metadata: Record<string, unknown> },
  callbacks: PiPaymentCallbacks,
) {
  const Pi = await initPi()
  Pi.createPayment(paymentData, callbacks)
}
