import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { ApiError } from '../../core/ApiError.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  recordOwnerWeight,
  recordVeterinarianWeight,
  listWeightRecordsForPet,
} from './weightRecord.service.js';
import { Veterinarian } from '../veterinarians/veterinarian.model.js';
import { VERIFICATION_STATUS } from '../../shared/constants/verificationStatuses.js';
import { ACCOUNT_STATUS } from '../../shared/constants/statuses.js';
import { User } from '../users/user.model.js';

export const create = asyncHandler(async (req, res) => {
  if (req.user.role === ROLES.OWNER) {
    const record = await recordOwnerWeight(req.user.id, req.params.petId, req.sanitizedBody);
    return new ApiResponse(201, { weightRecord: record }, 'Weight record added').send(res);
  }

  if (req.user.role === ROLES.VETERINARIAN) {
    const user = await User.findById(req.user.id);
    if (!user || user.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
      throw ApiError.forbidden('Your account is not active');
    }

    const veterinarianProfile = await Veterinarian.findOne({ user: req.user.id });
    if (!veterinarianProfile || veterinarianProfile.verificationStatus !== VERIFICATION_STATUS.APPROVED) {
      throw ApiError.forbidden('Your veterinarian account has not been approved for clinical access');
    }

    const record = await recordVeterinarianWeight(
      req.user,
      veterinarianProfile,
      req.params.petId,
      req.sanitizedBody
    );
    return new ApiResponse(201, { weightRecord: record }, 'Weight record added').send(res);
  }

  throw ApiError.forbidden('You do not have permission to record weight for this pet');
});

export const listForPet = asyncHandler(async (req, res) => {
  const weightRecords = await listWeightRecordsForPet(req.user, req.params.petId);
  new ApiResponse(200, { weightRecords }, 'Weight records retrieved').send(res);
});
