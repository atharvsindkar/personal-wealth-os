import { Router } from 'express';
import * as analyticsController from '../controllers/analytics.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

// Protect analytics with authentication
router.use(requireAuth);

router.get('/cash-flow-trend', asyncHandler(analyticsController.getCashFlowTrend as any));
router.get('/net-worth-trend', asyncHandler(analyticsController.getNetWorthTrend as any));
router.get('/category-breakdown', asyncHandler(analyticsController.getCategoryBreakdown as any));
router.get('/payment-methods', asyncHandler(analyticsController.getPaymentMethodBreakdown as any));
router.get('/export/transactions', asyncHandler(analyticsController.exportTransactions as any));
router.get('/export/snapshot', asyncHandler(analyticsController.exportWealthSnapshot as any));

export default router;
