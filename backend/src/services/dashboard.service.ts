import { prisma } from '../config/prisma.js';
import { AccountStatus, AccountType, TransactionDirection, TransactionType } from '@prisma/client';
import { formatINR } from '../utils/money.js';
import { calculateAccountBalance } from './ledger.service.js';

export async function getDashboardOverview(userId: string) {
  // 1. Fetch active bank and cash accounts
  const accounts = await prisma.bankAccount.findMany({
    where: { userId, status: AccountStatus.ACTIVE },
    orderBy: { createdAt: 'asc' },
  });

  let totalBankBalancePaise = 0n;
  let totalCashBalancePaise = 0n;
  let totalCreditCardLiabilityPaise = 0n;

  const accountsSummary = await Promise.all(
    accounts.map(async (acc) => {
      const bal = await calculateAccountBalance(acc.id);
      if (acc.accountType === AccountType.CASH) {
        totalCashBalancePaise += bal.currentBalancePaise;
      } else if (acc.accountType === AccountType.CREDIT_CARD) {
        totalCreditCardLiabilityPaise += bal.currentBalancePaise;
      } else {
        totalBankBalancePaise += bal.currentBalancePaise;
      }

      return {
        id: acc.id,
        bankName: acc.bankName,
        accountNickname: acc.accountNickname,
        accountType: acc.accountType,
        lastFourDigits: acc.lastFourDigits,
        currentBalancePaise: bal.currentBalancePaise.toString(),
        currentBalanceFormatted: formatINR(bal.currentBalancePaise),
      };
    })
  );

  // 2. Fetch Assets (Gold, Property, Vehicles, etc.)
  const assets = await prisma.asset.findMany({
    where: { userId },
  });
  const totalAssetsOtherPaise = assets.reduce(
    (acc, item) => acc + item.currentValuationPaise,
    0n
  );

  // 3. Fetch Investments (Stocks, Mutual funds, ETFs)
  const investments = await prisma.investment.findMany({
    where: { userId },
  });
  const totalInvestmentsPaise = investments.reduce(
    (acc, item) => acc + item.currentValuationPaise,
    0n
  );

  // 4. Fetch Fixed Deposits
  const fixedDeposits = await prisma.fixedDeposit.findMany({
    where: { userId, status: 'ACTIVE' },
  });
  const totalFdPrincipalPaise = fixedDeposits.reduce(
    (acc, item) => acc + item.principalPaise,
    0n
  );

  // 5. Fetch Liabilities (Loans)
  const liabilities = await prisma.liability.findMany({
    where: { userId },
  });
  const totalLoansPaise = liabilities.reduce(
    (acc, item) => acc + item.currentOutstandingPaise,
    0n
  );

  // Total Assets = Bank accounts + Cash + Investments + FDs + Physical Assets
  const totalLiquidAssetsPaise = totalBankBalancePaise + totalCashBalancePaise;
  const totalAssetsPaise =
    totalLiquidAssetsPaise + totalInvestmentsPaise + totalFdPrincipalPaise + totalAssetsOtherPaise;

  // Total Liabilities = Loans + Credit card balances
  const totalLiabilitiesPaise = totalLoansPaise + totalCreditCardLiabilityPaise;

  // Net Worth = Total Assets - Total Liabilities
  const netWorthPaise = totalAssetsPaise - totalLiabilitiesPaise;

  // 6. Current Month Cashflow (Income & Expenses)
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  const monthlyTransactions = await prisma.financialTransaction.findMany({
    where: {
      userId,
      transactionDate: {
        gte: startOfMonth,
        lte: endOfMonth,
      },
    },
    select: {
      type: true,
      direction: true,
      amountPaise: true,
    },
  });

  let monthlyIncomePaise = 0n;
  let monthlyExpensePaise = 0n;

  for (const tx of monthlyTransactions) {
    if (tx.type === TransactionType.INCOME) {
      monthlyIncomePaise += tx.amountPaise;
    } else if (tx.type === TransactionType.EXPENSE) {
      monthlyExpensePaise += tx.amountPaise;
    }
  }

  // Monthly Savings = Income - Expenses
  const monthlySavingsPaise = monthlyIncomePaise - monthlyExpensePaise;
  const savingsRatePercentage =
    monthlyIncomePaise > 0n
      ? Number((monthlySavingsPaise * 10000n) / monthlyIncomePaise) / 100
      : 0;

  // 7. Recent Transactions
  const recentTransactions = await prisma.financialTransaction.findMany({
    where: { userId },
    take: 10,
    orderBy: { transactionDate: 'desc' },
    include: {
      account: {
        select: {
          accountNickname: true,
          bankName: true,
        },
      },
      category: {
        select: {
          name: true,
          icon: true,
        },
      },
    },
  });

  const formattedRecent = recentTransactions.map((tx) => ({
    id: tx.id,
    description: tx.description,
    merchant: tx.merchant,
    amountPaise: tx.amountPaise.toString(),
    amountFormatted: formatINR(tx.amountPaise),
    direction: tx.direction,
    type: tx.type,
    transactionDate: tx.transactionDate.toISOString(),
    accountNickname: tx.account.accountNickname,
    bankName: tx.account.bankName,
    categoryName: tx.category?.name || 'Uncategorized',
    status: tx.status,
  }));

  return {
    netWorth: {
      paise: netWorthPaise.toString(),
      formatted: formatINR(netWorthPaise),
    },
    totalAssets: {
      paise: totalAssetsPaise.toString(),
      formatted: formatINR(totalAssetsPaise),
      breakdown: {
        bankBalance: formatINR(totalBankBalancePaise),
        cashBalance: formatINR(totalCashBalancePaise),
        investments: formatINR(totalInvestmentsPaise),
        fixedDeposits: formatINR(totalFdPrincipalPaise),
        otherAssets: formatINR(totalAssetsOtherPaise),
      },
    },
    totalLiabilities: {
      paise: totalLiabilitiesPaise.toString(),
      formatted: formatINR(totalLiabilitiesPaise),
      breakdown: {
        loans: formatINR(totalLoansPaise),
        creditCards: formatINR(totalCreditCardLiabilityPaise),
      },
    },
    cashFlow: {
      monthName: now.toLocaleString('default', { month: 'long', year: 'numeric' }),
      incomePaise: monthlyIncomePaise.toString(),
      incomeFormatted: formatINR(monthlyIncomePaise),
      expensePaise: monthlyExpensePaise.toString(),
      expenseFormatted: formatINR(monthlyExpensePaise),
      savingsPaise: monthlySavingsPaise.toString(),
      savingsFormatted: formatINR(monthlySavingsPaise),
      savingsRatePercentage: Math.max(0, savingsRatePercentage),
    },
    accounts: accountsSummary,
    recentTransactions: formattedRecent,
  };
}
