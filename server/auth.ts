import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db.ts';

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  category: string;
  is_demo: number;
  is_verified: number;
  onboarding_completed: number;
}

export interface AuthedRequest extends Request {
  user?: AuthUser;
  sessionToken?: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createSession(userId: number, rememberMe = false): string {
  const token = crypto.randomBytes(32).toString('hex');
  const days = rememberMe ? 30 : 2;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    expiresAt
  );
  return token;
}

export function revokeSession(token: string): void {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function getUserFromToken(token: string | undefined): AuthUser | null {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.full_name, u.category, u.is_demo, u.is_verified, u.onboarding_completed, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token) as (AuthUser & { expires_at: string }) | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    category: row.category,
    is_demo: row.is_demo,
    is_verified: row.is_verified,
    onboarding_completed: row.onboarding_completed,
  };
}

const SESSION_COOKIE_NAME = 'nexora_session';

function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') return proto.split(',')[0].trim() === 'https';
  return false;
}

export function setSessionCookie(req: Request, res: Response, token: string, rememberMe = false): void {
  const maxAge = (rememberMe ? 30 : 2) * 24 * 60 * 60;
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAge}`,
  ];
  if (isHttpsRequest(req)) {
    parts.push('SameSite=None', 'Secure');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttpsRequest(req)) {
    parts.push('SameSite=None', 'Secure');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function extractCookieToken(req: Request): string | undefined {
  const raw = req.headers.cookie;
  if (!raw) return undefined;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === SESSION_COOKIE_NAME) {
      try {
        const val = decodeURIComponent(part.slice(idx + 1).trim());
        return val.length > 0 ? val : undefined;
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

export function extractBearerToken(req: Request): string | undefined {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    if (token.length > 0) return token;
  }
  return extractCookieToken(req);
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const user = getUserFromToken(token);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }
  req.user = user;
  req.sessionToken = token;
  next();
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Za-z]/.test(password)) return 'Password must include at least one letter.';
  if (!/[0-9]/.test(password)) return 'Password must include at least one number.';
  return null;
}

/**
 * Computes real portfolio verification eligibility:
 * Requires completed headline & bio, >= 2 skills, >= 1 project with a valid URL, and >= 1 service.
 */
export function evaluateUserVerification(userId: number): {
  verified: boolean;
  criteria: { label: string; met: boolean }[];
} {
  const profile = db.prepare('SELECT headline, bio FROM profiles WHERE user_id = ?').get(userId) as
    | { headline: string; bio: string }
    | undefined;
  const skillCount = (
    db.prepare('SELECT COUNT(*) as c FROM user_skills WHERE user_id = ?').get(userId) as { c: number }
  ).c;
  const projectWithEvidenceCount = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM portfolio_projects
         WHERE user_id = ? AND (LENGTH(TRIM(project_url)) > 0 OR LENGTH(TRIM(github_url)) > 0)`
      )
      .get(userId) as { c: number }
  ).c;
  const serviceCount = (
    db.prepare('SELECT COUNT(*) as c FROM services WHERE user_id = ?').get(userId) as { c: number }
  ).c;

  const criteria = [
    {
      label: 'Profile headline and bio completed',
      met: Boolean(profile && profile.headline.trim().length >= 6 && profile.bio.trim().length >= 20),
    },
    {
      label: 'At least 2 documented skills',
      met: skillCount >= 2,
    },
    {
      label: 'At least 1 project with verifiable link (GitHub or live URL)',
      met: projectWithEvidenceCount >= 1,
    },
    {
      label: 'At least 1 offered service defined',
      met: serviceCount >= 1,
    },
  ];

  const verified = criteria.every((c) => c.met);
  db.prepare('UPDATE users SET is_verified = ? WHERE id = ?').run(verified ? 1 : 0, userId);
  return { verified, criteria };
}
