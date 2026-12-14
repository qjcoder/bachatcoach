import express from 'express';
import Category from '../models/Category.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();
router.use(auth);

const MAX_PER_KIND = 60;

function clean(body) {
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 40) : '';
  const kind = body?.kind === 'income' ? 'income' : 'expense';
  const icon =
    typeof body?.icon === 'string' && /^[a-z0-9-]{1,40}$/.test(body.icon) ? body.icon : 'pricetag';
  const color =
    typeof body?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(body.color) ? body.color : '#7A7F8C';
  return { name, kind, icon, color };
}

router.get('/', async (req, res, next) => {
  try {
    const items = await Category.find({ user: req.userId }).sort({ createdAt: 1 }).lean();
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, kind, icon, color } = clean(req.body);
    if (!name) return res.status(400).json({ message: 'Category name is required' });
    const count = await Category.countDocuments({ user: req.userId, kind });
    if (count >= MAX_PER_KIND) {
      return res.status(400).json({ message: 'Too many custom categories' });
    }
    const created = await Category.create({ user: req.userId, name, kind, icon, color });
    res.status(201).json(created);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(400).json({ message: 'You already have a category with this name' });
    }
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const removed = await Category.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!removed) return res.status(404).json({ message: 'Category not found' });
    // Past transactions keep their customCategory text, so history is untouched.
    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
