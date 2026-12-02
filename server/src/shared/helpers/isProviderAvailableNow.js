import { DAY_OF_WEEK_VALUES } from '../constants/clinicStatuses.js';
import { parseTimeToMinutes } from './timeSlotHelper.js';

const COLOMBO_OFFSET_MINUTES = 5 * 60 + 30;

const toColomboDayAndMinutes = (utcDate) => {
  const colombo = new Date(utcDate.getTime() + COLOMBO_OFFSET_MINUTES * 60 * 1000);
  const dayName = DAY_OF_WEEK_VALUES[(colombo.getUTCDay() + 6) % 7];
  const minutes = colombo.getUTCHours() * 60 + colombo.getUTCMinutes();
  return { dayName, minutes };
};

/**
 * Mirrors isClinicOpen.js's "is open right now" shape for providers, using
 * ProviderAvailability's weeklyHours/closurePeriods instead of clinic
 * openingHours. Times are Colombo wall-clock, matching
 * providerAvailability.service.js's isWithinProviderAvailability convention.
 */
export const isProviderAvailableNow = (availability, referenceDate = new Date()) => {
  if (!availability) return false;

  const isClosed = (availability.closurePeriods || []).some(
    (closure) => referenceDate >= closure.startDate && referenceDate <= closure.endDate
  );
  if (isClosed) return false;

  const { dayName, minutes } = toColomboDayAndMinutes(referenceDate);
  const dayEntry = (availability.weeklyHours || []).find((entry) => entry.dayOfWeek === dayName);

  if (!dayEntry || !dayEntry.isEnabled || !dayEntry.startTime || !dayEntry.endTime) {
    return false;
  }

  const startMinutes = parseTimeToMinutes(dayEntry.startTime);
  const endMinutes = parseTimeToMinutes(dayEntry.endTime);

  return minutes >= startMinutes && minutes < endMinutes;
};
