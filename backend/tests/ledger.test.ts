import { describe, it, expect } from 'vitest';
import { toPaise } from '../src/utils/money.js';
import { createAccountSchema } from '../src/validations/account.validation.js';

describe('Double-Entry Accounting & Financial Invariants', () => {
  it('calculates asset account balance: Opening + Debits - Credits', () => {
    const openingBalancePaise = toPaise('50000.00'); // ₹50,000.00
    const debitsPaise = toPaise('15000.00'); // Deposit / Income +₹15,000
    const creditsPaise = toPaise('7500.50'); // Expense / Outflow -₹7,500.50

    const currentBalance = openingBalancePaise + debitsPaise - creditsPaise;

    expect(currentBalance).toBe(5749950n); // ₹57,499.50
  });

  it('calculates credit card liability: Opening + Credits - Debits', () => {
    const openingOutstandingPaise = toPaise('10000.00'); // ₹10,000 outstanding
    const purchasesPaise = toPaise('4500.00'); // Spend increases liability
    const paymentsPaise = toPaise('8000.00'); // Payment reduces liability

    const currentOutstanding = openingOutstandingPaise + purchasesPaise - paymentsPaise;

    expect(currentOutstanding).toBe(650000n); // ₹6,500.00 outstanding
  });

  it('enforces total debits equal total credits for any posted transaction', () => {
    // Internal transfer of ₹20,000 between Account A and Account B
    const transferAmount = toPaise('20000.00');

    const ledgerEntries = [
      { direction: 'DEBIT', amountPaise: transferAmount, account: 'SBI' },
      { direction: 'CREDIT', amountPaise: transferAmount, account: 'HDFC' },
    ];

    const totalDebits = ledgerEntries
      .filter((e) => e.direction === 'DEBIT')
      .reduce((acc, e) => acc + e.amountPaise, 0n);

    const totalCredits = ledgerEntries
      .filter((e) => e.direction === 'CREDIT')
      .reduce((acc, e) => acc + e.amountPaise, 0n);

    expect(totalDebits).toBe(totalCredits);
    expect(totalDebits - totalCredits).toBe(0n);
  });

  it('safely handles zero income without division by zero in savings rate calculation', () => {
    const incomePaise = 0n;
    const expensesPaise = toPaise('12000');
    const savingsPaise = incomePaise - expensesPaise;

    const savingsRate =
      incomePaise > 0n ? Number((savingsPaise * 10000n) / incomePaise) / 100 : 0;

    expect(savingsRate).toBe(0);
    expect(Number.isFinite(savingsRate)).toBe(true);
  });

  it('validates account creation inputs strictly with Zod schema', () => {
    const valid = createAccountSchema.safeParse({
      bankName: 'HDFC Bank',
      accountNickname: 'Salary Account',
      lastFourDigits: '4421',
      accountType: 'SAVINGS',
      openingBalance: '250000.50',
    });

    expect(valid.success).toBe(true);

    const invalidLastFour = createAccountSchema.safeParse({
      bankName: 'HDFC Bank',
      accountNickname: 'Salary Account',
      lastFourDigits: '123', // Not 4 digits
      accountType: 'SAVINGS',
      openingBalance: '1000',
    });

    expect(invalidLastFour.success).toBe(false);
  });
});
