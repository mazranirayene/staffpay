const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const PaymentReport = require('../models/PaymentReport');
const { eachDay, isValidDateStr, previousPeriod } = require('./dates');

/**
 * Compute the day list, counters and total salary for one employee and one period
 * from the attendance records.
 * Rule: only worked days are paid (worked = paid, sick = unpaid, absent = unpaid).
 */
async function computeReportData(employee, startDate, endDate) {
  const dates = eachDay(startDate, endDate);
  const records = await Attendance.find({
    employee: employee._id,
    date: { $gte: startDate, $lte: endDate },
  }).lean();

  const byDate = new Map(records.map((r) => [r.date, r.status]));
  const days = dates.map((date) => ({ date, status: byDate.get(date) || null }));

  const workedDays = days.filter((d) => d.status === 'worked').length;
  const sickDays = days.filter((d) => d.status === 'sick').length;
  const absentDays = days.filter((d) => d.status === 'absent').length;
  const unrecordedDays = days.length - workedDays - sickDays - absentDays;
  const dailySalary = Number(employee.dailySalary) || 0;
  const totalSalary = Math.round(workedDays * dailySalary * 100) / 100;

  return {
    days,
    totalDays: days.length,
    workedDays,
    sickDays,
    absentDays,
    unrecordedDays,
    dailySalary,
    totalSalary,
  };
}

/**
 * Build and save a payment report for one employee and one period.
 * If the employee worked 0 days in the period, no report is created.
 */
async function generateReport(employee, startDate, endDate, type = 'auto') {
  const existing = await PaymentReport.findOne({ employee: employee._id, startDate, endDate });
  if (existing) {
    // Recalculate the existing report with the current attendance data.
    const data = await computeReportData(employee, startDate, endDate);
    existing.set({
      employeeName: `${employee.firstName} ${employee.lastName}`,
      job: employee.job || '',
      ...data,
      generatedAt: new Date(),
    });
    await existing.save();
    return { report: existing, created: false, skipped: false, existed: true, updated: true };
  }

  const data = await computeReportData(employee, startDate, endDate);

  if (data.workedDays === 0) {
    return { report: null, created: false, skipped: true, existed: false };
  }

  const report = await PaymentReport.create({
    employee: employee._id,
    employeeName: `${employee.firstName} ${employee.lastName}`,
    job: employee.job || '',
    startDate,
    endDate,
    ...data,
    type,
    generatedAt: new Date(),
  });

  return { report, created: true, skipped: false, existed: false };
}

/**
 * Automatic run: creates reports for the last completed half-month period
 * for every employee that has at least one worked day in that period.
 */
async function runAutoReports(now = new Date()) {
  const { startDate, endDate } = previousPeriod(now);
  const employees = await Employee.find().lean();
  let created = 0;
  let skipped = 0;
  let existed = 0;

  for (const emp of employees) {
    const result = await generateReport(emp, startDate, endDate, 'auto');
    if (result.created) created += 1;
    else if (result.skipped) skipped += 1;
    else if (result.existed) existed += 1;
  }

  const summary = { startDate, endDate, employees: employees.length, created, skipped, existed };
  console.log('[auto-reports]', JSON.stringify(summary));
  return summary;
}

function validatePeriod(startDate, endDate) {
  if (!isValidDateStr(startDate) || !isValidDateStr(endDate)) {
    return 'Invalid date format (expected YYYY-MM-DD)';
  }
  if (startDate > endDate) return 'Start date must be before or equal to end date';
  return null;
}

module.exports = { computeReportData, generateReport, runAutoReports, validatePeriod };
