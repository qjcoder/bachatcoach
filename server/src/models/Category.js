import mongoose from 'mongoose';

/** User-created category (shown next to the built-ins). Transactions store it as category "other"/"other_income" + customCategory = name. */
const categorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: ['expense', 'income'], required: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    nameKey: { type: String, required: true, trim: true, lowercase: true, maxlength: 40 },
    icon: { type: String, trim: true, default: 'pricetag', maxlength: 40 },
    color: { type: String, trim: true, default: '#7A7F8C', maxlength: 9 },
  },
  { timestamps: true }
);

categorySchema.index({ user: 1, kind: 1, nameKey: 1 }, { unique: true });

categorySchema.pre('validate', function setNameKey() {
  this.nameKey = String(this.name || '')
    .trim()
    .toLowerCase();
});

export default mongoose.model('Category', categorySchema);
