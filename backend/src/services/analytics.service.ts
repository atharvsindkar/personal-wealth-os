import { prisma } from '../config/prisma.js';
import { TransactionDirection, TransactionType, AccountStatus, FDStatus } from '@prisma/client';
import { formatINR } from '../utils/money.js';
import * as XLSX from 'xlsx';
import { calculateMaturityAndAccruedFD } from './wealth.service.js';

export interface MonthlyCashFlowItem {
  monthLabel: string;
  year: number;
  monthIndex: number;
  incomePaise: string;
  incomeFormatted: string;
  expensePaise: string;
  expenseFormatted: string;
  savingsPaise: string;
  savingsFormatted: string;
  savingsRatePercentage: number;
}

export interface NetWorthTrendItem {
  monthLabel: string;
  date: string;
  netWorthPaise: string;
  netWorthFormatted: string;
  grossAssetsPaise: string;
  grossAssetsFormatted: string;
  liabilitiesPaise: string;
  liabilitiesFormatted: string;
}

export interface CategoryBreakdownItem {
  categoryId: string | null;
  categoryName: string;
  icon?: string | null;
  color?: string | null;
  totalPaise: string;
  totalFormatted: string;
  percentage: number;
  transactionCount: number;
}

export interface PaymentMethodBreakdownItem {
  paymentMethod: string;
  totalDebitPaise: string;
  totalDebitFormatted: string;
  totalCreditPaise: string;
  totalCreditFormatted: string;
  transactionCount: number;
}

export async function getCashFlowTrend(userId: string, monthsCount = 6): Promise<MonthlyCashFlowItem[]> {
  const result: MonthlyCashFlowItem[] = [];
  const now = new Date();

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth();
    const monthLabel = d.toLocaleString('en-IN', { month: 'short', year: 'numeric' });

    const startOfMonth = new Date(year, month, 1);
    const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const txs = await prisma.financialTransaction.findMany({
      where: {
        userId,
        transactionDate: { gte: startOfMonth, lte: endOfMonth },
        isReversal: false,
      },
      select: {
        direction: true,
        type: true,
        amountPaise: true,
      },
    });

    let incomePaise = 0n;
    let expensePaise = 0n;

    for (const t of txs) {
      if (t.type === TransactionType.INTERNAL_TRANSFER || t.type === TransactionType.ADJUSTMENT) continue; // Invariant: internal transfers & adjustments do not affect income/expense

      if (t.direction === TransactionDirection.CREDIT) {
        if (t.type === TransactionType.REFUND) {
          // Refunds offset expenses
          expensePaise = expensePaise > t.amountPaise ? expensePaise - t.amountPaise : 0n;
        } else {
          incomePaise += t.amountPaise;
        }
      } else if (t.direction === TransactionDirection.DEBIT) {
        expensePaise += t.amountPaise;
      }
    }

    const savingsPaise = incomePaise - expensePaise;
    let savingsRatePercentage = 0;
    if (incomePaise > 0n) {
      savingsRatePercentage = Math.round((Number(savingsPaise) / Number(incomePaise)) * 100);
    }

    result.push({
      monthLabel,
      year,
      monthIndex: month + 1,
      incomePaise: incomePaise.toString(),
      incomeFormatted: formatINR(incomePaise),
      expensePaise: expensePaise.toString(),
      expenseFormatted: formatINR(expensePaise),
      savingsPaise: savingsPaise.toString(),
      savingsFormatted: formatINR(savingsPaise),
      savingsRatePercentage,
    });
  }

  return result;
}

