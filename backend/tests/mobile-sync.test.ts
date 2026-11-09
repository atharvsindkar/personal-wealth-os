import { describe, it, expect } from 'vitest';
import { registerDeviceSchema, batchSyncSchema } from '../src/validations/mobile.validation.js';

describe('Android Mobile Sync Engine & Deduplication (mobile-sync.test.ts)', () => {
  it('validates device registration payload strictly', () => {
    const valid = registerDeviceSchema.safeParse({
      deviceName: 'Pixel 9 Pro',
      deviceModel: 'Google Pixel 9 Pro (Android 15)',
      deviceFingerprint: 'a1b2c3d4e5f67890123456789abcdef0',
      androidId: '9774d56d682e549c',
    });

    expect(valid.success).toBe(true);

    const invalid = registerDeviceSchema.safeParse({
      deviceName: '',
      deviceFingerprint: 'too-short',
    });

    expect(invalid.success).toBe(false);
  });

  it('validates batch sync payload containing parsed SMS and UPI notifications', () => {
    const validBatch = batchSyncSchema.safeParse({
      deviceFingerprint: 'a1b2c3d4e5f67890123456789abcdef0',
      items: [
        {
          clientQueueId: 'local-queue-uuid-1',
          bankName: 'HDFC Bank',
          accountLastFour: '4421',
          amount: '450.00',
          direction: 'CREDIT',
          type: 'EXPENSE',
          transactionDate: '2026-11-09T10:30:00.000Z',
          description: 'Swiggy food order UPI payment',
          merchant: 'Swiggy',
          paymentMethod: 'UPI',
          referenceNumber: 'UPI/4321098765/SWIGGY',
          sourceType: 'BANK_SMS',
          deduplicationHash: 'hash-hdfc-4421-45000-20261109-upi4321098765',
          rawSnippet: 'Rs 450 debited from HDFC Bank A/c 4421 to Swiggy via UPI',
        },
        {
          clientQueueId: 'local-queue-uuid-2',
          bankName: 'Google Pay',
          accountLastFour: null,
          amount: '120.00',
          direction: 'CREDIT',
          type: 'EXPENSE',
          transactionDate: '2026-11-09T11:00:00.000Z',
          description: 'Paid to Chai Point',
          merchant: 'Chai Point',
          paymentMethod: 'UPI',
          referenceNumber: 'UPI/9876543210/CHAI',
          sourceType: 'UPI_NOTIFICATION',
          deduplicationHash: 'hash-gpay-12000-20261109-chaipoint',
          rawSnippet: 'You paid Rs 120 to Chai Point on Google Pay',
        },
      ],
    });

    expect(validBatch.success).toBe(true);
  });

  it('generates consistent deduplication hash across varying formatting', () => {
    // Deduplication hash formula test
    const generateHash = (ref: string, amountPaise: bigint, account: string) => {
      return `${ref.trim().toUpperCase()}_${amountPaise}_${account.trim()}`;
    };

    const hash1 = generateHash('UPI/123456/PAYTM', 50000n, '4421');
    const hash2 = generateHash('upi/123456/paytm ', 50000n, '4421');

    expect(hash1).toBe(hash2);
  });
});
