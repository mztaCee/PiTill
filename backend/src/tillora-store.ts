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

type Store = {
  users: Record<string, TilloraUser>;
  sales: Record<string, TillSale>;
  escrows: Record<string, EscrowDeal>;
  loyaltyPrograms: Record<string, LoyaltyProgram>;
  loyaltyCards: Record<string, LoyaltyCard>;
};

function emptyStore(): Store {
  return { users: {}, sales: {}, escrows: {}, loyaltyPrograms: {}, loyaltyCards: {} };
}

function cardKey(merchantUid: string, customerUid: string) {
  return `${merchantUid}:${customerUid}`;
}

export function readStore(): Store {
  try {
    const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as Partial<Store>;
    return {
      users: parsed.users ?? {},
      sales: parsed.sales ?? {},
      escrows: parsed.escrows ?? {},
      loyaltyPrograms: parsed.loyaltyPrograms ?? {},
      loyaltyCards: parsed.loyaltyCards ?? {},
    };
  } catch {
    return emptyStore();
  }
}

export function writeStore(store: Store) {
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2));
}

export function rememberUser(user: TilloraUser) {
  const store = readStore();
  store.users[user.uid] = user;
  writeStore(store);
}

export function findUserByUsername(username: string): TilloraUser | undefined {
  const needle = username.trim().replace(/^@/, '').toLowerCase();
  return Object.values(readStore().users).find((user) => user.username.toLowerCase() === needle);
}

export function parseLoyaltyProgram(stampsRequired: unknown, rewardText: unknown) {
  const stamps = Number(stampsRequired);
  const reward = typeof rewardText === 'string' ? rewardText.trim() : '';
  if (!Number.isInteger(stamps) || stamps < MIN_STAMPS_REQUIRED || stamps > MAX_STAMPS_REQUIRED) {
    return null;
  }
  if (!reward || reward.length > MAX_REWARD_TEXT) return null;
  return { stampsRequired: stamps, rewardText: reward };
}

export function saveLoyaltyProgram(merchant: TilloraUser, stampsRequired: number, rewardText: string) {
  const store = readStore();
  const program: LoyaltyProgram = {
    merchantUid: merchant.uid,
    merchantUsername: merchant.username,
    stampsRequired,
    rewardText,
    updatedAt: new Date().toISOString(),
  };
  store.loyaltyPrograms[merchant.uid] = program;
  for (const card of Object.values(store.loyaltyCards)) {
    if (card.merchantUid !== merchant.uid) continue;
    card.rewardAvailable = card.stamps >= stampsRequired;
    card.updatedAt = program.updatedAt;
  }
  writeStore(store);
  return program;
}

export function progressFor(store: Store, merchantUid: string, customerUid: string): LoyaltyProgress | null {
  const program = store.loyaltyPrograms[merchantUid];
  if (!program) return null;
  const card = store.loyaltyCards[cardKey(merchantUid, customerUid)];
  const stamps = card?.stamps ?? 0;
  return {
    merchantUid,
    merchantUsername: program.merchantUsername,
    stamps,
    stampsRequired: program.stampsRequired,
    rewardText: program.rewardText,
    remaining: Math.max(0, program.stampsRequired - stamps),
    rewardAvailable: stamps >= program.stampsRequired,
  };
}

export function listCustomerProgress(customerUid: string): LoyaltyProgress[] {
  const store = readStore();
  return Object.values(store.loyaltyCards)
    .filter((card) => card.customerUid === customerUid)
    .map((card) => progressFor(store, card.merchantUid, customerUid))
    .filter((progress): progress is LoyaltyProgress => progress !== null)
    .sort((a, b) => a.merchantUsername.localeCompare(b.merchantUsername));
}

/** One successful till payment adds one stamp. Call only when the sale is first marked paid. */
export function awardTillStamp(store: Store, merchantUid: string, customer: TilloraUser): LoyaltyProgress | null {
  const program = store.loyaltyPrograms[merchantUid];
  if (!program) return null;
  const key = cardKey(merchantUid, customer.uid);
  const current = store.loyaltyCards[key];
  const stamps = (current?.stamps ?? 0) + 1;
  store.loyaltyCards[key] = {
    merchantUid,
    customerUid: customer.uid,
    customerUsername: customer.username,
    stamps,
    rewardAvailable: stamps >= program.stampsRequired,
    updatedAt: new Date().toISOString(),
  };
  return progressFor(store, merchantUid, customer.uid);
}
