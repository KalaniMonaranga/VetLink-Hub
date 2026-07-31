import { BreedHealthRule } from './breedHealthRule.model.js';
import { ApiError } from '../../core/ApiError.js';

export const createBreedHealthRule = async (adminId, data) => {
  const rule = await BreedHealthRule.create({
    ...data,
    version: 1,
    isActive: true,
    createdBy: adminId,
    updatedBy: adminId,
  });

  return rule;
};

export const listBreedHealthRules = async () => {
  return BreedHealthRule.find({}).sort({ species: 1, breed: 1, version: -1 });
};

export const getBreedHealthRuleById = async (ruleId) => {
  const rule = await BreedHealthRule.findOne({ ruleId });

  if (!rule) {
    throw ApiError.notFound('Breed-health rule not found');
  }

  return rule;
};

export const listActiveBreedHealthRules = async (species, breed) => {
  const query = { species, isActive: true };
  if (breed) {
    query.breed = breed;
  }
  return BreedHealthRule.find(query);
};

export const updateBreedHealthRule = async (adminId, ruleId, updates) => {
  const existingRule = await getBreedHealthRuleById(ruleId);

  const newVersion = await BreedHealthRule.create({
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

export const setBreedHealthRuleActiveState = async (adminId, ruleId, isActive) => {
  const rule = await getBreedHealthRuleById(ruleId);

  rule.isActive = isActive;
  rule.updatedBy = adminId;
  if (!isActive && !rule.effectiveTo) {
    rule.effectiveTo = new Date();
  }
  await rule.save();

  return rule;
};
