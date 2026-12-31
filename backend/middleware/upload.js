const path = require('path');
const fs = require('fs');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;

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

const FOLDERS = {
  photo: 'staffpay/photos',
  document: 'staffpay/documents',
};

// Cloudinary is used when the 3 keys exist (online on Render).
// Without the keys (local computer), files are saved on the local disk as before.
function cloudConfig() {
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
  const api_key = process.env.CLOUDINARY_API_KEY;
  const api_secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud_name || !api_key || !api_secret) return null;
  return { cloud_name, api_key, api_secret };
}

function cloudEnabled() {
  return Boolean(cloudConfig());
}

// Send one file (memory buffer) to Cloudinary. Returns { url, publicId }.
// Photos: resource_type 'image'. Documents (PDF too): resource_type 'raw' with a public id that keeps the file extension.
async function uploadBuffer(buffer, folder, { resourceType = 'image', publicId = '' } = {}) {
  const cfg = cloudConfig();
  if (!cfg) throw new Error('Cloudinary is not configured');
  cloudinary.config({ ...cfg, secure: true });
  const options = resourceType === 'raw'
    ? { resource_type: 'raw', public_id: publicId }
    : { resource_type: 'image', folder };
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err) return reject(err);
      resolve({ url: result.secure_url, publicId: result.public_id });
    });
    stream.end(buffer);
  });
}

// Delete one file from Cloudinary by its public id.
async function destroyCloud(publicId, resourceType = 'image') {
  const cfg = cloudConfig();
  if (!cfg || !publicId) return;
  cloudinary.config({ ...cfg, secure: true });
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true });
}

// Get the resource type and public id from a delivery URL (https://res.cloudinary.com/...).
function parseCloudUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const m = url.match(/res\.cloudinary\.com\/[^/]+\/(image|raw)\/upload\/(?:v\d+\/)?(.+)$/);
  if (!m) return null;
  const resourceType = m[1];
  const publicId = resourceType === 'raw' ? m[2] : m[2].replace(/\.[a-zA-Z0-9]+$/, '');
  return { resourceType, publicId };
}

function publicIdFromUrl(url) {
  const parsed = parseCloudUrl(url);
  return parsed ? parsed.publicId : '';
}

function makeUpload(subdir, allowed, maxSize) {
  const useCloud = cloudEnabled();
  const storage = useCloud
    ? multer.memoryStorage()
    : multer.diskStorage({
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

// Delete a local file stored in backend/uploads.
function removeUpload(relPath) {
  if (!relPath) return;
  const clean = String(relPath).replace(/^\/?uploads\//, '');
  const full = path.join(uploadsDir, clean);
  if (!full.startsWith(uploadsDir)) return;
  fs.rm(full, { force: true }, () => {});
}

// Save an uploaded file. kind = 'photo' | 'document'.
// Returns { file, publicId } where file is a Cloudinary URL or a local /uploads/... path.
// Photos and documents (PDF, JPG, PNG, WEBP) are all stored as Cloudinary images,
// so the link opens directly in the browser. PDF delivery must be allowed in the Cloudinary security settings.
async function saveUpload(file, kind) {
  if (!file) return null;
  if (cloudEnabled()) {
    const folder = FOLDERS[kind] || FOLDERS.document;
    const { url, publicId } = await uploadBuffer(file.buffer, folder, { resourceType: 'image' });
    return { file: url, publicId };
  }
  const subdir = kind === 'photo' ? 'photos' : 'documents';
  return { file: `/uploads/${subdir}/${file.filename}`, publicId: '' };
}

// Remove a stored file: from Cloudinary (publicId or URL) or from the local disk.
// Never throws: a delete problem must not stop the main action.
async function removeStoredFile({ file, publicId } = {}) {
  try {
    const parsed = parseCloudUrl(file);
    const pid = publicId || (parsed ? parsed.publicId : '');
    if (pid) {
      const resourceType = parsed ? parsed.resourceType : (file && String(file).includes('/raw/upload/') ? 'raw' : 'image');
      await destroyCloud(pid, resourceType);
      return;
    }
    if (file && String(file).startsWith('/uploads/')) removeUpload(file);
  } catch (err) {
    console.error('[upload] delete failed:', err && err.message ? err.message : err);
  }
}

module.exports = {
  uploadPhoto,
  uploadDocument,
  removeUpload,
  uploadsDir,
  PHOTO_TYPES,
  DOC_TYPES,
  cloudEnabled,
  uploadBuffer,
  destroyCloud,
  saveUpload,
  removeStoredFile,
  publicIdFromUrl,
  parseCloudUrl,
};
