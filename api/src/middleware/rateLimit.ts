import rateLimit from 'express-rate-limit';
import type { Request } from 'express';
import { env } from '../config/env';
import { verifySession } from '../lib/jwt';

const base = {
  standardHeaders: true,
  legacyHeaders: false,
};

const WINDOW_MS = 15 * 60 * 1000;

function sessionUserId(req: Request): string | null {
  const token = req.cookies?.[env.COOKIE_NAME];
  return token ? verifySession(token) : null;
}

// Campus Wi-Fi often puts many students behind one public IP, so signed-in users
// are limited per account and only anonymous traffic is limited per IP.
const anonymousLimiter = rateLimit({
  ...base,
  windowMs: WINDOW_MS,
  limit: 300,
  skip: (req) => sessionUserId(req) !== null,
  message: { error: 'Too many requests. Please try again later.' },
});

const accountLimiter = rateLimit({
  ...base,
  windowMs: WINDOW_MS,
  limit: 600,
  skip: (req) => sessionUserId(req) === null,
  keyGenerator: (req) => sessionUserId(req) ?? 'unknown',
  message: { error: 'Too many requests. Please try again later.' },
});

export const generalLimiter = [anonymousLimiter, accountLimiter];

// Per-email caps in otpService are the real protection here, so the per-IP
// limits are generous enough for many students sharing one campus IP.
export const otpRequestLimiter = rateLimit({
  ...base,
  windowMs: WINDOW_MS,
  limit: 60,
  message: { error: 'Too many code requests. Please wait a few minutes.' },
});

export const otpVerifyLimiter = rateLimit({
  ...base,
  windowMs: WINDOW_MS,
  limit: 120,
  message: { error: 'Too many attempts. Please wait a few minutes.' },
});

// Keyed by user id, so it must run after requireAuth
export const createItemLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 15,
  keyGenerator: (req) => req.user?.id ?? 'anonymous',
  message: { error: 'You have submitted too many reports. Please try again later.' },
});