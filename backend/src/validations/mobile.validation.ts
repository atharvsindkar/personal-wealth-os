import { z } from 'zod';
import { TransactionDirectionEnum, TransactionTypeEnum, PaymentMethodEnum } from './transaction.validation.js';

export const registerDeviceSchema = z.object({
  deviceName: z.string().min(1).max(100),
  deviceModel: z.string().max(100).optional().nullable(),
  deviceFingerprint: z.string().min(16).max(128),
  androidId: z.string().max(64).optional().nullable(),
  fcmToken: z.string().max(255).optional().nullable(),
});

export const syncItemSchema = z.object({
  clientQueueId: z.string().min(1).max(64),
  bankName: z.string().min(1).max(100),
  accountLastFour: z.string().regex(/^\d{4}$/).optional().nullable(),
  amount: z.union([z.number(), z.string()]).refine((val) => {
    const num = Number(String(val).trim());
    return !isNaN(num) && num > 0;
  }, 'Amount must be positive'),
  direction: TransactionDirectionEnum,
  type: TransactionTypeEnum.default('EXPENSE'),
  transactionDate: z.string(),
  description: z.string().min(1).max(255),
  merchant: z.string().max(100).optional().nullable(),
  paymentMethod: PaymentMethodEnum.default('UPI'),
  referenceNumber: z.string().max(100).optional().nullable(),
  sourceType: z.enum(['BANK_SMS', 'UPI_NOTIFICATION']),
  deduplicationHash: z.string().min(16).max(128),
  rawSnippet: z.string().max(255).optional().nullable(),
});

export const batchSyncSchema = z.object({
  deviceFingerprint: z.string().min(16).max(128),
  items: z.array(syncItemSchema).max(100),
});

export type RegisterDeviceInput = z.infer<typeof registerDeviceSchema>;
export type SyncItemInput = z.infer<typeof syncItemSchema>;
export type BatchSyncInput = z.infer<typeof batchSyncSchema>;
