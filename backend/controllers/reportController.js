const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const PaymentReport = require('../models/PaymentReport');
const { computeReportData, generateReport, validatePeriod } = require('../utils/reports');
const { isValidDateStr } = require('../utils/dates');
const { generatePdf } = require('../utils/pdf');
const Job = require('../models/Job');

// GET /api/employees/:id/reports?from=&to=&page=&limit=
exports.listByEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Employee not found' });

    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '5'), 10) || 5));
    const from = req.query.from ? String(req.query.from) : '';
    const to = req.query.to ? String(req.query.to) : '';
    if (from && !isValidDateStr(from)) return res.status(400).json({ message: 'Invalid "from" date' });
    if (to && !isValidDateStr(to)) return res.status(400).json({ message: 'Invalid "to" date' });

    const filter = { employee: id };
    // Period overlap with [from, to]
    if (from) filter.endDate = { $gte: from };
    if (to) filter.startDate = { $lte: to };

    const [total, items] = await Promise.all([
      PaymentReport.countDocuments(filter),
      PaymentReport.find(filter)
        .sort({ startDate: -1, endDate: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    res.json({
      items,
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
      filters: { from: from || null, to: to || null },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/employees/:id/reports  { startDate, endDate }
exports.generate = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Employee not found' });
    const employee = await Employee.findById(id).lean();
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const startDate = String(req.body.startDate || '');
    const endDate = String(req.body.endDate || '');
    const periodError = validatePeriod(startDate, endDate);
    if (periodError) return res.status(400).json({ message: periodError, code: 'INVALID_PERIOD' });

    const result = await generateReport(employee, startDate, endDate, 'manual');
    if (result.skipped) {
      return res.status(400).json({
        message: 'No worked day in this period: the report was not created',
        code: 'NO_WORKED_DAYS',
      });
    }
    if (result.existed) {
      return res.status(200).json({ report: result.report, existed: true });
    }
    res.status(201).json({ report: result.report, existed: false });
  } catch (err) {
    next(err);
  }
};

async function loadReport(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  const report = await PaymentReport.findById(id).lean();
  if (!report) return null;
  const employee = await Employee.findById(report.employee).select('firstName lastName job photo phone email dailySalary').lean();
  return { ...report, employeeInfo: employee || null };
}

// GET /api/reports/:id
exports.getOne = async (req, res, next) => {
  try {
    const report = await loadReport(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    res.json(report);
  } catch (err) {
    next(err);
  }
};

// PUT /api/reports/:id  { startDate, endDate }
// Changes the period of a report and recalculates days, counters and total from attendance.
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Report not found' });
    const report = await PaymentReport.findById(id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    const startDate = String(req.body.startDate || '');
    const endDate = String(req.body.endDate || '');
    const periodError = validatePeriod(startDate, endDate);
    if (periodError) return res.status(400).json({ message: periodError, code: 'INVALID_PERIOD' });

    if (startDate === report.startDate && endDate === report.endDate) {
      return res.json(await loadReport(id));
    }

    const employee = await Employee.findById(report.employee).lean();
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const duplicate = await PaymentReport.findOne({
      employee: report.employee,
      startDate,
      endDate,
      _id: { $ne: report._id },
    }).lean();
    if (duplicate) {
      return res.status(409).json({ message: 'A report already exists for this period', code: 'REPORT_EXISTS' });
    }

    const data = await computeReportData(employee, startDate, endDate);
    if (data.workedDays === 0) {
      return res.status(400).json({
        message: 'No worked day in this period: the report was not updated',
        code: 'NO_WORKED_DAYS',
      });
    }

    report.set({
      startDate,
      endDate,
      employeeName: `${employee.firstName} ${employee.lastName}`,
      job: employee.job || '',
      ...data,
      generatedAt: new Date(),
    });
    await report.save();

    res.json(await loadReport(id));
  } catch (err) {
    next(err);
  }
};

// POST /api/reports/:id/refresh
// Recalculates the report with the current attendance data of its period.
exports.refresh = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Report not found' });
    const report = await PaymentReport.findById(id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    const employee = await Employee.findById(report.employee).lean();
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const data = await computeReportData(employee, report.startDate, report.endDate);
    report.set({
      employeeName: `${employee.firstName} ${employee.lastName}`,
      job: employee.job || '',
      ...data,
      generatedAt: new Date(),
    });
    await report.save();

    res.json(await loadReport(id));
  } catch (err) {
    next(err);
  }
};

// DELETE /api/reports/:id
exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Report not found' });
    const deleted = await PaymentReport.findByIdAndDelete(id).lean();
    if (!deleted) return res.status(404).json({ message: 'Report not found' });
    res.json({ message: 'Report deleted', id });
  } catch (err) {
    next(err);
  }
};

// GET /api/reports/:id/pdf?lang=fr|en|ro
exports.pdf = async (req, res, next) => {
  try {
    const report = await loadReport(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    const lang = ['fr', 'en', 'ro'].includes(String(req.query.lang)) ? String(req.query.lang) : 'fr';
    const safeName = `${report.employeeName || 'employee'}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'employee';
    const filename = `util-building-2006-report-${safeName}-${report.startDate}_${report.endDate}.pdf`;

    // Job name in the report language, when the job still exists in the job list.
    let jobLabel = report.job || '';
    if (report.job) {
      const job = await Job.findOne({ name: report.job }).lean();
      const tr = job && job.translations;
      if (tr && tr[lang]) jobLabel = tr[lang];
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    generatePdf({ ...report, jobLabel }, lang, res);
  } catch (err) {
    next(err);
  }
};
