import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { ApiError } from '../../core/ApiError.js';
import { Provider } from '../providers/provider.model.js';
import { VERIFICATION_STATUS } from '../../shared/constants/verificationStatuses.js';
import {
  getAvailabilityForProvider,
  updateWeeklyHours,
  addClosurePeriod,
  removeClosurePeriod,
} from './providerAvailability.service.js';

export const getMine = asyncHandler(async (req, res) => {
  const availability = await getAvailabilityForProvider(req.provider._id);
  new ApiResponse(200, { availability }, 'Provider availability retrieved').send(res);
});

export const updateMine = asyncHandler(async (req, res) => {
  const availability = await updateWeeklyHours(req.provider._id, req.sanitizedBody.weeklyHours);
  new ApiResponse(200, { availability }, 'Weekly hours updated').send(res);
});

export const addClosure = asyncHandler(async (req, res) => {
  const availability = await addClosurePeriod(req.provider._id, req.sanitizedBody);
  new ApiResponse(201, { availability }, 'Closure period added').send(res);
});

export const removeClosure = asyncHandler(async (req, res) => {
  const availability = await removeClosurePeriod(req.provider._id, Number(req.params.index));
  new ApiResponse(200, { availability }, 'Closure period removed').send(res);
});

// Public read: lets any authenticated owner see a provider's working hours
// and upcoming closures before booking, without exposing management
// endpoints. Only exposes weeklyHours/closurePeriods, never internal
// fields.
export const getPublicAvailability = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({
    providerId: req.params.providerId,
    verificationStatus: VERIFICATION_STATUS.APPROVED,
  });

  if (!provider) {
    throw ApiError.notFound('Provider not found');
  }

  const availability = await getAvailabilityForProvider(provider._id);

  new ApiResponse(
    200,
    {
      weeklyHours: availability.weeklyHours,
      closurePeriods: availability.closurePeriods,
      timezone: availability.timezone,
    },
    'Provider availability retrieved'
  ).send(res);
});
