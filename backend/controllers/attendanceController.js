const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const { toDateStr, isValidDateStr } = require('../utils/dates');

const STATUSES = ['worked', 'sick', 'absent'];

async function buildDayView(date) {
  const [employees, records] = await Promise.all([
    Employee.find().sort({ firstName: 1, lastName: 1 }).lean(),
    Attendance.find({ date }).lean(),
  ]);
  const byEmployee = new Map(records.map((r) => [String(r.employee), r.status]));
  const items = employees.map((e) => ({
    employee: {
      _id: e._id,
      firstName: e.firstName,
      lastName: e.lastName,
      fullName: `${e.firstName} ${e.lastName}`,
      dailySalary: e.dailySalary,
      photo: e.photo,
    },
    status: byEmployee.get(String(e._id)) || null,
  }));
  return { date, items };
}

exports.getByDate = async (req, res, next) => {
  try {
    const date = req.query.date ? String(req.query.date) : toDateStr(new Date());
    if (!isValidDateStr(date)) return res.status(400).json({ message: 'Invalid date format (expected YYYY-MM-DD)' });
    res.json(await buildDayView(date));
  } catch (err) {
    next(err);
  }
};

// Body: { date: 'YYYY-MM-DD', entries: [{ employee: id, status: 'worked' | 'sick' | 'absent' }] }
exports.save = async (req, res, next) => {
  try {
    const date = String(req.body.date || '');
    const entries = Array.isArray(req.body.entries) ? req.body.entries : [];
    if (!isValidDateStr(date)) return res.status(400).json({ message: 'Invalid date format (expected YYYY-MM-DD)' });
    if (!entries.length) return res.status(400).json({ message: 'No attendance entries to save' });

    const ops = [];
    for (const entry of entries) {
      const empId = String(entry.employee || '');
      const status = String(entry.status || '');
      if (!mongoose.isValidObjectId(empId)) return res.status(400).json({ message: 'Invalid employee id' });
      if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid attendance status' });
      ops.push({
        updateOne: {
          filter: { employee: empId, date },
          update: { $set: { status } },
          upsert: true,
        },
      });
    }

    const validEmployees = await Employee.find({ _id: { $in: ops.map((o) => o.updateOne.filter.employee) } }).select('_id').lean();
    if (validEmployees.length !== new Set(ops.map((o) => o.updateOne.filter.employee)).size) {
      return res.status(400).json({ message: 'One or more employees do not exist' });
    }

    await Attendance.bulkWrite(ops);
    res.json(await buildDayView(date));
  } catch (err) {
    next(err);
  }
};
