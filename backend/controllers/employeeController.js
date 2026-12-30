const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const Document = require('../models/Document');
const Attendance = require('../models/Attendance');
const PaymentReport = require('../models/PaymentReport');
const { uploadPhoto, uploadDocument, removeUpload } = require('../middleware/upload');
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
  const dailySalaryRaw = body.dailySalary;
  const dailySalary = Number(dailySalaryRaw);

  if (!firstName) errors.push('First name is required');
  if (!lastName) errors.push('Last name is required');
  if (dailySalaryRaw === undefined || dailySalaryRaw === '' || !Number.isFinite(dailySalary) || dailySalary < 0) {
    errors.push('Daily salary must be a valid positive number');
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Email is invalid');

  return { errors, data: { firstName, lastName, dailySalary, phone, email } };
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
  try {
    const { errors, data } = parseEmployeeBody(req.body);
    if (errors.length) {
      if (req.file) removeUpload(`/uploads/photos/${req.file.filename}`);
      return res.status(400).json({ message: errors[0], errors });
    }
    const photo = req.file ? `/uploads/photos/${req.file.filename}` : '';
    const employee = await Employee.create({ ...data, photo });
    res.status(201).json({ employee: { ...employee.toObject(), fullName: fullName(employee) } });
  } catch (err) {
    if (req.file) removeUpload(`/uploads/photos/${req.file.filename}`);
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Employee not found' });
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      if (req.file) removeUpload(`/uploads/photos/${req.file.filename}`);
      return res.status(404).json({ message: 'Employee not found' });
    }

    const { errors, data } = parseEmployeeBody(req.body);
    if (errors.length) {
      if (req.file) removeUpload(`/uploads/photos/${req.file.filename}`);
      return res.status(400).json({ message: errors[0], errors });
    }

    employee.firstName = data.firstName;
    employee.lastName = data.lastName;
    employee.dailySalary = data.dailySalary;
    employee.phone = data.phone;
    employee.email = data.email;

    if (req.file) {
      const oldPhoto = employee.photo;
      employee.photo = `/uploads/photos/${req.file.filename}`;
      await employee.save();
      removeUpload(oldPhoto);
    } else {
      await employee.save();
    }

    res.json({ employee: { ...employee.toObject(), fullName: fullName(employee) } });
  } catch (err) {
    if (req.file) removeUpload(`/uploads/photos/${req.file.filename}`);
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Employee not found' });
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const documents = await Document.find({ employee: employee._id }).lean();
    documents.forEach((d) => removeUpload(d.file));
    if (employee.photo) removeUpload(employee.photo);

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
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Employee not found' });
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      if (req.file) removeUpload(`/uploads/documents/${req.file.filename}`);
      return res.status(404).json({ message: 'Employee not found' });
    }
    if (!req.file) return res.status(400).json({ message: 'A file is required' });

    const type = String(req.body.type || '');
    const allowed = Document.DOCUMENT_TYPES || ['contract', 'passport', 'residence_card'];
    if (!allowed.includes(type)) {
      removeUpload(`/uploads/documents/${req.file.filename}`);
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

    const doc = await Document.create({
      employee: employee._id,
      type,
      originalName,
      file: `/uploads/documents/${req.file.filename}`,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });
    res.status(201).json(doc);
  } catch (err) {
    if (req.file) removeUpload(`/uploads/documents/${req.file.filename}`);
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
    removeUpload(doc.file);
    await Document.deleteOne({ _id: doc._id });
    res.json({ message: 'Document deleted', id: doc._id });
  } catch (err) {
    next(err);
  }
};

// Kept for routes that need the multer middlewares
exports.uploadPhoto = uploadPhoto;
exports.uploadDocument = uploadDocument;
