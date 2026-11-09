import { Response } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { createTransferSchema } from '../validations/transfer.validation.js';
import * as transferService from '../services/transfer.service.js';

export async function createTransfer(req: AuthenticatedRequest, res: Response): Promise<void> {
  const validated = createTransferSchema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const transfer = await transferService.createInternalTransfer({
    userId: req.user!.id,
    data: validated,
    ipAddress,
    userAgent,
  });

  res.status(201).json({
    success: true,
    message: 'Internal transfer executed successfully with balancing double-entry ledger entries',
    data: transfer,
  });
}

export async function listTransfers(req: AuthenticatedRequest, res: Response): Promise<void> {
  const transfers = await transferService.listTransfers(req.user!.id);
  res.status(200).json({
    success: true,
    data: transfers,
  });
}
