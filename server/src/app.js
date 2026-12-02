import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';

import { corsOptions } from './config/cors.js';
import { apiRateLimiter } from './middleware/rateLimitMiddleware.js';
import { notFoundMiddleware } from './middleware/notFoundMiddleware.js';
import { errorMiddleware } from './middleware/errorMiddleware.js';
import { requestIdMiddleware } from './middleware/requestIdMiddleware.js';
import { requestLoggerMiddleware } from './middleware/requestLoggerMiddleware.js';
import { sanitizeRequestMiddleware } from './middleware/sanitizeRequestMiddleware.js';
import { ApiResponse } from './core/ApiResponse.js';
import { ApiError } from './core/ApiError.js';
import { asyncHandler } from './core/asyncHandler.js';
import authRoutes from './modules/auth/auth.routes.js';
import ownerRoutes from './modules/owners/owner.routes.js';
import petRoutes from './modules/pets/pet.routes.js';
import petPhotoRoutes from './modules/pets/petPhoto.routes.js';
import veterinarianRoutes from './modules/veterinarians/veterinarian.routes.js';
import veterinarianDocumentRoutes from './modules/veterinarians/veterinarianDocument.routes.js';
import providerRoutes from './modules/providers/provider.routes.js';
import providerDocumentRoutes from './modules/providers/providerDocument.routes.js';
import adminVerificationRoutes from './modules/admin/adminVerification.routes.js';
import adminUserRoutes from './modules/admin/adminUser.routes.js';
import {
  adminAppointmentRouter,
  adminEmergencyRouter,
  adminClinicMonitoringRouter,
  adminServiceBookingRouter,
  adminAdoptionApplicationRouter,
} from './modules/admin/adminMonitoring.routes.js';
import medicalRecordRoutes from './modules/medical-records/medicalRecord.routes.js';
import petAccessGrantRoutes from './modules/pet-access/petAccessGrant.routes.js';
import { petVaccinationRouter, vaccinationRouter } from './modules/vaccinations/vaccination.routes.js';
import vaccinationRuleRoutes from './modules/vaccination-rules/vaccinationRule.routes.js';
import weightRecordRoutes from './modules/weight-records/weightRecord.routes.js';
import breedHealthRuleRoutes from './modules/breed-health-rules/breedHealthRule.routes.js';
import healthRoadmapRoutes from './modules/health-roadmap/healthRoadmap.routes.js';
import notificationRoutes from './modules/notifications/notification.routes.js';
import { petPrescriptionRouter, prescriptionRouter } from './modules/prescriptions/prescription.routes.js';
import { petConflictAlertRouter, conflictAlertRouter } from './modules/conflict-alerts/conflictAlert.routes.js';
import conflictDetectorRoutes from './modules/conflict-detector/conflictDetector.routes.js';
import drugCatalogRoutes from './modules/drug-catalog/drugCatalog.routes.js';
import conflictRuleRoutes from './modules/conflict-rules/conflictRule.routes.js';
import clinicRoutes from './modules/clinics/clinic.routes.js';
import clinicImageRoutes from './modules/clinics/clinicImage.routes.js';
import adminClinicRoutes from './modules/clinics/adminClinic.routes.js';
import {
  petEmergencyRequestRouter,
  emergencyRequestRouter,
  clinicEmergencyRequestRouter,
} from './modules/emergency-requests/emergencyRequest.routes.js';
import clinicMatchingRoutes from './modules/clinic-matching/clinicMatching.routes.js';
import emergencyRoutingRoutes from './modules/emergency-routing/emergencyRouting.routes.js';
import clinicAvailabilityRoutes from './modules/clinic-availability/clinicAvailability.routes.js';
import availabilityRuleRoutes from './modules/clinic-availability/availabilityRule.routes.js';
import clinicClosureRoutes from './modules/clinic-closures/clinicClosure.routes.js';
import {
  petAppointmentRouter,
  appointmentRouter,
  clinicAppointmentRouter,
} from './modules/appointments/appointment.routes.js';
import {
  providerServiceRouter,
  marketplaceServiceRouter,
  adminServiceListingRouter,
} from './modules/service-listings/serviceListing.routes.js';
import {
  petServiceBookingRouter,
  serviceBookingRouter,
  providerServiceBookingRouter,
} from './modules/service-bookings/serviceBooking.routes.js';
import {
  providerAdoptionListingRouter,
  publicAdoptionListingRouter,
  adminAdoptionListingRouter,
} from './modules/adoption-listings/adoptionListing.routes.js';
import {
  providerAdoptionListingImageRouter,
  publicAdoptionListingImageRouter,
} from './modules/adoption-listings/adoptionListingImage.routes.js';
import {
  listingApplicationRouter,
  applicationRouter,
  providerApplicationRouter,
} from './modules/adoption-applications/adoptionApplication.routes.js';
import {
  bookingReviewRouter,
  reviewRouter,
  providerReviewRouter,
  marketplaceReviewRoutes,
  adminReviewRouter,
} from './modules/reviews/review.routes.js';
import {
  providerAvailabilityRouter,
  publicProviderAvailabilityRouter,
} from './modules/provider-availability/providerAvailability.routes.js';
import auditLogRoutes from './modules/audit-logs/auditLog.routes.js';
import adminAnalyticsRoutes from './modules/admin-analytics/adminAnalytics.routes.js';
import systemReportRoutes from './modules/system-reports/systemReport.routes.js';
import triageRuleRoutes from './modules/triage-rules/triageRule.routes.js';
import publicTriageRoutes from './modules/triage-assessments/publicTriage.routes.js';
import {
  petTriageAssessmentRouter,
  triageAssessmentRouter,
} from './modules/triage-assessments/triageAssessment.routes.js';
import geocodingRoutes from './modules/geocoding/geocoding.routes.js';
import chatbotRoutes from './modules/chatbot/chatbot.routes.js';

