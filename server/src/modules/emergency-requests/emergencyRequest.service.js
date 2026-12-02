import mongoose from 'mongoose';
import { EmergencyRequest } from './emergencyRequest.model.js';
import { Pet } from '../pets/pet.model.js';
import { Clinic } from '../clinics/clinic.model.js';
import { ApiError } from '../../core/ApiError.js';
import { findMatchingClinics, MATCHING_ENGINE_VERSION, MATCHING_DISCLAIMER } from '../clinic-matching/clinicMatching.service.js';
import { createNotificationIfNotDuplicate } from '../notifications/notification.service.js';
import { publishToClinic, publishToAdmin } from '../../realtime/realtimePublisher.js';
import { SOCKET_EVENTS } from '../../realtime/eventNames.js';
import { User } from '../users/user.model.js';
import { sendTransactionalEmailSafely } from '../email/sendTransactionalEmailSafely.js';
import { EMAIL_TEMPLATE_NAMES } from '../email/email.constants.js';
import { buildEmergencySubmittedEmail } from '../email/templates/emergencySubmittedEmailTemplate.js';
import { buildEmergencyStatusEmail } from '../email/templates/emergencyStatusEmailTemplate.js';
import { env } from '../../config/environment.js';
import {
  EMERGENCY_REQUEST_STATUS,
  ALLOWED_STATUS_TRANSITIONS,
  OWNER_CANCELLABLE_STATUSES,
  OWNER_REPORTED_URGENCY,
} from '../../shared/constants/emergencyRequestStatuses.js';
import { CLINIC_CAPACITY_STATUS } from '../../shared/constants/clinicStatuses.js';

const assertTransition = (currentStatus, nextStatus) => {
  const allowed = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw ApiError.badRequest(
      `Invalid state transition from "${currentStatus}" to "${nextStatus}"`
    );
  }
};

const findOwnedActivePet = async (petId, ownerId) => {
  const pet = await Pet.findOne({ petId, owner: ownerId, isActive: true });
  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }
  return pet;
};

const TRIAGE_RISK_TO_OWNER_URGENCY = {
  low: OWNER_REPORTED_URGENCY.LOW,
  moderate: OWNER_REPORTED_URGENCY.MEDIUM,
  high: OWNER_REPORTED_URGENCY.HIGH,
  critical: OWNER_REPORTED_URGENCY.CRITICAL,
};

const mapTriageRiskLevelToOwnerUrgency = (riskLevel) =>
  TRIAGE_RISK_TO_OWNER_URGENCY[riskLevel] || OWNER_REPORTED_URGENCY.MEDIUM;

const findRequestOrThrow = async (emergencyRequestId) => {
  const request = await EmergencyRequest.findOne({ emergencyRequestId });
  if (!request) {
    throw ApiError.notFound('Emergency request not found');
  }
  return request;
};

const notifyEmergencyEvent = async ({ recipient, type, title, message, relatedPet, emergencyRequestId }) => {
  return createNotificationIfNotDuplicate({
    recipient,
    type,
    title,
    message,
    relatedPet,
    relatedEntityType: 'emergency_request',
    relatedEntityId: emergencyRequestId,
    scheduledFor: new Date(),
  });
};

const emailEmergencySubmitted = async ({ recipientUserId, request, petName }) => {
  const recipient = await User.findById(recipientUserId);
  if (!recipient?.email) return;

  const { subject, html, text } = buildEmergencySubmittedEmail({
    emergencyRequestId: request.emergencyRequestId,
    petName,
    riskLevel: request.ownerReportedUrgency,
    actionUrl: `${env.clientUrl}/emergency-requests/${request.emergencyRequestId}`,
  });

  await sendTransactionalEmailSafely({
    to: recipient.email,
    subject,
    html,
    text,
    templateName: EMAIL_TEMPLATE_NAMES.EMERGENCY_SUBMITTED,
    metadata: { emergencyRequestId: request.emergencyRequestId },
  });
};

