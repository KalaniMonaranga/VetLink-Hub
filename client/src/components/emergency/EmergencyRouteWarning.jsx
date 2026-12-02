import { EMERGENCY_ROUTE_DISCLAIMER } from '../../utils/emergencyRouteUtils';

export function EmergencyRouteWarning() {
  return (
    <p className="emergency-notice emergency-route-warning" role="note">
      {EMERGENCY_ROUTE_DISCLAIMER}
    </p>
  );
}
