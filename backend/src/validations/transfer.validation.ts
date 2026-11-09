import { z } from 'zod';

export const createTransferSchema = z
  .object({
    sourceAccountId: z.string().uuid('Invalid source account ID'),
    destinationAccountId: z.string().uuid('Invalid destination account ID'),
    amount: z
      .union([z.number(), z.string()])
      .refine((val) => {
        const num = Number(String(val).trim());
        return !isNaN(num) && num > 0;
      }, 'Transfer amount must be a positive number'),
    fee: z
      .union([z.number(), z.string()])
      .default(0)
      .refine((val) => {
        const num = Number(String(val).trim());
        return !isNaN(num) && num >= 0;
      }, 'Fee must be non-negative'),
    transferDate: z.string().optional(),
    referenceNumber: z.string().max(100).optional().nullable(),
    notes: z.string().max(500).optional().nullable(),
  })
  .refine((data) => data.sourceAccountId !== data.destinationAccountId, {
    message: 'Source and destination accounts must be different',
    path: ['destinationAccountId'],
  });

export type CreateTransferInput = z.infer<typeof createTransferSchema>;
