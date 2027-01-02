const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const Job = require('../models/Job');
const Document = require('../models/Document');
const Attendance = require('../models/Attendance');
const PaymentReport = require('../models/PaymentReport');
const { uploadPhoto, uploadDocument, removeUpload, saveUpload, removeStoredFile } = require('../middleware/upload');
const { toDateStr } = require('../utils/dates');

function fullName(e) {
  return `${e.firstName} ${e.lastName}`;
}

function parseEmployeeBody(body) {
  const errors = [];
  const firstName = String(body.firstName || '').trim();
  const lastName = String(body.lastName || '').trim();
  const phone = String(body.phone || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const job = String(body.job || '').trim();
  const dailySalaryRaw = body.dailySalary;
  const dailySalary = Number(dailySalaryRaw);

  if (!firstName) errors.push('First name is required');
  if (!lastName) errors.push('Last name is required');
  if (!job) errors.push('Job is required');
  if (dailySalaryRaw === undefined || dailySalaryRaw === '' || !Number.isFinite(dailySalary) || dailySalary < 0) {
    errors.push('Daily salary must be a valid positive number');
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Email is invalid');

  return { errors, data: { firstName, lastName, job, dailySalary, phone, email } };
}

// The job must be one of the jobs managed in the platform.
async function jobExists(job) {
  if (!job) return false;
  return Boolean(await Job.exists({ name: job }));
}

exports.list = async (req, res, next) => {
  try {
    const today = toDateStr(new Date());
    const [employees, todayAttendance] = await Promise.all([
      Employee.find().sort({ firstName: 1, lastName: 1 }).lean(),
      Attendance.find({ date: today }).lean(),
    ]);
    const statusByEmployee = new Map(todayAttendance.map((a) => [String(a.employee), a.status]));
    const items = employees.map((e) => ({
      ...e,
      fullName: fullName(e),
      todayStatus: statusByEmployee.get(String(e._id)) || null,
    }));
    res.json(items);
  } catch (err) {
    next(err);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Employee not found' });
    const employee = await Employee.findById(req.params.id).lean();
    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    const documents = await Document.find({ employee: employee._id }).sort({ createdAt: -1 }).lean();
    res.json({ employee: { ...employee, fullName: fullName(employee) }, documents });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  let saved = null;
  try {
    const { errors, data } = parseEmployeeBody(req.body);
    if (errors.length) {
      if (req.file && req.file.filename) removeUpload(`/uploads/photos/${req.file.filename}`);
      return res.status(400).json({ message: errors[0], errors });
    }
    if (!(await jobExists(data.job))) {
      if (req.file && req.file.filename) removeUpload(`/uploads/photos/${req.file.filename}`);
      return res.status(400).json({ message: 'Job does not exist', code: 'INVALID_JOB' });
    }
    saved = await saveUpload(req.file, 'photo');
    const employee = await Employee.create({
      ...data,
      photo: saved ? saved.file : '',
      photoPublicId: saved ? saved.publicId : '',
    });
    saved = null; // the photo now belongs to the employee
    res.status(201).json({ employee: { ...employee.toObject(), fullName: fullName(employee) } });
  } catch (err) {
    if (saved) await removeStoredFile(saved);
    else if (req.file && req.file.filename) removeUpload(`/uploads/photos/${req.file.filename}`);
    next(err);
  }
};

exports.update = async (req, res, next) => {
  let saved = null;
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Employee not found' });
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      if (req.file && req.file.filename) removeUpload(`/uploads/photos/${req.file.filename}`);
      return res.status(404).json({ message: 'Employee not found' });
    }

    const { errors, data } = parseEmployeeBody(req.body);
    if (errors.length) {
      if (req.file && req.file.filename) removeUpload(`/uploads/photos/${req.file.filename}`);
      return res.status(400).json({ message: errors[0], errors });
    }
    if (!(await jobExists(data.job))) {
      if (req.file && req.file.filename) removeUpload(`/uploads/photos/${req.file.filename}`);
      return res.status(400).json({ message: 'Job does not exist', code: 'INVALID_JOB' });
    }

    employee.firstName = data.firstName;
    employee.lastName = data.lastName;
    employee.job = data.job;
    employee.dailySalary = data.dailySalary;
    employee.phone = data.phone;
    employee.email = data.email;

    if (req.file) {
      const oldPhoto = employee.photo;
      const oldPhotoPublicId = employee.photoPublicId;
      saved = await saveUpload(req.file, 'photo');
      employee.photo = saved.file;
      employee.photoPublicId = saved.publicId;
      await employee.save();
      saved = null; // the photo now belongs to the employee
      await removeStoredFile({ file: oldPhoto, publicId: oldPhotoPublicId });
    } else {
      await employee.save();
    }

    res.json({ employee: { ...employee.toObject(), fullName: fullName(employee) } });
  } catch (err) {
    if (saved) await removeStoredFile(saved);
    else if (req.file && req.file.filename) removeUpload(`/uploads/photos/${req.file.filename}`);
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Employee not found' });
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const documents = await Document.find({ employee: employee._id }).lean();
    await Promise.all(documents.map((d) => removeStoredFile({ file: d.file, publicId: d.publicId })));
    if (employee.photo) await removeStoredFile({ file: employee.photo, publicId: employee.photoPublicId });

    await Promise.all([
      Document.deleteMany({ employee: employee._id }),
      Attendance.deleteMany({ employee: employee._id }),
      PaymentReport.deleteMany({ employee: employee._id }),
      Employee.deleteOne({ _id: employee._id }),
    ]);

    res.json({ message: 'Employee deleted', id: employee._id });
  } catch (err) {
    next(err);
  }
};

exports.listDocuments = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Employee not found' });
    const documents = await Document.find({ employee: req.params.id }).sort({ createdAt: -1 }).lean();
    res.json(documents);
  } catch (err) {
    next(err);
  }
};

