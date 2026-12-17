import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import {
  createInitialAdmin,
  getAdminById,
  getAdminByUsername,
  getAdminCount,
  getOrCreateSessionSecret,
} from './db.ts';

export interface AdminSessionPayload {
  sub: string;
  username: string;
  mode: 'db' | 'env';
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  admin?: AdminSessionPayload;
}

const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const attemptMap = new Map<string, { count: number; resetAt: number }>();

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signSessionToken(payload: Omit<AdminSessionPayload, 'exp'>): string {
  const secret = getOrCreateSessionSecret();
  const fullPayload: AdminSessionPayload = {
    ...payload,
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): AdminSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const secret = getOrCreateSessionSecret();
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminSessionPayload;
    if (!payload.sub || !payload.username || typeof payload.exp !== 'number') return null;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function hasEnvAdminOverride(): boolean {
  const user = process.env.ADMIN_USERNAME?.trim();
  const pass = process.env.ADMIN_PASSWORD?.trim();
  return Boolean(user && pass);
}

export function getAuthStatus() {
  const envConfigured = hasEnvAdminOverride();
  const dbCount = getAdminCount();
  return {
    needsSetup: !envConfigured && dbCount === 0,
    envConfigured,
  };
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.ip || 'unknown';
  return ip;
}

export function checkLoginRateLimit(req: Request): { allowed: boolean; retryAfterSec: number } {
  const key = getClientKey(req);
  const now = Date.now();
  const entry = attemptMap.get(key);
  if (!entry || now > entry.resetAt) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLogin(req: Request): void {
  const key = getClientKey(req);
  const now = Date.now();
  const entry = attemptMap.get(key);
  if (!entry || now > entry.resetAt) {
    attemptMap.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
  } else {
    entry.count += 1;
    attemptMap.set(key, entry);
  }
}

export function clearFailedLogins(req: Request): void {
  attemptMap.delete(getClientKey(req));
}

export function attemptAdminSetup(username: string, password: string): {
  ok: boolean;
  error?: string;
  token?: string;
  username?: string;
} {
  if (hasEnvAdminOverride()) {
    return { ok: false, error: 'Admin credentials are managed by server environment variables.' };
  }
  if (getAdminCount() > 0) {
    return { ok: false, error: 'Initial admin account has already been created.' };
  }
  const cleanUser = username.trim();
  if (cleanUser.length < 3 || cleanUser.length > 48) {
    return { ok: false, error: 'Username must be between 3 and 48 characters.' };
  }
  if (password.length < 8 || password.length > 128) {
    return { ok: false, error: 'Password must be at least 8 characters.' };
  }
  const hash = hashPassword(password);
  const created = createInitialAdmin(cleanUser, hash);
  const token = signSessionToken({ sub: created.id, username: created.username, mode: 'db' });
  return { ok: true, token, username: created.username };
}

export function attemptAdminLogin(
  username: string,
  password: string
): { ok: boolean; token?: string; username?: string; mode?: 'db' | 'env' } {
  const cleanUser = username.trim();
  if (hasEnvAdminOverride()) {
    const envUser = process.env.ADMIN_USERNAME!.trim();
    const envPass = process.env.ADMIN_PASSWORD!.trim();
    const uOk =
      cleanUser.length === envUser.length &&
      crypto.timingSafeEqual(Buffer.from(cleanUser), Buffer.from(envUser));
    const pOk =
      password.length === envPass.length &&
      crypto.timingSafeEqual(Buffer.from(password), Buffer.from(envPass));
    if (uOk && pOk) {
      return {
        ok: true,
        username: envUser,
        mode: 'env',
        token: signSessionToken({ sub: 'env-admin', username: envUser, mode: 'env' }),
      };
    }
    return { ok: false };
  }

  const admin = getAdminByUsername(cleanUser);
  if (!admin) return { ok: false };
  if (!verifyPassword(password, admin.password_hash)) return { ok: false };

  return {
    ok: true,
    username: admin.username,
    mode: 'db',
    token: signSessionToken({ sub: admin.id, username: admin.username, mode: 'db' }),
  };
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  if (payload.mode === 'db' && !getAdminById(payload.sub)) {
    res.status(401).json({ error: 'Admin account no longer exists' });
    return;
  }
  req.admin = payload;
  next();
}
