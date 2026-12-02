import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME_PATH } from '../config/roles';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { OwnerDashboard } from '../pages/owner/OwnerDashboard';
import { OwnerProfilePage } from '../pages/owner/OwnerProfilePage';
import { PetListPage } from '../pages/owner/PetListPage';
import { AddPetPage } from '../pages/owner/AddPetPage';
import { EditPetPage } from '../pages/owner/EditPetPage';
import { PetPassportPage } from '../pages/owner/PetPassportPage';
import { PetWeightPage } from '../pages/owner/PetWeightPage';
import { PetVaccinationsPage } from '../pages/owner/PetVaccinationsPage';
import { PetHealthRoadmapPage } from '../pages/owner/PetHealthRoadmapPage';
import { OwnerAppointmentsPage } from '../pages/owner/OwnerAppointmentsPage';
import { BookAppointmentPage } from '../pages/owner/BookAppointmentPage';
import { AppointmentDetailsPage } from '../pages/owner/AppointmentDetailsPage';
import { RescheduleAppointmentPage } from '../pages/owner/RescheduleAppointmentPage';
import { OwnerEmergencyPage } from '../pages/owner/OwnerEmergencyPage';
import { EmergencyTriagePage } from '../pages/owner/EmergencyTriagePage';
import { EmergencyClinicMatchesPage } from '../pages/owner/EmergencyClinicMatchesPage';
import { OwnerEmergencyRequestsPage } from '../pages/owner/OwnerEmergencyRequestsPage';
import { EmergencyRequestDetailsPage } from '../pages/owner/EmergencyRequestDetailsPage';
import { EmergencyRoutePage } from '../pages/owner/EmergencyRoutePage';
import { NearbyClinicsPage } from '../pages/owner/NearbyClinicsPage';
import { ClinicProfilePage } from '../pages/owner/ClinicProfilePage';
import { NearbyProvidersPage } from '../pages/owner/NearbyProvidersPage';
import { PublicTriagePage } from '../pages/emergency/PublicTriagePage';
import { OwnerTriagePage } from '../pages/owner/OwnerTriagePage';
import { TriageHistoryPage } from '../pages/owner/TriageHistoryPage';
import { TriageResultPage } from '../pages/owner/TriageResultPage';
import { VeterinarianDashboardPage } from '../pages/veterinarian/VeterinarianDashboardPage';
import { VeterinarianProfilePage } from '../pages/veterinarian/VeterinarianProfilePage';
import { ClinicRegistrationPage } from '../pages/veterinarian/ClinicRegistrationPage';
import { ClinicEditPage } from '../pages/veterinarian/ClinicEditPage';
import { VeterinarianPatientsPage } from '../pages/veterinarian/VeterinarianPatientsPage';
import { PatientMedicalLedgerPage } from '../pages/veterinarian/PatientMedicalLedgerPage';
import { PatientAppointmentsPage } from '../pages/veterinarian/PatientAppointmentsPage';
import { CreateMedicalRecordPage } from '../pages/veterinarian/CreateMedicalRecordPage';
import { MedicalRecordDetailsPage } from '../pages/veterinarian/MedicalRecordDetailsPage';
import { EditMedicalRecordPage } from '../pages/veterinarian/EditMedicalRecordPage';
import { PetPrescriptionsPage } from '../pages/veterinarian/PetPrescriptionsPage';
import { CreatePrescriptionPage } from '../pages/veterinarian/CreatePrescriptionPage';
import { PrescriptionDetailsPage } from '../pages/veterinarian/PrescriptionDetailsPage';
import { EditPrescriptionPage } from '../pages/veterinarian/EditPrescriptionPage';
import { VeterinarianPetVaccinationsPage } from '../pages/veterinarian/VeterinarianPetVaccinationsPage';
import { CreateVaccinationPage } from '../pages/veterinarian/CreateVaccinationPage';
import { EditVaccinationPage } from '../pages/veterinarian/EditVaccinationPage';
import { ProviderDashboard } from '../pages/provider/ProviderDashboard';
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { AdminTriageRulesListPage } from '../pages/admin/AdminTriageRulesListPage';
import { AdminTriageRuleFormPage } from '../pages/admin/AdminTriageRuleFormPage';
import { AdminTriageRuleDetailsPage } from '../pages/admin/AdminTriageRuleDetailsPage';
import { AdminTriageRuleVersionsPage } from '../pages/admin/AdminTriageRuleVersionsPage';
import { UnauthorizedPage } from '../pages/public/UnauthorizedPage';
import { NotFoundPage } from '../pages/public/NotFoundPage';
import { NotificationsRedirect } from './NotificationsRedirect';
import { AuthLayout } from '../layouts/AuthLayout';
import { OwnerLayout } from '../layouts/OwnerLayout';
import { VeterinarianLayout } from '../layouts/VeterinarianLayout';
import { ProviderLayout } from '../layouts/ProviderLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { GuestRoute } from './GuestRoute';
import { RoleRoute } from './RoleRoute';
import { ROLES } from '../config/roles';
import { AppLoader } from '../components/common/AppLoader';

