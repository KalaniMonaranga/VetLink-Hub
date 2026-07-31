import { ClinicStaff } from './clinicStaff.model.js';
import { Clinic } from '../clinics/clinic.model.js';
import { Veterinarian } from '../veterinarians/veterinarian.model.js';
import { ApiError } from '../../core/ApiError.js';
import { CLINIC_STAFF_STATUS } from '../../shared/constants/clinicStatuses.js';
import { VERIFICATION_STATUS } from '../../shared/constants/verificationStatuses.js';

const findClinicOrThrow = async (clinicId) => {
  const clinic = await Clinic.findOne({ clinicId });
  if (!clinic) {
    throw ApiError.notFound('Clinic not found');
  }
  return clinic;
};

export const listClinicStaff = async (clinicId) => {
  const clinic = await findClinicOrThrow(clinicId);

  return ClinicStaff.find({ clinic: clinic._id }).sort({ createdAt: 1 });
};

export const inviteClinicStaff = async (inviterUserId, clinicId, { veterinarianId, staffRole }) => {
  const clinic = await findClinicOrThrow(clinicId);

  const veterinarianProfile = await Veterinarian.findOne({ veterinarianId });
  if (!veterinarianProfile) {
    throw ApiError.notFound('Veterinarian not found');
  }

  if (veterinarianProfile.verificationStatus !== VERIFICATION_STATUS.APPROVED) {
    throw ApiError.badRequest('Only approved veterinarians can become clinic staff');
  }

  const existingActive = await ClinicStaff.findOne({
    clinic: clinic._id,
    veterinarian: veterinarianProfile.user,
    status: { $in: [CLINIC_STAFF_STATUS.ACTIVE, CLINIC_STAFF_STATUS.INVITED] },
  });

  if (existingActive) {
    throw ApiError.conflict('This veterinarian already has an active or invited membership at this clinic');
  }

  const staff = await ClinicStaff.create({
    clinic: clinic._id,
    veterinarian: veterinarianProfile.user,
    veterinarianProfile: veterinarianProfile._id,
    staffRole,
    status: CLINIC_STAFF_STATUS.ACTIVE,
    invitedBy: inviterUserId,
    joinedAt: new Date(),
  });

  return staff;
};

const findStaffOrThrow = async (clinicId, clinicStaffId) => {
  const clinic = await findClinicOrThrow(clinicId);
  const staff = await ClinicStaff.findOne({ clinicStaffId, clinic: clinic._id });

  if (!staff) {
    throw ApiError.notFound('Clinic staff record not found');
  }

  return { clinic, staff };
};

export const activateClinicStaff = async (clinicId, clinicStaffId) => {
  const { staff } = await findStaffOrThrow(clinicId, clinicStaffId);

  staff.status = CLINIC_STAFF_STATUS.ACTIVE;
  staff.removedAt = undefined;
  await staff.save();

  return staff;
};

export const deactivateClinicStaff = async (clinicId, clinicStaffId) => {
  const { clinic, staff } = await findStaffOrThrow(clinicId, clinicStaffId);

  await ensureNotLastManager(clinic, staff);

  staff.status = CLINIC_STAFF_STATUS.INACTIVE;
  await staff.save();

  return staff;
};

export const removeClinicStaff = async (clinicId, clinicStaffId) => {
  const { clinic, staff } = await findStaffOrThrow(clinicId, clinicStaffId);

  await ensureNotLastManager(clinic, staff);

  staff.status = CLINIC_STAFF_STATUS.REMOVED;
  staff.removedAt = new Date();
  await staff.save();

  return staff;
};

const ensureNotLastManager = async (clinic, staff) => {
  if (staff.staffRole !== 'manager') return;

  const activeManagerCount = await ClinicStaff.countDocuments({
    clinic: clinic._id,
    staffRole: 'manager',
    status: CLINIC_STAFF_STATUS.ACTIVE,
  });

  if (activeManagerCount <= 1) {
    throw ApiError.badRequest('A clinic must always have at least one active manager');
  }
};
