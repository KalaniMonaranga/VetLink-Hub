import { ClinicClosure } from './clinicClosure.model.js';
import { Veterinarian } from '../veterinarians/veterinarian.model.js';
import { Appointment } from '../appointments/appointment.model.js';
import { ApiError } from '../../core/ApiError.js';

const resolveVeterinarianReference = async (veterinarianId) => {
  if (!veterinarianId) {
    return { veterinarian: undefined, veterinarianProfile: undefined };
  }

  const veterinarianProfile = await Veterinarian.findOne({ veterinarianId });
  if (!veterinarianProfile) {
    throw ApiError.notFound('Veterinarian not found');
  }

  return { veterinarian: veterinarianProfile.user, veterinarianProfile: veterinarianProfile._id };
};

export const createClosure = async (userId, clinic, data) => {
  const { veterinarianId, startAt, endAt, reason } = data;
  const { veterinarian, veterinarianProfile } = await resolveVeterinarianReference(veterinarianId);

  const overlapQuery = {
    clinic: clinic._id,
    isActive: true,
    startAt: { $lt: new Date(endAt) },
    endAt: { $gt: new Date(startAt) },
  };
  overlapQuery.veterinarian = veterinarian || null;

  const overlapping = await ClinicClosure.findOne(overlapQuery);
  if (overlapping) {
    throw ApiError.conflict('An overlapping closure already exists for this clinic or veterinarian');
  }

  const closure = await ClinicClosure.create({
    clinic: clinic._id,
    veterinarian,
    veterinarianProfile,
    startAt,
    endAt,
    reason,
    createdBy: userId,
  });

  const affectedAppointmentsQuery = {
    clinic: clinic._id,
    isSlotBlocking: true,
    scheduledStart: { $lt: new Date(endAt) },
    scheduledEnd: { $gt: new Date(startAt) },
  };
  if (veterinarian) {
    affectedAppointmentsQuery.veterinarian = veterinarian;
  }

  const affectedAppointments = await Appointment.find(affectedAppointmentsQuery).select(
    'appointmentId scheduledStart scheduledEnd status'
  );

  return { closure, affectedAppointments };
};

export const listClosures = async (clinic) => {
  return ClinicClosure.find({ clinic: clinic._id }).sort({ startAt: -1 });
};

const findClosureOrThrow = async (clinic, closureId) => {
  const closure = await ClinicClosure.findOne({ closureId, clinic: clinic._id });
  if (!closure) {
    throw ApiError.notFound('Clinic closure not found');
  }
  return closure;
};

export const updateClosure = async (clinic, closureId, updates) => {
  const closure = await findClosureOrThrow(clinic, closureId);

  Object.assign(closure, updates);
  await closure.save();

  return closure;
};

export const deactivateClosure = async (clinic, closureId) => {
  const closure = await findClosureOrThrow(clinic, closureId);

  closure.isActive = false;
  await closure.save();

  return closure;
};

export const listActiveClosuresForClinic = async (clinicMongoId, startDate, endDate) => {
  return ClinicClosure.find({
    clinic: clinicMongoId,
    isActive: true,
    startAt: { $lt: endDate },
    endAt: { $gt: startDate },
  });
};
