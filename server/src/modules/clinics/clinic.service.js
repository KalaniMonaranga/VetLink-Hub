import mongoose from 'mongoose';
import { Clinic } from './clinic.model.js';
import { ClinicStaff } from '../clinic-staff/clinicStaff.model.js';
import { ApiError } from '../../core/ApiError.js';
import { isClinicOpen } from '../../shared/helpers/isClinicOpen.js';
import { createNotificationIfNotDuplicate } from '../notifications/notification.service.js';
import { publishToClinic, publishToAdmin } from '../../realtime/realtimePublisher.js';
import { SOCKET_EVENTS } from '../../realtime/eventNames.js';
import {
  CLINIC_VERIFICATION_STATUS,
  CLINIC_STAFF_ROLE,
  CLINIC_STAFF_STATUS,
} from '../../shared/constants/clinicStatuses.js';

export const createClinic = async (veterinarianUser, veterinarianProfile, data) => {
  const existing = await Clinic.findOne({ registrationNumber: data.registrationNumber });
  if (existing) {
    throw ApiError.conflict('A clinic with this registration number already exists');
  }

  const session = await mongoose.startSession();
  let clinic;

  try {
    await session.withTransaction(async () => {
      const [createdClinic] = await Clinic.create(
        [
          {
            ...data,
            createdBy: veterinarianUser.id,
            managerVeterinarian: veterinarianProfile._id,
          },
        ],
        { session }
      );

      await ClinicStaff.create(
        [
          {
            clinic: createdClinic._id,
            veterinarian: veterinarianUser.id,
            veterinarianProfile: veterinarianProfile._id,
            staffRole: CLINIC_STAFF_ROLE.MANAGER,
            status: CLINIC_STAFF_STATUS.ACTIVE,
            invitedBy: veterinarianUser.id,
            joinedAt: new Date(),
          },
        ],
        { session }
      );

      clinic = createdClinic;
    });
  } finally {
    await session.endSession();
  }

  return clinic;
};

export const listMyClinics = async (veterinarianUserId) => {
  const memberships = await ClinicStaff.find({
    veterinarian: veterinarianUserId,
    status: CLINIC_STAFF_STATUS.ACTIVE,
  }).populate('clinic');

  return memberships.map((m) => m.clinic).filter(Boolean);
};

export const getClinicForManagement = async (clinicId) => {
  const clinic = await Clinic.findOne({ clinicId });

  if (!clinic) {
    throw ApiError.notFound('Clinic not found');
  }

  return clinic;
};

export const updateClinic = async (clinicId, updates) => {
  const clinic = await getClinicForManagement(clinicId);

  Object.assign(clinic, updates);
  await clinic.save();

  return clinic;
};

export const submitClinic = async (clinicId) => {
  const clinic = await getClinicForManagement(clinicId);

  const missingFields = [];
  if (!clinic.location || !clinic.location.coordinates || clinic.location.coordinates.length !== 2) {
    missingFields.push('location');
  }
  if (!clinic.services || clinic.services.length === 0) {
    missingFields.push('services');
  }
  if (!clinic.supportedSpecies || clinic.supportedSpecies.length === 0) {
    missingFields.push('supportedSpecies');
  }

  if (missingFields.length > 0) {
    throw ApiError.badRequest(
      'Cannot submit an incomplete clinic profile',
      missingFields.map((field) => `${field} is required before submission`)
    );
  }

  clinic.submittedAt = new Date();
  await clinic.save();

  return clinic;
};

export const listPendingClinics = async () => {
  return Clinic.find({ verificationStatus: CLINIC_VERIFICATION_STATUS.PENDING }).sort({
    submittedAt: 1,
  });
};

export const getClinicByIdForAdmin = async (clinicId) => {
  return getClinicForManagement(clinicId);
};

const applyClinicDecision = async (clinicId, adminId, { verificationStatus, rejectionReason }) => {
  const session = await mongoose.startSession();
  let clinic;

  try {
    await session.withTransaction(async () => {
      const found = await Clinic.findOne({ clinicId }).session(session);

      if (!found) {
        throw ApiError.notFound('Clinic not found');
      }

      found.verificationStatus = verificationStatus;
      found.reviewedAt = new Date();
      found.reviewedBy = adminId;
      found.rejectionReason = rejectionReason ?? undefined;

      if (verificationStatus === CLINIC_VERIFICATION_STATUS.SUSPENDED) {
        found.operationalStatus = 'temporarily_closed';
      }

      await found.save({ session });
      clinic = found;
    });
  } finally {
    await session.endSession();
  }

  await createNotificationIfNotDuplicate({
    recipient: clinic.createdBy,
    type: 'verification_updated',
    title: 'Clinic verification updated',
    message: `Your clinic "${clinic.name}" verification status is now "${clinic.verificationStatus}".`,
    relatedEntityType: 'clinic',
    relatedEntityId: clinic.clinicId,
    scheduledFor: new Date(),
  });

  publishToClinic(clinic._id, SOCKET_EVENTS.VERIFICATION_UPDATED, {
    clinicId: clinic.clinicId,
    verificationStatus: clinic.verificationStatus,
    updatedAt: clinic.updatedAt,
  });

  publishToAdmin(SOCKET_EVENTS.VERIFICATION_UPDATED, {
    entityType: 'clinic',
    entityBusinessId: clinic.clinicId,
    verificationStatus: clinic.verificationStatus,
    updatedAt: clinic.updatedAt,
  });

  return clinic;
};

