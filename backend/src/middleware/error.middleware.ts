import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void {
  // 1. Zod Validation Errors
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        details: err.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        })),
      },
    });
    return;
  }

  // 2. Known domain / logic errors
  const statusCode = err.statusCode || (err.message?.includes('not found') ? 404 : 400);

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[API Error] ${req.method} ${req.url}:`, err.message || err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code: err.code || 'BAD_REQUEST',
      details: err.message || 'An unexpected error occurred',
    },
  });
}
