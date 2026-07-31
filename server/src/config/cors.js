import { env } from './environment.js';
import { ApiError } from '../core/ApiError.js';

const parseAllowList = (value) =>
  (value || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const additionalOrigins = parseAllowList(process.env.CORS_ADDITIONAL_ORIGINS);
const allowedOrigins = new Set([env.clientUrl, ...additionalOrigins]);

export const corsOptions = {
  origin(origin, callback) {
    // Requests without an Origin header (Postman, curl, server-to-server,
    // health checks) are allowed through — there is no browser context to
    // spoof, so an allow-list check is meaningless here.
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.has(origin)) {
      return callback(null, true);
    }

    return callback(ApiError.forbidden('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
  exposedHeaders: ['X-Request-ID'],
};
