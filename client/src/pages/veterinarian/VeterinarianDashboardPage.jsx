import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { veterinarianService } from '../../services/veterinarianService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DashboardSection } from '../../components/dashboard/DashboardSection';
import { DashboardStatCard } from '../../components/dashboard/DashboardStatCard';
import { VerificationStatusPanel } from '../../components/veterinarian/VerificationStatusPanel';
import { ClinicAssociationSummary } from '../../components/veterinarian/ClinicAssociationSummary';
import { useVerificationRealtime } from '../../hooks/useVerificationRealtime';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Unable to load veterinarian information.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access this veterinarian area.',
    404: 'Veterinarian profile information was not found.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load the veterinarian dashboard right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function VeterinarianDashboardPage() {
  const { user } = useAuth();

  const [veterinarian, setVeterinarian] = useState(null);
  const [clinics, setClinics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadDashboard = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const profile = await veterinarianService.getMyVeterinarianProfile();
      setVeterinarian(profile);

      if (profile.verificationStatus === 'approved') {
        try {
          const clinicResult = await veterinarianService.getMyClinics();
          setClinics(Array.isArray(clinicResult) ? clinicResult : []);
        } catch {
          setClinics([]);
        }
      } else {
        setClinics([]);
      }
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // A verification decision (approve/reject/suspend) or a clinic-staff
  // change should reflect on this dashboard without the vet reloading.
  useVerificationRealtime(
    useCallback(() => {
      loadDashboard();
    }, [])
  );

  if (isLoading) {
    return <AppLoader label="Loading your dashboard..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadDashboard}
      />
    );
  }

  const isApproved = veterinarian.verificationStatus === 'approved';
  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Doctor';

  return (
    <div className="veterinarian-dashboard">
      <header className="veterinarian-dashboard__header">
        <div>
          <h2>Welcome, Dr. {displayName}</h2>
          {veterinarian.specialization && <p>{veterinarian.specialization}</p>}
        </div>
        <StatusBadge status={veterinarian.verificationStatus} />
      </header>

      <VerificationStatusPanel veterinarian={veterinarian} />

      {isApproved ? (
        <>
          <DashboardSection title="Overview">
            <div className="veterinarian-dashboard__grid">
              <DashboardStatCard label="Associated clinics" value={clinics.length} />
              <DashboardStatCard
                label="Appointments"
                value="Not available"
                description="Appointment management is not yet implemented."
              />
              <DashboardStatCard
                label="Patients"
                value="Not available"
                description="Patient records are not yet implemented."
              />
              <DashboardStatCard
                label="Prescriptions"
                value="Not available"
                description="Prescription management is not yet implemented."
              />
            </div>
          </DashboardSection>

          <DashboardSection title="Clinic Associations">
            <ClinicAssociationSummary clinics={clinics} />
          </DashboardSection>
        </>
      ) : (
        <p className="pet-form__notice">
          Clinic associations and dashboard statistics become available once your veterinarian
          profile is approved.
        </p>
      )}
    </div>
  );
}
