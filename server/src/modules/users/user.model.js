import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { ROLE_VALUES } from '../../shared/constants/roles.js';
import { ACCOUNT_STATUS, ACCOUNT_STATUS_VALUES } from '../../shared/constants/statuses.js';

const SALT_ROUNDS = 10;

const userSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      unique: true,
    },
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
    },
    role: {
      type: String,
      enum: ROLE_VALUES,
      required: [true, 'Role is required'],
    },
    accountStatus: {
      type: String,
      enum: ACCOUNT_STATUS_VALUES,
      default: ACCOUNT_STATUS.ACTIVE,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    refreshTokenHash: {
      type: String,
      select: false,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },
    passwordChangedAt: {
      type: Date,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) {
    return;
  }

  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.pre('save', async function assignUserId() {
  if (this.userId) {
    return;
  }

  const lastUser = await this.constructor
    .findOne({}, { userId: 1 })
    .sort({ createdAt: -1 })
    .lean();

  const lastNumber = lastUser?.userId
    ? Number(lastUser.userId.replace('USR-', ''))
    : 0;

  this.userId = `USR-${String(lastNumber + 1).padStart(6, '0')}`;
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.model('User', userSchema);
