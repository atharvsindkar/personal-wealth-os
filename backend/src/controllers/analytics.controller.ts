import { Response } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import * as analyticsService from '../services/analytics.service.js';

export async function getCashFlowTrend(req: AuthenticatedRequest, res: Response): Promise<void> {
  const months = req.query.months ? parseInt(req.query.months as string, 10) : 6;
  const data = await analyticsService.getCashFlowTrend(req.user!.id, months);
  res.status(200).json({ success: true, data });
}

export async function getNetWorthTrend(req: AuthenticatedRequest, res: Response): Promise<void> {
  const months = req.query.months ? parseInt(req.query.months as string, 10) : 6;
  const data = await analyticsService.getNetWorthTrend(req.user!.id, months);
  res.status(200).json({ success: true, data });
}

export async function getCategoryBreakdown(req: AuthenticatedRequest, res: Response): Promise<void> {
  const timeframe = (req.query.timeframe as any) || '1M';
  const data = await analyticsService.getCategorySpendBreakdown(req.user!.id, timeframe);
  res.status(200).json({ success: true, data });
}

export async function getPaymentMethodBreakdown(req: AuthenticatedRequest, res: Response): Promise<void> {
  const timeframe = (req.query.timeframe as any) || '1M';
  const data = await analyticsService.getPaymentMethodBreakdown(req.user!.id, timeframe);
  res.status(200).json({ success: true, data });
}

export async function exportTransactions(req: AuthenticatedRequest, res: Response): Promise<void> {
  const format = (req.query.format as 'csv' | 'xlsx') || 'csv';
  const { buffer, fileName, mimeType } = await analyticsService.generateTransactionsExportBuffer(
    req.user!.id,
    format
  );

  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.status(200).send(buffer);
}

export async function exportWealthSnapshot(req: AuthenticatedRequest, res: Response): Promise<void> {
  const format = (req.query.format as 'csv' | 'xlsx') || 'xlsx';
  const { buffer, fileName, mimeType } = await analyticsService.generateWealthSnapshotExportBuffer(
    req.user!.id,
    format
  );

  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.status(200).send(buffer);
}
