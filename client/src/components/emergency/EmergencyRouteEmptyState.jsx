import { EmptyState } from '../common/EmptyState';

export function EmergencyRouteEmptyState({ reason }) {
  const messages = {
    'no-location': 'Select a valid emergency location before continuing.',
    'no-clinics': 'No emergency clinics were found within the selected radius. Increase the search radius or contact the nearest veterinary service.',
    'no-clinic-selected': 'Select a nearby clinic to view the emergency travel estimate.',
    'missing-clinic-location': 'This clinic does not have a valid map location.',
  };

  return (
    <EmptyState
      title="Emergency route unavailable"
      message={messages[reason] || 'Emergency route information is unavailable.'}
    />
  );
}
