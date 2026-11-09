export type AccountType = 'SAVINGS' | 'CURRENT' | 'SALARY' | 'CASH' | 'CREDIT_CARD' | 'OTHER';
export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'CLOSED';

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
    direction: 'DEBIT' | 'CREDIT';
    type: string;
    transactionDate: string;
    accountNickname: string;
    bankName: string;
    categoryName: string;
    status: string;
  }[];
}