export async function getNetWorthTrend(userId: string, monthsCount = 6): Promise<NetWorthTrendItem[]> {
  const result: NetWorthTrendItem[] = [];
  const now = new Date();

  // Fetch all accounts, assets, investments, fds, and liabilities once
  const [bankAccounts, assets, investments, fds, liabilities] = await Promise.all([
    prisma.bankAccount.findMany({ where: { userId } }),
    prisma.asset.findMany({ where: { userId }, include: { valuations: true } }),
    prisma.investment.findMany({ where: { userId } }),
    prisma.fixedDeposit.findMany({ where: { userId } }),
    prisma.liability.findMany({ where: { userId } }),
  ]);

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const endOfMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
    const monthLabel = d.toLocaleString('en-IN', { month: 'short', year: 'numeric' });

    // 1. Bank balances up to this end of month (proper debit vs credit accounting)
    let bankTotalPaise = 0n;
    for (const acc of bankAccounts) {
      if (acc.createdAt > endOfMonth) continue;
      const grouped = await prisma.ledgerEntry.groupBy({
        by: ['direction'],
        where: {
          accountId: acc.id,
          entryDate: { lte: endOfMonth },
        },
        _sum: { amountPaise: true },
      });
      let debits = 0n;
      let credits = 0n;
      for (const g of grouped) {
        if (g.direction === TransactionDirection.DEBIT) debits += g._sum.amountPaise ?? 0n;
        else credits += g._sum.amountPaise ?? 0n;
      }
      if (acc.accountType === 'CREDIT_CARD') {
        bankTotalPaise -= acc.openingBalancePaise + credits - debits;
      } else {
        bankTotalPaise += acc.openingBalancePaise + debits - credits;
      }
    }

    // 2. Physical assets valuation as of end of month
    let assetsTotalPaise = 0n;
    for (const a of assets) {
      if (a.purchaseDate > endOfMonth) continue;
      // Find latest valuation on or before endOfMonth
      const relevantValuation = a.valuations
        .filter((v) => v.valuationDate <= endOfMonth)
        .sort((x, y) => y.valuationDate.getTime() - x.valuationDate.getTime())[0];

      assetsTotalPaise += relevantValuation ? relevantValuation.valuationPaise : a.currentValuationPaise;
    }

    // 3. Investments valuation
    let investmentsTotalPaise = 0n;
    for (const inv of investments) {
      if (inv.createdAt <= endOfMonth) {
        investmentsTotalPaise += inv.currentValuationPaise;
      }
    }

    // 4. Fixed Deposits
    let fdsTotalPaise = 0n;
    for (const fd of fds) {
      if (fd.startDate <= endOfMonth && (fd.status === FDStatus.ACTIVE || fd.maturityDate >= endOfMonth)) {
        const calc = calculateMaturityAndAccruedFD({
          principalPaise: fd.principalPaise,
          interestRate: Number(fd.interestRate),
          compoundingFrequency: fd.compoundingFrequency,
          startDate: fd.startDate,
          maturityDate: fd.maturityDate,
          nowDate: endOfMonth,
        });
        fdsTotalPaise += calc.accruedValuePaise;
      }
    }

    // 5. Liabilities
    let liabilitiesTotalPaise = 0n;
    for (const l of liabilities) {
      if (l.startDate <= endOfMonth) {
        liabilitiesTotalPaise += l.currentOutstandingPaise;
      }
    }

    const grossAssetsPaise = bankTotalPaise + assetsTotalPaise + investmentsTotalPaise + fdsTotalPaise;
    const netWorthPaise = grossAssetsPaise - liabilitiesTotalPaise;

    result.push({
      monthLabel,
      date: endOfMonth.toISOString(),
      netWorthPaise: netWorthPaise.toString(),
      netWorthFormatted: formatINR(netWorthPaise),
      grossAssetsPaise: grossAssetsPaise.toString(),
      grossAssetsFormatted: formatINR(grossAssetsPaise),
      liabilitiesPaise: liabilitiesTotalPaise.toString(),
      liabilitiesFormatted: formatINR(liabilitiesTotalPaise),
    });
  }

  return result;
}

