import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  createClosure,
  listClosures,
  updateClosure,
  deactivateClosure,
} from './clinicClosure.service.js';

export const create = asyncHandler(async (req, res) => {
  const { closure, affectedAppointments } = await createClosure(req.user.id, req.clinic, req.sanitizedBody);
  new ApiResponse(201, { closure, affectedAppointments }, 'Clinic closure created').send(res);
});

export const list = asyncHandler(async (req, res) => {
  const closures = await listClosures(req.clinic);
  new ApiResponse(200, { closures }, 'Clinic closures retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const closure = await updateClosure(req.clinic, req.params.closureId, req.sanitizedBody);
  new ApiResponse(200, { closure }, 'Clinic closure updated').send(res);
});

export const remove = asyncHandler(async (req, res) => {
  const closure = await deactivateClosure(req.clinic, req.params.closureId);
  new ApiResponse(200, { closure }, 'Clinic closure deactivated').send(res);
});
