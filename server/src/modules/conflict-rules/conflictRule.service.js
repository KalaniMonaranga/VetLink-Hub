import { ConflictRule } from './conflictRule.model.js';
import { ApiError } from '../../core/ApiError.js';

export const createConflictRule = async (adminId, data) => {
  return ConflictRule.create({
    ...data,
    version: 1,
    isActive: true,
    createdBy: adminId,
    updatedBy: adminId,
  });
};

export const listConflictRules = async () => {
  return ConflictRule.find({}).sort({ conflictType: 1, version: -1 });
};

export const getConflictRuleById = async (ruleId) => {
  const rule = await ConflictRule.findOne({ ruleId });

  if (!rule) {
    throw ApiError.notFound('Conflict rule not found');
  }

  return rule;
};

export const listActiveConflictRules = async () => {
  return ConflictRule.find({ isActive: true });
};

export const updateConflictRule = async (adminId, ruleId, updates) => {
  const existing = await getConflictRuleById(ruleId);

  const newVersion = await ConflictRule.create({
    ...existing.toObject(),
    _id: undefined,
    ruleId: undefined,
    ...updates,
    version: existing.version + 1,
    isActive: existing.isActive,
    createdBy: existing.createdBy,
    updatedBy: adminId,
    createdAt: undefined,
    updatedAt: undefined,
  });

  existing.isActive = false;
  existing.effectiveTo = new Date();
  await existing.save();

  return newVersion;
};

export const setConflictRuleActiveState = async (adminId, ruleId, isActive) => {
  const rule = await getConflictRuleById(ruleId);

  rule.isActive = isActive;
  rule.updatedBy = adminId;
  if (!isActive && !rule.effectiveTo) {
    rule.effectiveTo = new Date();
  }
  await rule.save();

  return rule;
};
