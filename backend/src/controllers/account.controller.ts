import { Response } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { createAccountSchema, updateAccountSchema } from '../validations/account.validation.js';
import * as accountService from '../services/account.service.js';
import { reconcileAccount as reconcileService } from '../services/reconciliation.service.js';
import { AccountStatus } from '@prisma/client';

export async function listAccounts(req: AuthenticatedRequest, res: Response): Promise<void> {
  const accounts = await accountService.listAccounts(req.user!.id);
  res.status(200).json({
    success: true,
    data: accounts,
  });
}

export async function getAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
  const account = await accountService.getAccountById(req.user!.id, req.params.id);
  res.status(200).json({
    success: true,
    data: account,
  });
}

export async function reconcileAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
  const result = await reconcileService(req.user!.id, req.params.id);
  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function createAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
  const validated = createAccountSchema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const account = await accountService.createAccount({
    userId: req.user!.id,
    data: validated,
    ipAddress,
    userAgent,
  });

  res.status(201).json({
    success: true,
    message: 'Bank account created successfully',
    data: account,
  });
}

export async function updateAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
  const validated = updateAccountSchema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const account = await accountService.updateAccount({
    userId: req.user!.id,
    accountId: req.params.id,
    data: validated,
    ipAddress,
    userAgent,
  });

  res.status(200).json({
    success: true,
    message: 'Bank account updated successfully',
    data: account,
  });
}

export async function deactivateAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const account = await accountService.setAccountStatus({
    userId: req.user!.id,
    accountId: req.params.id,
    status: AccountStatus.INACTIVE,
    ipAddress,
    userAgent,
  });

  res.status(200).json({
    success: true,
    message: 'Bank account deactivated',
    data: account,
  });
}

export async function closeAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const account = await accountService.setAccountStatus({
    userId: req.user!.id,
    accountId: req.params.id,
    status: AccountStatus.CLOSED,
    ipAddress,
    userAgent,
  });

  res.status(200).json({
    success: true,
    message: 'Bank account closed',
    data: account,
  });
}

export async function deleteAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const result = await accountService.deleteAccount({
    userId: req.user!.id,
    accountId: req.params.id,
    ipAddress,
    userAgent,
  });

  res.status(200).json({
    success: true,
    message: 'Bank account and associated history deleted',
    data: result,
  });
}

export async function freshStartReset(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];
  const includeAccounts = req.body?.includeAccounts === true;

  const result = await accountService.freshStartReset({
    userId: req.user!.id,
    includeAccounts,
    ipAddress,
    userAgent,
  });

  res.status(200).json({
    success: true,
    message: includeAccounts
      ? 'Full fresh start complete: all accounts and history cleared.'
      : 'Transaction history cleared for a fresh start.',
    data: result,
  });
}
