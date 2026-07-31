import { ApiError } from '../core/ApiError.js';
import { Clinic } from '../modules/clinics/clinic.model.js';
import { ClinicStaff } from '../modules/clinic-staff/clinicStaff.model.js';
import { Veterinarian } from '../modules/veterinarians/veterinarian.model.js';
import { ROLES } from '../shared/constants/roles.js';
import { CLINIC_STAFF_STATUS } from '../shared/constants/clinicStatuses.js';
import { VERIFICATION_STATUS } from '../shared/constants/verificationStatuses.js';

/**
 * Clinic image management is authorized for an admin (any clinic) or an
 * approved veterinarian who is an active staff member of the specific
 * clinic in the URL — mirrors clinicStaffMiddleware's active-membership
 * check but without requiring the full veterinarian route-chain (since
 * this same router must also admit admins, who have no Veterinarian
 * profile at all).
 */
export const clinicImageAuthorizationMiddleware = async (req, res, next) => {
  try {
    const clinic = await Clinic.findOne({ clinicId: req.params.clinicId });
    if (!clinic) {
      throw ApiError.notFound('Clinic not found');
    }
    req.clinic = clinic;

    if (req.user.role === ROLES.ADMIN) {
      return next();
    }

    if (req.user.role !== ROLES.VETERINARIAN) {
      throw ApiError.forbidden('You do not have permission to manage this clinic\'s images');
    }

    const veterinarian = await Veterinarian.findOne({ user: req.user.id });
    if (!veterinarian || veterinarian.verificationStatus !== VERIFICATION_STATUS.APPROVED) {
      throw ApiError.forbidden('Your veterinarian account has not been approved for clinical access');
    }

    const membership = await ClinicStaff.findOne({
      clinic: clinic._id,
      veterinarian: req.user.id,
      status: CLINIC_STAFF_STATUS.ACTIVE,
    });
    if (!membership) {
      throw ApiError.forbidden('You are not an active staff member of this clinic');
    }

    req.clinicStaff = membership;
    next();
  } catch (error) {
    next(error);
  }
};
