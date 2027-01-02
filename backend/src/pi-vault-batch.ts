import crypto from 'node:crypto';
import type { Request, Response, Router } from 'express';
import { parsePiAmount, payoutToUser } from './pi-platform.js';
import {
  findUserByUsername,
  readStore,
  writeStore,
  type BatchPay,
  type BatchRecipient,
  type Vault,
} from './tillora-store.js';

type PiUser = { uid: string; username: string };

export async function runBatchPayouts(batchId: string) {
  const store = readStore();
  const batch = store.batches[batchId];
  if (!batch) return;
  for (let i = 0; i < batch.recipients.length; i++) {
    const recipient = batch.recipients[i];
    if (recipient.status === 'paid') continue;
    try {
      const payout = await payoutToUser({
        uid: recipient.uid,
        amount: recipient.amount,
        memo: `Tillora batch pay · @${recipient.username}`,
        metadata: { kind: 'batch_payout', batchId, index: i },
        existingPaymentId: recipient.payoutPaymentId,
        existingTxid: recipient.payoutTxid,
        onProgress: ({ paymentId, txid }) => {
          const next = readStore();
          const current = next.batches[batchId];
          if (!current) return;
          const rs = [...current.recipients];
          rs[i] = { ...rs[i], payoutPaymentId: paymentId, payoutTxid: txid };
          next.batches[batchId] = { ...current, recipients: rs };
          writeStore(next);
        },
      });
      const next = readStore();
      const current = next.batches[batchId];
      if (!current) return;
      const rs = [...current.recipients];
      rs[i] = {
        ...rs[i],
        status: 'paid',
        payoutPaymentId: payout.paymentId,
        payoutTxid: payout.txid,
        error: null,
      };
      next.batches[batchId] = { ...current, recipients: rs };
      writeStore(next);
    } catch (err) {
      const next = readStore();
      const current = next.batches[batchId];
      if (!current) return;
      const rs = [...current.recipients];
      rs[i] = {
        ...rs[i],
        status: 'failed',
        error: err instanceof Error ? err.message : 'Payout failed',
      };
      next.batches[batchId] = { ...current, recipients: rs };
      writeStore(next);
    }
  }
  const final = readStore();
  const done = final.batches[batchId];
  if (!done) return;
  const anyFail = done.recipients.some((r) => r.status === 'failed');
  const allPaid = done.recipients.every((r) => r.status === 'paid');
  final.batches[batchId] = {
    ...done,
    status: allPaid ? 'completed' : anyFail ? 'partial' : 'paying_out',
  };
  writeStore(final);
}

