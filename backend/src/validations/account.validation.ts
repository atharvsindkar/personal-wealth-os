import { z } from 'zod';

export const AccountTypeEnum = z.enum([
  'SAVINGS',
  'CURRENT',
  'SALARY',
  'CASH',
  'CREDIT_CARD',
  'OTHER',
]);

export const AccountStatusEnum = z.enum(['ACTIVE', 'INACTIVE', 'CLOSED']);

export const createAccountSchema = z.object({
  bankName: z.string().min(2, 'Bank name is required').max(100),
  accountNickname: z.string().min(2, 'Account nickname is required').max(100),
  lastFourDigits: z
    .string()
    .regex(/^\d{4}$/, 'Must be exactly 4 digits')
    .optional()
    .nullable()
    .or(z.literal('')),
  accountType: AccountTypeEnum.default('SAVINGS'),
  openingBalance: z
    .union([z.number(), z.string()])
    .default(0)
    .refine((val) => {
      const str = String(val).trim();
      return !isNaN(Number(str));
    }, 'Opening balance must be a valid numeric amount'),
  openingBalanceDate: z.string().optional(),
  currency: z.string().default('INR'),
  notes: z.string().max(500).optional().nullable(),
});

export const updateAccountSchema = z.object({
  bankName: z.string().min(2).max(100).optional(),
  accountNickname: z.string().min(2).max(100).optional(),
  lastFourDigits: z
    .string()
    .regex(/^\d{4}$/, 'Must be exactly 4 digits')
    .optional()
    .nullable()
    .or(z.literal('')),
  accountType: AccountTypeEnum.optional(),
  notes: z.string().max(500).optional().nullable(),
  status: AccountStatusEnum.optional(),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
