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
import { checkDuplicateTransaction } from './deduplication.service.js';
import { suggestCategory } from './category.service.js';
import {
  CreateTransactionInput,
  UpdateTransactionInput,
  ListTransactionsQuery,
} from '../validations/transaction.validation.js';

export async function listTransactions(userId: string, query: ListTransactionsQuery) {
  const { accountId, categoryId, type, direction, startDate, endDate, search, page, limit } = query;

  let parsedEndDate: Date | undefined;
  if (endDate) {
    parsedEndDate = endDate.length === 10 ? new Date(`${endDate}T23:59:59.999Z`) : new Date(endDate);
  }

  let parsedStartDate: Date | undefined;
  if (startDate) {
    parsedStartDate = startDate.length === 10 ? new Date(`${startDate}T00:00:00.000Z`) : new Date(startDate);
  }

  const whereClause: any = {
    userId,
    ...(accountId ? { accountId } : {}),
    ...(categoryId === 'UNCATEGORIZED' ? { categoryId: null } : categoryId ? { categoryId } : {}),
    ...(type ? { type } : {}),
    ...(direction ? { direction } : {}),
    ...(parsedStartDate || parsedEndDate
      ? {
          transactionDate: {
            ...(parsedStartDate ? { gte: parsedStartDate } : {}),
            ...(parsedEndDate ? { lte: parsedEndDate } : {}),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            { description: { contains: search.trim(), mode: 'insensitive' } },
            { merchant: { contains: search.trim(), mode: 'insensitive' } },
            { referenceNumber: { contains: search.trim(), mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  const [totalCount, items, summaryRows] = await Promise.all([
    prisma.financialTransaction.count({ where: whereClause }),
    prisma.financialTransaction.findMany({
      where: whereClause,
      include: {
        account: {
          select: {
            id: true,
            bankName: true,
            accountNickname: true,
            accountType: true,
            lastFourDigits: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            icon: true,
            color: true,
          },
        },
        transfer: {
          select: {
            id: true,
            sourceAccountId: true,
            destinationAccountId: true,
          },
        },
      },
      orderBy: { transactionDate: 'desc' },
      skip,
      take: limit,
    }),
    prisma.financialTransaction.findMany({
      where: { ...whereClause, isReversal: false },
      select: {
        type: true,
        direction: true,
        amountPaise: true,
      },
    }),
  ]);

  let totalIncomePaise = 0n;
  let totalExpensePaise = 0n;
  let totalTransferPaise = 0n;

  for (const row of summaryRows) {
    if (row.type === TransactionType.INTERNAL_TRANSFER) {
      totalTransferPaise += row.amountPaise;
    } else if (row.type === TransactionType.INCOME || row.type === TransactionType.REFUND || row.direction === TransactionDirection.CREDIT) {
      if (row.type === TransactionType.ADJUSTMENT) continue;
      totalIncomePaise += row.amountPaise;
    } else if (row.type === TransactionType.EXPENSE || row.direction === TransactionDirection.DEBIT) {
      if (row.type === TransactionType.ADJUSTMENT) continue;
      totalExpensePaise += row.amountPaise;
    }
  }

  const netFlowPaise = totalIncomePaise - totalExpensePaise;
  const savingsRatePercentage =
    totalIncomePaise > 0n
      ? Math.round((Number(netFlowPaise) * 1000) / Number(totalIncomePaise)) / 10
      : 0;

  const formattedItems = items.map((tx) => ({
    id: tx.id,
    accountId: tx.accountId,
    accountNickname: tx.account.accountNickname,
    bankName: tx.account.bankName,
    accountType: tx.account.accountType,
    lastFourDigits: tx.account.lastFourDigits,
    amountPaise: tx.amountPaise.toString(),
    amountFormatted: formatINR(tx.amountPaise),
    direction: tx.direction,
    type: tx.type,
    transactionDate: tx.transactionDate.toISOString(),
    description: tx.description,
    merchant: tx.merchant,
    categoryId: tx.categoryId,
    categoryName: tx.category?.name || 'Uncategorized',
    categoryIcon: tx.category?.icon || null,
    categoryColor: tx.category?.color || null,
    paymentMethod: tx.paymentMethod,
    referenceNumber: tx.referenceNumber,
    source: tx.source,
    status: tx.status,
    isReversal: tx.isReversal,
    reversedTransactionId: tx.reversedTransactionId,
    notes: tx.notes,
    isTransfer: !!tx.transfer,
    createdAt: tx.createdAt.toISOString(),
  }));

  return {
    items: formattedItems,
    summary: {
      totalIncomePaise: totalIncomePaise.toString(),
      totalIncomeFormatted: formatINR(totalIncomePaise),
      totalExpensePaise: totalExpensePaise.toString(),
      totalExpenseFormatted: formatINR(totalExpensePaise),
      netFlowPaise: netFlowPaise.toString(),
      netFlowFormatted: formatINR(netFlowPaise),
      totalTransferPaise: totalTransferPaise.toString(),
      totalTransferFormatted: formatINR(totalTransferPaise),
      savingsRatePercentage,
    },
    pagination: {
      totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
      hasMore: page * limit < totalCount,
    },
  };
}

export async function getTransactionById(userId: string, id: string) {
  const tx = await prisma.financialTransaction.findFirst({
    where: { id, userId },
    include: {
      account: true,
      category: true,
      ledgerEntries: true,
      transfer: {
        include: {
          sourceAccount: true,
          destinationAccount: true,
        },
      },
    },
  });

  if (!tx) throw new Error('Transaction not found');

  return {
    ...tx,
    amountPaise: tx.amountPaise.toString(),
    amountFormatted: formatINR(tx.amountPaise),
    ledgerEntries: tx.ledgerEntries.map((le) => ({
      ...le,
      amountPaise: le.amountPaise.toString(),
      amountFormatted: formatINR(le.amountPaise),
    })),
  };
}

export async function createTransaction(params: {
  userId: string;
  data: CreateTransactionInput;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, data, ipAddress, userAgent } = params;
  const amountPaise = toPaise(data.amount);
  const transactionDate = data.transactionDate ? new Date(data.transactionDate) : new Date();

  // Validate account
  const account = await prisma.bankAccount.findFirst({
    where: { id: data.accountId, userId, status: 'ACTIVE' },
  });

  if (!account) throw new Error('Bank account not found or is inactive');

  // Check duplicates
  const dupCheck = await checkDuplicateTransaction({
    userId,
    accountId: account.id,
    amountPaise,
    direction: data.direction as TransactionDirection,
    transactionDate,
    referenceNumber: data.referenceNumber,
    merchant: data.merchant,
  });

  if (dupCheck.isDuplicate) {
    throw new Error(`Duplicate detected: ${dupCheck.reason}`);
  }

  // Auto-suggest category if not supplied
  let categoryId = data.categoryId;
  if (!categoryId && (data.merchant || data.description)) {
    const userCategories = await prisma.category.findMany({ where: { userId } });
    categoryId = suggestCategory(data.merchant || data.description, userCategories) || undefined;
  }

  // Execute double-entry accounting in a database transaction
  const newTx = await prisma.$transaction(async (tx) => {
    // 1. Create master financial transaction
    const created = await tx.financialTransaction.create({
      data: {
        userId,
        accountId: account.id,
        amountPaise,
        direction: data.direction as TransactionDirection,
        type: data.type as TransactionType,
        transactionDate,
        description: data.description.trim(),
        merchant: data.merchant?.trim() || null,
        categoryId: categoryId || null,
        paymentMethod: data.paymentMethod as PaymentMethod,
        referenceNumber: data.referenceNumber?.trim() || null,
        source: TransactionSourceType.MANUAL,
        status: TransactionStatus.VERIFIED,
        notes: data.notes?.trim() || null,
      },
    });

    // 2. Post balanced double-entry ledger entries
    if (data.type === TransactionType.EXPENSE) {
      // Outflow from account
      const accDirection =
        account.accountType === AccountType.CREDIT_CARD
          ? TransactionDirection.CREDIT
          : TransactionDirection.CREDIT;

      // Account entry (Credit reduces asset)
      await tx.ledgerEntry.create({
        data: {
          transactionId: created.id,
          accountId: account.id,
          direction: accDirection,
          amountPaise,
          description: `Expense: ${created.description}`,
          entryDate: transactionDate,
        },
      });

      // Expense Category entry (Debit increases expense)
      await tx.ledgerEntry.create({
        data: {
          transactionId: created.id,
          categoryId: categoryId || null,
          direction: TransactionDirection.DEBIT,
          amountPaise,
          description: `Expense allocation: ${created.description}`,
          entryDate: transactionDate,
        },
      });
    } else if (data.type === TransactionType.INCOME) {
      // Inflow to account
      // Account entry (Debit increases asset)
      await tx.ledgerEntry.create({
        data: {
          transactionId: created.id,
          accountId: account.id,
          direction: TransactionDirection.DEBIT,
          amountPaise,
          description: `Income: ${created.description}`,
          entryDate: transactionDate,
        },
      });

      // Income Category entry (Credit increases income/equity)
      await tx.ledgerEntry.create({
        data: {
          transactionId: created.id,
          categoryId: categoryId || null,
          direction: TransactionDirection.CREDIT,
          amountPaise,
          description: `Income recognition: ${created.description}`,
          entryDate: transactionDate,
        },
      });
    } else if (data.type === TransactionType.REFUND) {
      // Refund reverses/offsets original expense
      // Inflow to account (Debit increases asset)
      await tx.ledgerEntry.create({
        data: {
          transactionId: created.id,
          accountId: account.id,
          direction: TransactionDirection.DEBIT,
          amountPaise,
          description: `Refund: ${created.description}`,
          entryDate: transactionDate,
        },
      });

      // Credit to Expense Category (reducing previously recorded expense)
      await tx.ledgerEntry.create({
        data: {
          transactionId: created.id,
          categoryId: categoryId || null,
          direction: TransactionDirection.CREDIT,
          amountPaise,
          description: `Expense offset refund: ${created.description}`,
          entryDate: transactionDate,
        },
      });
    } else {
      // Default / Adjustment / Other
      await tx.ledgerEntry.create({
        data: {
          transactionId: created.id,
          accountId: account.id,
          direction: data.direction as TransactionDirection,
          amountPaise,
          description: `Adjustment: ${created.description}`,
          entryDate: transactionDate,
        },
      });

      // Balancing opposite entry
      const opposite =
        data.direction === TransactionDirection.DEBIT
          ? TransactionDirection.CREDIT
          : TransactionDirection.DEBIT;

      await tx.ledgerEntry.create({
        data: {
          transactionId: created.id,
          direction: opposite,
          amountPaise,
          description: `Adjustment balancing: ${created.description}`,
          entryDate: transactionDate,
        },
      });
    }

    return created;
  });

  await logAudit({
    userId,
    action: 'CREATE_FINANCIAL_TRANSACTION',
    entityType: 'FinancialTransaction',
    entityId: newTx.id,
    newValues: {
      account: account.accountNickname,
      amountFormatted: formatINR(amountPaise),
      type: newTx.type,
      description: newTx.description,
    },
    ipAddress,
    userAgent,
  });

  return getTransactionById(userId, newTx.id);
}

export async function updateTransaction(params: {
  userId: string;
  transactionId: string;
  data: UpdateTransactionInput;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, transactionId, data, ipAddress, userAgent } = params;

  const existing = await prisma.financialTransaction.findFirst({
    where: { id: transactionId, userId },
  });

  if (!existing) throw new Error('Transaction not found');
  if (existing.isReversal) throw new Error('Reversal transactions cannot be modified');

  const isReassigningAccount = Boolean(data.accountId && data.accountId !== existing.accountId);
  if (isReassigningAccount) {
    if (existing.type === TransactionType.INTERNAL_TRANSFER) {
      throw new Error('Internal transfers cannot have a single bank account changed');
    }
    const targetAcc = await prisma.bankAccount.findFirst({
      where: { id: data.accountId, userId, status: 'ACTIVE' },
    });
    if (!targetAcc) {
      throw new Error('Target bank account not found or is inactive');
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.financialTransaction.update({
      where: { id: transactionId },
      data: {
        ...(isReassigningAccount && data.accountId ? { accountId: data.accountId } : {}),
        ...(data.description && { description: data.description.trim() }),
        ...(data.merchant !== undefined && { merchant: data.merchant?.trim() || null }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId || null }),
        ...(data.notes !== undefined && { notes: data.notes?.trim() || null }),
        ...(data.status && { status: data.status as TransactionStatus }),
      },
    });

    if (isReassigningAccount && data.accountId) {
      await tx.ledgerEntry.updateMany({
        where: {
          transactionId: saved.id,
          accountId: existing.accountId,
        },
        data: {
          accountId: data.accountId,
        },
      });
    }

    if (data.categoryId !== undefined) {
      await tx.ledgerEntry.updateMany({
        where: {
          transactionId: saved.id,
          accountId: null,
        },
        data: {
          categoryId: data.categoryId || null,
        },
      });
    }

    return saved;
  });

  await logAudit({
    userId,
    action: 'UPDATE_TRANSACTION',
    entityType: 'FinancialTransaction',
    entityId: updated.id,
    oldValues: existing,
    newValues: updated,
    ipAddress,
    userAgent,
  });

  return getTransactionById(userId, updated.id);
}

export async function reverseTransaction(params: {
  userId: string;
  transactionId: string;
  reason: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, transactionId, reason, ipAddress, userAgent } = params;

  const originalTx = await prisma.financialTransaction.findFirst({
    where: { id: transactionId, userId },
    include: {
      ledgerEntries: true,
      account: true,
    },
  });

  if (!originalTx) throw new Error('Transaction not found');
  if (originalTx.isReversal) throw new Error('Cannot reverse a transaction that is already a reversal');

  // Check if this transaction has already been reversed previously
  const existingReversal = await prisma.financialTransaction.findFirst({
    where: { reversedTransactionId: originalTx.id },
  });

  if (existingReversal) {
    throw new Error('This transaction has already been reversed.');
  }

  // Execute reversal within an atomic database transaction
  const reversalTx = await prisma.$transaction(async (tx) => {
    // Determine opposite direction
    const reversedDirection =
      originalTx.direction === TransactionDirection.DEBIT
        ? TransactionDirection.CREDIT
        : TransactionDirection.DEBIT;

    // 1. Create reversal master record
    const createdReversal = await tx.financialTransaction.create({
      data: {
        userId,
        accountId: originalTx.accountId,
        amountPaise: originalTx.amountPaise,
        direction: reversedDirection,
        type: TransactionType.ADJUSTMENT,
        transactionDate: new Date(),
        description: `[REVERSAL] ${originalTx.description} (Reason: ${reason})`,
        paymentMethod: originalTx.paymentMethod,
        referenceNumber: originalTx.referenceNumber,
        source: TransactionSourceType.MANUAL,
        status: TransactionStatus.VERIFIED,
        isReversal: true,
        reversedTransactionId: originalTx.id,
        notes: `Reversal of transaction ${originalTx.id}: ${reason}`,
      },
    });

    // 2. Post exact inverted ledger entries for every original ledger entry
    for (const originalEntry of originalTx.ledgerEntries) {
      const invertedDirection =
        originalEntry.direction === TransactionDirection.DEBIT
          ? TransactionDirection.CREDIT
          : TransactionDirection.DEBIT;

      await tx.ledgerEntry.create({
        data: {
          transactionId: createdReversal.id,
          accountId: originalEntry.accountId,
          categoryId: originalEntry.categoryId,
          direction: invertedDirection,
          amountPaise: originalEntry.amountPaise,
          description: `Reversal of entry ${originalEntry.id}: ${originalEntry.description}`,
          entryDate: new Date(),
        },
      });
    }

    // 3. Flag original transaction
    await tx.financialTransaction.update({
      where: { id: originalTx.id },
      data: {
        notes: originalTx.notes
          ? `${originalTx.notes} | Reversed on ${new Date().toISOString()}: ${reason}`
          : `Reversed on ${new Date().toISOString()}: ${reason}`,
      },
    });

    return createdReversal;
  });

  await logAudit({
    userId,
    action: 'REVERSE_FINANCIAL_TRANSACTION',
    entityType: 'FinancialTransaction',
    entityId: reversalTx.id,
    newValues: {
      originalTransactionId: originalTx.id,
      reversalTransactionId: reversalTx.id,
      amountFormatted: formatINR(originalTx.amountPaise),
      reason,
    },
    ipAddress,
    userAgent,
  });

  return getTransactionById(userId, reversalTx.id);
}

export async function deleteTransaction(params: {
  userId: string;
  transactionId: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, transactionId, ipAddress, userAgent } = params;

  const existing = await prisma.financialTransaction.findFirst({
    where: { id: transactionId, userId },
  });

  if (!existing) throw new Error('Transaction not found');

  await prisma.$transaction(async (tx) => {
    // Clean up any paired reversal rows referencing this transaction
    await tx.financialTransaction.deleteMany({
      where: { userId, reversedTransactionId: existing.id },
    });

    await tx.financialTransaction.delete({
      where: { id: existing.id },
    });
  });

  await logAudit({
    userId,
    action: 'DELETE_FINANCIAL_TRANSACTION',
    entityType: 'FinancialTransaction',
    entityId: existing.id,
    oldValues: {
      accountId: existing.accountId,
      amountFormatted: formatINR(existing.amountPaise),
      direction: existing.direction,
      description: existing.description,
    },
    ipAddress,
    userAgent,
  });

  return {
    success: true,
    message: 'Transaction deleted and account balance updated cleanly.',
  };
}
