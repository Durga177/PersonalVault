import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    key: { type: String, required: true, unique: true },
    originalName: { type: String, required: true },
    mime: { type: String, required: true },
    kind: { type: String, enum: ['image', 'pdf', 'video'], required: true },
    size: { type: Number, required: true },
    provider: { type: String, enum: ['local', 'r2'], required: true },
    clientOpId: { type: String },
  },
  { timestamps: true }
);
fileSchema.index({ userId: 1, clientOpId: 1 }, { unique: true, partialFilterExpression: { clientOpId: { $type: 'string' } } });

export const File = mongoose.model('File', fileSchema);
