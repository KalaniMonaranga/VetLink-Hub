import { TriageRule } from './triageRule.model.js';
import { ApiError } from '../../core/ApiError.js';

export const createTriageRule = async (adminId, data) => {
  const rule = await TriageRule.create({
    ...data,
    version: 1,
    isActive: true,
    createdBy: adminId,
    updatedBy: adminId,
  });

  rule.ruleFamilyId = rule.ruleId;
  await rule.save();

  return rule;
};

export const listTriageRules = async (filters = {}) => {
  const query = {};

  if (filters.species) {
    query.species = filters.species;
  }
  if (filters.riskLevel) {
    query.riskLevel = filters.riskLevel;
  }
  if (filters.isActive !== undefined) {
    query.isActive = filters.isActive;
  }

  return TriageRule.find(query).sort({ riskLevel: 1, title: 1, version: -1 });
};

export const getTriageRuleById = async (ruleId) => {
  const rule = await TriageRule.findOne({ ruleId });

  if (!rule) {
    throw ApiError.notFound('Triage rule not found');
  }

  return rule;
};

export const listActiveEffectiveTriageRules = async () => {
  const now = new Date();

  return TriageRule.find({
    isActive: true,
    effectiveFrom: { $lte: now },
    $or: [{ effectiveTo: { $exists: false } }, { effectiveTo: null }, { effectiveTo: { $gte: now } }],
  });
};

export const updateTriageRule = async (adminId, ruleId, updates) => {
  const existingRule = await getTriageRuleById(ruleId);

  const newVersion = await TriageRule.create({
    ...existingRule.toObject(),
    _id: undefined,
    ruleId: undefined,
    ...updates,
    ruleFamilyId: existingRule.ruleFamilyId || existingRule.ruleId,
    version: existingRule.version + 1,
    isActive: existingRule.isActive,
    createdBy: existingRule.createdBy,
    updatedBy: adminId,
    createdAt: undefined,
    updatedAt: undefined,
  });

  existingRule.isActive = false;
  existingRule.effectiveTo = new Date();
  await existingRule.save();

  return newVersion;
};

export const setTriageRuleActiveState = async (adminId, ruleId, isActive) => {
  const rule = await getTriageRuleById(ruleId);

  rule.isActive = isActive;
  rule.updatedBy = adminId;
  if (!isActive && !rule.effectiveTo) {
    rule.effectiveTo = new Date();
  }
  await rule.save();

  return rule;
};

export const listTriageRuleVersions = async (ruleId) => {
  const rule = await getTriageRuleById(ruleId);
  const familyId = rule.ruleFamilyId || rule.ruleId;

  return TriageRule.find({ ruleFamilyId: familyId }).sort({ version: 1 });
};
