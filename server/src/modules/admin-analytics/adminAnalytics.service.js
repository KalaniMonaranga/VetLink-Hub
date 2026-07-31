import { User } from '../users/user.model.js';
import { Veterinarian } from '../veterinarians/veterinarian.model.js';
import { Provider } from '../providers/provider.model.js';
import { Pet } from '../pets/pet.model.js';
import { Clinic } from '../clinics/clinic.model.js';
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
import { resolveDateRange, generateBucketSequence, bucketKeyForInterval } from '../../shared/helpers/dateRangeHelper.js';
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

export const getDashboardSummary = async () => {
  const [
    totalUsers,
    activeUsers,
    usersByRole,
    pendingVeterinarians,
    pendingProviders,
    totalPets,
    totalClinics,
    pendingClinics,
    appointmentStatusCounts,
    totalEmergencyRequests,
    activeEmergencyRequests,
    totalMedicalRecords,
    totalVaccinations,
    totalPrescriptions,
    publishedServiceListings,
    totalServiceBookings,
    completedServiceBookings,
    publishedAdoptionListings,
    totalAdoptionApplications,
    reviewStats,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ accountStatus: 'active' }),
    countByField(User, 'role'),
    Veterinarian.countDocuments({ verificationStatus: 'pending' }),
    Provider.countDocuments({ verificationStatus: 'pending' }),
    Pet.countDocuments({ isActive: true }),
    Clinic.countDocuments({}),
    Clinic.countDocuments({ verificationStatus: 'pending' }),
    countByField(Appointment, 'status'),
    EmergencyRequest.countDocuments({}),
    EmergencyRequest.countDocuments({ status: { $in: ['pending', 'matching', 'matched', 'clinic_selected', 'accepted', 'en_route'] } }),
    MedicalRecord.countDocuments({ isDeleted: false }),
    Vaccination.countDocuments({ isActive: true }),
    Prescription.countDocuments({ isDeleted: false }),
    ServiceListing.countDocuments({ status: 'published', isActive: true }),
    ServiceBooking.countDocuments({}),
    ServiceBooking.countDocuments({ status: 'completed' }),
    AdoptionListing.countDocuments({ status: 'published', isActive: true }),
    AdoptionApplication.countDocuments({}),
    Review.aggregate([
      { $match: { status: REVIEW_STATUS.PUBLISHED, isActive: true } },
      { $group: { _id: null, count: { $sum: 1 }, averageRating: { $avg: '$rating' } } },
    ]),
  ]);

  const reviewSummary = reviewStats[0] || { count: 0, averageRating: 0 };

  return {
    users: {
      total: totalUsers,
      active: activeUsers,
      owners: usersByRole.owner || 0,
      veterinarians: usersByRole.veterinarian || 0,
      serviceProviders: usersByRole.service_provider || 0,
    },
    pets: { total: totalPets },
    clinics: { total: totalClinics, pendingVerification: pendingClinics },
    verifications: {
      pendingVeterinarians,
      pendingProviders,
      pendingClinics,
    },
    appointments: {
      total: Object.values(appointmentStatusCounts).reduce((a, b) => a + b, 0),
      byStatus: appointmentStatusCounts,
      confirmed: appointmentStatusCounts.confirmed || 0,
      completed: appointmentStatusCounts.completed || 0,
    },
    emergencyRequests: {
      total: totalEmergencyRequests,
      active: activeEmergencyRequests,
    },
    medicalRecords: { total: totalMedicalRecords },
    vaccinations: { total: totalVaccinations },
    prescriptions: { total: totalPrescriptions },
    serviceListings: { published: publishedServiceListings },
    serviceBookings: { total: totalServiceBookings, completed: completedServiceBookings },
    adoptionListings: { published: publishedAdoptionListings },
    adoptionApplications: { total: totalAdoptionApplications },
    reviews: {
      total: reviewSummary.count || 0,
      averageRating: reviewSummary.averageRating ? Math.round(reviewSummary.averageRating * 100) / 100 : 0,
    },
  };
};

