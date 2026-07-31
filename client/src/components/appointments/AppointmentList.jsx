import { AppointmentCard } from './AppointmentCard';

export function AppointmentList({ appointments }) {
  return (
    <ul className="appointment-list">
      {appointments.map((appointment) => (
        <AppointmentCard key={appointment.appointmentId} appointment={appointment} />
      ))}
    </ul>
  );
}
