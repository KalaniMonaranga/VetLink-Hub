import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { logRuleAudit } from '../../shared/helpers/logRuleAudit.js';
import {
  createBreedHealthRule,
  listBreedHealthRules,
  getBreedHealthRuleById,
  updateBreedHealthRule,
  setBreedHealthRuleActiveState,
} from './breedHealthRule.service.js';

const auditOpts = { entityType: 'rule', idField: 'ruleId' };

export const create = asyncHandler(async (req, res) => {
  const rule = await createBreedHealthRule(req.user.id, req.sanitizedBody);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'create', description: `Created breed-health rule ${rule.ruleId}` });
  new ApiResponse(201, { rule }, 'Breed-health rule created').send(res);
});

export const list = asyncHandler(async (req, res) => {
  const rules = await listBreedHealthRules();
  new ApiResponse(200, { rules }, 'Breed-health rules retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const rule = await getBreedHealthRuleById(req.params.ruleId);
  new ApiResponse(200, { rule }, 'Breed-health rule retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const rule = await updateBreedHealthRule(req.user.id, req.params.ruleId, req.sanitizedBody);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'update', description: `Updated breed-health rule to version ${rule.version}` });
  new ApiResponse(200, { rule }, 'Breed-health rule updated as a new version').send(res);
});

export const activate = asyncHandler(async (req, res) => {
  const rule = await setBreedHealthRuleActiveState(req.user.id, req.params.ruleId, true);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'reactivate', description: `Activated breed-health rule ${rule.ruleId}` });
  new ApiResponse(200, { rule }, 'Breed-health rule activated').send(res);
});

export const deactivate = asyncHandler(async (req, res) => {
  const rule = await setBreedHealthRuleActiveState(req.user.id, req.params.ruleId, false);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'deactivate', description: `Deactivated breed-health rule ${rule.ruleId}` });
  new ApiResponse(200, { rule }, 'Breed-health rule deactivated').send(res);
});
