import * as XLSX from 'xlsx';

export interface ParsedStatementRow {
  rawRowIndex: number;
  date: string; // ISO date string
  description: string;
  referenceNumber: string | null;
  debitAmountPaise: bigint; // 0 if credit
  creditAmountPaise: bigint; // 0 if debit
  balancePaise: bigint | null;
}

export interface StatementParseResult {
  detectedBank: string;
  totalExtracted: number;
  rows: ParsedStatementRow[];
  warningMessage?: string;
}

export function parseStatementBuffer(
  buffer: Buffer,
  fileName: string
): StatementParseResult {
  const extension = fileName.split('.').pop()?.toLowerCase() || '';

  if (extension === 'pdf') {
    // Attempt basic text stream inspection for digital PDFs
    const textContent = buffer.toString('utf-8');
    if (!textContent.includes('Date') && !textContent.includes('Balance') && !textContent.includes('Amount')) {
      return {
        detectedBank: 'Unknown / Scanned PDF',
        totalExtracted: 0,
        rows: [],
        warningMessage:
          'Scanned or encrypted PDF detected. Machine-readable PDF or digital CSV/Excel export required. Please upload CSV/Excel for 100% accuracy.',
      };
    }
  }

  // Parse using XLSX (which parses CSV, XLS, and XLSX seamlessly)
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('Workbook contains no sheets.');
  }

  const sheet = workbook.Sheets[sheetName];
  const rawMatrix: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  if (rawMatrix.length === 0) {
    throw new Error('Statement is empty.');
  }

  // Detect header row index
  let headerRowIndex = -1;
  for (let i = 0; i < Math.min(25, rawMatrix.length); i++) {
    const rowStr = rawMatrix[i].map((c) => String(c).toLowerCase()).join(' ');
    if (
      (rowStr.includes('date') && (rowStr.includes('debit') || rowStr.includes('withdrawal') || rowStr.includes('dr'))) ||
      (rowStr.includes('narration') || rowStr.includes('description') || rowStr.includes('particular'))
    ) {
      headerRowIndex = i;
      break;
    }
  }

  if (headerRowIndex === -1) {
    // Fallback: assume first row is header
    headerRowIndex = 0;
  }

  const headers = rawMatrix[headerRowIndex].map((h) => String(h).trim().toLowerCase());

  // Determine Bank Pattern
  let detectedBank = 'Generic Bank Statement';
  const fullText = headers.join(' ');
  if (fullText.includes('narration') && fullText.includes('chq/ref')) detectedBank = 'HDFC Bank';
  else if (fullText.includes('txn date') && fullText.includes('ref no')) detectedBank = 'State Bank of India';
  else if (fullText.includes('cheque number') && fullText.includes('transaction date')) detectedBank = 'ICICI Bank';
  else if (fullText.includes('particular') && fullText.includes('chqno')) detectedBank = 'Axis Bank';

  // Map header columns
  const dateCol = headers.findIndex((h) => h.includes('date') || h.includes('txn dt'));
  const descCol = headers.findIndex((h) => h.includes('narration') || h.includes('description') || h.includes('particular') || h.includes('remarks'));
  const refCol = headers.findIndex((h) => h.includes('ref') || h.includes('chq') || h.includes('cheque') || h.includes('utr'));
  const debitCol = headers.findIndex((h) => h.includes('withdrawal') || h.includes('debit') || /\bdr\b/.test(h) || h.includes('paid out'));
  const creditCol = headers.findIndex((h) => h.includes('deposit') || h.includes('credit') || /\bcr\b/.test(h) || h.includes('paid in'));
  const balanceCol = headers.findIndex((h) => h.includes('balance') || h.includes('bal'));
  const amountCol = headers.findIndex((h) => (h.includes('amount') || h.includes('amt')) && !h.includes('with') && !h.includes('dep'));

  const extractedRows: ParsedStatementRow[] = [];

  for (let r = headerRowIndex + 1; r < rawMatrix.length; r++) {
    const row = rawMatrix[r];
    if (!row || row.length === 0 || row.every((c) => String(c).trim() === '')) continue;

    const rawDate = dateCol !== -1 ? row[dateCol] : null;
    const parsedDate = parseDateValue(rawDate);
    if (!parsedDate) continue; // Skip footer / non-transaction rows

    const description = descCol !== -1 ? String(row[descCol]).trim() : 'Statement Transaction';
    if (!description || description.toLowerCase().includes('total') || description.toLowerCase().includes('opening balance')) {
      continue;
    }

    const referenceNumber = refCol !== -1 && row[refCol] ? String(row[refCol]).trim() : null;

    let debitPaise = 0n;
    let creditPaise = 0n;

    if (debitCol !== -1 && row[debitCol] !== undefined && row[debitCol] !== '') {
      debitPaise = parseAmountToPaise(row[debitCol]);
    }

    if (creditCol !== -1 && row[creditCol] !== undefined && row[creditCol] !== '') {
      creditPaise = parseAmountToPaise(row[creditCol]);
    }

    // Single amount column with Type or negative value
    if (debitPaise === 0n && creditPaise === 0n && amountCol !== -1 && row[amountCol] !== undefined) {
      const val = parseAmountToPaise(row[amountCol]);
      const rawStr = String(row[amountCol]).trim();
      if (rawStr.startsWith('-') || rawStr.toLowerCase().includes('dr')) {
        debitPaise = val < 0n ? -val : val;
      } else {
        creditPaise = val < 0n ? -val : val;
      }
    }

    if (debitPaise === 0n && creditPaise === 0n) continue;

    let balancePaise: bigint | null = null;
    if (balanceCol !== -1 && row[balanceCol] !== undefined && row[balanceCol] !== '') {
      balancePaise = parseAmountToPaise(row[balanceCol]);
    }

    extractedRows.push({
      rawRowIndex: r,
      date: parsedDate.toISOString(),
      description,
      referenceNumber,
      debitAmountPaise: debitPaise,
      creditAmountPaise: creditPaise,
      balancePaise,
    });
  }

  return {
    detectedBank,
    totalExtracted: extractedRows.length,
    rows: extractedRows,
  };
}

