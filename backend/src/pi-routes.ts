import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import {
  approvePiPayment,
  completePiPayment,
  credentialsReady,
  fetchPiMe,
  getPiPayment,
  parsePiAmount,
  payoutToUser,
  samePiAmount,
  type PiPaymentDTO,
} from './pi-platform.js';
import {
  awardTillStamp,
  findUserByUsername,
  listCustomerProgress,
  parseLoyaltyProgram,
  progressFor,
  readStore,
  rememberUser,
  saveLoyaltyProgram,
  writeStore,
  type EscrowDeal,
  type TilloraUser,
  type TillSale,
} from './tillora-store.js';

export const piApi = Router();

function bearerToken(req: Request): string {
  const header = req.get('authorization') ?? '';
  return header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
}

async function requirePiUser(req: Request, res: Response) {
  const token = bearerToken(req);
  if (!token) {
    res.status(401).json({ success: false, message: 'Sign in with Pi first' });
    return null;
  }
  try {
    const me = await fetchPiMe(token);
    const user = { uid: me.uid, username: me.username ?? me.uid };
    rememberUser(user);
    return user;
  } catch {
    res.status(401).json({ success: false, message: 'Pi sign-in could not be verified' });
    return null;
  }
}

function metadataOf(payment: PiPaymentDTO) {
  return payment.metadata ?? {};
}

function saleForPayment(payment: PiPaymentDTO): TillSale | undefined {
  const saleId = typeof metadataOf(payment).saleId === 'string' ? String(metadataOf(payment).saleId) : '';
  return saleId ? readStore().sales[saleId] : undefined;
}

function escrowForPayment(payment: PiPaymentDTO): EscrowDeal | undefined {
  const escrowId = typeof metadataOf(payment).escrowId === 'string' ? String(metadataOf(payment).escrowId) : '';
  return escrowId ? readStore().escrows[escrowId] : undefined;
}


async function reconcileU2APayment(
  payment: PiPaymentDTO,
  user: TilloraUser,
  expectedTxid?: string,
) {
  const paymentId = payment.identifier;
  const txid = payment.transaction?.txid;

  if (
    payment.direction !== 'user_to_app' ||
    payment.user_uid !== user.uid
  ) {
    throw new Error('Payment does not belong to this user');
  }

  if (payment.status.cancelled || payment.status.user_cancelled) {
    throw new Error('This payment was cancelled');
  }

  if (!txid || (expectedTxid && expectedTxid !== txid)) {
    throw new Error('Payment transaction ID is missing or does not match');
  }

  if (
    !payment.status.transaction_verified ||
    !payment.transaction?.verified
  ) {
    throw new Error('Pi has not verified this transaction yet');
  }

  const store = readStore();
  const kind = metadataOf(payment).kind;

  if (kind === 'till') {
    const saleId = metadataOf(payment).saleId;
    const sale =
      typeof saleId === 'string' ? store.sales[saleId] : undefined;

    if (
      !sale ||
      !samePiAmount(sale.amount, payment.amount) ||
      sale.paymentId !== paymentId ||
      sale.claimedByUid !== user.uid
    ) {
      throw new Error('Sale does not match this customer or payment');
    }

    if (sale.status === 'paid') {
      if (
        sale.customerUid !== user.uid ||
        sale.txid !== txid
      ) {
        throw new Error('Paid sale does not match this payment');
      }

      return {
        kind: 'till' as const,
        sale,
        loyalty: progressFor(store, sale.cashierUid, user.uid),
        payment,
      };
    }

    if (sale.status !== 'pending') {
      throw new Error('Sale is not available for payment');
    }

    let completedPayment = payment;

    if (!payment.status.developer_completed) {
      completedPayment = await completePiPayment(paymentId, txid);
    }

    if (
      !completedPayment.status.developer_completed ||
      !completedPayment.status.transaction_verified ||
      completedPayment.transaction?.txid !== txid ||
      !completedPayment.transaction.verified
    ) {
      throw new Error('Pi has not confirmed payment completion');
    }

    store.sales[sale.id] = {
      ...sale,
      status: 'paid',
      paymentId,
      txid,
      customerUid: user.uid,
      stamped: true,
    };

    const loyalty =
      awardTillStamp(store, sale.cashierUid, user) ??
      progressFor(store, sale.cashierUid, user.uid);

    writeStore(store);

    return {
      kind: 'till' as const,
      sale: store.sales[sale.id],
      loyalty,
      payment: completedPayment,
    };
  }

  if (kind === 'escrow') {
    const escrowId = metadataOf(payment).escrowId;
    const escrow =
      typeof escrowId === 'string' ? store.escrows[escrowId] : undefined;

    if (
      !escrow ||
      escrow.buyerUid !== user.uid ||
      !samePiAmount(escrow.amount, payment.amount) ||
      escrow.paymentId !== paymentId
    ) {
      throw new Error('Escrow does not match this payment');
    }

    if (escrow.status === 'held') {
      if (escrow.txid !== txid) {
        throw new Error('Held escrow does not match this transaction');
      }

      return {
        kind: 'escrow' as const,
        escrow,
        payment,
      };
    }

    if (escrow.status !== 'pending_payment') {
      throw new Error('Escrow is not awaiting payment');
    }

    let completedPayment = payment;

    if (!payment.status.developer_completed) {
      completedPayment = await completePiPayment(paymentId, txid);
    }

    if (
      !completedPayment.status.developer_completed ||
      !completedPayment.status.transaction_verified ||
      completedPayment.transaction?.txid !== txid ||
      !completedPayment.transaction.verified
    ) {
      throw new Error('Pi has not confirmed payment completion');
    }

    store.escrows[escrow.id] = {
      ...escrow,
      status: 'held',
      paymentId,
      txid,
    };

    writeStore(store);

    return {
      kind: 'escrow' as const,
      escrow: store.escrows[escrow.id],
      payment: completedPayment,
    };
  }

  throw new Error('Unknown payment type');
}


