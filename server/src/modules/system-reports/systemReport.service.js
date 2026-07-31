import { SystemReport } from './systemReport.model.js';
import { User } from '../users/user.model.js';
import { Veterinarian } from '../veterinarians/veterinarian.model.js';
import { Provider } from '../providers/provider.model.js';
import { Clinic } from '../clinics/clinic.model.js';
import { Pet } from '../pets/pet.model.js';
import { Appointment } from '../appointments/appointment.model.js';
import { EmergencyRequest } from '../emergency-requests/emergencyRequest.model.js';
import { MedicalRecord } from '../medical-records/medicalRecord.model.js';
import { MedicalRecordAmendment } from '../medical-records/medicalRecordAmendment.model.js';
import { Vaccination } from '../vaccinations/vaccination.model.js';
import { Prescription } from '../prescriptions/prescription.model.js';
import { ConflictAlert } from '../conflict-alerts/conflictAlert.model.js';
import { ServiceListing } from '../service-listings/serviceListing.model.js';
import { ServiceBooking } from '../service-bookings/serviceBooking.model.js';
import { AdoptionListing } from '../adoption-listings/adoptionListing.model.js';
import { AdoptionApplication } from '../adoption-applications/adoptionApplication.model.js';
import { Review } from '../reviews/review.model.js';
import { AuditLog } from '../audit-logs/auditLog.model.js';
import { ApiError } from '../../core/ApiError.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import { resolveDateRange, generateBucketSequence } from '../../shared/helpers/dateRangeHelper.js';
import { REPORT_STATUS } from '../../shared/constants/reportStatuses.js';
import { REVIEW_STATUS } from '../../shared/constants/reviewStatuses.js';

const countByField = async (Model, field, matchExtra = {}) => {
  const results = await Model.aggregate([
    { $match: matchExtra },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);
  return results.reduce((acc, row) => {
    acc[row._id ?? 'unknown'] = row.count;
    return acc;
  }, {});
};

const bucketedCounts = async (Model, start, end, interval, extraMatch = {}) => {
  const dateFormat = interval === 'month' ? '%Y-%m' : '%Y-%m-%d';
  const rows = await Model.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end }, ...extraMatch } },
    { $group: { _id: { $dateToString: { format: dateFormat, date: '$createdAt' } }, count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [row._id, row.count]));
};

const buildSystemOverviewRows = async () => {
  const [usersByRole, totalPets, totalClinics, appointmentsByStatus, emergenciesByStatus, bookingsByStatus, adoptionsByStatus, reviewStats] =
    await Promise.all([
      countByField(User, 'role'),
      Pet.countDocuments({ isActive: true }),
      Clinic.countDocuments({}),
      countByField(Appointment, 'status'),
      countByField(EmergencyRequest, 'status'),
      countByField(ServiceBooking, 'status'),
      countByField(AdoptionListing, 'status'),
      Review.aggregate([
        { $match: { status: REVIEW_STATUS.PUBLISHED, isActive: true } },
        { $group: { _id: null, averageRating: { $avg: '$rating' } } },
      ]),
    ]);

  return [
    {
      totalOwners: usersByRole.owner || 0,
      totalVeterinarians: usersByRole.veterinarian || 0,
      totalServiceProviders: usersByRole.service_provider || 0,
      totalAdmins: usersByRole.admin || 0,
      totalPets,
      totalClinics,
      appointmentsByStatus: JSON.stringify(appointmentsByStatus),
      emergencyRequestsByStatus: JSON.stringify(emergenciesByStatus),
      serviceBookingsByStatus: JSON.stringify(bookingsByStatus),
      adoptionListingsByStatus: JSON.stringify(adoptionsByStatus),
      publishedReviewAverage: reviewStats[0]?.averageRating ? Math.round(reviewStats[0].averageRating * 100) / 100 : 0,
    },
  ];
};

const buildUserGrowthRows = async (start, end, interval) => {
  const dateFormat = interval === 'month' ? '%Y-%m' : '%Y-%m-%d';
  const rows = await User.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { role: '$role', bucket: { $dateToString: { format: dateFormat, date: '$createdAt' } } },
        count: { $sum: 1 },
      },
    },
  ]);

  const buckets = generateBucketSequence(start, end, interval);
  const table = new Map(
    buckets.map((period) => [period, { period, ownerRegistrations: 0, veterinarianRegistrations: 0, providerRegistrations: 0, totalRegistrations: 0 }])
  );

  rows.forEach((row) => {
    const entry = table.get(row._id.bucket);
    if (!entry) return;
    if (row._id.role === 'owner') entry.ownerRegistrations += row.count;
    if (row._id.role === 'veterinarian') entry.veterinarianRegistrations += row.count;
    if (row._id.role === 'service_provider') entry.providerRegistrations += row.count;
    entry.totalRegistrations += row.count;
  });

  return [...table.values()];
};

