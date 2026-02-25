import crypto from 'crypto';
import { Otp } from '../models/Otp.model.js';
import { config } from '../config/index.js';
import { OTP_PURPOSE } from '../utils/constants.js';

const OTP_EXPIRY_MS = config.otpExpiryMinutes * 60 * 1000;

function hashOtp(otp) {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

function generateOtp() {
  const length = config.otpLength;
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * digits.length)];
  }
  return otp;
}

/**
 * Create and store OTP for signup. Invalidates any existing OTP for this email + purpose.
 */
export async function createSignupOtp(email, role) {
  const otp = generateOtp();
  const otpHash = hashOtp(otp);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

  await Otp.delete({ email, purpose: OTP_PURPOSE.SIGNUP });

  await Otp.create({
    email: email.toLowerCase().trim(),
    otpHash,
    purpose: OTP_PURPOSE.SIGNUP,
    role,
    expiresAt,
  });

  return otp;
}

/**
 * Create and store OTP for login. Invalidates any existing login OTP for this email.
 */
export async function createLoginOtp(email) {
  const otp = generateOtp();
  const otpHash = hashOtp(otp);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

  await Otp.delete({ email, purpose: OTP_PURPOSE.LOGIN });

  await Otp.create({
    email: email.toLowerCase().trim(),
    otpHash,
    purpose: OTP_PURPOSE.LOGIN,
    expiresAt,
  });

  return otp;
}

/**
 * Verify OTP for given email. Returns the Otp doc (with role if signup) or null.
 */
export async function verifyOtp(email, otp) {
  const normalizedEmail = email.toLowerCase().trim();
  const otpHash = hashOtp(otp);

  const record = await Otp.findOne({
    email: normalizedEmail,
    otpHash,
    used: false,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  return record;
}

/**
 * Mark OTP as used after successful verify.
 */
export async function markOtpUsed(otpId) {
  await Otp.updateOne({ _id: otpId }, { used: true });
}
