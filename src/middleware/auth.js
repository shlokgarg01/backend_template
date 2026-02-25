import { User } from '../models/User.model.js';
import { ApiError } from '../utils/errors.js';
import * as tokenService from '../services/tokenService.js';

/**
 * Extract Bearer token from Authorization header or return null.
 */
function getBearerToken(req) {
  const auth = req.headers.authorization;
  if (!auth || typeof auth !== 'string' || !auth.startsWith('Bearer ')) {
    return null;
  }
  return auth.slice(7).trim() || null;
}

/**
 * Protect routes with access JWT. Attaches req.user (full user doc).
 */
export async function requireAuth(req, res, next) {
  const token = getBearerToken(req);
  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  let payload;
  try {
    payload = tokenService.verifyAccessToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }

  const user = await User.findById(payload.userId);
  if (!user) {
    throw new ApiError(401, 'User not found');
  }

  req.user = user;
  next();
}