const ProviderServiceListingsPage = lazy(() =>
  import('../pages/provider/ProviderServiceListingsPage').then((m) => ({ default: m.ProviderServiceListingsPage }))
);
const ProviderServiceListingFormPage = lazy(() =>
  import('../pages/provider/ProviderServiceListingFormPage').then((m) => ({ default: m.ProviderServiceListingFormPage }))
);
const ProviderServiceListingDetailsPage = lazy(() =>
  import('../pages/provider/ProviderServiceListingDetailsPage').then((m) => ({
    default: m.ProviderServiceListingDetailsPage,
  }))
);
const ProviderAvailabilityPage = lazy(() =>
  import('../pages/provider/ProviderAvailabilityPage').then((m) => ({ default: m.ProviderAvailabilityPage }))
);
const ProviderServiceBookingsPage = lazy(() =>
  import('../pages/provider/ProviderServiceBookingsPage').then((m) => ({ default: m.ProviderServiceBookingsPage }))
);
const ProviderServiceBookingDetailsPage = lazy(() =>
  import('../pages/provider/ProviderServiceBookingDetailsPage').then((m) => ({
    default: m.ProviderServiceBookingDetailsPage,
  }))
);
const ProviderAdoptionListingsPage = lazy(() =>
  import('../pages/provider/ProviderAdoptionListingsPage').then((m) => ({ default: m.ProviderAdoptionListingsPage }))
);
const ProviderAdoptionListingFormPage = lazy(() =>
  import('../pages/provider/ProviderAdoptionListingFormPage').then((m) => ({
    default: m.ProviderAdoptionListingFormPage,
  }))
);
const ProviderAdoptionListingDetailsPage = lazy(() =>
  import('../pages/provider/ProviderAdoptionListingDetailsPage').then((m) => ({
    default: m.ProviderAdoptionListingDetailsPage,
  }))
);
const ProviderAdoptionApplicationsPage = lazy(() =>
  import('../pages/provider/ProviderAdoptionApplicationsPage').then((m) => ({
    default: m.ProviderAdoptionApplicationsPage,
  }))
);
const ProviderAdoptionApplicationDetailsPage = lazy(() =>
  import('../pages/provider/ProviderAdoptionApplicationDetailsPage').then((m) => ({
    default: m.ProviderAdoptionApplicationDetailsPage,
  }))
);
const ProviderReviewsPage = lazy(() =>
  import('../pages/provider/ProviderReviewsPage').then((m) => ({ default: m.ProviderReviewsPage }))
);
const ProviderProfilePage = lazy(() =>
  import('../pages/provider/ProviderProfilePage').then((m) => ({ default: m.ProviderProfilePage }))
);
const ProviderLocationPage = lazy(() =>
  import('../pages/provider/ProviderLocationPage').then((m) => ({ default: m.ProviderLocationPage }))
);

