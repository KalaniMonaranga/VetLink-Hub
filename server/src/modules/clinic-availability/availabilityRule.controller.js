import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  createAvailabilityRule,
  listAvailabilityRules,
  getAvailabilityRuleById,
  updateAvailabilityRule,
  deactivateAvailabilityRule,
} from './availabilityRule.service.js';

export const create = asyncHandler(async (req, res) => {
  const rule = await createAvailabilityRule(req.user.id, req.clinic, req.sanitizedBody);
  new ApiResponse(201, { rule }, 'Availability rule created').send(res);
});

export const list = asyncHandler(async (req, res) => {
  const rules = await listAvailabilityRules(req.clinic);
  new ApiResponse(200, { rules }, 'Availability rules retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const rule = await getAvailabilityRuleById(req.clinic, req.params.availabilityRuleId);
  new ApiResponse(200, { rule }, 'Availability rule retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const rule = await updateAvailabilityRule(
    req.user.id,
    req.clinic,
    req.params.availabilityRuleId,
    req.sanitizedBody
  );
  new ApiResponse(200, { rule }, 'Availability rule updated').send(res);
});

export const remove = asyncHandler(async (req, res) => {
  const rule = await deactivateAvailabilityRule(req.user.id, req.clinic, req.params.availabilityRuleId);
  new ApiResponse(200, { rule }, 'Availability rule deactivated').send(res);
});
