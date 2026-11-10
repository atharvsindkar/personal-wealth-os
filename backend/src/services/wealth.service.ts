import { prisma } from '../config/prisma.js';
import {
  AssetType,
  InvestmentType,
  CompoundingFrequency,
  FDStatus,
  LiabilityType,
} from '@prisma/client';
import { formatINR } from '../utils/money.js';
import { logAudit } from './audit.service.js';
import { calculateAccountBalance } from './ledger.service.js';

// ============================================================================
// 1. ASSETS & GOLD SERVICE
// ============================================================================

export interface CreateAssetInput {
  userId: string;
  name: string;
  type: AssetType;
  purchaseDate: string;
  purchasePricePaise: bigint;
  currentValuationPaise?: bigint;
  goldWeightGrams?: number | string | null;
  goldPurityKarat?: number | null;
  notes?: string | null;
  ipAddress?: string;
  userAgent?: string;
}

export async function createAsset(input: CreateAssetInput) {
  const currentVal = input.currentValuationPaise ?? input.purchasePricePaise;

  const asset = await prisma.asset.create({
    data: {
      userId: input.userId,
      name: input.name,
      type: input.type,
      purchaseDate: new Date(input.purchaseDate),
      purchasePricePaise: input.purchasePricePaise,
      currentValuationPaise: currentVal,
      goldWeightGrams: input.goldWeightGrams ? String(input.goldWeightGrams) : null,
      goldPurityKarat: input.goldPurityKarat ?? null,
      notes: input.notes,
      valuations: {
        create: {
          valuationPaise: currentVal,
          valuationDate: new Date(),
          notes: 'Initial valuation on purchase',
        },
      },
    },
    include: { valuations: true },
  });

  await logAudit({
    userId: input.userId,
    action: 'CREATE_ASSET',
    entityType: 'Asset',
    entityId: asset.id,
    newValues: { name: asset.name, type: asset.type, pricePaise: asset.purchasePricePaise.toString() },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return formatAssetResponse(asset);
}

export async function updateAssetValuation(params: {
  userId: string;
  assetId: string;
  newValuationPaise: bigint;
  notes?: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const asset = await prisma.asset.findFirst({
    where: { id: params.assetId, userId: params.userId },
  });

  if (!asset) throw new Error('Asset not found');

  const updated = await prisma.$transaction(async (tx) => {
    await tx.assetValuation.create({
      data: {
        assetId: asset.id,
        valuationPaise: params.newValuationPaise,
        notes: params.notes || 'Updated valuation',
      },
    });

    return tx.asset.update({
      where: { id: asset.id },
      data: { currentValuationPaise: params.newValuationPaise },
      include: { valuations: { orderBy: { valuationDate: 'desc' } } },
    });
  });

  await logAudit({
    userId: params.userId,
    action: 'UPDATE_ASSET_VALUATION',
    entityType: 'Asset',
    entityId: asset.id,
    newValues: { newValuationPaise: params.newValuationPaise.toString() },
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return formatAssetResponse(updated);
}

export async function listAssets(userId: string, type?: AssetType) {
  const assets = await prisma.asset.findMany({
    where: { userId, ...(type ? { type } : {}) },
    include: { valuations: { orderBy: { valuationDate: 'desc' } } },
    orderBy: { purchaseDate: 'desc' },
  });

  return assets.map(formatAssetResponse);
}

export async function deleteAsset(userId: string, assetId: string) {
  const asset = await prisma.asset.findFirst({ where: { id: assetId, userId } });
  if (!asset) throw new Error('Asset not found');

  await prisma.asset.delete({ where: { id: assetId } });
  return { success: true, message: 'Asset deleted successfully' };
}

function formatAssetResponse(asset: any) {
  const purchasePrice = BigInt(asset.purchasePricePaise);
  const currentValuation = BigInt(asset.currentValuationPaise);
  const gainPaise = currentValuation - purchasePrice;
  const returnPercentage =
    purchasePrice > 0n
      ? Number((gainPaise * 10000n) / purchasePrice) / 100
      : 0;

  let pricePerGramPaise: bigint | null = null;
  if (asset.goldWeightGrams && Number(asset.goldWeightGrams) > 0) {
    pricePerGramPaise = BigInt(
      Math.round(Number(asset.currentValuationPaise) / Number(asset.goldWeightGrams))
    );
  }

  return {
    id: asset.id,
    name: asset.name,
    type: asset.type,
    purchaseDate: asset.purchaseDate.toISOString(),
    purchasePricePaise: asset.purchasePricePaise.toString(),
    purchasePriceFormatted: formatINR(asset.purchasePricePaise),
    currentValuationPaise: asset.currentValuationPaise.toString(),
    currentValuationFormatted: formatINR(asset.currentValuationPaise),
    gainLossPaise: gainPaise.toString(),
    gainLossFormatted: formatINR(gainPaise),
    returnPercentage,
    goldWeightGrams: asset.goldWeightGrams ? Number(asset.goldWeightGrams) : null,
    goldPurityKarat: asset.goldPurityKarat,
    pricePerGramFormatted: pricePerGramPaise ? formatINR(pricePerGramPaise) : null,
    notes: asset.notes,
    valuationHistory: (asset.valuations || []).map((v: any) => ({
      id: v.id,
      valuationPaise: v.valuationPaise.toString(),
      valuationFormatted: formatINR(v.valuationPaise),
      valuationDate: v.valuationDate.toISOString(),
      notes: v.notes,
    })),
  };
}

// ============================================================================
// 2. FIXED DEPOSIT ENGINE
// ============================================================================

export interface CreateFDInput {
  userId: string;
  bankAccountId?: string | null;
  bankName: string;
  fdNumber?: string | null;
  principalPaise: bigint;
  interestRate: number; // e.g. 7.5 for 7.5%
  compoundingFrequency?: CompoundingFrequency;
  startDate: string;
  maturityDate: string;
  maturityAmountPaise?: bigint;
  notes?: string | null;
  ipAddress?: string;
  userAgent?: string;
}

export function calculateMaturityAndAccruedFD(params: {
  principalPaise: bigint;
  interestRate: number;
  compoundingFrequency: CompoundingFrequency;
  startDate: Date;
  maturityDate: Date;
  nowDate?: Date;
}) {
  const { principalPaise, interestRate, compoundingFrequency, startDate, maturityDate } = params;
  const now = params.nowDate || new Date();

  const totalDays = Math.max(1, (maturityDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const totalYears = totalDays / 365.25;

  let n = 4; // default QUARTERLY
  if (compoundingFrequency === CompoundingFrequency.MONTHLY) n = 12;
  else if (compoundingFrequency === CompoundingFrequency.HALF_YEARLY) n = 2;
  else if (compoundingFrequency === CompoundingFrequency.ANNUALLY) n = 1;
  else if (compoundingFrequency === CompoundingFrequency.AT_MATURITY) n = 1;

  const r = interestRate / 100;
  const principalNum = Number(principalPaise);

  // Standard compound interest: A = P * (1 + r/n)^(n*t)
  const maturityFactor = Math.pow(1 + r / n, n * totalYears);
  const calculatedMaturityPaise = BigInt(Math.round(principalNum * maturityFactor));

  // Elapsed time for accrued interest
  let elapsedDays = (now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
  elapsedDays = Math.max(0, Math.min(totalDays, elapsedDays));
  const elapsedYears = elapsedDays / 365.25;

  const accruedFactor = Math.pow(1 + r / n, n * elapsedYears);
  const accruedValuePaise = BigInt(Math.round(principalNum * accruedFactor));
  const accruedInterestPaise = accruedValuePaise - principalPaise;

  const progressPercentage = Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)));

  return {
    maturityAmountPaise: calculatedMaturityPaise,
    accruedInterestPaise,
    accruedValuePaise,
    totalTenureDays: Math.round(totalDays),
    elapsedDays: Math.round(elapsedDays),
    progressPercentage,
  };
}

export async function createFixedDeposit(input: CreateFDInput) {
  const start = new Date(input.startDate);
  const maturity = new Date(input.maturityDate);
  const freq = input.compoundingFrequency || CompoundingFrequency.QUARTERLY;

  const calc = calculateMaturityAndAccruedFD({
    principalPaise: input.principalPaise,
    interestRate: input.interestRate,
    compoundingFrequency: freq,
    startDate: start,
    maturityDate: maturity,
  });

  const finalMaturityPaise = input.maturityAmountPaise ?? calc.maturityAmountPaise;

  const fd = await prisma.fixedDeposit.create({
    data: {
      userId: input.userId,
      bankAccountId: input.bankAccountId || null,
      bankName: input.bankName,
      fdNumber: input.fdNumber || null,
      principalPaise: input.principalPaise,
      interestRate: input.interestRate,
      compoundingFrequency: freq,
      startDate: start,
      maturityDate: maturity,
      maturityAmountPaise: finalMaturityPaise,
      status: FDStatus.ACTIVE,
      notes: input.notes,
    },
    include: { bankAccount: true },
  });

  await logAudit({
    userId: input.userId,
    action: 'CREATE_FIXED_DEPOSIT',
    entityType: 'FixedDeposit',
    entityId: fd.id,
    newValues: { bankName: fd.bankName, principalPaise: fd.principalPaise.toString() },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return formatFDResponse(fd);
}

export async function listFixedDeposits(userId: string) {
  const fds = await prisma.fixedDeposit.findMany({
    where: { userId },
    include: { bankAccount: true },
    orderBy: { maturityDate: 'asc' },
  });

  return fds.map(formatFDResponse);
}

export async function updateFDStatus(userId: string, fdId: string, status: FDStatus) {
  const fd = await prisma.fixedDeposit.findFirst({ where: { id: fdId, userId } });
  if (!fd) throw new Error('Fixed deposit not found');

  const updated = await prisma.fixedDeposit.update({
    where: { id: fdId },
    data: { status },
    include: { bankAccount: true },
  });

  return formatFDResponse(updated);
}

export async function deleteFixedDeposit(userId: string, fdId: string) {
  const fd = await prisma.fixedDeposit.findFirst({ where: { id: fdId, userId } });
  if (!fd) throw new Error('Fixed deposit not found');

  await prisma.fixedDeposit.delete({ where: { id: fdId } });
  return { success: true, message: 'Fixed deposit deleted successfully' };
}

function formatFDResponse(fd: any) {
  const calc = calculateMaturityAndAccruedFD({
    principalPaise: fd.principalPaise,
    interestRate: Number(fd.interestRate),
    compoundingFrequency: fd.compoundingFrequency,
    startDate: fd.startDate,
    maturityDate: fd.maturityDate,
  });

  const totalGainPaise = fd.maturityAmountPaise - fd.principalPaise;

  return {
    id: fd.id,
    bankName: fd.bankName,
    fdNumber: fd.fdNumber,
    bankAccount: fd.bankAccount
      ? { id: fd.bankAccount.id, nickname: fd.bankAccount.accountNickname, bankName: fd.bankAccount.bankName }
      : null,
    principalPaise: fd.principalPaise.toString(),
    principalFormatted: formatINR(fd.principalPaise),
    interestRate: Number(fd.interestRate),
    compoundingFrequency: fd.compoundingFrequency,
    startDate: fd.startDate.toISOString(),
    maturityDate: fd.maturityDate.toISOString(),
    maturityAmountPaise: fd.maturityAmountPaise.toString(),
    maturityAmountFormatted: formatINR(fd.maturityAmountPaise),
    totalInterestPaise: totalGainPaise.toString(),
    totalInterestFormatted: formatINR(totalGainPaise),
    accruedInterestPaise: calc.accruedInterestPaise.toString(),
    accruedInterestFormatted: formatINR(calc.accruedInterestPaise),
    accruedValuePaise: calc.accruedValuePaise.toString(),
    accruedValueFormatted: formatINR(calc.accruedValuePaise),
    progressPercentage: calc.progressPercentage,
    elapsedDays: calc.elapsedDays,
    totalTenureDays: calc.totalTenureDays,
    status: fd.status,
    notes: fd.notes,
  };
}

// ============================================================================
// 3. INVESTMENTS SERVICE (Stocks, Mutual Funds, ETFs)
// ============================================================================

export interface CreateInvestmentInput {
  userId: string;
  name: string;
  symbol?: string | null;
  type: InvestmentType;
  units: number | string;
  averageBuyPricePaise: bigint;
  currentValuationPaise?: bigint;
  notes?: string | null;
  ipAddress?: string;
  userAgent?: string;
}

export async function createInvestment(input: CreateInvestmentInput) {
  const unitsNum = Number(input.units);
  const totalInvestedPaise = BigInt(Math.round(unitsNum * Number(input.averageBuyPricePaise)));
  const currentValuationPaise = input.currentValuationPaise ?? totalInvestedPaise;

  const inv = await prisma.investment.create({
    data: {
      userId: input.userId,
      name: input.name,
      symbol: input.symbol || null,
      type: input.type,
      units: String(input.units),
      averageBuyPricePaise: input.averageBuyPricePaise,
      totalInvestedPaise,
      currentValuationPaise,
      notes: input.notes,
      transactions: {
        create: {
          type: 'BUY',
          units: String(input.units),
          unitPricePaise: input.averageBuyPricePaise,
          totalAmountPaise: totalInvestedPaise,
          transactionDate: new Date(),
          notes: 'Initial holding entry',
        },
      },
    },
    include: { transactions: true },
  });

  await logAudit({
    userId: input.userId,
    action: 'CREATE_INVESTMENT',
    entityType: 'Investment',
    entityId: inv.id,
    newValues: { name: inv.name, type: inv.type, investedPaise: totalInvestedPaise.toString() },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return formatInvestmentResponse(inv);
}

export async function recordInvestmentTransaction(params: {
  userId: string;
  investmentId: string;
  type: 'BUY' | 'SELL' | 'DIVIDEND';
  units: number | string;
  unitPricePaise: bigint;
  notes?: string;
}) {
  const inv = await prisma.investment.findFirst({
    where: { id: params.investmentId, userId: params.userId },
  });

  if (!inv) throw new Error('Investment holding not found');

  const unitsDelta = Number(params.units);
  const currentUnits = Number(inv.units);
  const txAmountPaise = BigInt(Math.round(unitsDelta * Number(params.unitPricePaise)));

  let newUnits = currentUnits;
  let newTotalInvestedPaise = inv.totalInvestedPaise;
  let newAverageBuyPricePaise = inv.averageBuyPricePaise;

  if (params.type === 'BUY') {
    newUnits = currentUnits + unitsDelta;
    newTotalInvestedPaise = inv.totalInvestedPaise + txAmountPaise;
    newAverageBuyPricePaise = BigInt(Math.round(Number(newTotalInvestedPaise) / newUnits));
  } else if (params.type === 'SELL') {
    if (unitsDelta > currentUnits) {
      throw new Error(`Cannot sell ${unitsDelta} units: current holding has only ${currentUnits} units.`);
    }
    newUnits = currentUnits - unitsDelta;
    // Reduce invested amount proportionally
    newTotalInvestedPaise = BigInt(Math.round(newUnits * Number(inv.averageBuyPricePaise)));
  }

  // Recalculate current valuation based on latest transaction price
  const newCurrentValuationPaise = BigInt(Math.round(newUnits * Number(params.unitPricePaise)));

  const updated = await prisma.$transaction(async (tx) => {
    await tx.investmentTransaction.create({
      data: {
        investmentId: inv.id,
        type: params.type,
        units: String(params.units),
        unitPricePaise: params.unitPricePaise,
        totalAmountPaise: txAmountPaise,
        transactionDate: new Date(),
        notes: params.notes,
      },
    });

    return tx.investment.update({
      where: { id: inv.id },
      data: {
        units: String(newUnits),
        totalInvestedPaise: newTotalInvestedPaise,
        averageBuyPricePaise: newAverageBuyPricePaise,
        currentValuationPaise: newCurrentValuationPaise,
      },
      include: { transactions: { orderBy: { transactionDate: 'desc' } } },
    });
  });

  return formatInvestmentResponse(updated);
}

export async function updateInvestmentValuation(userId: string, investmentId: string, currentValuationPaise: bigint) {
  const inv = await prisma.investment.findFirst({ where: { id: investmentId, userId } });
  if (!inv) throw new Error('Investment not found');

  const updated = await prisma.investment.update({
    where: { id: investmentId },
    data: { currentValuationPaise },
    include: { transactions: { orderBy: { transactionDate: 'desc' } } },
  });

  return formatInvestmentResponse(updated);
}

export async function listInvestments(userId: string) {
  const items = await prisma.investment.findMany({
    where: { userId },
    include: { transactions: { orderBy: { transactionDate: 'desc' } } },
    orderBy: { currentValuationPaise: 'desc' },
  });

  return items.map(formatInvestmentResponse);
}

export async function deleteInvestment(userId: string, investmentId: string) {
  const inv = await prisma.investment.findFirst({ where: { id: investmentId, userId } });
  if (!inv) throw new Error('Investment not found');

  await prisma.investment.delete({ where: { id: investmentId } });
  return { success: true, message: 'Investment holding deleted successfully' };
}

function formatInvestmentResponse(inv: any) {
  const totalInvested = BigInt(inv.totalInvestedPaise);
  const currentValuation = BigInt(inv.currentValuationPaise);
  const gainPaise = currentValuation - totalInvested;
  const returnPercentage =
    totalInvested > 0n
      ? Number((gainPaise * 10000n) / totalInvested) / 100
      : 0;

  return {
    id: inv.id,
    name: inv.name,
    symbol: inv.symbol,
    type: inv.type,
    units: Number(inv.units),
    averageBuyPricePaise: inv.averageBuyPricePaise.toString(),
    averageBuyPriceFormatted: formatINR(inv.averageBuyPricePaise),
    totalInvestedPaise: inv.totalInvestedPaise.toString(),
    totalInvestedFormatted: formatINR(inv.totalInvestedPaise),
    currentValuationPaise: inv.currentValuationPaise.toString(),
    currentValuationFormatted: formatINR(inv.currentValuationPaise),
    gainLossPaise: gainPaise.toString(),
    gainLossFormatted: formatINR(gainPaise),
    returnPercentage,
    notes: inv.notes,
    transactions: (inv.transactions || []).map((t: any) => ({
      id: t.id,
      type: t.type,
      units: Number(t.units),
      unitPricePaise: t.unitPricePaise.toString(),
      unitPriceFormatted: formatINR(t.unitPricePaise),
      totalAmountPaise: t.totalAmountPaise.toString(),
      totalAmountFormatted: formatINR(t.totalAmountPaise),
      transactionDate: t.transactionDate.toISOString(),
      notes: t.notes,
    })),
  };
}

// ============================================================================
// 4. LIABILITIES & LOANS SERVICE
// ============================================================================

export interface CreateLiabilityInput {
  userId: string;
  lender: string;
  type: LiabilityType;
  originalPrincipalPaise: bigint;
  currentOutstandingPaise?: bigint;
  interestRate: number; // e.g. 8.75%
  emiPaise?: bigint | null;
  startDate: string;
  endDate?: string | null;
  dueDayOfMonth?: number | null;
  notes?: string | null;
  ipAddress?: string;
  userAgent?: string;
}

export async function createLiability(input: CreateLiabilityInput) {
  const outstanding = input.currentOutstandingPaise ?? input.originalPrincipalPaise;

  const liability = await prisma.liability.create({
    data: {
      userId: input.userId,
      lender: input.lender,
      type: input.type,
      originalPrincipalPaise: input.originalPrincipalPaise,
      currentOutstandingPaise: outstanding,
      interestRate: input.interestRate,
      emiPaise: input.emiPaise || null,
      startDate: new Date(input.startDate),
      endDate: input.endDate ? new Date(input.endDate) : null,
      dueDayOfMonth: input.dueDayOfMonth || null,
      notes: input.notes,
    },
    include: { payments: true },
  });

  await logAudit({
    userId: input.userId,
    action: 'CREATE_LIABILITY',
    entityType: 'Liability',
    entityId: liability.id,
    newValues: { lender: liability.lender, principalPaise: liability.originalPrincipalPaise.toString() },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return formatLiabilityResponse(liability);
}

export async function recordLiabilityPayment(params: {
  userId: string;
  liabilityId: string;
  principalPaise: bigint;
  interestPaise: bigint;
  paymentDate?: string;
  notes?: string;
}) {
  const liability = await prisma.liability.findFirst({
    where: { id: params.liabilityId, userId: params.userId },
  });

  if (!liability) throw new Error('Liability record not found');

  const totalPaymentPaise = params.principalPaise + params.interestPaise;
  const newOutstanding =
    liability.currentOutstandingPaise > params.principalPaise
      ? liability.currentOutstandingPaise - params.principalPaise
      : 0n;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.liabilityPayment.create({
      data: {
        liabilityId: liability.id,
        principalPaise: params.principalPaise,
        interestPaise: params.interestPaise,
        totalPaymentPaise,
        paymentDate: params.paymentDate ? new Date(params.paymentDate) : new Date(),
        notes: params.notes,
      },
    });

    return tx.liability.update({
      where: { id: liability.id },
      data: { currentOutstandingPaise: newOutstanding },
      include: { payments: { orderBy: { paymentDate: 'desc' } } },
    });
  });

  return formatLiabilityResponse(updated);
}

export async function listLiabilities(userId: string) {
  const items = await prisma.liability.findMany({
    where: { userId },
    include: { payments: { orderBy: { paymentDate: 'desc' } } },
    orderBy: { currentOutstandingPaise: 'desc' },
  });

  return items.map(formatLiabilityResponse);
}

export async function deleteLiability(userId: string, liabilityId: string) {
  const item = await prisma.liability.findFirst({ where: { id: liabilityId, userId } });
  if (!item) throw new Error('Liability record not found');

  await prisma.liability.delete({ where: { id: liabilityId } });
  return { success: true, message: 'Liability record deleted successfully' };
}

function formatLiabilityResponse(item: any) {
  const originalPrincipal = BigInt(item.originalPrincipalPaise);
  const currentOutstanding = BigInt(item.currentOutstandingPaise);
  const paidOffPaise =
    originalPrincipal > currentOutstanding
      ? originalPrincipal - currentOutstanding
      : 0n;

  const payoffPercentage =
    originalPrincipal > 0n
      ? Number((paidOffPaise * 10000n) / originalPrincipal) / 100
      : 0;

  return {
    id: item.id,
    lender: item.lender,
    type: item.type,
    originalPrincipalPaise: item.originalPrincipalPaise.toString(),
    originalPrincipalFormatted: formatINR(item.originalPrincipalPaise),
    currentOutstandingPaise: item.currentOutstandingPaise.toString(),
    currentOutstandingFormatted: formatINR(item.currentOutstandingPaise),
    paidOffPaise: paidOffPaise.toString(),
    paidOffFormatted: formatINR(paidOffPaise),
    payoffPercentage,
    interestRate: Number(item.interestRate),
    emiPaise: item.emiPaise ? item.emiPaise.toString() : null,
    emiFormatted: item.emiPaise ? formatINR(item.emiPaise) : null,
    startDate: item.startDate.toISOString(),
    endDate: item.endDate ? item.endDate.toISOString() : null,
    dueDayOfMonth: item.dueDayOfMonth,
    notes: item.notes,
    payments: (item.payments || []).map((p: any) => ({
      id: p.id,
      principalPaise: p.principalPaise.toString(),
      principalFormatted: formatINR(p.principalPaise),
      interestPaise: p.interestPaise.toString(),
      interestFormatted: formatINR(p.interestPaise),
      totalPaymentPaise: p.totalPaymentPaise.toString(),
      totalPaymentFormatted: formatINR(p.totalPaymentPaise),
      paymentDate: p.paymentDate.toISOString(),
      notes: p.notes,
    })),
  };
}

// ============================================================================
// 5. UNIFIED WEALTH & ASSET ALLOCATION OVERVIEW
// ============================================================================

export async function getUnifiedWealthOverview(userId: string) {
  const [assets, investments, fds, liabilities, bankAccounts] = await Promise.all([
    prisma.asset.findMany({ where: { userId } }),
    prisma.investment.findMany({ where: { userId } }),
    prisma.fixedDeposit.findMany({ where: { userId, status: FDStatus.ACTIVE } }),
    prisma.liability.findMany({ where: { userId } }),
    prisma.bankAccount.findMany({ where: { userId, status: 'ACTIVE' } }),
  ]);

  // Liquid cash/bank balance (proper debit vs credit accounting)
  let liquidBankPaise = 0n;
  for (const acc of bankAccounts) {
    if (acc.accountType === 'CREDIT_CARD') continue;
    const bal = await calculateAccountBalance(acc.id);
    liquidBankPaise += bal.currentBalancePaise;
  }

  // Gold value
  const goldAssets = assets.filter((a) => a.type === AssetType.GOLD);
  const totalGoldPaise = goldAssets.reduce((sum, a) => sum + a.currentValuationPaise, 0n);
  const totalGoldGrams = goldAssets.reduce((sum, a) => sum + Number(a.goldWeightGrams || 0), 0);

  // Other physical assets (Real estate, vehicle, etc.)
  const otherAssets = assets.filter((a) => a.type !== AssetType.GOLD);
  const totalOtherAssetsPaise = otherAssets.reduce((sum, a) => sum + a.currentValuationPaise, 0n);

  // Equity & Mutual Funds
  const totalInvestmentsValuationPaise = investments.reduce(
    (sum, inv) => sum + inv.currentValuationPaise,
    0n
  );
  const totalInvestedPrincipalPaise = investments.reduce((sum, inv) => sum + inv.totalInvestedPaise, 0n);

  // Fixed Deposits
  const totalFDPrincipalPaise = fds.reduce((sum, fd) => sum + fd.principalPaise, 0n);
  let totalFDAccruedInterestPaise = 0n;
  for (const fd of fds) {
    const calc = calculateMaturityAndAccruedFD({
      principalPaise: fd.principalPaise,
      interestRate: Number(fd.interestRate),
      compoundingFrequency: fd.compoundingFrequency,
      startDate: fd.startDate,
      maturityDate: fd.maturityDate,
    });
    totalFDAccruedInterestPaise += calc.accruedInterestPaise;
  }
  const totalFDCurrentValuationPaise = totalFDPrincipalPaise + totalFDAccruedInterestPaise;

  // Total Gross Assets
  const grossAssetsPaise =
    liquidBankPaise +
    totalGoldPaise +
    totalInvestmentsValuationPaise +
    totalFDCurrentValuationPaise +
    totalOtherAssetsPaise;

  // Liabilities
  const totalLiabilitiesPaise = liabilities.reduce(
    (sum, l) => sum + l.currentOutstandingPaise,
    0n
  );

  // Net Worth = Gross Assets - Liabilities
  const netWorthPaise = grossAssetsPaise - totalLiabilitiesPaise;

  // Asset allocation percentages
  const grossNum = Number(grossAssetsPaise);
  const allocation = [
    {
      category: 'Equities & Mutual Funds',
      valuePaise: totalInvestmentsValuationPaise.toString(),
      valueFormatted: formatINR(totalInvestmentsValuationPaise),
      percentage: grossNum > 0 ? Math.round((Number(totalInvestmentsValuationPaise) / grossNum) * 10000) / 100 : 0,
    },
    {
      category: 'Fixed Deposits & Debt',
      valuePaise: totalFDCurrentValuationPaise.toString(),
      valueFormatted: formatINR(totalFDCurrentValuationPaise),
      percentage: grossNum > 0 ? Math.round((Number(totalFDCurrentValuationPaise) / grossNum) * 10000) / 100 : 0,
    },
    {
      category: 'Gold & Precious Metals',
      valuePaise: totalGoldPaise.toString(),
      valueFormatted: formatINR(totalGoldPaise),
      percentage: grossNum > 0 ? Math.round((Number(totalGoldPaise) / grossNum) * 10000) / 100 : 0,
    },
    {
      category: 'Liquid Bank & Cash',
      valuePaise: liquidBankPaise.toString(),
      valueFormatted: formatINR(liquidBankPaise),
      percentage: grossNum > 0 ? Math.round((Number(liquidBankPaise) / grossNum) * 10000) / 100 : 0,
    },
    {
      category: 'Real Estate & Other Assets',
      valuePaise: totalOtherAssetsPaise.toString(),
      valueFormatted: formatINR(totalOtherAssetsPaise),
      percentage: grossNum > 0 ? Math.round((Number(totalOtherAssetsPaise) / grossNum) * 10000) / 100 : 0,
    },
  ];

  return {
    netWorth: {
      paise: netWorthPaise.toString(),
      formatted: formatINR(netWorthPaise),
    },
    grossAssets: {
      paise: grossAssetsPaise.toString(),
      formatted: formatINR(grossAssetsPaise),
    },
    totalLiabilities: {
      paise: totalLiabilitiesPaise.toString(),
      formatted: formatINR(totalLiabilitiesPaise),
    },
    goldSummary: {
      totalGrams: Math.round(totalGoldGrams * 100) / 100,
      valuationPaise: totalGoldPaise.toString(),
      valuationFormatted: formatINR(totalGoldPaise),
      holdingsCount: goldAssets.length,
    },
    investmentSummary: {
      investedPaise: totalInvestedPrincipalPaise.toString(),
      investedFormatted: formatINR(totalInvestedPrincipalPaise),
      valuationPaise: totalInvestmentsValuationPaise.toString(),
      valuationFormatted: formatINR(totalInvestmentsValuationPaise),
      gainLossPaise: (totalInvestmentsValuationPaise - totalInvestedPrincipalPaise).toString(),
      gainLossFormatted: formatINR(totalInvestmentsValuationPaise - totalInvestedPrincipalPaise),
      holdingsCount: investments.length,
    },
    fdSummary: {
      principalPaise: totalFDPrincipalPaise.toString(),
      principalFormatted: formatINR(totalFDPrincipalPaise),
      accruedInterestPaise: totalFDAccruedInterestPaise.toString(),
      accruedInterestFormatted: formatINR(totalFDAccruedInterestPaise),
      totalValuePaise: totalFDCurrentValuationPaise.toString(),
      totalValueFormatted: formatINR(totalFDCurrentValuationPaise),
      activeCount: fds.length,
    },
    liabilitySummary: {
      totalOutstandingPaise: totalLiabilitiesPaise.toString(),
      totalOutstandingFormatted: formatINR(totalLiabilitiesPaise),
      activeLoansCount: liabilities.length,
    },
    allocation,
  };
}
