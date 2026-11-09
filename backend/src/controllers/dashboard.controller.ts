import { Response } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import * as dashboardService from '../services/dashboard.service.js';

export async function getOverview(req: AuthenticatedRequest, res: Response): Promise<void> {
  const overview = await dashboardService.getDashboardOverview(req.user!.id);
  res.status(200).json({
    success: true,
    data: overview,
  });
}
