import { ApiError } from '../core/ApiError.js';
import { Veterinarian } from '../modules/veterinarians/veterinarian.model.js';
import { User } from '../modules/users/user.model.js';
import { ROLES } from '../shared/constants/roles.js';
import { ACCOUNT_STATUS } from '../shared/constants/statuses.js';
import { VERIFICATION_STATUS } from '../shared/constants/verificationStatuses.js';

export const approvedVeterinarianMiddleware = async (req, res, next) => {
  try {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication is required');
    }

    if (req.user.role !== ROLES.VETERINARIAN) {
      throw ApiError.forbidden('Only veterinarians may perform this action');
    }

    const user = await User.findById(req.user.id);

    if (!user || user.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
      throw ApiError.forbidden('Your account is not active');
    }

    const veterinarian = await Veterinarian.findOne({ user: req.user.id });

    if (!veterinarian) {
      throw ApiError.forbidden('No veterinarian profile found');
    }

    if (veterinarian.verificationStatus !== VERIFICATION_STATUS.APPROVED) {
      throw ApiError.forbidden(
        'Your veterinarian account has not been approved for clinical access'
      );
    }

    req.veterinarian = veterinarian;
    next();
  } catch (error) {
    next(error);
  }
};
