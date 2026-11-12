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

const BANK_ALIASES: Record<string, string[]> = {
  sbi: ['state bank', 'state bank of india', 'sbi', 'sbiinb'],
  hdfc: ['hdfc', 'hdfc bank', 'hdfcbk'],
  icici: ['icici', 'icici bank', 'icicib'],
  axis: ['axis', 'axis bank', 'axisbk'],
  kotak: ['kotak', 'kotak mahindra', 'kotak bank', 'kotakb'],
  indian: ['indian', 'indian bank', 'indbnk'],
  pnb: ['pnb', 'punjab national', 'punjab national bank'],
  bob: ['bob', 'bank of baroda', 'baroda'],
  canara: ['canara', 'canara bank'],
  union: ['union', 'union bank', 'union bank of india'],
  yes: ['yes', 'yes bank'],
  indusind: ['indusind', 'indusind bank'],
  idfc: ['idfc', 'idfc first', 'idfc bank'],
  federal: ['federal', 'federal bank'],
  ippb: ['ippb', 'india post', 'india post payments bank', 'post bank', 'postbank', 'ippbmb'],
};

function matchesBankName(accountBankName: string, accountNickname: string, incomingBankName: string): boolean {
  const accBank = accountBankName.toLowerCase().trim();
  const accNick = accountNickname.toLowerCase().trim();
  const incoming = incomingBankName.toLowerCase().trim();

  if (!incoming || incoming === 'bank account' || incoming === 'google pay' || incoming === 'phonepe' || incoming === 'paytm' || incoming === 'upi app') {
    return false;
  }

  if (accBank.includes(incoming) || incoming.includes(accBank) || accNick.includes(incoming) || incoming.includes(accNick)) {
    return true;
  }

  for (const aliases of Object.values(BANK_ALIASES)) {
    const accMatches = aliases.some((a) => accBank.includes(a) || accNick.includes(a));
    const incMatches = aliases.some((a) => incoming.includes(a));
    if (accMatches && incMatches) {
      return true;
    }
  }

  return false;
}

const DEFAULT_UPI_SETTING_KEY = 'DEFAULT_UPI_ACCOUNT_ID';
const CROSS_SOURCE_MERGE_WINDOW_MS = 15 * 60 * 1000;

export async function getMobileSettings(userId: string) {
  const setting = await prisma.appSetting.findUnique({
    where: { userId_key: { userId, key: DEFAULT_UPI_SETTING_KEY } },
  });
  return {
    defaultUpiAccountId: setting?.value || null,
  };
}

export async function updateMobileSettings(params: { userId: string; defaultUpiAccountId: string | null }) {
  const { userId, defaultUpiAccountId } = params;
  if (!defaultUpiAccountId) {
    await prisma.appSetting.deleteMany({
      where: { userId, key: DEFAULT_UPI_SETTING_KEY },
    });
    return { defaultUpiAccountId: null };
  }

  const acc = await prisma.bankAccount.findFirst({
    where: { id: defaultUpiAccountId, userId, status: 'ACTIVE' },
  });
  if (!acc) {
    throw new Error('Selected default UPI account not found or inactive');
  }

  await prisma.appSetting.upsert({
    where: { userId_key: { userId, key: DEFAULT_UPI_SETTING_KEY } },
    update: { value: acc.id },
    create: { userId, key: DEFAULT_UPI_SETTING_KEY, value: acc.id },
  });

  return { defaultUpiAccountId: acc.id };
}

function resolveTargetAccount<T extends { id: string; bankName: string; accountNickname: string; lastFourDigits: string | null; accountType: AccountType }>(
  userAccounts: T[],
  item: { bankName: string; accountLastFour?: string | null; description: string; rawSnippet?: string | null; sourceType: string },
  defaultUpiAccountId?: string | null
): T {
  // 1. Exact/alias match on BOTH last 4 digits and bank name
  if (item.accountLastFour) {
    const exactMatch = userAccounts.find(
      (acc) =>
        acc.lastFourDigits === item.accountLastFour &&
        matchesBankName(acc.bankName, acc.accountNickname, item.bankName)
    );
    if (exactMatch) return exactMatch;

    // 2. Match by last 4 digits alone
    const lastFourMatch = userAccounts.find((acc) => acc.lastFourDigits === item.accountLastFour);
    if (lastFourMatch) return lastFourMatch;
  }

  // 3. Match by bank name / aliases
  const bankMatch = userAccounts.find((acc) =>
    matchesBankName(acc.bankName, acc.accountNickname, item.bankName)
  );
  if (bankMatch) return bankMatch;

  // 4. Inspect description / rawSnippet for any of user's account lastFourDigits or bank names
  const haystack = `${item.description} ${item.rawSnippet || ''}`.toLowerCase();
  const snippetDigitMatch = userAccounts.find(
    (acc) => acc.lastFourDigits && haystack.includes(acc.lastFourDigits)
  );
  if (snippetDigitMatch) return snippetDigitMatch;

  const snippetBankMatch = userAccounts.find((acc) =>
    matchesBankName(acc.bankName, acc.accountNickname, haystack)
  );
  if (snippetBankMatch) return snippetBankMatch;

  // 5. Use user-configured Default UPI Account for bankless UPI notifications (e.g. GPay -> Post Bank)
  if (defaultUpiAccountId) {
    const preferred = userAccounts.find((acc) => acc.id === defaultUpiAccountId);
    if (preferred) return preferred;
  }

  // 6. Fallback to primary non-cash bank account
  return userAccounts.find((acc) => acc.accountType !== AccountType.CASH) || userAccounts[0];
}

