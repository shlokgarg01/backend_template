import mongoose from 'mongoose';
import mongooseDelete from 'mongoose-delete';
import { USER_ROLE_VALUES } from '../utils/constants.js';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    role: {
      type: String,
      required: true,
      enum: USER_ROLE_VALUES,
    },
    profileComplete: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        delete ret.deleted;
        delete ret.deletedAt;
        delete ret.deletedBy;
        return ret;
      },
    },
  }
);

userSchema.plugin(mongooseDelete, {
  overrideMethods: true,
  deletedAt: true,
});

export const User = mongoose.model('User', userSchema);
