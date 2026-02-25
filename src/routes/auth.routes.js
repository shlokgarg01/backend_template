import { Router } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/errors.js';
import { USER_ROLE_VALUES } from '../utils/constants.js';
import * as authController from '../controllers/authController.js';

const router = Router();

const sendOtpValidations = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('role')
    .optional()
    .isIn(USER_ROLE_VALUES)
    .withMessage(`Role must be one of: ${USER_ROLE_VALUES.join(', ')}`),
];

const verifyOtpValidations = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('otp')
    .isString()
    .isLength({ min: 4, max: 8 })
    .matches(/^\d+$/)
    .withMessage('Invalid OTP'),
];

router.post(
  '/send-otp',
  validate(sendOtpValidations),
  asyncHandler(authController.sendOtp)
);

router.post(
  '/verify-otp',
  validate(verifyOtpValidations),
  asyncHandler(authController.verifyOtp)
);

const refreshValidations = [
  body('refreshToken').optional().isString().trim(),
];

router.post(
  '/refresh',
  validate(refreshValidations),
  asyncHandler(authController.refresh)
);

router.post('/logout', asyncHandler(authController.logout));

router.get('/me', asyncHandler(requireAuth), asyncHandler(authController.me));

export default router;
