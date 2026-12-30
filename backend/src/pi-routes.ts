import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import {
  approvePiPayment,
  cancelPiPayment,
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
  type TillSale,
} from './pitill-store.js';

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
      if (!sale || sale.cashierUid !== user.uid || !samePiAmount(sale.amount, payment.amount) || sale.status !== 'pending') {
        res.status(400).json({ success: false, message: 'Sale does not match this payment' });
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
  const paymentId = typeof req.body?.paymentId === 'string' ? req.body.paymentId.trim() : '';
  const txid = typeof req.body?.txid === 'string' ? req.body.txid.trim() : '';
  if (!paymentId || !txid) {
    res.status(400).json({ success: false, message: 'Missing paymentId or txid' });
    return;
  }

  try {
    let payment = await getPiPayment(paymentId);
    if (payment.direction !== 'user_to_app' || payment.user_uid !== user.uid) {
      res.status(403).json({ success: false, message: 'Payment does not belong to this user' });
      return;
    }
    if (payment.transaction?.txid && payment.transaction.txid !== txid) {
      res.status(400).json({ success: false, message: 'Transaction id does not match this payment' });
      return;
    }

    if (!payment.status.developer_completed) {
      payment = await completePiPayment(paymentId, txid);
    }

    const store = readStore();
    const kind = metadataOf(payment).kind;
    if (kind === 'till') {
      const sale = saleForPayment(payment);
      if (!sale || sale.cashierUid !== user.uid || !samePiAmount(sale.amount, payment.amount)) {
        res.status(400).json({ success: false, message: 'Sale does not match this payment' });
        return;
      }
      let loyalty = progressFor(store, sale.cashierUid, user.uid);
      if (sale.status !== 'paid') {
        store.sales[sale.id] = {
          ...sale,
          status: 'paid',
          paymentId,
          txid,
          customerUid: user.uid,
          stamped: true,
        };
        loyalty = awardTillStamp(store, sale.cashierUid, user) ?? loyalty;
        writeStore(store);
      }
      res.json({ success: true, sale: readStore().sales[sale.id], payment, loyalty });
      return;
    }

    if (kind === 'escrow') {
      const escrow = escrowForPayment(payment);
      if (!escrow || escrow.buyerUid !== user.uid || !samePiAmount(escrow.amount, payment.amount)) {
        res.status(400).json({ success: false, message: 'Escrow does not match this payment' });
        return;
      }
      if (escrow.status === 'pending_payment') {
        store.escrows[escrow.id] = { ...escrow, status: 'held', paymentId, txid };
        writeStore(store);
      }
      res.json({ success: true, escrow: readStore().escrows[escrow.id], payment });
      return;
    }

    res.status(400).json({ success: false, message: 'Unknown payment type' });
  } catch (err) {
    console.error('[Pi] complete failed', err);
    res.status(502).json({ success: false, message: err instanceof Error ? err.message : 'Could not complete payment' });
  }
}

piApi.post('/payments/approve', (req, res) => {
  void approveU2A(req, res);
});

piApi.post('/payments/complete', (req, res) => {
  void completeU2A(req, res);
});

piApi.post('/payments/incomplete', async (req, res) => {
  const user = await requirePiUser(req, res);
  if (!user) return;
  const paymentId =
    typeof req.body?.paymentId === 'string'
      ? req.body.paymentId.trim()
      : typeof req.body?.identifier === 'string'
        ? req.body.identifier.trim()
        : '';
  if (!paymentId) {
    res.status(400).json({ success: false, message: 'Missing incomplete payment id' });
    return;
  }

  try {
    const payment = await getPiPayment(paymentId);
    if (payment.user_uid !== user.uid) {
      res.status(403).json({ success: false, message: 'Payment does not belong to this user' });
      return;
    }
    if (payment.status.developer_completed) {
      res.json({ success: true, payment });
      return;
    }
    if (payment.transaction?.txid) {
      req.body = { paymentId, txid: payment.transaction.txid };
      await completeU2A(req, res);
      return;
    }
    if (!payment.status.developer_approved) {
      await approveU2A(req, res);
      return;
    }
    const cancelled = await cancelPiPayment(paymentId);
    res.json({ success: true, payment: cancelled });
  } catch (err) {
    console.error('[Pi] incomplete payment handling failed', err);
    res.status(502).json({
      success: false,
      message: err instanceof Error ? err.message : 'Could not resolve incomplete payment',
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
