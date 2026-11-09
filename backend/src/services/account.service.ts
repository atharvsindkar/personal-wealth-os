import { prisma } from '../config/prisma.js';
import { AccountStatus, AccountType, TransactionDirection, TransactionType, PaymentMethod, TransactionSourceType, TransactionStatus } from '@prisma/client';
import { toPaise, formatINR } from '../utils/money.js';
import { calculateAccountBalance } from './ledger.service.js';
import { logAudit } from './audit.service.js';
import { CreateAccountInput, UpdateAccountInput } from '../validations/account.validation.js';

export async function listAccounts(userId: string) {
  const accounts = await prisma.bankAccount.findMany({
    where: { userId },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
  });

  const accountsWithBalances = await Promise.all(
    accounts.map(async (acc) => {
      const balanceData = await calculateAccountBalance(acc.id);
      return {
        ...acc,
        currentBalancePaise: balanceData.currentBalancePaise.toString(),
        currentBalanceFormatted: formatINR(balanceData.currentBalancePaise),
        openingBalanceFormatted: formatINR(acc.openingBalancePaise),
        totalDebitsPaise: balanceData.totalDebitsPaise.toString(),
        totalCreditsPaise: balanceData.totalCreditsPaise.toString(),
      };
    })
  );

  return accountsWithBalances;
}

export async function getAccountById(userId: string, accountId: string) {
  const account = await prisma.bankAccount.findFirst({
    where: { id: accountId, userId },
    include: {
      transactions: {
        take: 20,
        orderBy: { transactionDate: 'desc' },
      },
    },
  });

  if (!account) {
    throw new Error('Account not found');
  }

  const balanceData = await calculateAccountBalance(account.id);

  return {
    ...account,
    currentBalancePaise: balanceData.currentBalancePaise.toString(),
    currentBalanceFormatted: formatINR(balanceData.currentBalancePaise),
    openingBalanceFormatted: formatINR(account.openingBalancePaise),
    totalDebitsPaise: balanceData.totalDebitsPaise.toString(),
    totalCreditsPaise: balanceData.totalCreditsPaise.toString(),
  };
}

export async function createAccount(params: {
  userId: string;
  data: CreateAccountInput;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, data, ipAddress, userAgent } = params;
  const openingPaise = toPaise(data.openingBalance);
  const openingDate = data.openingBalanceDate ? new Date(data.openingBalanceDate) : new Date();

  // Execute account creation inside a transaction
  const newAccount = await prisma.$transaction(async (tx) => {
    const acc = await tx.bankAccount.create({
      data: {
        userId,
        bankName: data.bankName.trim(),
        accountNickname: data.accountNickname.trim(),
        lastFourDigits: data.lastFourDigits ? data.lastFourDigits.trim() : null,
        accountType: data.accountType as AccountType,
        openingBalancePaise: openingPaise,
        openingBalanceDate: openingDate,
        currency: data.currency || 'INR',
        notes: data.notes?.trim() || null,
        status: AccountStatus.ACTIVE,
      },
    });

    // If there is an opening balance, create an initial transaction and balanced ledger entry
    if (openingPaise !== 0n) {
      const isCreditCard = acc.accountType === AccountType.CREDIT_CARD;
      const direction = openingPaise > 0n 
        ? (isCreditCard ? TransactionDirection.CREDIT : TransactionDirection.DEBIT)
        : (isCreditCard ? TransactionDirection.DEBIT : TransactionDirection.CREDIT);

      const absPaise = openingPaise < 0n ? -openingPaise : openingPaise;

      const openingTx = await tx.financialTransaction.create({
        data: {
          userId,
          accountId: acc.id,
          amountPaise: absPaise,
          direction,
          type: TransactionType.ADJUSTMENT,
          transactionDate: openingDate,
          description: `Opening Balance for ${acc.accountNickname}`,
          paymentMethod: PaymentMethod.OTHER,
          source: TransactionSourceType.MANUAL,
          status: TransactionStatus.VERIFIED,
          notes: 'Initial account balance baseline',
        },
      });

      // Post balanced ledger entry for opening balance:
      // 1. Account entry
      await tx.ledgerEntry.create({
        data: {
          transactionId: openingTx.id,
          accountId: acc.id,
          direction,
          amountPaise: absPaise,
          description: `Opening balance baseline for ${acc.accountNickname}`,
          entryDate: openingDate,
        },
      });

      // 2. Balancing Equity entry (opposite direction to maintain zero-sum accounting)
      const balancingDirection = direction === TransactionDirection.DEBIT 
        ? TransactionDirection.CREDIT 
        : TransactionDirection.DEBIT;

      await tx.ledgerEntry.create({
        data: {
          transactionId: openingTx.id,
          direction: balancingDirection,
          amountPaise: absPaise,
          description: `Opening equity baseline for ${acc.accountNickname}`,
          entryDate: openingDate,
        },
      });
    }

    return acc;
  });

  await logAudit({
    userId,
    action: 'CREATE_BANK_ACCOUNT',
    entityType: 'BankAccount',
    entityId: newAccount.id,
    newValues: {
      bankName: newAccount.bankName,
      accountNickname: newAccount.accountNickname,
      accountType: newAccount.accountType,
      openingBalancePaise: newAccount.openingBalancePaise.toString(),
    },
    ipAddress,
    userAgent,
  });

  return getAccountById(userId, newAccount.id);
}

export async function updateAccount(params: {
  userId: string;
  accountId: string;
  data: UpdateAccountInput;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, accountId, data, ipAddress, userAgent } = params;

  const existing = await prisma.bankAccount.findFirst({
    where: { id: accountId, userId },
  });

  if (!existing) {
    throw new Error('Account not found');
  }

  const updated = await prisma.bankAccount.update({
    where: { id: accountId },
    data: {
      ...(data.bankName && { bankName: data.bankName.trim() }),
      ...(data.accountNickname && { accountNickname: data.accountNickname.trim() }),
      ...(data.lastFourDigits !== undefined && { 
        lastFourDigits: data.lastFourDigits ? data.lastFourDigits.trim() : null 
      }),
      ...(data.accountType && { accountType: data.accountType as AccountType }),
      ...(data.notes !== undefined && { notes: data.notes?.trim() || null }),
      ...(data.status && { status: data.status as AccountStatus }),
    },
  });

  await logAudit({
    userId,
    action: 'UPDATE_BANK_ACCOUNT',
    entityType: 'BankAccount',
    entityId: updated.id,
    oldValues: existing,
    newValues: updated,
    ipAddress,
    userAgent,
  });

  return getAccountById(userId, updated.id);
}

export async function setAccountStatus(params: {
  userId: string;
  accountId: string;
  status: AccountStatus;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, accountId, status, ipAddress, userAgent } = params;

  const existing = await prisma.bankAccount.findFirst({
    where: { id: accountId, userId },
  });

  if (!existing) throw new Error('Account not found');

  const updated = await prisma.bankAccount.update({
    where: { id: accountId },
    data: { status },
  });

  await logAudit({
    userId,
    action: `SET_ACCOUNT_STATUS_${status}`,
    entityType: 'BankAccount',
    entityId: updated.id,
    ipAddress,
    userAgent,
  });

  return getAccountById(userId, updated.id);
}
