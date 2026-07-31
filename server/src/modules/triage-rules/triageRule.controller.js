import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { logRuleAudit } from '../../shared/helpers/logRuleAudit.js';
import {
  createTriageRule,
  listTriageRules,
  getTriageRuleById,
  updateTriageRule,
  setTriageRuleActiveState,
  listTriageRuleVersions,
} from './triageRule.service.js';

const auditOpts = { entityType: 'rule', idField: 'ruleId' };

export const create = asyncHandler(async (req, res) => {
  const rule = await createTriageRule(req.user.id, req.sanitizedBody);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'create', description: `Created triage rule ${rule.ruleId}` });
  new ApiResponse(201, { rule }, 'Triage rule created').send(res);
});

export const list = asyncHandler(async (req, res) => {
  const { species, riskLevel, isActive } = req.query;
  const filters = {};
  if (species) filters.species = species;
  if (riskLevel) filters.riskLevel = riskLevel;
  if (isActive !== undefined) filters.isActive = isActive === 'true';

  const rules = await listTriageRules(filters);
  new ApiResponse(200, { rules }, 'Triage rules retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const rule = await getTriageRuleById(req.params.ruleId);
  new ApiResponse(200, { rule }, 'Triage rule retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const rule = await updateTriageRule(req.user.id, req.params.ruleId, req.sanitizedBody);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'update', description: `Updated triage rule to version ${rule.version}` });
  new ApiResponse(200, { rule }, 'Triage rule updated as a new version').send(res);
});

export const activate = asyncHandler(async (req, res) => {
  const rule = await setTriageRuleActiveState(req.user.id, req.params.ruleId, true);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'reactivate', description: `Activated triage rule ${rule.ruleId}` });
  new ApiResponse(200, { rule }, 'Triage rule activated').send(res);
});

export const deactivate = asyncHandler(async (req, res) => {
  const rule = await setTriageRuleActiveState(req.user.id, req.params.ruleId, false);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'deactivate', description: `Deactivated triage rule ${rule.ruleId}` });
  new ApiResponse(200, { rule }, 'Triage rule deactivated').send(res);
});

export const versions = asyncHandler(async (req, res) => {
  const ruleVersions = await listTriageRuleVersions(req.params.ruleId);
  new ApiResponse(200, { versions: ruleVersions }, 'Triage rule versions retrieved').send(res);
});
