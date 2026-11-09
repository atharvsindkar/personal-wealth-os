import { prisma } from '../config/prisma.js';
import {
  TransactionDirection,
  TransactionType,
  PaymentMethod,
  TransactionSourceType,
  TransactionStatus,
  AccountType,
} from '@prisma/client';
import { toPaise, formatINR } from '../utils/money.js';
import { logAudit } from './audit.service.js';
import { CreateTransferInput } from '../validations/transfer.validation.js';

export async function createInternalTransfer(params: {
  userId: string;
  data: CreateTransferInput;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, data, ipAddress, userAgent } = params;
  const transferAmountPaise = toPaise(data.amount);
  const feePaise = toPaise(data.fee);
  const transferDate = data.transferDate ? new Date(data.transferDate) : new Date();

  // Validate both accounts exist and belong to user
  const [sourceAcc, destAcc] = await Promise.all([
    prisma.bankAccount.findFirst({
      where: { id: data.sourceAccountId, userId, status: 'ACTIVE' },
    }),
    prisma.bankAccount.findFirst({
      where: { id: data.destinationAccountId, userId, status: 'ACTIVE' },
    }),
  ]);

  if (!sourceAcc) throw new Error('Source bank account not found or is inactive');
  if (!destAcc) throw new Error('Destination bank account not found or is inactive');

  // Execute double-entry transfer within an atomic database transaction
  const result = await prisma.$transaction(async (tx) => {
    // 1. Create master financial transaction
    const masterTx = await tx.financialTransaction.create({
      data: {
        userId,
        accountId: sourceAcc.id,
        amountPaise: transferAmountPaise,
        direction: TransactionDirection.DEBIT, // Master reference
        type: TransactionType.INTERNAL_TRANSFER,
        transactionDate: transferDate,
        description: `Transfer from ${sourceAcc.accountNickname} to ${destAcc.accountNickname}`,
        paymentMethod: PaymentMethod.NET_BANKING,
        referenceNumber: data.referenceNumber?.trim() || null,
        source: TransactionSourceType.MANUAL,
        status: TransactionStatus.VERIFIED,
        notes: data.notes?.trim() || null,
      },
    });

    // 2. Create Transfer record linking both accounts
    const transferRecord = await tx.transfer.create({
      data: {
        userId,
        transactionId: masterTx.id,
        sourceAccountId: sourceAcc.id,
        destinationAccountId: destAcc.id,
        amountPaise: transferAmountPaise,
        feePaise,
        referenceNumber: data.referenceNumber?.trim() || null,
        transferDate,
        notes: data.notes?.trim() || null,
      },
    });

    // 3. Post Double-Entry Balanced Ledger Entries:
    // Source Account Outflow (Credit for standard asset account)
    const sourceDirection =
      sourceAcc.accountType === AccountType.CREDIT_CARD
        ? TransactionDirection.DEBIT
        : TransactionDirection.CREDIT;

    await tx.ledgerEntry.create({
      data: {
        transactionId: masterTx.id,
        accountId: sourceAcc.id,
        direction: sourceDirection,
        amountPaise: transferAmountPaise,
        description: `Transfer Out to ${destAcc.accountNickname}`,
        entryDate: transferDate,
      },
    });

    // Destination Account Inflow (Debit for standard asset account)
    const destDirection =
      destAcc.accountType === AccountType.CREDIT_CARD
        ? TransactionDirection.CREDIT
        : TransactionDirection.DEBIT;

    await tx.ledgerEntry.create({
      data: {
        transactionId: masterTx.id,
        accountId: destAcc.id,
        direction: destDirection,
        amountPaise: transferAmountPaise,
        description: `Transfer In from ${sourceAcc.accountNickname}`,
        entryDate: transferDate,
      },
    });

    // 4. Handle fee if applicable
    if (feePaise > 0n) {
      await tx.ledgerEntry.create({
        data: {
          transactionId: masterTx.id,
          accountId: sourceAcc.id,
          direction: TransactionDirection.CREDIT,
          amountPaise: feePaise,
          description: `Transfer fee for ${masterTx.id}`,
          entryDate: transferDate,
        },
      });

      // Balancing fee entry
      await tx.ledgerEntry.create({
        data: {
          transactionId: masterTx.id,
          direction: TransactionDirection.DEBIT,
          amountPaise: feePaise,
          description: `Bank charges fee for transfer ${masterTx.id}`,
          entryDate: transferDate,
        },
      });
    }

    return { masterTx, transferRecord };
  });

  await logAudit({
    userId,
    action: 'CREATE_INTERNAL_TRANSFER',
    entityType: 'Transfer',
    entityId: result.transferRecord.id,
    newValues: {
      source: sourceAcc.accountNickname,
      destination: destAcc.accountNickname,
      amountFormatted: formatINR(transferAmountPaise),
      feeFormatted: formatINR(feePaise),
    },
    ipAddress,
    userAgent,
  });

  return {
    transferId: result.transferRecord.id,
    transactionId: result.masterTx.id,
    sourceAccount: sourceAcc.accountNickname,
    destinationAccount: destAcc.accountNickname,
    amountFormatted: formatINR(transferAmountPaise),
    feeFormatted: formatINR(feePaise),
    transferDate: result.transferRecord.transferDate,
  };
}

export async function listTransfers(userId: string) {
  const transfers = await prisma.transfer.findMany({
    where: { userId },
    include: {
      sourceAccount: { select: { id: true, accountNickname: true, bankName: true } },
      destinationAccount: { select: { id: true, accountNickname: true, bankName: true } },
    },
    orderBy: { transferDate: 'desc' },
  });

  return transfers.map((t) => ({
    id: t.id,
    transactionId: t.transactionId,
    sourceAccount: t.sourceAccount,
    destinationAccount: t.destinationAccount,
    amountPaise: t.amountPaise.toString(),
    amountFormatted: formatINR(t.amountPaise),
    feePaise: t.feePaise.toString(),
    feeFormatted: formatINR(t.feePaise),
    referenceNumber: t.referenceNumber,
    transferDate: t.transferDate,
    notes: t.notes,
  }));
}
