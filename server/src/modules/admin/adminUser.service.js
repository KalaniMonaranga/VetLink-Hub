import { User } from '../users/user.model.js';
import { Veterinarian } from '../veterinarians/veterinarian.model.js';
import { Provider } from '../providers/provider.model.js';
import { Pet } from '../pets/pet.model.js';
import { ApiError } from '../../core/ApiError.js';
import { ROLES } from '../../shared/constants/roles.js';
import { ACCOUNT_STATUS } from '../../shared/constants/statuses.js';

const buildFilter = ({ role, accountStatus, search }) => {
  const filter = {};

  if (role) filter.role = role;
  if (accountStatus) filter.accountStatus = accountStatus;

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { userId: { $regex: escaped, $options: 'i' } },
      { firstName: { $regex: escaped, $options: 'i' } },
      { lastName: { $regex: escaped, $options: 'i' } },
      { email: { $regex: escaped, $options: 'i' } },
    ];
  }

  return filter;
};

export const listUsers = async (query) => {
  const filter = buildFilter(query);
  const sort = { [query.sortField]: query.sortOrder === 'asc' ? 1 : -1 };
  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(query.limit),
    User.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / query.limit) || 0,
    },
  };
};

const attachProfileSummary = async (user) => {
  if (user.role === ROLES.VETERINARIAN) {
    const profile = await Veterinarian.findOne({ user: user._id }).select(
      'veterinarianId verificationStatus clinicName'
    );
    return profile
      ? {
          veterinarianId: profile.veterinarianId,
          verificationStatus: profile.verificationStatus,
          clinicName: profile.clinicName,
        }
      : null;
  }

  if (user.role === ROLES.SERVICE_PROVIDER) {
    const profile = await Provider.findOne({ user: user._id }).select(
      'providerId verificationStatus businessName providerType'
    );
    return profile
      ? {
          providerId: profile.providerId,
          verificationStatus: profile.verificationStatus,
          businessName: profile.businessName,
          providerType: profile.providerType,
        }
      : null;
  }

  if (user.role === ROLES.OWNER) {
    const petCount = await Pet.countDocuments({ owner: user._id, isActive: true });
    return { petCount };
  }

  return null;
};

export const getUserById = async (userId) => {
  const user = await User.findOne({ userId });

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  const profileSummary = await attachProfileSummary(user);

  return { user, profileSummary };
};

export const suspendUser = async (userId, adminUserId, reason) => {
  const user = await User.findOne({ userId });

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  if (user._id.toString() === adminUserId.toString()) {
    throw ApiError.badRequest('You cannot suspend your own account');
  }

  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    throw ApiError.conflict('User is already suspended');
  }

  user.accountStatus = ACCOUNT_STATUS.SUSPENDED;
  await user.save();

  return { user, reason };
};

export const reactivateUser = async (userId) => {
  const user = await User.findOne({ userId });

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  if (user.accountStatus !== ACCOUNT_STATUS.SUSPENDED) {
    throw ApiError.conflict('Only suspended accounts can be reactivated');
  }

  user.accountStatus = ACCOUNT_STATUS.ACTIVE;
  await user.save();

  return user;
};
