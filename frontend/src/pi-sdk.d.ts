/** Minimal Pi SDK types used by Tillora. Full reference: Pi Client SDK docs. */
interface PiAuthUser {
  uid: string
  username?: string
}

interface PiAuthResult {
  accessToken: string
  user: PiAuthUser
}

interface PiPaymentDTO {
  identifier: string
  transaction?: { txid: string } | null
}

interface PiPaymentCallbacks {
  onReadyForServerApproval: (paymentId: string) => void
  onReadyForServerCompletion: (paymentId: string, txid: string) => void
  onCancel: (paymentId: string) => void
  onError: (error: Error, payment?: PiPaymentDTO) => void
}

interface PiSdk {
  init(config: { version: string; sandbox?: boolean }): void
  authenticate(
    scopes: string[],
    onIncompletePaymentFound: (payment: PiPaymentDTO) => void,
  ): Promise<PiAuthResult>
  createPayment(
    paymentData: { amount: number; memo: string; metadata: Record<string, unknown> },
    callbacks: PiPaymentCallbacks,
  ): void
}

interface Window {
  Pi?: PiSdk
}
