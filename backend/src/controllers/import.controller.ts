import { Response } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import * as statementImportService from '../services/statement-import.service.js';

export async function uploadAndPreview(req: AuthenticatedRequest, res: Response): Promise<void> {
  const file = (req as any).file;
  if (!file) {
    res.status(400).json({
      success: false,
      error: { code: 'NO_FILE', details: 'Statement file (.csv, .xlsx, .xls, .pdf) is required.' },
    });
    return;
  }

  const accountId = req.body.accountId;
  if (!accountId) {
    res.status(400).json({
      success: false,
      error: { code: 'NO_ACCOUNT', details: 'accountId is required.' },
    });
    return;
  }

  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const preview = await statementImportService.parseAndPreviewStatement({
    userId: req.user!.id,
    accountId,
    fileBuffer: file.buffer,
    fileName: file.originalname,
    ipAddress,
    userAgent,
  });

  res.status(200).json({
    success: true,
    message: 'Statement parsed successfully. Review preview before confirming import.',
    data: preview,
  });
}

export async function confirmImport(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const result = await statementImportService.confirmStatementImport({
    userId: req.user!.id,
    importId: req.params.id,
    ipAddress,
    userAgent,
  });

  res.status(200).json({
    success: true,
    message: `Statement imported successfully: ${result.importedRows} new transactions posted to ledger.`,
    data: result,
  });
}

export async function listImports(req: AuthenticatedRequest, res: Response): Promise<void> {
  const accountId = req.query.accountId as string | undefined;
  const list = await statementImportService.listStatementImports(req.user!.id, accountId);
  res.status(200).json({
    success: true,
    data: list,
  });
}

export async function getImportDetails(req: AuthenticatedRequest, res: Response): Promise<void> {
  const details = await statementImportService.getStatementImportDetails(req.user!.id, req.params.id);
  res.status(200).json({
    success: true,
    data: details,
  });
}
