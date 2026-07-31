export const createBookingKey = ({ clinicId, veterinarianId, service, scheduledStart }) => {
  const vetPart = veterinarianId || 'unassigned';
  const startIso = new Date(scheduledStart).toISOString();

  return `${clinicId}|${vetPart}|${service}|${startIso}`;
};