const MarketplacePage = lazy(() =>
  import('../pages/owner/MarketplacePage').then((m) => ({ default: m.MarketplacePage }))
);
const PublicProviderProfilePage = lazy(() =>
  import('../pages/owner/PublicProviderProfilePage').then((m) => ({ default: m.PublicProviderProfilePage }))
);
const ServiceListingDetailsPage = lazy(() =>
  import('../pages/owner/ServiceListingDetailsPage').then((m) => ({ default: m.ServiceListingDetailsPage }))
);
const CreateServiceBookingPage = lazy(() =>
  import('../pages/owner/CreateServiceBookingPage').then((m) => ({ default: m.CreateServiceBookingPage }))
);
const OwnerServiceBookingsPage = lazy(() =>
  import('../pages/owner/OwnerServiceBookingsPage').then((m) => ({ default: m.OwnerServiceBookingsPage }))
);
const OwnerServiceBookingDetailsPage = lazy(() =>
  import('../pages/owner/OwnerServiceBookingDetailsPage').then((m) => ({ default: m.OwnerServiceBookingDetailsPage }))
);
const AdoptionMarketplacePage = lazy(() =>
  import('../pages/owner/AdoptionMarketplacePage').then((m) => ({ default: m.AdoptionMarketplacePage }))
);
const AdoptionListingDetailsPage = lazy(() =>
  import('../pages/owner/AdoptionListingDetailsPage').then((m) => ({ default: m.AdoptionListingDetailsPage }))
);
const CreateAdoptionApplicationPage = lazy(() =>
  import('../pages/owner/CreateAdoptionApplicationPage').then((m) => ({ default: m.CreateAdoptionApplicationPage }))
);
const OwnerAdoptionApplicationsPage = lazy(() =>
  import('../pages/owner/OwnerAdoptionApplicationsPage').then((m) => ({ default: m.OwnerAdoptionApplicationsPage }))
);
const OwnerAdoptionApplicationDetailsPage = lazy(() =>
  import('../pages/owner/OwnerAdoptionApplicationDetailsPage').then((m) => ({
    default: m.OwnerAdoptionApplicationDetailsPage,
  }))
);

