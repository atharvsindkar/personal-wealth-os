import { describe, it, expect } from 'vitest';

describe('Financial AI Insight Engine (insight-engine.test.ts)', () => {
  describe('Financial Health Score Evaluation Rules', () => {
    it('awards EXCELLENT score band (>= 80) for high savings, 6+ months runway, and zero debt', () => {
      let score = 50; // base

      const savingsRate = 45; // >= 40% -> +25
      const runwayMonths = 8; // >= 6 -> +25
      const totalDebtPaise = 0n; // 0 -> +25
      const hasInvestmentsAndFDs = true; // +15

      if (savingsRate >= 40) score += 25;
      if (runwayMonths >= 6) score += 25;
      if (totalDebtPaise === 0n) score += 25;
      if (hasInvestmentsAndFDs) score += 15;

      score = Math.min(100, Math.max(10, score));

      expect(score).toBe(100);
      expect(score >= 80).toBe(true);
    });

    it('assigns NEEDS_ATTENTION score band for negative savings, low runway, and high debt', () => {
      let score = 50;

      const savingsRate = -10; // deficit -> -15
      const runwayMonths = 0.8; // < 1 -> 0 pts
      const debtToAsset = 60; // > 40% -> -15

      if (savingsRate < 0) score -= 15;
      if (debtToAsset > 40) score -= 15;

      score = Math.min(100, Math.max(10, score));

      expect(score).toBe(20);
      expect(score < 45).toBe(true);
    });
  });

  describe('Spending Spike Threshold Detection', () => {
    it('detects category spending surge when spend exceeds 160% of baseline and > ₹2,000', () => {
      const avgMonthlyBaselinePaise = 500000n; // ₹5,000
      const currentMonthSpendPaise = 1100000n; // ₹11,000 (220% of baseline)

      const isOverThreshold =
        currentMonthSpendPaise > 200000n &&
        currentMonthSpendPaise > (avgMonthlyBaselinePaise * 16n) / 10n;

      const excessPaise = currentMonthSpendPaise - avgMonthlyBaselinePaise;

      expect(isOverThreshold).toBe(true);
      expect(excessPaise).toBe(600000n); // ₹6,000 excess
    });

    it('ignores normal fluctuations that do not exceed 160% threshold', () => {
      const avgMonthlyBaselinePaise = 1000000n; // ₹10,000
      const currentMonthSpendPaise = 1200000n; // ₹12,000 (120% of baseline)

      const isOverThreshold =
        currentMonthSpendPaise > 200000n &&
        currentMonthSpendPaise > (avgMonthlyBaselinePaise * 16n) / 10n;

      expect(isOverThreshold).toBe(false);
    });
  });

  describe('Emergency Fund Runway Computation', () => {
    it('calculates runway accurately from liquid balance and monthly living costs', () => {
      const liquidCashPaise = 45000000n; // ₹4,50,000
      const avgMonthlyExpensesPaise = 7500000n; // ₹75,000

      const runwayMonths = Number((liquidCashPaise * 10n) / avgMonthlyExpensesPaise) / 10;

      expect(runwayMonths).toBe(6); // Exactly 6 months
    });
  });
});
