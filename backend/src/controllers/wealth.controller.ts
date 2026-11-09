import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../types/index.js';
import * as wealthService from '../services/wealth.service.js';
import {
  AssetType,
  InvestmentType,
  CompoundingFrequency,
  FDStatus,
  LiabilityType,
} from '@prisma/client';

// ============================================================================
// OVERVIEW CONTROLLER
// ============================================================================

export async function getOverview(req: AuthenticatedRequest, res: Response): Promise<void> {
  const overview = await wealthService.getUnifiedWealthOverview(req.user!.id);
  res.status(200).json({ success: true, data: overview });
}

// ============================================================================
// ASSETS & GOLD CONTROLLERS
// ============================================================================

const createAssetSchema = z.object({
  name: z.string().min(1, 'Asset name is required'),
  type: z.nativeEnum(AssetType),
  purchaseDate: z.string().min(1, 'Purchase date is required'),
  purchasePricePaise: z.union([z.string(), z.number()]).transform((val) => BigInt(val)),
  currentValuationPaise: z.union([z.string(), z.number()]).optional().transform((val) => (val ? BigInt(val) : undefined)),
  goldWeightGrams: z.number().optional().nullable(),
  goldPurityKarat: z.number().int().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function createAsset(req: AuthenticatedRequest, res: Response): Promise<void> {
  const parsed = createAssetSchema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const asset = await wealthService.createAsset({
    ...parsed,
    userId: req.user!.id,
    ipAddress,
    userAgent,
  });

  res.status(201).json({ success: true, data: asset });
}

export async function listAssets(req: AuthenticatedRequest, res: Response): Promise<void> {
  const type = req.query.type as AssetType | undefined;
  const assets = await wealthService.listAssets(req.user!.id, type);
  res.status(200).json({ success: true, data: assets });
}

export async function updateAssetValuation(req: AuthenticatedRequest, res: Response): Promise<void> {
  const schema = z.object({
    newValuationPaise: z.union([z.string(), z.number()]).transform((val) => BigInt(val)),
    notes: z.string().optional(),
  });
  const parsed = schema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const asset = await wealthService.updateAssetValuation({
    userId: req.user!.id,
    assetId: req.params.id,
    newValuationPaise: parsed.newValuationPaise,
    notes: parsed.notes,
    ipAddress,
    userAgent,
  });

  res.status(200).json({ success: true, data: asset });
}

export async function deleteAsset(req: AuthenticatedRequest, res: Response): Promise<void> {
  const result = await wealthService.deleteAsset(req.user!.id, req.params.id);
  res.status(200).json(result);
}

// ============================================================================
// FIXED DEPOSIT CONTROLLERS
// ============================================================================

const createFDSchema = z.object({
  bankName: z.string().min(1, 'Bank name is required'),
  fdNumber: z.string().optional().nullable(),
  bankAccountId: z.string().optional().nullable(),
  principalPaise: z.union([z.string(), z.number()]).transform((val) => BigInt(val)),
  interestRate: z.number().positive('Interest rate must be greater than 0'),
  compoundingFrequency: z.nativeEnum(CompoundingFrequency).optional(),
  startDate: z.string().min(1, 'Start date is required'),
  maturityDate: z.string().min(1, 'Maturity date is required'),
  maturityAmountPaise: z.union([z.string(), z.number()]).optional().transform((val) => (val ? BigInt(val) : undefined)),
  notes: z.string().optional().nullable(),
});

export async function createFixedDeposit(req: AuthenticatedRequest, res: Response): Promise<void> {
  const parsed = createFDSchema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const fd = await wealthService.createFixedDeposit({
    ...parsed,
    userId: req.user!.id,
    ipAddress,
    userAgent,
  });

  res.status(201).json({ success: true, data: fd });
}

export async function listFixedDeposits(req: AuthenticatedRequest, res: Response): Promise<void> {
  const fds = await wealthService.listFixedDeposits(req.user!.id);
  res.status(200).json({ success: true, data: fds });
}

export async function updateFDStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  const schema = z.object({ status: z.nativeEnum(FDStatus) });
  const parsed = schema.parse(req.body);

  const fd = await wealthService.updateFDStatus(req.user!.id, req.params.id, parsed.status);
  res.status(200).json({ success: true, data: fd });
}

export async function deleteFixedDeposit(req: AuthenticatedRequest, res: Response): Promise<void> {
  const result = await wealthService.deleteFixedDeposit(req.user!.id, req.params.id);
  res.status(200).json(result);
}

// ============================================================================
// INVESTMENTS CONTROLLERS (Stocks, MFs, ETFs)
// ============================================================================

const createInvestmentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  symbol: z.string().optional().nullable(),
  type: z.nativeEnum(InvestmentType),
  units: z.number().positive('Units must be greater than 0'),
  averageBuyPricePaise: z.union([z.string(), z.number()]).transform((val) => BigInt(val)),
  currentValuationPaise: z.union([z.string(), z.number()]).optional().transform((val) => (val ? BigInt(val) : undefined)),
  notes: z.string().optional().nullable(),
});

