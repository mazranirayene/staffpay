const express = require('express');
const auth = require('../middleware/auth');
const { uploadPhoto, uploadDocument } = require('../middleware/upload');
const employees = require('../controllers/employeeController');
const reports = require('../controllers/reportController');

const router = express.Router();

router.use(auth);

router.get('/', employees.list);
router.post('/', uploadPhoto.single('photo'), employees.create);
router.get('/:id', employees.getOne);
router.put('/:id', uploadPhoto.single('photo'), employees.update);
router.delete('/:id', employees.remove);

// Documents
router.get('/:id/documents', employees.listDocuments);
router.post('/:id/documents', uploadDocument.single('file'), employees.addDocument);
router.delete('/:id/documents/:docId', employees.deleteDocument);

// Payment reports of one employee
router.get('/:id/reports', reports.listByEmployee);
router.post('/:id/reports', reports.generate);

module.exports = router;
