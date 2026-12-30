import { createRequire } from 'node:module';
import './config.js';

type PiA2UClient = {
  createPayment: (paymentData: {
    amount: number;
    memo: string;
    metadata: Record<string, unknown>;
    uid: string;
  }) => Promise<string>;
  submitPayment: (paymentId: string) => Promise<string>;
  completePayment: (paymentId: string, txid: string) => Promise<unknown>;
};

const require = createRequire(import.meta.url);
const PiNetwork = require('pi-backend') as new (
  apiKey: string,
  walletPrivateSeed: string,
) => PiA2UClient;

export const PI_API_BASE = 'https://api.minepi.com/v2';
export const MIN_PI = 0.01;
export const MAX_PI = 100;

export type PiPaymentDTO = {
  identifier: string;
  user_uid: string;
  amount: number;
  memo: string;
  metadata: Record<string, unknown>;
  direction: 'user_to_app' | 'app_to_user';
  status: {
    developer_approved: boolean;
    transaction_verified: boolean;
    developer_completed: boolean;
    cancelled: boolean;
    user_cancelled: boolean;
  };
  transaction: null | { txid: string; verified: boolean };
};

export type PiUserDTO = {
  uid: string;
  username?: string;
  wallet_address?: string;
};

export function parsePiAmount(value: unknown): number | null {
  const amount = Math.round(Number(value) * 100) / 100;
  return Number.isFinite(amount) && amount >= MIN_PI && amount <= MAX_PI ? amount : null;
}

export function samePiAmount(left: number, right: number): boolean {
  return Math.round(left * 100) === Math.round(right * 100);
}

export function piApiKey(): string {
  return process.env.PI_NETWORK_API_KEY ?? '';
}

export function piWalletSeed(): string {
  return process.env.PI_WALLET_SEED ?? '';
}

export function credentialsReady() {
  return {
    apiKey: Boolean(piApiKey()),
    walletSeed: Boolean(piWalletSeed()),
  };
}

async function piFetch(path: string, init: RequestInit = {}) {
  const key = piApiKey();
  if (!key) {
    throw new Error('PI_NETWORK_API_KEY is not configured on the server');
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Key ${key}`);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const res = await fetch(`${PI_API_BASE}${path}`, { ...init, headers });
  const text = await res.text();
  const data = text ? (JSON.parse(text) as unknown) : null;
  if (!res.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Pi API ${res.status}`;
    throw new Error(message);
  }
  return data;
}

export async function fetchPiMe(accessToken: string): Promise<PiUserDTO> {
  const res = await fetch(`${PI_API_BASE}/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error('Pi sign-in could not be verified');
  const payload = (await res.json()) as PiUserDTO & { user?: PiUserDTO };
  const user = payload.uid ? payload : payload.user;
  if (!user?.uid) throw new Error('Pi sign-in could not be verified');
  return user;
}

export async function getPiPayment(paymentId: string): Promise<PiPaymentDTO> {
  return (await piFetch(`/payments/${encodeURIComponent(paymentId)}`)) as PiPaymentDTO;
}

export async function approvePiPayment(paymentId: string): Promise<PiPaymentDTO> {
  return (await piFetch(`/payments/${encodeURIComponent(paymentId)}/approve`, { method: 'POST' })) as PiPaymentDTO;
}

export async function completePiPayment(paymentId: string, txid: string): Promise<PiPaymentDTO> {
  return (await piFetch(`/payments/${encodeURIComponent(paymentId)}/complete`, {
    method: 'POST',
    body: JSON.stringify({ txid }),
  })) as PiPaymentDTO;
}

export async function cancelPiPayment(paymentId: string): Promise<PiPaymentDTO> {
  return (await piFetch(`/payments/${encodeURIComponent(paymentId)}/cancel`, { method: 'POST' })) as PiPaymentDTO;
}

function a2uClient() {
  const key = piApiKey();
  const seed = piWalletSeed();
  if (!key || !seed) {
    throw new Error('PI_NETWORK_API_KEY and PI_WALLET_SEED must be configured on the server');
  }
  return new PiNetwork(key, seed);
}

export async function payoutToUser(args: {
  uid: string;
  amount: number;
  memo: string;
  metadata: Record<string, unknown>;
  existingPaymentId?: string | null;
  existingTxid?: string | null;
  onProgress?: (progress: { paymentId: string; txid: string | null }) => void;
}): Promise<{ paymentId: string; txid: string }> {
  const pi = a2uClient();
  let paymentId = args.existingPaymentId ?? '';
  if (!paymentId) {
    paymentId = await pi.createPayment({
      amount: args.amount,
      memo: args.memo,
      metadata: args.metadata,
      uid: args.uid,
    });
    args.onProgress?.({ paymentId, txid: null });
  }

  let txid = args.existingTxid ?? '';
  if (!txid) {
    txid = await pi.submitPayment(paymentId);
    args.onProgress?.({ paymentId, txid });
  }

  await pi.completePayment(paymentId, txid);
  return { paymentId, txid };
}
