import { env } from './environment.js';
import { ApiError } from '../core/ApiError.js';
import { logger } from './logger.js';

// Nominatim's public-server usage policy caps callers at roughly one
// request per second. This module-level promise chain serializes every
// outbound call so no two requests can ever fire closer together than
// minRequestIntervalMs, regardless of how many Express requests arrive
// concurrently.
let throttleQueue = Promise.resolve();

const waitForThrottleSlot = () => {
  const slot = throttleQueue.then(() => new Promise((resolve) => {
    setTimeout(resolve, env.nominatim.minRequestIntervalMs);
  }));
  throttleQueue = slot.catch(() => {});
  return slot;
};

// Never rethrows the raw fetch/network error — only a safe, generic
// message — so a controller can always convert this into an ApiError
// without leaking upstream response bodies, headers, or stack traces.
const normalizeNominatimError = (error, context) => {
  logger.error('Nominatim request failed', {
    context,
    message: error?.message || 'Unknown Nominatim error',
  });
  return ApiError.internal('The address lookup service is temporarily unavailable. Please try again.');
};

const buildUserAgent = () =>
  env.nominatim.contactEmail
    ? `${env.nominatim.userAgent} (${env.nominatim.contactEmail})`
    : env.nominatim.userAgent;

const fetchWithTimeout = async (url) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.nominatim.requestTimeoutMs);

  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': buildUserAgent(),
        Accept: 'application/json',
      },
    });
  } finally {
    clearTimeout(timeout);
  }
};

/**
 * GET https://nominatim.openstreetmap.org/search?q=...
 * Returns the raw Nominatim result array (not yet normalized to the API's
 * response envelope) or throws a safe ApiError.
 */
export const searchAddress = async (query) => {
  await waitForThrottleSlot();

  const url = new URL('/search', env.nominatim.baseUrl);
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '5');
  url.searchParams.set('addressdetails', '0');

  try {
    const response = await fetchWithTimeout(url.toString());
    if (!response.ok) {
      throw new Error(`Nominatim responded with status ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    throw normalizeNominatimError(error, 'searchAddress');
  }
};

/**
 * GET https://nominatim.openstreetmap.org/reverse?lat=...&lon=...
 */
export const reverseGeocode = async (latitude, longitude) => {
  await waitForThrottleSlot();

  const url = new URL('/reverse', env.nominatim.baseUrl);
  url.searchParams.set('lat', String(latitude));
  url.searchParams.set('lon', String(longitude));
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('addressdetails', '0');

  try {
    const response = await fetchWithTimeout(url.toString());
    if (!response.ok) {
      throw new Error(`Nominatim responded with status ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    throw normalizeNominatimError(error, 'reverseGeocode');
  }
};
