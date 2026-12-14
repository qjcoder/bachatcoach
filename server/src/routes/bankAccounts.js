import express from 'express';
import mongoose from 'mongoose';
import BankAccount from '../models/BankAccount.js';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import { convert, getRates, normalizeCurrency } from '../lib/fx.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();
router.use(auth);

function normalizeName(value) {
  return typeof value === 'string' ? value.trim().slice(0, 80) : '';
}

/** Income adds; expense + savings subtract. */
function signedAmountExpr() {
  return {
    $cond: [
      { $eq: ['$type', 'income'] },
      '$amount',
      { $multiply: ['$amount', -1] },
    ],
  };
}

async function paymentBalances(userId, accounts, userCurrency, rates) {
  const userOid = new mongoose.Types.ObjectId(userId);
  const accountIds = accounts.map((a) => a._id);
  const nameToId = new Map(
    accounts.map((a) => [String(a.name || '').trim().toLowerCase(), String(a._id)])
  );
  const accountCurrency = new Map(
    accounts.map((a) => [String(a._id), normalizeCurrency(a.currency, userCurrency)])
  );
  const curOf = (c) => normalizeCurrency(c, userCurrency);

  const [cashRows, byIdRows, byNameRows] = await Promise.all([
    // Cash wallet: explicit cash, or no bank link
    Transaction.aggregate([
      {
        $match: {
          user: userOid,
          $and: [
            {
              $or: [{ paymentMethod: 'cash' }, { paymentMethod: { $exists: false } }, { paymentMethod: null }],
            },
            {
              $or: [{ bankAccount: null }, { bankAccount: { $exists: false } }],
            },
          ],
        },
      },
      { $group: { _id: '$currency', balance: { $sum: signedAmountExpr() } } },
    ]),
    // Linked bank account id (income/expense/savings into that account)
    accountIds.length
      ? Transaction.aggregate([
          {
            $match: {
              user: userOid,
              bankAccount: { $in: accountIds },
            },
          },
          {
            $group: {
              _id: { account: '$bankAccount', currency: '$currency' },
              balance: { $sum: signedAmountExpr() },
            },
          },
        ])
      : Promise.resolve([]),
    // Legacy rows: bank payment with name snapshot but missing live ref
    Transaction.aggregate([
      {
        $match: {
          user: userOid,
          paymentMethod: { $in: ['bank', 'jazzcash', 'easypaisa', 'card'] },
          $or: [{ bankAccount: null }, { bankAccount: { $exists: false } }],
          bankAccountName: { $type: 'string', $ne: '' },
        },
      },
      {
        $group: {
          _id: {
            name: { $toLower: { $trim: { input: '$bankAccountName' } } },
            currency: '$currency',
          },
          balance: { $sum: signedAmountExpr() },
        },
      },
    ]),
  ]);

  // Each account's balance is kept in the account's own currency.
  const byAccount = new Map(
    accounts.map((a) => [String(a._id), Number(a.openingBalance) || 0])
  );
  const addToAccount = (id, amount, fromCurrency) => {
    const target = accountCurrency.get(id) || userCurrency;
    byAccount.set(id, (byAccount.get(id) || 0) + convert(amount, curOf(fromCurrency), target, rates));
  };

  for (const row of byIdRows) addToAccount(String(row._id.account), Number(row.balance) || 0, row._id.currency);
  for (const row of byNameRows) {
    const id = nameToId.get(String(row._id.name || '').trim().toLowerCase());
    if (!id) continue;
    addToAccount(id, Number(row.balance) || 0, row._id.currency);
  }

  let cashBalance = 0;
  for (const row of cashRows) cashBalance += convert(Number(row.balance) || 0, curOf(row._id), userCurrency, rates);

  return { cashBalance, byAccount, accountCurrency };
}

function cleanColor(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : '';
}

router.get('/', async (req, res, next) => {
  try {
    const userDoc = await User.findById(req.userId).select('currency').lean();
    const userCurrency = normalizeCurrency(userDoc?.currency, 'PKR');
    const { rates, updatedAt, source } = await getRates();
    const accounts = await BankAccount.find({ user: req.userId }).sort({ name: 1 }).lean();
    const balances = await paymentBalances(req.userId, accounts, userCurrency, rates);

    let totalBalance = balances.cashBalance;
    const out = accounts.map((account) => {
      const id = String(account._id);
      const currency = balances.accountCurrency.get(id) || userCurrency;
      const balance = balances.byAccount.get(id) || 0;
      const balanceConverted = convert(balance, currency, userCurrency, rates);
      totalBalance += balanceConverted;
      return { ...account, currency, balance, balanceConverted };
    });

    res.json({
      currency: userCurrency,
      cashBalance: balances.cashBalance,
      totalBalance,
      rates: { updatedAt, source },
      accounts: out,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const name = normalizeName(req.body?.name);
    if (!name) return res.status(400).json({ message: 'Account name is required' });

    const userDoc = await User.findById(req.userId).select('currency').lean();
    const currency = normalizeCurrency(req.body?.currency) || normalizeCurrency(userDoc?.currency, 'PKR');
    const openingBalance = Number(req.body?.openingBalance);

    const account = await BankAccount.create({
      user: req.userId,
      name,
      currency,
      color: cleanColor(req.body?.color),
      openingBalance: Number.isFinite(openingBalance) ? openingBalance : 0,
    });
    res.status(201).json({
      ...account.toObject(),
      balance: account.openingBalance || 0,
      balanceConverted: 0,
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(400).json({ message: 'You already have an account with this name' });
    }
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const account = await BankAccount.findOne({ _id: req.params.id, user: req.userId });
    if (!account) return res.status(404).json({ message: 'Bank account not found' });

    if (req.body?.name !== undefined) {
      const name = normalizeName(req.body.name);
      if (!name) return res.status(400).json({ message: 'Account name is required' });
      account.name = name;
    }
    if (req.body?.currency !== undefined) {
      const code = normalizeCurrency(req.body.currency);
      if (!code) return res.status(400).json({ message: 'Invalid currency' });
      account.currency = code;
    }
    if (req.body?.color !== undefined) account.color = cleanColor(req.body.color);
    if (req.body?.openingBalance !== undefined) {
      const ob = Number(req.body.openingBalance);
      if (!Number.isFinite(ob)) return res.status(400).json({ message: 'Invalid opening balance' });
      account.openingBalance = ob;
    }
    await account.save();

    // Keep transaction snapshots in sync with the renamed account.
    await Transaction.updateMany(
      { user: req.userId, bankAccount: account._id },
      { $set: { bankAccountName: account.name } }
    );

    res.json(account);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(400).json({ message: 'You already have an account with this name' });
    }
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const account = await BankAccount.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!account) return res.status(404).json({ message: 'Bank account not found' });

    // Keep historical name on transactions; drop the live ref.
    await Transaction.updateMany(
      { user: req.userId, bankAccount: account._id },
      { $unset: { bankAccount: 1 } }
    );

    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
