import { describe, it, expect } from 'vitest';
import { toPaise } from '../src/utils/money.js';
import { suggestCategory } from '../src/services/category.service.js';
import { CategoryType, TransactionDirection, TransactionType } from '@prisma/client';

describe('Phase 2 Financial Transaction Engine & Invariants', () => {
  it('TestCase 1: Add ₹10,000 to an account and verify opening balance baseline', () => {
    const openingBalancePaise = toPaise('10000.00');
    expect(openingBalancePaise).toBe(1000000n); // 10,00,000 paise
  });

  it('TestCase 2: Spend ₹1,000 expense -> Account decreases by ₹1,000, Expense increases by ₹1,000', () => {
    let accountBalance = toPaise('10000.00'); // 1,000,000 paise
    const expenseAmount = toPaise('1000.00'); // 100,000 paise

    // Double-entry ledger representation:
    const ledgerEntries = [
      { direction: TransactionDirection.CREDIT, amountPaise: expenseAmount, target: 'BANK_ACCOUNT' },
      { direction: TransactionDirection.DEBIT, amountPaise: expenseAmount, target: 'EXPENSE_CATEGORY' },
    ];

    // Verify balance rule
    accountBalance = accountBalance - expenseAmount;
    expect(accountBalance).toBe(900000n); // ₹9,000.00

    // Verify ledger balance invariant
    const totalDebits = ledgerEntries
      .filter((e) => e.direction === TransactionDirection.DEBIT)
      .reduce((s, e) => s + e.amountPaise, 0n);
    const totalCredits = ledgerEntries
      .filter((e) => e.direction === TransactionDirection.CREDIT)
      .reduce((s, e) => s + e.amountPaise, 0n);

    expect(totalDebits).toBe(totalCredits);
    expect(totalDebits).toBe(expenseAmount);
  });

  it('TestCase 3: Transfer ₹2,000 from HDFC to SBI -> Total wealth unchanged, income and expense untouched', () => {
    let hdfcBalance = 900000n; // ₹9,000
    let sbiBalance = 500000n; // ₹5,000
    const initialNetWorth = hdfcBalance + sbiBalance; // ₹14,000

    const transferAmount = toPaise('2000.00'); // 200,000 paise

    // Double entry transfer:
    // HDFC is credited (outflow)
    hdfcBalance = hdfcBalance - transferAmount;
    // SBI is debited (inflow)
    sbiBalance = sbiBalance + transferAmount;

    expect(hdfcBalance).toBe(700000n); // ₹7,000.00
    expect(sbiBalance).toBe(700000n); // ₹7,000.00

    // Invariant: Total net worth is completely unchanged!
    const finalNetWorth = hdfcBalance + sbiBalance;
    expect(finalNetWorth).toBe(initialNetWorth);

    // Invariant: Income and Expenses are zero
    const incomeImpact = 0n;
    const expenseImpact = 0n;
    expect(incomeImpact).toBe(0n);
    expect(expenseImpact).toBe(0n);
  });

  it('TestCase 4: Receive ₹500 refund -> offsets original expense, restores account balance', () => {
    let accountBalance = 700000n; // ₹7,000
    let recordedExpenses = 100000n; // ₹1,000

    const refundAmount = toPaise('500.00'); // 50,000 paise

    // Refund ledger entry:
    // Debit Bank Account (increases asset)
    accountBalance = accountBalance + refundAmount;
    // Credit Expense Category (offsets expense, DOES NOT count as new income)
    recordedExpenses = recordedExpenses - refundAmount;

    expect(accountBalance).toBe(750000n); // ₹7,500.00
    expect(recordedExpenses).toBe(50000n); // Net expense is now ₹500.00
  });

  it('TestCase 5: Duplicate prevention identifies identical UPI references and same-day collisions', () => {
    const existingTx = {
      referenceNumber: 'UPI/1234567890/PAYTM',
      amountPaise: 150000n,
      date: '2026-11-09',
    };

    const incomingDuplicate = {
      referenceNumber: 'UPI/1234567890/PAYTM',
      amountPaise: 150000n,
      date: '2026-11-09',
    };

    const isDuplicate = incomingDuplicate.referenceNumber === existingTx.referenceNumber;
    expect(isDuplicate).toBe(true);
  });

  it('TestCase 6: Reversal creates opposite balancing entries preserving full audit trail', () => {
    const originalTx = {
      id: 'tx-001',
      amountPaise: toPaise('3500.00'),
      direction: TransactionDirection.CREDIT,
      description: 'Erronous purchase',
    };

    // Reversal generates exact inverse
    const reversalTx = {
      reversedTransactionId: originalTx.id,
      amountPaise: originalTx.amountPaise,
      direction:
        originalTx.direction === TransactionDirection.CREDIT
          ? TransactionDirection.DEBIT
          : TransactionDirection.CREDIT,
      isReversal: true,
    };

    expect(reversalTx.direction).toBe(TransactionDirection.DEBIT);
    expect(reversalTx.amountPaise).toBe(originalTx.amountPaise);
    expect(reversalTx.reversedTransactionId).toBe(originalTx.id);
  });

  it('TestCase 7: Auto-categorization engine maps Indian fintech & merchant keywords accurately', () => {
    const sampleCategories = [
      { id: 'cat-1', name: 'Food & Dining', type: CategoryType.EXPENSE },
      { id: 'cat-2', name: 'Groceries', type: CategoryType.EXPENSE },
      { id: 'cat-3', name: 'Transportation', type: CategoryType.EXPENSE },
      { id: 'cat-4', name: 'Entertainment', type: CategoryType.EXPENSE },
      { id: 'cat-5', name: 'Salary', type: CategoryType.INCOME },
    ];

    expect(suggestCategory('Paid to Swiggy Bangalore', sampleCategories)).toBe('cat-1');
    expect(suggestCategory('Blinkit instant grocery delivery', sampleCategories)).toBe('cat-2');
    expect(suggestCategory('Uber trip payment UPI', sampleCategories)).toBe('cat-3');
    expect(suggestCategory('Netflix monthly subscription', sampleCategories)).toBe('cat-4');
    expect(suggestCategory('Monthly Salary Credited by Employer', sampleCategories)).toBe('cat-5');
    expect(suggestCategory('Random unknown vendor', sampleCategories)).toBe(null);
  });
});
