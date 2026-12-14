import express from 'express';
import Transaction from '../models/Transaction.js';
import BankAccount from '../models/BankAccount.js';
import User from '../models/User.js';
import { normalizeCurrency } from '../lib/fx.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

router.use(auth);

function publicReceiptRef(value) {
  if (!value || typeof value !== 'string') return '';
  if (value.startsWith('data:')) return 'legacy';
  if (value.startsWith('drive:') && value.length <= 200) return value;
  return '';
}

function acceptReceiptRef(value) {
  if (!value) return '';
  if (typeof value !== 'string') {
    const err = new Error('Invalid receipt');
    err.status = 400;
    throw err;
  }
  if (value.startsWith('data:') || value.length > 200 || !value.startsWith('drive:')) {
    const err = new Error('Receipt photos must be saved to Google Drive');
    err.status = 400;
    throw err;
  }
  return value;
}

function normalizeTags(value) {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(
      value
        .filter((t) => typeof t === 'string')
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => t.slice(0, 32))
    ),
  ].slice(0, 12);
}

async function resolveBankAccount(userId, paymentMethod, bankAccountId) {
  if (paymentMethod !== 'bank') {
    return { bankAccount: null, bankAccountName: '', currency: '' };
  }
  if (!bankAccountId) {
    const err = new Error('Select a bank account');
    err.status = 400;
    throw err;
  }
  const account = await BankAccount.findOne({ _id: bankAccountId, user: userId }).lean();
  if (!account) {
    const err = new Error('Bank account not found');
    err.status = 400;
    throw err;
  }
  return { bankAccount: account._id, bankAccountName: account.name, currency: account.currency || '' };
}

function serializeTxn(t) {
  const doc = typeof t.toObject === 'function' ? t.toObject() : t;
  return {
    ...doc,
    receiptImage: publicReceiptRef(doc.receiptImage),
    bankAccount: doc.bankAccount ? String(doc.bankAccount) : null,
    bankAccountName: doc.bankAccountName || '',
  };
}

router.get('/', async (req, res, next) => {
  try {
    const { type, month, year, category, from, to, limit = 50 } = req.query;
    const filter = { user: req.userId };

    if (type) filter.type = type;
    if (category) filter.category = category;

    if (from && to) {
      const fromDate = new Date(from);
      const toDate = new Date(to);
      if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
        return res.status(400).json({ message: 'Invalid date range' });
      }
      filter.date = {
        $gte: fromDate,
        $lte: toDate,
      };
    } else if (month && year) {
      const m = Number(month) - 1;
      const y = Number(year);
      filter.date = {
        $gte: new Date(y, m, 1),
        $lt: new Date(y, m + 1, 1),
      };
    }

    const transactions = await Transaction.find(filter)
      .select(
        'type amount currency category customCategory paymentMethod bankAccount bankAccountName note tags date receiptImage'
      )
      .sort({ date: -1 })
      .limit(Math.min(Math.max(Number(limit) || 50, 1), 2000))
      .lean();

    res.json(transactions.map(serializeTxn));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({ _id: req.params.id, user: req.userId }).lean();
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
    res.json(serializeTxn(transaction));
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({ _id: req.params.id, user: req.userId });
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });

    const {
      type,
      amount,
      currency,
      category,
      paymentMethod,
      bankAccount,
      note,
      tags,
      customCategory,
      date,
      receiptImage,
      recurringMonthly,
    } = req.body;

    if (type != null) {
      if (!['expense', 'income', 'savings'].includes(type)) {
        return res.status(400).json({ message: 'Invalid transaction type' });
      }
      transaction.type = type;
      if (type === 'savings') transaction.category = 'savings';
    }

    if (amount != null) {
      const nextAmount = Number(amount);
      if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
        return res.status(400).json({ message: 'Enter a valid amount' });
      }
      transaction.amount = nextAmount;
    }

    if (currency != null) {
      const code = normalizeCurrency(currency);
      if (!code) return res.status(400).json({ message: 'Invalid currency' });
      transaction.currency = code;
    }

    if (category != null && transaction.type !== 'savings') transaction.category = category;
    if (paymentMethod != null) transaction.paymentMethod = paymentMethod;
    if (note != null) transaction.note = note;
    if (tags != null) {
      transaction.tags = normalizeTags(tags);
    }
    if (date) transaction.date = new Date(date);
    if (typeof recurringMonthly === 'boolean') {
      transaction.recurringMonthly = recurringMonthly;
    }

    if (customCategory != null) {
      const trimmedCustom = typeof customCategory === 'string' ? customCategory.trim() : '';
      const nextCategory = category != null ? category : transaction.category;
      if ((nextCategory === 'other' || nextCategory === 'other_income') && !trimmedCustom) {
        return res.status(400).json({ message: 'Custom category is required for Other' });
      }
      transaction.customCategory = transaction.type === 'savings' ? '' : trimmedCustom;
    }

    if (receiptImage) {
      transaction.receiptImage = acceptReceiptRef(receiptImage);
    }

    if (paymentMethod != null || bankAccount !== undefined) {
      const method =
        paymentMethod != null ? paymentMethod : transaction.paymentMethod || 'cash';
      if (paymentMethod != null) transaction.paymentMethod = method;
      const resolved = await resolveBankAccount(req.userId, method, bankAccount);
      transaction.bankAccount = resolved.bankAccount || undefined;
      transaction.bankAccountName = resolved.bankAccountName;
    }

    await transaction.save();
    res.json(serializeTxn(transaction));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      type,
      amount,
      currency,
      category,
      paymentMethod,
      bankAccount,
      note,
      tags,
      customCategory,
      date,
      receiptImage,
      recurringMonthly,
    } = req.body;
    if (!type || amount == null) {
      return res.status(400).json({ message: 'Type and amount are required' });
    }
    if (!['expense', 'income', 'savings'].includes(type)) {
      return res.status(400).json({ message: 'Invalid transaction type' });
    }

    const trimmedCustom = typeof customCategory === 'string' ? customCategory.trim() : '';
    const resolvedCategory = type === 'savings' ? 'savings' : category;
    if ((resolvedCategory === 'other' || resolvedCategory === 'other_income') && !trimmedCustom) {
      return res.status(400).json({ message: 'Custom category is required for Other' });
    }

    const receiptRef = acceptReceiptRef(receiptImage);
    const method = paymentMethod || 'cash';
    const bank = await resolveBankAccount(req.userId, method, bankAccount);

    const userDoc = await User.findById(req.userId).select('currency').lean();
    const txnCurrency =
      normalizeCurrency(currency) || normalizeCurrency(bank.currency) || normalizeCurrency(userDoc?.currency, 'PKR');

    const transaction = await Transaction.create({
      user: req.userId,
      type,
      amount,
      currency: txnCurrency,
      category: resolvedCategory,
      paymentMethod: method,
      bankAccount: bank.bankAccount || undefined,
      bankAccountName: bank.bankAccountName,
      note,
      tags: normalizeTags(tags),
      customCategory: type === 'savings' ? '' : trimmedCustom,
      date: date ? new Date(date) : new Date(),
      receiptImage: receiptRef,
      recurringMonthly: type !== 'savings' && Boolean(recurringMonthly),
    });

    res.status(201).json(serializeTxn(transaction));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!result) return res.status(404).json({ message: 'Transaction not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
