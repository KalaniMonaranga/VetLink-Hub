import { formatServiceLabel } from '../../utils/appointmentLabels';

export function ClinicServiceSelector({ services, selectedService, onSelect }) {
  return (
    <fieldset className="appointment-booking-step">
      <legend>Select Service</legend>

      {services.length === 0 ? (
        <p>This clinic does not currently offer any bookable services.</p>
      ) : (
        <div className="service-select-list">
          {services.map((service) => (
            <label
              key={service}
              className={`service-card${selectedService === service ? ' service-card--selected' : ''}`}
            >
              <input
                type="radio"
                name="service"
                value={service}
                checked={selectedService === service}
                onChange={() => onSelect(service)}
              />
              <span>{formatServiceLabel(service)}</span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}
