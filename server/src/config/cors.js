import { env } from './environment.js';
import { ApiError } from '../core/ApiError.js';

const parseAllowList = (value) =>
  (value || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const escapeRegex = (value) => value.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

// An entry containing "*" is a wildcard pattern, e.g.
// https://my-app-*-my-team.vercel.app matches every Vercel preview
// deployment of that project. "*" matches one DNS label fragment only
// (letters, digits, hyphens), so it can never span a dot or a path.
const toOriginPattern = (entry) =>
  // Built from operator-controlled env config with every regex metacharacter
  // escaped, so the pattern cannot be influenced by request data.
  // eslint-disable-next-line security/detect-non-literal-regexp
  new RegExp(`^${entry.split('*').map(escapeRegex).join('[a-z0-9-]+')}$`, 'i');

// On Vercel the API is served from the same deployment as the frontend.
// Vercel provides these deployment hostnames automatically, so the
// production domain, branch URL, and per-deploy preview URL all work
// without listing each one by hand.
const vercelOrigins = process.env.VERCEL
  ? [
      process.env.VERCEL_URL,
      process.env.VERCEL_BRANCH_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
    ]
      .filter(Boolean)
      .map((host) => `https://${host}`)
  : [];

const configuredOrigins = [
  ...parseAllowList(env.clientUrl),
  ...parseAllowList(process.env.CORS_ADDITIONAL_ORIGINS),
  ...vercelOrigins,
].map((origin) => origin.replace(/\/+$/, ''));

const allowedOrigins = new Set(configuredOrigins.filter((origin) => !origin.includes('*')));
const allowedOriginPatterns = configuredOrigins
  .filter((origin) => origin.includes('*'))
  .map(toOriginPattern);

export const isOriginAllowed = (origin) =>
  allowedOrigins.has(origin) || allowedOriginPatterns.some((pattern) => pattern.test(origin));

export const corsOptions = {
  origin(origin, callback) {
    // Requests without an Origin header (Postman, curl, server-to-server,
    // health checks) are allowed through — there is no browser context to
    // spoof, so an allow-list check is meaningless here.
    if (!origin) {
      return callback(null, true);
    }

    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }

    return callback(ApiError.forbidden('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
  exposedHeaders: ['X-Request-ID'],
};
