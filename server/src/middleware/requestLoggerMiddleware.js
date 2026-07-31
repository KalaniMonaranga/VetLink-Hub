import { logger } from '../config/logger.js';

export const requestLoggerMiddleware = (req, res, next) => {
  if (process.env.NODE_ENV === 'test') {
    return next();
  }

  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const responseTimeMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;

    logger.info('request completed', {
      requestId: req.requestId,
      method: req.method,
      route: req.originalUrl,
      statusCode: res.statusCode,
      responseTimeMs: Math.round(responseTimeMs * 100) / 100,
    });
  });

  next();
};
