import { Appointment } from '../appointments/appointment.model.js';
import { listActiveRulesForClinic } from './availabilityRule.service.js';
import { listActiveClosuresForClinic } from '../clinic-closures/clinicClosure.service.js';
import { generateSlotsForDateRange } from '../../shared/helpers/timeSlotHelper.js';
import { ApiError } from '../../core/ApiError.js';
import { CLINIC_OPERATIONAL_STATUS, CLINIC_VERIFICATION_STATUS } from '../../shared/constants/clinicStatuses.js';

const MAX_RANGE_DAYS = 30;

const isWithinClosure = (slot, closures) => {
  return closures.some((closure) => {
    if (closure.veterinarian && slot.veterinarian && String(closure.veterinarian) !== String(slot.veterinarian)) {
      return false;
    }
    return slot.startAt < closure.endAt && slot.endAt > closure.startAt;
  });
};

export const generateAvailableSlots = async (clinic, { startDate, endDate, service, veterinarianId }) => {
  if (
    !clinic.isActive ||
    clinic.verificationStatus !== CLINIC_VERIFICATION_STATUS.APPROVED ||
    clinic.operationalStatus === CLINIC_OPERATIONAL_STATUS.TEMPORARILY_CLOSED
  ) {
    throw ApiError.badRequest('This clinic is not currently accepting appointment bookings');
  }

  if (service && !clinic.services.includes(service)) {
    throw ApiError.badRequest('The requested service is not supported by this clinic');
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw ApiError.badRequest('startDate and endDate must be valid dates');
  }

  if (end < start) {
    throw ApiError.badRequest('endDate must be on or after startDate');
  }

  const rangeDays = Math.ceil((end - start) / (24 * 60 * 60 * 1000)) + 1;
  if (rangeDays > MAX_RANGE_DAYS) {
    throw ApiError.badRequest(`The maximum query range is ${MAX_RANGE_DAYS} days`);
  }

  const rules = await listActiveRulesForClinic(clinic, { service, veterinarianBusinessId: veterinarianId });

  if (rules.length === 0) {
    return [];
  }

  const now = new Date();
  const rawSlots = generateSlotsForDateRange({ rules, startDate: start, endDate: end, now });

  const closures = await listActiveClosuresForClinic(clinic._id, start, end);

  const blockingAppointments = await Appointment.find({
    clinic: clinic._id,
    isSlotBlocking: true,
    scheduledStart: { $gte: start, $lt: new Date(end.getTime() + 24 * 60 * 60 * 1000) },
  }).select('scheduledStart scheduledEnd veterinarian');

  const availableSlots = rawSlots
    .map((slot) => {
      const ruleVeterinarian = rules.find((r) => r.availabilityRuleId === slot.ruleId)?.veterinarian;

      const blockedByClosure = isWithinClosure(
        { ...slot, veterinarian: ruleVeterinarian },
        closures
      );

      const blockedByAppointment = blockingAppointments.some((appt) => {
        if (ruleVeterinarian && appt.veterinarian && String(appt.veterinarian) !== String(ruleVeterinarian)) {
          return false;
        }
        return slot.startAt < appt.scheduledEnd && slot.endAt > appt.scheduledStart;
      });

      return {
        startAt: slot.startAt.toISOString(),
        endAt: slot.endAt.toISOString(),
        displayStart: slot.displayStart,
        displayEnd: slot.displayEnd,
        veterinarianId: slot.veterinarianId,
        available: !blockedByClosure && !blockedByAppointment,
      };
    })
    .filter((slot) => slot.available);

  return availableSlots;
};
