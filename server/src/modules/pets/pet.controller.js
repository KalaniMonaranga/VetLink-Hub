import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  createPet,
  listMyPets,
  getMyPetById,
  updateMyPet,
  softDeleteMyPet,
  getPetPassport,
} from './pet.service.js';

export const create = asyncHandler(async (req, res) => {
  const pet = await createPet(req.user.id, req.body);

  new ApiResponse(201, { pet }, 'Pet created successfully').send(res);
});

export const list = asyncHandler(async (req, res) => {
  const pets = await listMyPets(req.user.id);

  new ApiResponse(200, { pets }, 'Pets retrieved successfully').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const pet = await getMyPetById(req.params.petId, req.user.id);

  new ApiResponse(200, { pet }, 'Pet retrieved successfully').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const pet = await updateMyPet(req.params.petId, req.user.id, req.sanitizedBody);

  new ApiResponse(200, { pet }, 'Pet updated successfully').send(res);
});

export const remove = asyncHandler(async (req, res) => {
  await softDeleteMyPet(req.params.petId, req.user.id);

  new ApiResponse(200, null, 'Pet deleted successfully').send(res);
});

export const getPassport = asyncHandler(async (req, res) => {
  const passport = await getPetPassport(req.params.petId, req.user.id);

  new ApiResponse(200, passport, 'Pet passport retrieved successfully').send(res);
});