export async function getCategorySpendBreakdown(
  userId: string,
  timeframe: '1M' | '3M' | '6M' | '1Y' | 'ALL' = '1M'
): Promise<{ categories: CategoryBreakdownItem[]; totalExpensePaise: string; totalExpenseFormatted: string }> {
  const startDate = getStartDateFromTimeframe(timeframe);

  const txs = await prisma.financialTransaction.findMany({
    where: {
      userId,
      direction: TransactionDirection.DEBIT,
      type: { notIn: [TransactionType.INTERNAL_TRANSFER, TransactionType.ADJUSTMENT] },
      isReversal: false,
      ...(startDate ? { transactionDate: { gte: startDate } } : {}),
    },
    include: { category: true },
  });

  const categoryMap = new Map<string, { name: string; icon: string | null; color: string | null; totalPaise: bigint; count: number }>();
  let grandTotalExpensePaise = 0n;

  for (const t of txs) {
    grandTotalExpensePaise += t.amountPaise;
    const catId = t.categoryId || 'UNCATEGORIZED';
    const catName = t.category?.name || 'Uncategorized';
    const icon = t.category?.icon || null;
    const color = t.category?.color || null;

    const existing = categoryMap.get(catId);
    if (existing) {
      existing.totalPaise += t.amountPaise;
      existing.count += 1;
    } else {
      categoryMap.set(catId, {
        name: catName,
        icon,
        color,
        totalPaise: t.amountPaise,
        count: 1,
      });
    }
  }

  const grandTotalNum = Number(grandTotalExpensePaise);
  const categories: CategoryBreakdownItem[] = Array.from(categoryMap.entries())
    .map(([catId, data]) => ({
      categoryId: catId === 'UNCATEGORIZED' ? null : catId,
      categoryName: data.name,
      icon: data.icon,
      color: data.color,
      totalPaise: data.totalPaise.toString(),
      totalFormatted: formatINR(data.totalPaise),
      percentage: grandTotalNum > 0 ? Math.round((Number(data.totalPaise) / grandTotalNum) * 10000) / 100 : 0,
      transactionCount: data.count,
    }))
    .sort((a, b) => Number(b.totalPaise) - Number(a.totalPaise));

  return {
    categories,
    totalExpensePaise: grandTotalExpensePaise.toString(),
    totalExpenseFormatted: formatINR(grandTotalExpensePaise),
  };
}

export async function getPaymentMethodBreakdown(
  userId: string,
  timeframe: '1M' | '3M' | '6M' | '1Y' | 'ALL' = '1M'
): Promise<PaymentMethodBreakdownItem[]> {
  const startDate = getStartDateFromTimeframe(timeframe);

  const txs = await prisma.financialTransaction.findMany({
    where: {
      userId,
      isReversal: false,
      ...(startDate ? { transactionDate: { gte: startDate } } : {}),
    },
    select: {
      paymentMethod: true,
      direction: true,
      amountPaise: true,
    },
  });

  const methodMap = new Map<string, { debitPaise: bigint; creditPaise: bigint; count: number }>();

  for (const t of txs) {
    const key = t.paymentMethod;
    const existing = methodMap.get(key) || { debitPaise: 0n, creditPaise: 0n, count: 0 };
    if (t.direction === TransactionDirection.DEBIT) {
      existing.debitPaise += t.amountPaise;
    } else {
      existing.creditPaise += t.amountPaise;
    }
    existing.count += 1;
    methodMap.set(key, existing);
  }

  return Array.from(methodMap.entries()).map(([method, val]) => ({
    paymentMethod: method,
    totalDebitPaise: val.debitPaise.toString(),
    totalDebitFormatted: formatINR(val.debitPaise),
    totalCreditPaise: val.creditPaise.toString(),
    totalCreditFormatted: formatINR(val.creditPaise),
    transactionCount: val.count,
  }));
}

