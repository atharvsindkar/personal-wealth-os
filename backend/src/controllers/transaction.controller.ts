import { Response } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import {
  createTransactionSchema,
  updateTransactionSchema,
  reverseTransactionSchema,
  listTransactionsQuerySchema,
} from '../validations/transaction.validation.js';
import * as transactionService from '../services/transaction.service.js';

export async function listTransactions(req: AuthenticatedRequest, res: Response): Promise<void> {
  const query = listTransactionsQuerySchema.parse(req.query);
  const result = await transactionService.listTransactions(req.user!.id, query);
  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getTransaction(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tx = await transactionService.getTransactionById(req.user!.id, req.params.id);
  res.status(200).json({
    success: true,
    data: tx,
  });
}

export async function createTransaction(req: AuthenticatedRequest, res: Response): Promise<void> {
  const validated = createTransactionSchema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const tx = await transactionService.createTransaction({
    userId: req.user!.id,
    data: validated,
    ipAddress,
    userAgent,
  });

  res.status(201).json({
    success: true,
    message: 'Financial transaction recorded and balanced on ledger',
    data: tx,
  });
}

export async function updateTransaction(req: AuthenticatedRequest, res: Response): Promise<void> {
  const validated = updateTransactionSchema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const tx = await transactionService.updateTransaction({
    userId: req.user!.id,
    transactionId: req.params.id,
    data: validated,
    ipAddress,
    userAgent,
  });

  res.status(200).json({
    success: true,
    message: 'Transaction details updated',
    data: tx,
  });
}

export async function reverseTransaction(req: AuthenticatedRequest, res: Response): Promise<void> {
  const validated = reverseTransactionSchema.parse(req.body || {});
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const reversal = await transactionService.reverseTransaction({
    userId: req.user!.id,
    transactionId: req.params.id,
    reason: validated.reason,
    ipAddress,
    userAgent,
  });

  res.status(200).json({
    success: true,
    message: 'Transaction successfully reversed with offsetting audit ledger entries',
    data: reversal,
  });
}

export async function deleteTransaction(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const result = await transactionService.deleteTransaction({
    userId: req.user!.id,
    transactionId: req.params.id,
    ipAddress,
    userAgent,
  });

  res.status(200).json(result);
}