export const getUserGrowth = async ({ startDate, endDate, interval }) => {
  const { start, end } = resolveDateRange(startDate, endDate);

  const results = await User.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: {
          role: '$role',
          bucket: {
            $dateToString: {
              format: interval === 'month' ? '%Y-%m' : '%Y-%m-%d',
              date: '$createdAt',
            },
          },
        },
        count: { $sum: 1 },
      },
    },
  ]);

  const buckets = generateBucketSequence(start, end, interval);
  const series = buckets.map((bucket) => ({
    period: bucket,
    owner: 0,
    veterinarian: 0,
    service_provider: 0,
    admin: 0,
    total: 0,
  }));

  const bucketIndex = new Map(series.map((row, index) => [row.period, index]));

  results.forEach((row) => {
    const bucketKey = interval === 'week' ? bucketKeyForInterval(new Date(row._id.bucket), 'week') : row._id.bucket;
    const index = bucketIndex.get(bucketKey);
    if (index === undefined) return;
    series[index][row._id.role] = (series[index][row._id.role] || 0) + row.count;
    series[index].total += row.count;
  });

  return series;
};

export const getAppointmentAnalytics = async ({ startDate, endDate }) => {
  const { start, end } = resolveDateRange(startDate, endDate);
  const match = { createdAt: { $gte: start, $lte: end } };

  const [byStatus, byService, byClinic, timingStats] = await Promise.all([
    countByField(Appointment, 'status', match),
    countByField(Appointment, 'service', match),
    Appointment.aggregate([
      { $match: match },
      { $group: { _id: '$clinic', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 },
    ]),
    Appointment.aggregate([
      { $match: { ...match, confirmedAt: { $ne: null } } },
      {
        $project: {
          minutesToConfirm: { $divide: [{ $subtract: ['$confirmedAt', '$requestedAt'] }, 60000] },
        },
      },
      { $group: { _id: null, averageMinutesToConfirm: { $avg: '$minutesToConfirm' } } },
    ]),
  ]);

  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  const completed = byStatus.completed || 0;
  const cancelled = (byStatus.cancelled_by_owner || 0) + (byStatus.cancelled_by_clinic || 0);
  const noShow = byStatus.no_show || 0;

  return {
    byStatus,
    byService,
    byClinic: byClinic.map((row) => ({ clinicId: row._id, count: row.count })),
    completionRate: total > 0 ? Math.round((completed / total) * 10000) / 100 : 0,
    cancellationRate: total > 0 ? Math.round((cancelled / total) * 10000) / 100 : 0,
    noShowRate: total > 0 ? Math.round((noShow / total) * 10000) / 100 : 0,
    averageMinutesToConfirmation: timingStats[0]?.averageMinutesToConfirm
      ? Math.round(timingStats[0].averageMinutesToConfirm * 100) / 100
      : 0,
  };
};

export const getEmergencyAnalytics = async ({ startDate, endDate }) => {
  const { start, end } = resolveDateRange(startDate, endDate);
  const match = { createdAt: { $gte: start, $lte: end } };

  const [byStatus, byUrgency, matchCountStats, selectionTiming, acceptanceTiming, completionTiming, byDistrict] = await Promise.all([
    countByField(EmergencyRequest, 'status', match),
    countByField(EmergencyRequest, 'ownerReportedUrgency', match),
    EmergencyRequest.aggregate([
      { $match: match },
      { $project: { matchCount: { $size: { $ifNull: ['$matchedClinics', []] } } } },
      { $group: { _id: null, averageMatches: { $avg: '$matchCount' } } },
    ]),
    EmergencyRequest.aggregate([
      { $match: { ...match, selectedAt: { $ne: null } } },
      { $project: { minutes: { $divide: [{ $subtract: ['$selectedAt', '$createdAt'] }, 60000] } } },
      { $group: { _id: null, averageMinutes: { $avg: '$minutes' } } },
    ]),
    EmergencyRequest.aggregate([
      { $match: { ...match, acceptedAt: { $ne: null }, selectedAt: { $ne: null } } },
      { $project: { minutes: { $divide: [{ $subtract: ['$acceptedAt', '$selectedAt'] }, 60000] } } },
      { $group: { _id: null, averageMinutes: { $avg: '$minutes' } } },
    ]),
    EmergencyRequest.aggregate([
      { $match: { ...match, completedAt: { $ne: null }, acceptedAt: { $ne: null } } },
      { $project: { minutes: { $divide: [{ $subtract: ['$completedAt', '$acceptedAt'] }, 60000] } } },
      { $group: { _id: null, averageMinutes: { $avg: '$minutes' } } },
    ]),
    EmergencyRequest.aggregate([
      { $match: { ...match, addressText: { $nin: [null, ''] } } },
      { $group: { _id: '$addressText', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
  ]);

  return {
    byStatus,
    byOwnerReportedUrgency: byUrgency,
    averageMatchedClinicCount: matchCountStats[0]?.averageMatches
      ? Math.round(matchCountStats[0].averageMatches * 100) / 100
      : 0,
    averageMinutesToClinicSelection: selectionTiming[0]?.averageMinutes
      ? Math.round(selectionTiming[0].averageMinutes * 100) / 100
      : 0,
    averageMinutesToClinicAcceptance: acceptanceTiming[0]?.averageMinutes
      ? Math.round(acceptanceTiming[0].averageMinutes * 100) / 100
      : 0,
    averageMinutesAcceptanceToCompletion: completionTiming[0]?.averageMinutes
      ? Math.round(completionTiming[0].averageMinutes * 100) / 100
      : 0,
    busiestAreas: byDistrict.map((row) => ({ area: row._id, count: row.count })),
    urgencyDisclaimer: 'Owner-reported urgency reflects the reporting owner\'s own description and is not a medical diagnosis.',
  };
};

export const getMedicalAnalytics = async ({ startDate, endDate }) => {
  const { start, end } = resolveDateRange(startDate, endDate);
  const match = { createdAt: { $gte: start, $lte: end } };

  const [signedRecords, draftRecords, amendments, vaccinations, signedPrescriptions, cancelledPrescriptions, conflictAlertsBySeverity] =
    await Promise.all([
      MedicalRecord.countDocuments({ ...match, status: 'signed', isDeleted: false }),
      MedicalRecord.countDocuments({ ...match, status: 'draft', isDeleted: false }),
      MedicalRecordAmendment.countDocuments(match),
      Vaccination.countDocuments({ ...match, isActive: true }),
      Prescription.countDocuments({ ...match, status: 'signed', isDeleted: false }),
      Prescription.countDocuments({ ...match, status: 'cancelled' }),
      countByField(ConflictAlert, 'severity', match),
    ]);

  return {
    signedMedicalRecords: signedRecords,
    draftMedicalRecords: draftRecords,
    medicalAmendments: amendments,
    vaccinationRecords: vaccinations,
    signedPrescriptions,
    cancelledPrescriptions,
    conflictAlertsBySeverity,
  };
};

export const getMarketplaceAnalytics = async () => {
  const [
    listingsByCategory,
    bookingsByStatus,
    completedByProvider,
    adoptionListingsByStatus,
    applicationsByStatus,
    reviewStats,
    mostReviewedProviders,
    mostBookedCategories,
  ] = await Promise.all([
    countByField(ServiceListing, 'category', { status: 'published', isActive: true }),
    countByField(ServiceBooking, 'status'),
    ServiceBooking.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: '$providerProfile', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    countByField(AdoptionListing, 'status'),
    countByField(AdoptionApplication, 'status'),
    Review.aggregate([
      { $match: { status: REVIEW_STATUS.PUBLISHED, isActive: true } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          averageRating: { $avg: '$rating' },
          rating5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
          rating4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
          rating3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
          rating2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
          rating1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
        },
      },
    ]),
    Review.aggregate([
      { $match: { status: REVIEW_STATUS.PUBLISHED, isActive: true } },
      { $group: { _id: '$providerProfile', reviewCount: { $sum: 1 } } },
      { $sort: { reviewCount: -1 } },
      { $limit: 10 },
    ]),
    ServiceBooking.aggregate([
      { $group: { _id: '$serviceSnapshot.category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
  ]);

  const summary = reviewStats[0] || {};

  return {
    serviceListingsByCategory: listingsByCategory,
    bookingsByStatus,
    completedBookingsByProvider: completedByProvider.map((row) => ({ providerProfileId: row._id, count: row.count })),
    adoptionListingsByStatus,
    applicationsByStatus,
    reviews: {
      count: summary.count || 0,
      averageRating: summary.averageRating ? Math.round(summary.averageRating * 100) / 100 : 0,
      ratingBreakdown: {
        5: summary.rating5 || 0,
        4: summary.rating4 || 0,
        3: summary.rating3 || 0,
        2: summary.rating2 || 0,
        1: summary.rating1 || 0,
      },
    },
    mostReviewedProviders: mostReviewedProviders.map((row) => ({ providerProfileId: row._id, reviewCount: row.reviewCount })),
    mostBookedServiceCategories: mostBookedCategories.map((row) => ({ category: row._id, count: row.count })),
  };
};

export const getVerificationAnalytics = async () => {
  const [veterinarians, providers, clinics] = await Promise.all([
    countByField(Veterinarian, 'verificationStatus'),
    countByField(Provider, 'verificationStatus'),
    countByField(Clinic, 'verificationStatus'),
  ]);

  const withDefaults = (counts) => ({
    pending: counts.pending || 0,
    approved: counts.approved || 0,
    rejected: counts.rejected || 0,
    suspended: counts.suspended || 0,
  });

  return {
    veterinarians: withDefaults(veterinarians),
    providers: withDefaults(providers),
    clinics: withDefaults(clinics),
  };
};

export const getRecentActivity = async (limit) => {
  return AuditLog.find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('auditLogId action entityType entityId actorSnapshot result description createdAt');
};

export const getTrends = async ({ startDate, endDate, interval }) => {
  const { start, end } = resolveDateRange(startDate, endDate);
  const match = { createdAt: { $gte: start, $lte: end } };
  const dateFormat = interval === 'month' ? '%Y-%m' : '%Y-%m-%d';

  const buildSeries = (Model, extraMatch = {}) =>
    Model.aggregate([
      { $match: { ...match, ...extraMatch } },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]);

  const [newUsers, newPets, appointmentsCreated, emergencyRequestsCreated, medicalRecordsSigned, serviceBookingsCreated, adoptionApplicationsCreated] =
    await Promise.all([
      buildSeries(User),
      buildSeries(Pet),
      buildSeries(Appointment),
      buildSeries(EmergencyRequest),
      buildSeries(MedicalRecord, { status: 'signed' }),
      buildSeries(ServiceBooking),
      buildSeries(AdoptionApplication),
    ]);

  const buckets = generateBucketSequence(start, end, interval);

  const toMap = (rows) => new Map(rows.map((row) => [row._id, row.count]));

  const maps = {
    newUsers: toMap(newUsers),
    newPets: toMap(newPets),
    appointmentsCreated: toMap(appointmentsCreated),
    emergencyRequestsCreated: toMap(emergencyRequestsCreated),
    medicalRecordsSigned: toMap(medicalRecordsSigned),
    serviceBookingsCreated: toMap(serviceBookingsCreated),
    adoptionApplicationsCreated: toMap(adoptionApplicationsCreated),
  };

  return buckets.map((period) => ({
    period,
    newUsers: maps.newUsers.get(period) || 0,
    newPets: maps.newPets.get(period) || 0,
    appointmentsCreated: maps.appointmentsCreated.get(period) || 0,
    emergencyRequestsCreated: maps.emergencyRequestsCreated.get(period) || 0,
    medicalRecordsSigned: maps.medicalRecordsSigned.get(period) || 0,
    serviceBookingsCreated: maps.serviceBookingsCreated.get(period) || 0,
    adoptionApplicationsCreated: maps.adoptionApplicationsCreated.get(period) || 0,
  }));
};
