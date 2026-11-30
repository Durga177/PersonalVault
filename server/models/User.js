import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    emailVerified: { type: Boolean, default: false },
    profileImage: { type: mongoose.Schema.Types.ObjectId, ref: 'File', default: null },
    preferences: { type: Object, default: {} },
    // structured profile (only updated after the user approves extracted values)
    profile: {
      phone: String,
      college: String,
      degree: String,
      skills: [String],
      links: [String],
    },
    tokenVersion: { type: Number, default: 0 },
    // OTP state (hashes only)
    otpHash: { type: String, select: false },
    otpExpires: { type: Date, select: false },
    otpAttempts: { type: Number, default: 0, select: false },
    otpLastSent: { type: Date, select: false },
    otpPurpose: { type: String, enum: ['verify', 'reset'], select: false },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
