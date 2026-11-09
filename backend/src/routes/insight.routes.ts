import { Router } from 'express';
import * as insightController from '../controllers/insight.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

// Protect insights with authentication
router.use(requireAuth);

router.get('/', asyncHandler(insightController.getInsights as any));

export default router;
