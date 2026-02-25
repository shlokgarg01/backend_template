import mongoose from 'mongoose';
import mongooseDelete from 'mongoose-delete';
import { OTP_PURPOSE_VALUES, USER_ROLE_VALUES } from '../utils/constants.js';

const otpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    otpHash: {
      type: String,
      required: true,
      // Store hashed OTP only
    },
    purpose: {
      type: String,
      required: true,
      enum: OTP_PURPOSE_VALUES,
    },
    role: {
      type: String,
      enum: USER_ROLE_VALUES,
      default: null,
      // Set only for purpose === 'signup'; used when creating user on verify
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    used: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// TTL index: auto-delete expired OTPs (MongoDB removes when expiresAt has passed) - This makes the hard-deletion.
// So the documents for which expiry has passed will be hard-deleted. This is valid for the OTPs which are used and the ones not used, both.
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// One active OTP per email+purpose; compound index for lookups
otpSchema.index({ email: 1, purpose: 1 });

otpSchema.plugin(mongooseDelete, {
  overrideMethods: true,
  deletedAt: true,
});

export const Otp = mongoose.model('Otp', otpSchema);
