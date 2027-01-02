import fs from 'node:fs';
import path from 'node:path';

const STORE_FILE = process.env.DATA_FILE || path.resolve(import.meta.dirname, '../tillora-payments.json');

export const MIN_STAMPS_REQUIRED = 1;
export const MAX_STAMPS_REQUIRED = 20;
export const MAX_REWARD_TEXT = 80;

export type TillSale = {
  id: string;
  cashierUid: string;
  customerUid?: string | null;
  claimedByUid?: string | null;
  claimExpiresAt?: string | null;
  amount: number;
  status: 'pending' | 'paid' | 'cancelled';
  paymentId: string | null;
  txid: string | null;
  stamped?: boolean;
  createdAt: string;
};

export type EscrowDeal = {
  id: string;
  buyerUid: string;
  buyerUsername: string;
  sellerUid: string;
  sellerUsername: string;
  amount: number;
  status: 'pending_payment' | 'held' | 'released' | 'refunded' | 'cancelled';
  paymentId: string | null;
  txid: string | null;
  payoutPaymentId: string | null;
  payoutTxid: string | null;
  payoutKind: 'release' | 'refund' | null;
  disputed: boolean;
  disputeNote: string | null;
  disputedByUid: string | null;
  disputedAt: string | null;
  createdAt: string;
};

export type Vault = {
  id: string;
  ownerUid: string;
  ownerUsername: string;
  name: string;
  amount: number;
  lockDays: number;
  unlockAt: string | null;
  status: 'pending_payment' | 'funded' | 'withdrawn' | 'cancelled';
  paymentId: string | null;
  txid: string | null;
  payoutPaymentId: string | null;
  payoutTxid: string | null;
  createdAt: string;
};

export type BatchRecipient = {
  username: string;
  uid: string;
  amount: number;
  status: 'pending' | 'paid' | 'failed';
  payoutPaymentId: string | null;
  payoutTxid: string | null;
  error: string | null;
};

export type BatchPay = {
  id: string;
  payerUid: string;
  payerUsername: string;
  recipients: BatchRecipient[];
  total: number;
  status: 'pending_payment' | 'paying_out' | 'completed' | 'partial' | 'cancelled';
  paymentId: string | null;
  txid: string | null;
  createdAt: string;
};

export type TilloraUser = {
  uid: string;
  username: string;
};

export type LoyaltyProgram = {
  merchantUid: string;
  merchantUsername: string;
  stampsRequired: number;
  rewardText: string;
  updatedAt: string;
};

export type LoyaltyCard = {
  merchantUid: string;
  customerUid: string;
  customerUsername: string;
  stamps: number;
  rewardAvailable: boolean;
  updatedAt: string;
};

export type LoyaltyProgress = {
  merchantUid: string;
  merchantUsername: string;
  stamps: number;
  stampsRequired: number;
  rewardText: string;
  remaining: number;
  rewardAvailable: boolean;
};

export type TilloraStore = {
  users: Record<string, TilloraUser>;
  sales: Record<string, TillSale>;
  escrows: Record<string, EscrowDeal>;
  vaults: Record<string, Vault>;
  batches: Record<string, BatchPay>;
  loyaltyPrograms: Record<string, LoyaltyProgram>;
  loyaltyCards: Record<string, LoyaltyCard>;
};

function emptyStore(): TilloraStore {
  return {
    users: {},
    sales: {},
    escrows: {},
    vaults: {},
    batches: {},
    loyaltyPrograms: {},
    loyaltyCards: {},
  };
}

export function readStore(): TilloraStore {
  try {
    if (!fs.existsSync(STORE_FILE)) return emptyStore();
    const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as Partial<TilloraStore>;
    return {
      users: parsed.users ?? {},
      sales: parsed.sales ?? {},
      escrows: parsed.escrows ?? {},
      vaults: parsed.vaults ?? {},
      batches: parsed.batches ?? {},
      loyaltyPrograms: parsed.loyaltyPrograms ?? {},
      loyaltyCards: parsed.loyaltyCards ?? {},
    };
  } catch {
    return emptyStore();
  }
}

export function writeStore(store: TilloraStore) {
  fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2));
}

export function rememberUser(user: TilloraUser) {
  const store = readStore();
  store.users[user.uid] = { uid: user.uid, username: user.username };
  writeStore(store);
}

export function findUserByUsername(raw: string): TilloraUser | undefined {
  const username = raw.replace(/^@/, '').trim().toLowerCase();
  if (!username) return undefined;
  return Object.values(readStore().users).find((u) => u.username.toLowerCase() === username);
}

export function parseLoyaltyProgram(body: unknown): { stampsRequired: number; rewardText: string } | null {
  const stampsRequired = Math.round(Number((body as { stampsRequired?: unknown })?.stampsRequired));
  const rewardText = String((body as { rewardText?: unknown })?.rewardText ?? '').trim();
  if (
    !Number.isFinite(stampsRequired) ||
    stampsRequired < MIN_STAMPS_REQUIRED ||
    stampsRequired > MAX_STAMPS_REQUIRED ||
    !rewardText ||
    rewardText.length > MAX_REWARD_TEXT
  ) {
    return null;
  }
  return { stampsRequired, rewardText };
}

export function saveLoyaltyProgram(store: TilloraStore, user: TilloraUser, stampsRequired: number, rewardText: string) {
  store.loyaltyPrograms[user.uid] = {
    merchantUid: user.uid,
    merchantUsername: user.username,
    stampsRequired,
    rewardText,
    updatedAt: new Date().toISOString(),
  };
}

export function progressFor(store: TilloraStore, merchantUid: string, customerUid: string): LoyaltyProgress | null {
  const program = store.loyaltyPrograms[merchantUid];
  if (!program) return null;
  const card = store.loyaltyCards[`${merchantUid}:${customerUid}`];
  const stamps = card?.stamps ?? 0;
  return {
    merchantUid,
    merchantUsername: program.merchantUsername,
    stamps,
    stampsRequired: program.stampsRequired,
    rewardText: program.rewardText,
    remaining: Math.max(0, program.stampsRequired - stamps),
    rewardAvailable: Boolean(card?.rewardAvailable),
  };
}

export function awardTillStamp(store: TilloraStore, merchantUid: string, customer: TilloraUser): LoyaltyProgress | null {
  const program = store.loyaltyPrograms[merchantUid];
  if (!program) return null;
  const key = `${merchantUid}:${customer.uid}`;
  const prev = store.loyaltyCards[key];
  const stamps = (prev?.stamps ?? 0) + 1;
  const rewardAvailable = stamps >= program.stampsRequired;
  store.loyaltyCards[key] = {
    merchantUid,
    customerUid: customer.uid,
    customerUsername: customer.username,
    stamps: rewardAvailable ? 0 : stamps,
    rewardAvailable,
    updatedAt: new Date().toISOString(),
  };
  return progressFor(store, merchantUid, customer.uid);
}

export function listCustomerProgress(store: TilloraStore, customerUid: string) {
  return Object.values(store.loyaltyCards)
    .filter((c) => c.customerUid === customerUid)
    .map((c) => progressFor(store, c.merchantUid, customerUid))
    .filter(Boolean);
}
