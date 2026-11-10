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

    // Note: openingBalancePaise on BankAccount is already the baseline starting balance
    // used by calculateAccountBalance(). We must NOT also post a LedgerEntry or DEBIT
    // FinancialTransaction here, otherwise the opening balance gets double-counted and
    // appears as a debit expense in transaction history.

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

export async function deleteAccount(params: {
  userId: string;
  accountId: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, accountId, ipAddress, userAgent } = params;

  const existing = await prisma.bankAccount.findFirst({
    where: { id: accountId, userId },
  });

  if (!existing) throw new Error('Account not found');

  await prisma.$transaction(async (tx) => {
    // 1. Delete transfers referencing this account
    await tx.transfer.deleteMany({
      where: {
        OR: [{ sourceAccountId: accountId }, { destinationAccountId: accountId }],
      },
    });

    // 2. Delete ledger entries directly tied to this account
    await tx.ledgerEntry.deleteMany({
      where: { accountId },
    });

    // 3. Delete financial transactions for this account (cascades LedgerEntry & TransactionSource)
    await tx.financialTransaction.deleteMany({
      where: { accountId, userId },
    });

    // 4. Delete statement imports & recurring configs tied to this account
    await tx.statementImport.deleteMany({
      where: { accountId, userId },
    });

    await tx.recurringTransaction.deleteMany({
      where: { accountId, userId },
    });

    // 5. Detach linked FixedDeposits
    await tx.fixedDeposit.updateMany({
      where: { bankAccountId: accountId, userId },
      data: { bankAccountId: null },
    });

    // 6. Delete the BankAccount itself
    await tx.bankAccount.delete({
      where: { id: accountId },
    });
  }, { timeout: 25000, maxWait: 10000 });

  await logAudit({
    userId,
    action: 'DELETE_BANK_ACCOUNT',
    entityType: 'BankAccount',
    entityId: accountId,
    oldValues: {
      bankName: existing.bankName,
      accountNickname: existing.accountNickname,
    },
    ipAddress,
    userAgent,
  });

  return { deletedAccountId: accountId };
}

export async function freshStartReset(params: {
  userId: string;
  includeAccounts: boolean;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, includeAccounts, ipAddress, userAgent } = params;

  const summary = await prisma.$transaction(async (tx) => {
    const deletedTransfers = await tx.transfer.deleteMany({ where: { userId } });
    const deletedSources = await tx.transactionSource.deleteMany({
      where: { transaction: { userId } },
    });
    const deletedLedger = await tx.ledgerEntry.deleteMany({
      where: { transaction: { userId } },
    });
    const deletedTxs = await tx.financialTransaction.deleteMany({ where: { userId } });
    const deletedImports = await tx.statementImport.deleteMany({ where: { userId } });
    const deletedRecurring = await tx.recurringTransaction.deleteMany({ where: { userId } });

    let deletedAccountsCount = 0;
    if (includeAccounts) {
      await tx.fixedDeposit.updateMany({
        where: { userId },
        data: { bankAccountId: null },
      });
      const deletedAccs = await tx.bankAccount.deleteMany({ where: { userId } });
      deletedAccountsCount = deletedAccs.count;
    }

    return {
      transfers: deletedTransfers.count,
      sources: deletedSources.count,
      ledgerEntries: deletedLedger.count,
      transactions: deletedTxs.count,
      statementImports: deletedImports.count,
      recurringTransactions: deletedRecurring.count,
      accounts: deletedAccountsCount,
    };
  }, { timeout: 25000, maxWait: 10000 });

  await logAudit({
    userId,
    action: includeAccounts ? 'FRESH_START_FULL_RESET' : 'FRESH_START_TRANSACTIONS_RESET',
    entityType: 'User',
    entityId: userId,
    newValues: summary,
    ipAddress,
    userAgent,
  });

  return summary;
}
