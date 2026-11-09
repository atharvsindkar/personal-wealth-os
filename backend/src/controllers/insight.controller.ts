import { Response } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import * as insightService from '../services/insight.service.js';

export async function getInsights(req: AuthenticatedRequest, res: Response): Promise<void> {
  const report = await insightService.generateFinancialInsights(req.user!.id);
  res.status(200).json({ success: true, data: report });
}
