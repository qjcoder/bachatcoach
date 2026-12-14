import { rateLimit } from 'express-rate-limit';

const base = {
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a few minutes and try again.' },
};

/** Login / register / social sign-in: slows credential stuffing. */
export const authLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 40 });

/** OTP send + verify: 6-digit codes must not be brute-forceable. */
export const otpLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 12 });