export const approveClinic = (clinicId, adminId) =>
  applyClinicDecision(clinicId, adminId, { verificationStatus: CLINIC_VERIFICATION_STATUS.APPROVED });

export const rejectClinic = (clinicId, adminId, rejectionReason) =>
  applyClinicDecision(clinicId, adminId, {
    verificationStatus: CLINIC_VERIFICATION_STATUS.REJECTED,
    rejectionReason,
  });

export const suspendClinic = (clinicId, adminId) =>
  applyClinicDecision(clinicId, adminId, { verificationStatus: CLINIC_VERIFICATION_STATUS.SUSPENDED });

export const reactivateClinic = (clinicId, adminId) =>
  applyClinicDecision(clinicId, adminId, { verificationStatus: CLINIC_VERIFICATION_STATUS.APPROVED });

const SENSITIVE_FIELDS = [
  'createdBy',
  'reviewedBy',
  'rejectionReason',
  'registrationNumber',
  'submittedAt',
  'reviewedAt',
  '__v',
];

const sanitizePublicClinic = (clinic) => {
  const plain = clinic.toObject ? clinic.toObject() : clinic;
  SENSITIVE_FIELDS.forEach((field) => delete plain[field]);
  return plain;
};

export const searchNearbyClinics = async (query) => {
  const latitude = Number(query.latitude);
  const longitude = Number(query.longitude);
  const radiusKm = query.radiusKm ? Number(query.radiusKm) : 25;
  const radiusMeters = radiusKm * 1000;

  const filter = {
    verificationStatus: CLINIC_VERIFICATION_STATUS.APPROVED,
    isActive: true,
    operationalStatus: { $ne: 'temporarily_closed' },
    location: {
      $nearSphere: {
        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
        $maxDistance: radiusMeters,
      },
    },
  };

  if (query.species) filter.supportedSpecies = query.species;
  if (query.service) filter.services = query.service;
  if (query.emergencyAvailable !== undefined) {
    filter.emergencyAvailable = query.emergencyAvailable === 'true';
  }
  if (query.is24Hours !== undefined) {
    filter.is24Hours = query.is24Hours === 'true';
  }
  if (query.operationalStatus) filter.operationalStatus = query.operationalStatus;
  if (query.capacityStatus) filter.capacityStatus = query.capacityStatus;
  if (query.city) filter['address.city'] = query.city;
  if (query.district) filter['address.district'] = query.district;

  const clinics = await Clinic.find(filter);

  const results = clinics
    .map((clinic) => {
      const [clinicLng, clinicLat] = clinic.location.coordinates;
      const distanceKm = haversineDistanceKm(latitude, longitude, clinicLat, clinicLng);

      return {
        clinicId: clinic.clinicId,
        name: clinic.name,
        address: {
          city: clinic.address?.city,
          district: clinic.address?.district,
        },
        distanceKm: Math.round(distanceKm * 100) / 100,
        distanceType: 'approximate_straight_line',
        isOpenNow: isClinicOpen(clinic),
        is24Hours: clinic.is24Hours,
        emergencyAvailable: clinic.emergencyAvailable,
        capacityStatus: clinic.capacityStatus,
        operationalStatus: clinic.operationalStatus,
        services: clinic.services,
        supportedSpecies: clinic.supportedSpecies,
        location: { type: 'Point', coordinates: [clinicLng, clinicLat] },
      };
    })
    .filter((result) => query.openNow !== 'true' || result.isOpenNow);

  results.sort((a, b) => a.distanceKm - b.distanceKm);

  return results;
};

export const haversineDistanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export const getPublicClinicById = async (clinicId) => {
  const clinic = await Clinic.findOne({
    clinicId,
    verificationStatus: CLINIC_VERIFICATION_STATUS.APPROVED,
    isActive: true,
  });

  if (!clinic) {
    throw ApiError.notFound('Clinic not found');
  }

  return sanitizePublicClinic(clinic);
};
