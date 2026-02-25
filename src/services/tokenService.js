import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { RefreshToken } from '../models/RefreshToken.model.js';
import { config } from '../config/index.js';

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function signAccessToken(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      profileComplete: user.profileComplete,
    },
    config.jwtSecret,
    { expiresIn: config.jwtAccessExpiry }
  );
}

export async function createRefreshToken(userId, deviceId = null) {
  const plain = crypto.randomBytes(40).toString('hex');
  const hashed = hashToken(plain);
  const expiry = config.jwtRefreshExpiry;
  const expiresAt = new Date();

  if (expiry.endsWith('d')) {
    expiresAt.setDate(expiresAt.getDate() + parseInt(expiry, 10));
  } else if (expiry.endsWith('h')) {
    expiresAt.setHours(expiresAt.getHours() + parseInt(expiry, 10));
  } else {
    expiresAt.setDate(expiresAt.getDate() + 7);
  }

  await RefreshToken.create({
    user: userId,
    token: hashed,
    expiresAt,
    deviceId,
  });

  return plain;
}

export async function verifyRefreshToken(plainToken) {
  const hashed = hashToken(plainToken);
  const record = await RefreshToken.findOne({
    token: hashed,
    expiresAt: { $gt: new Date() },
  }).populate('user');

  return record;
}

export async function revokeRefreshToken(plainToken) {
  const hashed = hashToken(plainToken);
  const record = await RefreshToken.findOne({ token: hashed });
  if (!record) return false;

  await record.delete();
  return true;
}

export function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtSecret);
}

export function getAccessExpirySeconds() {
  const m = config.jwtAccessExpiry.match(/^(\d+)(m|h|d|s)$/);
  if (!m) return 15 * 60;

  const n = parseInt(m[1], 10);
  const u = m[2];

  if (u === 's') return n;
  if (u === 'm') return n * 60;
  if (u === 'h') return n * 3600;
  if (u === 'd') return n * 86400;

  return 15 * 60;
}
