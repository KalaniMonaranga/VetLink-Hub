import { Router } from 'express';
import { geocodingRateLimiter } from '../../middleware/rateLimitMiddleware.js';
import { search, reverse } from './geocoding.controller.js';
import { validateAddressSearchQuery, validateReverseGeocodeQuery } from './geocoding.validator.js';

const router = Router();

router.get('/search', geocodingRateLimiter, validateAddressSearchQuery, search);
router.get('/reverse', geocodingRateLimiter, validateReverseGeocodeQuery, reverse);

export default router;
