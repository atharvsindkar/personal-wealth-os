import { Router } from 'express';
import * as categoryController from '../controllers/category.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(categoryController.listCategories as any));
router.post('/', asyncHandler(categoryController.createCategory as any));
router.patch('/:id', asyncHandler(categoryController.updateCategory as any));
router.delete('/:id', asyncHandler(categoryController.deleteCategory as any));

export default router;
