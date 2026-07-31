import { ProviderAvailability } from './providerAvailability.model.js';
import { ApiError } from '../../core/ApiError.js';
import { DAY_OF_WEEK_VALUES } from '../../shared/constants/clinicStatuses.js';
import { parseTimeToMinutes } from '../../shared/helpers/timeSlotHelper.js';

const COLOMBO_OFFSET_MINUTES = 5 * 60 + 30;

const parseMinutes = parseTimeToMinutes;

// Converts a UTC Date into its Colombo wall-clock (dayName, minutesSinceMidnight),
// matching the convention used by timeSlotHelper.js for clinic availability so
// weeklyHours.startTime/endTime are interpreted as Colombo-local time, not raw UTC.
const toColomboDayAndMinutes = (utcDate) => {
  const colombo = new Date(utcDate.getTime() + COLOMBO_OFFSET_MINUTES * 60 * 1000);
  const dayName = DAY_OF_WEEK_VALUES[(colombo.getUTCDay() + 6) % 7];
  const minutes = colombo.getUTCHours() * 60 + colombo.getUTCMinutes();
  return { dayName, minutes, colomboDate: colombo.getUTCDate() };
};

export const getOrCreateAvailability = async (providerMongoId) => {
  let availability = await ProviderAvailability.findOne({ provider: providerMongoId });
  if (!availability) {
    availability = await ProviderAvailability.create({ provider: providerMongoId });
  }
  return availability;
};

export const getAvailabilityForProvider = async (providerMongoId) => {
  return getOrCreateAvailability(providerMongoId);
};

export const updateWeeklyHours = async (providerMongoId, weeklyHours) => {
  const availability = await getOrCreateAvailability(providerMongoId);
  availability.weeklyHours = weeklyHours;
  await availability.save();
  return availability;
};

export const addClosurePeriod = async (providerMongoId, closurePeriod) => {
  const availability = await getOrCreateAvailability(providerMongoId);
  availability.closurePeriods.push(closurePeriod);
  await availability.save();
  return availability;
};

export const removeClosurePeriod = async (providerMongoId, index) => {
  const availability = await getOrCreateAvailability(providerMongoId);
  if (index >= availability.closurePeriods.length) {
    throw ApiError.notFound('Closure period not found');
  }
  availability.closurePeriods.splice(index, 1);
  await availability.save();
  return availability;
};

/**
 * Returns true when [requestedStart, requestedEnd) falls entirely within
 * the provider's enabled weekly hours for that day and does not overlap
 * any closure period. Both requestedStart/requestedEnd are Date objects
 * (UTC instants). weeklyHours.startTime/endTime are Colombo wall-clock
 * values (matching timeSlotHelper.js's clinic-availability convention),
 * so requestedStart/requestedEnd are converted to Colombo local time
 * before comparing day-of-week and minute-of-day.
 */
export const isWithinProviderAvailability = async (providerMongoId, requestedStart, requestedEnd) => {
  const availability = await getOrCreateAvailability(providerMongoId);

  const overlapsClosure = availability.closurePeriods.some(
    (closure) => requestedStart < closure.endDate && requestedEnd > closure.startDate
  );
  if (overlapsClosure) {
    return false;
  }

  const start = toColomboDayAndMinutes(requestedStart);
  const end = toColomboDayAndMinutes(requestedEnd);

  const dayEntry = availability.weeklyHours.find((entry) => entry.dayOfWeek === start.dayName);

  if (!dayEntry || !dayEntry.isEnabled || !dayEntry.startTime || !dayEntry.endTime) {
    return false;
  }

  const availableStartMinutes = parseMinutes(dayEntry.startTime);
  const availableEndMinutes = parseMinutes(dayEntry.endTime);

  // Booking must not cross midnight (Colombo local) relative to the matched day's window.
  if (start.colomboDate !== end.colomboDate) {
    return false;
  }

  return start.minutes >= availableStartMinutes && end.minutes <= availableEndMinutes;
};
