export type AccountType = 'SAVINGS' | 'CURRENT' | 'SALARY' | 'CASH' | 'CREDIT_CARD' | 'OTHER';
export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'CLOSED';
export type TransactionDirection = 'DEBIT' | 'CREDIT';
export type TransactionType =
  | 'INCOME'
  | 'EXPENSE'
  | 'INTERNAL_TRANSFER'
  | 'REFUND'
  | 'INVESTMENT'
  | 'LOAN_REPAYMENT'
  | 'ASSET_PURCHASE'
  | 'ASSET_SALE'
  | 'INTEREST_RECEIVED'
  | 'BANK_CHARGES'
  | 'ADJUSTMENT';

export type PaymentMethod =
  | 'UPI'
  | 'NET_BANKING'
  | 'DEBIT_CARD'
  | 'CREDIT_CARD'
  | 'CASH'
  | 'CHEQUE'
  | 'NEFT_RTGS'
  | 'OTHER';

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountNickname: string;
  lastFourDigits?: string | null;
  accountType: AccountType;
  openingBalancePaise: string;
  openingBalanceFormatted: string;
  currentBalancePaise: string;
  currentBalanceFormatted: string;
  totalDebitsPaise: string;
  totalCreditsPaise: string;
  currency: string;
  status: AccountStatus;
  notes?: string | null;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
  icon?: string | null;
  color?: string | null;
  parentCategoryId?: string | null;
  isDefault: boolean;
}

export interface FinancialTransaction {
  id: string;
  accountId: string;
  accountNickname: string;
  bankName: string;
  accountType: AccountType;
  lastFourDigits?: string | null;
  amountPaise: string;
  amountFormatted: string;
  direction: TransactionDirection;
  type: TransactionType;
  transactionDate: string;
  description: string;
  merchant?: string | null;
  categoryId?: string | null;
  categoryName: string;
  categoryIcon?: string | null;
  categoryColor?: string | null;
  paymentMethod: PaymentMethod;
  referenceNumber?: string | null;
  source: string;
  status: string;
  isReversal: boolean;
  reversedTransactionId?: string | null;
  notes?: string | null;
  isTransfer: boolean;
  createdAt: string;
}

export interface TransferRecord {
  id: string;
  transactionId: string;
  sourceAccount: { id: string; accountNickname: string; bankName: string };
  destinationAccount: { id: string; accountNickname: string; bankName: string };
  amountPaise: string;
  amountFormatted: string;
  feePaise: string;
  feeFormatted: string;
  referenceNumber?: string | null;
  transferDate: string;
  notes?: string | null;
}

export interface DashboardOverview {
  netWorth: {
    paise: string;
    formatted: string;
  };
  totalAssets: {
    paise: string;
    formatted: string;
    breakdown: {
      bankBalance: string;
      cashBalance: string;
      investments: string;
      fixedDeposits: string;
      otherAssets: string;
    };
  };
  totalLiabilities: {
    paise: string;
    formatted: string;
    breakdown: {
      loans: string;
      creditCards: string;
    };
  };
  cashFlow: {
    monthName: string;
    incomePaise: string;
    incomeFormatted: string;
    expensePaise: string;
    expenseFormatted: string;
    savingsPaise: string;
    savingsFormatted: string;
    savingsRatePercentage: number;
  };
  accounts: {
    id: string;
    bankName: string;
    accountNickname: string;
    accountType: AccountType;
    lastFourDigits?: string | null;
    currentBalancePaise: string;
    currentBalanceFormatted: string;
  }[];
  recentTransactions: {
    id: string;
    description: string;
    merchant?: string | null;
    amountPaise: string;
    amountFormatted: string;
    direction: TransactionDirection;
    type: string;
    transactionDate: string;
    accountNickname: string;
    bankName: string;
    categoryName: string;
    status: string;
  }[];
}

export interface StatementPreviewRow {
  index: number;
  date: string;
  description: string;
  referenceNumber: string | null;
  direction: 'DEBIT' | 'CREDIT';
  amountPaise: string;
  amountFormatted: string;
  suggestedCategoryId: string | null;
  suggestedCategoryName: string;
  isDuplicate: boolean;
  duplicateReason?: string;
  existingTransactionId?: string;
}

export interface StatementPreviewData {
  importId: string;
  fileName: string;
  detectedBank: string;
  account: {
    id: string;
    bankName: string;
    accountNickname: string;
    accountNumberMasked?: string;
  };
  summary: {
    totalRows: number;
    newRows: number;
    duplicateRows: number;
    totalDebitFormatted: string;
    totalCreditFormatted: string;
  };
  rows: StatementPreviewRow[];
}

export interface StatementImportHistoryItem {
  id: string;
  fileName: string;
  fileFormat: string;
  accountNickname: string;
  bankName: string;
  totalRows: number;
  importedRows: number;
  duplicateRows: number;
  status: 'PENDING' | 'PARSED' | 'COMPLETED' | 'FAILED';
  createdAt: string;
}

