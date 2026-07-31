const DAY_NAMES = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

const toMinutes = (timeString) => {
  if (!timeString || typeof timeString !== 'string') return null;
  const [hours, minutes] = timeString.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
};

export const isClinicOpen = (clinic, referenceDate = new Date()) => {
  if (clinic.is24Hours) {
    return true;
  }

  if (clinic.operationalStatus && clinic.operationalStatus !== 'open') {
    return false;
  }

  const dayName = DAY_NAMES[referenceDate.getDay()];
  const todaySchedule = (clinic.openingHours || []).find((entry) => entry.dayOfWeek === dayName);

  if (!todaySchedule || todaySchedule.isClosed) {
    return false;
  }

  const openMinutes = toMinutes(todaySchedule.openTime);
  const closeMinutes = toMinutes(todaySchedule.closeTime);

  if (openMinutes === null || closeMinutes === null) {
    return false;
  }

  const nowMinutes = referenceDate.getHours() * 60 + referenceDate.getMinutes();

  if (closeMinutes > openMinutes) {
    return nowMinutes >= openMinutes && nowMinutes < closeMinutes;
  }

  return nowMinutes >= openMinutes || nowMinutes < closeMinutes;
};
