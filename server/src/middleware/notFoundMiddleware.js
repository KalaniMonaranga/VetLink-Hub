import { ApiError } from '../core/ApiError.js';

export const notFoundMiddleware = (req, res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};
