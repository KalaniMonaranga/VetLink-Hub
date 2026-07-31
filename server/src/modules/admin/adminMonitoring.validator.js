import { ApiError } from '../../core/ApiError.js';
import { APPOINTMENT_STATUS_VALUES } from '../../shared/constants/appointmentStatuses.js';
import {
  EMERGENCY_REQUEST_STATUS_VALUES,
  OWNER_REPORTED_URGENCY_VALUES,
} from '../../shared/constants/emergencyRequestStatuses.js';
import {
  CLINIC_VERIFICATION_STATUS_VALUES,
  CLINIC_OPERATIONAL_STATUS_VALUES,
} from '../../shared/constants/clinicStatuses.js';
import { SERVICE_BOOKING_STATUS_VALUES } from '../../shared/constants/serviceBookingStatuses.js';
import { ADOPTION_APPLICATION_STATUS_VALUES } from '../../shared/constants/adoptionStatuses.js';

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 25;
const APPOINTMENT_ID_REGEX = /^APT-\d{6}$/;
const EMERGENCY_ID_REGEX = /^EMR-\d{6}$/;
const CLINIC_ID_REGEX = /^CLI-\d{6}$/;
const SERVICE_BOOKING_ID_REGEX = /^SBK-\d{6}$/;
const ADOPTION_APPLICATION_ID_REGEX = /^ADA-\d{6}$/;

const isValidObjectIdLike = (value) => /^[a-fA-F0-9]{24}$/.test(value);

const parsePagination = (query, errors) => {
  const parsedPage = query.page !== undefined ? Number(query.page) : 1;
  const parsedLimit = query.limit !== undefined ? Number(query.limit) : DEFAULT_LIMIT;

  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    errors.push('page must be a positive integer');
  }

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_LIMIT) {
    errors.push(`limit must be an integer between 1 and ${MAX_LIMIT}`);
  }

  return { page: parsedPage, limit: parsedLimit };
};

const parseDateRange = (query, errors) => {
  if (query.startDate !== undefined && Number.isNaN(new Date(query.startDate).getTime())) {
    errors.push('startDate must be a valid date');
  }
  if (query.endDate !== undefined && Number.isNaN(new Date(query.endDate).getTime())) {
    errors.push('endDate must be a valid date');
  }
};

export const validateAdminAppointmentQuery = (req, res, next) => {
  const { status, clinicId, veterinarianId, search } = req.query;
  const errors = [];
  const { page, limit } = parsePagination(req.query, errors);
  parseDateRange(req.query, errors);

  if (status !== undefined && !APPOINTMENT_STATUS_VALUES.includes(status)) {
    errors.push(`status must be one of: ${APPOINTMENT_STATUS_VALUES.join(', ')}`);
  }

  if (search !== undefined && String(search).length > 200) {
    errors.push('search must be 200 characters or fewer');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Appointment query validation failed', errors));
  }

  req.parsedQuery = {
    page,
    limit,
    status,
    clinicId,
    veterinarianId,
    startDate: req.query.startDate,
    endDate: req.query.endDate,
    search: search ? String(search).trim() : undefined,
  };

  next();
};

export const validateAppointmentIdParam = (req, res, next) => {
  const { appointmentId } = req.params;
  if (!appointmentId || !APPOINTMENT_ID_REGEX.test(appointmentId)) {
    return next(ApiError.badRequest('A valid appointmentId is required (format: APT-000000)'));
  }
  next();
};

export const validateAdminEmergencyQuery = (req, res, next) => {
  const { status, triageRiskLevel, clinicId, search } = req.query;
  const errors = [];
  const { page, limit } = parsePagination(req.query, errors);
  parseDateRange(req.query, errors);

  if (status !== undefined && !EMERGENCY_REQUEST_STATUS_VALUES.includes(status)) {
    errors.push(`status must be one of: ${EMERGENCY_REQUEST_STATUS_VALUES.join(', ')}`);
  }

  if (triageRiskLevel !== undefined && !OWNER_REPORTED_URGENCY_VALUES.includes(triageRiskLevel)) {
    errors.push(`triageRiskLevel must be one of: ${OWNER_REPORTED_URGENCY_VALUES.join(', ')}`);
  }

  if (search !== undefined && String(search).length > 200) {
    errors.push('search must be 200 characters or fewer');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Emergency request query validation failed', errors));
  }

  req.parsedQuery = {
    page,
    limit,
    status,
    triageRiskLevel,
    clinicId,
    startDate: req.query.startDate,
    endDate: req.query.endDate,
    search: search ? String(search).trim() : undefined,
  };

  next();
};

