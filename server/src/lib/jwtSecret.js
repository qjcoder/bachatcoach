/**
 * Single source for the JWT signing secret.
 * Never fall back to a known value in production — a missing env var must fail loudly,
 * otherwise anyone could forge tokens.
 */
export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET is not set');
  }
  return 'dev-secret';
}