export async function batchSyncMobileTransactions(params: {
  userId: string;
  data: BatchSyncInput;
  ipAddress?: string;
  userAgent?: string;
}) {
  const { userId, data, ipAddress, userAgent } = params;

  // 1. Validate or auto-register authenticated device
  let device = await prisma.device.findUnique({
    where: { deviceFingerprint: data.deviceFingerprint },
  });

  if (device && device.userId === userId && !device.isActive) {
    throw new Error('Device has been revoked.');
  }

  if (!device) {
    device = await prisma.device.create({
      data: {
        userId,
        deviceName: 'Android Companion',
        deviceFingerprint: data.deviceFingerprint,
        isActive: true,
      },
    });
  } else if (device.userId !== userId) {
    device = await prisma.device.update({
      where: { id: device.id },
      data: { userId, isActive: true, updatedAt: new Date() },
    });
  }

  // Fetch user accounts, categories, and default UPI routing preference
  const [userAccounts, userCategories, mobileSettings] = await Promise.all([
    prisma.bankAccount.findMany({ where: { userId, status: 'ACTIVE' }, orderBy: { createdAt: 'asc' } }),
    prisma.category.findMany({ where: { userId } }),
    getMobileSettings(userId),
  ]);

  if (userAccounts.length === 0) {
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

      // 3. Resolve Target Account (alias-aware matching by last 4 digits, bank name, snippet, or default UPI account)
      const targetAccount = resolveTargetAccount(userAccounts, item, mobileSettings.defaultUpiAccountId);

      // Ensure transaction type aligns with direction (CREDIT -> INCOME unless explicit REFUND/TRANSFER)
      const effectiveType: TransactionType =
        item.direction === 'CREDIT' && item.type === 'EXPENSE'
          ? TransactionType.INCOME
          : (item.type as TransactionType);

      const amountPaise = toPaise(item.amount);
      const txDate = new Date(item.transactionDate);
      const incomingSourceType =
        item.sourceType === 'BANK_SMS' ? TransactionSourceType.BANK_SMS : TransactionSourceType.UPI_NOTIFICATION;
      const oppositeSourceType =
        incomingSourceType === TransactionSourceType.BANK_SMS
          ? TransactionSourceType.UPI_NOTIFICATION
          : TransactionSourceType.BANK_SMS;

      // 3b. Cross-source smart merge (prevent double-counting when BOTH GPay notification and Bank SMS arrive)
      const windowStart = new Date(txDate.getTime() - CROSS_SOURCE_MERGE_WINDOW_MS);
      const windowEnd = new Date(txDate.getTime() + CROSS_SOURCE_MERGE_WINDOW_MS);
      const crossSourceCandidates = await prisma.financialTransaction.findMany({
        where: {
          userId,
          amountPaise,
          direction: item.direction as TransactionDirection,
          isReversal: false,
          source: oppositeSourceType,
          transactionDate: { gte: windowStart, lte: windowEnd },
        },
        include: { sources: true },
        orderBy: { transactionDate: 'desc' },
      });

      const pairedTx = crossSourceCandidates.find(
        (cand) => !cand.sources.some((s) => s.sourceType === incomingSourceType)
      );

      if (pairedTx) {
        await prisma.$transaction(async (tx) => {
          await tx.transactionSource.create({
            data: {
              transactionId: pairedTx.id,
              sourceType: incomingSourceType,
              rawContent: item.rawSnippet?.trim() || null,
              sender: item.bankName,
              deduplicationHash: item.deduplicationHash,
            },
          });

          if (incomingSourceType === TransactionSourceType.BANK_SMS) {
            // Bank SMS is authoritative on which exact bank account (e.g. Indian Bank vs Post Bank) and UTR Ref
            const shouldMoveAccount = pairedTx.accountId !== targetAccount.id;
            await tx.financialTransaction.update({
              where: { id: pairedTx.id },
              data: {
                ...(shouldMoveAccount ? { accountId: targetAccount.id } : {}),
                ...(item.referenceNumber?.trim() && !pairedTx.referenceNumber
                  ? { referenceNumber: item.referenceNumber.trim() }
                  : {}),
                ...(!pairedTx.merchant && item.merchant?.trim()
                  ? { merchant: item.merchant.trim() }
                  : {}),
                source: TransactionSourceType.BANK_SMS,
                notes: 'Merged UPI notification + Bank SMS',
              },
            });

            if (shouldMoveAccount) {
              await tx.ledgerEntry.updateMany({
                where: {
                  transactionId: pairedTx.id,
                  accountId: pairedTx.accountId,
                },
                data: { accountId: targetAccount.id },
              });
            }
          } else if (!pairedTx.merchant && item.merchant?.trim()) {
            // UPI notification arrived after Bank SMS: enrich merchant if SMS lacked a clean payee name
            await tx.financialTransaction.update({
              where: { id: pairedTx.id },
              data: { merchant: item.merchant.trim() },
            });
          }
        });

        duplicateCount++;
        syncResults.push({
          clientQueueId: item.clientQueueId,
          status: 'DUPLICATE',
          transactionId: pairedTx.id,
          reason:
            incomingSourceType === TransactionSourceType.BANK_SMS
              ? 'Merged Bank SMS into existing UPI alert and verified target bank account'
              : 'Matched existing Bank SMS transaction within 15m window',
        });
        continue;
      }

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
            type: effectiveType,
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
        if (effectiveType === TransactionType.EXPENSE) {
          // Account Credit (reduces asset or increases credit card liability)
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
        } else if (effectiveType === TransactionType.INCOME || effectiveType === TransactionType.REFUND) {
          // Account Debit (increases asset or decreases credit card liability)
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
