import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  addOwnerReportedVaccination,
  recordVeterinarianVaccination,
  listVaccinationsForPet,
  listUpcomingVaccinationsForPet,
  updateVeterinarianVaccination,
  verifyVaccination,
} from './vaccination.service.js';

export const addOwnerReported = asyncHandler(async (req, res) => {
  const vaccination = await addOwnerReportedVaccination(
    req.user.id,
    req.params.petId,
    req.sanitizedBody
  );
  new ApiResponse(201, { vaccination }, 'Owner-reported vaccination added').send(res);
});

export const recordByVeterinarian = asyncHandler(async (req, res) => {
  const vaccination = await recordVeterinarianVaccination(
    req.user,
    req.veterinarian,
    req.params.petId,
    req.sanitizedBody
  );
  new ApiResponse(201, { vaccination }, 'Vaccination recorded').send(res);
});

export const listForPet = asyncHandler(async (req, res) => {
  const vaccinations = await listVaccinationsForPet(req.user, req.params.petId);
  new ApiResponse(200, { vaccinations }, 'Vaccination records retrieved').send(res);
});

export const listUpcomingForPet = asyncHandler(async (req, res) => {
  const vaccinations = await listUpcomingVaccinationsForPet(req.user.id, req.params.petId);
  new ApiResponse(200, { vaccinations }, 'Upcoming vaccinations retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const vaccination = await updateVeterinarianVaccination(
    req.user,
    req.params.vaccinationId,
    req.sanitizedBody
  );
  new ApiResponse(200, { vaccination }, 'Vaccination record updated').send(res);
});

export const verify = asyncHandler(async (req, res) => {
  const vaccination = await verifyVaccination(
    req.user,
    req.veterinarian,
    req.params.vaccinationId
  );
  new ApiResponse(200, { vaccination }, 'Vaccination record verified').send(res);
});
