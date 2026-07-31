import { AvailabilityRule } from './availabilityRule.model.js';
import { Veterinarian } from '../veterinarians/veterinarian.model.js';
import { ClinicStaff } from '../clinic-staff/clinicStaff.model.js';
import { ApiError } from '../../core/ApiError.js';
import { VERIFICATION_STATUS } from '../../shared/constants/verificationStatuses.js';
import { CLINIC_STAFF_STATUS } from '../../shared/constants/clinicStatuses.js';

const resolveVeterinarianReference = async (clinic, veterinarianId) => {
  if (!veterinarianId) {
    return { veterinarian: undefined, veterinarianProfile: undefined };
  }

  const veterinarianProfile = await Veterinarian.findOne({ veterinarianId });
  if (!veterinarianProfile || veterinarianProfile.verificationStatus !== VERIFICATION_STATUS.APPROVED) {
    throw ApiError.badRequest('A veterinarian-specific rule requires an approved veterinarian');
  }

  const membership = await ClinicStaff.findOne({
    clinic: clinic._id,
    veterinarian: veterinarianProfile.user,
    status: CLINIC_STAFF_STATUS.ACTIVE,
  });

  if (!membership) {
    throw ApiError.badRequest('The veterinarian must be active staff at this clinic');
  }

  return { veterinarian: veterinarianProfile.user, veterinarianProfile: veterinarianProfile._id };
};

export const createAvailabilityRule = async (userId, clinic, data) => {
  const { veterinarianId, ...rest } = data;
  const { veterinarian, veterinarianProfile } = await resolveVeterinarianReference(clinic, veterinarianId);

  const existing = await AvailabilityRule.findOne({
    clinic: clinic._id,
    veterinarian: veterinarian || null,
    service: rest.service,
    dayOfWeek: rest.dayOfWeek,
    isActive: true,
  });

  if (existing) {
    throw ApiError.conflict(
      'An active availability rule already exists for this clinic, veterinarian, service and day'
    );
  }

  const rule = await AvailabilityRule.create({
    ...rest,
    clinic: clinic._id,
    veterinarian,
    veterinarianProfile,
    createdBy: userId,
    updatedBy: userId,
  });

  return rule;
};

export const listAvailabilityRules = async (clinic) => {
  return AvailabilityRule.find({ clinic: clinic._id }).sort({ dayOfWeek: 1, startTime: 1 });
};

export const getAvailabilityRuleById = async (clinic, availabilityRuleId) => {
  const rule = await AvailabilityRule.findOne({ availabilityRuleId, clinic: clinic._id });

  if (!rule) {
    throw ApiError.notFound('Availability rule not found');
  }

  return rule;
};

export const updateAvailabilityRule = async (userId, clinic, availabilityRuleId, updates) => {
  const rule = await getAvailabilityRuleById(clinic, availabilityRuleId);

  const { veterinarianId, ...rest } = updates;

  if (veterinarianId !== undefined) {
    const { veterinarian, veterinarianProfile } = await resolveVeterinarianReference(clinic, veterinarianId);
    rule.veterinarian = veterinarian;
    rule.veterinarianProfile = veterinarianProfile;
  }

  Object.assign(rule, rest);
  rule.updatedBy = userId;
  await rule.save();

  return rule;
};

export const deactivateAvailabilityRule = async (userId, clinic, availabilityRuleId) => {
  const rule = await getAvailabilityRuleById(clinic, availabilityRuleId);

  rule.isActive = false;
  rule.updatedBy = userId;
  await rule.save();

  return rule;
};

export const listActiveRulesForClinic = async (clinic, { service, veterinarianBusinessId }) => {
  const query = { clinic: clinic._id, isActive: true };
  if (service) query.service = service;

  const rules = await AvailabilityRule.find(query).populate('veterinarianProfile', 'veterinarianId');

  const mapped = rules.map((rule) => ({
    availabilityRuleId: rule.availabilityRuleId,
    dayOfWeek: rule.dayOfWeek,
    startTime: rule.startTime,
    endTime: rule.endTime,
    slotDurationMinutes: rule.slotDurationMinutes,
    bufferMinutes: rule.bufferMinutes,
    veterinarian: rule.veterinarian,
    veterinarianBusinessId: rule.veterinarianProfile?.veterinarianId || null,
  }));

  if (veterinarianBusinessId) {
    return mapped.filter((rule) => rule.veterinarianBusinessId === veterinarianBusinessId);
  }

  return mapped;
};
