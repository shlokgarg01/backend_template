import { validationResult } from 'express-validator';
import { ApiError } from '../utils/errors.js';

export function validate(validations) {
  return async (req, res, next) => {
    await Promise.all(validations.map((v) => v.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) return next();

    const first = errors.array({ onlyFirstError: true })[0];
    throw new ApiError(400, first.msg || 'Validation failed');
  };
}
