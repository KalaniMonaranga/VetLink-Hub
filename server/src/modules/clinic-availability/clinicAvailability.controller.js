import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { ApiError } from '../../core/ApiError.js';
import { Clinic } from '../clinics/clinic.model.js';
import { generateAvailableSlots } from './availabilityGeneration.service.js';

export const getAvailability = asyncHandler(async (req, res) => {
  const clinic = await Clinic.findOne({ clinicId: req.params.clinicId });

  if (!clinic) {
    throw ApiError.notFound('Clinic not found');
  }

  const { startDate, endDate, service, veterinarianId } = req.query;

  const slots = await generateAvailableSlots(clinic, {
    startDate,
    endDate,
    service,
    veterinarianId,
  });

  new ApiResponse(
    200,
    {
      clinicId: clinic.clinicId,
      service: service || null,
      timezone: 'Asia/Colombo',
      slots,
    },
    'Availability retrieved'
  ).send(res);
});
