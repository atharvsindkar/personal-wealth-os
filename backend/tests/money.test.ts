import { describe, it, expect } from 'vitest';
import { toPaise, formatINR, paiseToInrNumber } from '../src/utils/money.js';

describe('Financial Precision Utilities (money.ts)', () => {
  it('converts decimal strings to BigInt paise accurately', () => {
    expect(toPaise('100.50')).toBe(10050n);
    expect(toPaise('0.05')).toBe(5n);
    expect(toPaise('0.5')).toBe(50n);
    expect(toPaise('1000')).toBe(100000n);
    expect(toPaise('100000.00')).toBe(10000000n);
    expect(toPaise('-500.25')).toBe(-50025n);
  });

  it('converts numbers to BigInt paise', () => {
    expect(toPaise(100.5)).toBe(10050n);
    expect(toPaise(0)).toBe(0n);
    expect(toPaise(25000)).toBe(2500000n);
  });

  it('rejects invalid inputs and sub-paise precision to prevent silent truncation', () => {
    expect(() => toPaise('100.555')).toThrow('Sub-paise precision not supported');
    expect(() => toPaise('abc')).toThrow();
    expect(() => toPaise('100.50.20')).toThrow();
    expect(() => toPaise('')).toThrow('Empty amount string');
  });

  it('formats amounts in Indian numbering convention (formatINR)', () => {
    expect(formatINR(0n)).toBe('₹0.00');
    expect(formatINR(10050n)).toBe('₹100.50');
    expect(formatINR(10000000n)).toBe('₹1,00,000.00');
    expect(formatINR(123456789n)).toBe('₹12,34,567.89');
    expect(formatINR(1000000000n)).toBe('₹1,00,00,000.00');
    expect(formatINR(-50025n)).toBe('-₹500.25');
  });

  it('supports hiding paise in display format', () => {
    expect(formatINR(10000000n, { showPaise: false })).toBe('₹1,00,000');
    expect(formatINR(-50025n, { showPaise: false })).toBe('-₹500');
  });

  it('converts BigInt paise to INR decimal number for display', () => {
    expect(paiseToInrNumber(10050n)).toBe(100.5);
    expect(paiseToInrNumber(10000000n)).toBe(100000);
  });
});
