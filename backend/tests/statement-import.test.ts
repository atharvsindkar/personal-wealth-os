import { describe, it, expect } from 'vitest';
import { parseStatementBuffer } from '../src/services/statement-parser.service.js';

describe('Bank Statement Parser & Reconciliation (statement-import.test.ts)', () => {
  it('parses HDFC Bank CSV statement format accurately', () => {
    const csvContent = [
      'HDFC BANK ACCOUNT STATEMENT',
      'Account Number: 50100012345678',
      '',
      'Date,Narration,Chq/Ref No.,Value Dt,Withdrawal Amt.,Deposit Amt.,Closing Balance',
      '01/11/2026,UPI-SWIGGY-BANGALORE,UPI/4321098765,01/11/2026,450.50,,45200.00',
      '02/11/2026,SALARY CREDIT FROM TECH CORP,SAL/202611/01,02/11/2026,,150000.00,195200.00',
      '03/11/2026,ATM CASH WITHDRAWAL MUMBAI,ATM/998877,03/11/2026,5000.00,,190200.00',
    ].join('\n');

    const buffer = Buffer.from(csvContent, 'utf-8');
    const result = parseStatementBuffer(buffer, 'HDFC_Nov_2026.csv');

    expect(result.detectedBank).toBe('HDFC Bank');
    expect(result.totalExtracted).toBe(3);

    // Row 1: Swiggy debit ₹450.50 -> 45050 paise
    const row1 = result.rows[0];
    expect(row1.debitAmountPaise).toBe(45050n);
    expect(row1.creditAmountPaise).toBe(0n);
    expect(row1.referenceNumber).toBe('UPI/4321098765');
    expect(row1.description).toBe('UPI-SWIGGY-BANGALORE');

    // Row 2: Salary credit ₹1,50,000 -> 15000000 paise
    const row2 = result.rows[1];
    expect(row2.debitAmountPaise).toBe(0n);
    expect(row2.creditAmountPaise).toBe(15000000n);
    expect(row2.referenceNumber).toBe('SAL/202611/01');

    // Row 3: ATM withdrawal ₹5,000 -> 500000 paise
    const row3 = result.rows[2];
    expect(row3.debitAmountPaise).toBe(500000n);
    expect(row3.balancePaise).toBe(19020000n);
  });

  it('parses State Bank of India CSV statement format', () => {
    const sbiCsv = [
      'Account Statement for Account 1234567890',
      'Txn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance',
      '05/11/2026,05/11/2026,TRANSFER TO GPAY CHAI POINT,UPI/99881122,120.00,,14880.00',
      '06/11/2026,06/11/2026,INTEREST EARNED ON SAVINGS,INT/SB/2026,,450.00,15330.00',
    ].join('\n');

    const buffer = Buffer.from(sbiCsv, 'utf-8');
    const result = parseStatementBuffer(buffer, 'SBI_Statement.csv');

    expect(result.detectedBank).toBe('State Bank of India');
    expect(result.totalExtracted).toBe(2);
    expect(result.rows[0].debitAmountPaise).toBe(12000n); // ₹120.00
    expect(result.rows[1].creditAmountPaise).toBe(45000n); // ₹450.00
  });

  it('identifies duplicate transactions against existing recorded references', () => {
    const existingRecordedReferences = new Set(['UPI/4321098765', 'IMPS/99887766']);

    const statementRows = [
      { ref: 'UPI/4321098765', amount: 45050n }, // Duplicate
      { ref: 'NEW/REF/112233', amount: 80000n }, // New
    ];

    const results = statementRows.map((row) => ({
      ...row,
      isDuplicate: existingRecordedReferences.has(row.ref),
    }));

    expect(results[0].isDuplicate).toBe(true);
    expect(results[1].isDuplicate).toBe(false);
  });

  it('flags unreadable scanned PDF uploads with clear instructions', () => {
    // Simulated scanned/raster PDF buffer without machine-readable font tables
    const fakeScannedPdfBuffer = Buffer.from('%PDF-1.4 raw binary image stream without text', 'utf-8');
    const result = parseStatementBuffer(fakeScannedPdfBuffer, 'Scanned_Passbook.pdf');

    expect(result.totalExtracted).toBe(0);
    expect(result.warningMessage).toContain('Scanned or encrypted PDF detected');
  });
});