const app = express();

app.disable('x-powered-by');

// Hosting platforms (Render, Railway, Heroku, ...) put a reverse proxy in
// front of the app. Trusting it lets req.ip resolve to the real client, so
// rate limits apply per user instead of to everyone at once.
// TRUST_PROXY is the number of proxy hops (default 1 in production, 0 locally).
const trustProxyHops = Number(
  process.env.TRUST_PROXY ?? (process.env.NODE_ENV === 'production' ? 1 : 0)
);
if (Number.isInteger(trustProxyHops) && trustProxyHops > 0) {
  app.set('trust proxy', trustProxyHops);
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'same-site' },
    referrerPolicy: { policy: 'no-referrer' },
    frameguard: { action: 'deny' },
    noSniff: true,
    hsts:
      process.env.NODE_ENV === 'production'
        ? { maxAge: 15552000, includeSubDomains: true, preload: true }
        : false,
  })
);

// Request ID must be assigned before anything that logs or audits the
// request, so it is the first middleware in the stack.
app.use(requestIdMiddleware);
app.use(requestLoggerMiddleware);

app.use(cors(corsOptions));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// express.json()/urlencoded() only populate req.body when the request's
// Content-Type matches what they parse; any other content type (e.g.
// text/plain) leaves req.body undefined, which crashes validators that
// destructure it directly with an unhandled 500 instead of a clean 400.
app.use((req, res, next) => {
  if (req.body === undefined) {
    req.body = {};
  }
  next();
});

app.use(sanitizeRequestMiddleware);

app.use('/api', apiRateLimiter);

app.get(
  '/api/v1/health',
  asyncHandler(async (req, res) => {
    new ApiResponse(200, { status: 'ok' }, 'VetLink-Hub API is running').send(res);
  })
);

app.get(
  '/api/v1/readiness',
  asyncHandler(async (req, res) => {
    const isDatabaseConnected = mongoose.connection.readyState === 1;

    if (!isDatabaseConnected) {
      throw new ApiError(503, 'Service is not ready');
    }

    new ApiResponse(
      200,
      {
        status: 'ready',
        database: 'connected',
        timestamp: new Date().toISOString(),
      },
      'Service is ready'
    ).send(res);
  })
);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/owners', ownerRoutes);
app.use('/api/v1/location', geocodingRoutes);

// Nested pet sub-routes must be mounted before the general '/api/v1/pets'
// router, since Express runs router-level middleware (role gates) for any
// matching path prefix, not only exact route matches.
app.use('/api/v1/pets/:petId/veterinarian-access', petAccessGrantRoutes);
app.use('/api/v1/pets/:petId/vaccinations', petVaccinationRouter);
app.use('/api/v1/pets/:petId/weights', weightRecordRoutes);
app.use('/api/v1/pets/:petId/health-roadmap', healthRoadmapRoutes);
app.use('/api/v1/pets/:petId/prescriptions', conflictDetectorRoutes);
app.use('/api/v1/pets/:petId/prescriptions', petPrescriptionRouter);
app.use('/api/v1/pets/:petId/conflict-alerts', petConflictAlertRouter);
app.use('/api/v1/pets/:petId/emergency-requests', petEmergencyRequestRouter);
app.use('/api/v1/pets/:petId/triage-assessments', petTriageAssessmentRouter);
app.use('/api/v1/pets/:petId/appointments', petAppointmentRouter);
app.use('/api/v1/pets/:petId/service-bookings', petServiceBookingRouter);
app.use('/api/v1/pets/:petId/photo', petPhotoRoutes);
app.use('/api/v1/pets', petRoutes);

