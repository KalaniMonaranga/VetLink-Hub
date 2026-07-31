import { Appointment } from '../appointments/appointment.model.js';
import { EmergencyRequest } from '../emergency-requests/emergencyRequest.model.js';
import { Clinic } from '../clinics/clinic.model.js';
import { ServiceBooking } from '../service-bookings/serviceBooking.model.js';
import { AdoptionApplication } from '../adoption-applications/adoptionApplication.model.js';
import { ApiError } from '../../core/ApiError.js';

const buildPagination = (page, limit, totalItems) => ({
  page,
  limit,
  totalItems,
  totalPages: Math.ceil(totalItems / limit) || 0,
});

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listAppointmentsForAdmin = async (query) => {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.clinicId) {
    const clinic = await Clinic.findOne({ clinicId: query.clinicId });
    filter.clinic = clinic ? clinic._id : null;
  }
  if (query.veterinarianId && /^[a-fA-F0-9]{24}$/.test(query.veterinarianId)) {
    filter.veterinarian = query.veterinarianId;
  }
  if (query.startDate || query.endDate) {
    filter.scheduledStart = {};
    if (query.startDate) filter.scheduledStart.$gte = new Date(query.startDate);
    if (query.endDate) filter.scheduledStart.$lte = new Date(query.endDate);
  }
  if (query.search) {
    filter.appointmentId = { $regex: escapeRegex(query.search), $options: 'i' };
  }

  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    Appointment.find(filter).sort({ scheduledStart: -1 }).skip(skip).limit(query.limit),
    Appointment.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination(query.page, query.limit, totalItems) };
};

export const getAppointmentForAdmin = async (appointmentId) => {
  const appointment = await Appointment.findOne({ appointmentId });
  if (!appointment) {
    throw ApiError.notFound('Appointment not found');
  }
  return appointment;
};

export const listEmergenciesForAdmin = async (query) => {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.triageRiskLevel) filter.triageRiskLevel = query.triageRiskLevel;
  if (query.clinicId) {
    const clinic = await Clinic.findOne({ clinicId: query.clinicId });
    filter.selectedClinic = clinic ? clinic._id : null;
  }
  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) filter.createdAt.$gte = new Date(query.startDate);
    if (query.endDate) filter.createdAt.$lte = new Date(query.endDate);
  }
  if (query.search) {
    filter.emergencyRequestId = { $regex: escapeRegex(query.search), $options: 'i' };
  }

  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    EmergencyRequest.find(filter)
      .select('-description -symptoms')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit),
    EmergencyRequest.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination(query.page, query.limit, totalItems) };
};

export const getEmergencyForAdmin = async (emergencyRequestId) => {
  const request = await EmergencyRequest.findOne({ emergencyRequestId });
  if (!request) {
    throw ApiError.notFound('Emergency request not found');
  }
  return request;
};

export const listClinicsForAdmin = async (query) => {
  const filter = {};

  if (query.verificationStatus) filter.verificationStatus = query.verificationStatus;
  if (query.operationalStatus) filter.operationalStatus = query.operationalStatus;
  if (query.search) {
    const escaped = escapeRegex(query.search);
    filter.$or = [
      { clinicId: { $regex: escaped, $options: 'i' } },
      { name: { $regex: escaped, $options: 'i' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    Clinic.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    Clinic.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination(query.page, query.limit, totalItems) };
};

export const getClinicForAdmin = async (clinicId) => {
  const clinic = await Clinic.findOne({ clinicId });
  if (!clinic) {
    throw ApiError.notFound('Clinic not found');
  }
  return clinic;
};

export const listServiceBookingsForAdmin = async (query) => {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.search) {
    filter.serviceBookingId = { $regex: escapeRegex(query.search), $options: 'i' };
  }

  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    ServiceBooking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    ServiceBooking.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination(query.page, query.limit, totalItems) };
};

export const getServiceBookingForAdmin = async (serviceBookingId) => {
  const booking = await ServiceBooking.findOne({ serviceBookingId });
  if (!booking) {
    throw ApiError.notFound('Service booking not found');
  }
  return booking;
};

// Excludes free-text applicant answers/contact fields from the list view —
// admin monitoring only needs to see the applicant's name and status here,
// per "minimal applicant info exposure" for adoption moderation.
export const listAdoptionApplicationsForAdmin = async (query) => {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.search) {
    filter.adoptionApplicationId = { $regex: escapeRegex(query.search), $options: 'i' };
  }

  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    AdoptionApplication.find(filter)
      .select('-answers -applicantSnapshot.email -applicantSnapshot.phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit),
    AdoptionApplication.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination(query.page, query.limit, totalItems) };
};

export const getAdoptionApplicationForAdmin = async (adoptionApplicationId) => {
  const application = await AdoptionApplication.findOne({ adoptionApplicationId }).select(
    '-applicantSnapshot.email -applicantSnapshot.phone'
  );
  if (!application) {
    throw ApiError.notFound('Adoption application not found');
  }
  return application;
};
