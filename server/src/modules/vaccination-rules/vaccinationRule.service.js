import { VaccinationRule } from './vaccinationRule.model.js';
import { ApiError } from '../../core/ApiError.js';

export const createVaccinationRule = async (adminId, data) => {
  const rule = await VaccinationRule.create({
    ...data,
    version: 1,
    isActive: true,
    createdBy: adminId,
    updatedBy: adminId,
  });

  return rule;
};

export const listVaccinationRules = async () => {
  return VaccinationRule.find({}).sort({ species: 1, vaccineName: 1, version: -1 });
};

export const getVaccinationRuleById = async (ruleId) => {
  const rule = await VaccinationRule.findOne({ ruleId });

  if (!rule) {
    throw ApiError.notFound('Vaccination rule not found');
  }

  return rule;
};

export const listActiveVaccinationRules = async (species) => {
  return VaccinationRule.find({ species, isActive: true });
};

export const updateVaccinationRule = async (adminId, ruleId, updates) => {
  const existingRule = await getVaccinationRuleById(ruleId);

  const newVersion = await VaccinationRule.create({
    ...existingRule.toObject(),
    _id: undefined,
    ruleId: undefined,
    ...updates,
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

export const setVaccinationRuleActiveState = async (adminId, ruleId, isActive) => {
  const rule = await getVaccinationRuleById(ruleId);

  rule.isActive = isActive;
  rule.updatedBy = adminId;
  if (!isActive && !rule.effectiveTo) {
    rule.effectiveTo = new Date();
  }
  await rule.save();

  return rule;
};
