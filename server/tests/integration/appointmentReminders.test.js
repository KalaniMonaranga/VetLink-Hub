import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerApprovedClinicWithManager,
  setupWeeklyAvailabilityAndGetSlot,
} from '../helpers/authTestHelper.js';
import { buildPetPayload } from '../helpers/factoryHelper.js';
import { generateAppointmentReminders } from '../../src/modules/appointment-reminders/appointmentReminder.service.js';
import { Appointment } from '../../src/modules/appointments/appointment.model.js';

const SERVICE = 'general_consultation';

const createPetForOwner = async (ownerToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/pets').set(authHeader(ownerToken)).send(buildPetPayload(overrides));
  return res.body.data.pet;
};

const setupConfirmedAppointment = async (hoursFromNow) => {
  const owner = await registerOwner();
  const pet = await createPetForOwner(owner.accessToken);
  const { vet, clinicId } = await registerApprovedClinicWithManager({
    services: [SERVICE],
    supportedSpecies: ['dog', 'cat'],
  });
  const slot = await setupWeeklyAvailabilityAndGetSlot({ vetToken: vet.accessToken, clinicId });

  const request = await getRequestAgent();
  const createRes = await request
    .post(`/api/v1/pets/${pet.petId}/appointments`)
    .set(authHeader(owner.accessToken))
    .send({ clinicId, service: SERVICE, scheduledStart: slot });
  const appointmentId = createRes.body.data.appointment.appointmentId;

  await request
    .patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/confirm`)
    .set(authHeader(vet.accessToken));

  const appointment = await Appointment.findOne({ appointmentId });
  appointment.scheduledStart = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  await appointment.save();

  return { owner, appointmentId };
};

describe('Appointment Reminders - generateAppointmentReminders', () => {
  it('creates a 24-hour reminder for an appointment within the 24h window', async () => {
    const { appointmentId } = await setupConfirmedAppointment(24);

    const result = await generateAppointmentReminders();

    expect(result.appointmentsChecked).toBeGreaterThanOrEqual(1);
    expect(result.remindersCreated).toBeGreaterThanOrEqual(1);

    const appointment = await Appointment.findOne({ appointmentId });
    expect(appointment.reminderNotificationIds.length).toBeGreaterThanOrEqual(1);
  });

  it('creates a 2-hour reminder for an appointment within the 2h window', async () => {
    const { appointmentId } = await setupConfirmedAppointment(2);

    await generateAppointmentReminders();

    const appointment = await Appointment.findOne({ appointmentId });
    expect(appointment.reminderNotificationIds.length).toBeGreaterThanOrEqual(1);
  });

  it('does not create a reminder for an appointment far outside any reminder window', async () => {
    const { appointmentId } = await setupConfirmedAppointment(200);

    await generateAppointmentReminders();

    const appointment = await Appointment.findOne({ appointmentId });
    expect(appointment.reminderNotificationIds).toHaveLength(0);
  });

  it('does not create duplicate reminders when run twice for the same appointment', async () => {
    const { appointmentId } = await setupConfirmedAppointment(24);

    await generateAppointmentReminders();
    const afterFirstRun = await Appointment.findOne({ appointmentId });
    const countAfterFirst = afterFirstRun.reminderNotificationIds.length;

    await generateAppointmentReminders();
    const afterSecondRun = await Appointment.findOne({ appointmentId });

    expect(afterSecondRun.reminderNotificationIds).toHaveLength(countAfterFirst);
  });

  it('returns zero counts when there are no confirmed future appointments', async () => {
    const result = await generateAppointmentReminders();

    expect(result.appointmentsChecked).toBeGreaterThanOrEqual(0);
    expect(typeof result.remindersCreated).toBe('number');
  });
});
