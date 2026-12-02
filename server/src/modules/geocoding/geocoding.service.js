import { searchAddress as nominatimSearch, reverseGeocode as nominatimReverse } from '../../config/nominatim.js';
import { createTtlCache } from '../../shared/helpers/ttlCache.js';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const searchCache = createTtlCache({ ttlMs: CACHE_TTL_MS });
const reverseCache = createTtlCache({ ttlMs: CACHE_TTL_MS });

// Only the fields a location picker actually needs are forwarded to the
// client — Nominatim's raw result also includes internal place/OSM
// identifiers, licence text, and bounding-box data that this application
// has no use for and should not pass through unfiltered.
const toSearchResult = (raw) => ({
  displayName: raw.display_name,
  latitude: Number(raw.lat),
  longitude: Number(raw.lon),
  placeId: raw.place_id,
});

const toReverseResult = (raw) => ({
  displayName: raw.display_name,
  latitude: raw.lat !== undefined ? Number(raw.lat) : undefined,
  longitude: raw.lon !== undefined ? Number(raw.lon) : undefined,
});

export const searchAddress = async (query) => {
  const cacheKey = query.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  const raw = await nominatimSearch(query);
  const results = Array.isArray(raw) ? raw.map(toSearchResult) : [];

  searchCache.set(cacheKey, results);
  return results;
};

export const reverseGeocode = async (latitude, longitude) => {
  const cacheKey = `${latitude.toFixed(5)},${longitude.toFixed(5)}`;
  const cached = reverseCache.get(cacheKey);
  if (cached) return cached;

  const raw = await nominatimReverse(latitude, longitude);
  const result = raw && raw.display_name ? toReverseResult(raw) : null;

  reverseCache.set(cacheKey, result);
  return result;
};

export const resetGeocodingCache = () => {
  searchCache.clear();
  reverseCache.clear();
};
