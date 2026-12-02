import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { searchAddress, reverseGeocode } from './geocoding.service.js';

export const search = asyncHandler(async (req, res) => {
  const results = await searchAddress(req.sanitizedQuery.query);
  new ApiResponse(200, { results }, 'Address search results retrieved').send(res);
});

export const reverse = asyncHandler(async (req, res) => {
  const { latitude, longitude } = req.sanitizedQuery;
  const result = await reverseGeocode(latitude, longitude);
  new ApiResponse(200, { result }, 'Reverse geocode result retrieved').send(res);
});
