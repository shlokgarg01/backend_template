import mongoose from 'mongoose';
import mongooseDelete from 'mongoose-delete';

const refreshTokenSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    token: {
      type: String,
      required: true,
      // Stored hashed; never store plain refresh token
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    deviceId: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// TTL index: MongoDB can remove expired documents automatically (optional, run in background)
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

refreshTokenSchema.plugin(mongooseDelete, {
  overrideMethods: true,
  deletedAt: true,
});

export const RefreshToken = mongoose.model('RefreshToken', refreshTokenSchema);
