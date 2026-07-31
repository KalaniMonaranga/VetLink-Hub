import { ApiError } from '../core/ApiError.js';
import { ClinicStaff } from '../modules/clinic-staff/clinicStaff.model.js';
import { Clinic } from '../modules/clinics/clinic.model.js';
import { CLINIC_STAFF_STATUS } from '../shared/constants/clinicStatuses.js';

export const clinicStaffMiddleware = async (req, res, next) => {
  try {
    if (!req.veterinarian) {
      throw ApiError.forbidden('An approved veterinarian profile is required');
    }

    const clinic = await Clinic.findOne({ clinicId: req.params.clinicId });

    if (!clinic) {
      throw ApiError.notFound('Clinic not found');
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
    req.clinic = clinic;
    next();
  } catch (error) {
    next(error);
  }
};

export const clinicManagerOnlyMiddleware = (req, res, next) => {
  if (!req.clinicStaff || req.clinicStaff.staffRole !== 'manager') {
    return next(ApiError.forbidden('Only the clinic manager can perform this action'));
  }
  next();
};