const AdminVerificationsPage = lazy(() =>
  import('../pages/admin/verifications/AdminVerificationsPage').then((m) => ({ default: m.AdminVerificationsPage }))
);
const AdminVeterinarianVerificationPage = lazy(() =>
  import('../pages/admin/verifications/AdminVeterinarianVerificationPage').then((m) => ({
    default: m.AdminVeterinarianVerificationPage,
  }))
);
const AdminProviderVerificationPage = lazy(() =>
  import('../pages/admin/verifications/AdminProviderVerificationPage').then((m) => ({
    default: m.AdminProviderVerificationPage,
  }))
);
const AdminUsersPage = lazy(() =>
  import('../pages/admin/users/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminUserDetailsPage = lazy(() =>
  import('../pages/admin/users/AdminUserDetailsPage').then((m) => ({ default: m.AdminUserDetailsPage }))
);
const AdminClinicsPage = lazy(() =>
  import('../pages/admin/clinics/AdminClinicsPage').then((m) => ({ default: m.AdminClinicsPage }))
);
const AdminClinicDetailsPage = lazy(() =>
  import('../pages/admin/clinics/AdminClinicDetailsPage').then((m) => ({ default: m.AdminClinicDetailsPage }))
);
const AdminAppointmentsPage = lazy(() =>
  import('../pages/admin/appointments/AdminAppointmentsPage').then((m) => ({ default: m.AdminAppointmentsPage }))
);
const AdminAppointmentDetailsPage = lazy(() =>
  import('../pages/admin/appointments/AdminAppointmentDetailsPage').then((m) => ({
    default: m.AdminAppointmentDetailsPage,
  }))
);
const AdminEmergenciesPage = lazy(() =>
  import('../pages/admin/emergencies/AdminEmergenciesPage').then((m) => ({ default: m.AdminEmergenciesPage }))
);
const AdminEmergencyDetailsPage = lazy(() =>
  import('../pages/admin/emergencies/AdminEmergencyDetailsPage').then((m) => ({
    default: m.AdminEmergencyDetailsPage,
  }))
);
const AdminServiceListingsPage = lazy(() =>
  import('../pages/admin/marketplace/AdminServiceListingsPage').then((m) => ({ default: m.AdminServiceListingsPage }))
);
const AdminServiceListingDetailsPage = lazy(() =>
  import('../pages/admin/marketplace/AdminServiceListingDetailsPage').then((m) => ({
    default: m.AdminServiceListingDetailsPage,
  }))
);
const AdminServiceBookingsPage = lazy(() =>
  import('../pages/admin/marketplace/AdminServiceBookingsPage').then((m) => ({ default: m.AdminServiceBookingsPage }))
);
const AdminServiceBookingDetailsPage = lazy(() =>
  import('../pages/admin/marketplace/AdminServiceBookingDetailsPage').then((m) => ({
    default: m.AdminServiceBookingDetailsPage,
  }))
);
const AdminAdoptionListingsPage = lazy(() =>
  import('../pages/admin/adoptions/AdminAdoptionListingsPage').then((m) => ({ default: m.AdminAdoptionListingsPage }))
);
const AdminAdoptionListingDetailsPage = lazy(() =>
  import('../pages/admin/adoptions/AdminAdoptionListingDetailsPage').then((m) => ({
    default: m.AdminAdoptionListingDetailsPage,
  }))
);
const AdminAdoptionApplicationsPage = lazy(() =>
  import('../pages/admin/adoptions/AdminAdoptionApplicationsPage').then((m) => ({
    default: m.AdminAdoptionApplicationsPage,
  }))
);
const AdminAdoptionApplicationDetailsPage = lazy(() =>
  import('../pages/admin/adoptions/AdminAdoptionApplicationDetailsPage').then((m) => ({
    default: m.AdminAdoptionApplicationDetailsPage,
  }))
);
const AdminReviewsPage = lazy(() =>
  import('../pages/admin/reviews/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage }))
);
const AdminReviewDetailsPage = lazy(() =>
  import('../pages/admin/reviews/AdminReviewDetailsPage').then((m) => ({ default: m.AdminReviewDetailsPage }))
);
const AdminAnalyticsPage = lazy(() =>
  import('../pages/admin/analytics/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage }))
);
const AdminAuditLogsPage = lazy(() =>
  import('../pages/admin/audit/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage }))
);
const AdminAuditLogDetailsPage = lazy(() =>
  import('../pages/admin/audit/AdminAuditLogDetailsPage').then((m) => ({ default: m.AdminAuditLogDetailsPage }))
);
const AdminReportsPage = lazy(() =>
  import('../pages/admin/reports/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
);
const AdminReportCreatePage = lazy(() =>
  import('../pages/admin/reports/AdminReportCreatePage').then((m) => ({ default: m.AdminReportCreatePage }))
);
const AdminReportDetailsPage = lazy(() =>
  import('../pages/admin/reports/AdminReportDetailsPage').then((m) => ({ default: m.AdminReportDetailsPage }))
);

const NotificationsPage = lazy(() =>
  import('../pages/common/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);

function HomeRedirect() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <AppLoader label="Loading..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={ROLE_HOME_PATH[user?.role] || '/login'} replace />;
  }

  return <Navigate to="/login" replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route element={<GuestRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>
      </Route>

      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="/emergency/triage" element={<PublicTriagePage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute allowedRoles={[ROLES.OWNER]} />}>
          <Route path="/owner" element={<OwnerLayout />}>
            <Route index element={<OwnerDashboard />} />
            <Route path="profile" element={<OwnerProfilePage />} />
            <Route path="pets" element={<PetListPage />} />
            <Route path="pets/new" element={<AddPetPage />} />
            <Route path="pets/:petId" element={<PetPassportPage />} />
            <Route path="pets/:petId/edit" element={<EditPetPage />} />
            <Route path="pets/:petId/weights" element={<PetWeightPage />} />
            <Route path="pets/:petId/vaccinations" element={<PetVaccinationsPage />} />
            <Route path="pets/:petId/health-roadmap" element={<PetHealthRoadmapPage />} />
            <Route path="appointments" element={<OwnerAppointmentsPage />} />
            <Route path="appointments/new" element={<BookAppointmentPage />} />
            <Route path="appointments/:appointmentId" element={<AppointmentDetailsPage />} />
            <Route
              path="appointments/:appointmentId/reschedule"
              element={<RescheduleAppointmentPage />}
            />
            <Route path="emergency" element={<OwnerEmergencyPage />} />
            <Route path="emergency/triage" element={<EmergencyTriagePage />} />
            <Route
              path="emergency/clinics/:emergencyRequestId"
              element={<EmergencyClinicMatchesPage />}
            />
            <Route path="emergencies" element={<OwnerEmergencyRequestsPage />} />
            <Route path="emergencies/:emergencyRequestId" element={<EmergencyRequestDetailsPage />} />
            <Route path="emergencies/:emergencyRequestId/route" element={<EmergencyRoutePage />} />
            <Route path="clinics/nearby" element={<NearbyClinicsPage />} />
            <Route path="clinics/:clinicId" element={<ClinicProfilePage />} />
            <Route path="providers/nearby" element={<NearbyProvidersPage />} />
            <Route
              path="providers/:providerId"
              element={
                <Suspense fallback={<AppLoader label="Loading provider..." />}>
                  <PublicProviderProfilePage />
                </Suspense>
              }
            />
            <Route path="pets/:petId/emergency-triage" element={<OwnerTriagePage />} />
            <Route path="triage-history" element={<TriageHistoryPage />} />
            <Route path="triage/:triageAssessmentId" element={<TriageResultPage />} />
            <Route
              path="marketplace"
              element={
                <Suspense fallback={<AppLoader label="Loading marketplace..." />}>
                  <MarketplacePage />
                </Suspense>
              }
            />
            <Route
              path="marketplace/services/:serviceListingId"
              element={
                <Suspense fallback={<AppLoader label="Loading service..." />}>
                  <ServiceListingDetailsPage />
                </Suspense>
              }
            />
            <Route
              path="marketplace/services/:serviceListingId/book"
              element={
                <Suspense fallback={<AppLoader label="Loading booking form..." />}>
                  <CreateServiceBookingPage />
                </Suspense>
              }
            />
            <Route
              path="service-bookings"
              element={
                <Suspense fallback={<AppLoader label="Loading service bookings..." />}>
                  <OwnerServiceBookingsPage />
                </Suspense>
              }
            />
            <Route
              path="service-bookings/:serviceBookingId"
              element={
                <Suspense fallback={<AppLoader label="Loading booking..." />}>
                  <OwnerServiceBookingDetailsPage />
                </Suspense>
              }
            />
            <Route
              path="adoptions"
              element={
                <Suspense fallback={<AppLoader label="Loading adoption marketplace..." />}>
                  <AdoptionMarketplacePage />
                </Suspense>
              }
            />
            <Route
              path="adoptions/:adoptionListingId"
              element={
                <Suspense fallback={<AppLoader label="Loading listing..." />}>
                  <AdoptionListingDetailsPage />
                </Suspense>
              }
            />
            <Route
              path="adoptions/:adoptionListingId/apply"
              element={
                <Suspense fallback={<AppLoader label="Loading application form..." />}>
                  <CreateAdoptionApplicationPage />
                </Suspense>
              }
            />
            <Route
              path="adoption-applications"
              element={
                <Suspense fallback={<AppLoader label="Loading applications..." />}>
                  <OwnerAdoptionApplicationsPage />
                </Suspense>
              }
            />
            <Route
              path="adoption-applications/:applicationId"
              element={
                <Suspense fallback={<AppLoader label="Loading application..." />}>
                  <OwnerAdoptionApplicationDetailsPage />
                </Suspense>
              }
            />
            <Route
              path="notifications"
              element={
                <Suspense fallback={<AppLoader label="Loading notifications..." />}>
                  <NotificationsPage />
                </Suspense>
              }
            />
          </Route>
        </Route>

        <Route element={<RoleRoute allowedRoles={[ROLES.VETERINARIAN]} />}>
          <Route path="/veterinarian" element={<VeterinarianLayout />}>
            <Route index element={<VeterinarianDashboardPage />} />
            <Route path="profile" element={<VeterinarianProfilePage />} />
            <Route path="clinics/new" element={<ClinicRegistrationPage />} />
            <Route path="clinics/:clinicId/edit" element={<ClinicEditPage />} />
            <Route path="patients" element={<VeterinarianPatientsPage />} />
            <Route path="patients/:petId" element={<PatientMedicalLedgerPage />} />
            <Route path="patients/:petId/appointments" element={<PatientAppointmentsPage />} />
            <Route
              path="patients/:petId/medical-records/new"
              element={<CreateMedicalRecordPage />}
            />
            <Route path="medical-records/:medicalRecordId" element={<MedicalRecordDetailsPage />} />
            <Route
              path="medical-records/:medicalRecordId/edit"
              element={<EditMedicalRecordPage />}
            />
            <Route path="patients/:petId/prescriptions" element={<PetPrescriptionsPage />} />
            <Route
              path="patients/:petId/prescriptions/new"
              element={<CreatePrescriptionPage />}
            />
            <Route path="prescriptions/:prescriptionId" element={<PrescriptionDetailsPage />} />
            <Route
              path="prescriptions/:prescriptionId/edit"
              element={<EditPrescriptionPage />}
            />
            <Route
              path="patients/:petId/vaccinations"
              element={<VeterinarianPetVaccinationsPage />}
            />
            <Route
              path="patients/:petId/vaccinations/new"
              element={<CreateVaccinationPage />}
            />
            <Route
              path="vaccinations/:vaccinationId/edit"
              element={<EditVaccinationPage />}
            />
            <Route
              path="notifications"
              element={
                <Suspense fallback={<AppLoader label="Loading notifications..." />}>
                  <NotificationsPage />
                </Suspense>
              }
            />
          </Route>
        </Route>

        <Route element={<RoleRoute allowedRoles={[ROLES.SERVICE_PROVIDER]} />}>
          <Route path="/provider" element={<ProviderLayout />}>
            <Route index element={<ProviderDashboard />} />
            <Route
              path="profile"
              element={
                <Suspense fallback={<AppLoader label="Loading profile..." />}>
                  <ProviderProfilePage />
                </Suspense>
              }
            />
            <Route
              path="location"
              element={
                <Suspense fallback={<AppLoader label="Loading location..." />}>
                  <ProviderLocationPage />
                </Suspense>
              }
            />
            <Route
              path="services"
              element={
                <Suspense fallback={<AppLoader label="Loading services..." />}>
                  <ProviderServiceListingsPage />
                </Suspense>
              }
            />
            <Route
              path="services/new"
              element={
                <Suspense fallback={<AppLoader label="Loading form..." />}>
                  <ProviderServiceListingFormPage />
                </Suspense>
              }
            />
            <Route
              path="services/:serviceListingId"
              element={
                <Suspense fallback={<AppLoader label="Loading service..." />}>
                  <ProviderServiceListingDetailsPage />
                </Suspense>
              }
            />
            <Route
              path="services/:serviceListingId/edit"
              element={
                <Suspense fallback={<AppLoader label="Loading form..." />}>
                  <ProviderServiceListingFormPage />
                </Suspense>
              }
            />
            <Route
              path="availability"
              element={
                <Suspense fallback={<AppLoader label="Loading availability..." />}>
                  <ProviderAvailabilityPage />
                </Suspense>
              }
            />
            <Route
              path="bookings"
              element={
                <Suspense fallback={<AppLoader label="Loading bookings..." />}>
                  <ProviderServiceBookingsPage />
                </Suspense>
              }
            />
            <Route
              path="bookings/:serviceBookingId"
              element={
                <Suspense fallback={<AppLoader label="Loading booking..." />}>
                  <ProviderServiceBookingDetailsPage />
                </Suspense>
              }
            />
            <Route
              path="adoptions"
              element={
                <Suspense fallback={<AppLoader label="Loading adoption listings..." />}>
                  <ProviderAdoptionListingsPage />
                </Suspense>
              }
            />
            <Route
              path="adoptions/new"
              element={
                <Suspense fallback={<AppLoader label="Loading form..." />}>
                  <ProviderAdoptionListingFormPage />
                </Suspense>
              }
            />
            <Route
              path="adoptions/:adoptionListingId"
              element={
                <Suspense fallback={<AppLoader label="Loading listing..." />}>
                  <ProviderAdoptionListingDetailsPage />
                </Suspense>
              }
            />
            <Route
              path="adoptions/:adoptionListingId/edit"
              element={
                <Suspense fallback={<AppLoader label="Loading form..." />}>
                  <ProviderAdoptionListingFormPage />
                </Suspense>
              }
            />
            <Route
              path="adoption-applications"
              element={
                <Suspense fallback={<AppLoader label="Loading applications..." />}>
                  <ProviderAdoptionApplicationsPage />
                </Suspense>
              }
            />
            <Route
              path="adoption-applications/:applicationId"
              element={
                <Suspense fallback={<AppLoader label="Loading application..." />}>
                  <ProviderAdoptionApplicationDetailsPage />
                </Suspense>
              }
            />
            <Route
              path="reviews"
              element={
                <Suspense fallback={<AppLoader label="Loading reviews..." />}>
                  <ProviderReviewsPage />
                </Suspense>
              }
            />
            <Route
              path="notifications"
              element={
                <Suspense fallback={<AppLoader label="Loading notifications..." />}>
                  <NotificationsPage />
                </Suspense>
              }
            />
          </Route>
        </Route>

        <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="triage-rules" element={<AdminTriageRulesListPage />} />
            <Route path="triage-rules/new" element={<AdminTriageRuleFormPage />} />
            <Route path="triage-rules/:ruleId" element={<AdminTriageRuleDetailsPage />} />
            <Route path="triage-rules/:ruleId/edit" element={<AdminTriageRuleFormPage />} />
            <Route path="triage-rules/:ruleId/versions" element={<AdminTriageRuleVersionsPage />} />

            <Route
              path="verifications"
              element={
                <Suspense fallback={<AppLoader label="Loading verifications..." />}>
                  <AdminVerificationsPage />
                </Suspense>
              }
            />
            <Route
              path="verifications/veterinarians/:veterinarianId"
              element={
                <Suspense fallback={<AppLoader label="Loading application..." />}>
                  <AdminVeterinarianVerificationPage />
                </Suspense>
              }
            />
            <Route
              path="verifications/providers/:providerId"
              element={
                <Suspense fallback={<AppLoader label="Loading application..." />}>
                  <AdminProviderVerificationPage />
                </Suspense>
              }
            />

            <Route
              path="users"
              element={
                <Suspense fallback={<AppLoader label="Loading users..." />}>
                  <AdminUsersPage />
                </Suspense>
              }
            />
            <Route
              path="users/:userId"
              element={
                <Suspense fallback={<AppLoader label="Loading user..." />}>
                  <AdminUserDetailsPage />
                </Suspense>
              }
            />

            <Route
              path="clinics/all"
              element={
                <Suspense fallback={<AppLoader label="Loading clinics..." />}>
                  <AdminClinicsPage />
                </Suspense>
              }
            />
            <Route
              path="clinics/all/:clinicId"
              element={
                <Suspense fallback={<AppLoader label="Loading clinic..." />}>
                  <AdminClinicDetailsPage />
                </Suspense>
              }
            />
            <Route
              path="clinics"
              element={
                <Suspense fallback={<AppLoader label="Loading clinics..." />}>
                  <AdminClinicsPage />
                </Suspense>
              }
            />
            <Route
              path="clinics/:clinicId"
              element={
                <Suspense fallback={<AppLoader label="Loading clinic..." />}>
                  <AdminClinicDetailsPage />
                </Suspense>
              }
            />

            <Route
              path="appointments"
              element={
                <Suspense fallback={<AppLoader label="Loading appointments..." />}>
                  <AdminAppointmentsPage />
                </Suspense>
              }
            />
            <Route
              path="appointments/:appointmentId"
              element={
                <Suspense fallback={<AppLoader label="Loading appointment..." />}>
                  <AdminAppointmentDetailsPage />
                </Suspense>
              }
            />

            <Route
              path="emergencies"
              element={
                <Suspense fallback={<AppLoader label="Loading emergencies..." />}>
                  <AdminEmergenciesPage />
                </Suspense>
              }
            />
            <Route
              path="emergencies/:emergencyRequestId"
              element={
                <Suspense fallback={<AppLoader label="Loading emergency request..." />}>
                  <AdminEmergencyDetailsPage />
                </Suspense>
              }
            />

            <Route
              path="marketplace/services"
              element={
                <Suspense fallback={<AppLoader label="Loading service listings..." />}>
                  <AdminServiceListingsPage />
                </Suspense>
              }
            />
            <Route
              path="marketplace/services/:serviceListingId"
              element={
                <Suspense fallback={<AppLoader label="Loading service listing..." />}>
                  <AdminServiceListingDetailsPage />
                </Suspense>
              }
            />
            <Route
              path="marketplace/bookings"
              element={
                <Suspense fallback={<AppLoader label="Loading service bookings..." />}>
                  <AdminServiceBookingsPage />
                </Suspense>
              }
            />
            <Route
              path="marketplace/bookings/:serviceBookingId"
              element={
                <Suspense fallback={<AppLoader label="Loading service booking..." />}>
                  <AdminServiceBookingDetailsPage />
                </Suspense>
              }
            />

            <Route
              path="adoptions/listings"
              element={
                <Suspense fallback={<AppLoader label="Loading adoption listings..." />}>
                  <AdminAdoptionListingsPage />
                </Suspense>
              }
            />
            <Route
              path="adoptions/listings/:adoptionListingId"
              element={
                <Suspense fallback={<AppLoader label="Loading adoption listing..." />}>
                  <AdminAdoptionListingDetailsPage />
                </Suspense>
              }
            />
            <Route
              path="adoptions/applications"
              element={
                <Suspense fallback={<AppLoader label="Loading adoption applications..." />}>
                  <AdminAdoptionApplicationsPage />
                </Suspense>
              }
            />
            <Route
              path="adoptions/applications/:applicationId"
              element={
                <Suspense fallback={<AppLoader label="Loading adoption application..." />}>
                  <AdminAdoptionApplicationDetailsPage />
                </Suspense>
              }
            />

            <Route
              path="reviews"
              element={
                <Suspense fallback={<AppLoader label="Loading reviews..." />}>
                  <AdminReviewsPage />
                </Suspense>
              }
            />
            <Route
              path="reviews/:reviewId"
              element={
                <Suspense fallback={<AppLoader label="Loading review..." />}>
                  <AdminReviewDetailsPage />
                </Suspense>
              }
            />

            <Route
              path="analytics"
              element={
                <Suspense fallback={<AppLoader label="Loading analytics..." />}>
                  <AdminAnalyticsPage />
                </Suspense>
              }
            />

            <Route
              path="audit-logs"
              element={
                <Suspense fallback={<AppLoader label="Loading audit logs..." />}>
                  <AdminAuditLogsPage />
                </Suspense>
              }
            />
            <Route
              path="audit-logs/:auditLogId"
              element={
                <Suspense fallback={<AppLoader label="Loading audit log..." />}>
                  <AdminAuditLogDetailsPage />
                </Suspense>
              }
            />

            <Route
              path="reports"
              element={
                <Suspense fallback={<AppLoader label="Loading reports..." />}>
                  <AdminReportsPage />
                </Suspense>
              }
            />
            <Route
              path="reports/new"
              element={
                <Suspense fallback={<AppLoader label="Loading report form..." />}>
                  <AdminReportCreatePage />
                </Suspense>
              }
            />
            <Route
              path="reports/:reportId"
              element={
                <Suspense fallback={<AppLoader label="Loading report..." />}>
                  <AdminReportDetailsPage />
                </Suspense>
              }
            />

            <Route
              path="notifications"
              element={
                <Suspense fallback={<AppLoader label="Loading notifications..." />}>
                  <NotificationsPage />
                </Suspense>
              }
            />
          </Route>
        </Route>
      </Route>

      <Route
        path="/notifications"
        element={
          <ProtectedRoute />
        }
      >
        <Route index element={<NotificationsRedirect />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
