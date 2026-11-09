import { prisma } from '../config/prisma.js';
import { TransactionDirection } from '@prisma/client';

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  matchedTransactionId?: string;
  reason?: string;
}

export async function checkDuplicateTransaction(params: {
  userId: string;
  accountId: string;
  amountPaise: bigint;
  direction: TransactionDirection;
  transactionDate: Date;
  referenceNumber?: string | null;
  merchant?: string | null;
}): Promise<DuplicateCheckResult> {
  const { userId, accountId, amountPaise, direction, transactionDate, referenceNumber, merchant } = params;

  // 1. Exact Reference Match (UPI UTR / Bank Ref)
  if (referenceNumber && referenceNumber.trim()) {
    const cleanRef = referenceNumber.trim();
    const existingRef = await prisma.financialTransaction.findFirst({
      where: {
        userId,
        referenceNumber: cleanRef,
        isReversal: false,
      },
    });

    if (existingRef) {
      return {
        isDuplicate: true,
        matchedTransactionId: existingRef.id,
        reason: `Matched existing transaction with identical reference number (${cleanRef})`,
      };
    }
  }

  // 2. Exact Account + Amount + Direction + Same Calendar Day
  const startOfDay = new Date(transactionDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(transactionDate);
  endOfDay.setHours(23, 59, 59, 999);

  const sameDayMatch = await prisma.financialTransaction.findFirst({
    where: {
      userId,
      accountId,
      amountPaise,
      direction,
      transactionDate: {
        gte: startOfDay,
        lte: endOfDay,
      },
      isReversal: false,
      ...(merchant ? { merchant: { contains: merchant.trim(), mode: 'insensitive' } } : {}),
    },
  });

  if (sameDayMatch) {
    return {
      isDuplicate: true,
      matchedTransactionId: sameDayMatch.id,
      reason: `Potential duplicate: identical account, amount, direction and calendar date`,
    };
  }

  return { isDuplicate: false };
}
