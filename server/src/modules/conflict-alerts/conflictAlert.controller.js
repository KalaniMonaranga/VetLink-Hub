import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  listConflictAlertsForPet,
  getConflictAlertById,
  acknowledgeConflictAlert,
} from './conflictAlert.service.js';

export const listForPet = asyncHandler(async (req, res) => {
  const alerts = await listConflictAlertsForPet(req.user, req.params.petId);
  new ApiResponse(200, { alerts }, 'Conflict alerts retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const alert = await getConflictAlertById(req.user, req.params.conflictAlertId);
  new ApiResponse(200, { alert }, 'Conflict alert retrieved').send(res);
});

export const acknowledge = asyncHandler(async (req, res) => {
  const alert = await acknowledgeConflictAlert(req.user, req.params.conflictAlertId, req.body);
  new ApiResponse(200, { alert }, 'Conflict alert acknowledged').send(res);
});
