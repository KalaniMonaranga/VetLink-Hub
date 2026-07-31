import { ApiError } from '../core/ApiError.js';
import { Provider } from '../modules/providers/provider.model.js';
import { User } from '../modules/users/user.model.js';
import { ROLES } from '../shared/constants/roles.js';
import { ACCOUNT_STATUS } from '../shared/constants/statuses.js';
import { VERIFICATION_STATUS } from '../shared/constants/verificationStatuses.js';

export const approvedProviderMiddleware = async (req, res, next) => {
  try {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication is required');
    }

    if (req.user.role !== ROLES.SERVICE_PROVIDER) {
      throw ApiError.forbidden('Only service providers may perform this action');
    }

    const user = await User.findById(req.user.id);

    if (!user || user.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
      throw ApiError.forbidden('Your account is not active');
    }

    const provider = await Provider.findOne({ user: req.user.id });

    if (!provider) {
      throw ApiError.forbidden('No provider profile found');
    }

    if (provider.verificationStatus !== VERIFICATION_STATUS.APPROVED) {
      throw ApiError.forbidden('Your provider account has not been approved');
    }

    req.provider = provider;
    next();
  } catch (error) {
    next(error);
  }
};
