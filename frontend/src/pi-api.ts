export type PiUser = {
  uid: string
  username: string
}

export type TillSale = {
  id: string
  amount: number
  status: 'pending' | 'paid' | 'cancelled'
  createdAt?: string
}

export type HistorySale = {
  id: string
  amount: number
  status: 'pending' | 'paid' | 'cancelled'
  createdAt: string
}

export type EscrowDeal = {
  id: string
  buyerUsername: string
  sellerUsername: string
  amount: number
  status: 'pending_payment' | 'held' | 'released' | 'refunded' | 'cancelled'
  disputed?: boolean
  disputeNote?: string | null
}

export type PaymentRequest = {
  amount: number
  memo: string
  metadata: Record<string, unknown>
}

export type LoyaltyProgram = {
  merchantUid: string
  merchantUsername: string
  stampsRequired: number
  rewardText: string
}

export type LoyaltyProgress = {
  merchantUid: string
  merchantUsername: string
  stamps: number
  stampsRequired: number
  rewardText: string
  remaining: number
  rewardAvailable: boolean
}

export type LoyaltyState = {
  program: LoyaltyProgram | null
  tillProgress: LoyaltyProgress | null
  cards: LoyaltyProgress[]
}

export type HistoryState = {
  username: string
  sales: HistorySale[]
  loyalty: LoyaltyProgress | null
}

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

async function api<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${token}`)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers })
  const data = (await res.json()) as T & { success?: boolean; message?: string }
  if (!res.ok || data.success === false) {
    throw new Error(data.message || 'Request failed')
  }
  return data
}


export function recoverIncompletePayment(paymentId: string, txid?: string) {
  return fetch(`${API_BASE_URL}/api/payments/incomplete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ paymentId, txid }),
  }).then(async (res) => {
    const data = (await res.json()) as {
      success?: boolean
      pending?: boolean
      recovered?: boolean
      message?: string
    }

    if (!res.ok || data.success === false || data.pending) {
      throw new Error(data.message || 'Could not recover incomplete payment')
    }

    if (!data.recovered) {
      throw new Error('PiTill could not confirm payment recovery')
    }

    return data
  })
}


export function verifyPiSession(accessToken: string) {
  return fetch(`${API_BASE_URL}/api/pi/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accessToken }),
  }).then(async (res) => {
    const data = (await res.json()) as { success?: boolean; user?: PiUser; message?: string }
    if (!res.ok || !data.success || !data.user) {
      throw new Error(data.message || 'Pi sign-in could not be verified')
    }
    return data.user
  })
}

export function startTillPayment(token: string, amount: number) {
  return createTillSale(token, amount)
}

export function createTillSale(token: string, amount: number) {
  return api<{ sale: TillSale; payment: PaymentRequest }>('/api/till/sales', token, {
    method: 'POST',
    body: JSON.stringify({ amount }),
  })
}

export function listTillSales(token: string) {
  return api<{ sales: TillSale[] }>('/api/till/sales', token)
}

export type TillPaymentRequest = {
  id: string
  amount: number
  status: 'pending' | 'paid' | 'cancelled'
  createdAt: string
  merchantUsername: string
}

export function getTillSale(token: string, saleId: string) {
  return api<{ sale: TillPaymentRequest }>(
    `/api/till/sales/${encodeURIComponent(saleId)}`,
    token,
  )
}

export function claimTillSale(token: string, saleId: string) {
  return api<{ sale: TillPaymentRequest }>(
    `/api/till/sales/${encodeURIComponent(saleId)}/claim`,
    token,
    {
      method: 'POST',
    },
  )
}

export function startEscrowPayment(token: string, amount: number, sellerUsername: string) {
  return createEscrow(token, amount, sellerUsername)
}

export function createEscrow(token: string, amount: number, sellerUsername: string) {
  return api<{ escrow: EscrowDeal; payment: PaymentRequest }>('/api/escrows', token, {
    method: 'POST',
    body: JSON.stringify({ amount, sellerUsername }),
  })
}

export function listEscrows(token: string) {
  return api<{ escrows: EscrowDeal[] }>('/api/escrows', token)
}

export function approvePayment(token: string, paymentId: string) {
  return api('/api/payments/approve', token, {
    method: 'POST',
    body: JSON.stringify({ paymentId }),
  })
}

export function completePayment(token: string, paymentId: string, txid: string) {
  return api<{ loyalty?: LoyaltyProgress | null }>('/api/payments/complete', token, {
    method: 'POST',
    body: JSON.stringify({ paymentId, txid }),
  })
}

export function getHistory(token: string) {
  return api<HistoryState>('/api/history', token)
}

export function getLoyalty(token: string) {
  return api<LoyaltyState>('/api/loyalty', token)
}

export function saveLoyaltyProgram(token: string, stampsRequired: number, rewardText: string) {
  return api<LoyaltyState>('/api/loyalty/program', token, {
    method: 'POST',
    body: JSON.stringify({ stampsRequired, rewardText }),
  })
}

export function releaseEscrow(token: string, id: string) {
  return api<{ escrow: EscrowDeal }>(`/api/escrows/${id}/release`, token, { method: 'POST' })
}

export function refundEscrow(token: string, id: string) {
  return api<{ escrow: EscrowDeal }>(`/api/escrows/${id}/refund`, token, { method: 'POST' })
}

export function disputeEscrow(token: string, id: string, note?: string) {
  return api<{ escrow: EscrowDeal }>(`/api/escrows/${id}/dispute`, token, {
    method: 'POST',
    body: JSON.stringify({ note: note ?? '' }),
  })
}