export const validateEmergencyIdParam = (req, res, next) => {
  const { emergencyRequestId } = req.params;
  if (!emergencyRequestId || !EMERGENCY_ID_REGEX.test(emergencyRequestId)) {
    return next(ApiError.badRequest('A valid emergencyRequestId is required (format: EMR-000000)'));
  }
  next();
};

export const validateAdminClinicQuery = (req, res, next) => {
  const { verificationStatus, operationalStatus, search } = req.query;
  const errors = [];
  const { page, limit } = parsePagination(req.query, errors);

  if (verificationStatus !== undefined && !CLINIC_VERIFICATION_STATUS_VALUES.includes(verificationStatus)) {
    errors.push(`verificationStatus must be one of: ${CLINIC_VERIFICATION_STATUS_VALUES.join(', ')}`);
  }

  if (operationalStatus !== undefined && !CLINIC_OPERATIONAL_STATUS_VALUES.includes(operationalStatus)) {
    errors.push(`operationalStatus must be one of: ${CLINIC_OPERATIONAL_STATUS_VALUES.join(', ')}`);
  }

  if (search !== undefined && String(search).length > 200) {
    errors.push('search must be 200 characters or fewer');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Clinic query validation failed', errors));
  }

  req.parsedQuery = {
    page,
    limit,
    verificationStatus,
    operationalStatus,
    search: search ? String(search).trim() : undefined,
  };

  next();
};

export const validateClinicIdParam = (req, res, next) => {
  const { clinicId } = req.params;
  if (!clinicId || !CLINIC_ID_REGEX.test(clinicId)) {
    return next(ApiError.badRequest('A valid clinicId is required (format: CLI-000000)'));
  }
  next();
};

export const validateAdminServiceBookingQuery = (req, res, next) => {
  const { status, search } = req.query;
  const errors = [];
  const { page, limit } = parsePagination(req.query, errors);

  if (status !== undefined && !SERVICE_BOOKING_STATUS_VALUES.includes(status)) {
    errors.push(`status must be one of: ${SERVICE_BOOKING_STATUS_VALUES.join(', ')}`);
  }

  if (search !== undefined && String(search).length > 200) {
    errors.push('search must be 200 characters or fewer');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Service booking query validation failed', errors));
  }

  req.parsedQuery = {
    page,
    limit,
    status,
    search: search ? String(search).trim() : undefined,
  };

  next();
};

export const validateServiceBookingIdParam = (req, res, next) => {
  const { serviceBookingId } = req.params;
  if (!serviceBookingId || !SERVICE_BOOKING_ID_REGEX.test(serviceBookingId)) {
    return next(ApiError.badRequest('A valid serviceBookingId is required (format: SBK-000000)'));
  }
  next();
};

export const validateAdminAdoptionApplicationQuery = (req, res, next) => {
  const { status, search } = req.query;
  const errors = [];
  const { page, limit } = parsePagination(req.query, errors);

  if (status !== undefined && !ADOPTION_APPLICATION_STATUS_VALUES.includes(status)) {
    errors.push(`status must be one of: ${ADOPTION_APPLICATION_STATUS_VALUES.join(', ')}`);
  }

  if (search !== undefined && String(search).length > 200) {
    errors.push('search must be 200 characters or fewer');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Adoption application query validation failed', errors));
  }

  req.parsedQuery = {
    page,
    limit,
    status,
    search: search ? String(search).trim() : undefined,
  };

  next();
};

export const validateAdoptionApplicationIdParam = (req, res, next) => {
  const { adoptionApplicationId } = req.params;
  if (!adoptionApplicationId || !ADOPTION_APPLICATION_ID_REGEX.test(adoptionApplicationId)) {
    return next(ApiError.badRequest('A valid adoptionApplicationId is required (format: ADA-000000)'));
  }
  next();
};

export { isValidObjectIdLike };
