import { VaccinationStatusBadge } from '../vaccinations/VaccinationStatusBadge';

export function VaccinationVerificationBadge({ verificationStatus }) {
  return <VaccinationStatusBadge verificationStatus={verificationStatus} />;
}
