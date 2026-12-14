import express from 'express';
import { auth } from '../middleware/auth.js';
import { getRates } from '../lib/fx.js';

const router = express.Router();
router.use(auth);

/** USD-based rate table. Clients convert: amount / rates[from] * rates[to]. */
router.get('/rates', async (_req, res, next) => {
  try {
    const data = await getRates();
    res.set('Cache-Control', 'private, max-age=300');
    res.json({ base: 'USD', ...data });
  } catch (err) {
    next(err);
  }
});

export default router;
