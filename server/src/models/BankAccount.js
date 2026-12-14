import mongoose from 'mongoose';

const bankAccountSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    /** ISO currency this account is held in (any currency the user needs). */
    currency: { type: String, trim: true, uppercase: true, default: '', maxlength: 3 },
    color: { type: String, trim: true, default: '', maxlength: 9 },
    /** Money already in the account when the user started tracking it (in `currency`). */
    openingBalance: { type: Number, default: 0 },
    nameKey: { type: String, required: true, trim: true, lowercase: true, maxlength: 80 },
  },
  { timestamps: true }
);

bankAccountSchema.index({ user: 1, nameKey: 1 }, { unique: true });

bankAccountSchema.pre('validate', function setNameKey() {
  this.nameKey = String(this.name || '')
    .trim()
    .toLowerCase();
});

export default mongoose.model('BankAccount', bankAccountSchema);