export async function createInvestment(req: AuthenticatedRequest, res: Response): Promise<void> {
  const parsed = createInvestmentSchema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const inv = await wealthService.createInvestment({
    ...parsed,
    userId: req.user!.id,
    ipAddress,
    userAgent,
  });

  res.status(201).json({ success: true, data: inv });
}

export async function listInvestments(req: AuthenticatedRequest, res: Response): Promise<void> {
  const list = await wealthService.listInvestments(req.user!.id);
  res.status(200).json({ success: true, data: list });
}

export async function recordInvestmentTransaction(req: AuthenticatedRequest, res: Response): Promise<void> {
  const schema = z.object({
    type: z.enum(['BUY', 'SELL', 'DIVIDEND']),
    units: z.number().positive(),
    unitPricePaise: z.union([z.string(), z.number()]).transform((val) => BigInt(val)),
    notes: z.string().optional(),
  });
  const parsed = schema.parse(req.body);

  const updated = await wealthService.recordInvestmentTransaction({
    userId: req.user!.id,
    investmentId: req.params.id,
    type: parsed.type,
    units: parsed.units,
    unitPricePaise: parsed.unitPricePaise,
    notes: parsed.notes,
  });

  res.status(200).json({ success: true, data: updated });
}

export async function updateInvestmentValuation(req: AuthenticatedRequest, res: Response): Promise<void> {
  const schema = z.object({
    currentValuationPaise: z.union([z.string(), z.number()]).transform((val) => BigInt(val)),
  });
  const parsed = schema.parse(req.body);

  const updated = await wealthService.updateInvestmentValuation(
    req.user!.id,
    req.params.id,
    parsed.currentValuationPaise
  );

  res.status(200).json({ success: true, data: updated });
}

export async function deleteInvestment(req: AuthenticatedRequest, res: Response): Promise<void> {
  const result = await wealthService.deleteInvestment(req.user!.id, req.params.id);
  res.status(200).json(result);
}

// ============================================================================
// LIABILITIES & LOANS CONTROLLERS
// ============================================================================

const createLiabilitySchema = z.object({
  lender: z.string().min(1, 'Lender name is required'),
  type: z.nativeEnum(LiabilityType),
  originalPrincipalPaise: z.union([z.string(), z.number()]).transform((val) => BigInt(val)),
  currentOutstandingPaise: z.union([z.string(), z.number()]).optional().transform((val) => (val ? BigInt(val) : undefined)),
  interestRate: z.number().nonnegative(),
  emiPaise: z.union([z.string(), z.number()]).optional().transform((val) => (val ? BigInt(val) : undefined)),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().optional().nullable(),
  dueDayOfMonth: z.number().int().min(1).max(31).optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function createLiability(req: AuthenticatedRequest, res: Response): Promise<void> {
  const parsed = createLiabilitySchema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const liability = await wealthService.createLiability({
    ...parsed,
    userId: req.user!.id,
    ipAddress,
    userAgent,
  });

  res.status(201).json({ success: true, data: liability });
}

export async function listLiabilities(req: AuthenticatedRequest, res: Response): Promise<void> {
  const list = await wealthService.listLiabilities(req.user!.id);
  res.status(200).json({ success: true, data: list });
}

export async function recordLiabilityPayment(req: AuthenticatedRequest, res: Response): Promise<void> {
  const schema = z.object({
    principalPaise: z.union([z.string(), z.number()]).transform((val) => BigInt(val)),
    interestPaise: z.union([z.string(), z.number()]).transform((val) => BigInt(val)),
    paymentDate: z.string().optional(),
    notes: z.string().optional(),
  });
  const parsed = schema.parse(req.body);

  const updated = await wealthService.recordLiabilityPayment({
    userId: req.user!.id,
    liabilityId: req.params.id,
    principalPaise: parsed.principalPaise,
    interestPaise: parsed.interestPaise,
    paymentDate: parsed.paymentDate,
    notes: parsed.notes,
  });

  res.status(200).json({ success: true, data: updated });
}

export async function deleteLiability(req: AuthenticatedRequest, res: Response): Promise<void> {
  const result = await wealthService.deleteLiability(req.user!.id, req.params.id);
  res.status(200).json(result);
}
