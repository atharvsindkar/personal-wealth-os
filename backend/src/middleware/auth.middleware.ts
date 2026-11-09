import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { env } from '../config/env.js';
import { validateSession } from '../services/auth.service.js';

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // 1. Try HTTP-only session cookie
    let token = req.cookies?.[env.SESSION_COOKIE_NAME];

    // 2. Fallback to Authorization: Bearer <token> (for mobile client / API testing)
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          details: 'Authentication session required',
        },
      });
      return;
    }

    const sessionData = await validateSession(token);

    if (!sessionData) {
      // Clear invalid cookie
      res.clearCookie(env.SESSION_COOKIE_NAME, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
      });

      res.status(401).json({
        success: false,
        error: {
          code: 'SESSION_EXPIRED',
          details: 'Session has expired or is invalid. Please log in again.',
        },
      });
      return;
    }

    req.user = sessionData.user;
    req.sessionId = sessionData.session.id;

    next();
  } catch (err) {
    next(err);
  }
}
