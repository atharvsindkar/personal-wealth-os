import { Router } from 'express';
import authRoutes from './auth.routes.js';
import accountRoutes from './account.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import transactionRoutes from './transaction.routes.js';
import categoryRoutes from './category.routes.js';
import transferRoutes from './transfer.routes.js';
import mobileRoutes from './mobile.routes.js';
import importRoutes from './import.routes.js';
import wealthRoutes from './wealth.routes.js';
import analyticsRoutes from './analytics.routes.js';
import insightRoutes from './insight.routes.js';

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
router.use('/transactions', transactionRoutes);
router.use('/categories', categoryRoutes);
router.use('/transfers', transferRoutes);
router.use('/mobile', mobileRoutes);
router.use('/imports', importRoutes);
router.use('/wealth', wealthRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/insights', insightRoutes);

export default router;
