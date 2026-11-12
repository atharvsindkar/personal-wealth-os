import { z } from 'zod';

export const TransactionTypeEnum = z.enum([
  'INCOME',
  'EXPENSE',
  'INTERNAL_TRANSFER',
  'REFUND',
  'INVESTMENT',
  'LOAN_REPAYMENT',
  'ASSET_PURCHASE',
  'ASSET_SALE',
  'INTEREST_RECEIVED',
  'BANK_CHARGES',
  'ADJUSTMENT',
]);

export const TransactionDirectionEnum = z.enum(['DEBIT', 'CREDIT']);

export const PaymentMethodEnum = z.enum([
  'UPI',
  'NET_BANKING',
  'DEBIT_CARD',
  'CREDIT_CARD',
  'CASH',
  'CHEQUE',
  'NEFT_RTGS',
  'OTHER',
]);

export const TransactionStatusEnum = z.enum([
  'DETECTED',
  'NEEDS_REVIEW',
  'MATCHED',
  'VERIFIED',
  'REJECTED',
]);

export const createTransactionSchema = z.object({
  accountId: z.string().uuid('Invalid account ID'),
  amount: z
    .union([z.number(), z.string()])
    .refine((val) => {
      const num = Number(String(val).trim());
      return !isNaN(num) && num > 0;
    }, 'Amount must be a positive number'),
  direction: TransactionDirectionEnum,
  type: TransactionTypeEnum,
  transactionDate: z.string().optional(),
  description: z.string().min(1, 'Description is required').max(255),
  merchant: z.string().max(100).optional().nullable(),
  categoryId: z.string().uuid('Invalid category ID').optional().nullable(),
  paymentMethod: PaymentMethodEnum.default('UPI'),
  referenceNumber: z.string().max(100).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export const updateTransactionSchema = z.object({
  accountId: z.string().uuid('Invalid account ID').optional(),
  description: z.string().min(1).max(255).optional(),
  merchant: z.string().max(100).optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  status: TransactionStatusEnum.optional(),
});

export const reverseTransactionSchema = z.object({
  reason: z.string().min(1).max(255).optional().default('Reversed by user'),
});

export const listTransactionsQuerySchema = z.object({
  accountId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  type: TransactionTypeEnum.optional(),
  direction: TransactionDirectionEnum.optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  search: z.string().optional(),
  page: z.string().transform((v) => Math.max(1, parseInt(v, 10) || 1)).default('1'),
  limit: z.string().transform((v) => Math.min(100, Math.max(1, parseInt(v, 10) || 20))).default('20'),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type ReverseTransactionInput = z.infer<typeof reverseTransactionSchema>;
export type ListTransactionsQuery = z.infer<typeof listTransactionsQuerySchema>;