exports.addDocument = async (req, res, next) => {
  let saved = null;
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Employee not found' });
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      if (req.file && req.file.filename) removeUpload(`/uploads/documents/${req.file.filename}`);
      return res.status(404).json({ message: 'Employee not found' });
    }
    if (!req.file) return res.status(400).json({ message: 'A file is required' });

    const type = String(req.body.type || '');
    const allowed = Document.DOCUMENT_TYPES || ['contract', 'passport', 'residence_card'];
    if (!allowed.includes(type)) {
      if (req.file.filename) removeUpload(`/uploads/documents/${req.file.filename}`);
      return res.status(400).json({ message: 'Invalid document type' });
    }

    // Multer decodes the original file name as latin1; fix UTF-8 names when possible.
    let originalName = req.file.originalname;
    try {
      const fixed = Buffer.from(originalName, 'latin1').toString('utf8');
      if (!fixed.includes('\uFFFD')) originalName = fixed;
    } catch (e) {
      // keep original name
    }

    saved = await saveUpload(req.file, 'document');
    const doc = await Document.create({
      employee: employee._id,
      type,
      originalName,
      file: saved.file,
      publicId: saved.publicId,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });
    saved = null; // the file now belongs to the document
    res.status(201).json(doc);
  } catch (err) {
    if (saved) await removeStoredFile(saved);
    else if (req.file && req.file.filename) removeUpload(`/uploads/documents/${req.file.filename}`);
    next(err);
  }
};

exports.deleteDocument = async (req, res, next) => {
  try {
    const { id, docId } = req.params;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(docId)) {
      return res.status(404).json({ message: 'Document not found' });
    }
    const doc = await Document.findOne({ _id: docId, employee: id });
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    await removeStoredFile({ file: doc.file, publicId: doc.publicId });
    await Document.deleteOne({ _id: doc._id });
    res.json({ message: 'Document deleted', id: doc._id });
  } catch (err) {
    next(err);
  }
};

// Kept for routes that need the multer middlewares
exports.uploadPhoto = uploadPhoto;
exports.uploadDocument = uploadDocument;
