const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(path.join(uploadsDir, 'photos'), { recursive: true });
fs.mkdirSync(path.join(uploadsDir, 'documents'), { recursive: true });

const PHOTO_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const DOC_TYPES = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function makeUpload(subdir, allowed, maxSize) {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(uploadsDir, subdir)),
    filename: (req, file, cb) => {
      const ext = allowed[file.mimetype] || '';
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    },
  });
  return multer({
    storage,
    limits: { fileSize: maxSize },
    fileFilter: (req, file, cb) => {
      if (allowed[file.mimetype]) return cb(null, true);
      const err = new Error('INVALID_FILE_TYPE');
      err.code = 'INVALID_FILE_TYPE';
      cb(err);
    },
  });
}

const uploadPhoto = makeUpload('photos', PHOTO_TYPES, 2 * 1024 * 1024);
const uploadDocument = makeUpload('documents', DOC_TYPES, 10 * 1024 * 1024);

function removeUpload(relPath) {
  if (!relPath) return;
  const clean = String(relPath).replace(/^\/?uploads\//, '');
  const full = path.join(uploadsDir, clean);
  if (!full.startsWith(uploadsDir)) return;
  fs.rm(full, { force: true }, () => {});
}

module.exports = { uploadPhoto, uploadDocument, removeUpload, uploadsDir, PHOTO_TYPES, DOC_TYPES };
