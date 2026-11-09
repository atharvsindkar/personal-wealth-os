import { Router } from 'express';
import authRoutes from './auth.routes.js';
import accountRoutes from './account.routes.js';
import dashboardRoutes from './dashboard.routes.js';

const router = Router();

// Health check endpoint (does not leak sensitive configuration)
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

router.use('/auth', authRoutes);
router.use('/accounts', accountRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