piApi.get('/pi/ready', (_req, res) => {
  res.json({ success: true, credentials: credentialsReady() });
});
piApi.post('/till/sales', async (req, res) => {
  const user = await requirePiUser(req, res);
  if (!user) return;
  const amount = parsePiAmount(req.body?.amount);
  if (amount === null) {
    res.status(400).json({ success: false, message: 'Enter an amount between 0.01 and 100 Test Pi' });
    return;
  }

  const sale: TillSale = {
    id: crypto.randomUUID(),
    cashierUid: user.uid,
    amount,
    status: 'pending',
    paymentId: null,
    txid: null,
    createdAt: new Date().toISOString(),
  };
  const store = readStore();
  store.sales[sale.id] = sale;
  writeStore(store);
  res.json({
    success: true,
    sale,
    payment: {
      amount: sale.amount,
      memo: 'PiTill sale',
      metadata: { kind: 'till', saleId: sale.id },
    },
  });
});

piApi.get('/till/sales', async (req, res) => {
  const user = await requirePiUser(req, res);
  if (!user) return;
  const sales = Object.values(readStore().sales)
    .filter((sale) => sale.cashierUid === user.uid)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ success: true, sales });
});

piApi.get('/till/sales/:saleId', async (req, res) => {
  const user = await requirePiUser(req, res);
  if (!user) return;

  const saleId = req.params.saleId;
  const store = readStore();
  const sale = store.sales[saleId];

  if (!sale) {
    res.status(404).json({
      success: false,
      message: 'Till request not found',
    });
    return;
  }

  res.json({
    success: true,
    sale: {
      id: sale.id,
      amount: sale.amount,
      status: sale.status,
      createdAt: sale.createdAt,
      merchantUsername: store.users[sale.cashierUid]?.username ?? 'Merchant',
    },
  });
});

  piApi.post('/till/sales/:saleId/claim', async (req, res) => {
    const user = await requirePiUser(req, res);
    if (!user) return;

    const saleId = req.params.saleId;
    const store = readStore();
    const sale = store.sales[saleId];

    if (!sale) {
      res.status(404).json({
        success: false,
        message: 'Till request not found',
      });
      return;
    }

    if (sale.cashierUid === user.uid) {
      res.status(403).json({
        success: false,
        message: 'You cannot pay your own Till request',
      });
      return;
    }

    if (sale.status !== 'pending') {
      res.status(409).json({
        success: false,
        message: 'This payment request is no longer available',
      });
      return;
    }

    const now = Date.now();
    const claimExpiry = sale.claimExpiresAt
      ? new Date(sale.claimExpiresAt).getTime()
      : 0;

    const claimIsActive =
      Boolean(sale.claimedByUid) && claimExpiry > now;

    if (
      claimIsActive &&
      sale.claimedByUid !== user.uid
    ) {
      res.status(409).json({
        success: false,
        message: 'Another customer has claimed this payment request',
      });
      return;
    }

    if (sale.paymentId && sale.claimedByUid !== user.uid) {
      res.status(409).json({
        success: false,
        message: 'A payment is already being processed for this request',
      });
      return;
    }

    sale.claimedByUid = user.uid;
    sale.claimExpiresAt = new Date(now + 10 * 60 * 1000).toISOString();

    writeStore(store);

    res.json({
      success: true,
      sale: {
        id: sale.id,
        amount: sale.amount,
        status: sale.status,
        createdAt: sale.createdAt,
        merchantUsername:
          store.users[sale.cashierUid]?.username ?? 'Merchant',
      },
    });
  });

