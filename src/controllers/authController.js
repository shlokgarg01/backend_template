import { User } from '../models/User.model.js';
import { ApiError } from '../utils/errors.js';
import { OTP_PURPOSE, USER_ROLE_VALUES } from '../utils/constants.js';
import * as otpService from '../services/otpService.js';
import * as tokenService from '../services/tokenService.js';
import * as emailService from '../services/emailService.js';

/**
 * POST /auth/send-otp
 * Signup: { email, role }. Login: { email } (no role).
 */
export async function sendOtp(req, res) {
  const { email, role } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const isSignup = role && USER_ROLE_VALUES.includes(role);

  if (isSignup) {
    // This will ignore deleted: true check so that the user who has already registered with an email (irrespective of the deleted status) cannot create a new account. This is to avoid the user from creating a new account with the same email address.
    const existing = await User.findOneWithDeleted({ email: normalizedEmail });
    if (existing) {
      throw new ApiError(400, 'Email already registered. Please log in.');
    }

    const otp = await otpService.createSignupOtp(normalizedEmail, role);
    await emailService.sendOtpEmail(normalizedEmail, otp, OTP_PURPOSE.SIGNUP);
  } else {
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      throw new ApiError(400, 'User not found. Please sign up first.');
    }

    const otp = await otpService.createLoginOtp(normalizedEmail);
    await emailService.sendOtpEmail(normalizedEmail, otp, OTP_PURPOSE.LOGIN);
  }

  res.status(200).json({
    success: true,
    message: 'OTP sent to your email',
  });
}

/**
 * POST /auth/verify-otp
 * Body: { email, otp }. Signup: creates user from OTP role. Login: loads user. Returns tokens.
 */
export async function verifyOtp(req, res) {
  const { email, otp } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const otpRecord = await otpService.verifyOtp(normalizedEmail, otp);
  if (!otpRecord) {
    throw new ApiError(400, 'Invalid or expired OTP');
  }

  let user;
  if (otpRecord.purpose === OTP_PURPOSE.SIGNUP && otpRecord.role) {
    user = await User.create({
      email: normalizedEmail,
      role: otpRecord.role,
      profileComplete: false,
    });
  } else {
    user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      throw new ApiError(400, 'User not found. Please sign up first.');
    }
  }

  await otpService.markOtpUsed(otpRecord._id);

  const accessToken = tokenService.signAccessToken(user);
  const refreshToken = await tokenService.createRefreshToken(user._id);

  const expiresIn = tokenService.getAccessExpirySeconds();

  res.status(200).json({
    success: true,
    user: user.toJSON(),
    accessToken,
    refreshToken,
    expiresIn,
  });
}

/**
 * POST /auth/refresh
 * Body: { refreshToken } or Authorization: Bearer <refreshToken>.
 * Returns new accessToken and optionally new refreshToken (rotation).
 */
export async function refresh(req, res) {
  const refreshToken = eq.body.refreshToken || null;

  if (!refreshToken) {
    throw new ApiError(400, 'Refresh token required');
  }

  const record = await tokenService.verifyRefreshToken(refreshToken);
  if (!record) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = record.user;
  await tokenService.revokeRefreshToken(refreshToken);

  const accessToken = tokenService.signAccessToken(user);
  const newRefreshToken = await tokenService.createRefreshToken(
    user._id,
    record.deviceId || null
  );
  const expiresIn = tokenService.getAccessExpirySeconds();

  res.status(200).json({
    success: true,
    accessToken,
    refreshToken: newRefreshToken,
    expiresIn,
  });
}

/**
 * POST /auth/logout
 * Body: { refreshToken } or Authorization: Bearer <refreshToken>. Revokes the token.
 */
export async function logout(req, res) {
  const refreshToken = req.body.refreshToken || null;

  if (refreshToken) {
    await tokenService.revokeRefreshToken(refreshToken);
  }

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}

/**
 * GET /auth/me
 * Authorization: Bearer <accessToken>. Returns current user.
 */
export async function me(req, res) {
  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
}
