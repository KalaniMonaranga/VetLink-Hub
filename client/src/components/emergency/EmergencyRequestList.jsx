import { EmergencyRequestCard } from './EmergencyRequestCard';

export function EmergencyRequestList({ requests }) {
  return (
    <ul className="emergency-request-list">
      {requests.map((request) => (
        <EmergencyRequestCard key={request.emergencyRequestId} request={request} />
      ))}
    </ul>
  );
}
