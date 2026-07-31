import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { logRuleAudit } from '../../shared/helpers/logRuleAudit.js';
import {
  createVaccinationRule,
  listVaccinationRules,
  getVaccinationRuleById,
  updateVaccinationRule,
  setVaccinationRuleActiveState,
} from './vaccinationRule.service.js';

const auditOpts = { entityType: 'rule', idField: 'ruleId' };

export const create = asyncHandler(async (req, res) => {
  const rule = await createVaccinationRule(req.user.id, req.sanitizedBody);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'create', description: `Created vaccination rule ${rule.ruleId}` });
  new ApiResponse(201, { rule }, 'Vaccination rule created').send(res);
});

export const list = asyncHandler(async (req, res) => {
  const rules = await listVaccinationRules();
  new ApiResponse(200, { rules }, 'Vaccination rules retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const rule = await getVaccinationRuleById(req.params.ruleId);
  new ApiResponse(200, { rule }, 'Vaccination rule retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const rule = await updateVaccinationRule(req.user.id, req.params.ruleId, req.sanitizedBody);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'update', description: `Updated vaccination rule to version ${rule.version}` });
  new ApiResponse(200, { rule }, 'Vaccination rule updated as a new version').send(res);
});

export const activate = asyncHandler(async (req, res) => {
  const rule = await setVaccinationRuleActiveState(req.user.id, req.params.ruleId, true);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'reactivate', description: `Activated vaccination rule ${rule.ruleId}` });
  new ApiResponse(200, { rule }, 'Vaccination rule activated').send(res);
});

export const deactivate = asyncHandler(async (req, res) => {
  const rule = await setVaccinationRuleActiveState(req.user.id, req.params.ruleId, false);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'deactivate', description: `Deactivated vaccination rule ${rule.ruleId}` });
  new ApiResponse(200, { rule }, 'Vaccination rule deactivated').send(res);
});
