import { ClinicStaff } from '../modules/clinic-staff/clinicStaff.model.js';
import { CLINIC_STAFF_STATUS } from '../shared/constants/clinicStatuses.js';
import { ROLES } from '../shared/constants/roles.js';
import { socketRoomNames } from './eventNames.js';
import { logger } from '../config/logger.js';

// Rooms are computed entirely server-side from the authenticated user's
// database-backed identity. Clients cannot request arbitrary rooms — this
// function is the single authority for what a socket is allowed to join.
export const joinAuthorizedRooms = async (socket) => {
  const { id, role } = socket.data.user;

  socket.join(socketRoomNames.user(id));
  socket.join(socketRoomNames.role(role));

  if (role === ROLES.ADMIN) {
    socket.join(socketRoomNames.admin());
  }

  if (role === ROLES.VETERINARIAN) {
    try {
      const memberships = await ClinicStaff.find({
        veterinarian: id,
        status: CLINIC_STAFF_STATUS.ACTIVE,
      }).select('clinic');

      memberships.forEach((membership) => {
        socket.join(socketRoomNames.clinic(String(membership.clinic)));
      });
    } catch (error) {
      logger.error('Failed to join clinic rooms for socket', { error: error.message });
    }
  }
};
