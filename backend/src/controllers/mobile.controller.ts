import { Response } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { registerDeviceSchema, batchSyncSchema } from '../validations/mobile.validation.js';
import * as mobileService from '../services/mobile.service.js';

export async function registerDevice(req: AuthenticatedRequest, res: Response): Promise<void> {
  const validated = registerDeviceSchema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const device = await mobileService.registerDevice({
    userId: req.user!.id,
    data: validated,
    ipAddress,
    userAgent,
  });

  res.status(200).json({
    success: true,
    message: 'Mobile device registered successfully',
    data: device,
  });
}

export async function syncTransactions(req: AuthenticatedRequest, res: Response): Promise<void> {
  const validated = batchSyncSchema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const result = await mobileService.batchSyncMobileTransactions({
    userId: req.user!.id,
    data: validated,
    ipAddress,
    userAgent,
  });

  res.status(200).json({
    success: true,
    message: `Batch sync complete: ${result.syncedCount} synced, ${result.duplicateCount} duplicate(s) prevented`,
    data: result,
  });
}

export async function getSyncStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  const status = await mobileService.getSyncStatus(req.user!.id);
  res.status(200).json({
    success: true,
    data: status,
  });
}
