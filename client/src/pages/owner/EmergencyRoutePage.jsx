import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { emergencyRequestService } from '../../services/emergencyRequestService';
import { emergencyRouteService } from '../../services/emergencyRouteService';
import { clinicLocationService } from '../../services/clinicLocationService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmergencyRouteMap } from '../../components/emergency/EmergencyRouteMap';
import { EmergencyRouteSummary } from '../../components/emergency/EmergencyRouteSummary';
import { EmergencyClinicSelector } from '../../components/emergency/EmergencyClinicSelector';
import { EmergencyRouteEmptyState } from '../../components/emergency/EmergencyRouteEmptyState';
import { fromGeoJsonPoint } from '../../utils/locationUtils';
import { DEFAULT_RADIUS_KM } from '../../utils/distanceUtils';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: 'Please select a valid emergency location before continuing.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this emergency request.',
    404: 'Emergency request or clinic information was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to calculate the emergency route right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function EmergencyRoutePage() {
  const { emergencyRequestId } = useParams();

  const [origin, setOrigin] = useState(null);
  const [clinics, setClinics] = useState([]);
  const [selectedClinicId, setSelectedClinicId] = useState(null);
  const [estimate, setEstimate] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [estimateError, setEstimateError] = useState(null);

  const loadRouteData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const emergencyRequest = await emergencyRequestService.getEmergencyRequest(emergencyRequestId);
      const originPoint = fromGeoJsonPoint(emergencyRequest?.requestLocation);
      setOrigin(originPoint);

      if (originPoint) {
        const nearbyClinics = await clinicLocationService.searchNearbyClinics({
          latitude: originPoint.latitude,
          longitude: originPoint.longitude,
          radiusKm: emergencyRequest?.matchingRadiusKm || DEFAULT_RADIUS_KM,
          emergencyAvailable: true,
        });
        setClinics(Array.isArray(nearbyClinics) ? nearbyClinics : []);

        const preselected = emergencyRequest?.selectedClinic?.clinicId;
        if (preselected) {
          setSelectedClinicId(preselected);
        }
      }
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  }, [emergencyRequestId]);

  useEffect(() => {
    loadRouteData();
  }, [loadRouteData]);

  const selectedClinic = clinics.find((clinic) => clinic.clinicId === selectedClinicId) || null;

  const runEstimate = useCallback(async () => {
    if (!origin || !selectedClinic?.location?.coordinates) return;

    setIsEstimating(true);
    setEstimateError(null);
    try {
      const [clinicLng, clinicLat] = selectedClinic.location.coordinates;
      const result = await emergencyRouteService.estimateRoute({
        origin: { latitude: origin.latitude, longitude: origin.longitude },
        destination: { latitude: clinicLat, longitude: clinicLng },
      });
      setEstimate(result);
    } catch (error) {
      setEstimateError(friendlyErrorFor(error));
    } finally {
      setIsEstimating(false);
    }
  }, [origin, selectedClinic]);

  useEffect(() => {
    if (selectedClinic) {
      runEstimate();
    } else {
      setEstimate(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClinicId, origin]);

  if (isLoading) {
    return <AppLoader label="Loading emergency route..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadRouteData}
      />
    );
  }

  if (!origin) {
    return <EmergencyRouteEmptyState reason="no-location" />;
  }

  const ownerPosition = [origin.latitude, origin.longitude];
  const hasMissingClinicLocation = selectedClinic && !selectedClinic.location?.coordinates;

  return (
    <div className="emergency-route-page">
      <Link to={`/owner/emergencies/${emergencyRequestId}`} className="pet-form__back-link">
        View Request Details
      </Link>

      <div className="owner-emergency-page__header">
        <h2>Emergency Route</h2>
        <p>
          View the approximate direct route, distance and travel time between the emergency
          location and a nearby emergency clinic.
        </p>
      </div>

      {clinics.length === 0 ? (
        <EmergencyRouteEmptyState reason="no-clinics" />
      ) : (
        <div className="emergency-route-page__layout">
          <div className="emergency-route-page__summary-column">
            {!selectedClinic && <EmergencyRouteEmptyState reason="no-clinic-selected" />}
            {hasMissingClinicLocation && <EmergencyRouteEmptyState reason="missing-clinic-location" />}

            {estimateError && (
              <ErrorMessage
                message={estimateError.message}
                details={estimateError.details}
                requestId={estimateError.requestId}
                onRetry={runEstimate}
              />
            )}

            {isEstimating && <AppLoader label="Calculating emergency travel estimate..." />}

            {selectedClinic && estimate && !isEstimating && (
              <EmergencyRouteSummary clinic={selectedClinic} estimate={estimate} />
            )}

            <h3>Nearby Emergency Clinics</h3>
            <EmergencyClinicSelector
              clinics={clinics}
              selectedClinicId={selectedClinicId}
              onSelectClinic={setSelectedClinicId}
            />
          </div>

          <div className="emergency-route-page__map-column">
            <EmergencyRouteMap
              ownerPosition={ownerPosition}
              clinic={selectedClinic && !hasMissingClinicLocation ? selectedClinic : null}
              height={500}
            />
          </div>
        </div>
      )}
    </div>
  );
}
