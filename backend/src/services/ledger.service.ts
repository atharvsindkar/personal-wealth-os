import { prisma } from '../config/prisma.js';
import { AccountType, TransactionDirection } from '@prisma/client';

export interface AccountBalanceResult {
  accountId: string;
  bankName: string;
  accountNickname: string;
  accountType: AccountType;
  openingBalancePaise: bigint;
  totalDebitsPaise: bigint;
  totalCreditsPaise: bigint;
  currentBalancePaise: bigint;
}

/**
 * Calculates the exact balance for a specific bank account using its opening balance
 * and posted double-entry ledger entries.
 */
export async function calculateAccountBalance(accountId: string): Promise<AccountBalanceResult> {
  const account = await prisma.bankAccount.findUniqueOrThrow({
    where: { id: accountId },
    select: {
      id: true,
      bankName: true,
      accountNickname: true,
      accountType: true,
      openingBalancePaise: true,
    },
  });

  // Aggregate debits and credits
  const ledgerEntries = await prisma.ledgerEntry.groupBy({
    by: ['direction'],
    where: { accountId },
    _sum: {
      amountPaise: true,
    },
  });

  let totalDebits = 0n;
  let totalCredits = 0n;

  for (const entry of ledgerEntries) {
    const sum = entry._sum.amountPaise ?? 0n;
    if (entry.direction === TransactionDirection.DEBIT) {
      totalDebits += sum;
    } else if (entry.direction === TransactionDirection.CREDIT) {
      totalCredits += sum;
    }
  }

  let currentBalancePaise = 0n;

  if (account.accountType === AccountType.CREDIT_CARD) {
    // For credit cards: spending is CREDIT (liability increases), repayment is DEBIT (liability decreases)
    // Outstanding balance = opening balance + totalCredits - totalDebits
    currentBalancePaise = account.openingBalancePaise + totalCredits - totalDebits;
  } else {
    // Standard asset account (SAVINGS, CURRENT, SALARY, CASH)
    // Current balance = opening balance + totalDebits - totalCredits
    currentBalancePaise = account.openingBalancePaise + totalDebits - totalCredits;
  }

  return {
    accountId: account.id,
    bankName: account.bankName,
    accountNickname: account.accountNickname,
    accountType: account.accountType,
    openingBalancePaise: account.openingBalancePaise,
    totalDebitsPaise: totalDebits,
    totalCreditsPaise: totalCredits,
    currentBalancePaise,
  };
}

/**
 * Audit ledger integrity check:
 * Enforces the core accounting invariant: for every transaction, SUM(debit) === SUM(credit).
 */
export async function verifyTransactionLedgerBalance(transactionId: string): Promise<{
  balanced: boolean;
  totalDebits: bigint;
  totalCredits: bigint;
  imbalance: bigint;
}> {
  const entries = await prisma.ledgerEntry.findMany({
    where: { transactionId },
    select: { direction: true, amountPaise: true },
  });

  let totalDebits = 0n;
  let totalCredits = 0n;

  for (const entry of entries) {
    if (entry.direction === TransactionDirection.DEBIT) {
      totalDebits += entry.amountPaise;
    } else {
      totalCredits += entry.amountPaise;
    }
  }

  const imbalance = totalDebits - totalCredits;

  return {
    balanced: totalDebits === totalCredits,
    totalDebits,
    totalCredits,
    imbalance,
  };
}
