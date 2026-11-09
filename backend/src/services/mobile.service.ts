import { prisma } from '../config/prisma.js';
import {
  TransactionDirection,
  TransactionType,
  PaymentMethod,
  TransactionSourceType,
  TransactionStatus,
  AccountType,
} from '@prisma/client';
import { toPaise } from '../utils/money.js';
import { suggestCategory } from './category.service.js';
import { logAudit } from './audit.service.js';
import { RegisterDeviceInput, BatchSyncInput } from '../validations/mobile.validation.js';

export async function registerDevice(params: {
  userId: string;
  data: RegisterDeviceInput;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, data, ipAddress, userAgent } = params;

  const device = await prisma.device.upsert({
    where: { deviceFingerprint: data.deviceFingerprint },
    update: {
      userId,
      deviceName: data.deviceName.trim(),
      deviceModel: data.deviceModel?.trim() || null,
      androidId: data.androidId?.trim() || null,
      fcmToken: data.fcmToken?.trim() || null,
      isActive: true,
      updatedAt: new Date(),
    },
    create: {
      userId,
      deviceName: data.deviceName.trim(),
      deviceModel: data.deviceModel?.trim() || null,
      deviceFingerprint: data.deviceFingerprint,
      androidId: data.androidId?.trim() || null,
      fcmToken: data.fcmToken?.trim() || null,
      isActive: true,
    },
  });

  await logAudit({
    userId,
    action: 'REGISTER_MOBILE_DEVICE',
    entityType: 'Device',
    entityId: device.id,
    newValues: {
      deviceName: device.deviceName,
      deviceFingerprint: device.deviceFingerprint,
    },
    ipAddress,
    userAgent,
  });

  return device;
}

