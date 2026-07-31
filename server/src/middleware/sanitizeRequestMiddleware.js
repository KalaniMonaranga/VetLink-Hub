import { ApiError } from '../core/ApiError.js';

const DANGEROUS_KEY_PATTERN = /^\$/;
const DOTTED_KEY_PATTERN = /\./;
const MAX_DEPTH = 10;

const containsInjection = (value, depth = 0) => {
  if (depth > MAX_DEPTH) {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some((item) => containsInjection(item, depth + 1));
  }

  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (DANGEROUS_KEY_PATTERN.test(key) || DOTTED_KEY_PATTERN.test(key)) {
        return true;
      }
      if (containsInjection(value[key], depth + 1)) {
        return true;
      }
    }
  }

  return false;
};

export const sanitizeRequestMiddleware = (req, res, next) => {
  const suspicious =
    containsInjection(req.body) || containsInjection(req.query) || containsInjection(req.params);

  if (suspicious) {
    return next(ApiError.badRequest('Request contains disallowed characters in field names'));
  }

  next();
};
