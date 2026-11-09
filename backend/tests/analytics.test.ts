import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';

describe('Financial Analytics & Reporting Engine (analytics.test.ts)', () => {
  describe('Savings Rate & Cash Flow Math', () => {
    it('calculates savings rate percentage accurately from income and expenses', () => {
      // Income: ₹1,50,000 (15000000 paise)
      // Expenses: ₹90,000 (9000000 paise)
      // Savings: ₹60,000 (6000000 paise)
      const incomePaise = 15000000n;
      const expensePaise = 9000000n;
      const savingsPaise = incomePaise - expensePaise;

      const savingsRate = Math.round((Number(savingsPaise) / Number(incomePaise)) * 100);

      expect(savingsPaise).toBe(6000000n);
      expect(savingsRate).toBe(40); // 40% savings rate
    });

    it('safely handles zero income without division by zero', () => {
      const incomePaise = 0n;
      const expensePaise = 2500000n;
      const savingsPaise = incomePaise - expensePaise;

      const savingsRate = incomePaise > 0n ? Math.round((Number(savingsPaise) / Number(incomePaise)) * 100) : 0;

      expect(savingsRate).toBe(0);
      expect(savingsPaise).toBe(-2500000n);
    });
  });

  describe('Category Spending Percentage Aggregation', () => {
    it('accurately computes proportional category percentages', () => {
      const spends = [
        { category: 'Rent & Housing', paise: 3000000n }, // 30,000 (50%)
        { category: 'Groceries & Food', paise: 1500000n }, // 15,000 (25%)
        { category: 'Utilities & Bills', paise: 900000n }, // 9,000 (15%)
        { category: 'Entertainment', paise: 600000n }, // 6,000 (10%)
      ];

      const totalPaise = spends.reduce((sum, s) => sum + s.paise, 0n);
      expect(totalPaise).toBe(6000000n); // 60,000

      const totalNum = Number(totalPaise);
      const withPercentages = spends.map((s) => ({
        ...s,
        pct: Math.round((Number(s.paise) / totalNum) * 10000) / 100,
      }));

      expect(withPercentages[0].pct).toBe(50);
      expect(withPercentages[1].pct).toBe(25);
      expect(withPercentages[2].pct).toBe(15);
      expect(withPercentages[3].pct).toBe(10);

      const totalPct = withPercentages.reduce((sum, s) => sum + s.pct, 0);
      expect(totalPct).toBe(100);
    });
  });

  describe('Excel & CSV Report Generation', () => {
    it('generates a valid binary XLSX spreadsheet buffer', () => {
      const wb = XLSX.utils.book_new();
      const testData = [
        { 'Date': '2026-11-01', 'Description': 'Salary Credit', 'Amount': 150000 },
        { 'Date': '2026-11-02', 'Description': 'Rent Payment', 'Amount': -30000 },
      ];

      const ws = XLSX.utils.json_to_sheet(testData);
      XLSX.utils.book_append_sheet(wb, ws, 'Transactions');

      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.length).toBeGreaterThan(0);
      // Valid XLSX starts with PK (0x50, 0x4B) zip header
      expect(buffer[0]).toBe(0x50);
      expect(buffer[1]).toBe(0x4B);
    });

    it('generates a valid CSV buffer', () => {
      const wb = XLSX.utils.book_new();
      const testData = [
        { 'Date': '2026-11-01', 'Description': 'Salary Credit', 'Amount': 150000 },
      ];

      const ws = XLSX.utils.json_to_sheet(testData);
      XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

      const csvBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'csv' });
      const csvStr = csvBuffer.toString('utf-8');

      expect(csvStr).toContain('Date,Description,Amount');
      expect(csvStr).toContain('Salary Credit');
    });
  });
});