export async function batchSyncMobileTransactions(params: {
  userId: string;
  data: BatchSyncInput;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, data, ipAddress, userAgent } = params;

  // 1. Validate device is registered
  const device = await prisma.device.findFirst({
    where: { deviceFingerprint: data.deviceFingerprint, userId, isActive: true },
  });

  if (!device) {
    throw new Error('Device is not registered or has been revoked.');
  }

  // Fetch user accounts and categories for mapping
  const [userAccounts, userCategories] = await Promise.all([
    prisma.bankAccount.findMany({ where: { userId, status: 'ACTIVE' } }),
    prisma.category.findMany({ where: { userId } }),
  ]);

  const defaultAccount = userAccounts[0];
  if (!defaultAccount) {
    throw new Error('No active bank accounts found. Please configure an account first.');
  }

  const syncResults: {
    clientQueueId: string;
    status: 'SYNCED' | 'DUPLICATE' | 'FAILED';
    transactionId?: string;
    reason?: string;
  }[] = [];

  let syncedCount = 0;
  let duplicateCount = 0;

  for (const item of data.items) {
    try {
      // 2. Check Deduplication Hash
      const existingSource = await prisma.transactionSource.findFirst({
        where: { deduplicationHash: item.deduplicationHash },
      });

      if (existingSource) {
        duplicateCount++;
        syncResults.push({
          clientQueueId: item.clientQueueId,
          status: 'DUPLICATE',
          transactionId: existingSource.transactionId,
          reason: 'Identical deduplication hash already recorded',
        });
        continue;
      }

      // Check Reference Number duplicate
      if (item.referenceNumber && item.referenceNumber.trim()) {
        const refMatch = await prisma.financialTransaction.findFirst({
          where: { userId, referenceNumber: item.referenceNumber.trim() },
        });

        if (refMatch) {
          duplicateCount++;
          syncResults.push({
            clientQueueId: item.clientQueueId,
            status: 'DUPLICATE',
            transactionId: refMatch.id,
            reason: `Transaction with reference number ${item.referenceNumber} already exists`,
          });
          continue;
        }
      }

      // 3. Resolve Target Account (match by last 4 digits and bank name)
      let targetAccount = userAccounts.find(
        (acc) =>
          item.accountLastFour &&
          acc.lastFourDigits === item.accountLastFour &&
          acc.bankName.toLowerCase().includes(item.bankName.toLowerCase())
      );

      if (!targetAccount && item.accountLastFour) {
        targetAccount = userAccounts.find((acc) => acc.lastFourDigits === item.accountLastFour);
      }

      if (!targetAccount) {
        targetAccount = defaultAccount;
      }

      const amountPaise = toPaise(item.amount);
      const txDate = new Date(item.transactionDate);

      // Auto-suggest category
      const categoryId =
        suggestCategory(item.merchant || item.description, userCategories) || undefined;

      // 4. Atomic transaction & balanced ledger creation
      const createdTx = await prisma.$transaction(async (tx) => {
        const ft = await tx.financialTransaction.create({
          data: {
            userId,
            accountId: targetAccount.id,
            amountPaise,
            direction: item.direction as TransactionDirection,
            type: item.type as TransactionType,
            transactionDate: txDate,
            description: item.description.trim(),
            merchant: item.merchant?.trim() || null,
            categoryId: categoryId || null,
            paymentMethod: item.paymentMethod as PaymentMethod,
            referenceNumber: item.referenceNumber?.trim() || null,
            source: item.sourceType === 'BANK_SMS' ? TransactionSourceType.BANK_SMS : TransactionSourceType.UPI_NOTIFICATION,
            status: TransactionStatus.VERIFIED,
            notes: `Auto-synced from mobile (${item.sourceType})`,
          },
        });

        // Record TransactionSource with deduplication hash
        await tx.transactionSource.create({
          data: {
            transactionId: ft.id,
            sourceType: item.sourceType === 'BANK_SMS' ? TransactionSourceType.BANK_SMS : TransactionSourceType.UPI_NOTIFICATION,
            rawContent: item.rawSnippet?.trim() || null,
            sender: item.bankName,
            deduplicationHash: item.deduplicationHash,
          },
        });

        // Double-entry ledger entries
        if (item.type === 'EXPENSE') {
          // Account Credit (reduces asset)
          await tx.ledgerEntry.create({
            data: {
              transactionId: ft.id,
              accountId: targetAccount.id,
              direction: TransactionDirection.CREDIT,
              amountPaise,
              description: `Expense: ${ft.description}`,
              entryDate: txDate,
            },
          });

          // Category Debit (increases expense)
          await tx.ledgerEntry.create({
            data: {
              transactionId: ft.id,
              categoryId: categoryId || null,
              direction: TransactionDirection.DEBIT,
              amountPaise,
              description: `Expense allocation: ${ft.description}`,
              entryDate: txDate,
            },
          });
        } else if (item.type === 'INCOME') {
          // Account Debit (increases asset)
          await tx.ledgerEntry.create({
            data: {
              transactionId: ft.id,
              accountId: targetAccount.id,
              direction: TransactionDirection.DEBIT,
              amountPaise,
              description: `Income: ${ft.description}`,
              entryDate: txDate,
            },
          });

          // Income Category Credit (increases income)
          await tx.ledgerEntry.create({
            data: {
              transactionId: ft.id,
              categoryId: categoryId || null,
              direction: TransactionDirection.CREDIT,
              amountPaise,
              description: `Income recognition: ${ft.description}`,
              entryDate: txDate,
            },
          });
        } else {
          // Adjustment / Other
          await tx.ledgerEntry.create({
            data: {
              transactionId: ft.id,
              accountId: targetAccount.id,
              direction: item.direction as TransactionDirection,
              amountPaise,
              description: ft.description,
              entryDate: txDate,
            },
          });

          const opposite =
            item.direction === 'DEBIT' ? TransactionDirection.CREDIT : TransactionDirection.DEBIT;

          await tx.ledgerEntry.create({
            data: {
              transactionId: ft.id,
              direction: opposite,
              amountPaise,
              description: `Balancing: ${ft.description}`,
              entryDate: txDate,
            },
          });
        }

        return ft;
      });

      syncedCount++;
      syncResults.push({
        clientQueueId: item.clientQueueId,
        status: 'SYNCED',
        transactionId: createdTx.id,
      });
    } catch (err: any) {
      syncResults.push({
        clientQueueId: item.clientQueueId,
        status: 'FAILED',
        reason: err.message || 'Processing failed',
      });
    }
  }

  // Update device sync timestamp
  await prisma.device.update({
    where: { id: device.id },
    data: { lastSyncAt: new Date() },
  });

  return {
    syncedCount,
    duplicateCount,
    totalReceived: data.items.length,
    results: syncResults,
  };
}

export async function getSyncStatus(userId: string) {
  const devices = await prisma.device.findMany({
    where: { userId },
    orderBy: { lastSyncAt: 'desc' },
  });

  const totalSynced = await prisma.transactionSource.count({
    where: {
      transaction: { userId },
    },
  });

  return {
    devices,
    totalSyncedTransactions: totalSynced,
  };
}
