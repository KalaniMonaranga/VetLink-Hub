import { Appointment } from '../appointments/appointment.model.js';
import { createNotificationIfNotDuplicate } from '../notifications/notification.service.js';
import { APPOINTMENT_STATUS } from '../../shared/constants/appointmentStatuses.js';

const REMINDER_WINDOWS_HOURS = [24, 2];
const WINDOW_TOLERANCE_MINUTES = 30;

export const generateAppointmentReminders = async () => {
  const now = new Date();
  let remindersCreated = 0;
  let appointmentsChecked = 0;

  const confirmedFutureAppointments = await Appointment.find({
    status: APPOINTMENT_STATUS.CONFIRMED,
    scheduledStart: { $gt: now },
  });

  for (const appointment of confirmedFutureAppointments) {
    appointmentsChecked += 1;

    for (const hoursBefore of REMINDER_WINDOWS_HOURS) {
      const reminderTime = new Date(
        appointment.scheduledStart.getTime() - hoursBefore * 60 * 60 * 1000
      );

      const diffMinutes = Math.abs(now.getTime() - reminderTime.getTime()) / (60 * 1000);

      if (diffMinutes > WINDOW_TOLERANCE_MINUTES) {
        continue;
      }

      const notification = await createNotificationIfNotDuplicate({
        recipient: appointment.owner,
        type: 'appointment_reminder',
        title: `Appointment reminder (${hoursBefore}h)`,
        message: `Reminder: your appointment for ${appointment.petSnapshot?.name || 'your pet'} is scheduled at ${appointment.scheduledStart.toISOString()}.`,
        relatedPet: appointment.pet,
        relatedEntityType: 'appointment_reminder',
        relatedEntityId: `${appointment.appointmentId}-${hoursBefore}h`,
        scheduledFor: now,
      });

      const alreadyLinked = appointment.reminderNotificationIds.some(
        (id) => String(id) === String(notification._id)
      );

      if (!alreadyLinked) {
        appointment.reminderNotificationIds.push(notification._id);
        remindersCreated += 1;
      }
    }

    if (appointment.isModified()) {
      await appointment.save();
    }
  }

  return { appointmentsChecked, remindersCreated };
};
