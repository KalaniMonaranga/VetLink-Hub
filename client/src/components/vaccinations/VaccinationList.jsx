import { VaccinationCard } from './VaccinationCard';

export function VaccinationList({ vaccinations }) {
  return (
    <ul className="vaccination-list">
      {vaccinations.map((vaccination) => (
        <VaccinationCard key={vaccination.vaccinationId} vaccination={vaccination} />
      ))}
    </ul>
  );
}
