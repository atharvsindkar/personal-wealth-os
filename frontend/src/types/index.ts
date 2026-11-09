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
