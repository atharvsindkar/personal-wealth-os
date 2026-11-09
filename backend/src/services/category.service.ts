import { prisma } from '../config/prisma.js';
import { CategoryType } from '@prisma/client';
import { CreateCategoryInput, UpdateCategoryInput } from '../validations/category.validation.js';

export async function listCategories(userId: string, type?: CategoryType) {
  return prisma.category.findMany({
    where: {
      userId,
      ...(type ? { type } : {}),
    },
    include: {
      subCategories: true,
      _count: {
        select: { transactions: true },
      },
    },
    orderBy: [{ type: 'asc' }, { name: 'asc' }],
  });
}

export async function createCategory(params: {
  userId: string;
  data: CreateCategoryInput;
}) {
  const { userId, data } = params;

  return prisma.category.create({
    data: {
      userId,
      name: data.name.trim(),
      type: data.type as CategoryType,
      icon: data.icon?.trim() || null,
      color: data.color?.trim() || null,
      parentCategoryId: data.parentCategoryId || null,
      isDefault: false,
    },
  });
}

export async function updateCategory(params: {
  userId: string;
  categoryId: string;
  data: UpdateCategoryInput;
}) {
  const { userId, categoryId, data } = params;

  const existing = await prisma.category.findFirst({
    where: { id: categoryId, userId },
  });

  if (!existing) throw new Error('Category not found');

  return prisma.category.update({
    where: { id: categoryId },
    data: {
      ...(data.name && { name: data.name.trim() }),
      ...(data.icon !== undefined && { icon: data.icon?.trim() || null }),
      ...(data.color !== undefined && { color: data.color?.trim() || null }),
      ...(data.parentCategoryId !== undefined && { parentCategoryId: data.parentCategoryId || null }),
    },
  });
}

export async function deleteCategory(userId: string, categoryId: string) {
  const existing = await prisma.category.findFirst({
    where: { id: categoryId, userId },
    include: {
      _count: { select: { transactions: true } },
    },
  });

  if (!existing) throw new Error('Category not found');

  if (existing._count.transactions > 0) {
    throw new Error('Cannot delete category with associated transactions. Reassign transactions first.');
  }

  return prisma.category.delete({
    where: { id: categoryId },
  });
}

/**
 * Deterministic rule-based auto-categorization matching common merchants & keywords
 */
export function suggestCategory(
  text: string,
  categories: { id: string; name: string; type: CategoryType }[]
): string | null {
  if (!text) return null;
  const lower = text.toLowerCase();

  const rules: { keywords: string[]; categoryName: string }[] = [
    { keywords: ['swiggy', 'zomato', 'restaurant', 'cafe', 'mcdonald', 'burger', 'starbucks', 'pizza'], categoryName: 'Food & Dining' },
    { keywords: ['blinkit', 'zepto', 'instamart', 'bigbasket', 'grocery', 'supermarket', 'dmart', 'nature basket'], categoryName: 'Groceries' },
    { keywords: ['uber', 'ola', 'rapido', 'metro', 'auto', 'cab', 'bus ticket'], categoryName: 'Transportation' },
    { keywords: ['petrol', 'fuel', 'hpcl', 'bpcl', 'ioc', 'shell', 'diesel'], categoryName: 'Fuel' },
    { keywords: ['amazon', 'flipkart', 'myntra', 'ajio', 'nykaa', 'tata cliq', 'zara', 'h&m'], categoryName: 'Shopping' },
    { keywords: ['bescom', 'tata power', 'electricity', 'water bill', 'gas bill', 'piped gas', 'indane', 'hp gas'], categoryName: 'Electricity & Utilities' },
    { keywords: ['airtel', 'jio', 'vi', 'vodafone', 'act fibernet', 'broadband', 'recharge', 'wifi'], categoryName: 'Internet & Mobile' },
    { keywords: ['netflix', 'spotify', 'prime video', 'hotstar', 'youtube', 'apple music', 'subscription', 'playstation', 'cinema', 'pvr', 'inox', 'bookmyshow'], categoryName: 'Entertainment' },
    { keywords: ['pharmacy', 'apollo', '1mg', 'medplus', 'hospital', 'doctor', 'clinic', 'lab test'], categoryName: 'Healthcare & Medical' },
    { keywords: ['salary', 'payroll', 'wages', 'stipend', 'employer'], categoryName: 'Salary' },
    { keywords: ['dividend', 'interest credited', 'fd interest'], categoryName: 'Interest & Dividends' },
  ];

  for (const rule of rules) {
    if (rule.keywords.some((k) => lower.includes(k))) {
      const match = categories.find(
        (c) => c.name.toLowerCase() === rule.categoryName.toLowerCase()
      );
      if (match) return match.id;
    }
  }

  return null;
}
