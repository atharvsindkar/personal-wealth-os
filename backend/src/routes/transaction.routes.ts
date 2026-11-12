import { Router } from 'express';
import * as transactionController from '../controllers/transaction.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(transactionController.listTransactions as any));
router.post('/', asyncHandler(transactionController.createTransaction as any));
router.get('/:id', asyncHandler(transactionController.getTransaction as any));
router.patch('/:id', asyncHandler(transactionController.updateTransaction as any));
router.post('/:id/reverse', asyncHandler(transactionController.reverseTransaction as any));
router.delete('/:id', asyncHandler(transactionController.deleteTransaction as any));

export default router;
