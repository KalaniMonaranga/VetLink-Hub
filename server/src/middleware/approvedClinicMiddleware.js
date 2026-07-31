import { ApiError } from '../core/ApiError.js';
import { Clinic } from '../modules/clinics/clinic.model.js';
import { CLINIC_VERIFICATION_STATUS } from '../shared/constants/clinicStatuses.js';

export const approvedClinicMiddleware = async (req, res, next) => {
  try {
    const clinic = await Clinic.findOne({ clinicId: req.params.clinicId });

    if (!clinic) {
      throw ApiError.notFound('Clinic not found');
    }

    if (!clinic.isActive) {
      throw ApiError.forbidden('This clinic is not active');
    }

    if (clinic.verificationStatus === CLINIC_VERIFICATION_STATUS.SUSPENDED) {
      throw ApiError.forbidden('This clinic is suspended');
    }

    if (clinic.verificationStatus !== CLINIC_VERIFICATION_STATUS.APPROVED) {
      throw ApiError.forbidden('This clinic has not been approved');
    }

    req.clinic = clinic;
    next();
  } catch (error) {
    next(error);
  }
};