piApi.get('/history', async (req, res) => {
  const user = await requirePiUser(req, res);
  if (!user) return;
  const store = readStore();
  const sales = Object.values(store.sales)
    .filter((sale) => sale.cashierUid === user.uid || sale.customerUid === user.uid)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20)
    .map((sale) => ({
      id: sale.id,
      amount: sale.amount,
      status: sale.status,
      createdAt: sale.createdAt,
    }));
  const loyalty = progressFor(store, user.uid, user.uid) ?? listCustomerProgress(user.uid)[0] ?? null;
  res.json({
    success: true,
    username: user.username,
    sales,
    loyalty,
  });
});

piApi.get('/loyalty', async (req, res) => {
  const user = await requirePiUser(req, res);
  if (!user) return;
  const store = readStore();
  res.json({
    success: true,
    program: store.loyaltyPrograms[user.uid] ?? null,
    tillProgress: progressFor(store, user.uid, user.uid),
    cards: listCustomerProgress(user.uid),
  });
});

piApi.post('/loyalty/program', async (req, res) => {
  const user = await requirePiUser(req, res);
  if (!user) return;
  const parsed = parseLoyaltyProgram(req.body?.stampsRequired, req.body?.rewardText);
  if (!parsed) {
    res.status(400).json({
      success: false,
      message: 'Set 1 to 20 payments and a reward of up to 80 characters',
    });
    return;
  }
  const program = saveLoyaltyProgram(user, parsed.stampsRequired, parsed.rewardText);
  const store = readStore();
  res.json({
    success: true,
    program,
    tillProgress: progressFor(store, user.uid, user.uid),
    cards: listCustomerProgress(user.uid),
  });
});

piApi.post('/escrows', async (req, res) => {
  const user = await requirePiUser(req, res);
  if (!user) return;
  const amount = parsePiAmount(req.body?.amount);
  const sellerUsername = typeof req.body?.sellerUsername === 'string' ? req.body.sellerUsername.trim() : '';
  if (amount === null) {
    res.status(400).json({ success: false, message: 'Enter an amount between 0.01 and 100 Test Pi' });
    return;
  }
  const seller = findUserByUsername(sellerUsername);
  if (!seller) {
    res.status(400).json({ success: false, message: 'Seller must sign in to PiTill once before escrow' });
    return;
  }
  if (seller.uid === user.uid) {
    res.status(400).json({ success: false, message: 'You cannot open escrow with yourself' });
    return;
  }

  const escrow: EscrowDeal = {
    id: crypto.randomUUID(),
    buyerUid: user.uid,
    buyerUsername: user.username,
    sellerUid: seller.uid,
    sellerUsername: seller.username,
    amount,
    status: 'pending_payment',
    paymentId: null,
    txid: null,
    payoutPaymentId: null,
    payoutTxid: null,
    payoutKind: null,
    disputed: false,
    disputeNote: null,
    disputedByUid: null,
    disputedAt: null,
    createdAt: new Date().toISOString(),
  };
  const store = readStore();
  store.escrows[escrow.id] = escrow;
  writeStore(store);
  res.json({
    success: true,
    escrow,
    payment: {
      amount: escrow.amount,
      memo: 'PiTill escrow',
      metadata: { kind: 'escrow', escrowId: escrow.id },
    },
  });
});

