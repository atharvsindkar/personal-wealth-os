import { Response } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { loginSchema, changePasswordSchema } from '../validations/auth.validation.js';
import * as authService from '../services/auth.service.js';
import { env } from '../config/env.js';

export async function login(req: AuthenticatedRequest, res: Response): Promise<void> {
  const validated = loginSchema.parse(req.body);

  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const { rawToken, expiresAt, user } = await authService.login({
    email: validated.email,
    password: validated.password,
    ipAddress,
    userAgent,
  });

  // Set secure HTTP-only cookie
  res.cookie(env.SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax',
    expires: expiresAt,
    path: '/',
  });

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user,
      token: rawToken, // Provided for API clients / mobile app
    },
  });
}

export async function logout(req: AuthenticatedRequest, res: Response): Promise<void> {
  const token = req.cookies?.[env.SESSION_COOKIE_NAME] || req.headers.authorization?.split(' ')[1];

  if (token) {
    await authService.logout(token);
  }

  res.clearCookie(env.SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax',
    path: '/',
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
}

export async function changePassword(req: AuthenticatedRequest, res: Response): Promise<void> {
  const validated = changePasswordSchema.parse(req.body);
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  await authService.changePassword({
    userId: req.user!.id,
    currentPassword: validated.currentPassword,
    newPassword: validated.newPassword,
    ipAddress,
    userAgent,
  });

  res.clearCookie(env.SESSION_COOKIE_NAME);

  res.status(200).json({
    success: true,
    message: 'Password changed successfully. Please log in with your new password.',
  });
}
