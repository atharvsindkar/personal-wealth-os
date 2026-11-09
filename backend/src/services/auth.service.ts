import crypto from 'crypto';
import { prisma } from '../config/prisma.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { env } from '../config/env.js';
import { logAudit } from './audit.service.js';

const MAX_FAILED_ATTEMPTS = 5;

export async function login(params: {
  email: string;
  password: string;
  userAgent?: string;
  ipAddress?: string;
}) {
  const user = await prisma.user.findUnique({
    where: { email: params.email.toLowerCase().trim() },
  });

  if (!user) {
    throw new Error('Invalid credentials');
  }

  if (user.isLocked) {
    throw new Error('Account is temporarily locked due to excessive failed attempts. Contact system administrator.');
  }

  const isValidPassword = await verifyPassword(params.password, user.passwordHash);

  if (!isValidPassword) {
    const updatedAttempts = user.failedLoginAttempts + 1;
    const shouldLock = updatedAttempts >= MAX_FAILED_ATTEMPTS;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: updatedAttempts,
        isLocked: shouldLock,
      },
    });

    await logAudit({
      userId: user.id,
      action: 'LOGIN_FAILED',
      entityType: 'User',
      entityId: user.id,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    if (shouldLock) {
      throw new Error('Account locked due to 5 consecutive failed login attempts.');
    }

    throw new Error('Invalid credentials');
  }

  // Reset failed login attempts on successful authentication
  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      lastLoginAt: new Date(),
    },
  });

  // Generate a cryptographically secure 64-character session token
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);

  const session = await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash,
      userAgent: params.userAgent,
      ipAddress: params.ipAddress,
      expiresAt,
    },
  });

  await logAudit({
    userId: user.id,
    action: 'LOGIN_SUCCESS',
    entityType: 'Session',
    entityId: session.id,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return {
    rawToken,
    expiresAt,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
  };
}

export async function validateSession(rawToken: string) {
  if (!rawToken) return null;

  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          isLocked: true,
        },
      },
    },
  });

  if (!session) return null;

  if (session.expiresAt < new Date()) {
    // Delete expired session
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  if (session.user.isLocked) {
    return null;
  }

  // Update lastActiveAt periodically (if older than 5 minutes)
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  if (session.lastActiveAt < fiveMinutesAgo) {
    await prisma.session.update({
      where: { id: session.id },
      data: { lastActiveAt: new Date() },
    }).catch(() => {});
  }

  return {
    session,
    user: session.user,
  };
}

export async function logout(rawToken: string) {
  if (!rawToken) return;

  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  await prisma.session.deleteMany({
    where: { tokenHash },
  });
}

export async function changePassword(params: {
  userId: string;
  currentPassword: string;
  newPassword: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const user = await prisma.user.findUnique({
    where: { id: params.userId },
  });

  if (!user) throw new Error('User not found');

  const isValid = await verifyPassword(params.currentPassword, user.passwordHash);
  if (!isValid) throw new Error('Current password does not match');

  const newHash = await hashPassword(params.newPassword);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: newHash,
      updatedAt: new Date(),
    },
  });

  // Invalidate all other sessions for security
  await prisma.session.deleteMany({
    where: { userId: user.id },
  });

  await logAudit({
    userId: user.id,
    action: 'PASSWORD_CHANGED',
    entityType: 'User',
    entityId: user.id,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });
}
