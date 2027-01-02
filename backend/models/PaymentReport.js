const mongoose = require('mongoose');

const daySchema = new mongoose.Schema(
  {
    date: { type: String, required: true }, // YYYY-MM-DD
    status: { type: String, default: null }, // worked | sick | absent | null (not recorded)
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    employeeName: { type: String, default: '' },
    job: { type: String, default: '' },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    days: { type: [daySchema], default: [] },
    totalDays: { type: Number, default: 0 },
    workedDays: { type: Number, default: 0 },
    sickDays: { type: Number, default: 0 },
    absentDays: { type: Number, default: 0 },
    unrecordedDays: { type: Number, default: 0 },
    dailySalary: { type: Number, default: 0 },
    totalSalary: { type: Number, default: 0 },
    type: { type: String, enum: ['auto', 'manual'], default: 'auto' },
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

reportSchema.index({ employee: 1, startDate: 1, endDate: 1 }, { unique: true });

module.exports = mongoose.model('PaymentReport', reportSchema);
