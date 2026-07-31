import { ApiError } from '../../core/ApiError.js';

export const validateApplicationCreateInput = (req, res, next) => {
  const body = req.body || {};

  if (Object.keys(body).length === 0) {
    return next(ApiError.badRequest('Request body cannot be empty'));
  }

  req.sanitizedBody = {
    answers: {
      livingSituation: body.livingSituation,
      hasOtherPets: body.hasOtherPets,
      otherPetsDetails: body.otherPetsDetails,
      experienceWithPets: body.experienceWithPets,
      reasonForAdoption: body.reasonForAdoption,
      carePlan: body.carePlan,
    },
  };

  next();
};

export const validateReviewInput = (req, res, next) => {
  next();
};

export const validateRejectInput = (req, res, next) => {
  const { rejectionReason } = req.body || {};

  if (!rejectionReason || !rejectionReason.trim()) {
    return next(ApiError.badRequest('A rejectionReason is required'));
  }

  next();
};

export const validateAdoptionApplicationIdParam = (req, res, next) => {
  const { adoptionApplicationId } = req.params;

  if (!adoptionApplicationId || typeof adoptionApplicationId !== 'string') {
    return next(ApiError.badRequest('A valid adoptionApplicationId is required'));
  }

  next();
};