const emailEmergencyStatus = async ({ recipientUserId, request, statusLabel, statusMessage, clinicName }) => {
  const recipient = await User.findById(recipientUserId);
  if (!recipient?.email) return;

  const resolvedClinicName =
    clinicName || (request.selectedClinic ? (await Clinic.findById(request.selectedClinic))?.name : undefined);

  const { subject, html, text } = buildEmergencyStatusEmail({
    emergencyRequestId: request.emergencyRequestId,
    petName: request.petSnapshot?.name,
    statusLabel,
    statusMessage,
    clinicName: resolvedClinicName,
    actionUrl: `${env.clientUrl}/emergency-requests/${request.emergencyRequestId}`,
  });

  await sendTransactionalEmailSafely({
    to: recipient.email,
    subject,
    html,
    text,
    templateName: EMAIL_TEMPLATE_NAMES.EMERGENCY_STATUS,
    metadata: { emergencyRequestId: request.emergencyRequestId, statusLabel },
  });
};

// Emergency descriptions/symptoms are owner-authored free text and are
// deliberately excluded from admin-broadcast payloads (see task section 11)
// — admins get status/routing metadata only, not clinical narrative.
const buildAdminEmergencySummary = (request) => ({
  emergencyRequestId: request.emergencyRequestId,
  status: request.status,
  requestedService: request.requestedService,
  ownerReportedUrgency: request.ownerReportedUrgency,
  updatedAt: request.updatedAt,
});

export const createEmergencyRequest = async (ownerId, petId, data) => {
  const pet = await findOwnedActivePet(petId, ownerId);

  const request = await EmergencyRequest.create({
    owner: ownerId,
    pet: pet._id,
    petSnapshot: {
      petId: pet.petId,
      name: pet.name,
      species: pet.species,
      breed: pet.breed,
      sex: pet.sex,
      dateOfBirth: pet.dateOfBirth,
      ownerReportedAllergies: pet.ownerReportedAllergies,
      ownerReportedConditions: pet.ownerReportedConditions,
    },
    requestLocation: {
      type: 'Point',
      coordinates: [data.longitude, data.latitude],
    },
    addressText: data.addressText,
    requestedService: data.requestedService,
    ownerReportedUrgency: data.ownerReportedUrgency,
    description: data.description,
    symptoms: data.symptoms,
    matchingRadiusKm: data.radiusKm,
    status: EMERGENCY_REQUEST_STATUS.PENDING,
  });

  await notifyEmergencyEvent({
    recipient: ownerId,
    type: 'emergency_created',
    title: 'Emergency request submitted',
    message: `Your emergency request for ${pet.name} has been submitted.`,
    relatedPet: pet._id,
    emergencyRequestId: request.emergencyRequestId,
  });
  await emailEmergencySubmitted({ recipientUserId: ownerId, request, petName: pet.name });

  publishToAdmin(SOCKET_EVENTS.EMERGENCY_CREATED, buildAdminEmergencySummary(request));

  return request;
};

/**
 * Creates an EmergencyRequest from a previously completed TriageAssessment.
 * Requires explicit owner confirmation and location, is never triggered
 * automatically during assessment, and prevents duplicate creation via the
 * unique+sparse index on EmergencyRequest.triageAssessment — a second
 * attempt for the same assessment throws a Mongo duplicate-key error which
 * we translate into a clean conflict response, not a raw 500.
 */
