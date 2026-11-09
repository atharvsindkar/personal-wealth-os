import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { loginRateLimiter } from '../middleware/rateLimiter.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/login', loginRateLimiter, asyncHandler(authController.login as any));
router.post('/logout', asyncHandler(authController.logout as any));
router.get('/me', requireAuth, asyncHandler(authController.getMe as any));
router.post('/change-password', requireAuth, asyncHandler(authController.changePassword as any));

export default router;
