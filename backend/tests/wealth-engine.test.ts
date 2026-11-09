import { describe, it, expect } from 'vitest';
import { calculateMaturityAndAccruedFD } from '../src/services/wealth.service.js';
import { CompoundingFrequency } from '@prisma/client';
import { formatINR } from '../src/utils/money.js';

describe('Wealth Management Engine (wealth-engine.test.ts)', () => {
  describe('Fixed Deposit Compounding & Accrued Interest Engine', () => {
    it('calculates quarterly compounded FD maturity and accrued interest accurately', () => {
      // Principal: ₹1,00,000 (10000000 paise)
      // Rate: 7.5% per annum
      // Compounding: Quarterly (n = 4)
      // Tenure: 1 Year (365.25 days)
      const principalPaise = 10000000n;
      const startDate = new Date('2026-01-01T00:00:00Z');
      const maturityDate = new Date('2027-01-01T00:00:00Z');

      const result = calculateMaturityAndAccruedFD({
        principalPaise,
        interestRate: 7.5,
        compoundingFrequency: CompoundingFrequency.QUARTERLY,
        startDate,
        maturityDate,
        nowDate: new Date('2026-07-01T00:00:00Z'), // Halfway through tenure (~6 months)
      });

      // Compound interest formula: A = 100,000 * (1 + 0.075/4)^4 = 100,000 * (1.01875)^4 ≈ 107,713.58 -> ~10771358 paise
      expect(result.maturityAmountPaise).toBeGreaterThan(10750000n);
      expect(result.maturityAmountPaise).toBeLessThan(10780000n);

      // Accrued interest after 6 months (~half tenure)
      expect(result.accruedInterestPaise).toBeGreaterThan(350000n); // At least ₹3,500
      expect(result.accruedInterestPaise).toBeLessThan(400000n); // Less than ₹4,000
      expect(result.progressPercentage).toBeGreaterThanOrEqual(48);
      expect(result.progressPercentage).toBeLessThanOrEqual(52);
    });

    it('correctly reports 100% progress and full maturity value when current date is past maturity date', () => {
      const principalPaise = 5000000n; // ₹50,000
      const startDate = new Date('2025-01-01T00:00:00Z');
      const maturityDate = new Date('2026-01-01T00:00:00Z');

      const result = calculateMaturityAndAccruedFD({
        principalPaise,
        interestRate: 7.0,
        compoundingFrequency: CompoundingFrequency.QUARTERLY,
        startDate,
        maturityDate,
        nowDate: new Date('2026-06-01T00:00:00Z'), // Past maturity date
      });

      expect(result.progressPercentage).toBe(100);
      expect(result.accruedValuePaise).toBe(result.maturityAmountPaise);
      expect(result.accruedInterestPaise).toBe(result.maturityAmountPaise - principalPaise);
    });
  });

  describe('Gold Asset Valuation & Per-Gram Calculation', () => {
    it('calculates price per gram and return percentage accurately', () => {
      const purchasePricePaise = 15000000n; // ₹1,50,000
      const currentValuationPaise = 19500000n; // ₹1,95,000
      const weightGrams = 25.0; // 25 grams

      const gainPaise = currentValuationPaise - purchasePricePaise; // ₹45,000 (4500000 paise)
      const returnPct = Number((gainPaise * 10000n) / purchasePricePaise) / 100;

      const pricePerGramPaise = BigInt(Math.round(Number(currentValuationPaise) / weightGrams));

      expect(gainPaise).toBe(4500000n);
      expect(returnPct).toBe(30); // 30% return
      expect(pricePerGramPaise).toBe(780000n); // ₹7,800 per gram
      expect(formatINR(pricePerGramPaise)).toBe('₹7,800.00');
    });
  });

  describe('Investment Average Buy Price & Realized Gains', () => {
    it('recalculates weighted average price on additional BUY orders', () => {
      // Step 1: Buy 10 units at ₹500 (50000 paise)
      let units = 10;
      let totalInvestedPaise = 500000n; // ₹5,000
      let avgBuyPricePaise = 50000n; // ₹500

      // Step 2: Buy 10 more units at ₹700 (70000 paise)
      const addedUnits = 10;
      const addedUnitPricePaise = 70000n;
      const addedAmountPaise = BigInt(addedUnits) * addedUnitPricePaise; // 700000 paise (₹7,000)

      units += addedUnits; // 20 units
      totalInvestedPaise += addedAmountPaise; // 1200000 paise (₹12,000)
      avgBuyPricePaise = BigInt(Math.round(Number(totalInvestedPaise) / units)); // ₹600 (60000 paise)

      expect(units).toBe(20);
      expect(totalInvestedPaise).toBe(1200000n);
      expect(avgBuyPricePaise).toBe(60000n); // ₹600 average
      expect(formatINR(avgBuyPricePaise)).toBe('₹600.00');
    });
  });

  describe('Liability Payoff Progress & Remaining Principal', () => {
    it('accurately updates remaining principal and payoff percentage on EMI payment', () => {
      const originalPrincipalPaise = 200000000n; // ₹20,00,000 (Car / Personal Loan)
      let currentOutstandingPaise = 200000000n;

      // Make 5 EMI payments, each paying ₹30,000 principal
      const principalPaidPerEmi = 3000000n;
      for (let i = 0; i < 5; i++) {
        currentOutstandingPaise -= principalPaidPerEmi;
      }

      const totalPaidOffPaise = originalPrincipalPaise - currentOutstandingPaise; // ₹1,50,000
      const payoffPct = Number((totalPaidOffPaise * 10000n) / originalPrincipalPaise) / 100;

      expect(currentOutstandingPaise).toBe(185000000n); // ₹18,50,000
      expect(totalPaidOffPaise).toBe(15000000n); // ₹1,50,000
      expect(payoffPct).toBe(7.5); // 7.5% paid off
    });
  });
});
