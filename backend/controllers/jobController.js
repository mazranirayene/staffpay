const mongoose = require('mongoose');
const Job = require('../models/Job');
const Employee = require('../models/Employee');
const PaymentReport = require('../models/PaymentReport');
const { translateAll, LANGS, MAX_LENGTH } = require('../utils/translate');

const MAX_NAME = MAX_LENGTH;

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanName(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/\s+/g, ' ')
    .trim();
}

// Reads { fr, en, ro } from the request body. Accepts `translations` or top-level fields (`name` = fr).
function readTranslations(body) {
  const src = body && typeof body.translations === 'object' && body.translations ? body.translations : body || {};
  const pick = (key) => cleanName(src[key] !== undefined ? src[key] : key === 'fr' ? body && body.name : undefined);
  const fr = pick('fr');
  const en = pick('en');
  const ro = pick('ro');
  return { fr, en: en || fr, ro: ro || fr };
}

function validateTranslations(tr) {
  if (!tr.fr) return { code: 'JOB_NAME_REQUIRED', message: 'Job name is required' };
  for (const lang of LANGS) {
    if (tr[lang].length > MAX_NAME) return { code: 'JOB_NAME_TOO_LONG', message: 'Job name is too long' };
  }
  return null;
}

// A name is a duplicate when it equals any existing value, in any language (case-insensitive).
async function findDuplicate(tr, excludeId) {
  const or = [];
  for (const lang of LANGS) {
    const re = new RegExp(`^${escapeRegex(tr[lang])}$`, 'i');
    or.push({ [`translations.${lang}`]: re });
    if (lang === 'fr') or.push({ name: re });
  }
  const filter = { $or: or };
  if (excludeId) filter._id = { $ne: excludeId };
  return Job.findOne(filter).lean();
}

// Normalizes a stored job: fills missing translations with the base name.
function withTranslations(job) {
  const tr = job.translations || {};
  const base = job.name;
  return {
    ...job,
    translations: {
      fr: tr.fr || base,
      en: tr.en || base,
      ro: tr.ro || base,
    },
  };
}

// GET /api/jobs
exports.list = async (req, res, next) => {
  try {
    const jobs = await Job.find().sort({ order: 1, name: 1 }).lean();
    res.json(jobs.map(withTranslations));
  } catch (err) {
    next(err);
  }
};

// POST /api/jobs/translate  { text, from }
// Returns the text translated in the three languages: { fr, en, ro }.
exports.translate = async (req, res, next) => {
  try {
    const text = cleanName(req.body && req.body.text);
    const from = String((req.body && req.body.from) || 'fr');
    if (!text) return res.status(400).json({ message: 'Job name is required', code: 'JOB_NAME_REQUIRED' });
    if (text.length > MAX_NAME) return res.status(400).json({ message: 'Job name is too long', code: 'JOB_NAME_TOO_LONG' });
    if (!LANGS.includes(from)) return res.status(400).json({ message: 'Invalid language', code: 'INVALID_LANGUAGE' });
    res.json(await translateAll(text, from));
  } catch (err) {
    next(err);
  }
};

// POST /api/jobs  { translations: { fr, en, ro } }
exports.create = async (req, res, next) => {
  try {
    const tr = readTranslations(req.body);
    const invalid = validateTranslations(tr);
    if (invalid) return res.status(400).json({ message: invalid.message, code: invalid.code });

    const duplicate = await findDuplicate(tr);
    if (duplicate) return res.status(409).json({ message: 'This job already exists', code: 'JOB_EXISTS' });

    const last = await Job.findOne().sort({ order: -1 }).select('order').lean();
    const job = await Job.create({ name: tr.fr, translations: tr, order: (last ? Number(last.order) || 0 : 0) + 1 });
    res.status(201).json(withTranslations(job.toObject()));
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(409).json({ message: 'This job already exists', code: 'JOB_EXISTS' });
    }
    next(err);
  }
};

// PUT /api/jobs/:id  { translations: { fr, en, ro } }
exports.update = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Job not found', code: 'JOB_NOT_FOUND' });
    }
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found', code: 'JOB_NOT_FOUND' });

    const tr = readTranslations(req.body);
    const invalid = validateTranslations(tr);
    if (invalid) return res.status(400).json({ message: invalid.message, code: invalid.code });

    const duplicate = await findDuplicate(tr, job._id);
    if (duplicate) return res.status(409).json({ message: 'This job already exists', code: 'JOB_EXISTS' });

    const oldName = job.name;
    job.name = tr.fr;
    job.translations = tr;
    await job.save();

    if (tr.fr !== oldName) {
      // Keep the employees and the reports that use this job up to date.
      await Employee.updateMany({ job: oldName }, { $set: { job: tr.fr } });
      await PaymentReport.updateMany({ job: oldName }, { $set: { job: tr.fr } });
    }
    res.json(withTranslations(job.toObject()));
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
