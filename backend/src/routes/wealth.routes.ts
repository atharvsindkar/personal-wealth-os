import { Router } from 'express';
import * as wealthController from '../controllers/wealth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

// Protect all wealth endpoints with session auth
router.use(requireAuth);

// Overview
router.get('/overview', asyncHandler(wealthController.getOverview as any));

// Assets (Gold, Real Estate, etc.)
router.get('/assets', asyncHandler(wealthController.listAssets as any));
router.post('/assets', asyncHandler(wealthController.createAsset as any));
router.post('/assets/:id/valuations', asyncHandler(wealthController.updateAssetValuation as any));
router.delete('/assets/:id', asyncHandler(wealthController.deleteAsset as any));

// Fixed Deposits
router.get('/fixed-deposits', asyncHandler(wealthController.listFixedDeposits as any));
router.post('/fixed-deposits', asyncHandler(wealthController.createFixedDeposit as any));
router.post('/fixed-deposits/:id/status', asyncHandler(wealthController.updateFDStatus as any));
router.delete('/fixed-deposits/:id', asyncHandler(wealthController.deleteFixedDeposit as any));

// Investments (Stocks, Mutual Funds, ETFs)
router.get('/investments', asyncHandler(wealthController.listInvestments as any));
router.post('/investments', asyncHandler(wealthController.createInvestment as any));
router.post('/investments/:id/transactions', asyncHandler(wealthController.recordInvestmentTransaction as any));
router.patch('/investments/:id/valuation', asyncHandler(wealthController.updateInvestmentValuation as any));
router.delete('/investments/:id', asyncHandler(wealthController.deleteInvestment as any));

// Liabilities & Loans
router.get('/liabilities', asyncHandler(wealthController.listLiabilities as any));
router.post('/liabilities', asyncHandler(wealthController.createLiability as any));
router.post('/liabilities/:id/payments', asyncHandler(wealthController.recordLiabilityPayment as any));
router.delete('/liabilities/:id', asyncHandler(wealthController.deleteLiability as any));

export default router;
