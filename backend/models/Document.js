const mongoose = require('mongoose');

const DOCUMENT_TYPES = ['contract', 'passport', 'residence_card'];

const documentSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    type: { type: String, enum: DOCUMENT_TYPES, required: true },
    originalName: { type: String, required: true },
    file: { type: String, required: true },
    publicId: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Document = mongoose.model('Document', documentSchema);

module.exports = Document;
module.exports.DOCUMENT_TYPES = DOCUMENT_TYPES;
