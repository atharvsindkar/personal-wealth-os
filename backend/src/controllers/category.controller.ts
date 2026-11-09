import { Response } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { createCategorySchema, updateCategorySchema } from '../validations/category.validation.js';
import * as categoryService from '../services/category.service.js';
import { CategoryType } from '@prisma/client';

export async function listCategories(req: AuthenticatedRequest, res: Response): Promise<void> {
  const type = req.query.type as CategoryType | undefined;
  const categories = await categoryService.listCategories(req.user!.id, type);
  res.status(200).json({
    success: true,
    data: categories,
  });
}

export async function createCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const validated = createCategorySchema.parse(req.body);
  const category = await categoryService.createCategory({
    userId: req.user!.id,
    data: validated,
  });
  res.status(201).json({
    success: true,
    message: 'Category created successfully',
    data: category,
  });
}

export async function updateCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const validated = updateCategorySchema.parse(req.body);
  const category = await categoryService.updateCategory({
    userId: req.user!.id,
    categoryId: req.params.id,
    data: validated,
  });
  res.status(200).json({
    success: true,
    message: 'Category updated successfully',
    data: category,
  });
}

export async function deleteCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
  await categoryService.deleteCategory(req.user!.id, req.params.id);
  res.status(200).json({
    success: true,
    message: 'Category deleted successfully',
  });
}
