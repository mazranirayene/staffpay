const mongoose = require('mongoose');

const translationSchema = new mongoose.Schema(
  {
    fr: { type: String, default: '', trim: true },
    en: { type: String, default: '', trim: true },
    ro: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const jobSchema = new mongoose.Schema(
  {
    // Base name (the French value). Employees and reports store this value.
    name: { type: String, required: true, trim: true, unique: true },
    // Name in each interface language.
    translations: { type: translationSchema, default: () => ({ fr: '', en: '', ro: '' }) },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Job', jobSchema);