app.use('/api/v1/veterinarians/me/verification-documents', veterinarianDocumentRoutes);
app.use('/api/v1/veterinarians', veterinarianRoutes);
app.use('/api/v1/providers/me/verification-documents', providerDocumentRoutes);
app.use('/api/v1/providers', providerRoutes);
app.use('/api/v1/admin/verifications', adminVerificationRoutes);
app.use('/api/v1/admin/users', adminUserRoutes);
app.use('/api/v1/medical-records', medicalRecordRoutes);
app.use('/api/v1/vaccinations', vaccinationRouter);
app.use('/api/v1/admin/vaccination-rules', vaccinationRuleRoutes);
app.use('/api/v1/admin/breed-health-rules', breedHealthRuleRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/prescriptions', prescriptionRouter);
app.use('/api/v1/conflict-alerts', conflictAlertRouter);
app.use('/api/v1/admin/drug-catalog', drugCatalogRoutes);
app.use('/api/v1/admin/conflict-rules', conflictRuleRoutes);
app.use('/api/v1/admin/triage-rules', triageRuleRoutes);
app.use('/api/v1/triage', publicTriageRoutes);
app.use('/api/v1/triage-assessments', triageAssessmentRouter);

// Clinic-scoped nested routes must be mounted before the general
// '/api/v1/clinics' router for the same prefix-matching reason as above.
app.use('/api/v1/clinics/:clinicId/emergency-requests', clinicEmergencyRequestRouter);
app.use('/api/v1/clinics/:clinicId/availability', clinicAvailabilityRoutes);
app.use('/api/v1/clinics/:clinicId/availability-rules', availabilityRuleRoutes);
app.use('/api/v1/clinics/:clinicId/closures', clinicClosureRoutes);
app.use('/api/v1/clinics/:clinicId/appointments', clinicAppointmentRouter);
app.use('/api/v1/clinics/:clinicId/images', clinicImageRoutes);
app.use('/api/v1/clinics', clinicRoutes);
app.use('/api/v1/admin/clinics/all', adminClinicMonitoringRouter);
app.use('/api/v1/admin/clinics', adminClinicRoutes);
app.use('/api/v1/emergency-requests', emergencyRequestRouter);
app.use('/api/v1/admin/emergency-requests', adminEmergencyRouter);
app.use('/api/v1/clinic-matching', clinicMatchingRoutes);
app.use('/api/v1/emergency-routing', emergencyRoutingRoutes);
app.use('/api/v1/appointments', appointmentRouter);
app.use('/api/v1/admin/appointments', adminAppointmentRouter);

// Admin marketplace/adoption moderation routes (mounted before the
// provider/public routers below since they share the '/services' and
// '/adoption-listings' resource names but are prefixed under '/admin').
app.use('/api/v1/admin/marketplace/services', adminServiceListingRouter);
app.use('/api/v1/admin/marketplace/bookings', adminServiceBookingRouter);
app.use('/api/v1/admin/adoption-listings', adminAdoptionListingRouter);
app.use('/api/v1/admin/adoption-applications', adminAdoptionApplicationRouter);

// Provider marketplace management routes.
app.use('/api/v1/provider/services', providerServiceRouter);
app.use('/api/v1/provider/service-bookings', providerServiceBookingRouter);
app.use('/api/v1/provider/adoption-listings/:adoptionListingId/images', providerAdoptionListingImageRouter);
app.use('/api/v1/provider/adoption-listings', providerAdoptionListingRouter);
app.use('/api/v1/provider/adoption-applications', providerApplicationRouter);
app.use('/api/v1/provider/reviews', providerReviewRouter);
app.use('/api/v1/provider/availability', providerAvailabilityRouter);

// Public review routes for a specific service/provider are attached onto the
// same marketplace router so they share the '/api/v1/marketplace' prefix.
marketplaceReviewRoutes(marketplaceServiceRouter);
app.use('/api/v1/marketplace', publicProviderAvailabilityRouter);
app.use('/api/v1/marketplace', marketplaceServiceRouter);

// Nested owner routes (booking a review, applying to a listing) must be
// mounted before their general counterparts for the same prefix-matching
// reason documented above.
app.use('/api/v1/service-bookings/:serviceBookingId/review', bookingReviewRouter);
app.use('/api/v1/service-bookings', serviceBookingRouter);

app.use('/api/v1/adoptions/:adoptionListingId/applications', listingApplicationRouter);
app.use('/api/v1/adoptions/:adoptionListingId/images', publicAdoptionListingImageRouter);
app.use('/api/v1/adoptions', publicAdoptionListingRouter);
app.use('/api/v1/adoption-applications', applicationRouter);

app.use('/api/v1/reviews', reviewRouter);
app.use('/api/v1/admin/reviews', adminReviewRouter);

app.use('/api/v1/admin/audit-logs', auditLogRoutes);
app.use('/api/v1/admin/analytics', adminAnalyticsRoutes);
app.use('/api/v1/admin/reports', systemReportRoutes);
app.use('/api/v1/chatbot', chatbotRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
