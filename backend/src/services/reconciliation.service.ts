import { prisma } from '../config/prisma.js';
import { calculateAccountBalance } from './ledger.service.js';
import { formatINR } from '../utils/money.js';

export async function reconcileAccount(userId: string, accountId: string) {
  const account = await prisma.bankAccount.findFirst({
    where: { id: accountId, userId },
  });

  if (!account) throw new Error('Account not found');

  const balanceData = await calculateAccountBalance(accountId);

  // Check if any transactions belonging to this account have unbalanced ledger entries
  const accountTransactions = await prisma.financialTransaction.findMany({
    where: { accountId },
    include: {
      ledgerEntries: true,
    },
  });

  const unbalancedTransactions: { id: string; description: string; imbalancePaise: string }[] = [];

  for (const tx of accountTransactions) {
    let debits = 0n;
    let credits = 0n;
    for (const le of tx.ledgerEntries) {
      if (le.direction === 'DEBIT') debits += le.amountPaise;
      else credits += le.amountPaise;
    }
    const diff = debits - credits;
    if (diff !== 0n) {
      unbalancedTransactions.push({
        id: tx.id,
        description: tx.description,
        imbalancePaise: diff.toString(),
      });
    }
  }

  const isReconciled = unbalancedTransactions.length === 0;

  return {
    accountId: account.id,
    bankName: account.bankName,
    accountNickname: account.accountNickname,
    status: isReconciled ? 'BALANCED' : 'IMBALANCE_DETECTED',
    openingBalanceFormatted: formatINR(balanceData.openingBalancePaise),
    totalDebitsFormatted: formatINR(balanceData.totalDebitsPaise),
    totalCreditsFormatted: formatINR(balanceData.totalCreditsPaise),
    currentBalanceFormatted: formatINR(balanceData.currentBalancePaise),
    transactionCount: accountTransactions.length,
    unbalancedTransactions,
    reconciledAt: new Date().toISOString(),
  };
}
