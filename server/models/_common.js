import mongoose from 'mongoose';
const { Schema } = mongoose;

export const owner = { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true };
export const fileRef = { type: Schema.Types.ObjectId, ref: 'File', default: null };
// Unique per-user operation id so offline retries never create duplicates.
export const clientOpId = { type: String };

export function withOpIndex(schema) {
  schema.index({ userId: 1, clientOpId: 1 }, { unique: true, partialFilterExpression: { clientOpId: { $type: 'string' } } });
  return schema;
}
