import { prisma } from '../config/prisma.js';
import { TransactionDirection, TransactionType, FDStatus } from '@prisma/client';
import { formatINR } from '../utils/money.js';
import { calculateAccountBalance } from './ledger.service.js';

export type InsightSeverity = 'CRITICAL' | 'WARNING' | 'TIP' | 'POSITIVE';

export interface FinancialInsight {
  id: string;
  severity: InsightSeverity;
  category: 'SAVINGS' | 'EMERGENCY_FUND' | 'SPENDING_SPIKE' | 'DEBT' | 'SUBSCRIPTION' | 'INVESTMENT';
  title: string;
  description: string;
  actionableRecommendation?: string;
  impactPaise?: string;
  impactFormatted?: string;
}

export interface FinancialHealthReport {
  healthScore: number; // 0 to 100
  scoreBand: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'NEEDS_ATTENTION';
  runwayMonths: number;
  savingsRatePercentage: number;
  debtToAssetPercentage: number;
  totalRecurringPaise: string;
  totalRecurringFormatted: string;
  insights: FinancialInsight[];
}

export async function generateFinancialInsights(userId: string): Promise<FinancialHealthReport> {
  const insights: FinancialInsight[] = [];
  const now = new Date();

  // 1. Current Month and Historical 3-Month Windows
  const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);

  const [
    currentMonthTxs,
    historicalTxs,
    bankAccounts,
    assets,
    investments,
    fds,
    liabilities,
  ] = await Promise.all([
    prisma.financialTransaction.findMany({
      where: {
        userId,
        transactionDate: { gte: startOfCurrentMonth, lte: endOfCurrentMonth },
        isReversal: false,
      },
      include: { category: true },
    }),
    prisma.financialTransaction.findMany({
      where: {
        userId,
        transactionDate: { gte: threeMonthsAgo, lt: startOfCurrentMonth },
        isReversal: false,
      },
      include: { category: true },
    }),
    prisma.bankAccount.findMany({ where: { userId, status: 'ACTIVE' } }),
    prisma.asset.findMany({ where: { userId } }),
    prisma.investment.findMany({ where: { userId } }),
    prisma.fixedDeposit.findMany({ where: { userId, status: FDStatus.ACTIVE } }),
    prisma.liability.findMany({ where: { userId } }),
  ]);

  // --------------------------------------------------------------------------
  // RULE 1: Current Month Cash Flow & Savings Rate
  // --------------------------------------------------------------------------
  let currentMonthIncomePaise = 0n;
  let currentMonthExpensePaise = 0n;
  const currentCategoryMap = new Map<string, { name: string; paise: bigint }>();

  for (const t of currentMonthTxs) {
    if (t.type === TransactionType.INTERNAL_TRANSFER || t.type === TransactionType.ADJUSTMENT) continue;

    if (t.direction === TransactionDirection.CREDIT) {
      if (t.type === TransactionType.REFUND) {
        currentMonthExpensePaise =
          currentMonthExpensePaise > t.amountPaise ? currentMonthExpensePaise - t.amountPaise : 0n;
      } else {
        currentMonthIncomePaise += t.amountPaise;
      }
    } else if (t.direction === TransactionDirection.DEBIT) {
      currentMonthExpensePaise += t.amountPaise;
      const catName = t.category?.name || 'Uncategorized';
      const existing = currentCategoryMap.get(catName) || { name: catName, paise: 0n };
      existing.paise += t.amountPaise;
      currentCategoryMap.set(catName, existing);
    }
  }

  const currentSavingsPaise = currentMonthIncomePaise - currentMonthExpensePaise;
  let savingsRatePercentage = 0;
  if (currentMonthIncomePaise > 0n) {
    savingsRatePercentage = Math.round(
      (Number(currentSavingsPaise) / Number(currentMonthIncomePaise)) * 100
    );
  }

  if (currentMonthIncomePaise > 0n) {
    if (savingsRatePercentage >= 40) {
      insights.push({
        id: 'savings-rate-elite',
        severity: 'POSITIVE',
        category: 'SAVINGS',
        title: `Outstanding Savings Rate: ${savingsRatePercentage}%`,
        description: `You have saved ${formatINR(currentSavingsPaise)} this month. You are building wealth significantly faster than the average benchmark.`,
        actionableRecommendation: 'Consider deploying surplus savings into SIP investments or fixed deposits to avoid cash drag.',
      });
    } else if (savingsRatePercentage < 20 && savingsRatePercentage >= 0) {
      insights.push({
        id: 'savings-rate-low',
        severity: 'WARNING',
        category: 'SAVINGS',
        title: `Low Monthly Savings Rate (${savingsRatePercentage}%)`,
        description: `Living expenditures (${formatINR(currentMonthExpensePaise)}) are consuming ${100 - savingsRatePercentage}% of your total earnings this month.`,
        actionableRecommendation: 'Aim for a minimum 20-30% savings threshold. Review discretionary dining, entertainment, and shopping expenses.',
      });
    } else if (savingsRatePercentage < 0) {
      insights.push({
        id: 'savings-rate-deficit',
        severity: 'CRITICAL',
        category: 'SAVINGS',
        title: 'Monthly Cash Flow Deficit',
        description: `Your spending exceeds your income by ${formatINR(-currentSavingsPaise)} this month.`,
        actionableRecommendation: 'Freeze non-essential credit card and UPI spending to prevent liquid balance erosion.',
      });
    }
  }

  // --------------------------------------------------------------------------
  // RULE 2: Spending Spikes vs 3-Month Category Baseline
  // --------------------------------------------------------------------------
  const historicalCategoryMap = new Map<string, { totalPaise: bigint; count: number }>();
  for (const t of historicalTxs) {
    if (t.direction === TransactionDirection.DEBIT && t.type !== TransactionType.INTERNAL_TRANSFER) {
      const catName = t.category?.name || 'Uncategorized';
      const existing = historicalCategoryMap.get(catName) || { totalPaise: 0n, count: 0 };
      existing.totalPaise += t.amountPaise;
      existing.count += 1;
      historicalCategoryMap.set(catName, existing);
    }
  }

  for (const [catName, currentData] of currentCategoryMap.entries()) {
    const hist = historicalCategoryMap.get(catName);
    if (hist && hist.totalPaise > 0n) {
      // 3-month monthly average
      const avgMonthlyPaise = hist.totalPaise / 3n;
      // If current spend > 1.6x baseline and > ₹2,000 (200000 paise)
      if (avgMonthlyPaise > 0n && currentData.paise > 200000n && currentData.paise > (avgMonthlyPaise * 16n) / 10n) {
        const excessPaise = currentData.paise - avgMonthlyPaise;
        insights.push({
          id: `spike-${catName.toLowerCase().replace(/\s+/g, '-')}`,
          severity: 'WARNING',
          category: 'SPENDING_SPIKE',
          title: `Spending Surge in "${catName}"`,
          description: `You have spent ${formatINR(currentData.paise)} on ${catName} this month, which is ${Math.round(Number((currentData.paise * 100n) / avgMonthlyPaise))}% of your typical monthly average (${formatINR(avgMonthlyPaise)}).`,
          impactPaise: excessPaise.toString(),
          impactFormatted: formatINR(excessPaise),
          actionableRecommendation: `Inspect recent transactions in ${catName} for unexpected spikes or one-off purchases.`,
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // RULE 3: Emergency Fund Runway
  // --------------------------------------------------------------------------
  let liquidCashPaise = 0n;
  for (const acc of bankAccounts) {
    if (acc.accountType === 'CREDIT_CARD') continue;
    const bal = await calculateAccountBalance(acc.id);
    liquidCashPaise += bal.currentBalancePaise;
  }

  // Average monthly expense over last 3 months
  let histTotalExpensePaise = 0n;
  for (const t of historicalTxs) {
    if (t.direction === TransactionDirection.DEBIT && t.type !== TransactionType.INTERNAL_TRANSFER) {
      histTotalExpensePaise += t.amountPaise;
    }
  }
  const avgMonthlyExpensesPaise =
    histTotalExpensePaise > 0n ? histTotalExpensePaise / 3n : currentMonthExpensePaise;

  let runwayMonths = 0;
  if (avgMonthlyExpensesPaise > 0n) {
    runwayMonths = Number((liquidCashPaise * 10n) / avgMonthlyExpensesPaise) / 10;
  }

  if (runwayMonths < 3 && avgMonthlyExpensesPaise > 0n) {
    const targetFundPaise = avgMonthlyExpensesPaise * 3n;
    const shortfallPaise = targetFundPaise > liquidCashPaise ? targetFundPaise - liquidCashPaise : 0n;

    insights.push({
      id: 'emergency-fund-shortfall',
      severity: 'WARNING',
      category: 'EMERGENCY_FUND',
      title: `Emergency Runway: Only ${runwayMonths} Months`,
      description: `Your liquid bank reserves (${formatINR(liquidCashPaise)}) cover less than 3 months of typical living expenses (${formatINR(avgMonthlyExpensesPaise)}/mo).`,
      impactPaise: shortfallPaise.toString(),
      impactFormatted: formatINR(shortfallPaise),
      actionableRecommendation: `Build an emergency buffer of at least 3 to 6 months (${formatINR(targetFundPaise)}) in high-liquidity savings or sweep FDs before taking aggressive market risk.`,
    });
  } else if (runwayMonths >= 6) {
    insights.push({
      id: 'emergency-fund-solid',
      severity: 'POSITIVE',
      category: 'EMERGENCY_FUND',
      title: `Robust Emergency Runway: ${runwayMonths} Months`,
      description: `Your liquid reserves of ${formatINR(liquidCashPaise)} provide comprehensive financial safety against sudden emergencies or market drawdowns.`,
    });
  }

  // --------------------------------------------------------------------------
  // RULE 4: Debt-to-Asset Leverage Ratio
  // --------------------------------------------------------------------------
  const grossInvestmentsPaise = investments.reduce((s, i) => s + i.currentValuationPaise, 0n);
  const grossAssetsPaise = assets.reduce((s, a) => s + a.currentValuationPaise, 0n);
  const grossFDsPaise = fds.reduce((s, f) => s + f.principalPaise, 0n);
  const totalAssetsPaise =
    liquidCashPaise + grossInvestmentsPaise + grossAssetsPaise + grossFDsPaise;

  const totalDebtPaise = liabilities.reduce((s, l) => s + l.currentOutstandingPaise, 0n);

  let debtToAssetPercentage = 0;
  if (totalAssetsPaise > 0n) {
    debtToAssetPercentage = Math.round((Number(totalDebtPaise) / Number(totalAssetsPaise)) * 100);
  }

  if (totalDebtPaise === 0n) {
    insights.push({
      id: 'debt-free-status',
      severity: 'POSITIVE',
      category: 'DEBT',
      title: 'Completely Debt-Free',
      description: 'You carry zero outstanding loans, EMIs, or credit liabilities. 100% of your earnings contribute directly to your personal net worth.',
    });
  } else if (debtToAssetPercentage > 40) {
    insights.push({
      id: 'debt-high-leverage',
      severity: 'CRITICAL',
      category: 'DEBT',
      title: `Elevated Debt Exposure (${debtToAssetPercentage}%)`,
      description: `Outstanding liabilities of ${formatINR(totalDebtPaise)} represent over 40% of your total asset base (${formatINR(totalAssetsPaise)}).`,
      actionableRecommendation: 'Focus on accelerating principal prepayment on high-interest personal loans or credit card balances.',
    });
  }

  // --------------------------------------------------------------------------
  // RULE 5: Recurring Subscriptions & Monthly Commitments
  // --------------------------------------------------------------------------
  // Find recurring amounts by looking for merchants with repeated charges in consecutive periods
  const recurringKeywords = ['netflix', 'spotify', 'amazon prime', 'hotstar', 'youtube', 'gym', 'apple.com', 'google cloud'];
  let totalRecurringPaise = 0n;

  for (const t of currentMonthTxs) {
    if (t.direction === TransactionDirection.DEBIT) {
      const desc = (t.description + ' ' + (t.merchant || '')).toLowerCase();
      if (recurringKeywords.some((kw) => desc.includes(kw))) {
        totalRecurringPaise += t.amountPaise;
      }
    }
  }

  if (totalRecurringPaise > 0n) {
    const annualizedPaise = totalRecurringPaise * 12n;
    insights.push({
      id: 'recurring-subscriptions-detected',
      severity: 'TIP',
      category: 'SUBSCRIPTION',
      title: `Recurring Subscriptions: ${formatINR(totalRecurringPaise)} / mo`,
      description: `Identified streaming, cloud, and subscription charges amounting to ${formatINR(annualizedPaise)} annually.`,
      actionableRecommendation: 'Audit recurring subscriptions periodically to cancel unutilized memberships.',
    });
  }

  // --------------------------------------------------------------------------
  // Calculate Holistic Financial Health Score (0 to 100)
  // --------------------------------------------------------------------------
  let healthScore = 50; // base

  // Savings rate points: -20 to +25
  if (savingsRatePercentage >= 40) healthScore += 25;
  else if (savingsRatePercentage >= 25) healthScore += 18;
  else if (savingsRatePercentage >= 15) healthScore += 10;
  else if (savingsRatePercentage < 0) healthScore -= 15;

  // Emergency runway points: 0 to +25
  if (runwayMonths >= 6) healthScore += 25;
  else if (runwayMonths >= 3) healthScore += 18;
  else if (runwayMonths >= 1) healthScore += 8;

  // Debt points: -20 to +25
  if (totalDebtPaise === 0n) healthScore += 25;
  else if (debtToAssetPercentage <= 20) healthScore += 15;
  else if (debtToAssetPercentage <= 40) healthScore += 5;
  else healthScore -= 15;

  // Investment diversification: +0 to +15
  if (grossInvestmentsPaise > 0n && grossFDsPaise > 0n) healthScore += 15;
  else if (grossInvestmentsPaise > 0n || grossFDsPaise > 0n) healthScore += 8;

  healthScore = Math.max(10, Math.min(100, healthScore));

  let scoreBand: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'NEEDS_ATTENTION' = 'GOOD';
  if (healthScore >= 80) scoreBand = 'EXCELLENT';
  else if (healthScore >= 65) scoreBand = 'GOOD';
  else if (healthScore >= 45) scoreBand = 'FAIR';
  else scoreBand = 'NEEDS_ATTENTION';

  return {
    healthScore,
    scoreBand,
    runwayMonths,
    savingsRatePercentage,
    debtToAssetPercentage,
    totalRecurringPaise: totalRecurringPaise.toString(),
    totalRecurringFormatted: formatINR(totalRecurringPaise),
    insights,
  };
}
