import { Router } from 'express';
import multer from 'multer';
import * as importController from '../controllers/import.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(), // In-memory storage: zero disk persistence on Render free tier
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit
});

router.use(requireAuth);

router.post('/statements', upload.single('statement'), asyncHandler(importController.uploadAndPreview as any));
router.get('/', asyncHandler(importController.listImports as any));
router.get('/:id', asyncHandler(importController.getImportDetails as any));
router.post('/:id/confirm', asyncHandler(importController.confirmImport as any));

export default router;