function parseDateValue(value: any): Date | null {
  if (!value) return null;

  if (value instanceof Date && !isNaN(value.getTime())) {
    return value;
  }

  const str = String(value).trim();
  if (!str) return null;

  // Formats: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD, DD-MMM-YY (e.g. 09-Nov-26)
  const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10) - 1;
    let year = parseInt(dmyMatch[3], 10);
    if (year < 100) year += 2000;
    const d = new Date(year, month, day);
    return isNaN(d.getTime()) ? null : d;
  }

  // DD-MMM-YYYY or DD-MMM-YY e.g. 09-Nov-2026
  const monthMap: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
  };
  const mmmMatch = str.match(/^(\d{1,2})[-/ ]([A-Za-z]{3})[-/ ](\d{2,4})/);
  if (mmmMatch) {
    const day = parseInt(mmmMatch[1], 10);
    const mStr = mmmMatch[2].toLowerCase();
    const month = monthMap[mStr];
    let year = parseInt(mmmMatch[3], 10);
    if (year < 100) year += 2000;
    if (month !== undefined) {
      const d = new Date(year, month, day);
      return isNaN(d.getTime()) ? null : d;
    }
  }

  const isoAttempt = new Date(str);
  return isNaN(isoAttempt.getTime()) ? null : isoAttempt;
}

function parseAmountToPaise(val: any): bigint {
  if (val === null || val === undefined) return 0n;
  const str = String(val).replace(/,/g, '').replace(/[^\d.-]/g, '').trim();
  if (!str) return 0n;

  try {
    const num = parseFloat(str);
    if (isNaN(num)) return 0n;
    return BigInt(Math.round(num * 100));
  } catch {
    return 0n;
  }
}
