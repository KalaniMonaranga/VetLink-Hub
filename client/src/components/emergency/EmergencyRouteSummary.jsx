import { EmergencyRouteWarning } from './EmergencyRouteWarning';

export function EmergencyRouteSummary({ clinic, estimate }) {
  if (!clinic || !estimate) return null;

  return (
    <div className="emergency-route-summary">
      <h3>Emergency Route Summary</h3>

      <dl className="emergency-route-summary__meta">
        <div>
          <dt>Selected Clinic</dt>
          <dd>{clinic.name}</dd>
        </div>
        <div>
          <dt>Approximate direct distance</dt>
          <dd>{estimate.distanceKm} km</dd>
        </div>
        <div>
          <dt>Approximate travel time</dt>
          <dd>{estimate.estimatedTravelMinutes} minutes</dd>
        </div>
        <div>
          <dt>Emergency support</dt>
          <dd>{clinic.emergencyAvailable ? 'Available' : 'Not available'}</dd>
        </div>
        <div>
          <dt>Clinic status</dt>
          <dd>{clinic.isOpenNow ? 'Open' : 'Closed'}</dd>
        </div>
        <div>
          <dt>Capacity</dt>
          <dd>{clinic.capacityStatus || 'Not provided'}</dd>
        </div>
      </dl>

      <EmergencyRouteWarning />
    </div>
  );
}
