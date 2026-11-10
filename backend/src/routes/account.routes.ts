import { Router } from 'express';
import * as accountController from '../controllers/account.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(accountController.listAccounts as any));
router.post('/', asyncHandler(accountController.createAccount as any));
router.post('/fresh-start', asyncHandler(accountController.freshStartReset as any));
router.get('/:id', asyncHandler(accountController.getAccount as any));
router.get('/:id/reconcile', asyncHandler(accountController.reconcileAccount as any));
router.patch('/:id', asyncHandler(accountController.updateAccount as any));
router.post('/:id/deactivate', asyncHandler(accountController.deactivateAccount as any));
router.post('/:id/close', asyncHandler(accountController.closeAccount as any));
router.delete('/:id', asyncHandler(accountController.deleteAccount as any));

export default router;