piApi.get('/escrows', async (req, res) => {
  const user = await requirePiUser(req, res);
  if (!user) return;
  const escrows = Object.values(readStore().escrows)
    .filter((escrow) => escrow.buyerUid === user.uid || escrow.sellerUid === user.uid)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ success: true, escrows });
});

async function approveU2A(req: Request, res: Response) {
  const user = await requirePiUser(req, res);
  if (!user) return;
  const paymentId = typeof req.body?.paymentId === 'string' ? req.body.paymentId.trim() : '';
  if (!paymentId) {
    res.status(400).json({ success: false, message: 'Missing paymentId' });
    return;
  }

  try {
    const payment = await getPiPayment(paymentId);
    if (payment.direction !== 'user_to_app' || payment.user_uid !== user.uid) {
      res.status(403).json({ success: false, message: 'Payment does not belong to this user' });
      return;
    }

    const kind = metadataOf(payment).kind;
    if (kind === 'till') {
  const sale = saleForPayment(payment);

  const claimIsActive =
    sale?.claimExpiresAt &&
    new Date(sale.claimExpiresAt).getTime() > Date.now();

  if (
    !sale ||
    !samePiAmount(sale.amount, payment.amount) ||
    sale.status !== 'pending' ||
    sale.claimedByUid !== user.uid ||
    (!claimIsActive && sale.paymentId !== paymentId) ||
    (sale.paymentId && sale.paymentId !== paymentId)
  ) {
    res.status(400).json({
      success: false,
      message: 'Sale does not match this customer or payment',
    });
    return;
  }

  const store = readStore();
  store.sales[sale.id] = { ...sale, paymentId };
  writeStore(store);
    } else if (kind === 'escrow') {
      const escrow = escrowForPayment(payment);
      if (
        !escrow ||
        escrow.buyerUid !== user.uid ||
        !samePiAmount(escrow.amount, payment.amount) ||
        escrow.status !== 'pending_payment'
      ) {
        res.status(400).json({ success: false, message: 'Escrow does not match this payment' });
        return;
      }
      const store = readStore();
      store.escrows[escrow.id] = { ...escrow, paymentId };
      writeStore(store);
    } else {
      res.status(400).json({ success: false, message: 'Unknown payment type' });
      return;
    }

    const approved = payment.status.developer_approved ? payment : await approvePiPayment(paymentId);
    res.json({ success: true, payment: approved });
  } catch (err) {
    console.error('[Pi] approve failed', err);
    res.status(502).json({ success: false, message: err instanceof Error ? err.message : 'Could not approve payment' });
  }
}


async function completeU2A(req: Request, res: Response) {
  const user = await requirePiUser(req, res);
  if (!user) return;

  const paymentId =
    typeof req.body?.paymentId === 'string'
      ? req.body.paymentId.trim()
      : '';

  const txid =
    typeof req.body?.txid === 'string'
      ? req.body.txid.trim()
      : '';

  if (!paymentId || !txid) {
    res.status(400).json({
      success: false,
      message: 'Missing paymentId or txid',
    });
    return;
  }

  try {
    const payment = await getPiPayment(paymentId);
    const result = await reconcileU2APayment(payment, user, txid);

    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    console.error('[Pi] complete failed', err);

    res.status(400).json({
      success: false,
      message:
        err instanceof Error
          ? err.message
          : 'Could not complete payment',
    });
  }
}

piApi.post('/payments/approve', (req, res) => {
  void approveU2A(req, res);
});

piApi.post('/payments/complete', (req, res) => {
  void completeU2A(req, res);
});