export function registerVaultBatchRoutes(
  piApi: Router,
  requirePiUser: (req: Request, res: Response) => Promise<PiUser | null>,
) {
  piApi.post('/vaults', async (req, res) => {
    const user = await requirePiUser(req, res);
    if (!user) return;
    const amount = parsePiAmount(req.body?.amount);
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
    const lockDays = Math.max(0, Math.min(365, Math.round(Number(req.body?.lockDays) || 0)));
    if (amount === null || !name) {
      res.status(400).json({ success: false, message: 'Name and amount (0.01–100 π) are required' });
      return;
    }
    const vault: Vault = {
      id: crypto.randomUUID(),
      ownerUid: user.uid,
      ownerUsername: user.username,
      name,
      amount,
      lockDays,
      unlockAt: null,
      status: 'pending_payment',
      paymentId: null,
      txid: null,
      payoutPaymentId: null,
      payoutTxid: null,
      createdAt: new Date().toISOString(),
    };
    const store = readStore();
    store.vaults[vault.id] = vault;
    writeStore(store);
    res.json({
      success: true,
      vault,
      payment: {
        amount: vault.amount,
        memo: `Tillora vault · ${vault.name}`,
        metadata: { kind: 'vault', vaultId: vault.id },
      },
    });
  });

  piApi.get('/vaults', async (req, res) => {
    const user = await requirePiUser(req, res);
    if (!user) return;
    const vaults = Object.values(readStore().vaults)
      .filter((v) => v.ownerUid === user.uid && v.status !== 'cancelled')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ success: true, vaults });
  });

  piApi.post('/vaults/:id/withdraw', async (req, res) => {
    const user = await requirePiUser(req, res);
    if (!user) return;
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    const store = readStore();
    const vault = store.vaults[id];
    if (!vault || vault.ownerUid !== user.uid) {
      res.status(404).json({ success: false, message: 'Vault not found' });
      return;
    }
    if (vault.status !== 'funded') {
      res.status(400).json({ success: false, message: 'Vault is not available to withdraw' });
      return;
    }
    if (vault.unlockAt && new Date(vault.unlockAt).getTime() > Date.now()) {
      res.status(400).json({
        success: false,
        message: `Locked until ${new Date(vault.unlockAt).toLocaleString()}`,
      });
      return;
    }
    try {
      const payout = await payoutToUser({
        uid: user.uid,
        amount: vault.amount,
        memo: `Tillora vault withdraw · ${vault.name}`,
        metadata: { kind: 'vault_payout', vaultId: vault.id },
        existingPaymentId: vault.payoutPaymentId,
        existingTxid: vault.payoutTxid,
        onProgress: ({ paymentId, txid }) => {
          const next = readStore();
          const current = next.vaults[vault.id];
          if (!current) return;
          next.vaults[vault.id] = { ...current, payoutPaymentId: paymentId, payoutTxid: txid };
          writeStore(next);
        },
      });
      const next = readStore();
      next.vaults[vault.id] = {
        ...vault,
        status: 'withdrawn',
        payoutPaymentId: payout.paymentId,
        payoutTxid: payout.txid,
      };
      writeStore(next);
      res.json({ success: true, vault: next.vaults[vault.id] });
    } catch (err) {
      console.error('[Pi] vault withdraw failed', err);
      res.status(502).json({
        success: false,
        message: err instanceof Error ? err.message : 'Could not withdraw vault',
      });
    }
  });

  piApi.post('/batch', async (req, res) => {
    const user = await requirePiUser(req, res);
    if (!user) return;
    const raw = Array.isArray(req.body?.recipients) ? req.body.recipients : [];
    const recipients: BatchRecipient[] = [];
    for (const row of raw) {
      const username = typeof row?.username === 'string' ? row.username.replace(/^@/, '').trim() : '';
      const amount = parsePiAmount(row?.amount);
      if (!username || amount === null) continue;
      const target = findUserByUsername(username);
      if (!target) {
        res.status(400).json({
          success: false,
          message: `@${username} must open Tillora and sign in with Pi once before you can pay them`,
        });
        return;
      }
      if (target.uid === user.uid) {
        res.status(400).json({ success: false, message: 'You cannot include yourself in a batch' });
        return;
      }
      recipients.push({
        username: target.username,
        uid: target.uid,
        amount,
        status: 'pending',
        payoutPaymentId: null,
        payoutTxid: null,
        error: null,
      });
    }
    if (!recipients.length) {
      res.status(400).json({ success: false, message: 'Add at least one Pi username and amount' });
      return;
    }
    if (recipients.length > 20) {
      res.status(400).json({ success: false, message: 'Batch is limited to 20 recipients' });
      return;
    }
    const total = Math.round(recipients.reduce((n, r) => n + r.amount, 0) * 100) / 100;
    if (total > 100) {
      res.status(400).json({ success: false, message: 'Batch total cannot exceed 100 π' });
      return;
    }
    const batch: BatchPay = {
      id: crypto.randomUUID(),
      payerUid: user.uid,
      payerUsername: user.username,
      recipients,
      total,
      status: 'pending_payment',
      paymentId: null,
      txid: null,
      createdAt: new Date().toISOString(),
    };
    const store = readStore();
    store.batches[batch.id] = batch;
    writeStore(store);
    res.json({
      success: true,
      batch,
      payment: {
        amount: batch.total,
        memo: `Tillora batch · ${recipients.length} people`,
        metadata: { kind: 'batch', batchId: batch.id },
      },
    });
  });

  piApi.get('/batch', async (req, res) => {
    const user = await requirePiUser(req, res);
    if (!user) return;
    const batches = Object.values(readStore().batches)
      .filter((b) => b.payerUid === user.uid)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ success: true, batches });
  });

  piApi.post('/escrows/:id/dispute', async (req, res) => {
    const user = await requirePiUser(req, res);
    if (!user) return;
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 280) : '';
    const store = readStore();
    const escrow = store.escrows[id];
    if (!escrow) {
      res.status(404).json({ success: false, message: 'Escrow not found' });
      return;
    }
    if (escrow.buyerUid !== user.uid && escrow.sellerUid !== user.uid) {
      res.status(403).json({ success: false, message: 'Not a party to this escrow' });
      return;
    }
    if (escrow.status !== 'held') {
      res.status(400).json({ success: false, message: 'Only held escrow can be disputed' });
      return;
    }
    store.escrows[id] = {
      ...escrow,
      disputed: true,
      disputeNote: note || escrow.disputeNote,
      disputedByUid: user.uid,
      disputedAt: new Date().toISOString(),
    };
    writeStore(store);
    res.json({ success: true, escrow: store.escrows[id] });
  });
}