const buildVerificationBacklogRows = async () => {
  const [veterinarians, providers, clinics] = await Promise.all([
    countByField(Veterinarian, 'verificationStatus'),
    countByField(Provider, 'verificationStatus'),
    countByField(Clinic, 'verificationStatus'),
  ]);

  const withDefaults = (entityType, counts) => ({
    entityType,
    pending: counts.pending || 0,
    approved: counts.approved || 0,
    rejected: counts.rejected || 0,
    suspended: counts.suspended || 0,
  });

  return [
    withDefaults('veterinarian', veterinarians),
    withDefaults('provider', providers),
    withDefaults('clinic', clinics),
  ];
};

const buildAppointmentPerformanceRows = async (start, end, interval) => {
  const buckets = generateBucketSequence(start, end, interval);
  const statuses = ['requested', 'confirmed', 'completed', 'cancelled', 'rejected', 'no_show'];

  const cancelledStatuses = ['cancelled_by_owner', 'cancelled_by_clinic'];

  const counts = {};
  for (const status of statuses) {
    const matchExtra = status === 'cancelled' ? { status: { $in: cancelledStatuses } } : { status };
    counts[status] = await bucketedCounts(Appointment, start, end, interval, matchExtra);
  }

  return buckets.map((period) => ({
    period,
    requested: counts.requested.get(period) || 0,
    confirmed: counts.confirmed.get(period) || 0,
    completed: counts.completed.get(period) || 0,
    cancelled: counts.cancelled.get(period) || 0,
    rejected: counts.rejected.get(period) || 0,
    noShow: counts.no_show.get(period) || 0,
  }));
};

const buildEmergencyPerformanceRows = async (start, end, interval) => {
  const buckets = generateBucketSequence(start, end, interval);
  const statusGroups = {
    created: {},
    matched: { status: { $in: ['matched', 'clinic_selected', 'accepted', 'en_route', 'arrived', 'completed'] } },
    selected: { status: { $in: ['clinic_selected', 'accepted', 'en_route', 'arrived', 'completed'] } },
    accepted: { status: { $in: ['accepted', 'en_route', 'arrived', 'completed'] } },
    completed: { status: 'completed' },
    cancelled: { status: 'cancelled' },
  };

  const counts = {};
  for (const [key, matchExtra] of Object.entries(statusGroups)) {
    counts[key] = await bucketedCounts(EmergencyRequest, start, end, interval, matchExtra);
  }

  return buckets.map((period) => ({
    period,
    created: counts.created.get(period) || 0,
    matched: counts.matched.get(period) || 0,
    selected: counts.selected.get(period) || 0,
    accepted: counts.accepted.get(period) || 0,
    completed: counts.completed.get(period) || 0,
    cancelled: counts.cancelled.get(period) || 0,
  }));
};

const buildMedicalActivityRows = async (start, end, interval) => {
  const buckets = generateBucketSequence(start, end, interval);

  const [signedRecords, amendments, vaccinations, signedPrescriptions, conflictAlerts] = await Promise.all([
    bucketedCounts(MedicalRecord, start, end, interval, { status: 'signed' }),
    bucketedCounts(MedicalRecordAmendment, start, end, interval),
    bucketedCounts(Vaccination, start, end, interval, { isActive: true }),
    bucketedCounts(Prescription, start, end, interval, { status: 'signed' }),
    bucketedCounts(ConflictAlert, start, end, interval),
  ]);

  return buckets.map((period) => ({
    period,
    signedMedicalRecords: signedRecords.get(period) || 0,
    medicalAmendments: amendments.get(period) || 0,
    vaccinations: vaccinations.get(period) || 0,
    signedPrescriptions: signedPrescriptions.get(period) || 0,
    conflictAlerts: conflictAlerts.get(period) || 0,
  }));
};

const buildMarketplacePerformanceRows = async (start, end, interval) => {
  const buckets = generateBucketSequence(start, end, interval);

  const [listings, bookings, accepted, completed, cancelled] = await Promise.all([
    bucketedCounts(ServiceListing, start, end, interval),
    bucketedCounts(ServiceBooking, start, end, interval),
    bucketedCounts(ServiceBooking, start, end, interval, { status: 'accepted' }),
    bucketedCounts(ServiceBooking, start, end, interval, { status: 'completed' }),
    bucketedCounts(ServiceBooking, start, end, interval, { status: { $in: ['cancelled_by_owner', 'cancelled_by_provider'] } }),
  ]);

  return buckets.map((period) => ({
    period,
    serviceListings: listings.get(period) || 0,
    serviceBookings: bookings.get(period) || 0,
    acceptedBookings: accepted.get(period) || 0,
    completedBookings: completed.get(period) || 0,
    cancelledBookings: cancelled.get(period) || 0,
  }));
};

const buildAdoptionPerformanceRows = async (start, end, interval) => {
  const buckets = generateBucketSequence(start, end, interval);

  const [listings, applications, approved, adopted] = await Promise.all([
    bucketedCounts(AdoptionListing, start, end, interval),
    bucketedCounts(AdoptionApplication, start, end, interval),
    bucketedCounts(AdoptionApplication, start, end, interval, { status: 'approved' }),
    bucketedCounts(AdoptionListing, start, end, interval, { status: 'adopted' }),
  ]);

  return buckets.map((period) => ({
    period,
    listingsCreated: listings.get(period) || 0,
    applicationsSubmitted: applications.get(period) || 0,
    applicationsApproved: approved.get(period) || 0,
    listingsAdopted: adopted.get(period) || 0,
  }));
};