piApi.post('/payments/incomplete', async (req, res) => {
  const paymentId =
    typeof req.body?.paymentId === 'string'
      ? req.body.paymentId.trim()
      : typeof req.body?.identifier === 'string'
        ? req.body.identifier.trim()
        : '';

  const suppliedTxid =
    typeof req.body?.txid === 'string'
      ? req.body.txid.trim()
      : '';

  if (!paymentId) {
    res.status(400).json({
      success: false,
      message: 'Missing incomplete payment id',
    });
    return;
  }

  try {
    const payment = await getPiPayment(paymentId);

    if (
      payment.direction !== 'user_to_app' ||
      payment.status.cancelled ||
      payment.status.user_cancelled
    ) {
      res.status(400).json({
        success: false,
        message: 'Payment is not eligible for recovery',
      });
      return;
    }

    const store = readStore();
    const user = store.users[payment.user_uid];

    if (!user) {
      res.status(403).json({
        success: false,
        message: 'Payment customer is not registered in PiTill',
      });
      return;
    }

    if (!payment.transaction?.txid) {
      res.status(202).json({
        success: false,
        pending: true,
        message: 'Pi has not supplied a transaction ID yet. Please retry later.',
      });
      return;
    }

    const result = await reconcileU2APayment(
      payment,
      user,
      suppliedTxid || payment.transaction.txid,
    );

    res.json({
      success: true,
      recovered: true,
      ...result,
    });
  } catch (err) {
    console.error('[Pi] incomplete payment recovery failed', err);

    res.status(400).json({
      success: false,
      message:
        err instanceof Error
          ? err.message
          : 'Could not recover incomplete payment',
    });
  }
});

async function payoutEscrow(req: Request, res: Response, kind: 'release' | 'refund') {
  const user = await requirePiUser(req, res);
  if (!user) return;
  const escrowId = typeof req.params.id === 'string' ? req.params.id : '';
  const store = readStore();
  const escrow = store.escrows[escrowId];
  if (!escrow) {
    res.status(404).json({ success: false, message: 'Escrow not found' });
    return;
  }
  if (escrow.buyerUid !== user.uid) {
    res.status(403).json({ success: false, message: 'Only the buyer can release or refund this escrow' });
    return;
  }
  if (escrow.status === (kind === 'release' ? 'released' : 'refunded')) {
    res.json({ success: true, escrow });
    return;
  }
  if (escrow.status !== 'held' && escrow.payoutKind !== kind) {
    res.status(400).json({ success: false, message: 'Escrow is not ready for payout' });
    return;
  }

  const recipientUid = kind === 'release' ? escrow.sellerUid : escrow.buyerUid;
  try {
    const payout = await payoutToUser({
      uid: recipientUid,
      amount: escrow.amount,
      memo: kind === 'release' ? 'PiTill escrow release' : 'PiTill escrow refund',
      metadata: { kind: 'escrow_payout', escrowId: escrow.id, action: kind },
      existingPaymentId: escrow.payoutKind === kind ? escrow.payoutPaymentId : null,
      existingTxid: escrow.payoutKind === kind ? escrow.payoutTxid : null,
      onProgress: ({ paymentId, txid }) => {
        const next = readStore();
        const current = next.escrows[escrow.id];
        if (!current) return;
        next.escrows[escrow.id] = {
          ...current,
          payoutPaymentId: paymentId,
          payoutTxid: txid,
          payoutKind: kind,
        };
        writeStore(next);
      },
    });
    const next = readStore();
    next.escrows[escrow.id] = {
      ...escrow,
      status: kind === 'release' ? 'released' : 'refunded',
      payoutPaymentId: payout.paymentId,
      payoutTxid: payout.txid,
      payoutKind: kind,
    };
    writeStore(next);
    res.json({ success: true, escrow: next.escrows[escrow.id] });
  } catch (err) {
    const next = readStore();
    const current = next.escrows[escrow.id] ?? escrow;
    next.escrows[escrow.id] = { ...current, payoutKind: kind };
    writeStore(next);
    console.error('[Pi] escrow payout failed', err);
    res.status(502).json({ success: false, message: err instanceof Error ? err.message : 'Could not pay out escrow' });
  }
}

piApi.post('/escrows/:id/release', (req, res) => {
  void payoutEscrow(req, res, 'release');
});

piApi.post('/escrows/:id/refund', (req, res) => {
  void payoutEscrow(req, res, 'refund');
});
