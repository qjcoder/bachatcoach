import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { authLimiter, otpLimiter } from './middleware/rateLimit.js';
import { connectDb } from './db.js';
import authRoutes from './routes/auth.js';
import transactionRoutes from './routes/transactions.js';
import contactRoutes from './routes/contacts.js';
import goalRoutes from './routes/goals.js';
import dashboardRoutes from './routes/dashboard.js';
import backupRoutes from './routes/backup.js';
import bankAccountRoutes from './routes/bankAccounts.js';
import searchRoutes from './routes/search.js';
import fxRoutes from './routes/fx.js';
import categoryRoutes from './routes/categories.js';
import { PRIVACY_HTML, TERMS_HTML, ACCOUNT_DELETION_HTML } from './legalPages.js';

const app = express();

// Vercel sits behind a proxy; needed so rate limiting sees the real client IP.
app.set('trust proxy', 1);
// CSP off: the legal pages are served as self-contained HTML with inline styles.
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '4.5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'BachatCoach API' });
});

function sendLegal(res, html) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).send(html);
}

app.get(['/privacy', '/api/privacy'], (_req, res) => sendLegal(res, PRIVACY_HTML));
app.get(['/terms', '/api/terms'], (_req, res) => sendLegal(res, TERMS_HTML));
app.get(['/delete-account', '/api/delete-account', '/account-deletion', '/api/account-deletion'], (_req, res) =>
  sendLegal(res, ACCOUNT_DELETION_HTML)
);

app.use(async (_req, _res, next) => {
  try {
    await connectDb();
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth/otp', otpLimiter);
app.post(['/api/auth/login', '/api/auth/register', '/api/auth/google', '/api/auth/apple'], authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/backup', backupRoutes);
app.use('/api/bank-accounts', bankAccountRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/fx', fxRoutes);
app.use('/api/categories', categoryRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || 500;
  // Don't leak internals (db errors, stack hints) on unexpected failures.
  const message = status >= 500 ? 'Server error' : err.message || 'Request failed';
  res.status(status).json({ message });
});

export default app;