const buildReviewSummaryRows = async () => {
  const rows = await Review.aggregate([
    { $match: { status: REVIEW_STATUS.PUBLISHED, isActive: true } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
  ]);

  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const byRating = new Map(rows.map((row) => [row._id, row.count]));

  return [5, 4, 3, 2, 1].map((rating) => {
    const count = byRating.get(rating) || 0;
    return {
      rating,
      count,
      percentage: total > 0 ? Math.round((count / total) * 10000) / 100 : 0,
    };
  });
};

const buildAuditSummaryRows = async (start, end) => {
  const rows = await AuditLog.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { action: '$action', entityType: '$entityType' },
        successCount: { $sum: { $cond: [{ $eq: ['$result', 'success'] }, 1, 0] } },
        failureCount: { $sum: { $cond: [{ $eq: ['$result', 'failure'] }, 1, 0] } },
      },
    },
    { $sort: { '_id.action': 1, '_id.entityType': 1 } },
  ]);

  return rows.map((row) => ({
    action: row._id.action,
    entityType: row._id.entityType,
    successCount: row.successCount,
    failureCount: row.failureCount,
  }));
};

const REPORT_BUILDERS = {
  system_overview: async () => buildSystemOverviewRows(),
  user_growth: async ({ start, end, interval }) => buildUserGrowthRows(start, end, interval),
  verification_backlog: async () => buildVerificationBacklogRows(),
  appointment_performance: async ({ start, end, interval }) => buildAppointmentPerformanceRows(start, end, interval),
  emergency_performance: async ({ start, end, interval }) => buildEmergencyPerformanceRows(start, end, interval),
  medical_activity: async ({ start, end, interval }) => buildMedicalActivityRows(start, end, interval),
  marketplace_performance: async ({ start, end, interval }) => buildMarketplacePerformanceRows(start, end, interval),
  adoption_performance: async ({ start, end, interval }) => buildAdoptionPerformanceRows(start, end, interval),
  review_summary: async () => buildReviewSummaryRows(),
  audit_summary: async ({ start, end }) => buildAuditSummaryRows(start, end),
};

export const generateReport = async (adminUser, requestContext, { reportType, format, startDate, endDate, interval, filters }) => {
  const { start, end } = resolveDateRange(startDate, endDate);

  const report = await SystemReport.create({
    reportType,
    requestedBy: adminUser.id,
    requestedBySnapshot: {
      userId: adminUser.userId,
      firstName: adminUser.firstName,
      lastName: adminUser.lastName,
      email: adminUser.email,
    },
    parameters: { startDate: start, endDate: end, interval, filters },
    format,
    status: REPORT_STATUS.GENERATING,
  });

  try {
    const builder = REPORT_BUILDERS[reportType];
    if (!builder) {
      throw ApiError.badRequest(`Unsupported reportType: ${reportType}`);
    }

    const rows = await builder({ start, end, interval });

    report.status = REPORT_STATUS.COMPLETED;
    report.summary = { rows };
    report.rowCount = rows.length;
    report.generatedAt = new Date();
    await report.save();

    await writeAuditLog({
      actor: adminUser.id,
      action: 'generate_report',
      entityType: 'report',
      entityId: report.reportId,
      entityMongoId: report._id,
      description: `Generated ${reportType} report`,
      requestContext,
      result: 'success',
      metadata: { reportType, format, rowCount: rows.length },
    });

    return report;
  } catch (error) {
    report.status = REPORT_STATUS.FAILED;
    report.failureReason = error.message?.slice(0, 500) || 'Unknown error';
    await report.save();

    await writeAuditLog({
      actor: adminUser.id,
      action: 'generate_report',
      entityType: 'report',
      entityId: report.reportId,
      entityMongoId: report._id,
      description: `Failed to generate ${reportType} report`,
      requestContext,
      result: 'failure',
      failureReason: report.failureReason,
    });

    throw error;
  }
};

export const listReports = async (query) => {
  const filter = {};
  if (query.reportType) filter.reportType = query.reportType;
  if (query.format) filter.format = query.format;
  if (query.status) filter.status = query.status;
  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) filter.createdAt.$gte = new Date(query.startDate);
    if (query.endDate) filter.createdAt.$lte = new Date(query.endDate);
  }

  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    SystemReport.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).select('-summary'),
    SystemReport.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / query.limit) || 0,
    },
  };
};

export const getReportById = async (reportId) => {
  const report = await SystemReport.findOne({ reportId });

  if (!report) {
    throw ApiError.notFound('Report not found');
  }

  return report;
};

export const getReportForExport = async (adminUser, requestContext, reportId) => {
  const report = await getReportById(reportId);

  await writeAuditLog({
    actor: adminUser.id,
    action: 'export_report',
    entityType: 'report',
    entityId: report.reportId,
    entityMongoId: report._id,
    description: `Exported report ${report.reportId}`,
    requestContext,
    result: 'success',
    metadata: { format: report.format },
  });

  return report;
};
