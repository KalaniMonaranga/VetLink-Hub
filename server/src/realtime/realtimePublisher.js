import { logger } from '../config/logger.js';
import { socketRoomNames } from './eventNames.js';

let ioInstance = null;

// Called once from server.js after the Socket.IO server is created.
// Left uncalled in unit/integration tests, which is intentional: every
// publish* function below is a no-op when ioInstance is null so that
// service-layer code exercised under supertest never needs to know
// whether a live socket server is attached.
export const setSocketIoInstance = (io) => {
  ioInstance = io;
};

export const getSocketIoInstance = () => ioInstance;

const MAX_PAYLOAD_BYTES = 32 * 1024;

const safeEmit = (target, eventName, payload) => {
  if (!ioInstance) {
    return;
  }

  try {
    const serialized = JSON.stringify(payload);
    if (Buffer.byteLength(serialized, 'utf8') > MAX_PAYLOAD_BYTES) {
      logger.error('Refusing to publish oversized realtime payload', { eventName, target });
      return;
    }

    ioInstance.to(target).emit(eventName, payload);
  } catch (error) {
    logger.error('Failed to publish realtime event', { eventName, target, error: error.message });
  }
};

export const publishToUser = (userId, eventName, payload) => {
  safeEmit(socketRoomNames.user(String(userId)), eventName, payload);
};

export const publishToRole = (role, eventName, payload) => {
  safeEmit(socketRoomNames.role(role), eventName, payload);
};

export const publishToAdmin = (eventName, payload) => {
  safeEmit(socketRoomNames.admin(), eventName, payload);
};

export const publishToClinic = (clinicId, eventName, payload) => {
  safeEmit(socketRoomNames.clinic(String(clinicId)), eventName, payload);
};

export const publishToAppointment = (appointmentId, eventName, payload) => {
  safeEmit(socketRoomNames.appointment(appointmentId), eventName, payload);
};

export const publishToEmergency = (emergencyRequestId, eventName, payload) => {
  safeEmit(socketRoomNames.emergency(emergencyRequestId), eventName, payload);
};

export const publishToServiceBooking = (serviceBookingId, eventName, payload) => {
  safeEmit(socketRoomNames.serviceBooking(serviceBookingId), eventName, payload);
};

export const publishToAdoptionApplication = (applicationId, eventName, payload) => {
  safeEmit(socketRoomNames.adoptionApplication(applicationId), eventName, payload);
};