export const createEmergencyRequestFromTriageAssessment = async (ownerId, assessment, data) => {
  if (String(assessment.owner) !== String(ownerId)) {
    throw ApiError.notFound('Triage assessment not found');
  }

  if (assessment.emergencyRequest) {
    throw ApiError.conflict('An emergency request has already been created from this assessment');
  }

  if (!assessment.pet || !assessment.petSnapshot?.petId) {
    throw ApiError.badRequest('This triage assessment is not linked to a specific pet and cannot create an emergency request');
  }

  const pet = await findOwnedActivePet(assessment.petSnapshot.petId, ownerId);

  let request;
  try {
    request = await EmergencyRequest.create({
      owner: ownerId,
      pet: pet._id,
      petSnapshot: {
        petId: pet.petId,
        name: pet.name,
        species: pet.species,
        breed: pet.breed,
        sex: pet.sex,
        dateOfBirth: pet.dateOfBirth,
        ownerReportedAllergies: pet.ownerReportedAllergies,
        ownerReportedConditions: pet.ownerReportedConditions,
      },
      requestLocation: {
        type: 'Point',
        coordinates: [data.longitude, data.latitude],
      },
      addressText: data.addressText,
      requestedService: 'emergency_care',
      ownerReportedUrgency: mapTriageRiskLevelToOwnerUrgency(assessment.riskLevel),
      description: undefined,
      symptoms: [],
      status: EMERGENCY_REQUEST_STATUS.PENDING,
      triageAssessment: assessment._id,
      triageRiskLevel: assessment.riskLevel,
      triageAssessmentSnapshot: {
        triageAssessmentId: assessment.triageAssessmentId,
        assessmentStatus: assessment.assessmentStatus,
        riskLevel: assessment.riskLevel,
        reasons: assessment.reasons,
        recommendedAction: assessment.recommendedAction,
        rulesetVersion: assessment.rulesetVersion,
        assessedAt: assessment.assessedAt,
      },
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw ApiError.conflict('An emergency request has already been created from this assessment');
    }
    throw error;
  }

  assessment.emergencyRequest = request._id;
  await assessment.save();

  await notifyEmergencyEvent({
    recipient: ownerId,
    type: 'emergency_created',
    title: 'Emergency request submitted',
    message: `Your emergency request for ${pet.name} has been submitted.`,
    relatedPet: pet._id,
    emergencyRequestId: request.emergencyRequestId,
  });
  await emailEmergencySubmitted({ recipientUserId: ownerId, request, petName: pet.name });

  publishToAdmin(SOCKET_EVENTS.EMERGENCY_CREATED, buildAdminEmergencySummary(request));

  return request;
};

export const listMyEmergencyRequests = async (ownerId) => {
  return EmergencyRequest.find({ owner: ownerId }).sort({ createdAt: -1 });
};

export const getMyEmergencyRequestById = async (ownerId, emergencyRequestId) => {
  const request = await findRequestOrThrow(emergencyRequestId);

  if (String(request.owner) !== String(ownerId)) {
    throw ApiError.notFound('Emergency request not found');
  }

  return request;
};

export const runMatchingForRequest = async (ownerId, emergencyRequestId) => {
  const request = await getMyEmergencyRequestById(ownerId, emergencyRequestId);

  if (![EMERGENCY_REQUEST_STATUS.PENDING, EMERGENCY_REQUEST_STATUS.MATCHING, EMERGENCY_REQUEST_STATUS.MATCHED].includes(request.status)) {
    throw ApiError.badRequest(`Cannot run matching while request status is "${request.status}"`);
  }

  if (request.status === EMERGENCY_REQUEST_STATUS.PENDING) {
    assertTransition(request.status, EMERGENCY_REQUEST_STATUS.MATCHING);
    request.status = EMERGENCY_REQUEST_STATUS.MATCHING;
    await request.save();
  }

  const [longitude, latitude] = request.requestLocation.coordinates;

  const matches = await findMatchingClinics({
    latitude,
    longitude,
    radiusKm: request.matchingRadiusKm,
    species: request.petSnapshot.species,
    service: request.requestedService,
    isEmergency: true,
  });

  request.matchedClinics = matches;
  request.matchingVersion = MATCHING_ENGINE_VERSION;

  if (request.status === EMERGENCY_REQUEST_STATUS.MATCHING) {
    assertTransition(request.status, EMERGENCY_REQUEST_STATUS.MATCHED);
    request.status = EMERGENCY_REQUEST_STATUS.MATCHED;
  }

  await request.save();

  if (request.status === EMERGENCY_REQUEST_STATUS.MATCHED) {
    await notifyEmergencyEvent({
      recipient: ownerId,
      type: 'emergency_clinic_matched',
      title: 'Matching clinics found',
      message: `${matches.length} clinic(s) matched your emergency request.`,
      relatedPet: request.pet,
      emergencyRequestId: request.emergencyRequestId,
    });
  }

  return { request, matches, disclaimer: MATCHING_DISCLAIMER };
};

export const selectClinicForRequest = async (ownerId, emergencyRequestId, clinicId) => {
  const session = await mongoose.startSession();
  let request;

  try {
    await session.withTransaction(async () => {
      const found = await EmergencyRequest.findOne({ emergencyRequestId }).session(session);

      if (!found || String(found.owner) !== String(ownerId)) {
        throw ApiError.notFound('Emergency request not found');
      }

      assertTransition(found.status, EMERGENCY_REQUEST_STATUS.CLINIC_SELECTED);

      const matchedEntry = found.matchedClinics.find((m) => m.clinicId === clinicId);
      if (!matchedEntry) {
        throw ApiError.badRequest('The selected clinic must be one of the matched clinics');
      }

      const clinic = await Clinic.findOne({ clinicId }).session(session);
      if (!clinic) {
        throw ApiError.notFound('Clinic not found');
      }

      if (clinic.verificationStatus === 'suspended' || clinic.capacityStatus === CLINIC_CAPACITY_STATUS.FULL) {
        throw ApiError.badRequest('This clinic cannot currently be selected');
      }

      found.selectedClinic = clinic._id;
      found.selectedAt = new Date();
      found.status = EMERGENCY_REQUEST_STATUS.CLINIC_SELECTED;

      await found.save({ session });
      request = found;
    });
  } finally {
    await session.endSession();
  }

  await notifyEmergencyEvent({
    recipient: ownerId,
    type: 'emergency_clinic_selected',
    title: 'Clinic selected',
    message: `A clinic has been selected for your emergency request.`,
    relatedPet: request.pet,
    emergencyRequestId: request.emergencyRequestId,
  });
  await emailEmergencyStatus({
    recipientUserId: ownerId,
    request,
    statusLabel: 'clinic_selected',
    statusMessage: 'A clinic has been selected for your emergency request.',
  });

  publishToClinic(request.selectedClinic, SOCKET_EVENTS.EMERGENCY_CLINIC_SELECTED, {
    emergencyRequestId: request.emergencyRequestId,
    status: request.status,
    requestedService: request.requestedService,
    ownerReportedUrgency: request.ownerReportedUrgency,
    updatedAt: request.updatedAt,
  });

  publishToAdmin(SOCKET_EVENTS.EMERGENCY_UPDATED, buildAdminEmergencySummary(request));

  return request;
};

export const cancelEmergencyRequest = async (ownerId, emergencyRequestId, cancellationReason) => {
  const request = await getMyEmergencyRequestById(ownerId, emergencyRequestId);

  if (!OWNER_CANCELLABLE_STATUSES.includes(request.status)) {
    throw ApiError.badRequest(`Cannot cancel a request with status "${request.status}"`);
  }

  if (request.status === EMERGENCY_REQUEST_STATUS.CLINIC_SELECTED && !cancellationReason) {
    throw ApiError.badRequest('A cancellationReason is required once a clinic has been selected');
  }

  request.status = EMERGENCY_REQUEST_STATUS.CANCELLED;
  request.cancelledAt = new Date();
  request.cancellationReason = cancellationReason;
  await request.save();

  await emailEmergencyStatus({
    recipientUserId: ownerId,
    request,
    statusLabel: 'cancelled',
    statusMessage: cancellationReason
      ? `Your emergency request has been cancelled: ${cancellationReason}`
      : 'Your emergency request has been cancelled.',
  });

  if (request.selectedClinic) {
    publishToClinic(request.selectedClinic, SOCKET_EVENTS.EMERGENCY_CANCELLED, {
      emergencyRequestId: request.emergencyRequestId,
      status: request.status,
      updatedAt: request.updatedAt,
    });
  }

  publishToAdmin(SOCKET_EVENTS.EMERGENCY_CANCELLED, buildAdminEmergencySummary(request));

  return request;
};

const findRequestForClinicOrThrow = async (clinicMongoId, emergencyRequestId) => {
  const request = await findRequestOrThrow(emergencyRequestId);

  if (!request.selectedClinic || String(request.selectedClinic) !== String(clinicMongoId)) {
    throw ApiError.notFound('Emergency request not found for this clinic');
  }

  return request;
};

export const listEmergencyRequestsForClinic = async (clinic) => {
  return EmergencyRequest.find({ selectedClinic: clinic._id }).sort({ createdAt: -1 });
};

export const getEmergencyRequestForClinic = async (clinic, emergencyRequestId) => {
  return findRequestForClinicOrThrow(clinic._id, emergencyRequestId);
};

const applyClinicSideTransition = async (clinic, emergencyRequestId, veterinarianUserId, nextStatus, extraFields = {}) => {
  const session = await mongoose.startSession();
  let request;

  try {
    await session.withTransaction(async () => {
      const found = await EmergencyRequest.findOne({ emergencyRequestId }).session(session);

      if (!found || !found.selectedClinic || String(found.selectedClinic) !== String(clinic._id)) {
        throw ApiError.notFound('Emergency request not found for this clinic');
      }

      assertTransition(found.status, nextStatus);

      found.status = nextStatus;
      Object.assign(found, extraFields);

      if (nextStatus === EMERGENCY_REQUEST_STATUS.ACCEPTED) {
        found.acceptedAt = new Date();
        found.acceptedBy = veterinarianUserId;
      }

      if (nextStatus === EMERGENCY_REQUEST_STATUS.COMPLETED) {
        found.completedAt = new Date();
      }

      await found.save({ session });
      request = found;
    });
  } finally {
    await session.endSession();
  }

  await notifyEmergencyEvent({
    recipient: request.owner,
    type: 'emergency_status_updated',
    title: 'Emergency request updated',
    message: `Your emergency request status changed to "${nextStatus}".`,
    relatedPet: request.pet,
    emergencyRequestId: request.emergencyRequestId,
  });
  await emailEmergencyStatus({
    recipientUserId: request.owner,
    request,
    statusLabel: nextStatus,
    statusMessage: `Your emergency request status changed to "${nextStatus}".`,
  });

  publishToClinic(request.selectedClinic, SOCKET_EVENTS.EMERGENCY_UPDATED, {
    emergencyRequestId: request.emergencyRequestId,
    status: request.status,
    updatedAt: request.updatedAt,
  });

  publishToAdmin(SOCKET_EVENTS.EMERGENCY_UPDATED, buildAdminEmergencySummary(request));

  return request;
};

export const acceptEmergencyRequest = (clinic, emergencyRequestId, veterinarianUserId) =>
  applyClinicSideTransition(clinic, emergencyRequestId, veterinarianUserId, EMERGENCY_REQUEST_STATUS.ACCEPTED);

export const rejectEmergencyRequest = (clinic, emergencyRequestId) =>
  applyClinicSideTransition(clinic, emergencyRequestId, null, EMERGENCY_REQUEST_STATUS.REJECTED);

export const markEnRoute = (clinic, emergencyRequestId) =>
  applyClinicSideTransition(clinic, emergencyRequestId, null, EMERGENCY_REQUEST_STATUS.EN_ROUTE);

export const markArrived = (clinic, emergencyRequestId) =>
  applyClinicSideTransition(clinic, emergencyRequestId, null, EMERGENCY_REQUEST_STATUS.ARRIVED);

export const completeEmergencyRequest = (clinic, emergencyRequestId) =>
  applyClinicSideTransition(clinic, emergencyRequestId, null, EMERGENCY_REQUEST_STATUS.COMPLETED);