export type AssetType = 'GOLD' | 'PROPERTY' | 'VEHICLE' | 'ELECTRONICS' | 'OTHER';
export type InvestmentTypeEnum = 'STOCK' | 'MUTUAL_FUND' | 'ETF' | 'OTHER';
export type CompoundingFrequency = 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'ANNUALLY' | 'AT_MATURITY';
export type FDStatus = 'ACTIVE' | 'MATURED' | 'CLOSED' | 'BROKEN';
export type LiabilityTypeEnum = 'PERSONAL_LOAN' | 'HOME_LOAN' | 'VEHICLE_LOAN' | 'CREDIT_CARD' | 'BORROWED_MONEY' | 'OTHER';

export interface AssetItem {
  id: string;
  name: string;
  type: AssetType;
  purchaseDate: string;
  purchasePricePaise: string;
  purchasePriceFormatted: string;
  currentValuationPaise: string;
  currentValuationFormatted: string;
  gainLossPaise: string;
  gainLossFormatted: string;
  returnPercentage: number;
  goldWeightGrams?: number | null;
  goldPurityKarat?: number | null;
  pricePerGramFormatted?: string | null;
  notes?: string | null;
  valuationHistory: {
    id: string;
    valuationPaise: string;
    valuationFormatted: string;
    valuationDate: string;
    notes?: string;
  }[];
}

export interface FixedDepositItem {
  id: string;
  bankName: string;
  fdNumber?: string | null;
  bankAccount?: { id: string; nickname: string; bankName: string } | null;
  principalPaise: string;
  principalFormatted: string;
  interestRate: number;
  compoundingFrequency: CompoundingFrequency;
  startDate: string;
  maturityDate: string;
  maturityAmountPaise: string;
  maturityAmountFormatted: string;
  totalInterestPaise: string;
  totalInterestFormatted: string;
  accruedInterestPaise: string;
  accruedInterestFormatted: string;
  accruedValuePaise: string;
  accruedValueFormatted: string;
  progressPercentage: number;
  elapsedDays: number;
  totalTenureDays: number;
  status: FDStatus;
  notes?: string | null;
}

export interface InvestmentItem {
  id: string;
  name: string;
  symbol?: string | null;
  type: InvestmentTypeEnum;
  units: number;
  averageBuyPricePaise: string;
  averageBuyPriceFormatted: string;
  totalInvestedPaise: string;
  totalInvestedFormatted: string;
  currentValuationPaise: string;
  currentValuationFormatted: string;
  gainLossPaise: string;
  gainLossFormatted: string;
  returnPercentage: number;
  notes?: string | null;
  transactions: {
    id: string;
    type: string;
    units: number;
    unitPricePaise: string;
    unitPriceFormatted: string;
    totalAmountPaise: string;
    totalAmountFormatted: string;
    transactionDate: string;
    notes?: string;
  }[];
}

export interface LiabilityItem {
  id: string;
  lender: string;
  type: LiabilityTypeEnum;
  originalPrincipalPaise: string;
  originalPrincipalFormatted: string;
  currentOutstandingPaise: string;
  currentOutstandingFormatted: string;
  paidOffPaise: string;
  paidOffFormatted: string;
  payoffPercentage: number;
  interestRate: number;
  emiPaise?: string | null;
  emiFormatted?: string | null;
  startDate: string;
  endDate?: string | null;
  dueDayOfMonth?: number | null;
  notes?: string | null;
  payments: {
    id: string;
    principalPaise: string;
    principalFormatted: string;
    interestPaise: string;
    interestFormatted: string;
    totalPaymentPaise: string;
    totalPaymentFormatted: string;
    paymentDate: string;
    notes?: string;
  }[];
}

export interface WealthOverviewData {
  netWorth: { paise: string; formatted: string };
  grossAssets: { paise: string; formatted: string };
  totalLiabilities: { paise: string; formatted: string };
  goldSummary: {
    totalGrams: number;
    valuationPaise: string;
    valuationFormatted: string;
    holdingsCount: number;
  };
  investmentSummary: {
    investedPaise: string;
    investedFormatted: string;
    valuationPaise: string;
    valuationFormatted: string;
    gainLossPaise: string;
    gainLossFormatted: string;
    holdingsCount: number;
  };
  fdSummary: {
    principalPaise: string;
    principalFormatted: string;
    accruedInterestPaise: string;
    accruedInterestFormatted: string;
    totalValuePaise: string;
    totalValueFormatted: string;
    activeCount: number;
  };
  liabilitySummary: {
    totalOutstandingPaise: string;
    totalOutstandingFormatted: string;
    activeLoansCount: number;
  };
  allocation: {
    category: string;
    valuePaise: string;
    valueFormatted: string;
    percentage: number;
  }[];
}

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
  healthScore: number;
  scoreBand: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'NEEDS_ATTENTION';
  runwayMonths: number;
  savingsRatePercentage: number;
  debtToAssetPercentage: number;
  totalRecurringPaise: string;
  totalRecurringFormatted: string;
  insights: FinancialInsight[];
}
