import { Router } from 'express';
import * as transferController from '../controllers/transfer.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(transferController.listTransfers as any));
router.post('/', asyncHandler(transferController.createTransfer as any));

export default router;
