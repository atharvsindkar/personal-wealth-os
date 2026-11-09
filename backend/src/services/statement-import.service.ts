import { prisma } from '../config/prisma.js';
import {
  TransactionDirection,
  TransactionType,
  PaymentMethod,
  TransactionSourceType,
  TransactionStatus,
  ImportStatus,
} from '@prisma/client';
import { parseStatementBuffer, ParsedStatementRow } from './statement-parser.service.js';
import { formatINR } from '../utils/money.js';
import { suggestCategory } from './category.service.js';
import { logAudit } from './audit.service.js';
import { calculateAccountBalance } from './ledger.service.js';

export interface PreviewRow {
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

export async function parseAndPreviewStatement(params: {
  userId: string;
  accountId: string;
  fileBuffer: Buffer;
  fileName: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, accountId, fileBuffer, fileName, ipAddress, userAgent } = params;

  // Validate account
  const account = await prisma.bankAccount.findFirst({
    where: { id: accountId, userId, status: 'ACTIVE' },
  });

  if (!account) throw new Error('Bank account not found or is inactive.');

  // Parse statement
  const parseResult = parseStatementBuffer(fileBuffer, fileName);
  if (parseResult.rows.length === 0) {
    throw new Error(
      parseResult.warningMessage || 'No transactions could be extracted from this statement.'
    );
  }

  // Fetch user categories & existing transactions for duplicate detection
  const [categories, existingTxs] = await Promise.all([
    prisma.category.findMany({ where: { userId } }),
    prisma.financialTransaction.findMany({
      where: { userId, accountId },
      select: {
        id: true,
        referenceNumber: true,
        amountPaise: true,
        direction: true,
        transactionDate: true,
        description: true,
      },
    }),
  ]);

  let newRowsCount = 0;
  let duplicateRowsCount = 0;
  let totalDebitPaise = 0n;
  let totalCreditPaise = 0n;

  const previewRows: PreviewRow[] = [];

  for (let i = 0; i < parseResult.rows.length; i++) {
    const row = parseResult.rows[i];
    const isDebit = row.debitAmountPaise > 0n;
    const amountPaise = isDebit ? row.debitAmountPaise : row.creditAmountPaise;
    const direction: TransactionDirection = isDebit ? 'DEBIT' : 'CREDIT';

    if (isDebit) totalDebitPaise += amountPaise;
    else totalCreditPaise += amountPaise;

    // Check Duplicate
    let isDuplicate = false;
    let duplicateReason: string | undefined = undefined;
    let existingTxId: string | undefined = undefined;

    // 1. Check exact reference number match
    if (row.referenceNumber && row.referenceNumber.trim()) {
      const match = existingTxs.find(
        (t) => t.referenceNumber && t.referenceNumber.trim() === row.referenceNumber!.trim()
      );
      if (match) {
        isDuplicate = true;
        duplicateReason = `Matched existing reference number (${row.referenceNumber})`;
        existingTxId = match.id;
      }
    }

    // 2. Check exact date + amount + direction match
    if (!isDuplicate) {
      const rowDateStr = row.date.split('T')[0];
      const match = existingTxs.find((t) => {
        const tDateStr = t.transactionDate.toISOString().split('T')[0];
        return (
          tDateStr === rowDateStr &&
          t.amountPaise === amountPaise &&
          t.direction === direction
        );
      });

      if (match) {
        isDuplicate = true;
        duplicateReason = `Existing transaction on same date (${rowDateStr}) with identical amount`;
        existingTxId = match.id;
      }
    }

    if (isDuplicate) {
      duplicateRowsCount++;
    } else {
      newRowsCount++;
    }

    // Auto-suggest category
    const catId = suggestCategory(row.description, categories);
    const catName = categories.find((c) => c.id === catId)?.name || 'Uncategorized';

    previewRows.push({
      index: i,
      date: row.date,
      description: row.description,
      referenceNumber: row.referenceNumber,
      direction,
      amountPaise: amountPaise.toString(),
      amountFormatted: formatINR(amountPaise),
      suggestedCategoryId: catId,
      suggestedCategoryName: catName,
      isDuplicate,
      duplicateReason,
      existingTransactionId: existingTxId,
    });
  }

  // Create StatementImport record in PARSED state
  const statementImport = await prisma.statementImport.create({
    data: {
      userId,
      accountId,
      fileName,
      fileFormat: fileName.split('.').pop()?.toUpperCase() || 'CSV',
      totalRows: parseResult.rows.length,
      importedRows: 0,
      duplicateRows: duplicateRowsCount,
      status: ImportStatus.PARSED,
      metadataJson: JSON.stringify({
        detectedBank: parseResult.detectedBank,
        previewRows,
      }),
    },
  });

  await logAudit({
    userId,
    action: 'PREVIEW_STATEMENT_IMPORT',
    entityType: 'StatementImport',
    entityId: statementImport.id,
    newValues: {
      fileName,
      totalRows: parseResult.rows.length,
      duplicateRows: duplicateRowsCount,
      newRows: newRowsCount,
    },
    ipAddress,
    userAgent,
  });

  return {
    importId: statementImport.id,
    fileName,
    detectedBank: parseResult.detectedBank,
    accountNickname: account.accountNickname,
    totalRows: parseResult.rows.length,
    newRowsCount,
    duplicateRowsCount,
    totalDebitFormatted: formatINR(totalDebitPaise),
    totalCreditFormatted: formatINR(totalCreditPaise),
    previewRows,
  };
}

export async function confirmStatementImport(params: {
  userId: string;
  importId: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, importId, ipAddress, userAgent } = params;

  const importRecord = await prisma.statementImport.findFirst({
    where: { id: importId, userId },
    include: { account: true },
  });

  if (!importRecord) throw new Error('Statement import record not found.');
  if (importRecord.status === ImportStatus.CONFIRMED) {
    throw new Error('This statement import has already been confirmed.');
  }

  const metadata = JSON.parse(importRecord.metadataJson || '{}');
  const previewRows: PreviewRow[] = metadata.previewRows || [];

  const rowsToImport = previewRows.filter((r) => !r.isDuplicate);

  // Execute confirmation in a database transaction
  const result = await prisma.$transaction(async (tx) => {
    let imported = 0;

    for (const r of rowsToImport) {
      const amountPaise = BigInt(r.amountPaise);
      const txDate = new Date(r.date);
      const isDebit = r.direction === 'DEBIT';

      const createdTx = await tx.financialTransaction.create({
        data: {
          userId,
          accountId: importRecord.accountId,
          amountPaise,
          direction: r.direction as TransactionDirection,
          type: isDebit ? TransactionType.EXPENSE : TransactionType.INCOME,
          transactionDate: txDate,
          description: r.description.trim(),
          categoryId: r.suggestedCategoryId || null,
          paymentMethod: PaymentMethod.NET_BANKING,
          referenceNumber: r.referenceNumber?.trim() || null,
          source: TransactionSourceType.BANK_STATEMENT,
          status: TransactionStatus.VERIFIED,
          notes: `Imported from statement: ${importRecord.fileName}`,
        },
      });

      // Post Double-Entry Ledger Entries
      if (isDebit) {
        // Outflow from account (Credit reduces asset)
        await tx.ledgerEntry.create({
          data: {
            transactionId: createdTx.id,
            accountId: importRecord.accountId,
            direction: TransactionDirection.CREDIT,
            amountPaise,
            description: `Statement debit: ${createdTx.description}`,
            entryDate: txDate,
          },
        });

        // Expense category (Debit increases expense)
        await tx.ledgerEntry.create({
          data: {
            transactionId: createdTx.id,
            categoryId: r.suggestedCategoryId || null,
            direction: TransactionDirection.DEBIT,
            amountPaise,
            description: `Expense allocation: ${createdTx.description}`,
            entryDate: txDate,
          },
        });
      } else {
        // Inflow to account (Debit increases asset)
        await tx.ledgerEntry.create({
          data: {
            transactionId: createdTx.id,
            accountId: importRecord.accountId,
            direction: TransactionDirection.DEBIT,
            amountPaise,
            description: `Statement credit: ${createdTx.description}`,
            entryDate: txDate,
          },
        });

        // Income category (Credit increases equity/income)
        await tx.ledgerEntry.create({
          data: {
            transactionId: createdTx.id,
            categoryId: r.suggestedCategoryId || null,
            direction: TransactionDirection.CREDIT,
            amountPaise,
            description: `Income recognition: ${createdTx.description}`,
            entryDate: txDate,
          },
        });
      }

      imported++;
    }

    // Update statement import status
    await tx.statementImport.update({
      where: { id: importRecord.id },
      data: {
        status: ImportStatus.CONFIRMED,
        importedRows: imported,
      },
    });

    return { imported };
  });

  const updatedBalance = await calculateAccountBalance(importRecord.accountId);

  await logAudit({
    userId,
    action: 'CONFIRM_STATEMENT_IMPORT',
    entityType: 'StatementImport',
    entityId: importRecord.id,
    newValues: {
      importedRows: result.imported,
      currentBalanceFormatted: formatINR(updatedBalance.currentBalancePaise),
    },
    ipAddress,
    userAgent,
  });

  return {
    importId: importRecord.id,
    fileName: importRecord.fileName,
    importedRows: result.imported,
    duplicateRowsSkipped: importRecord.duplicateRows,
    updatedAccountBalance: formatINR(updatedBalance.currentBalancePaise),
  };
}

export async function listStatementImports(userId: string, accountId?: string) {
  const imports = await prisma.statementImport.findMany({
    where: {
      userId,
      ...(accountId ? { accountId } : {}),
    },
    include: {
      account: { select: { id: true, accountNickname: true, bankName: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return imports.map((imp) => ({
    id: imp.id,
    fileName: imp.fileName,
    fileFormat: imp.fileFormat,
    accountNickname: imp.account.accountNickname,
    bankName: imp.account.bankName,
    totalRows: imp.totalRows,
    importedRows: imp.importedRows,
    duplicateRows: imp.duplicateRows,
    status: imp.status,
    createdAt: imp.createdAt.toISOString(),
  }));
}

export async function getStatementImportDetails(userId: string, importId: string) {
  const record = await prisma.statementImport.findFirst({
    where: { id: importId, userId },
    include: { account: true },
  });

  if (!record) throw new Error('Statement import not found');

  const metadata = JSON.parse(record.metadataJson || '{}');

  return {
    ...record,
    detectedBank: metadata.detectedBank || 'Unknown',
    previewRows: metadata.previewRows || [],
  };
}