export async function generateTransactionsExportBuffer(
  userId: string,
  format: 'csv' | 'xlsx' = 'csv'
): Promise<{ buffer: Buffer; fileName: string; mimeType: string }> {
  const txs = await prisma.financialTransaction.findMany({
    where: { userId },
    include: { account: true, category: true },
    orderBy: { transactionDate: 'desc' },
  });

  const rows = txs.map((t) => ({
    'Transaction ID': t.id,
    'Date': t.transactionDate.toISOString().split('T')[0],
    'Time (UTC)': t.transactionDate.toISOString().split('T')[1].substring(0, 8),
    'Account Nickname': t.account.accountNickname,
    'Bank': t.account.bankName,
    'Type': t.type,
    'Direction': t.direction,
    'Amount (INR)': Number(t.amountPaise) / 100,
    'Category': t.category?.name || 'Uncategorized',
    'Description': t.description,
    'Merchant': t.merchant || '',
    'Payment Method': t.paymentMethod,
    'Reference Number': t.referenceNumber || '',
    'Status': t.status,
    'Is Reversal': t.isReversal ? 'YES' : 'NO',
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Transactions');

  const timestamp = new Date().toISOString().split('T')[0];
  if (format === 'xlsx') {
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    return {
      buffer,
      fileName: `WealthOS_Transactions_${timestamp}.xlsx`,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  } else {
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'csv' });
    return {
      buffer,
      fileName: `WealthOS_Transactions_${timestamp}.csv`,
      mimeType: 'text/csv',
    };
  }
}

export async function generateWealthSnapshotExportBuffer(
  userId: string,
  format: 'csv' | 'xlsx' = 'xlsx'
): Promise<{ buffer: Buffer; fileName: string; mimeType: string }> {
  const [accounts, assets, investments, fds, liabilities] = await Promise.all([
    prisma.bankAccount.findMany({ where: { userId } }),
    prisma.asset.findMany({ where: { userId } }),
    prisma.investment.findMany({ where: { userId } }),
    prisma.fixedDeposit.findMany({ where: { userId } }),
    prisma.liability.findMany({ where: { userId } }),
  ]);

  const wb = XLSX.utils.book_new();

  // Sheet 1: Bank Accounts
  const accountRows = accounts.map((a) => ({
    'Bank': a.bankName,
    'Account Nickname': a.accountNickname,
    'Type': a.accountType,
    'Last 4 Digits': a.lastFourDigits || '',
    'Opening Balance (INR)': Number(a.openingBalancePaise) / 100,
    'Status': a.status,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(accountRows), 'Bank Accounts');

  // Sheet 2: Gold & Tangibles
  const assetRows = assets.map((a) => ({
    'Name': a.name,
    'Type': a.type,
    'Purchase Date': a.purchaseDate.toISOString().split('T')[0],
    'Purchase Price (INR)': Number(a.purchasePricePaise) / 100,
    'Current Value (INR)': Number(a.currentValuationPaise) / 100,
    'Weight (Grams)': a.goldWeightGrams ? Number(a.goldWeightGrams) : '',
    'Purity (Karat)': a.goldPurityKarat || '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(assetRows), 'Gold & Assets');

  // Sheet 3: Fixed Deposits
  const fdRows = fds.map((f) => ({
    'Bank': f.bankName,
    'FD Number': f.fdNumber || '',
    'Principal (INR)': Number(f.principalPaise) / 100,
    'Interest Rate (%)': Number(f.interestRate),
    'Compounding': f.compoundingFrequency,
    'Start Date': f.startDate.toISOString().split('T')[0],
    'Maturity Date': f.maturityDate.toISOString().split('T')[0],
    'Maturity Amount (INR)': Number(f.maturityAmountPaise) / 100,
    'Status': f.status,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(fdRows), 'Fixed Deposits');

  // Sheet 4: Investments
  const invRows = investments.map((i) => ({
    'Instrument': i.name,
    'Symbol': i.symbol || '',
    'Type': i.type,
    'Units': Number(i.units),
    'Avg Buy Price (INR)': Number(i.averageBuyPricePaise) / 100,
    'Total Invested (INR)': Number(i.totalInvestedPaise) / 100,
    'Current Value (INR)': Number(i.currentValuationPaise) / 100,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(invRows), 'Investments');

  // Sheet 5: Liabilities
  const liabilityRows = liabilities.map((l) => ({
    'Lender': l.lender,
    'Type': l.type,
    'Original Principal (INR)': Number(l.originalPrincipalPaise) / 100,
    'Outstanding Debt (INR)': Number(l.currentOutstandingPaise) / 100,
    'Interest Rate (%)': Number(l.interestRate),
    'Monthly EMI (INR)': l.emiPaise ? Number(l.emiPaise) / 100 : '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(liabilityRows), 'Liabilities');

  const timestamp = new Date().toISOString().split('T')[0];
  if (format === 'xlsx') {
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    return {
      buffer,
      fileName: `WealthOS_Portfolio_Snapshot_${timestamp}.xlsx`,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  } else {
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'csv' });
    return {
      buffer,
      fileName: `WealthOS_Portfolio_Snapshot_${timestamp}.csv`,
      mimeType: 'text/csv',
    };
  }
}

function getStartDateFromTimeframe(timeframe: '1M' | '3M' | '6M' | '1Y' | 'ALL'): Date | null {
  const now = new Date();
  if (timeframe === '1M') {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (timeframe === '3M') {
    return new Date(now.getFullYear(), now.getMonth() - 2, 1);
  } else if (timeframe === '6M') {
    return new Date(now.getFullYear(), now.getMonth() - 5, 1);
  } else if (timeframe === '1Y') {
    // Current Indian financial year start: April 1st of current or previous calendar year
    const currentYear = now.getFullYear();
    const fyYear = now.getMonth() >= 3 ? currentYear : currentYear - 1;
    return new Date(fyYear, 3, 1);
  }
  return null;
}
