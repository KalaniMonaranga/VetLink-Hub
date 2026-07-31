import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { logRuleAudit } from '../../shared/helpers/logRuleAudit.js';
import {
  createConflictRule,
  listConflictRules,
  getConflictRuleById,
  updateConflictRule,
  setConflictRuleActiveState,
} from './conflictRule.service.js';

const auditOpts = { entityType: 'rule', idField: 'ruleId' };

export const create = asyncHandler(async (req, res) => {
  const rule = await createConflictRule(req.user.id, req.sanitizedBody);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'create', description: `Created conflict rule ${rule.ruleId}` });
  new ApiResponse(201, { rule }, 'Conflict rule created').send(res);
});

export const list = asyncHandler(async (req, res) => {
  const rules = await listConflictRules();
  new ApiResponse(200, { rules }, 'Conflict rules retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const rule = await getConflictRuleById(req.params.ruleId);
  new ApiResponse(200, { rule }, 'Conflict rule retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const rule = await updateConflictRule(req.user.id, req.params.ruleId, req.sanitizedBody);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'update', description: `Updated conflict rule to version ${rule.version}` });
  new ApiResponse(200, { rule }, 'Conflict rule updated as a new version').send(res);
});

export const activate = asyncHandler(async (req, res) => {
  const rule = await setConflictRuleActiveState(req.user.id, req.params.ruleId, true);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'reactivate', description: `Activated conflict rule ${rule.ruleId}` });
  new ApiResponse(200, { rule }, 'Conflict rule activated').send(res);
});

export const deactivate = asyncHandler(async (req, res) => {
  const rule = await setConflictRuleActiveState(req.user.id, req.params.ruleId, false);
  await logRuleAudit(req, rule, { ...auditOpts, action: 'deactivate', description: `Deactivated conflict rule ${rule.ruleId}` });
  new ApiResponse(200, { rule }, 'Conflict rule deactivated').send(res);
});
