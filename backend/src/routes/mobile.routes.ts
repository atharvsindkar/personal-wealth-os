import { Router } from 'express';
import * as mobileController from '../controllers/mobile.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth);

router.post('/devices/register', asyncHandler(mobileController.registerDevice as any));
router.post('/sync', asyncHandler(mobileController.syncTransactions as any));
router.get('/sync/status', asyncHandler(mobileController.getSyncStatus as any));
router.get('/settings', asyncHandler(mobileController.getSettings as any));
router.put('/settings', asyncHandler(mobileController.updateSettings as any));

export default router;
