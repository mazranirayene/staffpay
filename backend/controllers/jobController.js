const mongoose = require('mongoose');
const Job = require('../models/Job');
const Employee = require('../models/Employee');

const MAX_NAME = 40;

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanName(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/\s+/g, ' ')
    .trim();
}

function validateName(name) {
  if (!name) return { code: 'JOB_NAME_REQUIRED', message: 'Job name is required' };
  if (name.length > MAX_NAME) return { code: 'JOB_NAME_TOO_LONG', message: 'Job name is too long' };
  return null;
}

// GET /api/jobs
exports.list = async (req, res, next) => {
  try {
    const jobs = await Job.find().sort({ order: 1, name: 1 }).lean();
    res.json(jobs);
  } catch (err) {
    next(err);
  }
};

// POST /api/jobs  { name }
exports.create = async (req, res, next) => {
  try {
    const name = cleanName(req.body.name);
    const invalid = validateName(name);
    if (invalid) return res.status(400).json({ message: invalid.message, code: invalid.code });

    const duplicate = await Job.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, 'i') }).lean();
    if (duplicate) return res.status(409).json({ message: 'This job already exists', code: 'JOB_EXISTS' });

    const last = await Job.findOne().sort({ order: -1 }).select('order').lean();
    const job = await Job.create({ name, order: (last ? Number(last.order) || 0 : 0) + 1 });
    res.status(201).json(job);
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(409).json({ message: 'This job already exists', code: 'JOB_EXISTS' });
    }
    next(err);
  }
};

// PUT /api/jobs/:id  { name }
exports.update = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Job not found', code: 'JOB_NOT_FOUND' });
    }
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found', code: 'JOB_NOT_FOUND' });

    const name = cleanName(req.body.name);
    const invalid = validateName(name);
    if (invalid) return res.status(400).json({ message: invalid.message, code: invalid.code });

    const duplicate = await Job.findOne({
      _id: { $ne: job._id },
      name: new RegExp(`^${escapeRegex(name)}$`, 'i'),
    }).lean();
    if (duplicate) return res.status(409).json({ message: 'This job already exists', code: 'JOB_EXISTS' });

    const oldName = job.name;
    if (name !== oldName) {
      job.name = name;
      await job.save();
      // Keep the employees that use this job up to date.
      await Employee.updateMany({ job: oldName }, { $set: { job: name } });
    }
    res.json(job);
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(409).json({ message: 'This job already exists', code: 'JOB_EXISTS' });
    }
    next(err);
  }
};

// DELETE /api/jobs/:id
exports.remove = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Job not found', code: 'JOB_NOT_FOUND' });
    }
    const job = await Job.findById(req.params.id).lean();
    if (!job) return res.status(404).json({ message: 'Job not found', code: 'JOB_NOT_FOUND' });

    const inUse = await Employee.countDocuments({ job: job.name });
    if (inUse > 0) {
      return res.status(409).json({
        message: 'This job is used by an employee',
        code: 'JOB_IN_USE',
        count: inUse,
      });
    }

    await Job.deleteOne({ _id: job._id });
    res.json({ message: 'Job deleted', id: job._id });
  } catch (err) {
    next(err);
  }
};
