import { ApiError } from '../core/ApiError.js';
import { env } from '../config/environment.js';
import { logger } from '../config/logger.js';

const convertKnownMongooseErrors = (err) => {
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return ApiError.badRequest('Validation failed', details);
  }

  if (err.name === 'CastError') {
    return ApiError.badRequest(`Invalid value for field "${err.path}"`);
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return ApiError.conflict(`Duplicate value for ${field}`);
  }

  return null;
};

export const errorMiddleware = (err, req, res, _next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    const converted = convertKnownMongooseErrors(err);
    error = converted || new ApiError(err.statusCode || 500, err.message || 'Internal server error');
  }

  const isUnexpected = error.statusCode >= 500;

  if (isUnexpected) {
    logger.error('Unhandled request error', {
      requestId: req.requestId,
      method: req.method,
      route: req.originalUrl,
      statusCode: error.statusCode,
      message: err.message,
    });
  }

  if (env.nodeEnv !== 'production' && isUnexpected) {
    console.error(err);
  }

  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    details: error.details ?? null,
    ...(env.nodeEnv !== 'production' && isUnexpected && { stack: err.stack }),
  });
};
